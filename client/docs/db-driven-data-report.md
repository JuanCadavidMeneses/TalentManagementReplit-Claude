# DB-Driven Data Migration Report

**Date:** 2026-05-01
**Scope:** Move all hardcoded Requisitions / Candidates / dropdown lookup data out of the React client and into the PostgreSQL database, served by the existing Express APIs.

---

## TL;DR

| Concern | Before | After |
|---|---|---|
| Requisitions source | Server seed (already DB-backed) | Server seed (unchanged) |
| Candidates source | Server seed **plus** ~1,200-line client mock generator that re-seeded on every page load | Server seed only |
| Dropdown lookups (status, salutation, etc.) | Hardcoded `const` arrays in 4 component files | `foundation_objects` rows fetched via `/api/foundation-objects?type=...` |
| Client → server seed call | `POST /api/seed-data` on every TalentPipeline mount | Endpoint deprecated to a no-op; client no longer calls it |
| `TalentPipeline.tsx` | 5,107 lines | 3,801 lines (–1,306) |

The server-side seed pipeline (`seedFoundationObjects` → `seedReferenceData` → work locations → requisitions → candidates) is fully idempotent and runs on every boot.

---

## What moved into the database

### New `foundation_objects` object types

Seeded by `server/seed/seedReferenceData.ts` (86 rows total):

| objectType | Values (in `metadata.sortOrder`) |
|---|---|
| `salutation` | Mr., Mrs., Ms., Dr., Prof. |
| `suffix` | Jr., Sr., II, III, IV |
| `gender` | Male, Female, Other, Prefer not to say |
| `marital_status` | Single, Married, Divorced, Widowed |
| `language` | Spanish, English, French, German, Portuguese, Italian, Mandarin, Japanese, Arabic, Hindi, Tagalog |
| `relationship` | Spouse, Parent, Sibling, Child, Friend, Other |
| `requisition_status` | Cancelled, Closed, Rejected, Open, Pending Approval |
| `posting_status` | Not Posted, Externally Posted, Internally Posted |
| `employee_class` | Employee, Intern, Temporary/Seasonal, Contingent |
| `confidential_employee_class` | Full-Time, Part-Time, Contract, Temporary |
| `work_shift` | Day Shift, Night Shift, Rotating, Flexible |
| `sla_target` | 30 days, 60 days, 90 days (codes are bare numbers `30`, `60`, `90`) |
| `priority` | High, Medium, Low |
| `years_of_experience` | 1-2 years, 3-5 years, 5+ years |
| `notice_period` | Immediate, 15 days, 30 days |
| `candidate_source` | LinkedIn, Indeed, JobStreet, Referral, Company Website, Glassdoor |
| `candidate_stage` | Prescreening, Preoffer Docs, Verbal Offer, Recruiter Interview, Manager Interview, Offer (Legal), PreOnboarding, Background Check, PreHire Validation, Ready for Hire, New Hire, Rejected / Withdraw — each carries `metadata.defaultSubStatus` |

Each row uses a deterministic `id = ${objectType}-${code}` and writes a `metadata.sortOrder` so the client can return options in a stable order. The seed uses `ON CONFLICT (id) DO UPDATE` (same pattern as `seedFoundationObjects.ts`), so name/metadata edits flow through on next restart without wiping data.

### Existing data (unchanged, just no longer shadowed by the client)

- 18 requisitions from `server/seed/seedRequisitions.ts`
- 100 candidates spread across 12 requisitions from `server/seed/seedCandidates.ts`
- Extended candidate data (CAND-002 / Juan Meneses) from `server/seed/seedCandidateData.ts`
- 57 work locations + 1,440 cost centers
- 373 foundation_objects (departments, sub-departments, locations, etc.)

---

## New files

| File | Purpose |
|---|---|
| `server/seed/seedReferenceData.ts` | 102-line idempotent seeder for the new lookup objectTypes |
| `client/src/services/lookupService.ts` | Promise-cached fetcher for `/api/foundation-objects?type=X`, sorted by `metadata.sortOrder`. Dedupes concurrent calls. |
| `client/src/hooks/useLookup.ts` | React hook returning `{ options, values, loading, error }` for a given objectType |
| `client/docs/db-driven-data-report.md` | This document |

---

## Modified files

### `server/index.ts`
Wired `seedReferenceData()` into the boot sequence immediately after `seedFoundationObjects()`. Logs `Reference data seeded: 86 lookup rows` on every restart.

### `server/routes/seed-data.ts`
Reduced to a deprecated no-op:

```ts
router.post("/seed-data", (_req, res) => {
  res.json({
    message: "deprecated: client-side seeding is disabled. ...",
    seeded: false,
  });
});
```

Kept the route so any cached client bundle or external caller gets a clean 200 instead of a 404.

### `client/src/pages/recruiting/talent-pipeline/PreOnboarding.tsx`
Removed module-level constants `SALUTATIONS`, `SUFFIXES`, `GENDERS`, `MARITAL_STATUSES`, `LANGUAGES`, `RELATIONSHIPS`. Replaced with `useLookup(...)` calls inside the component, preserving the existing variable names so all downstream `.map()` usages compile unchanged. `COUNTRIES` kept as a local fallback (already loaded from the `country` foundation type elsewhere).

