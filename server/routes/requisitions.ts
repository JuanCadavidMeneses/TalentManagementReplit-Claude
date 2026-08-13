import { Router, type IRouter } from "express";
import { RequisitionStorage, CandidateStorage, FoundationObjectStorage } from "../storage.js";
import { jobTitleCode } from "../utils/jobTitleCode.js";

const router: IRouter = Router();

const ALLOWED_REQ_STATUSES = ['Open', 'Pending Approval', 'Rejected', 'Cancelled', 'Closed'] as const;
type AllowedReqStatus = (typeof ALLOWED_REQ_STATUSES)[number];

function normalizeStatus(status: unknown): AllowedReqStatus | null {
  if (typeof status !== 'string') return null;
  return (ALLOWED_REQ_STATUSES as readonly string[]).includes(status)
    ? (status as AllowedReqStatus)
    : null;
}

let workLocationCache: {
  codes: Set<string>;
  namesByCode: Map<string, string>;
  loadedAt: number;
} | null = null;
const WORK_LOCATION_CACHE_TTL_MS = 60_000;

async function getWorkLocationCache(): Promise<{
  codes: Set<string>;
  namesByCode: Map<string, string>;
}> {
  const now = Date.now();
  if (workLocationCache && now - workLocationCache.loadedAt < WORK_LOCATION_CACHE_TTL_MS) {
    return workLocationCache;
  }
  const rows = await FoundationObjectStorage.getByType('work_location');
  // "Active" = endDate not set, or endDate is in the future. Foundation
  // objects use ISO yyyy-mm-dd strings for endDate.
  const today = new Date().toISOString().split('T')[0];
  const active = rows.filter((r) => !r.endDate || r.endDate >= today);
  const codes = new Set<string>(active.map((r) => r.code));
  const namesByCode = new Map<string, string>();
  for (const r of active) {
    if (r.code && r.name) namesByCode.set(r.code, r.name);
  }
  workLocationCache = { codes, namesByCode, loadedAt: now };
  return workLocationCache;
}

async function isValidWorkLocationCode(code: unknown): Promise<boolean> {
  if (typeof code !== 'string' || code.trim() === '') return false;
  const { codes } = await getWorkLocationCache();
  return codes.has(code.trim());
}

async function resolveWorkLocationName(code: unknown): Promise<string | null> {
  if (typeof code !== 'string' || code.trim() === '') return null;
  const { namesByCode } = await getWorkLocationCache();
  return namesByCode.get(code.trim()) ?? null;
}

function hasNonEmptyLocation(body: Record<string, unknown>): boolean {
  if (!Object.prototype.hasOwnProperty.call(body, 'location')) return false;
  const value = body.location;
  return typeof value === 'string' && value.trim() !== '';
}

// Server-side invariant: any record persisted with posting in
// ('Published','Confidential') must carry a non-null jobPostingLinkId.
// Clients are expected to set this themselves, but we enforce it here as
// a final guard so a buggy or third-party caller can never break the
// View Job Posting / Share dialog rendering. Reuses confidentialLinkId
// when present so the apply URL remains stable.
function ensureJobPostingLinkId(
  body: Record<string, unknown>,
  existing?: { posting?: string | null; jobPostingLinkId?: string | null; confidentialLinkId?: string | null } | null,
): void {
  const effectivePosting = (body.posting ?? existing?.posting) as string | null | undefined;
  if (effectivePosting !== 'Published' && effectivePosting !== 'Confidential') return;

  const incomingHasLinkIdKey = Object.prototype.hasOwnProperty.call(body, 'jobPostingLinkId');
  const incomingLinkId = incomingHasLinkIdKey ? (body.jobPostingLinkId as string | null | undefined) : undefined;
  const effectiveLinkId =
    (incomingHasLinkIdKey ? incomingLinkId : existing?.jobPostingLinkId) ?? null;
  if (effectiveLinkId) return;

  const incomingConfId = (body.confidentialLinkId as string | null | undefined) ?? existing?.confidentialLinkId ?? null;
  body.jobPostingLinkId = incomingConfId || crypto.randomUUID();
}

