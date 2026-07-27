# Talent Management (Talent Pipeline) — Feature Specification

> Scope: the **Talent Pipeline** menu of the iQor Talent App — the module that manages a candidate's journey from application through hire. This document is a reverse-engineered, source-of-truth specification covering requirements, business rules, the database schema, API contracts, component architecture, and a forward implementation roadmap.
>
> Source roots: `client/src/pages/recruiting/talent-pipeline/`, `server/routes/candidates.ts`, `server/routes/confidential-candidates.ts`, `lib/db/src/schema/index.ts`, `client/src/types/candidate.ts`.

---

## 1. Overview & Purpose

The Talent Pipeline is the recruiter-facing workspace for moving candidates through a multi-stage hiring lifecycle. It provides:

- A **bucketed pipeline board** (status cards with live counts) that doubles as a filter.
- A **candidate table** with quick search, advanced filters, and inline status/sub-status editing.
- A **candidate detail panel** (tabbed) for profile, interviews, notes/comms, documents, offers, background check, audit trail, and PreHire validation.
- **Offer generation** (verbal + legal), **bulk actions** (reject, status change), and **AI assistance** (Ava).

The module supports distinct **pipeline lifecycles** keyed to the requisition/candidate population, plus a confidential variant for sensitive requisitions.

### 1.1 Pipeline modes

| Mode | Lifecycle | Notes |
|------|-----------|-------|
| **Agent/Hourly** | Offer-docs flow | High-volume; Preoffer Docs → Verbal Offer → Legal Offer |
| **Exempt / Salaried** | Interview flow | Recruiter Interview → Manager Interview → Legal Offer |
| **Confidential** | Offer-docs flow (restricted) | Backed by `CONF-*` candidate rows; `isConfidential = true` |
| **All-Candidates (null)** | Offer-docs flow (default) | Global cross-requisition view |

> Implementation invariant: all four flow selectors (status cards, sub-status map, action branch, detail-panel stepper) key on `pipelineMode === 'Exempt'` for the interview flow; **everything else falls through to the offer-docs branch** (so `null` All-Candidates + Confidential default safely and avoid MUI out-of-range selects).

---

## 2. Functional Requirements

### 2.1 Pipeline board (status buckets)
- **FR-1** Display a horizontal row of status cards, one per `CandidateStatus`, each showing the stage label and a live candidate count for the active population.
- **FR-2** Card labels differ per pipeline mode:
  - **Agent/Hourly:** Apply / Prescreening · Preoffer docs · Verbal offer · Offer (Legal) · PreOnboarding · Background check · PreHire validation · Ready for hire · Hired · Rejected / Withdraw
  - **Exempt:** Apply / Prescreen · Recruiter interview · Manager interview · Offer (Legal) · PreOnboarding · Background check · PreHire validation · Ready for hire · Hire · Rejected / Withdraw
- **FR-3** Clicking a card filters the table to that status; clicking again clears the filter.

### 2.2 Candidate table
- **FR-4** Columns: Candidate Name, Application ID, Requisition ID, Status, Sub-status, Document Status (+ row actions).
- **FR-5** Quick search by name/email; advanced filters (country, date range, requisition owner, hiring manager, client/profit-center foundation objects).
- **FR-6** Inline **Status** select; selecting a status repopulates the **Sub-status** select from the mode-specific map.
- **FR-7** A "Clear Filters" affordance resets all active filters and pagination.
- **FR-8** Row selection enables **bulk actions** (bulk reject, bulk status change).

### 2.3 Candidate detail panel (tabs)
- **FR-9** Tabs: **Summary**, **Interview/Assessments**, **Notes/Comms**, **Documents**, **Offers/BGC**, **Audit Trail**, and conditionally **PreHire Validation**.
- **FR-10** Summary shows editable personal + application info (inline edit/save).
- **FR-11** A **stepper** reflects the candidate's stage along the active pipeline and supports manual stage override.
- **FR-12** Offers tab exposes offer creation (Legal); for Agent/Hourly at the Verbal Offer stage it surfaces verbal-offer generation.

