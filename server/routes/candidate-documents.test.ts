// @vitest-environment node
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import express from "express";
import type { Server } from "http";
import { db } from "@workspace/db";
import { candidates, candidateDocuments } from "@workspace/db/schema";
import { inArray } from "drizzle-orm";
import candidateDocumentsRouter from "./candidate-documents.js";

/**
 * API-level tests for candidate-document security rules:
 * - every document route is scoped to its candidate (no cross-candidate access)
 * - apply-to-profile only applies values stored in metadata.ai (never caller-supplied)
 */

const TEST_TAG = `docsec-${Date.now()}`;
const candA = `${TEST_TAG}-cand-a`;
const candB = `${TEST_TAG}-cand-b`;
const docA = `${TEST_TAG}-doc-a`;
const docNoAi = `${TEST_TAG}-doc-noai`;

let server: Server;
let base: string;

const makeCandidate = (id: string, n: number) => ({
  id,
  email: `${id}@test.local`,
  phone: "09170000000",
  fullName: `Doc Security Test ${n}`,
  candidateId: `${TEST_TAG}-CAND-${n}`,
  applicationId: `99${Date.now() % 1000000}${n}`,
  applicationDate: "2026-01-01",
  requisitionOwner: "Test Owner",
  hiringManager: "Test Manager",
  client: "Test Client",
  workLocation: "Manila",
  targetHireDate: "2026-02-01",
  status: "Prescreening",
  subStatus: "New",
  documentStatus: "Pending",
});

beforeAll(async () => {
  await db.insert(candidates).values([makeCandidate(candA, 1), makeCandidate(candB, 2)]);
  await db.insert(candidateDocuments).values([
    {
      id: docA,
      candidateId: candA,
      documentType: "Social Security Number",
      fileName: "sss.pdf",
      status: "Validated",
      verificationStatus: "unverified",
      mandatory: true,
      category: "general",
      metadata: {
        ai: {
          detectedType: "SSS document",
          matchesRequirement: true,
          confidence: 90,
          issues: [],
          extractedFields: [
            { key: "idNumber", label: "SSS Number", value: "34-1112223-4", profileField: "sssNumber" },
            { key: "fullName", label: "Full Name", value: "Doc Security Test 1" },
          ],
          summary: "test",
          source: "simulated",
          analyzedAt: new Date().toISOString(),
        },
      },
    },
    {
      id: docNoAi,
      candidateId: candA,
      documentType: "NBI Clearance",
      fileName: "nbi.pdf",
      status: "Uploaded",
      verificationStatus: "unverified",
      mandatory: true,
      category: "general",
      metadata: null,
    },
  ]);

  const app = express();
  app.use(express.json());
  app.use("/api", candidateDocumentsRouter);
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => resolve());
  });
  const addr = server.address();
  base = `http://127.0.0.1:${typeof addr === "object" && addr ? addr.port : 0}/api`;
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await db.delete(candidateDocuments).where(inArray(candidateDocuments.id, [docA, docNoAi]));
  await db.delete(candidates).where(inArray(candidates.id, [candA, candB]));
});

describe("cross-candidate access is rejected", () => {
  it("status PATCH through another candidate's id returns 404", async () => {
    const res = await fetch(`${base}/candidates/${candB}/documents/${docA}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ verificationStatus: "verified" }),
    });
    expect(res.status).toBe(404);
  });

  it("apply-to-profile through another candidate's id returns 404", async () => {
    const res = await fetch(`${base}/candidates/${candB}/documents/${docA}/apply-to-profile`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profileFields: ["sssNumber"] }),
    });
    expect(res.status).toBe(404);
  });

  it("download through another candidate's id returns 404", async () => {
    const res = await fetch(`${base}/candidates/${candB}/documents/${docA}/download`);
    expect(res.status).toBe(404);
  });

  it("analyze through another candidate's id returns 404", async () => {
    const res = await fetch(`${base}/candidates/${candB}/documents/${docA}/analyze`, { method: "POST" });
    expect(res.status).toBe(404);
  });

  it("the same routes work through the owning candidate", async () => {
    const res = await fetch(`${base}/candidates/${candA}/documents/${docA}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ verificationStatus: "verified" }),
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as any;
    expect(body.verificationStatus).toBe("verified");
  });
});

describe("apply-to-profile is bound to server-stored AI extraction", () => {
  it("applies the value stored in metadata.ai, ignoring any caller-supplied value", async () => {
    const res = await fetch(`${base}/candidates/${candA}/documents/${docA}/apply-to-profile`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        profileFields: ["sssNumber"],
        // attempted injection — must be ignored
        fields: { sssNumber: "99-9999999-9" },
      }),
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as any;
    expect(body.applied).toEqual(["sssNumber"]);
    expect(body.candidate.sssNumber).toBe("34-1112223-4");
  });

  it("rejects profile fields with no AI-extracted value on the document", async () => {
    const res = await fetch(`${base}/candidates/${candA}/documents/${docA}/apply-to-profile`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profileFields: ["tinNumber"] }),
    });
    expect(res.status).toBe(400);
  });

  it("rejects non-allowlisted profile fields", async () => {
    const res = await fetch(`${base}/candidates/${candA}/documents/${docA}/apply-to-profile`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profileFields: ["fullName"] }),
    });
    expect(res.status).toBe(400);
  });

  it("rejects documents that have no AI analysis at all", async () => {
    const res = await fetch(`${base}/candidates/${candA}/documents/${docNoAi}/apply-to-profile`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profileFields: ["sssNumber"] }),
    });
    expect(res.status).toBe(400);
  });

  it("rejects a missing/empty profileFields array", async () => {
    const res = await fetch(`${base}/candidates/${candA}/documents/${docA}/apply-to-profile`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    expect(res.status).toBe(400);
  });
});
