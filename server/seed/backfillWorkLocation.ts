import { db } from "../storage.js";
import { requisitions as requisitionsTable, foundationObjects } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

/**
 * Backfill empty Work Location values on existing requisitions.
 *
 * Strategy: for any requisition where `workLocation` is null/empty, try to
 * resolve a foundation-object Work Location code from (in order):
 *   1. The legacy `location` field (matched against work_location.name, then
 *      against work_location.metadata.city — case-insensitive, mode-prefix
 *      stripped, e.g. "Onsite - Davao" -> "Davao").
 *   2. The `onsiteAtLocation` field, matched the same way.
 *
 * Logs a one-line summary of how many rows were updated and how many
 * couldn't be resolved.
 */
export async function backfillWorkLocation(): Promise<void> {
  // Pull the work_location foundation objects so we can build the lookup
  // tables in memory (small cardinality, ~57 rows).
  const workLocations = await db
    .select()
    .from(foundationObjects)
    .where(eq(foundationObjects.objectType, "work_location"));

  if (workLocations.length === 0) {
    console.log("[workLocation backfill] no work_location foundation objects found; skipping.");
    return;
  }

  const byName = new Map<string, string>();
  const byCity = new Map<string, string>();
  for (const wl of workLocations) {
    byName.set(wl.name.trim().toLowerCase(), wl.code);
    const city = (wl.metadata as { city?: string } | null)?.city;
    if (city && !byCity.has(city.trim().toLowerCase())) {
      byCity.set(city.trim().toLowerCase(), wl.code);
    }
  }

  const validCodes = new Set(workLocations.map((w) => w.code));

  // Find candidate rows: workLocation null OR empty string. We also re-check
  // rows whose stored value is not a valid code so a stale free-text value
  // can be repaired.
  const rows = await db.select().from(requisitionsTable);

  const candidates = rows.filter((r) => {
    const wl = (r.workLocation ?? "").trim();
    return wl === "" || !validCodes.has(wl);
  });

  if (candidates.length === 0) {
    console.log("[workLocation backfill] all requisitions already have a valid Work Location.");
    return;
  }

  const stripModePrefix = (raw: string): string =>
    raw.replace(/^\s*(Onsite|Hybrid|WAH|Remote)\s*[-–—:]\s*/i, "").trim();

  const resolveCode = (value: string | null | undefined): string | null => {
    if (!value) return null;
    const cleaned = stripModePrefix(value).toLowerCase();
    if (!cleaned) return null;
    return byName.get(cleaned) ?? byCity.get(cleaned) ?? null;
  };

  let updated = 0;
  const unresolved: Array<{ id: string; requisitionId: string; hint: string }> = [];

  for (const r of candidates) {
    const code =
      resolveCode(r.location) ??
      resolveCode(r.onsiteAtLocation);
    if (!code) {
      unresolved.push({
        id: r.id,
        requisitionId: r.requisitionId,
        hint: r.location ?? r.onsiteAtLocation ?? "(none)",
      });
      continue;
    }
    await db
      .update(requisitionsTable)
      .set({ workLocation: code, updatedAt: new Date() })
      .where(eq(requisitionsTable.id, r.id));
    updated += 1;
  }

  console.log(
    `[workLocation backfill] updated ${updated} requisition(s); ${unresolved.length} unresolved.`,
  );
  if (unresolved.length > 0) {
    console.log(
      `[workLocation backfill] unresolved: ${unresolved
        .slice(0, 10)
        .map((u) => `${u.requisitionId}(${u.hint})`)
        .join(", ")}${unresolved.length > 10 ? ", ..." : ""}`,
    );
  }
}
