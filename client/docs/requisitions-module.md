# Requisitions Module — Functional & Technical Specification

> Scope: This document describes the **Requisitions** module **only**. It is the requisition-centric (job-opening) workspace where recruiters create, approve, post, staff, and close job requisitions. Source of truth: `client/src/pages/recruiting/requisitions/Requisitions.tsx` (list/tracker), `NewRequisitionPage.tsx` (create), `RequisitionDetail.tsx` (detail/edit, exports `RequisitionDetailView`), `JobPostingEditor.tsx`, the requisition modals, the shared `RequisitionsFilterWidget`/`DataTable`, and the `/api/requisitions` + `/api/job-postings` backend.

---

## 1. Purpose

The Requisitions module is the operational hub for managing **job openings** (as opposed to the Talent Pipeline, which manages candidates). It lets recruiters:

- See every active requisition in a **Requisitions Tracker** table, segmented by **type** (Agent/Hourly, Exempt/Salaried, Contingent Worker, Confidential) and **open** state.
- **Create** new requisitions manually (blank form) or via **AI** that parses a free-text description / uploaded file (and even voice dictation) into pre-filled fields.
- Move a requisition through its **lifecycle**: Pending Approval → Open → Closed/Cancelled (or Rejected).
- Run the **approval workflow** (approve / reject / reassign approvers, with a full audit trail).
- **Post** the job internally and/or externally via a rich-text **Job Posting Editor** (with AI assist), manage posting windows, and generate public apply links.
- **Staff** the requisition: create candidates against it and view its candidates (jumping to the Talent Pipeline, or an inline list for Confidential/Contingent).
- **Search / filter** requisitions, and **export** the view to CSV or PDF.

The module switches behavior by **requisition category** — Confidential requisitions skip the approval flow and keep candidates inline; Contingent Worker requisitions never get job postings; Agent/Hourly and Exempt/Salaried follow the full posting + approval path.

---

## 2. Access & Navigation

- **Entry point:** Left-hand `SideNav` item for Requisitions.
- **Routing:** Navigation is **state-based** (no React Router). `BasicLayout` holds `selectedPage`; the module renders when its page is selected.
- **Sub-views** (all state-driven within the module, not separate routes):
  - **Requisitions Tracker** (default list).
  - **New Requisition** (`showNewReqPage`) → `NewRequisitionPage`.
  - **Requisition Detail** → `RequisitionDetailView`, shown inside an `IqorModal` / full-page `EditLayout`.
  - **Job Posting Editor** → `JobPostingEditor` (from row actions).
  - **Assign / Create Candidate** → `AssignCandidateView`.
  - **Confidential / Contingent candidates inline list** → `ConfCandidatesView`.
- **Outbound navigation:** `onNavigateToTalentPipeline(requisitionId)` jumps to the Talent Pipeline scoped to a requisition's candidates.

---

## 3. Requisitions Tracker (List Page) — Layout

```
┌─ Header ──────────────────────────────────────────────────────────────────────┐
│ "Requisitions Tracker" · N Records · [Clear Filters]   [Jobs Library] [Export ▾] [+ New Requisition] │
├─ Summary / filter cards ───────────────────────────────────────────────────────┤
│ [Total Open] [Agent/Hourly] [Exempt/Salaried] [Contingent Worker] [Confidential]│
├─ Search row ───────────────────────────────────────────────────────────────────┤
│  [ 🔍 Search… ]                                          [ ⚙ Advanced Search ]   │
├─ Requisitions table ───────────────────────────────────────────────────────────┤
│  Req ID | Type | Status | Openings | Candidates | Hired | Posting Status | …     │
└────────────────────────────────────────────────────────────────────────────────┘
```

### 3.1 Header

- **Title:** "Requisitions Tracker" + a live **Records count** (`N Record` / `N Records`).
- **Clear Filters** — an `IqorSecondaryButton` (with `CloseIcon`) shown **only when `hasExternalFilters` is true**. On click it resets `quickSearch`, `widgetFilters` (+ `draftFilters`), `emptyApplyActive`, `inlinePostingStatus`, `inlineFromDate`, `inlineToDate`, **and** the card filters (`openFilterActive` → false, `typeFilter` → `'none'`), then `page` → 0. (Note: the card filters are reset here but do **not** themselves drive `hasExternalFilters` — see §3.3.) **(KEEP — user preference: do not remove this button.)**
- **Jobs Library** — opens `JobLibraryDialog` (reusable job templates).
- **Export** menu (▾) — "Export as PDF" (`exportRequisitionsToPDF`) and "Export as CSV" (`exportRequisitionsToCSV`); operates on the current filtered set.
- **New Requisition** — primary button; sets `showNewReqPage(true)` → `NewRequisitionPage`.

