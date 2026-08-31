import { db } from "@workspace/db";
import {
  candidates,
  candidateTimeline,
  candidateDocuments,
  candidateOffers,
  candidateCommunications,
  candidateTasks,
  requisitions,
  foundationObjects,
  jobPostings,
  letterTemplates,
  emailTemplates,
  offerApprovals,
  recruitmentRoles,
  roleUsers,
} from "@workspace/db/schema";
import { eq, inArray, desc, and, isNull, sql, asc } from "drizzle-orm";

export { db };

/**
 * Wrap a multi-step write in a transaction. Re-export so route handlers
 * can compose multi-table writes atomically without importing drizzle directly.
 */
export const withTransaction = db.transaction.bind(db);

const activeCandidates = isNull(candidates.deletedAt);
const activeRequisitions = isNull(requisitions.deletedAt);
const activeJobPostings = isNull(jobPostings.deletedAt);

export class CandidateStorage {
  static async getAll() {
    return await db.select().from(candidates).where(activeCandidates);
  }

  static async getById(id: string) {
    const results = await db
      .select()
      .from(candidates)
      .where(and(eq(candidates.id, id), activeCandidates));
    return results[0] || null;
  }

  static async getByCandidateId(candidateId: string) {
    const results = await db
      .select()
      .from(candidates)
      .where(and(eq(candidates.candidateId, candidateId), activeCandidates));
    return results[0] || null;
  }

  static async getByRequisitionId(requisitionId: string) {
    return await db
      .select()
      .from(candidates)
      .where(and(eq(candidates.requisitionId, requisitionId), activeCandidates));
  }

  static async create(candidate: any) {
    const result = await db.insert(candidates).values(candidate).returning();
    return result[0];
  }

  static async update(id: string, candidate: any) {
    const result = await db
      .update(candidates)
      .set({ ...candidate, updatedAt: new Date() })
      .where(eq(candidates.id, id))
      .returning();
    return result[0];
  }

  /** Soft delete (default). Use forceDelete to permanently remove. */
  static async delete(id: string) {
    await db
      .update(candidates)
      .set({ deletedAt: new Date() })
      .where(eq(candidates.id, id));
  }

  static async forceDelete(id: string) {
    await db.delete(candidates).where(eq(candidates.id, id));
  }

  static async count() {
    const [row] = await db
      .select({ c: sql<number>`count(*)::int` })
      .from(candidates)
      .where(activeCandidates);
    return row?.c ?? 0;
  }

  static async bulkUpdateStatus(ids: string[], status: string, updates: any = {}) {
    if (ids.length === 0) return [];
    const result = await db
      .update(candidates)
      .set({ status, ...updates, updatedAt: new Date() })
      .where(inArray(candidates.id, ids))
      .returning();
    return result;
  }

  static async getTrainers() {
    const rows = await db
      .select({
        id: candidates.id,
        firstName: candidates.firstName,
        lastName: candidates.lastName,
        fullName: candidates.fullName,
      })
      .from(candidates)
      .where(and(eq(candidates.currentJobTitle, 'Trainer'), activeCandidates));

    const stripDiacritics = (s: string) =>
      s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const slug = (s: string) =>
      stripDiacritics(s)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '');

    const seen = new Map<string, { id: string; firstName: string; lastName: string; displayValue: string }>();
    for (const row of rows) {
      let first = (row.firstName ?? '').trim();
      let last = (row.lastName ?? '').trim();
      if ((!first || !last) && row.fullName) {
        const parts = row.fullName.trim().split(/\s+/);
        if (!first) first = parts[0] ?? '';
        if (!last && parts.length > 1) last = parts.slice(1).join(' ');
      }
      const firstSlug = slug(first);
      const lastSlug = slug(last);
      if (!firstSlug || !lastSlug) continue;
      const display = `${firstSlug}.${lastSlug}`;
      if (seen.has(display)) continue;
      seen.set(display, {
        id: row.id,
        firstName: first,
        lastName: last,
        displayValue: display,
      });
    }
    return Array.from(seen.values()).sort((a, b) =>
      a.displayValue.localeCompare(b.displayValue),
    );
  }

  static async bulkReject(ids: string[], rejectionCategory: string, rejectionReason: string) {
    if (ids.length === 0) return [];
    const result = await db
      .update(candidates)
      .set({
        status: 'Rejected / Withdraw',
        rejectionCategory,
        rejectionReason,
        withdrawnDate: new Date().toISOString().split('T')[0],
        updatedAt: new Date(),
      })
      .where(inArray(candidates.id, ids))
      .returning();
    return result;
  }
}