### `client/src/pages/recruiting/requisitions/RequisitionDetail.tsx`
Removed `REQUISITION_STATUSES`, `EMPLOYEE_CLASSES`, `WORK_SHIFTS`, `SLA_TARGETS`. Replaced with `useLookup(...)` inside `RequisitionDetailView`. `SLA_TARGETS` is computed as `slaTargetOptions.map(o => o.code)` to keep the existing string-array contract.

### `client/src/pages/recruiting/requisitions/Requisitions.tsx`
- `ALLOWED_REQ_STATUSES` and `ALLOWED_POSTING_STATUSES` retained as `FALLBACK_*` constants used only when the lookup network call hasn't returned yet.
- `useLookup('requisition_status')` and `useLookup('posting_status')` drive the active values.
- Validation `Set`s now derive from lookup data when available, falling back to the local list during the initial render.

### `client/src/pages/recruiting/requisitions/ConfidentialRequisitionModal.tsx`
- Renamed the old `EMPLOYEE_CLASSES` to `FALLBACK_EMPLOYEE_CLASSES`.
- Inside the component, `EMPLOYEE_CLASSES = lookupValues.length ? lookupValues : FALLBACK_EMPLOYEE_CLASSES`. The `<MenuItem>` `.map()` at line 323 is unchanged.
- Uses the distinct `confidential_employee_class` lookup so it can show `Full-Time / Part-Time / Contract / Temporary` while the standard `RequisitionDetail` shows `Employee / Intern / Temporary/Seasonal / Contingent`.

### `client/src/pages/recruiting/talent-pipeline/TalentPipeline.tsx`
- Deleted `generateFullPipelineCandidates()` (lines 810–1013, ~204 lines).
- Deleted `seedDataFromMock()` and the inline `manualCandidates` array (lines 1014–2114, ~1,101 lines).
- Removed the `await seedDataFromMock()` call from `initializeData()` and replaced it with a comment pointing to the server-side seeders.
- Net delete: 1,306 lines.

---

## How to verify

### 1. Server boot logs
```
Server listening on port 5000
Seeding foundation objects (idempotent)...
Foundation objects seeded: 373 records
Seeding reference / lookup data (idempotent)...
Reference data seeded: 86 lookup rows
Seeding work locations and cost centers (idempotent)...
Work locations & cost centers seeded: 1497 records
Seeding requisition data... (SEED_RESET=0)
Candidates already seeded (100 exist)
```

### 2. API spot-checks
```bash
curl -sS "http://localhost:5000/api/foundation-objects?type=salutation"
# -> [{ code: "Mr.", name: "Mr.", metadata: { sortOrder: 0 }, ... }, ...]

curl -sS "http://localhost:5000/api/foundation-objects?type=requisition_status"
# -> Cancelled, Closed, Rejected, Open, Pending Approval

curl -sS "http://localhost:5000/api/foundation-objects?type=confidential_employee_class"
# -> Full-Time, Part-Time, Contract, Temporary

curl -sS "http://localhost:5000/api/candidates" | jq length         # -> 100
curl -sS "http://localhost:5000/api/requisitions" | jq length       # -> 18

curl -sS -X POST "http://localhost:5000/api/seed-data" -H "Content-Type: application/json" -d '{}'
# -> { "message": "deprecated: ...", "seeded": false }
```

### 3. Client behaviour
- Open Talent Pipeline. The console no longer shows `Initializing Talent Pipeline data...` followed by a `POST /api/seed-data`. Candidates render from the server seed only.
- Open any Requisition Detail. The Status, Employee Class, Work Shift, SLA Target selects populate from the API on first render.
- Open Confidential Requisition Modal. The Employee Class select shows the distinct `confidential_employee_class` set.
- Open the PreOnboarding view. Salutation, Suffix, Gender, Marital Status, Language, Relationship dropdowns all populate from the API.

### 4. Typechecks
```bash
pnpm exec tsc -p tsconfig.server.json --noEmit   # clean
pnpm exec tsc -p tsconfig.app.json --noEmit
```
The client typecheck reports two errors that already existed before this change and are not in the scope of this work:
- `Requisitions.tsx(803,69): Property 'jobPostingEndDate' does not exist on type 'Requisition'`
- `Requisitions.tsx(1772,21): Property 'className' does not exist on type 'EditLayoutProps'`

---

## Known data drift (pre-existing)

The seeded requisitions in `server/seed/seedRequisitions.ts` use the legacy literal `employeeClass: 'Full-Time'` for most rows, while the canonical `employee_class` lookup (which already matched the previous hardcoded `EMPLOYEE_CLASSES` array on `main`) contains `Employee / Intern / Temporary/Seasonal / Contingent`. This produces an MUI "out-of-range value `Full-Time`" warning in the Requisition Detail when viewing those rows. This drift existed on `main` before this change and is **not** a regression caused by the lookup migration. The clean fix is a one-time data migration of `requisitions.employee_class` values, but that is out of scope here.

---

## Rollback notes

If a future change needs to re-introduce client-side seeding, the deleted code is recoverable from git history at the commit immediately preceding this change. The deprecated `/api/seed-data` route is still wired and would only need its handler restored.
