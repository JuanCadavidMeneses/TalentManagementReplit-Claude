import { Router, type IRouter } from "express";
import crypto from "crypto";
import {
  CandidateStorage,
  CandidateTimelineStorage,
  CandidateDocumentStorage,
  CandidateOfferStorage,
  CandidateCommunicationStorage,
  CandidateTaskStorage,
  withTransaction,
} from "../storage.js";
import { candidates as candidatesTable, candidateTimeline } from "@workspace/db/schema";
import { and, inArray, isNull, sql } from "drizzle-orm";
import { db } from "../storage.js";
import { generateDomainId, PREHIRE_COMPLETED_STATUS } from "../lib/prehire.js";
import { createCandidateSchema } from "../lib/candidateSchemas.js";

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

router.get("/candidates", async (req, res) => {
  try {
    const { requisitionId } = req.query;
    let candidates;
    if (requisitionId && typeof requisitionId === "string") {
      candidates = await CandidateStorage.getByRequisitionId(requisitionId);
    } else {
      candidates = await CandidateStorage.getAll();
    }
    const nonConfidential = candidates.filter(
      (c) => c.isConfidential !== true && c.candidateType !== "confidential",
    );
    res.json(nonConfidential);
  } catch (error) {
    console.error("Error fetching candidates:", error);
    res.status(500).json({ error: "Failed to fetch candidates" });
  }
});

router.get("/trainers", async (_req, res) => {
  try {
    const trainers = await CandidateStorage.getTrainers();
    res.json(trainers);
  } catch (error) {
    console.error("Error fetching trainers:", error);
    res.status(500).json({ error: "Failed to fetch trainers" });
  }
});

router.get("/candidates/:id", async (req, res) => {
  try {
    const candidate = await CandidateStorage.getById(req.params.id);
    if (!candidate) {
      res.status(404).json({ error: "Candidate not found" }); return;
    }
    res.json(candidate);
  } catch (error) {
    console.error("Error fetching candidate:", error);
    res.status(500).json({ error: "Failed to fetch candidate" });
  }
});

// All applications belonging to the same person as the given candidate,
// matched by email (case-insensitive). One candidate row == one application;
// shared email is the person identity across applications.
router.get("/candidates/:id/applications", async (req, res) => {
  try {
    const candidate =
      (await CandidateStorage.getById(req.params.id)) ||
      (await CandidateStorage.getByCandidateId(req.params.id));
    if (!candidate) {
      res.status(404).json({ error: "Candidate not found" }); return;
    }
    const rows = await db
      .select()
      .from(candidatesTable)
      .where(
        and(
          sql`lower(${candidatesTable.email}) = lower(${candidate.email})`,
          isNull(candidatesTable.deletedAt),
        ),
      );
    const applications = rows
      .filter((c) => c.isConfidential !== true && c.candidateType !== "confidential")
      .map((c) => ({
        id: c.id,
        candidateId: c.candidateId,
        requisitionId: c.requisitionId,
        positionApplied: c.positionApplied || c.jobOpening || "",
        applicationId: c.applicationId,
        applicationDate: c.applicationDate || c.appliedDate || "",
        status: c.status,
        subStatus: c.subStatus,
        workLocation: c.workLocation,
        documentStatus: c.documentStatus,
        isCurrent: c.candidateId === candidate.candidateId,
      }))
      .sort((a, b) => (a.applicationDate < b.applicationDate ? 1 : -1));
    res.json(applications);
  } catch (error) {
    console.error("Error fetching candidate applications:", error);
    res.status(500).json({ error: "Failed to fetch applications" });
  }
});