export class CandidateTimelineStorage {
  static async getByCandidate(candidateId: string) {
    return await db
      .select()
      .from(candidateTimeline)
      .where(eq(candidateTimeline.candidateId, candidateId))
      .orderBy(desc(candidateTimeline.createdAt));
  }

  static async create(event: any) {
    const result = await db.insert(candidateTimeline).values(event).returning();
    return result[0];
  }

  static async createMany(events: any[]) {
    if (events.length === 0) return [];
    const result = await db.insert(candidateTimeline).values(events).returning();
    return result;
  }

  static async delete(id: string) {
    await db.delete(candidateTimeline).where(eq(candidateTimeline.id, id));
  }
}

export class CandidateDocumentStorage {
  static async getByCandidateId(candidateId: string) {
    return await db.select().from(candidateDocuments).where(eq(candidateDocuments.candidateId, candidateId));
  }

  static async getById(id: string) {
    const results = await db.select().from(candidateDocuments).where(eq(candidateDocuments.id, id));
    return results[0] || null;
  }

  static async create(document: any) {
    const result = await db.insert(candidateDocuments).values(document).returning();
    return result[0];
  }

  static async update(id: string, document: any) {
    const result = await db
      .update(candidateDocuments)
      .set(document)
      .where(eq(candidateDocuments.id, id))
      .returning();
    return result[0];
  }

  static async delete(id: string) {
    await db.delete(candidateDocuments).where(eq(candidateDocuments.id, id));
  }
}

export class CandidateOfferStorage {
  static async getByCandidateId(candidateId: string) {
    return await db.select().from(candidateOffers).where(eq(candidateOffers.candidateId, candidateId));
  }

  static async getById(id: string) {
    const results = await db.select().from(candidateOffers).where(eq(candidateOffers.id, id));
    return results[0] || null;
  }

  static async create(offer: any) {
    const result = await db.insert(candidateOffers).values(offer).returning();
    return result[0];
  }

  static async update(id: string, offer: any) {
    const result = await db
      .update(candidateOffers)
      .set(offer)
      .where(eq(candidateOffers.id, id))
      .returning();
    return result[0];
  }

  static async delete(id: string) {
    await db.delete(candidateOffers).where(eq(candidateOffers.id, id));
  }
}

export class CandidateCommunicationStorage {
  static async getByCandidateId(candidateId: string) {
    return await db.select().from(candidateCommunications).where(eq(candidateCommunications.candidateId, candidateId));
  }

  static async create(communication: any) {
    const result = await db.insert(candidateCommunications).values(communication).returning();
    return result[0];
  }

  static async delete(id: string) {
    await db.delete(candidateCommunications).where(eq(candidateCommunications.id, id));
  }
}

export class CandidateTaskStorage {
  static async getByCandidateId(candidateId: string) {
    return await db.select().from(candidateTasks).where(eq(candidateTasks.candidateId, candidateId));
  }

  static async create(task: any) {
    const result = await db.insert(candidateTasks).values(task).returning();
    return result[0];
  }

  static async update(id: string, task: any) {
    const result = await db
      .update(candidateTasks)
      .set(task)
      .where(eq(candidateTasks.id, id))
      .returning();
    return result[0];
  }

  static async delete(id: string) {
    await db.delete(candidateTasks).where(eq(candidateTasks.id, id));
  }
}

/**
 * Invariant: any requisition whose `posting` is 'Published' or 'Confidential'
 * must carry a non-null `jobPostingLinkId` so that the View Job Posting modal
 * and Share dialog can render the public apply link. The save flows already
 * enforce this on write, but historical/imported rows may have slipped through
 * with a NULL link id. This helper lazily generates and persists a link id for
 * those rows on read so the UI never has to special-case missing links.
 *
 * Performance: previously did one UPDATE per row in a loop (N+1). Now collects
 * all rows needing repair, generates ids in memory, and issues ONE multi-row
 * UPDATE via UNNEST.
 */