### 2.4 Offers
- **FR-13** **Verbal offer:** `OfferCalculatorModal` → `VerbalOfferPreviewModal`; calculation uses salary/geo-pay data; result persisted to `candidates.verbalOfferData` and/or `candidate_offers`.
- **FR-14** **Legal offer:** `CreateLegalOfferModal` produces a formal offer document persisted to `candidate_offers` with lifecycle (pending → sent → accepted/rejected).

### 2.5 Lifecycle transitions
- **FR-15** **PreHire Validation Complete** generates a unique Domain ID (`iqor.firstname.lastname[-N]`) and sets status to `PreHire Validation Completed` (terminal-adjacent).
- **FR-16** **Reject/Disposition** records a rejection category + reason and a timeline event; supports single and bulk.

### 2.6 Confidential
- **FR-17** Confidential requisitions use a separate population (`isConfidential = true`, `CONF-*` IDs); standard `/candidates` listing excludes them.

### 2.7 AI (Ava)
- **FR-18** AI endpoints assist with parsing, summaries, and job-posting text; surfaced inside the detail panel.

---

## 3. Business Rules

### 3.1 Status & sub-status vocabulary
`CandidateStatus` (stored keys, unchanged across UI relabeling): `Prescreening`, `Preoffer Docs`, `Verbal Offer`, `Recruiter Interview`, `Manager Interview`, `Offer (Legal)`, `PreOnboarding`, `Background Check`, `PreHire Validation`, `Ready for Hire`, `New Hire`, `Rejected / Withdraw`.

> **BR-1** Display labels are decoupled from stored status keys. Relabeling the cards must never change the persisted `status` value.

**Agent/Hourly sub-status map** (per stage):

| Stage (status key) | Sub-statuses |
|---|---|
| Prescreening | Apply / Prescreening · In Review · Candidate Rejected / Dispositioned |
| Preoffer Docs | Preoffer docs · Documents Completed · Documents In Review · Candidate Rejected / Dispositioned |
| Verbal Offer | Verbal offer · Verbal offer extended · Verbal offer accepted · Verbal offer rejected · Candidate Rejected / Dispositioned |
| Offer (Legal) | Offer (Legal) · Offer sent · Offer accepted · Offer rejected · Candidate Rejected / Dispositioned |
| PreOnboarding | PreOnboarding · Onboarding initiated · Onboarding started · Documents pending · Onboarding Completed · Candidate Rejected / Dispositioned |
| Background Check | Background check · Background initiated · Background started · Background passed · Background failed · Background Incompleted · Candidate Rejected / Dispositioned |
| PreHire Validation | PreHire validation · Validation started · Validation complete · Validation rejected · Candidate Rejected / Dispositioned |
| Ready for Hire | Ready for hire |
| New Hire | Hired · No show day 1 · Candidate Rejected / Dispositioned |
| Rejected / Withdraw | Candidate withdrew · Candidate Rejected / Dispositioned |

**Exempt sub-status map** (per stage):

| Stage (status key) | Sub-statuses |
|---|---|
| Prescreening | Apply / Prescreen · In Review · Candidate Rejected / Dispositioned |
| Recruiter Interview | Recruiter interview · Interview scheduled · Interview passed · Interview failed · Candidate Rejected / Dispositioned |
| Manager Interview | Manager interview · Interview scheduled · Interview passed · Interview failed · Candidate Rejected / Dispositioned |
| Offer (Legal) | Offer (Legal) · Offer sent · Offer accepted · Candidate Rejected / Dispositioned |
| PreOnboarding | PreOnboarding · Onboarding initiated · Onboarding started · Documents pending · Onboarding Completed · Candidate Rejected / Dispositioned |
| Background Check | Background check · Pending submission · Submitted · In review · Cleared · Failed · Dispute filed · Candidate Rejected / Dispositioned |
| PreHire Validation | PreHire validation · Validation started · Validation complete · Validation rejected · Candidate Rejected / Dispositioned |
| Ready for Hire | Ready for hire |
| New Hire | Hired · No show day 1 · Candidate Rejected / Dispositioned |
| Rejected / Withdraw | Candidate withdrew · Candidate Rejected / Dispositioned |

