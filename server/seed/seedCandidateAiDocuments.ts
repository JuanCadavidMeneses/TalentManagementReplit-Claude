import crypto from "crypto";
import { db } from "@workspace/db";
import { candidates, candidateDocuments } from "@workspace/db/schema";
import { isNull, eq, and, or, ne } from "drizzle-orm";

/**
 * Seed a believable mix of AI-analyzed document statuses for existing
 * candidates so the AI Document Verification feature demos without uploads.
 *
 * Idempotent: skips any candidate that already has non-preonboarding docs
 * carrying metadata.ai. No physical files are written — the download routes
 * serve text placeholders for seed rows.
 */
export async function seedCandidateAiDocuments() {
  const activeCandidates = await db
    .select({
      id: candidates.id,
      candidateId: candidates.candidateId,
      fullName: candidates.fullName,
      dateOfBirth: candidates.dateOfBirth,
    })
    .from(candidates)
    .where(
      and(
        isNull(candidates.deletedAt),
        or(isNull(candidates.candidateType), ne(candidates.candidateType, "confidential")),
      ),
    );

  let seededFor = 0;
  for (const [idx, cand] of activeCandidates.entries()) {
    const existing = await db
      .select({ id: candidateDocuments.id, metadata: candidateDocuments.metadata, category: candidateDocuments.category })
      .from(candidateDocuments)
      .where(eq(candidateDocuments.candidateId, cand.id));
    const hasAiDocs = existing.some(
      (d) => d.category !== "preonboarding" && (d.metadata as any)?.ai,
    );
    if (hasAiDocs) continue;

    const name = cand.fullName || "Candidate";
    const dob = cand.dateOfBirth || "1995-06-12";
    const seed = crypto.createHash("md5").update(cand.id).digest();
    const num = (offset: number, len: number) =>
      Array.from(seed.subarray(offset, offset + len))
        .map((b) => String(b % 10))
        .join("");

    const ai = (over: Record<string, unknown>) => ({
      source: "simulated",
      analyzedAt: new Date(Date.now() - 1000 * 60 * 60 * (24 + (idx % 72))).toISOString(),
      ...over,
    });

    const rows = [
      {
        documentType: "1 (One) Valid ID",
        fileName: "government_id.pdf",
        status: "Validated",
        verificationStatus: idx % 3 === 0 ? "verified" : "unverified",
        mandatory: true,
        metadata: {
          ai: ai({
            detectedType: "Philippine UMID card",
            matchesRequirement: true,
            confidence: 93,
            issues: [],
            extractedFields: [
              { key: "idNumber", label: "ID Number", value: `CRN-${num(0, 4)}-${num(4, 7)}-${num(11, 1)}`, profileField: "nationalId" },
              { key: "fullName", label: "Full Name", value: name },
              { key: "dateOfBirth", label: "Date of Birth", value: dob },
              { key: "expiryDate", label: "Expiry Date", value: "2029-04-18" },
            ],
            summary: "Valid government-issued UMID; name and photo are legible.",
          }),
        },
      },
      {
        documentType: "Social Security Number",
        fileName: "sss_document.pdf",
        status: "Validated",
        verificationStatus: "unverified",
        mandatory: true,
        metadata: {
          ai: ai({
            detectedType: "SSS E-1 personal record",
            matchesRequirement: true,
            confidence: 89,
            issues: [],
            extractedFields: [
              { key: "idNumber", label: "SSS Number", value: `34-${num(2, 7)}-${num(9, 1)}`, profileField: "sssNumber" },
              { key: "fullName", label: "Full Name", value: name },
              { key: "dateOfBirth", label: "Date of Birth", value: dob },
            ],
            summary: "SSS number document matches the candidate's name.",
          }),
        },
      },
      {
        documentType: "Tax Identification Number",
        fileName: "tin_scan.jpg",
        status: "Rejected",
        verificationStatus: "unverified",
        mandatory: true,
        metadata: {
          ai: ai({
            detectedType: "Payslip",
            matchesRequirement: false,
            confidence: 91,
            issues: [
              "This looks like a payslip, not a TIN document.",
              "No BIR-issued TIN card or 1904/2305 form detected.",
            ],
            extractedFields: [],
            summary: "Uploaded file appears to be a payslip rather than a TIN document.",
          }),
        },
      },
      {
        documentType: "Previous employer's Payslip/Contract/COE or any document with your compensation details",
        fileName: "payslip_recent.pdf",
        status: "Uploaded",
        verificationStatus: "unverified",
        mandatory: true,
        metadata: null,
      },
      {
        documentType: "NBI Clearance",
        fileName: "",
        status: "Pending",
        verificationStatus: "unverified",
        mandatory: true,
        metadata: null,
      },
    ];

    for (const [i, row] of rows.entries()) {
      await db.insert(candidateDocuments).values({
        id: `aidoc-${cand.id}-${i}`,
        candidateId: cand.id,
        uploadedAt: new Date(Date.now() - 1000 * 60 * 60 * (48 + i * 7)),
        category: "general",
        filePath: null,
        ...row,
      } as any).onConflictDoNothing();
    }
    seededFor++;
  }
  if (seededFor > 0) console.log(`Seeded AI document mixes for ${seededFor} candidate(s)`);
}
