import { db } from "../storage.js";
import { requisitions as requisitionsTable, jobPostings as jobPostingsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

/**
 * Backfill the job_postings table from legacy job_posting_* columns on
 * existing requisitions. Idempotent: skips requisitions that already have
 * at least one job_postings row. The legacy columns on requisitions are
 * left in place (read-only).
 */
export async function backfillJobPostings() {
  try {
    const reqs = await db.select().from(requisitionsTable);
    // Requisitions reserved for the Job Postings demo scenarios
    // (see seedJobPostingScenarios.ts). 56038 must stay empty, and
    // 56037 owns exactly 2 scenario rows — skipping the backfill here
    // avoids write churn on every boot.
    const SCENARIO_SKIP = new Set(["56037", "56038"]);
    let inserted = 0;
    for (const req of reqs) {
      if (SCENARIO_SKIP.has(req.requisitionId)) continue;
      const hasContent =
        (req.jobPostingContent && req.jobPostingContent.trim().length > 0) ||
        !!req.jobPostingStartDate ||
        !!req.jobPostingEndDate ||
        !!req.jobPostingType ||
        req.posting === 'Published';
      if (!hasContent) continue;

      const existing = await db
        .select()
        .from(jobPostingsTable)
        .where(eq(jobPostingsTable.requisitionId, req.id));
      if (existing.length > 0) continue;

      const id = `jp-${req.id}-backfill`;
      await db.insert(jobPostingsTable).values({
        id,
        requisitionId: req.id,
        jobPostingLinkId: req.jobPostingLinkId ?? null,
        postingTitle: req.jobTitle ?? null,
        positionType: req.requisitionType ?? null,
        postingType: req.jobPostingType ?? null,
        city: req.jobPostingCity ?? null,
        state: req.jobPostingState ?? null,
        country: req.jobPostingCountry ?? null,
        startDate: req.jobPostingStartDate ?? null,
        endDate: req.jobPostingEndDate ?? null,
        internalStartDate: req.internalPostingStartDate ?? null,
        internalEndDate: req.internalPostingEndDate ?? null,
        externalStartDate: req.externalPostingStartDate ?? null,
        externalEndDate: req.externalPostingEndDate ?? null,
        content: req.jobPostingContent ?? null,
        status: req.posting === 'Published' ? 'Published' : 'Draft',
      });
      inserted += 1;
    }
    if (inserted > 0) {
      console.log(`Backfilled ${inserted} job_postings row(s) from requisitions.`);
    }
  } catch (error) {
    console.error("Error backfilling job_postings:", error);
  }
}
