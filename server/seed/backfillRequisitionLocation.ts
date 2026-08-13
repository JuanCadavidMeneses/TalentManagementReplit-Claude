import { db } from "../storage.js";
import { requisitions as requisitionsTable, foundationObjects } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

/**
 * Backfill empty legacy `location` values on existing requisitions.
 *
 * For any requisition where `work_location` is set and refers to an active
 * foundation-object work location, but the legacy `location` is empty/null,
 * populate `location` from the foundation object's name. This ensures the
 * Requisitions list "Work Location" column shows the chosen value for rows
 * created before the create/update path also wrote to `location`.
 *
 * Runs once on app start. Logs a summary of how many rows were updated.
 */
export async function backfillRequisitionLocation(): Promise<void> {
  const workLocations = await db
    .select()
    .from(foundationObjects)
    .where(eq(foundationObjects.objectType, "work_location"));

  if (workLocations.length === 0) {
    console.log("[location backfill] no work_location foundation objects found; skipping.");
    return;
  }

  const today = new Date().toISOString().split("T")[0];
  const nameByCode = new Map<string, string>();
  for (const wl of workLocations) {
    if (wl.endDate && wl.endDate < today) continue;
    if (wl.code && wl.name) nameByCode.set(wl.code, wl.name);
  }

  if (nameByCode.size === 0) {
    console.log("[location backfill] no active work_location foundation objects; skipping.");
    return;
  }

  const rows = await db.select().from(requisitionsTable);

  const candidates = rows.filter((r) => {
    const loc = (r.location ?? "").trim();
    const wl = (r.workLocation ?? "").trim();
    return loc === "" && wl !== "" && nameByCode.has(wl);
  });

  if (candidates.length === 0) {
    console.log("[location backfill] no requisitions need a legacy location backfill.");
    return;
  }

  let updated = 0;
  for (const r of candidates) {
    const name = nameByCode.get((r.workLocation ?? "").trim());
    if (!name) continue;
    await db
      .update(requisitionsTable)
      .set({ location: name, updatedAt: new Date() })
      .where(eq(requisitionsTable.id, r.id));
    updated += 1;
  }

  console.log(`[location backfill] updated ${updated} requisition(s) with legacy location.`);
}