async function healMissingJobPostingLinkId<
  T extends {
    id: string;
    posting?: string | null;
    jobPostingLinkId?: string | null;
    confidentialLinkId?: string | null;
  },
>(row: T | null | undefined): Promise<T | null | undefined> {
  if (!row) return row;
  if (!needsHeal(row)) return row;
  const newLinkId = row.confidentialLinkId || crypto.randomUUID();
  await db
    .update(requisitions)
    .set({ jobPostingLinkId: newLinkId, updatedAt: new Date() })
    .where(eq(requisitions.id, row.id));
  return { ...row, jobPostingLinkId: newLinkId };
}

function needsHeal<
  T extends { posting?: string | null; jobPostingLinkId?: string | null },
>(row: T): boolean {
  const posting = row.posting;
  if (posting !== 'Published' && posting !== 'Confidential') return false;
  return !row.jobPostingLinkId;
}

async function healMissingJobPostingLinkIds<
  T extends {
    id: string;
    posting?: string | null;
    jobPostingLinkId?: string | null;
    confidentialLinkId?: string | null;
  },
>(rows: T[]): Promise<T[]> {
  const toHeal = rows.filter(needsHeal);
  if (toHeal.length === 0) return rows;

  const patches = toHeal.map((r) => ({
    id: r.id,
    linkId: r.confidentialLinkId || crypto.randomUUID(),
  }));

  // Per-row UPDATE. The previous "batch via UNNEST(${ids}::text[], ...)"
  // approach was broken: Drizzle's sql template expands a JS array as a
  // comma-separated placeholder tuple, not a single PG array parameter,
  // so Postgres saw `($1,$2,...,$16)::text[]` and rejected the cast
  // ("cannot cast type record to text[]"). The heal set is small in
  // practice (the bootstrap backfill ran once long ago), so N round-trips
  // is fine and avoids the array-binding sharp edge entirely.
  for (const patch of patches) {
    await db
      .update(requisitions)
      .set({ jobPostingLinkId: patch.linkId, updatedAt: new Date() })
      .where(eq(requisitions.id, patch.id));
  }

  const linkById = new Map(patches.map((p) => [p.id, p.linkId]));
  return rows.map((r) =>
    linkById.has(r.id) ? { ...r, jobPostingLinkId: linkById.get(r.id)! } : r,
  );
}