router.get("/requisitions", async (_req, res) => {
  try {
    const requisitions = await RequisitionStorage.getAll();
    const filtered = requisitions.filter((r) => normalizeStatus(r.status) !== null);
    res.json(filtered);
  } catch (error) {
    console.error("Error fetching requisitions:", error);
    res.status(500).json({ error: "Failed to fetch requisitions" });
  }
});

router.get("/requisitions/distinct-values", async (req, res) => {
  try {
    const field = String(req.query.field || '');
    if (field !== 'jobTitle' && field !== 'hiringManager' && field !== 'requisitionOwner') {
      res.status(400).json({
        error: "Query parameter 'field' must be 'jobTitle', 'hiringManager', or 'requisitionOwner'.",
      });
      return;
    }
    let values = await RequisitionStorage.getDistinctValues(field);
    if (field === 'hiringManager' || field === 'requisitionOwner') {
      values = values.filter(
        (v: string) => !/confidential/i.test(v),
      );
      res.json(values);
      return;
    }
    // Job Title: return [{ name, code }] using a deterministic dummy code so
    // the UI can render each option as `Name (Code)`. Same title always
    // produces the same code, so no DB column is needed.
    const withCodes = values.map((name: string) => ({
      name,
      code: jobTitleCode(name),
    }));
    res.json(withCodes);
  } catch (error) {
    console.error("Error fetching distinct requisition values:", error);
    res.status(500).json({ error: "Failed to fetch distinct values" });
  }
});

router.get("/requisitions/team-options", async (_req, res) => {
  try {
    const rows = await RequisitionStorage.getAll();
    const collectDistinct = (
      getter: (r: (typeof rows)[number]) => string | null | undefined,
    ): string[] => {
      const set = new Set<string>();
      for (const r of rows) {
        const raw = getter(r);
        if (typeof raw !== "string") continue;
        const trimmed = raw.trim();
        if (trimmed) set.add(trimmed);
      }
      return Array.from(set).sort((a, b) =>
        a.localeCompare(b, undefined, { sensitivity: "base" }),
      );
    };
    res.json({
      primaryRecruiters: collectDistinct((r) => r.primaryRecruiter),
      recruitingTeams: collectDistinct((r) => r.recruitingTeam),
      primaryCoordinators: collectDistinct((r) => r.primaryCoordinator),
      coordinatorTeams: collectDistinct((r) => r.coordinatorTeam),
      hiringManagerTeams: collectDistinct((r) => r.hiringManagerTeam),
    });
  } catch (error) {
    console.error("Error fetching requisition team options:", error);
    res.status(500).json({ error: "Failed to fetch team options" });
  }
});

interface ApprovalEntry {
  approver?: string | null;
  approverName?: string | null;
  approverDomainId?: string | null;
  domainId?: string | null;
}

function extractApproverFrom(value: unknown, set: Set<string>): void {
  if (!Array.isArray(value)) return;
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const entry = item as ApprovalEntry;
    const candidates = [
      entry.approverDomainId,
      entry.domainId,
      entry.approver,
      entry.approverName,
    ];
    for (const c of candidates) {
      if (typeof c === "string") {
        const trimmed = c.trim();
        if (trimmed && trimmed.toLowerCase() !== "current user") {
          set.add(trimmed);
        }
      }
    }
  }
}

router.get("/requisitions/domain-ids", async (_req, res) => {
  try {
    const rows = await RequisitionStorage.getAll();
    const set = new Set<string>();
    const addIfValid = (raw: unknown) => {
      if (typeof raw !== "string") return;
      const trimmed = raw.trim();
      if (!trimmed) return;
      set.add(trimmed);
    };
    for (const r of rows) {
      addIfValid(r.hiringManager);
      addIfValid(r.trainer);
      addIfValid(r.requisitionOwner);
      addIfValid(r.primaryRecruiter);
      addIfValid(r.primaryCoordinator);
      extractApproverFrom(r.approvals, set);
      extractApproverFrom(r.approvalHistory, set);
    }
    const values = Array.from(set).sort((a, b) =>
      a.localeCompare(b, undefined, { sensitivity: "base" }),
    );
    res.json(values);
  } catch (error) {
    console.error("Error fetching domain ids:", error);
    res.status(500).json({ error: "Failed to fetch domain ids" });
  }
});