- **BR-2** The first sub-status of each stage is the default/entry sub-status when a candidate enters that stage.
- **BR-3** `Candidate Rejected / Dispositioned` is available from every active stage and routes the candidate into the rejection workflow.

### 3.2 Lifecycle & gating
- **BR-4** **Domain ID** is generated only at PreHire Validation Complete and must be unique (`candidates.domain_id` unique). Collisions append `-N`.
- **BR-5** Terminal states (`PreHire Validation Completed`, `Hired`) hide further lifecycle actions for that candidate.
- **BR-6** Rejection requires a category (`RejectionCategory`) and reason; both are persisted and a timeline event is written.

### 3.3 Visibility & data integrity
- **BR-7** Confidential candidates (`isConfidential = true`) are excluded from the standard candidate listing and surfaced only through confidential endpoints/views.
- **BR-8** Deletes are **soft** (`deleted_at`); all read paths filter `deleted_at IS NULL`.
- **BR-9** `candidates.requisition_id` must reference an existing `requisitions.requisition_id` (FK RESTRICT) — no orphan candidates.
- **BR-10** Counts use SQL `count(*)`, never `select * → .length`.
- **BR-11** Seeds are idempotent and gated by `SEED_RESET`; boot-time seeding must not silently revert UI edits.

### 3.4 Offers
- **BR-12** Verbal offer data is captured before a legal offer; salary auto-population derives from the requisition work-location country via geo pay components.
- **BR-13** Legal offer status transitions: `pending → sent → accepted | rejected` (with corresponding timestamps).

---

## 4. Database Schema

All candidate-domain tables (Drizzle, PostgreSQL). Text PKs are app-generated; timestamps default `now()`.

### 4.1 `candidates`
Primary entity. Key columns:

| Column | Type | Notes |
|---|---|---|
| `id` | text PK | app UUID |
| `candidate_id` | text **unique**, not null | business key (`CAND-*` / `CONF-*`) |
| `requisition_id` | text, not null | FK → `requisitions.requisition_id` (RESTRICT / cascade update) |
| `application_id`, `application_date`, `applied_date` | text | |
| `email`, `phone`, `full_name` | text, not null | |
| `first_name`/`middle_name`/`last_name`, `legal_*`, `preferred_name` | text | |
| `status` | text, not null | one of `CandidateStatus` keys |
| `sub_status` | text, not null | from the mode-specific map |
| `document_status` | text, not null | |
| `salary_data`, `verbal_offer_data`, `interview_data`, `skills`, `emergency_contacts` | json | |
| `is_confidential` | boolean, default false | |
| `candidate_type`, `hire_type`, `vendor` | text | |
| `rejection_reason`, `rejection_category`, `withdrawn_date` | text | |
| `domain_id` | text **unique** | set at PreHire complete |
| Demographics / IDs (PH-specific): `pagibig_number`, `philhealth_number`, `tin_number`, `sss_number`, `national_id*`, `date_of_birth`, `nationality`, `gender`, `marital_status`, etc. | text | country-specific |
| Address: `address_line_1..3`, `city`, `state`, `postal_code`, `home_*` | text | |
| `created_at`, `updated_at`, `deleted_at` | timestamp | soft delete via `deleted_at` |

**Indexes:** `requisition_id`, `status`, `sub_status`, `current_job_title`, `deleted_at`.