export class RequisitionStorage {
  static async getAll() {
    const rows = await db
      .select()
      .from(requisitions)
      .where(activeRequisitions);
    const healed = await healMissingJobPostingLinkIds(rows);
    // Derive per-requisition posting-status display labels from active +
    // Published + non-expired job_postings. Each requisition can surface
    // 0..2 chips: one per posting type, with " - Remote" suffix when that
    // posting's is_remote=true. Empty array means render the legacy
    // 'Not Posted' chip. See task: Posting Status Chips redesign.
    // Posting Status chips obey the "at most one Active per family per
    // requisition" rule: among published, non-expired, non-deleted postings
    // we pick a single winner per (requisition, External|Internal) by most
    // recent createdAt (then updatedAt, then id desc). Each winner emits one
    // chip — "External"/"Internal" with " - Remote" suffix when the winning
    // posting is remote. Zero winners → 'Not Posted' (rendered upstream).
    const today = new Date().toISOString().slice(0, 10);
    const livePostings = await db
      .select({
        id: jobPostings.id,
        requisitionId: jobPostings.requisitionId,
        postingType: jobPostings.postingType,
        isRemote: jobPostings.isRemote,
        createdAt: jobPostings.createdAt,
        updatedAt: jobPostings.updatedAt,
      })
      .from(jobPostings)
      .where(
        and(
          activeJobPostings,
          eq(jobPostings.status, 'Published'),
          sql`(${jobPostings.endDate} IS NULL OR ${jobPostings.endDate} = '' OR ${jobPostings.endDate} >= ${today})`,
        ),
      );
    const ts = (v: Date | string | null | undefined): number => {
      if (!v) return 0;
      const d = v instanceof Date ? v : new Date(v);
      const t = d.getTime();
      return Number.isFinite(t) ? t : 0;
    };
    // Bucket by requisition+family, then pick the winner per bucket.
    const buckets = new Map<string, typeof livePostings>();
    for (const p of livePostings) {
      if (!p.requisitionId) continue;
      if (p.postingType !== 'Internal' && p.postingType !== 'External') continue;
      const key = `${p.requisitionId}::${p.postingType}`;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key)!.push(p);
    }
    const labelsByReq = new Map<string, Set<string>>();
    const anyRemoteByReq = new Set<string>();
    for (const arr of buckets.values()) {
      arr.sort((a, b) => {
        const dc = ts(b.createdAt) - ts(a.createdAt);
        if (dc !== 0) return dc;
        const du = ts(b.updatedAt) - ts(a.updatedAt);
        if (du !== 0) return du;
        return String(b.id ?? '').localeCompare(String(a.id ?? ''));
      });
      const winner = arr[0];
      const label = `${winner.postingType}${winner.isRemote ? ' - Remote' : ''}`;
      if (!labelsByReq.has(winner.requisitionId!)) labelsByReq.set(winner.requisitionId!, new Set());
      labelsByReq.get(winner.requisitionId!)!.add(label);
      if (winner.isRemote) anyRemoteByReq.add(winner.requisitionId!);
    }
    return healed.map((r) => ({
      ...r,
      jobPostingIsRemote: anyRemoteByReq.has(r.id),
      postingStatusLabels: Array.from(labelsByReq.get(r.id) ?? []).sort(),
    }));
  }

  static async getById(id: string) {
    const results = await db
      .select()
      .from(requisitions)
      .where(and(eq(requisitions.id, id), activeRequisitions));
    return (await healMissingJobPostingLinkId(results[0])) ?? null;
  }

  static async getByRequisitionId(requisitionId: string) {
    const results = await db
      .select()
      .from(requisitions)
      .where(and(eq(requisitions.requisitionId, requisitionId), activeRequisitions));
    return (await healMissingJobPostingLinkId(results[0])) ?? null;
  }

  static async create(requisition: any) {
    const data = {
      ...requisition,
      createdAt: requisition.createdAt ? new Date(requisition.createdAt) : new Date(),
      updatedAt: requisition.updatedAt ? new Date(requisition.updatedAt) : new Date(),
    };
    const result = await db.insert(requisitions).values(data).returning();
    return result[0];
  }

  static async update(id: string, requisition: any) {
    const { createdAt, updatedAt, ...data } = requisition;
    const result = await db
      .update(requisitions)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(requisitions.id, id))
      .returning();
    return result[0];
  }

  static async getByJobPostingLinkId(linkId: string) {
    const results = await db
      .select()
      .from(requisitions)
      .where(and(eq(requisitions.jobPostingLinkId, linkId), activeRequisitions));
    return results[0] || null;
  }

  /** Soft delete. Use forceDelete to permanently remove. */
  static async delete(id: string) {
    await db
      .update(requisitions)
      .set({ deletedAt: new Date() })
      .where(eq(requisitions.id, id));
  }

  static async forceDelete(id: string) {
    await db.delete(requisitions).where(eq(requisitions.id, id));
  }

  static async count() {
    const [row] = await db
      .select({ c: sql<number>`count(*)::int` })
      .from(requisitions)
      .where(activeRequisitions);
    return row?.c ?? 0;
  }

  static async getDistinctValues(field: 'jobTitle' | 'hiringManager' | 'requisitionOwner') {
    const column =
      field === 'jobTitle'
        ? requisitions.jobTitle
        : field === 'hiringManager'
        ? requisitions.hiringManager
        : requisitions.requisitionOwner;
    const rows = await db
      .selectDistinct({ value: column })
      .from(requisitions)
      .where(activeRequisitions);
    const seen = new Set<string>();
    for (const row of rows) {
      const raw = row.value;
      if (typeof raw !== 'string') continue;
      const trimmed = raw.trim();
      if (!trimmed) continue;
      seen.add(trimmed);
    }
    return Array.from(seen).sort((a, b) =>
      a.localeCompare(b, undefined, { sensitivity: 'base' }),
    );
  }
}