### 3.2 Summary / filter cards

Five selectable cards. Each displays its count (the `filteredCount` when external filters are active, otherwise the total `count`). They reuse the iQor summary-card visual pattern (soft tint at rest; inverted saturated background + white icon chip + light text when selected).

| Card | `filterValue` | Counts | Filter applied | Accent |
|---|---|---|---|---|
| **Total Open** | `'all'` | `totalOpenCount` | `status === 'Open'` (toggles `openFilterActive`) | Green |
| **Agent / Hourly** | `'agent'` | `agentCount` | `requisitionCategory === 'Agent/Hourly'` | Teal |
| **Exempt / Salaried** | `'exempt'` | `exemptCount` | `requisitionCategory === 'Exempt'` | Yellow |
| **Contingent Worker** | `'contingent'` | `contingentCount` | `requisitionCategory === 'Contingent Worker'` | Violet |
| **Confidential** | `'confidential'` | `confCount` | `isConfidential === true` | Orange |

- Clicking a card toggles its filter (`typeFilter` for the four category cards; `openFilterActive` for Total Open). Clicking the active card again clears it.
- Icons: `CheckCircleBorderFilled`, `RequisitionAgentHourlyBorderFilled`, `RequisitionExemptSalariedBorderFilled`, `RequisitionContingentBorderFilled`, `RequisitionConfidentialBorderFilled` (monochrome SVG masks).

### 3.3 Search & filtering

- **Quick search** — text input matching across `requisitionId`, `hiringManager`, `requisitionOwner`, `client`, `jobTitle`, `profitCenter`, `status`, `postingStatus`, `requisitionType`, `vertical`, `location`, **and** candidate details (names, email, phone, ID) of candidates attached to the requisition.
- **Advanced Search Drawer** — opens the shared `RequisitionsFilterWidget` (`createDefaultFilters`, `countActiveFilters`, `applyRequisitionsFilters`, `RequisitionsFilterValues`). Exposes Requisition ID, Job Title(s), Requisition Status, Job Posting Status, Target Hire Date range, Work Location, Profit Center Client, Profit Center, Cost Center, Hiring Manager(s), Requisition Owner, Requisition Originator, Business Unit / Vertical, "Open Requisitions in My Org", etc. Draft vs. applied tracked via `draftFilters` / `widgetFilters`; Apply / Clear All commit/reset.
- **Inline filters** — `inlinePostingStatus` (External / Internal / Remote labels) and `inlineFromDate` / `inlineToDate` (requisition creation-date range).
- **`hasExternalFilters`** is true when **any** of: a non-empty `quickSearch`, an active widget filter (`countActiveFilters(widgetFilters) > 0`), `emptyApplyActive`, a non-empty `inlinePostingStatus`, or `inlineFromDate` / `inlineToDate` is set. It is what reveals the **Clear Filters** button. Note: the **summary-card filters** (`openFilterActive` / `typeFilter`) do **not** contribute to `hasExternalFilters` (though Clear Filters still resets them).

### 3.4 Requisitions table

Shared `DataTable`. Columns in order:

| # | Column | Content / behavior |
|---|---|---|
| 1 | **Requisition ID** | ID pill; click opens `RequisitionDetailView`. |
| 2 | **Type** | Category chip — `Agent/Hourly` (teal), `Exempt/Salary` (yellow), `Contingent Worker` (violet), `Confidential` (orange). |
| 3 | **Status** | Status chip — Open (green), Pending Approval (yellow), Closed (blue), Rejected (red), Cancelled (neutral). |
| 4 | **Openings** | `numberOfOpenings`. |
| 5 | **Candidates** | Candidate count; click → Talent Pipeline (or inline list for Confidential/Contingent). |
| 6 | **Hired** | Count of candidates at `New Hire` stage. |
| 7 | **Posting Status** | One or more chips (see §6) — Internal / External / Remote variants; "Not Posted" when none. |
| 8 | **Target Hire Date** | Formatted date (e.g., "Oct 24, 2024"). |
| 9 | **Profit Center Client** | Client name resolved from profit-center metadata. |
| 10 | **Job Title** | Position title. |
| 11 | **Work Location** | Resolved location (+ country) from foundation objects. |
| 12 | **Hiring Manager** | Hiring manager name. |
| 13 | **Requisition Owner** | Owner name. |
| 14 | **Actions** | Sticky-right; pinned action icons + overflow menu (see §4). |