### 4.2 Child tables (all `candidate_id` → `candidates.id`, **ON DELETE CASCADE**, indexed)

| Table | Purpose | Notable columns |
|---|---|---|
| `candidate_timeline` | Audit / history events | `event_type`, `from_value`, `to_value`, `field_name`, `notes`, `performed_by`, `performed_by_role`, `created_at` (+ `created_at` index) |
| `candidate_documents` | Uploaded files | `document_type`, `file_name`, `file_path`, `status` (default `uploaded`), `verification_status` (default `unverified`), `mandatory`, `signature_data`, `signed_by`, `signed_date`, `category`, `display_name`, `uploaded_at` |
| `candidate_offers` | Verbal/legal offers | `offer_type`, `job_title`, `salary`, `template_id`, `recruiter`, `file_name`, `html_content`, `status` (default `pending`), `sent_date`, `accepted_date`, `rejected_date`, `metadata` |
| `candidate_communications` | Emails / messages | `type`, `title`, `description`, `content`, `sent_at`, `metadata` |
| `candidate_tasks` | Recruitment/onboarding tasks | `title`, `status` (default `pending`), `priority`, `completed`, `completed_at`, `metadata` |

### 4.3 Related tables
- `requisitions` — parent of candidates (business key `requisition_id`).
- `job_postings` — `requisition_id` → `requisitions.id` (cascade).
- `foundation_objects` — DB-driven lookups/dropdowns (`object_type`, `parent_code`), unique on `(object_type, code)`.

### 4.4 Conventions
- **Soft delete** everywhere (`deleted_at`); `forceDelete` for hard deletes only.
- **`set_updated_at()` trigger** on `candidates` (and requisitions/job_postings/foundation_objects).
- **Known timestamp naming:** `candidate_documents.uploaded_at` and `candidate_communications.sent_at` are semantically `created_at` (kept for frontend JSON keys).
- **Migrations:** schema-first via `drizzle-kit push` to dev; **production schema changes flow through Replit Publish** (never push to prod `DATABASE_URL`).

---

## 5. API Specifications

Base path: `/api`. Same-origin in dev and prod.

### 5.1 Candidates (`server/routes/candidates.ts`)

| Method | Path | Purpose / Notes |
|---|---|---|
| GET | `/candidates` | List active, non-confidential candidates. Optional `?requisitionId=`. |
| GET | `/candidates/:id` | Fetch one by UUID. |
| POST | `/candidates` | Create (UUID generated; validated by `createCandidateSchema`). |
| PUT | `/candidates/:id` | Update (status/sub-status/profile). |
| DELETE | `/candidates/:id` | **Soft delete** (`deleted_at`). |
| POST | `/candidates/:id/prehire-complete` | Generate `domain_id` if missing; set status to PreHire Validation Completed. |
| POST | `/candidates/bulk-reject` | `{ candidateIds, rejectionCategory, rejectionReason, performedBy }` — transactional reject + timeline events. |
| POST | `/candidates/bulk-update-status` | `{ candidateIds, status, performedBy, notes }` — transactional status update + timeline. |
| GET | `/trainers` | Lookup of candidates with job title 'Trainer' (slugged names). |

**Sub-resources:**

| Method | Path | Purpose |
|---|---|---|
| GET / POST | `/candidates/:candidateId/timeline` | Audit events |
| GET / POST | `/candidates/:candidateId/documents` | Document metadata |
| GET / POST | `/candidates/:candidateId/offers` | Offers + status |
| GET | `/candidates/:candidateId/communications` | Comms history |
| GET | `/candidates/:candidateId/tasks` | Tasks |

### 5.2 Confidential candidates (`server/routes/confidential-candidates.ts`)