type DbExecutor = typeof db;

export class JobPostingStorage {
  static async getByRequisitionId(requisitionId: string) {
    return await db
      .select()
      .from(jobPostings)
      .where(and(eq(jobPostings.requisitionId, requisitionId), activeJobPostings))
      .orderBy(desc(jobPostings.createdAt));
  }

  static async getById(id: string) {
    const results = await db
      .select()
      .from(jobPostings)
      .where(and(eq(jobPostings.id, id), activeJobPostings));
    return results[0] || null;
  }

  static async create(posting: any, executor: DbExecutor = db) {
    const data = {
      ...posting,
      createdAt: posting.createdAt ? new Date(posting.createdAt) : new Date(),
      updatedAt: posting.updatedAt ? new Date(posting.updatedAt) : new Date(),
    };
    const result = await executor.insert(jobPostings).values(data).returning();
    return result[0];
  }

  static async update(id: string, posting: any, executor: DbExecutor = db) {
    const { createdAt, updatedAt, ...data } = posting;
    const result = await executor
      .update(jobPostings)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(jobPostings.id, id))
      .returning();
    return result[0];
  }

  /** Soft delete. Use forceDelete to permanently remove. */
  static async delete(id: string, executor: DbExecutor = db) {
    await executor
      .update(jobPostings)
      .set({ deletedAt: new Date() })
      .where(eq(jobPostings.id, id));
  }

  static async forceDelete(id: string) {
    await db.delete(jobPostings).where(eq(jobPostings.id, id));
  }

  static async count() {
    const [row] = await db
      .select({ c: sql<number>`count(*)::int` })
      .from(jobPostings)
      .where(activeJobPostings);
    return row?.c ?? 0;
  }
}

/**
 * Recompute and persist `requisitions.posting_status` for a single requisition
 * by inspecting its active job_postings rows. Skips Confidential requisitions
 * (their posting_status is managed by the confidential flow).
 *
 * Rules (see task-161, task-206):
 *   - Look at non-soft-deleted job_postings with status='Published' that have
 *     not yet expired (end_date IS NULL OR end_date > today). A Published
 *     posting counts as active from the moment it is published, even when its
 *     start_date is still in the future (typical for cycle-generated dates).
 *   - If at least one such posting has posting_type='External' → 'Externally Posted'.
 *   - Else if at least one has posting_type='Internal' → 'Internally Posted'.
 *   - If both audiences are present, the most-recently-updated wins.
 *   - Otherwise → 'Not Posted'.
 */