- **Pagination:** `TablePagination`, rows-per-page options 5 / 10 / 25 / 50.
- **Status badge tokens:** `Open` → green soft/hard, `Pending Approval` → yellow, `Closed` → blue, `Rejected` → red, `Cancelled` → neutral.

---

## 4. Row Actions (per requisition)

Actions are computed by `getRowActions(req)` and depend on **category** and **status** (`getReqCategory`, `req.status`). Disabled actions are filtered out; some render as pinned icon buttons, the rest go to an overflow menu.

### 4.1 Confidential requisitions
Always exactly three actions:
- **Create Candidate** (`AddEmployeeBorderFilled`) → `handleAssignCandidate` (inline Assign view).
- **View Candidates** (`DirectReportsBorderFilled`) → `handleViewConfCandidates` (inline confidential candidate list).
- **Clone Requisition** (`CopyBorderFilled`) → `handleCloneRequisition`.

### 4.2 Non-confidential requisitions
Conditional on status/type:
- **Create Candidate** — only when `Open` **and** Contingent Worker.
- **View Candidates** — when the req has candidates (or is Contingent Worker). Contingent → inline list; otherwise → Talent Pipeline.
- **View Job Postings** (`JobPostingBorderFilled`) — when **not** Contingent Worker and the req is postable (open, or has posting content / is already posted; allowed for cancelled only if it has posting content). Both `handleJobPosting` (posted) and `handleCreateJobPosting` (not yet posted) open the **`JobPostingList`** view (`jobPostingListOpen`) — the editor is reached from within that list (see §6.2). Disabled while `Pending Approval`.
- **Close Requisition** (`CloseRequisitionBorderFilled`) — when not Closed/Cancelled; opens `CloseRequisitionModal`. Disabled while `Pending Approval`.
- **Cancel Requisition** (`CancelRequisitionBorderFilled`, error color) — when not Closed/Cancelled; opens a cancel confirmation. Disabled unless status is exactly `Open`.

### 4.3 Approval actions (Pending Approval rows, current user is an approver)
Inline icon actions:
- **Approve** (`CheckCircleBorderFilled`) → `Approve Requisition?` confirm modal (`approveComment`). On confirm, marks the current user's approval `Approved`; if **all** approvers have approved, status → `Open`, else stays `Pending Approval`. Persisted via `PUT /api/requisitions/:id`.
- **Reject** (`CancelBorderFilled`) → marks approval `Rejected` and sets requisition `status = 'Rejected'`.
- **View Approval Details** (`ApprovalBorderFilled`) → opens `ApprovalsDetailModal`.
- Rejected non-confidential rows expose a re-submit/approve affordance (`handleApproveRequisition`).

---

## 5. Lifecycle & Status Model

**Requisition status values:** `Open`, `Pending Approval`, `Closed`, `Cancelled`, `Rejected`.

- **Pending Approval** — created reqs that require approval start here. Approvers act via the approval actions / `ApprovalsDetailModal`. **Confidential requisitions never enter this state** — the backend forces confidential creates to `Open` and strips `Pending Approval` / `Rejected` on update.
- **Open** — all approvers approved (or Confidential reqs, which skip approval entirely). Postable and staffable.
- **Closed** — finalized via `CloseRequisitionModal` with a reason.
- **Cancelled** — cancelled (only from `Open`).
- **Rejected** — an approver rejected it.

**Requisition categories:** `Agent/Hourly`, `Exempt` (displayed as `Exempt/Salary`), `Contingent Worker`, `Confidential` (`isConfidential`). Category drives card filters, available actions, and whether job postings/approvals apply.

---

## 6. Job Postings

### 6.1 Posting status (denormalized on the requisition)
`posting_status` (and the multi-chip `postingStatusLabels`) are a **cache** recomputed from active `job_postings` rows on each list fetch. Label values:

`Not Posted`, `External`, `External - Remote`, `Internal`, `Internal - Remote`.

