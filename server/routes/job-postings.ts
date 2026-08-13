import { Router, type IRouter } from "express";
import {
  JobPostingStorage,
  RequisitionStorage,
  recomputeRequisitionPostingState,
  withTransaction,
} from "../storage.js";

const router: IRouter = Router();

function todayISO(): string {
  return new Date().toISOString().split('T')[0];
}

type PostingLike = {
  id?: string | null;
  postingType?: string | null;
  status?: string | null;
  endDate?: string | null;
  createdAt?: string | Date | null;
  updatedAt?: string | Date | null;
};

// A posting is *eligible* to be the Active one when it is Published, not
// past its end_date, and (implicitly) not soft-deleted. Non-eligible rows
// are always Inactive.
function isEligibleForActive(p: PostingLike): boolean {
  if (p.status !== 'Published') return false;
  const trimmed = p.endDate ? String(p.endDate).trim() : '';
  if (!trimmed) return true;
  return trimmed >= todayISO();
}

function tsOrZero(v: string | Date | null | undefined): number {
  if (!v) return 0;
  const d = v instanceof Date ? v : new Date(v);
  const t = d.getTime();
  return Number.isFinite(t) ? t : 0;
}

// Group-aware status derivation: per (requisition, posting-type family),
// at most ONE posting may be Active at a time. Type families are External
// and Internal (the " - Remote" variant lives in the same family as its
// non-remote counterpart). Among eligible postings in a family, the most
// recently created wins; everyone else, including ineligible rows, is
// Inactive. Pure function so it can be unit-tested.
export function computePostingStatusesForRequisition<T extends PostingLike>(
  postings: T[],
): Map<string, 'Active' | 'Inactive'> {
  const result = new Map<string, 'Active' | 'Inactive'>();
  const byFamily = new Map<string, T[]>();
  for (const p of postings) {
    if (!p.id) continue;
    result.set(p.id, 'Inactive');
    if (!isEligibleForActive(p)) continue;
    // Only External / Internal rows are eligible to ever be Active. Any
    // other (or null) posting_type stays Inactive — guards against future
    // values silently winning a bucket.
    if (p.postingType !== 'External' && p.postingType !== 'Internal') continue;
    const family = p.postingType;
    if (!byFamily.has(family)) byFamily.set(family, []);
    byFamily.get(family)!.push(p);
  }
  for (const eligible of byFamily.values()) {
    // Latest createdAt wins; fall back to updatedAt, then id desc, so the
    // tie-break is deterministic across calls.
    eligible.sort((a, b) => {
      const dc = tsOrZero(b.createdAt) - tsOrZero(a.createdAt);
      if (dc !== 0) return dc;
      const du = tsOrZero(b.updatedAt) - tsOrZero(a.updatedAt);
      if (du !== 0) return du;
      return String(b.id ?? '').localeCompare(String(a.id ?? ''));
    });
    const winner = eligible[0];
    if (winner?.id) result.set(winner.id, 'Active');
  }
  return result;
}

function attachStatuses<T extends PostingLike>(
  rows: T[],
): Array<T & { postingStatus: 'Active' | 'Inactive' }> {
  const statuses = computePostingStatusesForRequisition(rows);
  return rows.map((r) => ({
    ...r,
    postingStatus: (r.id && statuses.get(r.id)) || 'Inactive',
  }));
}

function normalizeDate(v: unknown): string | null {
  if (v == null) return null;
  const s = String(v).trim();
  return s.length > 0 ? s : null;
}

// Standard overlap rule: newStart <= existingEnd && newEnd >= existingStart.
// Open-ended semantics: a missing start/end on either side extends to
// -infinity / +infinity respectively.
async function hasOverlappingPosting(
  requisitionId: string,
  postingType: string | null,
  startDate: string | null,
  endDate: string | null,
  excludePostingId?: string,
): Promise<boolean> {
  if (postingType !== 'External' && postingType !== 'Internal') return false;
  const existingForReq = await JobPostingStorage.getByRequisitionId(requisitionId);
  return existingForReq.some((p) => {
    if (excludePostingId && p.id === excludePostingId) return false;
    if (p.postingType !== postingType) return false;
    const eStart = normalizeDate(p.startDate);
    const eEnd = normalizeDate(p.endDate);
    const startsBeforeExistingEnds =
      startDate == null || eEnd == null || startDate <= eEnd;
    const endsAfterExistingStarts =
      endDate == null || eStart == null || endDate >= eStart;
    return startsBeforeExistingEnds && endsAfterExistingStarts;
  });
}

router.get("/requisitions/:id/job-postings", async (req, res) => {
  try {
    const requisition = await RequisitionStorage.getById(req.params.id);
    if (!requisition) {
      res.status(404).json({ error: "Requisition not found" });
      return;
    }
    const rows = await JobPostingStorage.getByRequisitionId(req.params.id);
    res.json(attachStatuses(rows));
  } catch (error) {
    console.error("Error fetching job postings:", error);
    res.status(500).json({ error: "Failed to fetch job postings" });
  }
});