export async function recomputeRequisitionPostingState(
  requisitionDbId: string,
  executor: DbExecutor = db,
): Promise<void> {
  if (!requisitionDbId) return;

  const reqRows = await executor
    .select({ id: requisitions.id, posting: requisitions.posting })
    .from(requisitions)
    .where(and(eq(requisitions.id, requisitionDbId), activeRequisitions));
  const req = reqRows[0];
  if (!req) return;
  if (req.posting === 'Confidential') return;

  const today = new Date().toISOString().slice(0, 10);

  // Read the full row payload for any not-yet-expired Published posting so
  // we can both (a) decide the requisition's coarse posting_status and
  // (b) persist a denormalized "winning external posting" snapshot used by
  // the requisitions table's Share action and modals. Use `>= today` so a
  // posting that ends today still counts as active — must match the chip
  // query in `RequisitionStorage.getAll`, otherwise the table chips and
  // the persisted `posting_status` will disagree on the boundary day.
  const validPostings = await executor
    .select({
      id: jobPostings.id,
      jobPostingLinkId: jobPostings.jobPostingLinkId,
      postingType: jobPostings.postingType,
      endDate: jobPostings.endDate,
      createdAt: jobPostings.createdAt,
      updatedAt: jobPostings.updatedAt,
    })
    .from(jobPostings)
    .where(
      and(
        eq(jobPostings.requisitionId, requisitionDbId),
        activeJobPostings,
        eq(jobPostings.status, 'Published'),
        sql`(${jobPostings.endDate} IS NULL OR ${jobPostings.endDate} = '' OR ${jobPostings.endDate} >= ${today})`,
      ),
    );

  let nextStatus: 'Externally Posted' | 'Internally Posted' | 'Not Posted' =
    'Not Posted';
  const external = validPostings.filter((p) => p.postingType === 'External');
  const internal = validPostings.filter((p) => p.postingType === 'Internal');
  const hasBothPostingTypes = external.length > 0 && internal.length > 0;
  if (hasBothPostingTypes) {
    const latestExt = Math.max(
      ...external.map((p) => (p.updatedAt ? new Date(p.updatedAt).getTime() : 0)),
    );
    const latestInt = Math.max(
      ...internal.map((p) => (p.updatedAt ? new Date(p.updatedAt).getTime() : 0)),
    );
    nextStatus = latestInt > latestExt ? 'Internally Posted' : 'Externally Posted';
  } else if (external.length > 0) {
    nextStatus = 'Externally Posted';
  } else if (internal.length > 0) {
    nextStatus = 'Internally Posted';
  }

  // Pick the "share winner" — the most recently created Published external
  // posting (share/apply link is External-only per buildShareApplyLink).
  // When there is no live external posting, fall back to the most recent
  // live internal posting for the *type/endDate* fields (used by the modal),
  // but clear the share link so the UI never offers a /apply link for an
  // Internal-only requisition.
  const tsOf = (v: Date | string | null | undefined): number => {
    if (!v) return 0;
    const d = v instanceof Date ? v : new Date(v);
    const t = d.getTime();
    return Number.isFinite(t) ? t : 0;
  };
  const sortByCreatedDesc = <T extends { createdAt: Date | string | null }>(rows: T[]): T[] =>
    [...rows].sort((a, b) => tsOf(b.createdAt) - tsOf(a.createdAt));
  const externalWinner = sortByCreatedDesc(external)[0] ?? null;
  const fallbackWinner = externalWinner ?? sortByCreatedDesc(internal)[0] ?? null;

  // Only OVERWRITE the denormalized "winning external posting" snapshot
  // when we actually have a live winner. When there is no live posting
  // (or only Internal postings, which don't drive the public Share link)
  // we deliberately leave jobPostingLinkId / jobPostingEndDate /
  // jobPostingType untouched. Reasons:
  //   - `postingStatus` already encodes Internally Posted / Not Posted,
  //     so the share-link gating in `buildShareApplyLink` won't expose
  //     a stale URL anyway.
  //   - Nulling jobPostingLinkId would re-trigger
  //     `healMissingJobPostingLinkIds` on every subsequent list fetch,
  //     adding write traffic and resurrecting the legacy heal path.
  //   - Historical data uses these fields as a "last known" cache;
  //     preserving them keeps modals/share menus working for closed or
  //     expired postings that still need the legacy reference.
  const fieldsToWrite: Record<string, unknown> = {
    postingStatus: nextStatus,
    hasBothPostingTypes,
  };
  if (externalWinner) {
    fieldsToWrite.jobPostingLinkId = externalWinner.jobPostingLinkId;
    fieldsToWrite.jobPostingType = 'External';
    fieldsToWrite.jobPostingEndDate = externalWinner.endDate
      ? String(externalWinner.endDate).trim() || null
      : null;
  } else if (fallbackWinner) {
    fieldsToWrite.jobPostingType = fallbackWinner.postingType;
    fieldsToWrite.jobPostingEndDate = fallbackWinner.endDate
      ? String(fallbackWinner.endDate).trim() || null
      : null;
  }

  await executor
    .update(requisitions)
    .set(fieldsToWrite as any)
    .where(eq(requisitions.id, requisitionDbId));
}

/**
 * Run `recomputeRequisitionPostingState` for EVERY non-confidential
 * requisition. Used at startup to converge historical data that pre-dates
 * the sync, and to clear stale denormalized fields on requisitions that
 * no longer have any live posting (those would otherwise be skipped if
 * we only iterated requisitions that currently have active postings).
 */