> The live `postingStatusLabels` array is the source of truth for "is this requisition posted?"; the singular `postingStatus` cache is only a fallback (a stale cache previously caused posted chips with disabled actions).

### 6.2 Job Posting List & Editor

Opening "View Job Postings" first shows **`JobPostingList`** (an `EditLayout` view) — a table of the requisition's postings with a `Posting Status` chip of **`Active`** (green) / **`Inactive`** (red), and per-row **View / Edit** (`EditBorderFilled`) and **Preview** (`PreviewBorderFilled`) actions, plus an Add action. Only one posting per audience family (Internal vs External) is `Active` at a time. Selecting Add/Edit opens the **`JobPostingEditor`** (`editorOpen`); Preview opens a read-only preview.

**`JobPostingEditor.tsx`:**
- **Post Details:** Posting Title (defaults to Job Title), Position Type (e.g., New Position), Posting Type (**External** / **Internal**), Location (City, State, Country).
- **Schedule:** Start Date / End Date. A new posting defaults Start Date to **today** with a **blank** End Date; switching Posting Type to Internal sets Start Date to **today**.
- **Remote toggle:** `isRemote` boolean; changes location display (e.g., "Remote, Philippines").
- **Content:** `FroalaEditor` rich-text job description with auto-inserted Intro/Footer (e.g., EEO statement).
- **AI Job Posting Assist** (`POST /api/ai/job-posting-assist`): generates a full posting (Job Summary, Responsibilities, Skills Requirements, Education, Physical Requirements). Actions: `improve`, `fix_grammar`, `make_professional`, `make_engaging`, `make_inclusive` (de-genders pronouns), `summarize`. Falls back to deterministic sectioned stubs if OpenAI is unavailable.
- **Posting statuses:** `Draft`, `Published`. Publishing recomputes the requisition's coarse `posting_status`.
- **Save:** `POST /api/requisitions/:id/job-postings` (create) or `PUT /api/job-postings/:id` (update). Overlapping date windows for the same audience are **hard-blocked**.

### 6.3 Public apply link
Published/confidential postings carry a `jobPostingLinkId` used by the public `/apply/:id` route. The link ID is ensured (`ensureJobPostingLinkId`) on **create / update** (`POST` / `PUT /api/requisitions/:id`), not on read.

---

## 7. Create Flow (`NewRequisitionPage.tsx`)

- **Type selection:** `Agent/Hourly`, `Exempt`, `Contingent Worker`, `Confidential`.
- **AI Assist (Parse Requisition)** — `POST /api/ai/parse-requisition`:
  - Trigger: type a description and/or attach a file (`.pdf`, `.doc`, `.docx`, `.jpg`, `.jpeg`, `.png`). The endpoint takes a single `description` string; file content is **not** parsed server-side — with file-only input the request sends the joined **file names** as the description.
  - Returns parsed `fields` (+ `detectedType`); auto-fills the detail view via `applyAiPrefill` (`aiData`).
  - **Voice dictation:** browser `SpeechRecognition` with a live waveform pill and real-time text.
  - **Example prompts** provided for Agent, Sr. Agent, Quality Analyst, Operations Manager, Contract Agent.
- **Blank Form:** skips AI and opens `RequisitionDetailView` in `create` mode.
- **Validation:** basic prompt/file presence before AI; deep validation in the detail view.

---

## 8. Detail / Edit Flow (`RequisitionDetailView`)

- **Modes:** `create`, `edit`, `view`.
- **Sections & key fields:**
  - **Core:** Requisition ID (read-only "New" on create), Status, Job Title, Requisition Type, SLA Request, Employee Class, Number Of Openings.
  - **Organizational:** Hiring Manager, Work Location, Legal Entity (auto-filled), Vertical, Profit Center, Profit Center Client (auto-filled/read-only), Functional Area, Functional Sub Area, Cost Center, Tier.
  - **Logistics:** Target Hire Date, Targeted Salary (+ min/mid/max), Work Setup (Office/Hybrid/Onsite), Work Shift, Trainer, Language Requirements, Competency Indicator (auto-derived from Job Title).
  - **Approvals:** Approval History + Approver Details (via `ApprovalsDetailModal`).
  - **Job Posting:** posting history/status (denormalized).
- **Read vs edit:** in `view` all fields are disabled (with `PageBreadcrumb`); `edit`/`create` are interactive with a floating footer.
- **Footer actions:**
  - **View mode:** **Edit**.
  - **Edit mode:** **Discard** (reset form) + **Save Changes**.
  - **Create mode:** **Cancel** + **Create Requisition**.