router.post("/requisitions/:id/job-postings", async (req, res) => {
  try {
    const requisition = await RequisitionStorage.getById(req.params.id);
    if (!requisition) {
      res.status(404).json({ error: "Requisition not found" });
      return;
    }
    const body = { ...req.body };

    // Hard-stop: reject a new posting whose date window overlaps an existing
    // non-deleted posting on the same requisition with the same Posting Type.
    const overlaps = await hasOverlappingPosting(
      req.params.id,
      body.postingType ?? null,
      normalizeDate(body.startDate),
      normalizeDate(body.endDate),
    );
    if (overlaps) {
      res
        .status(409)
        .json({ error: "A Job posting record already exists for same time period." });
      return;
    }

    const id = `jp-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const linkId = body.jobPostingLinkId || `jpl-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const created = await withTransaction(async (tx) => {
      const row = await JobPostingStorage.create({
        id,
        requisitionId: req.params.id,
        jobPostingLinkId: linkId,
        postingTitle: body.postingTitle ?? requisition.jobTitle ?? null,
        positionType: body.positionType ?? requisition.requisitionType ?? null,
        postingType: body.postingType ?? null,
        city: body.city ?? null,
        state: body.state ?? null,
        country: body.country ?? null,
        // Canonicalize date columns at the API boundary: persist NULL for
        // null/undefined/'' so every read path can use `IS NULL` semantics
        // without needing the historical empty-string fallback.
        startDate: normalizeDate(body.startDate),
        endDate: normalizeDate(body.endDate),
        internalStartDate: normalizeDate(body.internalStartDate),
        internalEndDate: normalizeDate(body.internalEndDate),
        externalStartDate: normalizeDate(body.externalStartDate),
        externalEndDate: normalizeDate(body.externalEndDate),
        isRemote: body.isRemote === true,
        content: body.content ?? null,
        status: body.status ?? 'Draft',
      }, tx as any);
      await recomputeRequisitionPostingState(req.params.id, tx as any);
      return row;
    });
    const siblings = await JobPostingStorage.getByRequisitionId(req.params.id);
    const statuses = computePostingStatusesForRequisition(siblings);
    res.status(201).json({ ...created, postingStatus: (created.id && statuses.get(created.id)) || 'Inactive' });
  } catch (error) {
    console.error("Error creating job posting:", error);
    res.status(500).json({ error: "Failed to create job posting" });
  }
});

router.get("/job-postings/:postingId", async (req, res) => {
  try {
    const row = await JobPostingStorage.getById(req.params.postingId);
    if (!row) {
      res.status(404).json({ error: "Job posting not found" });
      return;
    }
    const siblings = await JobPostingStorage.getByRequisitionId(row.requisitionId);
    const statuses = computePostingStatusesForRequisition(siblings);
    res.json({ ...row, postingStatus: statuses.get(row.id) || 'Inactive' });
  } catch (error) {
    console.error("Error fetching job posting:", error);
    res.status(500).json({ error: "Failed to fetch job posting" });
  }
});

router.put("/job-postings/:postingId", async (req, res) => {
  try {
    const existing = await JobPostingStorage.getById(req.params.postingId);
    if (!existing) {
      res.status(404).json({ error: "Job posting not found" });
      return;
    }
    const body = { ...req.body };
    delete body.id;
    delete body.requisitionId;
    delete body.postingStatus;
    if ('isRemote' in body) body.isRemote = body.isRemote === true;
    // Canonicalize date columns at the API boundary on updates too.
    for (const dateKey of [
      'startDate',
      'endDate',
      'internalStartDate',
      'internalEndDate',
      'externalStartDate',
      'externalEndDate',
    ] as const) {
      if (dateKey in body) body[dateKey] = normalizeDate(body[dateKey]);
    }

    // Hard-stop: reject an edit whose date window overlaps another non-deleted
    // posting on the same requisition with the same Posting Type. Exclude the
    // row being edited from the overlap check.
    const nextType =
      'postingType' in body ? body.postingType ?? null : existing.postingType ?? null;
    const nextStart = normalizeDate(
      'startDate' in body ? body.startDate : existing.startDate,
    );
    const nextEnd = normalizeDate(
      'endDate' in body ? body.endDate : existing.endDate,
    );
    const overlaps = await hasOverlappingPosting(
      existing.requisitionId,
      nextType,
      nextStart,
      nextEnd,
      req.params.postingId,
    );
    if (overlaps) {
      res
        .status(409)
        .json({ error: "A Job posting record already exists for same time period." });
      return;
    }

    const updated = await withTransaction(async (tx) => {
      const row = await JobPostingStorage.update(req.params.postingId, body, tx as any);
      await recomputeRequisitionPostingState(existing.requisitionId, tx as any);
      return row;
    });
    const siblings = await JobPostingStorage.getByRequisitionId(existing.requisitionId);
    const statuses = computePostingStatusesForRequisition(siblings);
    res.json({ ...updated, postingStatus: (updated.id && statuses.get(updated.id)) || 'Inactive' });
  } catch (error) {
    console.error("Error updating job posting:", error);
    res.status(500).json({ error: "Failed to update job posting" });
  }
});

router.delete("/job-postings/:postingId", async (req, res) => {
  try {
    const existing = await JobPostingStorage.getById(req.params.postingId);
    await withTransaction(async (tx) => {
      await JobPostingStorage.delete(req.params.postingId, tx as any);
      if (existing) {
        await recomputeRequisitionPostingState(existing.requisitionId, tx as any);
      }
    });
    res.status(204).send();
  } catch (error) {
    console.error("Error deleting job posting:", error);
    res.status(500).json({ error: "Failed to delete job posting" });
  }
});

export default router;
