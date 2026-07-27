# Talent Pipeline Module — Functional & Technical Specification

> Scope: This document describes the **Talent Pipeline** module **only**. It is the candidate-centric workspace where recruiters track and act on candidates across the full hiring lifecycle. Source of truth: `client/src/pages/recruiting/talent-pipeline/TalentPipeline.tsx` (plus its companion `CandidateDetailPanel.tsx`, shared widgets, and the `/api/candidates` backend).

---

## 1. Purpose

The Talent Pipeline is the operational hub for managing **candidates** (as opposed to the Requisitions module, which manages job openings). It gives recruiters a single screen to:

- See every candidate attached to **open** requisitions, segmented by hiring **typology** (Hourly/Agent vs. Salaried/Exempt).
- Track each candidate's position in the **lifecycle** (Pre Screening → … → Hire) and how many candidates sit in each stage.
- Change a candidate's **Status** and **Substatus** inline, or take stage-specific **actions** (schedule interview, request documents, generate offer, reject, forward to another requisition, etc.).
- **Search / filter** candidates by name, ID, requisition, client, location, hiring manager, and more.
- **Export** the current candidate view to CSV or PDF.
- **Add a new candidate** (manually or by uploading a CV that is parsed by AI).
- Drill into a single candidate's full profile via the **Candidate Detail** split-screen panel.

The module supports both **high-volume agent/hourly hiring** (different stages, substatuses, and actions) and **specialized salaried/exempt recruitment**, switching its entire stage model based on the selected typology.

---

## 2. Access & Navigation

- **Entry point:** Left-hand `SideNav` item with ID `talent-pipeline`.
- **Routing:** Navigation is **state-based** (no React Router). `BasicLayout` holds `selectedPage`; the module renders when `selectedPage === "talent-pipeline"`.
- **Deep-linking:** The component accepts an optional `initialRequisitionId` prop. When supplied (e.g., navigating in from a specific requisition), the pipeline opens pre-filtered to that requisition's candidates and clears the flag via `onInitialRequisitionConsumed`.
- **Outbound navigation:** `onNavigateToRequisition(requisitionId)` lets a candidate row jump back to the Requisitions module for its parent requisition.

---

## 3. Page Layout (render order)

```
┌─ Header ──────────────────────────────────────────────────────────────┐
│ "Talent Pipeline"  ·  N Records  ·  [typology badge]   [Export ▾] [+ Add Candidate] │
├─ Typology cards ──────────────────────────────────────────────────────┤
│  [ All Candidates  N ] [ Hourly / Agent  N ] [ Salaried / Exempt  N ]  │
├─ Lifecycle stepper (only when a typology card is selected) ────────────┤
│  ⃝Pre Screening — ⃝Pre Offer Docs — ⃝Verbal Offer — … — ⃝Hire           │
├─ Search row ──────────────────────────────────────────────────────────┤
│  [ 🔍 Search candidates… ]                              [ ⚙ Filter (N) ] │
├─ Candidate table ─────────────────────────────────────────────────────┤
│  ☑ Candidate | Contact | Status | Substatus | Req ID | … | AI Score    │
└───────────────────────────────────────────────────────────────────────┘
```

### 3.1 Header

- **Title** "Talent Pipeline" and a live **Records count** (number of rows after current filters).
- **Typology badge** — a small pill that appears when a typology is selected: `Hourly / Agent Requisitions` or `Salaried / Exempt Requisitions`.
- **Export** menu button (▾) — opens a menu with **CSV** and **PDF** options.
- **Add Candidate** — primary button that opens the New Candidate modal.

### 3.2 Typology cards

Three selectable summary cards drive the module's mode (`pipelineMode`). They reuse the **Requisitions summary-card** visual pattern (soft tint when resting; inverted saturated background + white icon chip + light text when selected).