export async function recomputeAllRequisitionPostingStates(): Promise<number> {
  const rows = await db
    .select({ id: requisitions.id, posting: requisitions.posting })
    .from(requisitions)
    .where(activeRequisitions);
  let touched = 0;
  for (const row of rows) {
    if (!row.id) continue;
    if (row.posting === 'Confidential') continue;
    try {
      await recomputeRequisitionPostingState(row.id);
      touched += 1;
    } catch (err) {
      console.error(
        `recomputeRequisitionPostingState failed for ${row.id}:`,
        err,
      );
    }
  }
  return touched;
}

export class FoundationObjectStorage {
  static async count() {
    const [row] = await db
      .select({ c: sql<number>`count(*)::int` })
      .from(foundationObjects);
    return row?.c ?? 0;
  }

  static async getAll() {
    return await db.select().from(foundationObjects);
  }

  static async getByType(objectType: string) {
    return await db
      .select()
      .from(foundationObjects)
      .where(eq(foundationObjects.objectType, objectType));
  }

  static async getByParent(parentCode: string) {
    return await db
      .select()
      .from(foundationObjects)
      .where(eq(foundationObjects.parentCode, parentCode));
  }

  static async getByTypeAndParent(objectType: string, parentCode: string) {
    return await db
      .select()
      .from(foundationObjects)
      .where(
        and(
          eq(foundationObjects.objectType, objectType),
          eq(foundationObjects.parentCode, parentCode),
        ),
      );
  }

  static async countByType(objectType: string) {
    const [row] = await db
      .select({ c: sql<number>`count(*)::int` })
      .from(foundationObjects)
      .where(eq(foundationObjects.objectType, objectType));
    return row?.c ?? 0;
  }

  static async create(obj: any) {
    const result = await db.insert(foundationObjects).values(obj).returning();
    return result[0];
  }

  static async bulkInsert(objs: any[], batchSize = 50) {
    if (objs.length === 0) return 0;
    let inserted = 0;
    for (let i = 0; i < objs.length; i += batchSize) {
      const batch = objs.slice(i, i + batchSize);
      await db.insert(foundationObjects).values(batch);
      inserted += batch.length;
    }
    return inserted;
  }

  static async delete(id: string) {
    await db.delete(foundationObjects).where(eq(foundationObjects.id, id));
  }
}

const activeLetterTemplates = isNull(letterTemplates.deletedAt);

export class LetterTemplateStorage {
  static async count() {
    const [row] = await db
      .select({ c: sql<number>`count(*)::int` })
      .from(letterTemplates)
      .where(activeLetterTemplates);
    return row?.c ?? 0;
  }

  static async getAll() {
    return await db
      .select()
      .from(letterTemplates)
      .where(activeLetterTemplates)
      .orderBy(desc(letterTemplates.updatedAt));
  }

  static async getById(id: string) {
    const result = await db
      .select()
      .from(letterTemplates)
      .where(and(eq(letterTemplates.id, id), activeLetterTemplates));
    return result[0];
  }

  static async create(template: any) {
    const result = await db.insert(letterTemplates).values(template).returning();
    return result[0];
  }

  static async update(id: string, updates: any) {
    const result = await db
      .update(letterTemplates)
      .set({ ...updates, updatedAt: new Date() })
      .where(and(eq(letterTemplates.id, id), activeLetterTemplates))
      .returning();
    return result[0];
  }

  static async delete(id: string) {
    const result = await db
      .update(letterTemplates)
      .set({ deletedAt: new Date() })
      .where(and(eq(letterTemplates.id, id), activeLetterTemplates))
      .returning();
    return result[0];
  }

  static async forceDelete(id: string) {
    await db.delete(letterTemplates).where(eq(letterTemplates.id, id));
  }
}


const activeEmailTemplates = isNull(emailTemplates.deletedAt);

export class EmailTemplateStorage {
  static async count() {
    const [row] = await db
      .select({ c: sql<number>`count(*)::int` })
      .from(emailTemplates)
      .where(activeEmailTemplates);
    return row?.c ?? 0;
  }