router.post("/candidates", async (req, res) => {
  try {
    const parsed = createCandidateSchema.safeParse(req.body);
    if (!parsed.success) {
      const messages = parsed.error.errors.map((e) => `${e.path.join(".")}: ${e.message}`);
      res.status(400).json({ error: "Validation failed", details: messages }); return;
    }
    const { createdAt, updatedAt, ...rest } = parsed.data;
    const candidateData = {
      id: crypto.randomUUID(),
      ...rest,
      // Empty requisitionId means an unassigned lead — store NULL so the FK
      // constraint is satisfied and Not Assigned filtering picks it up.
      requisitionId: rest.requisitionId && rest.requisitionId.trim() !== "" ? rest.requisitionId : null,
      createdAt: createdAt ? new Date(createdAt as string) : new Date(),
      updatedAt: updatedAt ? new Date(updatedAt as string) : new Date(),
    };
    const candidate = await CandidateStorage.create(candidateData);
    res.status(201).json(candidate);
  } catch (error) {
    if (isUniqueViolation(error)) {
      const field = uniqueViolationField(error);
      res.status(409).json({ error: `A candidate with this ${field} already exists` }); return;
    }
    console.error("Error creating candidate:", error);
    res.status(500).json({ error: "Failed to create candidate" });
  }
});

router.put("/candidates/:id", async (req, res) => {
  try {
    const candidateData = {
      ...req.body,
      updatedAt: req.body.updatedAt ? new Date(req.body.updatedAt) : new Date(),
    };
    if (req.body.createdAt) {
      candidateData.createdAt = new Date(req.body.createdAt);
    }
    const updated = await CandidateStorage.update(req.params.id, candidateData);
    if (!updated) {
      res.status(404).json({ error: "Candidate not found" }); return;
    }
    res.json(updated);
  } catch (error) {
    console.error("Error updating candidate:", error);
    res.status(500).json({ error: "Failed to update candidate" });
  }
});

router.post("/candidates/:id/prehire-complete", async (req, res) => {
  try {
    const existing = await CandidateStorage.getById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: "Candidate not found" }); return;
    }
    const domainId = existing.domainId || (await generateDomainId(existing));
    const updated = await CandidateStorage.update(req.params.id, {
      domainId,
      status: PREHIRE_COMPLETED_STATUS,
      subStatus: PREHIRE_COMPLETED_STATUS,
    });
    res.json(updated);
  } catch (error) {
    console.error("Error completing PreHire validation:", error);
    res.status(500).json({ error: "Failed to complete PreHire validation" });
  }
});

router.delete("/candidates/:id", async (req, res) => {
  try {
    await CandidateStorage.delete(req.params.id);
    res.status(204).send();
  } catch (error) {
    console.error("Error deleting candidate:", error);
    res.status(500).json({ error: "Failed to delete candidate" });
  }
});

router.post("/candidates/bulk-reject", async (req, res) => {
  try {
    const { candidateIds, rejectionCategory, rejectionReason, performedBy } = req.body;
    if (!candidateIds || !Array.isArray(candidateIds) || candidateIds.length === 0) {
      res.status(400).json({ error: "candidateIds array is required" }); return;
    }
    const result = await withTransaction(async (tx) => {
      const updated = await tx
        .update(candidatesTable)
        .set({
          status: 'Rejected / Withdraw',
          rejectionCategory,
          rejectionReason,
          withdrawnDate: new Date().toISOString().split('T')[0],
          updatedAt: new Date(),
        })
        .where(and(inArray(candidatesTable.id, candidateIds), isNull(candidatesTable.deletedAt)))
        .returning();

      const timelineEvents = candidateIds.map((id: string) => ({
        id: `tl-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        candidateId: id,
        eventType: "rejection",
        fromValue: null,
        toValue: "Rejected / Withdraw",
        fieldName: "status",
        notes: `${rejectionCategory}: ${rejectionReason}`,
        performedBy: performedBy || "System",
        performedByRole: "Recruiter",
      }));
      if (timelineEvents.length > 0) {
        await tx.insert(candidateTimeline).values(timelineEvents);
      }
      return updated;
    });

    res.json({ updated: result.length, candidates: result });
  } catch (error) {
    console.error("Error bulk rejecting candidates:", error);
    res.status(500).json({ error: "Failed to bulk reject candidates" });
  }
});

router.post("/candidates/bulk-update-status", async (req, res) => {
  try {
    const { candidateIds, status, performedBy, notes } = req.body;
    if (!candidateIds || !Array.isArray(candidateIds) || candidateIds.length === 0) {
      res.status(400).json({ error: "candidateIds array is required" }); return;
    }
    const result = await withTransaction(async (tx) => {
      const updated = await tx
        .update(candidatesTable)
        .set({ status, updatedAt: new Date() })
        .where(and(inArray(candidatesTable.id, candidateIds), isNull(candidatesTable.deletedAt)))
        .returning();

      const timelineEvents = candidateIds.map((id: string) => ({
        id: `tl-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        candidateId: id,
        eventType: "status_change",
        fromValue: null,
        toValue: status,
        fieldName: "status",
        notes: notes || null,
        performedBy: performedBy || "System",
        performedByRole: "Recruiter",
      }));
      if (timelineEvents.length > 0) {
        await tx.insert(candidateTimeline).values(timelineEvents);
      }
      return updated;
    });

    res.json({ updated: result.length, candidates: result });
  } catch (error) {
    console.error("Error bulk updating candidates:", error);
    res.status(500).json({ error: "Failed to bulk update candidates" });
  }
});