| Card | `pipelineMode` value | Count shown | Selected color |
|---|---|---|---|
| **All Candidates** | `null` | `hourly + salaried` | Green (`extended-green`) |
| **Hourly / Agent** | `'Agent/Hourly'` | candidates categorized Agent/Hourly | Teal (`extended-teal`) |
| **Salaried / Exempt** | `'Exempt'` | candidates not Agent/Hourly (Exempt + Confidential) | Yellow (`extended-yellow`) |

Behavior:
- **All Candidates is selected by default** (`pipelineMode === null`). It shows the full open-requisition candidate pool and **hides** the lifecycle stepper.
- Selecting **Hourly/Agent** or **Salaried/Exempt** filters the table to that typology **and** reveals the lifecycle stepper for that typology.
- Clicking a card resets requisition/status sub-filters (`selectedRequisition`, `filterRequisitionId`, `selectedStatus`) and re-enables `showAllCandidates`.

### 3.3 Lifecycle stepper

- Rendered **only when a typology is selected** (`pipelineMode` is truthy).
- Each step shows the **stage label**, a **count circle** (number of candidates currently bucketed in that stage), and is **clickable** to filter the table to that stage's status.
- **Styling:** carries the typology's extended-color accent (teal for Hourly/Agent, yellow for Salaried/Exempt) on resting step circles, connectors, and the container border. The **selected** step pops in **navy** (`--background-primary-main`) with light text and a bolder label.
- Stages are derived from `activeStatusCards` (see §6), excluding the terminal `Rejected / Withdraw` bucket, so stepper counts always align with `getStatusCount()`.
- Horizontally scrollable on narrow viewports.

### 3.4 Search row

- **Search input** (left) — quick text search across candidate name, email, candidate ID, and requisition ID.
- **Filter button** (right) — labeled `Filter (N)` where N is the active-filter count; opens the advanced filter Drawer (see §5.2). The Drawer's paper/spacing matches the Requisitions Advanced Search panel exactly.

### 3.5 Candidate table

Shared `DataTable` component with row selection (checkboxes) enabling bulk actions. Columns (in order):

| Column | Content / behavior |
|---|---|
| **(checkbox)** | Row selection for bulk actions |
| **Candidate** | Avatar + full name + candidate ID (e.g., `CAND-042`) |
| **Contact** | Email + phone |
| **Status** | **Inline-editable** dropdown (lifecycle status) |
| **Substatus** | **Inline-editable** dropdown, options depend on the current Status + typology |
| **Req ID** | Requisition number; links into the Requisition Finder / parent requisition |
| **App ID** | Application ID |
| **App Date** | Application date |
| **Client** | Profit-center client |
| **Location** | Work location |
| **Hiring Mgr** | Hiring manager |
| **Req Owner** | Requisition owner |
| **Documents** | Document-completion progress indicator |
| **Days** | Days in current stage |
| **Target Date** | Target hire date |
| **AI Score** | AI Fit Score for the candidate |

Clicking a row opens the **Candidate Detail** split-screen (`CandidateDetailPanel`).

---

## 4. Candidate Lifecycle Model

### 4.1 Status bucketing

`getPipelineBucketStatus(candidate)` maps a stored status to its display bucket:

```ts
if (candidate.status === 'PreHire Validation Completed') return 'Ready for Hire';
return String(candidate.status || '');
```

So a candidate whose stored status is `PreHire Validation Completed` is surfaced in the **Ready for Hire** stage in the pipeline UI, while still being a distinct terminal-ish state elsewhere.

### 4.2 Stage sets by typology

The stepper and inline status options switch based on typology via `activeStatusCards`:

```ts
const activeStatusCards = pipelineMode === 'Exempt' ? exemptStatusCards : statusCards;
// Agent/Hourly and Confidential share the same (statusCards) stages.
```

**Hourly / Agent stages (`statusCards`)** — display label → underlying `status`:

