import { Router, type IRouter } from "express";
import { CandidateStorage, RequisitionStorage } from "../storage.js";
import { generateDomainId, PREHIRE_COMPLETED_STATUS } from "../lib/prehire.js";
import crypto from "crypto";
import { createConfidentialCandidateSchema } from "../lib/candidateSchemas.js";

function getPgError(err: unknown): Record<string, unknown> | null {
  if (typeof err !== "object" || err === null) return null;
  const e = err as Record<string, unknown>;
  if (e.code) return e;
  if (e.cause && typeof e.cause === "object" && e.cause !== null) {
    const c = e.cause as Record<string, unknown>;
    if (c.code) return c;
  }
  return null;
}

function isUniqueViolation(err: unknown): boolean {
  const pg = getPgError(err);
  return pg !== null && pg.code === "23505";
}

function uniqueViolationField(err: unknown): string {
  const pg = getPgError(err);
  if (pg && typeof pg.constraint === "string") {
    if (pg.constraint.includes("candidate_id")) return "candidateId";
    if (pg.constraint.includes("domain_id")) return "domainId";
    return pg.constraint;
  }
  return "a unique field";
}

const router: IRouter = Router();

router.get("/confidential-candidates", async (_req, res) => {
  try {
    const allCandidates = await CandidateStorage.getAll();
    const confidential = allCandidates.filter(
      (c: any) => c.isConfidential === true || c.candidateType === "confidential"
    );
    res.json(confidential);
  } catch (error) {
    console.error("Error fetching confidential candidates:", error);
    res.status(500).json({ error: "Failed to fetch confidential candidates" });
  }
});

router.get("/confidential-candidates/by-requisition/:requisitionId", async (req, res) => {
  try {
    const candidates = await CandidateStorage.getByRequisitionId(req.params.requisitionId);
    const confidential = candidates.filter(
      (c: any) => c.isConfidential === true || c.candidateType === "confidential"
    );
    res.json(confidential);
  } catch (error) {
    console.error("Error fetching confidential candidates by requisition:", error);
    res.status(500).json({ error: "Failed to fetch confidential candidates" });
  }
});

router.post("/confidential-candidates", async (req, res) => {
  try {
    const parsed = createConfidentialCandidateSchema.safeParse(req.body);
    if (!parsed.success) {
      const messages = parsed.error.errors.map((e) => `${e.path.join(".")}: ${e.message}`);
      res.status(400).json({ error: "Validation failed", details: messages }); return;
    }
    const body = parsed.data;
    const reqId = body.requisitionId;
    const today = new Date().toISOString().split('T')[0];
    const rand = crypto.randomBytes(4).toString('hex').toUpperCase();

    let req_owner = 'Unassigned';
    let hiring_mgr = 'Unassigned';
    let client_val = 'N/A';
    let work_location = 'Unspecified';
    let target_hire = today;
    if (reqId) {
      const requisition = await RequisitionStorage.getByRequisitionId(reqId);
      if (requisition) {
        req_owner = requisition.requisitionOwner || 'Unassigned';
        hiring_mgr = requisition.hiringManager || 'Unassigned';
        client_val = requisition.client || 'N/A';
        work_location = requisition.workLocation || requisition.location || 'Unspecified';
        target_hire = requisition.targetHireDate || today;
      }
    }

    const firstName = body.firstName || '';
    const lastName = body.lastName || '';
    const fullName = body.fullName || `${firstName} ${lastName}`.trim() || 'Unknown';
    const email = body.personalEmail || body.email || `conf.${rand.toLowerCase()}@confidential.example.com`;
    const phone = body.mobilePrimaryPhone || body.phone || 'N/A';

    const candidate = await CandidateStorage.create({
      ...body,
      id: crypto.randomUUID(),
      email,
      phone,
      fullName,
      candidateId: `CONF-${reqId}-${rand}`,
      applicationId: `${reqId}${Date.now().toString().slice(-5)}`,
      applicationDate: today,
      requisitionOwner: req_owner,
      hiringManager: hiring_mgr,
      client: client_val,
      workLocation: work_location,
      targetHireDate: body.hireDate || target_hire,
      status: 'Profile Created',
      subStatus: 'Pending PreHire Validation',
      documentStatus: 'Pending',
      isConfidential: true,
      candidateType: "confidential",
    });
    res.status(201).json(candidate);
  } catch (error) {
    if (isUniqueViolation(error)) {
      const field = uniqueViolationField(error);
      res.status(409).json({ error: `A candidate with this ${field} already exists` }); return;
    }
    console.error("Error creating confidential candidate:", error);
    res.status(500).json({ error: "Failed to create confidential candidate" });
  }
});

router.put("/confidential-candidates/:id", async (req, res) => {
  try {
    const updated = await CandidateStorage.update(req.params.id, req.body);
    if (!updated) {
      res.status(404).json({ error: "Confidential candidate not found" }); return;
    }
    res.json(updated);
  } catch (error) {
    console.error("Error updating confidential candidate:", error);
    res.status(500).json({ error: "Failed to update confidential candidate" });
  }
});

router.post("/confidential-candidates/:id/prehire-complete", async (req, res) => {
  try {
    const existing = await CandidateStorage.getById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: "Confidential candidate not found" }); return;
    }
    const domainId = existing.domainId || (await generateDomainId(existing));
    const updated = await CandidateStorage.update(req.params.id, {
      domainId,
      status: PREHIRE_COMPLETED_STATUS,
      subStatus: PREHIRE_COMPLETED_STATUS,
    });
    res.json(updated);
  } catch (error) {
    console.error("Error completing PreHire validation for confidential candidate:", error);
    res.status(500).json({ error: "Failed to complete PreHire validation" });
  }
});

router.delete("/confidential-candidates/:id", async (req, res) => {
  try {
    await CandidateStorage.delete(req.params.id);
    res.status(204).send();
  } catch (error) {
    console.error("Error deleting confidential candidate:", error);
    res.status(500).json({ error: "Failed to delete confidential candidate" });
  }
});

export default router;
