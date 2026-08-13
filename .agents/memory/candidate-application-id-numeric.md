---
name: Candidate Application ID numeric format
description: applicationId must be digits-only; multiple create paths + a boot backfill must stay consistent
---

Candidate `application_id` (Talent Pipeline "Application ID" column) must be **numeric-only** (digits, stored as `text`).

**Why:** Product requirement — the column is presented as a number, not an alphanumeric code. Legacy values were `APP-CONF-...`, `APP-2025-...`, `APP-1780...`.

**How to apply:**
- Every create path must emit digits-only. Known generators (keep in lockstep): confidential seed (`${reqId}${pad2(index+1)}`), CW/AH extras (`${reqId}${suffix}`), generic candidate seed (`2025${500+candNum}`), confidential API route and AssignCandidate non-confidential create and Talent Pipeline quick-create (`${reqId}${last5Timestamp}` or `${Date.now()}`).
- A boot backfill normalizes existing rows by stripping non-digits (`regexp_replace(application_id,'\D','','g')`, guarded by `~ '\D' AND ~ '[0-9]'` so it never blanks a NOT NULL value and is idempotent). It mirrors the generators (strip of `APP-CONF-56009-01` == seed output `5600901`).
- Cross-family uniqueness holds because req-based families use distinct reqIds and the generic family uses a `2025`-prefix; runtime adds append a timestamp tail.
- There is **no** unique constraint on `application_id`, so collisions won't be rejected by the DB — keep the schemes distinct.