| Stepper label | `CandidateStatus` | Required stage |
|---|---|---|
| Pre Screening | `Prescreening` | ✔ |
| Pre Offer Docs | `Preoffer Docs` | — |
| Verbal Offer | `Verbal Offer` | — |
| Offer (Legal) | `Offer (Legal)` | ✔ |
| Pre Onboarding | `PreOnboarding` | ✔ |
| Background Check | `Background Check` | ✔ |
| Pre Hire Validation | `PreHire Validation` | ✔ |
| Ready for Hire | `Ready for Hire` | ✔ |
| Hire | `New Hire` | ✔ |
| Rejected / Withdraw | `Rejected / Withdraw` | ✔ (terminal, excluded from stepper) |

**Salaried / Exempt stages (`exemptStatusCards`)** — note the interview-centric early stages:

| Stepper label | `CandidateStatus` |
|---|---|
| Apply / Prescreen | `Prescreening` |
| Recruiter Interview | `Recruiter Interview` |
| Manager Interview | `Manager Interview` |
| Offer (Legal) | `Offer (Legal)` |
| Pre Onboarding | `PreOnboarding` |
| Background Check | `Background Check` |
| Pre Hire Validation | `PreHire Validation` |
| Ready for Hire | `Ready for Hire` |
| Hire | `New Hire` |
| Rejected / Withdraw | `Rejected / Withdraw` (terminal, excluded from stepper) |

> The key difference: Hourly/Agent flows through **Pre Offer Docs → Verbal Offer**, whereas Salaried/Exempt flows through **Recruiter Interview → Manager Interview** before the offer stages. The back half (Offer (Legal) onward) is identical.

### 4.3 Substatus options

Substatus dropdown options are keyed by Status and typology (`AGENT_SUBSTATUS_MAP` for Hourly/Agent, `EXEMPT_SUBSTATUS_MAP` for Exempt — both defined in `client/src/types/candidate.ts`).

**`AGENT_SUBSTATUS_MAP`:**

| Status | Substatus options |
|---|---|
| Prescreening | Pending review, In progress, Completed, No show, Disqualified |
| Preoffer Docs | Pending documents, Documents sent, Documents received, Incomplete, Completed |
| Verbal Offer | Verbal offer pending, Verbal offer extended, Verbal offer accepted, Verbal offer declined |
| Offer (Legal) | Offer pending, Offer sent, Offer rejected, Offer accepted |
| PreOnboarding | Pending start, Onboarding initiated, Forms completed, Pending signature, Completed |
| Background Check | Pending submission, Submitted, In review, Failed, Dispute filed |
| PreHire Validation | Pending validation, Docs under review, Validated, Rejected |
| Ready for Hire | Cleared for hire, Start date confirmed, Pending start date, On hold |
| New Hire | Hired, No show day 1, Rescinded |
| Rejected / Withdraw | Candidate withdrew, Req. closed, Failed assessment, Background failed, Offer rejected, No show – multiple |

**`EXEMPT_SUBSTATUS_MAP`** (differs in the early stages):

| Status | Substatus options |
|---|---|
| Prescreening | Application received, Under review, Screened – passed, Screened – failed, No show |
| Recruiter Interview | Interview scheduled, Interview completed, Pending feedback, Interview passed, Interview failed |
| Manager Interview | Interview scheduled, Interview completed, Pending feedback, Interview passed, Interview failed |
| Offer (Legal) | Offer pending, Offer sent, Offer rejected, Offer accepted |
| PreOnboarding | Pending start, Onboarding initiated, Forms completed, Pending signature, Completed |
| Background Check | Pending submission, Submitted, In review, Failed, Dispute filed |
| PreHire Validation | Pending validation, Docs under review, Validated, Rejected |
| Ready for Hire | Cleared for hire, Start date confirmed, Pending start date, On hold |
| New Hire | Hired, No show day 1, Rescinded |
| Rejected / Withdraw | Candidate withdrew, Req. closed, Failed assessment, Background failed, Offer rejected, No show – multiple |

### 4.4 Typology categorization

`getCandidateCategory(candidate)` resolves a candidate's typology from its parent requisition:

```ts
if (req?.isConfidential) return 'Confidential';
if (req?.requisitionCategory === 'Exempt') return 'Exempt';
return 'Agent/Hourly';
```

For UI segmentation: **Confidential** candidates roll up under **Salaried / Exempt** (i.e., "not Agent/Hourly") and use the same `statusCards` stage flow as Agent/Hourly only when `pipelineMode !== 'Exempt'` — the explicit Exempt mode is what swaps in `exemptStatusCards`.

---

## 5. Filtering

The visible rows (`filteredCandidates`) are produced by `applyFilters()`, combining several independent filters:

### 5.1 Quick search
Free-text match against candidate name, email, candidate ID, and requisition ID.

### 5.2 Advanced Filter Drawer
Opens from the **Filter (N)** button. Reuses the shared `RequisitionsFilterWidget` (the same component used by the Requisitions module), exposing requisition-level filters such as Requisition ID, Job Title, Requisition Status, Job Posting Status, Target Hire Date range, Work Location, Profit Center Client, Profit Center, Cost Center, Hiring Manager, Requisition Owner, Requisition Originator, and "Open Requisitions in My Org". Draft vs. applied state is tracked with `draftFilters` / `widgetFilters`; Apply and Clear All commit/reset.

### 5.3 Requisition Finder
A separate right-side Drawer for picking a **specific requisition** to scope the candidate list to. Selecting one sets `selectedRequisition` / `filterRequisitionId`.

### 5.4 Typology & stage filters
- `pipelineMode` filters by typology (see §3.2).
- `selectedStatus` (set by clicking a lifecycle stepper step) filters to `getPipelineBucketStatus(c) === selectedStatus`.
- `showAllCandidates` — when `true`, shows candidates across **all open** requisitions; otherwise scoped to the selected requisition.

---

## 6. Counts

- **Typology counts** (`typologyCounts`): `{ all: hourly + salaried, hourly, salaried }`, computed by categorizing each candidate in the open-requisition pool.
- **Stage counts** (`getStatusCount(status)`): number of candidates whose bucketed status equals that stage, within the current filtered set.

---

## 7. Candidate Actions

Beyond inline Status/Substatus edits, each candidate exposes **stage-specific actions** (via row actions / detail panel), resolved by `getActionsForCandidateStatus(status)`. Examples:

**Hourly / Agent:**
- *Prescreening:* Update Interview Details, Forward to Preoffer Documents / Verbal Offer / Offer (Legal), Disposition/Reject, Email candidate, Add Notes, Forward to another Requisition.
- *Preoffer Docs:* Email Candidate, Request Documents, Forward to Verbal Offer / Offer (Legal), Disposition/Reject, Add Notes, Forward to another Requisition.
- *Verbal Offer:* Generate Verbal Offer (Salary Calculator), Rejected Offer, Disposition/Reject, Forward to Offer (Legal), …

**Salaried / Exempt:**
- *Prescreening (Apply / Prescreen):* Schedule Recruiter Interview, Disposition/Reject, Email candidate, Add Notes, Forward to another Requisition.
- *Recruiter Interview:* Update Interview Details, Forward to Manager Interview, Disposition/Reject, Email Candidate, Add Notes, Forward to another Requisition.
- *Manager Interview:* Update Interview Details, Forward to Offer (Legal), Disposition/Reject, Email Candidate, Add Notes, Forward to another Requisition.

