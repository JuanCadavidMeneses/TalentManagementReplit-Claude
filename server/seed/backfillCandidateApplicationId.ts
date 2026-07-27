import { db } from "../storage.js";
import { sql } from "drizzle-orm";

/**
 * Idempotent boot-time backfill that converts legacy alphanumeric
 * `application_id` values (e.g. "APP-CONF-56009-01", "APP-2025-501",
 * "APP-1780000000000") into numeric-only Application IDs by stripping
 * every non-digit character ("5600901", "2025501", "1780000000000").
 *
 * This mirrors the numeric format the candidate seeds / create routes now
 * generate directly, so existing rows and new rows share one format.
 *
 * Only rows whose `application_id` still contains a non-digit (and has at
 * least one digit to keep) are updated, so it's a no-op once normalized and
 * never blanks out a value.
 */
export async function backfillCandidateApplicationId(): Promise<void> {
  const result = await db.execute(sql`
    UPDATE candidates
    SET application_id = regexp_replace(application_id, '\\D', '', 'g')
    WHERE application_id ~ '\\D'
      AND application_id ~ '[0-9]'
  `);

  const updated = (result as { rowCount?: number }).rowCount ?? 0;
  if (updated > 0) {
    console.log(
      `[applicationId backfill] normalized ${updated} candidate(s) to numeric Application IDs.`,
    );
  } else {
    console.log(
      "[applicationId backfill] all Application IDs already numeric.",
    );
  }
}