| Method | Path | Purpose |
|---|---|---|
| GET | `/confidential-candidates` | List where `isConfidential = true`. |
| GET | `/confidential-candidates/by-requisition/:requisitionId` | Filtered by requisition. |
| POST | `/confidential-candidates` | Create with `isConfidential: true`; auto IDs `CONF-<REQ>-<RAND>`; placeholder email/phone if missing. |
| PUT | `/confidential-candidates/:id` | Update. |
| POST | `/confidential-candidates/:id/prehire-complete` | PreHire complete (confidential logging). |
| DELETE | `/confidential-candidates/:id` | Soft delete. |

### 5.3 Lookups & AI

| Method | Path | Purpose |
|---|---|---|
| GET | `/foundation-objects?type=&parentCode=` | Dropdown/lookup data. |
| GET | `/candidate-field-schema?country=XXX` | Country-specific candidate field schema + picklists + pay components. |
| POST | `/ai/job-posting-assist` | Generate/refine posting text. |
| POST | `/ai/parse-requisition` | Structured extraction from raw requisition text. |
| * | `/ai/ava/*` | Ava assistant features (summaries, scheduling). |

### 5.4 Storage layer (`server/storage.ts`)
- `CandidateStorage`: `getAll`/`getById` (filter `deleted_at IS NULL`), `create`, `update` (auto `updated_at`), `delete` (soft), `forceDelete`, `count`, `bulkUpdateStatus(ids, status, updates)` via `inArray`, `getTrainers`.
- `CandidateTimelineStorage` / `CandidateDocumentStorage` / `CandidateOfferStorage` / `CandidateTaskStorage`: scoped CRUD (`getByCandidate`, `create`, `createMany`).
- `FoundationObjectStorage`: `getByType`, `getByTypeAndParent`, `bulkInsert`.
- `withTransaction(fn)`: re-export of `db.transaction` for atomic multi-step writes (bulk-reject/bulk-update-status are the canonical examples).

---

## 6. Component Architecture

```
TalentPipeline.tsx                  ← orchestrator: state, data fetch, view switching, modals
├── Requisition side panel          ← collapsible list; filters candidates by requisition
├── Status bucket cards             ← per-status cards w/ counts (mode-specific labels)
├── DataTable.tsx                   ← candidate table (columns, filters, inline status/sub-status)
├── Bulk action bar                 ← bulk reject / bulk status change
├── CandidateDetailPanel.tsx        ← tabbed detail (slide-in / fullscreen)
│   ├── Summary tab                 ← personal + application info (inline edit)
│   ├── Interview/Assessments tab   ← scores, Ava fit, notes
│   ├── Notes/Comms tab             ← timeline + email
│   ├── Documents tab               ← uploads + verification status
│   ├── Offers/BGC tab              ← verbal/legal offers + background check
│   ├── Audit Trail tab             ← status-change history
│   ├── Stepper                     ← AGENT_PIPELINE / EXEMPT_PIPELINE progress + override
│   └── Dialogs: Reject/Disposition, Email, Scheduling
├── CandidateDetailView.tsx         ← fullscreen layout variant of the detail
├── CandidatePortal.tsx             ← candidate's-eye view of the process
├── CandidatePrehirePage.tsx        ← PreHire Validation workflow
├── OfferCalculatorModal.tsx        ← verbal offer calculation
├── VerbalOfferPreviewModal.tsx     ← verbal offer letter preview
└── CreateLegalOfferModal.tsx       ← legal offer creation
```

### 6.1 State & navigation
- Centralized `useState`/`useMemo` in `TalentPipeline.tsx`. Internal navigation via `viewMode` (`list` | `detail` | `portal` | `prehire`); no react-router.
- Module entry through the app side navigation (`selectedPage` state in `BasicLayout`).

### 6.2 Flow-selection invariant
Four selectors must agree on the active flow (all keyed `pipelineMode === 'Exempt'` → interview flow, else offer-docs):
1. Status bucket cards (`statusCards` vs `exemptStatusCards`).
2. Sub-status map (`AGENT_SUBSTATUS_MAP` vs `EXEMPT_SUBSTATUS_MAP`).
3. Action branch (`getActionsForCandidateStatus`).
4. Detail-panel stepper (`AGENT_PIPELINE` vs `EXEMPT_PIPELINE`).