### 8.1 Geo pay / salary auto-population
- `getGeoPayForLocation` (in `geoPayHelpers.ts`) resolves a `workLocation`'s country and reads `GeoPayInfo` from `geo_pay_component` foundation objects.
- On Work Location selection, `applyGeoPayToSalaryFields` fills Minimum / Maximum salary and computes Mid-Point (avg of min/max) **only when empty**.
- `getCurrencySymbol` adds a currency `startAdornment` (e.g., `₱` PHP, `$` USD) to salary fields based on the location's currency.

### 8.2 Competency auto-derivation
`deriveCompetencyFromJobTitle` maps titles via regex (e.g., "Manager" → "Leading Team (LT)", "Agent" → "Leading One Self (LO)").

---

## 9. Approvals Workflow

- Requisitions start `Pending Approval` (Confidential reqs are an exception — set directly to `Open`).
- **`ApprovalsDetailModal`** has two views:
  - **Approvers:** list of assigned approvers + decision (`Approved` / `Rejected` / `Pending`); **Reassign** is allowed for pending rows (requires a **Domain ID** + optional comment).
  - **History:** `DataTable` audit trail — `Assigned As Approver`, `Approved`, `Rejected`, `Reassigned`.
- Persistence: `PUT /api/requisitions/:id` with updated `approvals` and `approvalInteractions` JSON arrays.

---

## 10. Modals (all use `{ open, onClose, requisition }` unless noted)

| Modal | Purpose / content | Key actions / API |
|---|---|---|
| **ApprovalsDetailModal** | Approvers + history audit trail. | Reassign (Domain ID + comment) → `PUT /api/requisitions/:id`. |
| **CloseRequisitionModal** | Finalize a requisition. Fields: "Reason for Closing" (Select), "Additional Notes" (multiline). | `onConfirm`; reasons: **Position Filled** (`filled`), **Requisition Cancelled** (`cancelled`), **Budget Constraints** (`budget`), **Team Restructure** (`restructure`), **Duplicate Requisition** (`duplicate`), **Other** (`other`). |
| **ConfidentialRequisitionModal** | (Present in the codebase but **currently unused** — no references outside its own file. Confidential reqs are created/edited through the standard `NewRequisitionPage` / `RequisitionDetailView` flow; the backend forces their status to `Open`.) | — |
| **JobPostingModal** | View the external/published posting (rich-text content). Labels: Job Title, Req. ID, Job Posting Location, Employee Class, Posting Type, Posting Start Date, Posting End Date. | Copy to Clipboard; Apply Link (from `jobPostingLinkId`). |
| **JobDetailsModal** | Read-only internal summary: Job Title, ID, Department, Location, Employment Type, Salary Range, About, Requirements, Benefits. | — |
| **Discard Dialog** | Confirms losing unsaved changes in a req/candidate form. | Discard / Keep editing. |
| **Approve Requisition? confirm** | Approve confirmation with optional comment. | Confirm → approval update (see §4.3). |

---

## 11. API Surface

### 11.1 Requisitions (`server/routes/requisitions.ts`)

| Method & path | Purpose |
|---|---|
| `GET /api/requisitions` | List active (non-deleted) requisitions. |
| `GET /api/requisitions/distinct-values?field=…` | Unique values for filters (Job Title, Hiring Manager, etc.). |
| `GET /api/requisitions/team-options` | Recruiter / team / coordinator option sets. |
| `GET /api/requisitions/domain-ids` | All Domain IDs (approver autocomplete). |
| `GET /api/requisitions/:id` | Full detail for one requisition. |
| `POST /api/requisitions` | Create (validates `workLocation` against foundation objects). |
| `PUT /api/requisitions/:id` | Update; handles status transitions, approvals, link-ID enforcement. |
| `DELETE /api/requisitions/:id` | **Soft delete** (`deleted_at`). |
| `GET /api/requisitions/:id/candidates` | Candidates assigned to the requisition. |

### 11.2 Job postings (`server/routes/job-postings.ts`)

| Method & path | Purpose |
|---|---|
| `GET /api/requisitions/:id/job-postings` | List postings; derives Active/Inactive (one Active per Internal/External family). |
| `POST /api/requisitions/:id/job-postings` | Create posting; hard-stop on overlapping date windows per audience. |
| `GET /api/job-postings/:postingId` | Posting detail. |
| `PUT /api/job-postings/:postingId` | Update posting; re-validates overlaps. |
| `DELETE /api/job-postings/:postingId` | **Soft delete** + recompute requisition posting state. |

