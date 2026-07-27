import { db } from "@workspace/db";
import { letterTemplates } from "@workspace/db/schema";
import { eq, inArray } from "drizzle-orm";

const SEED_RESET = process.env.SEED_RESET === "1";

// Example templates previously seeded by this file. They have been removed per
// user request; this list is kept so boot cleans them out of any environment
// (including production after publish) where they were already inserted.
const REMOVED_SEED_IDS = [
  "lt-seed-001",
  "lt-seed-002",
  "lt-seed-003",
  "lt-seed-004",
  "lt-seed-005",
  "lt-seed-006",
  "lt-seed-007",
  "lt-seed-008",
  "lt-seed-009",
  "lt-seed-010",
  "lt-seed-011",
  "lt-seed-012",
  "lt-seed-013",
];

export async function seedLetterTemplates() {
  if (SEED_RESET) {
    console.log("[seedLetterTemplates] SEED_RESET=1 — wiping letter templates");
    await db.delete(letterTemplates);
  }

  const legacyOffer = await db
    .update(letterTemplates)
    .set({ letterType: "Verbal Offer" })
    .where(eq(letterTemplates.letterType, "Offer"))
    .returning({ id: letterTemplates.id });
  const legacyLegal = await db
    .update(letterTemplates)
    .set({ letterType: "Legal Offer" })
    .where(eq(letterTemplates.letterType, "Legal"))
    .returning({ id: letterTemplates.id });
  if (legacyOffer.length > 0 || legacyLegal.length > 0) {
    console.log(
      `[seedLetterTemplates] normalized legacy letter types: Offer→Verbal Offer (${legacyOffer.length}), Legal→Legal Offer (${legacyLegal.length})`,
    );
  }

  const removed = await db
    .delete(letterTemplates)
    .where(inArray(letterTemplates.id, REMOVED_SEED_IDS))
    .returning({ id: letterTemplates.id });
  if (removed.length > 0) {
    console.log(`[seedLetterTemplates] removed ${removed.length} example template(s)`);
  }
}