router.get("/candidates/:candidateId/timeline", async (req, res) => {
  try {
    const timeline = await CandidateTimelineStorage.getByCandidate(req.params.candidateId);
    res.json(timeline);
  } catch (error) {
    console.error("Error fetching candidate timeline:", error);
    res.status(500).json({ error: "Failed to fetch timeline" });
  }
});

router.post("/candidates/:candidateId/timeline", async (req, res) => {
  try {
    const event = {
      id: `tl-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      candidateId: req.params.candidateId,
      ...req.body,
    };
    const result = await CandidateTimelineStorage.create(event);
    res.status(201).json(result);
  } catch (error) {
    console.error("Error creating timeline event:", error);
    res.status(500).json({ error: "Failed to create timeline event" });
  }
});

router.get("/candidates/:candidateId/documents", async (req, res) => {
  try {
    const documents = await CandidateDocumentStorage.getByCandidateId(req.params.candidateId);
    res.json(documents);
  } catch (error) {
    console.error("Error fetching candidate documents:", error);
    res.status(500).json({ error: "Failed to fetch documents" });
  }
});

router.post("/candidates/:candidateId/documents", async (req, res) => {
  try {
    const document = await CandidateDocumentStorage.create({
      ...req.body,
      candidateId: req.params.candidateId,
    });
    res.status(201).json(document);
  } catch (error) {
    console.error("Error creating document:", error);
    res.status(500).json({ error: "Failed to create document" });
  }
});

router.get("/candidates/:candidateId/offers", async (req, res) => {
  try {
    const offers = await CandidateOfferStorage.getByCandidateId(req.params.candidateId);
    res.json(offers);
  } catch (error) {
    console.error("Error fetching candidate offers:", error);
    res.status(500).json({ error: "Failed to fetch offers" });
  }
});

router.post("/candidates/:candidateId/offers", async (req, res) => {
  try {
    const offerData = {
      ...req.body,
      candidateId: req.params.candidateId,
      sentDate: req.body.sentDate ? new Date(req.body.sentDate) : undefined,
      acceptedDate: req.body.acceptedDate ? new Date(req.body.acceptedDate) : undefined,
      rejectedDate: req.body.rejectedDate ? new Date(req.body.rejectedDate) : undefined,
      createdAt: req.body.createdAt ? new Date(req.body.createdAt) : new Date(),
    };
    const offer = await CandidateOfferStorage.create(offerData);
    res.status(201).json(offer);
  } catch (error) {
    console.error("Error creating offer:", error);
    res.status(500).json({ error: "Failed to create offer" });
  }
});

router.get("/candidates/:candidateId/communications", async (req, res) => {
  try {
    const communications = await CandidateCommunicationStorage.getByCandidateId(req.params.candidateId);
    res.json(communications);
  } catch (error) {
    console.error("Error fetching candidate communications:", error);
    res.status(500).json({ error: "Failed to fetch communications" });
  }
});

router.get("/candidates/:candidateId/tasks", async (req, res) => {
  try {
    const tasks = await CandidateTaskStorage.getByCandidateId(req.params.candidateId);
    res.json(tasks);
  } catch (error) {
    console.error("Error fetching candidate tasks:", error);
    res.status(500).json({ error: "Failed to fetch tasks" });
  }
});

export default router;