> Diverging selectors cause the stage index to resolve to -1 and MUI "out-of-range value" select warnings.

### 6.3 Frontend conventions (mandatory)
- **MUI only**; **semantic CSS tokens only** (`--text-*`, `--background-*`, `--border-*`, `--icon-*`), matched to role. No raw palette scales, no Tailwind, no MUI ThemeProvider.
- Typography via `.font-style-*` classes; spacing only via approved `--spacing-*` tokens.
- SVG icons via `mask-image` from `?url` imports.
- **`data-testid` on every meaningful element**, kebab `{component}__{element}` (e.g. `talent-pipeline__status-card-prescreening`, `candidate-detail-panel__primary-btn-8`); repeated items append id/index.
- Popovers/menus: padded paper, rounded items, `--action-primary-hovered` hover.

---

## 7. Implementation Roadmap

Phased plan for evolving the module. Each phase is independently shippable.

### Phase 0 — Stabilization (current baseline)
- Pipelines un-inverted (Agent/Hourly = offer-docs, Exempt = interview). ✅
- Sub-status maps aligned to the reference tracker. ✅
- Candidate detail panel action bar removed per product direction. ✅
- **Open item:** resolve residual MUI "out-of-range value" select warnings by normalizing stored `status`/`sub_status` to the current vocabulary (data migration) and guarding selects with `value ?? ''`.

### Phase 1 — Data integrity & consistency
- Migrate legacy candidate `status`/`sub_status` values to the canonical vocabulary; add a boot-time, **non-destructive** normalization pass (respect `SEED_RESET`).
- Introduce a typed status-transition table (allowed next-statuses per stage per mode) and enforce it server-side on `PUT /candidates/:id` and bulk-update.
- Add server validation that `sub_status ∈ map[status]` for the candidate's pipeline mode.

### Phase 2 — Offer & BGC workflow hardening
- Persist verbal offers consistently to `candidate_offers` (today some data lives in `candidates.verbal_offer_data`); define a single source of truth.
- Model Background Check as first-class sub-resource (status timeline, dispute handling) rather than free-text sub-status.
- Add offer lifecycle endpoints (`/offers/:id/send|accept|reject`) with timeline events.

### Phase 3 — Bulk & audit completeness
- Extend bulk operations (bulk move-stage, bulk email) inside transactions with full timeline coverage.
- Surface a unified Audit Trail view sourced from `candidate_timeline` across all mutating actions (status, field edits, offers, documents).

### Phase 4 — AI (Ava) deepening
- Formalize `/ai/ava/*` routes (summaries, next-best-action, interview scheduling) with documented request/response contracts.
- Candidate fit scoring surfaced in the Interview/Assessments tab with provenance.

### Phase 5 — Confidential parity & access control
- Bring confidential views to feature parity (bulk actions, offers) while preserving exclusion from standard listings.
- Add role-based gating for confidential requisitions.

### Phase 6 — Performance & UX
- Server-side pagination/filtering for the candidate table (currently client-side memo).
- Virtualized table for large requisitions; debounced search; indexed filter columns verified against query plans.

---

## 8. Non-Functional Requirements
- **Single-process** monolith: Express serves API + React (Vite middleware in dev). Reads `PORT` (required).
- **HMR disabled** on Replit — restart the `Start application` workflow to see changes.
- **Soft-delete + transactions** for all mutations; counts via SQL aggregate.
- **Schema changes**: dev via `drizzle-kit push`; prod via Replit Publish diff only.
- **Accessibility/testability**: exhaustive `data-testid` coverage enables Playwright e2e.

---

*This document reflects the codebase as analyzed and is intended as the working specification for the Talent Pipeline / Talent Management menu.*
