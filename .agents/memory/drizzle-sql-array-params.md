---
name: Drizzle SQL array params
description: Drizzle's sql template expands a JS array as a placeholder tuple, not a single text[] / int[] parameter — breaks UNNEST.
---

In Drizzle ORM, `sql\`... ${jsArray} ...\`` serializes the JS array as a comma-separated list of placeholders: `($1, $2, ..., $N)`. That's correct for `IN (...)` clauses but **wrong** anywhere Postgres expects a single array parameter — most importantly inside `UNNEST(...)`. Casting the resulting record to `text[]` fails with PG error `42846: cannot cast type record to text[]`.

**Rule:** never write `UNNEST(${ids}::text[], ${linkIds}::text[])` with raw JS arrays in a Drizzle sql template. The cast will pass typecheck and lint but crash at runtime as soon as the function is exercised with real data.

**Why:** real production bug — `healMissingJobPostingLinkIds` shipped with exactly this pattern. It only fired when at least one requisition needed healing, so it stayed dormant until a recompute change cleared `jobPostingLinkId` on some rows, then every `/api/requisitions` call started returning 500.

**How to apply:**
- For small batches (≤ a few dozen rows), just loop and do per-row UPDATEs — Postgres handles them efficiently and the code is obviously correct.
- For genuinely large batches, build a `VALUES (...), (...)` clause yourself with explicit placeholders, or use the pg driver's parameter binding to pass arrays as `{ type: 'text[]' }`.
- Treat any `UNNEST(${jsExpr})` in a Drizzle template as a code smell and rewrite it.
