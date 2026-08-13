import { db } from "../storage.js";
import {
  requisitions as requisitionsTable,
  foundationObjects as foundationObjectsTable,
} from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import {
  normalizeRequisitionFields,
  toDomainId,
  REQUISITION_FIELD_MAPS,
} from "./utils/requisitionFieldMappings.js";

// Maps requisition column -> foundation_objects.objectType used for
// validation. work_location and cost_center live in their own tables so
// they're handled separately below.
const FIELD_TO_FO_TYPE: Record<string, string> = {
  legalEntity: "legal_entity",
  vertical: "vertical",
  profitCenter: "profit_center",
  functionalArea: "functional_area",
  functionalSubArea: "functional_sub_area",
};

/**
 * Idempotent boot-time backfill that converts legacy free-text values
 * stored on existing requisitions into the canonical foundation_objects
 * codes (legalEntity, vertical, profitCenter, costCenter, functionalArea,
 * functionalSubArea, workLocation) and `firstname.lastname` Domain IDs
 * (hiringManager, trainer, requisitionOwner, primaryRecruiter,
 * primaryCoordinator, approvals[].approver).
 *
 * Only writes rows that actually change; runs every boot.
 */
export async function backfillRequisitionFieldFormats(): Promise<void> {
  const rows = await db.select().from(requisitionsTable);
  if (rows.length === 0) {
    console.log("[field-format backfill] no requisitions to inspect.");
    return;
  }

  // Build a per-field set of valid foundation codes so we can validate
  // every normalized value resolves to a real foundation_objects row
  // before persisting it.
  const allFoundation = await db.select().from(foundationObjectsTable);
  const validByField: Record<string, Set<string>> = {};
  for (const [field, foType] of Object.entries(FIELD_TO_FO_TYPE)) {
    validByField[field] = new Set(
      allFoundation.filter((o) => o.objectType === foType).map((o) => o.code),
    );
  }
  validByField.workLocation = new Set(
    allFoundation.filter((o) => o.objectType === "work_location").map((o) => o.code),
  );
  validByField.costCenter = new Set(
    allFoundation.filter((o) => o.objectType === "cost_center").map((o) => o.code),
  );
  let invalidAfter = 0;

  const codeFields: Array<keyof typeof REQUISITION_FIELD_MAPS> = [
    "legalEntity",
    "vertical",
    "profitCenter",
    "costCenter",
    "functionalArea",
    "functionalSubArea",
    "workLocation",
  ];

  const peopleFields: Array<
    "hiringManager" | "trainer" | "requisitionOwner" | "primaryRecruiter" | "primaryCoordinator"
  > = [
    "hiringManager",
    "trainer",
    "requisitionOwner",
    "primaryRecruiter",
    "primaryCoordinator",
  ];

  let codeUpdates = 0;
  let peopleUpdates = 0;
  let approvalUpdates = 0;

  for (const r of rows) {
    const normalized = normalizeRequisitionFields(r as Record<string, unknown>);
    const updates: Record<string, unknown> = {};

    for (const field of codeFields) {
      const before = ((r as Record<string, unknown>)[field] ?? "") as string;
      let after = ((normalized as Record<string, unknown>)[field] ?? "") as string;
      // Validation guard: if the normalised value isn't a real
      // foundation code, clear it instead of leaving stale junk.
      const valid = validByField[field];
      if (after && valid && !valid.has(after)) {
        invalidAfter += 1;
        after = "";
      }
      // Write whenever the normalised value differs from what's stored,
      // including transitions to "" (clear blatantly synthetic codes
      // like "GLOBAL-TEC" that have no foundation_objects match).
      if (after !== before) {
        updates[field] = after;
        codeUpdates += 1;
      }
    }

    for (const field of peopleFields) {
      const before = ((r as Record<string, unknown>)[field] ?? "") as string;
      // Use the fully-normalised row (which applies cross-field
      // fallbacks like trainer -> primaryRecruiter) so we never store
      // an empty Domain ID when a related person is available.
      const after = ((normalized as Record<string, unknown>)[field] ?? "") as string;
      if (after !== before) {
        updates[field] = after;
        peopleUpdates += 1;
      }
    }

    if (Array.isArray(r.approvals)) {
      let changed = false;
      const next = (r.approvals as Array<{ approver?: string | null }>).map((a) => {
        const before = (a?.approver ?? "") as string;
        const after = toDomainId(before);
        if (after !== before) changed = true;
        return { ...a, approver: after };
      });
      if (changed) {
        updates.approvals = next;
        approvalUpdates += 1;
      }
    }

    if (Object.keys(updates).length === 0) continue;

    await db
      .update(requisitionsTable)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(requisitionsTable.id, r.id));
  }

  if (codeUpdates === 0 && peopleUpdates === 0 && approvalUpdates === 0) {
    console.log(
      "[field-format backfill] all requisitions already use canonical codes and Domain IDs.",
    );
    return;
  }

  console.log(
    `[field-format backfill] normalised ${codeUpdates} foundation-code field(s), ${peopleUpdates} people field(s), ${approvalUpdates} approval row(s)${
      invalidAfter ? ` (cleared ${invalidAfter} value(s) not present in foundation_objects)` : ""
    }.`,
  );
}
