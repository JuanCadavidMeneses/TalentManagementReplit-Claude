import { db } from "../storage.js";
import { requisitions as requisitionsTable, foundationObjects } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

/**
 * Backfill `languageRequirements` and `competencyIndicator` on existing
 * requisitions so they match the new dropdown options.
 *
 * Task #330 converted these two free-text fields to dropdowns sourced from
 * the `language_requirement` and `competency_indicator` reference data sets.
 * Existing rows in the database may still hold legacy free-text values such
 * as "English - Fluent" or "Bilingual Customer Service Level 1" that are not
 * present in the dropdown. Such values render in view mode (the Select uses
 * `renderValue`) but the dropdown cannot highlight them in edit mode.
 *
 * This script reads the canonical option lists from `foundation_objects` and,
 * for each requisition whose stored value is non-empty and not in the option
 * list, normalises it to the closest valid option using a small mapping
 * heuristic. Rows that already match an option are left alone. Idempotent.
 */
export async function backfillRequisitionDropdowns(): Promise<void> {
  const refRows = await db.select().from(foundationObjects);

  const optionsByType = (type: string): string[] => {
    return refRows
      .filter((r) => r.objectType === type && r.name)
      .map((r) => r.name as string);
  };

  const languageOptions = optionsByType("language_requirement");
  const competencyOptions = optionsByType("competency_indicator");

  if (languageOptions.length === 0 || competencyOptions.length === 0) {
    console.log(
      "[dropdown backfill] reference data not seeded yet; skipping requisition dropdown backfill.",
    );
    return;
  }

  const languageSet = new Set(languageOptions);
  const competencySet = new Set(competencyOptions);

  const normaliseLanguage = (raw: string): string | null => {
    const value = raw.trim();
    if (value === "") return null;
    if (languageSet.has(value)) return null;

    const lower = value.toLowerCase();
    const has = (...needles: string[]) => needles.every((n) => lower.includes(n));
    const pick = (label: string): string | null => (languageSet.has(label) ? label : null);

    // Map to the canonical 7-option list:
    // English, French, French/English, Other, Polish, Spanish, Spanish/English.
    if (has("english", "spanish")) return pick("Spanish/English") ?? pick("Other");
    if (has("english", "french")) return pick("French/English") ?? pick("Other");
    if (has("english", "tagalog")) return pick("Other");
    if (lower.startsWith("biling") || lower.includes("multiling")) return pick("Other");
    if (lower.includes("polish")) return pick("Polish") ?? pick("Other");
    if (lower.includes("french")) return pick("French") ?? pick("Other");
    if (lower.includes("spanish")) return pick("Spanish") ?? pick("Other");
    if (lower.includes("english")) return pick("English") ?? pick("Other");
    return pick("Other") ?? languageOptions[0] ?? null;
  };

  const normaliseCompetency = (raw: string): string | null => {
    const value = raw.trim();
    if (value === "") return null;
    if (competencySet.has(value)) return null;

    const lower = value.toLowerCase();
    const pick = (label: string, fallback?: string) =>
      competencySet.has(label) ? label : fallback && competencySet.has(fallback) ? fallback : null;

    if (/(chief|ceo|cto|cfo|coo|founder|leading vision|\blv\b)/.test(lower)) {
      const r = pick("Leading Vision (LV)"); if (r) return r;
    }
    if (/(vp|vice president|svp|evp|leading upper team|\bups\b)/.test(lower)) {
      const r = pick("Leading Upper Team (UPS)"); if (r) return r;
    }
    if (/(director|head of|leading department|\bld\b|tier\s*4|level\s*4|advanced|expert)/.test(lower)) {
      const r = pick("Leading Department (LD)"); if (r) return r;
    }
    if (/(manager|principal|lead\b|architect|supervisor|leading team|\blt\b|tier\s*3|level\s*3|intermed|mid)/.test(lower)) {
      const r = pick("Leading Team (LT)"); if (r) return r;
    }
    if (/(senior|junior|entry|beginner|agent|associate|specialist|analyst|representative|clerk|assistant|coordinator|leading one self|\blo\b|tier\s*1|level\s*1|basic|foundational)/.test(lower)) {
      const r = pick("Leading One Self (LO)"); if (r) return r;
    }
    if (competencySet.has("Not Applicable (NA)")) return "Not Applicable (NA)";
    return competencyOptions[0] ?? null;
  };

  const rows = await db.select().from(requisitionsTable);

  let updatedLanguage = 0;
  let updatedCompetency = 0;

  for (const r of rows) {
    const updates: Partial<typeof requisitionsTable.$inferInsert> = {};

    if (r.languageRequirements != null) {
      const next = normaliseLanguage(r.languageRequirements);
      if (next !== null && next !== r.languageRequirements) {
        updates.languageRequirements = next;
      }
    }
    if (r.competencyIndicator != null) {
      const next = normaliseCompetency(r.competencyIndicator);
      if (next !== null && next !== r.competencyIndicator) {
        updates.competencyIndicator = next;
      }
    }

    if (Object.keys(updates).length === 0) continue;

    if (updates.languageRequirements !== undefined) updatedLanguage += 1;
    if (updates.competencyIndicator !== undefined) updatedCompetency += 1;

    await db
      .update(requisitionsTable)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(requisitionsTable.id, r.id));
  }

  if (updatedLanguage === 0 && updatedCompetency === 0) {
    console.log(
      "[dropdown backfill] all requisitions already use valid language/competency options.",
    );
    return;
  }

  console.log(
    `[dropdown backfill] normalised ${updatedLanguage} languageRequirements and ${updatedCompetency} competencyIndicator value(s).`,
  );
}