**Bulk actions:** With multiple rows selected, the module supports bulk status moves / dispositions (mirroring the candidate routes' bulk endpoints).

---

## 8. Add Candidate

- Triggered by the header **Add Candidate** button (`newCandidateOpen`).
- **CV parsing:** A CV file can be uploaded to `POST /api/ai/parse-cv`; the AI response auto-fills First Name, Last Name, Email, Phone, and a Summary.
- **Manual entry:** Requisition ID, source, candidate type (Internal/External), and the other profile fields.
- New candidates are created against a real requisition (FK integrity — candidates must point at an existing `requisition_id`).

---

## 9. Export

- Implemented with helpers from `@/utils/candidateExport`:
  - `exportCandidatesToCSV(filteredCandidates)` — CSV download (with value escaping).
  - `exportCandidatesToPDF(filteredCandidates)` — PDF via `html2pdf.js`.
- Export operates on the **current filtered set** (`filteredCandidates`), so what you see is what you export.

---

## 10. API Surface (consumed by this module)

| Method & path | Purpose |
|---|---|
| `GET /api/candidates` | Load all candidates (the pipeline pool). |
| `GET /api/requisitions` | Load requisitions for typology/category, client, location, owner context and for filters. |
| `GET /api/foundation-objects?type=…` | Lookup/dropdown option data for filters and forms. |
| `PATCH /api/candidates/:id` | Persist inline edits (Status, Substatus) and other candidate field updates. |
| `GET /api/candidates/:id/offers` | Offer history (used for Offer (Legal) counts/state). |
| `POST /api/ai/parse-cv` | AI CV parsing for Add Candidate auto-fill. |

Candidate writes go through the storage layer (`CandidateStorage.update(id, data)` → `PATCH /api/candidates/:id`). Candidates also have sub-resources on the backend (timeline, documents, offers, communications, tasks) surfaced in the Candidate Detail panel.

---

## 11. Data Notes

- **Soft delete:** candidates carry a nullable `deleted_at`; list/read paths filter `deleted_at IS NULL`. UI deletes are soft by default.
- **FK integrity:** `candidates.requisition_id → requisitions.requisition_id` (RESTRICT, targets the business key); candidate sub-rows cascade on candidate delete.
- **Domain ID:** PreHire completion generates a unique Domain ID (`iqor.firstname.lastname[-N]`) and sets `status='PreHire Validation Completed'` — which the pipeline buckets as **Ready for Hire**.

---

## 12. Styling & Conventions (module-specific)

- **MUI components only** — no Tailwind, no MUI `ThemeProvider`.
- **Semantic CSS tokens only** from `iqor_tokens_V1.5.css` (e.g., `--text-primary-main`, `--background-extended-teal-subtle`, `--border-extended-yellow-soft`); never raw palette scales. Token family must match role (text/background/border/icon).
- **Typology accents** use the extended palette: **teal** = Hourly/Agent, **yellow** = Salaried/Exempt, **green** = All Candidates. **Navy** (`--background-primary-main`) marks the selected/active state.
- **Spacing** uses standard tokens (`--spacing-4/8/12/16/24/…`).
- **SVG icons** rendered as monochrome masks recolored via CSS `mask` (quoted shorthand), e.g. `mask: url("…") no-repeat center`.
- **Popovers/Menus** (Export menu, dropdowns) follow the iQor popover rules: padded paper, rounded list items, `--action-primary-hovered` hover.
- **`data-testid`** is present on all meaningful elements, following `{component}__{element}` kebab-case (e.g., `talent-pipeline__typology-card-all`, `talent-pipeline__lifecycle-stepper`, `talent-pipeline__search-input`).

---

## 13. Key Files

| File | Role |
|---|---|
| `client/src/pages/recruiting/talent-pipeline/TalentPipeline.tsx` | Main module: header, typology cards, stepper, search/filter, table, actions, export, add-candidate. |
| `client/src/pages/recruiting/talent-pipeline/CandidateDetailPanel.tsx` | Single-candidate split-screen detail view. |
| `client/src/types/candidate.ts` | `CandidateStatus`, `SubStatus`, `AGENT_SUBSTATUS_MAP`, `EXEMPT_SUBSTATUS_MAP`, related types. |
| `client/src/components/RequisitionsFilterWidget.tsx` | Shared advanced filter widget used in the Filter Drawer. |
| `client/src/components/DataTable.tsx` | Shared table used for the candidate grid. |
| `client/src/utils/candidateExport.ts` | CSV / PDF export helpers. |
| `client/src/components/layout/BasicLayout.tsx` | State-based navigation host (`selectedPage`). |