router.get("/requisitions/:id", async (req, res) => {
  try {
    const requisition = await RequisitionStorage.getById(req.params.id);
    if (!requisition) {
      res.status(404).json({ error: "Requisition not found" }); return;
    }
    res.json(requisition);
  } catch (error) {
    console.error("Error fetching requisition:", error);
    res.status(500).json({ error: "Failed to fetch requisition" });
  }
});

router.post("/requisitions", async (req, res) => {
  try {
    const id = `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const body = { ...req.body };
    if (body.status !== undefined) {
      const normalized = normalizeStatus(body.status);
      if (!normalized) {
        body.status = 'Pending Approval';
      }
    } else {
      body.status = 'Pending Approval';
    }
    // Confidential requisitions skip the approval flow entirely: they must
    // never be created in Pending Approval or Rejected. Force Open here.
    if (body.isConfidential === true) {
      body.status = 'Open';
    }
    if (!(await isValidWorkLocationCode(body.workLocation))) {
      res.status(400).json({
        error:
          "Work Location is required and must reference an active foundation-object work location code.",
      });
      return;
    }
    if (!hasNonEmptyLocation(body)) {
      const derivedName = await resolveWorkLocationName(body.workLocation);
      if (derivedName) {
        body.location = derivedName;
      }
    }
    ensureJobPostingLinkId(body);
    const requisition = await RequisitionStorage.create({ id, ...body });
    res.status(201).json(requisition);
  } catch (error) {
    console.error("Error creating requisition:", error);
    res.status(500).json({ error: "Failed to create requisition" });
  }
});

router.put("/requisitions/:id", async (req, res) => {
  try {
    const body = { ...req.body };
    if (body.status !== undefined) {
      const normalized = normalizeStatus(body.status);
      if (!normalized) {
        res.status(400).json({
          error: `Invalid status "${String(body.status)}". Allowed values: ${ALLOWED_REQ_STATUSES.join(', ')}.`,
        });
        return;
      }
      body.status = normalized;
    }
    const existing = await RequisitionStorage.getById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: "Requisition not found" }); return;
    }
    // Confidential requisitions skip the approval flow. Silently ignore any
    // attempt to set status to Pending Approval or Rejected, regardless of
    // whether the existing row or the incoming payload marks the req as
    // confidential.
    const effectiveIsConfidential =
      existing.isConfidential === true || body.isConfidential === true;
    if (effectiveIsConfidential && (body.status === 'Pending Approval' || body.status === 'Rejected')) {
      delete body.status;
    }
    const workLocationProvided = Object.prototype.hasOwnProperty.call(body, 'workLocation');
    const effectiveWorkLocation = workLocationProvided
      ? body.workLocation
      : existing.workLocation;
    if (!(await isValidWorkLocationCode(effectiveWorkLocation))) {
      res.status(400).json({
        error:
          "Work Location is required and must reference an active foundation-object work location code.",
      });
      return;
    }
    if (workLocationProvided && !hasNonEmptyLocation(body)) {
      const derivedName = await resolveWorkLocationName(body.workLocation);
      if (derivedName) {
        body.location = derivedName;
      }
    }
    ensureJobPostingLinkId(body, existing);
    const updated = await RequisitionStorage.update(req.params.id, body);
    if (!updated) {
      res.status(404).json({ error: "Requisition not found" }); return;
    }
    res.json(updated);
  } catch (error) {
    console.error("Error updating requisition:", error);
    res.status(500).json({ error: "Failed to update requisition" });
  }
});

router.delete("/requisitions/:id", async (req, res) => {
  try {
    await RequisitionStorage.delete(req.params.id);
    res.status(204).send();
  } catch (error) {
    console.error("Error deleting requisition:", error);
    res.status(500).json({ error: "Failed to delete requisition" });
  }
});

router.get("/requisitions/:id/candidates", async (req, res) => {
  try {
    const requisition = await RequisitionStorage.getById(req.params.id);
    if (!requisition) {
      res.status(404).json({ error: "Requisition not found" }); return;
    }
    const candidates = await CandidateStorage.getByRequisitionId(requisition.requisitionId);
    res.json(candidates);
  } catch (error) {
    console.error("Error fetching requisition candidates:", error);
    res.status(500).json({ error: "Failed to fetch candidates" });
  }
});

export default router;