  static async getAll() {
    return await db
      .select()
      .from(emailTemplates)
      .where(activeEmailTemplates)
      .orderBy(desc(emailTemplates.updatedAt));
  }

  static async getById(id: string) {
    const result = await db
      .select()
      .from(emailTemplates)
      .where(and(eq(emailTemplates.id, id), activeEmailTemplates));
    return result[0];
  }

  static async create(template: any) {
    const result = await db.insert(emailTemplates).values(template).returning();
    return result[0];
  }

  static async update(id: string, updates: any) {
    const result = await db
      .update(emailTemplates)
      .set({ ...updates, updatedAt: new Date() })
      .where(and(eq(emailTemplates.id, id), activeEmailTemplates))
      .returning();
    return result[0];
  }

  static async delete(id: string) {
    const result = await db
      .update(emailTemplates)
      .set({ deletedAt: new Date() })
      .where(and(eq(emailTemplates.id, id), activeEmailTemplates))
      .returning();
    return result[0];
  }

  static async forceDelete(id: string) {
    await db.delete(emailTemplates).where(eq(emailTemplates.id, id));
  }
}


const activeOfferApprovals = isNull(offerApprovals.deletedAt);

export class OfferApprovalStorage {
  static async count() {
    const [row] = await db
      .select({ c: sql<number>`count(*)::int` })
      .from(offerApprovals)
      .where(activeOfferApprovals);
    return row?.c ?? 0;
  }

  static async getAll() {
    return await db
      .select()
      .from(offerApprovals)
      .where(activeOfferApprovals)
      .orderBy(desc(offerApprovals.createdAt));
  }

  static async getById(id: string) {
    const result = await db
      .select()
      .from(offerApprovals)
      .where(and(eq(offerApprovals.id, id), activeOfferApprovals));
    return result[0];
  }

  static async create(record: any) {
    const result = await db.insert(offerApprovals).values(record).returning();
    return result[0];
  }

  static async update(id: string, updates: any) {
    const result = await db
      .update(offerApprovals)
      .set({ ...updates, updatedAt: new Date() })
      .where(and(eq(offerApprovals.id, id), activeOfferApprovals))
      .returning();
    return result[0];
  }

  static async delete(id: string) {
    const result = await db
      .update(offerApprovals)
      .set({ deletedAt: new Date() })
      .where(and(eq(offerApprovals.id, id), activeOfferApprovals))
      .returning();
    return result[0];
  }
}

export class RoleStorage {
  static async getAll() {
    return await db.select().from(recruitmentRoles).orderBy(asc(recruitmentRoles.name));
  }

  static async getById(id: string) {
    const results = await db.select().from(recruitmentRoles).where(eq(recruitmentRoles.id, id));
    return results[0] || null;
  }

  static async create(record: { id: string; name: string; effectiveDate: string; endDate?: string | null; createdBy: string }) {
    const result = await db.insert(recruitmentRoles).values(record).returning();
    return result[0];
  }

  static async update(id: string, updates: Partial<{ name: string; effectiveDate: string; endDate: string | null }>) {
    const result = await db
      .update(recruitmentRoles)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(recruitmentRoles.id, id))
      .returning();
    return result[0];
  }

  static async delete(id: string) {
    await db.delete(recruitmentRoles).where(eq(recruitmentRoles.id, id));
  }

  static async getUsersByRoleId(roleId: string) {
    return await db.select().from(roleUsers).where(eq(roleUsers.roleId, roleId)).orderBy(asc(roleUsers.domainId));
  }

  static async addUsers(records: { id: string; roleId: string; domainId: string; jobTitle?: string; workLocation?: string }[]) {
    if (records.length === 0) return [];
    const result = await db
      .insert(roleUsers)
      .values(records)
      .onConflictDoNothing()
      .returning();
    return result;
  }

  static async removeUsers(roleId: string, userIds: string[]) {
    if (userIds.length === 0) return;
    await db.delete(roleUsers).where(and(eq(roleUsers.roleId, roleId), inArray(roleUsers.id, userIds)));
  }
}
