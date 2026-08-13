---
name: Requisition posting denormalization
description: How requisitions.posting_status and the jobPosting* snapshot fields relate to the job_postings table.
---

`requisitions` carries a denormalized cache of its live `job_postings` rows: `posting_status`, `has_both_posting_types`, `job_posting_link_id`, `job_posting_type`, `job_posting_end_date`. The `RequisitionStorage.getAll` chip query also derives `postingStatusLabels` (array, one chip per family) and `jobPostingIsRemote` on the fly per request — those are NOT persisted.

**Rule:** all three consumers (chip query, recompute, per-row `computePostingStatusesForRequisition`) must agree on the same "live posting" predicate: `deleted_at IS NULL AND status='Published' AND (end_date IS NULL OR end_date='' OR end_date >= today)`. Use `>=` (inclusive of the boundary day) everywhere — a previous bug used `>` in recompute and `>=` in chips, so same-day end_date flipped the persisted status to Not Posted while chips still showed Posted.

**Why:** the UI Share action reads the denormalized fields, the table chips read the live derivation, and `recomputeRequisitionPostingState` persists the cache. Drift between them produced production bugs like "chip says Posted but Share link is missing/expired/wrong URL".

**How to apply:**
- When adding any new live-posting filter, change all three places in lockstep (`server/storage.ts` chip SQL, `server/storage.ts` recompute SQL, `server/routes/job-postings.ts` `isEligibleForActive`).
- `recomputeRequisitionPostingState` may overwrite the snapshot fields ONLY when there is a live winner. Don't blank them on Internal-only / Not Posted reqs: `postingStatus` already gates the Share UI, and nulling `jobPostingLinkId` re-triggers `healMissingJobPostingLinkIds` on every list fetch.
- Share-link gating is External-only — `buildShareApplyLink` should be the single source of that rule.
- The startup converger `recomputeAllRequisitionPostingStates` must iterate ALL non-confidential requisitions, not just those with active postings, otherwise reqs whose last posting was deleted/expired keep a stale `posting_status` forever.
