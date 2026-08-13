---
name: Job posting end_date hygiene
description: The job_postings.end_date column is text and may be NULL or '' — every SQL filter and write path must handle both.
---

`job_postings.end_date` (and the analogous start_date / internal_*_date / external_*_date columns) is a `text` column, not `date`. Historical seed and UI writes have stored it as both `NULL` and `''` for "no expiration". Lexical comparison treats `''` as less than any ISO date, so the naive filter `end_date IS NULL OR end_date >= today` silently drops empty-string rows.

**Rule:**
- Every read predicate that means "not yet expired" must be `end_date IS NULL OR end_date = '' OR end_date >= today`.
- Every API write must canonicalize `null`/`undefined`/`''` to `null` at the boundary (see `normalizeDate` in `server/routes/job-postings.ts`). This stops new rows from adding to the '' population.
- Don't switch to `> today`; use `>=` so a posting that ends today still counts as live for the boundary day.

**Why:** real production bug — req 56021's Internal posting had `end_date=''`, so the chip query dropped it and only the External chip rendered, even though both families were live.

**How to apply:**
- When you add a new SQL filter or storage method that touches end_date, copy the three-part predicate.
- When you add a new write path (POST/PUT/seed), run the value through `normalizeDate` (or equivalent `''→null`) before insert.
- The proper long-term fix is migrating to `date` with a CHECK constraint via the Publish UI, but until then assume both shapes coexist.