### 11.3 AI & lookups

| Method & path | Purpose |
|---|---|
| `POST /api/ai/parse-requisition` | Parse description/file (or voice text) → pre-fill requisition fields. |
| `POST /api/ai/job-posting-assist` | Generate / rewrite job-posting content. |
| `GET /api/foundation-objects?type=…` | Cascade/lookup data (locations, legal entities, profit/cost centers, etc.). |
| `GET /api/templates` (CRUD) | Job Library templates. |

---

## 12. Data Notes

- **Soft delete:** `requisitions` and `job_postings` carry nullable `deleted_at`; list/read paths filter `deleted_at IS NULL`. UI deletes are soft by default (`forceDelete` for hard).
- **FK integrity:** `candidates.requisition_id → requisitions.requisition_id` (RESTRICT — targets the business key, not the UUID PK); `job_postings.requisition_id → requisitions.id` (CASCADE). Don't write candidates pointing at a non-existent `requisition_id`.
- **Posting denormalization:** `requisitions.posting_status` + `jobPostingLinkId/Type/EndDate` are a cache of `job_postings`; the recompute routine owns them — new consumers must go through it. `end_date` is text and may be `NULL` or `''`; read predicates must accept both, writes canonicalize `''` → `null`.
- **`job_postings` fields (UI-relevant):** `status` (`Draft`/`Published`), `posting_type` (`External`/`Internal`), `is_remote` (bool, default false), `job_posting_link_id`, `start_date`/`end_date` (`YYYY-MM-DD`), `requisition_id`, `deleted_at`.
- **Updated_at trigger:** `set_updated_at()` fires `BEFORE UPDATE` on `requisitions` and `job_postings`.

---

## 13. Styling & Conventions (module-specific)

- **MUI components only** — no Tailwind, no MUI `ThemeProvider`.
- **Semantic CSS tokens only** from `iqor_tokens_V1.5.css` (e.g., `--background-extended-teal-soft`, `--text-extended-green-hard`, `--icon-primary-main`); never raw palette scales. Token family must match role (text/background/border/icon).
- **Category accents:** teal = Agent/Hourly, yellow = Exempt/Salaried, violet = Contingent Worker, orange = Confidential, green = Total Open; **navy** marks selected/active states.
- **Spacing** uses standard tokens (`--spacing-4/8/12/16/24/…`).
- **SVG icons** rendered as monochrome masks recolored via the quoted `mask` shorthand (`mask: url("…") no-repeat center; maskSize: contain`).
- **Popovers/Menus** (Export menu, action overflow, dropdowns) follow the iQor popover rules: padded paper, rounded list items, `--action-primary-hovered` hover.
- **`data-testid`** on all meaningful elements, `{component}__{element}` kebab-case (e.g., `requisitions__row-action-close-<reqId>`, `requisitions__new-requisition-button`).

---

## 14. Key Files

| File | Role |
|---|---|
| `client/src/pages/recruiting/requisitions/Requisitions.tsx` | Tracker: header, summary cards, search/filter, table, row actions, approval actions, modals host. |
| `client/src/pages/recruiting/requisitions/NewRequisitionPage.tsx` | Create flow: type selection, AI parse, voice dictation, blank form. |
| `client/src/pages/recruiting/requisitions/RequisitionDetail.tsx` | `RequisitionDetailView` — create/edit/view detail form, geo pay, competency derivation. |
| `client/src/pages/recruiting/requisitions/JobPostingEditor.tsx` | Rich-text posting editor + AI assist + scheduling. |
| `client/src/components/RequisitionsFilterWidget.tsx` | Shared advanced search widget. |
| `client/src/components/DataTable.tsx` | Shared table used for the requisitions grid. |
| `ApprovalsDetailModal`, `CloseRequisitionModal`, `JobPostingModal`, `JobDetailsModal`, `ConfidentialRequisitionModal` | Requisition modals (`{ open, onClose, requisition }`). |
| `server/routes/requisitions.ts`, `server/routes/job-postings.ts` | Backend CRUD + sub-routes. |
| `client/src/components/layout/BasicLayout.tsx` | State-based navigation host (`selectedPage`). |
