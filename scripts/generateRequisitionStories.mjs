/**
 * Requisitions Module — Product Backlog (User Stories) Word document generator
 *
 * Self-contained: the backlog catalog is embedded below as the single source of truth.
 * Output: docs/Requisitions_Module_Backlog.docx  (body font size 10pt)
 *
 * Usage: node scripts/generateRequisitionStories.mjs
 */

import {
  Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell,
  WidthType, AlignmentType, BorderStyle, PageBreak, TabStopType, TabStopPosition,
  LevelFormat, convertInchesToTwip, ShadingType, Header, Footer,
} from 'docx';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ════════════════════════════════════════════════════════════════════════════
//  CATALOG — Requisitions Module backlog (single source of truth)
// ════════════════════════════════════════════════════════════════════════════

const FEATURES = [
  // ── FEATURE 1 ──────────────────────────────────────────────────────────────
  {
    id: 1,
    title: 'Requisitions Main List & Data Table',
    intro: 'The Requisitions list is the recruiter command center: a paginated, sortable table of every active requisition with derived counts, status, and posting-status, backed by GET /api/requisitions and enriched client-side with candidate counts and foundation-object name resolution.',
    stories: [
      {
        id: 'REQ-1.1',
        title: 'View the requisitions table',
        priority: 'High',
        userStory: 'As a recruiter, I want to see all open and historical requisitions in a single table, so that I can monitor hiring demand and pick a requisition to act on.',
        description: 'The landing surface of the Requisitions module renders a DataTable of non-deleted requisitions. Each row resolves human-readable values (location names, client names) from foundation objects and computes live candidate/hired counts from the candidates and confidential-candidates collections.',
        ac: [
          'GIVEN the user opens the Requisitions module, WHEN the page mounts, THEN the app calls GET /api/requisitions and renders one row per non-deleted requisition (rows where deleted_at IS NULL are excluded server-side).',
          'The table renders these columns in order: Requisition ID (+ Job Title and Category subline), Client (+ Profit Center), Location (+ country), Openings, Candidates, Hired, Date Created, Status, Posting Status, and a sticky right-aligned Actions column.',
          'Candidate counts come from GET /api/candidates and confidential counts from GET /api/confidential-candidates; the Hired column counts candidates whose status is a New Hire / Hired stage for that requisition.',
          'Location and client display names are resolved from GET /api/foundation-objects (work_location, legal_entity, profit_center); when a code cannot be resolved the raw code is shown rather than a blank cell.',
          'WHILE data is loading the table shows a skeleton/loading state; on fetch failure an inline error container is shown (not a silent empty table).',
          'WHEN there are zero matching requisitions, THEN an explicit empty state is rendered with guidance, not a blank region.',
          'Date Created renders via the shared iQor date formatter; an invalid/missing date renders a dash, never "Invalid Date".',
        ],
        rules: [
          'Soft-deleted requisitions (deleted_at set) are never shown.',
          'Counts are always computed via aggregate logic, never by fetching full rows and using array length.',
          'Confidential requisitions appear in the list only to users entitled to see them (see Feature 7); their candidate counts come from the confidential endpoint.',
        ],
        data: [
          'requisitions: id, requisition_id (unique business key), job_title, client, location, work_location, profit_center, number_of_openings, candidates, hired, status, posting_status, requisition_category, created_at, deleted_at.',
          'Read-only joins/derivations: candidate counts (candidates.requisition_id -> requisitions.requisition_id), foundation_objects name lookups by (object_type, code).',
        ],
        apis: [
          'GET /api/requisitions — list of non-deleted requisitions; server injects postingStatusLabels and jobPostingIsRemote per row.',
          'GET /api/candidates and GET /api/confidential-candidates — for Candidates/Hired counts.',
          'GET /api/foundation-objects?type=work_location|legal_entity|profit_center — name resolution.',
        ],
        permissions: 'Any authenticated recruiting user can view the list. Confidential rows require the confidential-view entitlement; users without it do not receive those rows.',
        deps: 'Foundation-object seed data (work_location, legal_entity, profit_center) must be present for clean name resolution.',
        uiux: 'Uses the shared DataTable component. Sticky Actions column on the right. Status and Posting Status render as colored chips using semantic tokens (no raw palette).',
        dev: 'State: loadRequisitions handler populates the list; candidateCounts / confCandidateCounts memos drive count columns. Test IDs: requisitions-table, row-level requisitions__row-{requisitionId}.',
      },
      {
        id: 'REQ-1.2',
        title: 'Sort the requisitions table',
        priority: 'Medium',
        userStory: 'As a recruiter, I want to sort the table by any meaningful column, so that I can triage by recency, openings, or status.',
        description: 'Client-side sorting with type-aware comparison so numeric columns sort numerically and IDs sort by their numeric component.',
        ac: [
          'GIVEN the table is rendered, WHEN the user clicks a sortable column header, THEN the rows re-sort ascending; a second click toggles to descending; the active column shows a direction indicator.',
          'Openings, Candidates, and Hired sort numerically (10 after 9, not before).',
          'Requisition ID sorts by its numeric component via getSortValue, not lexicographically.',
          'Date Created sorts chronologically using the underlying timestamp, not the formatted string.',
          'Sorting is applied to the currently filtered set (sortedRequisitions derives from the filtered set), and pagination resets to page 1 when the sort changes.',
        ],
        rules: ['Sorting never mutates server data; it is purely a view concern over the filtered set.'],
        data: ['Operates on the in-memory filtered requisitions array.'],
        apis: ['None (client-side over already-fetched data).'],
        permissions: 'Same as list view.',
        deps: 'Depends on REQ-1.1 (list loaded) and Feature 2 filters (sorts the filtered set).',
        uiux: 'Header click target covers the full header cell; direction caret uses an icon mask, not an emoji.',
        dev: 'State: sortBy, sortOrder; handler handleSort; helper getSortValue. Test IDs: requisitions__sort-{column}.',
      },
      {
        id: 'REQ-1.3',
        title: 'Paginate the requisitions table',
        priority: 'Medium',
        userStory: 'As a recruiter, I want the list paginated, so that large requisition volumes stay responsive.',
        description: 'Client-side pagination over the filtered+sorted set with a configurable page size.',
        ac: [
          'The table paginates with a default page size and a rows-per-page selector; changing page size returns the user to page 1.',
          'Page and rows-per-page persist while the user navigates within the module and reset when filters that change the result set are applied.',
          'The records count near the header reflects the filtered total (not the current page length).',
        ],
        rules: ['Pagination is computed after filtering and sorting.'],
        data: ['In-memory only.'],
        apis: ['None today (client-side). Server-side pagination is a roadmap item for very large tenants.'],
        permissions: 'Same as list view.',
        deps: 'REQ-1.1, REQ-1.2, Feature 2.',
        uiux: 'Pagination control bottom-right of the table; keyboard operable.',
        dev: 'State: page, rowsPerPage.',
      },
    ],
  },

  // ── FEATURE 2 ──────────────────────────────────────────────────────────────
  {
    id: 2,
    title: 'Search, Filters & Quick Cards',
    intro: 'A multi-layered filtering system: a free-text quick search, summary/typology cards, an advanced filter drawer, inline posting-status and date-range filters, and a Clear Filters affordance that resets every filter dimension at once.',
    stories: [
      {
        id: 'REQ-2.1',
        title: 'Quick search across requisitions and their candidates',
        priority: 'High',
        userStory: 'As a recruiter, I want a single search box that matches across requisition fields and even candidate details, so that I can find a requisition by anything I remember about it.',
        description: 'Free-text search filters the list client-side across many requisition fields and also matches candidates assigned to each requisition.',
        ac: [
          'GIVEN text in the quick search box, WHEN the user types, THEN the list filters (case-insensitive, substring) across: requisition_id, hiring_manager, requisition_owner, client, job_title, profit_center, status, posting_status, vertical, and location.',
          'The search also matches requisitions whose assigned candidates match by name, email, phone, or candidate id.',
          'Search composes with all other active filters (logical AND) and updates the records count.',
          'Clearing the box (empty string) restores the unfiltered-by-search set.',
          'Search input is debounced so typing does not thrash rendering on large lists.',
        ],
        rules: ['Quick search is one AND-term among the filter stack; it never widens results beyond other active filters.'],
        data: ['Reads in-memory requisitions plus the candidate collections already loaded for counts.'],
        apis: ['None (client-side over fetched data).'],
        permissions: 'Same as list view; confidential candidate matches only surface for entitled users.',
        deps: 'REQ-1.1 and the candidate fetch used by counts.',
        uiux: 'Search field with a leading search icon (mask) and a clear (x) affordance. Test ID: requisitions__search-input.',
        dev: 'State: quickSearch. Matching implemented in the filtered memo.',
      },
      {
        id: 'REQ-2.2',
        title: 'Summary / typology quick-filter cards',
        priority: 'High',
        userStory: 'As a recruiter, I want one-click cards for Open and for each requisition type, so that I can scope the list instantly.',
        description: 'A row of summary cards toggles high-level filters: Open requisitions and the four typologies (Agent/Hourly, Exempt, Contingent Worker, Confidential).',
        ac: [
          'Cards shown: Open Requisitions, Agent/Hourly, Exempt, Contingent Worker, Confidential.',
          'Clicking Open Requisitions toggles openFilterActive; when active only status=Open requisitions remain.',
          'Clicking a typology card sets typeFilter to that value (agent | exempt | contingent | confidential); clicking the active card again clears it to none.',
          'Typology cards are mutually exclusive (selecting one replaces the previous); Open is independent and can combine with a typology.',
          'Each card shows a live count of matching requisitions for the current other-filter context.',
          'Active cards are visually distinct (selected state) and expose aria-pressed.',
        ],
        rules: [
          'Typology maps to requisition_category / is_confidential: confidential -> is_confidential=true; contingent -> employee_class Contingent / category Contingent Worker; agent -> Agent/Hourly; exempt -> Exempt/Salaried.',
          'Confidential card results respect the confidential-view entitlement.',
        ],
        data: ['requisitions.requisition_category, requisitions.is_confidential, requisitions.status.'],
        apis: ['None (client-side); counts derived from the loaded list.'],
        permissions: 'Confidential card only meaningful for entitled users.',
        deps: 'REQ-1.1.',
        uiux: 'Cards mirror the Requisitions summary-card style; counts update reactively. Test IDs: requisitions__card-open, requisitions__card-{type}.',
        dev: 'State: openFilterActive (boolean), typeFilter (none|agent|exempt|contingent|confidential).',
      },
      {
        id: 'REQ-2.3',
        title: 'Advanced filter drawer',
        priority: 'Medium',
        userStory: 'As a recruiter, I want an advanced filter panel, so that I can narrow by structured dimensions like country, work location, and profit center.',
        description: 'A Drawer hosts the RequisitionsFilterWidget with structured, foundation-object-driven filters captured in widgetFilters.',
        ac: [
          'Opening the drawer reveals filters for (at minimum) country, work location, and profit center, populated from foundation objects.',
          'Applying filters updates widgetFilters and re-filters the list (AND with quick search and cards); the records count and any "filters active" indicator update.',
          'Filter option lists are sourced from GET /api/foundation-objects with the appropriate type/parentCode and ordered as returned.',
          'Closing the drawer preserves the applied filters; re-opening shows the current selections.',
        ],
        rules: ['Advanced filters compose with all other filters via AND.'],
        data: ['foundation_objects (work_location by country parent, profit_center, etc.).'],
        apis: ['GET /api/foundation-objects?type=&parentCode= for each cascaded list.'],
        permissions: 'Same as list view.',
        deps: 'REQ-1.1; foundation-object seeds.',
        uiux: 'MUI Drawer; widget reused from the shared RequisitionsFilterWidget. Test ID: requisitions__filter-drawer.',
        dev: 'State: widgetFilters (RequisitionsFilterValues). Component: RequisitionsFilterWidget.',
      },
      {
        id: 'REQ-2.4',
        title: 'Inline posting-status and date-range filters',
        priority: 'Medium',
        userStory: 'As a recruiter, I want to filter by posting status and creation date range inline, so that I can find recently created or specifically-posted requisitions fast.',
        description: 'Inline controls filter by one or more posting statuses and by a created_at date range.',
        ac: [
          'A multi-select lets the user pick one or more posting statuses (Externally Posted, Internally Posted, Not Posted, Expired); the list keeps only requisitions whose posting status is in the selection.',
          'From/To date pickers filter by created_at; only From filters as a lower bound, only To as an upper bound, both as an inclusive range.',
          'An invalid range (From after To) is prevented or surfaced as a validation message rather than silently returning nothing.',
          'These inline filters compose (AND) with cards, quick search, and the drawer.',
        ],
        rules: ['Posting-status values must match the canonical posting_status vocabulary.'],
        data: ['requisitions.posting_status, requisitions.created_at.'],
        apis: ['None (client-side).'],
        permissions: 'Same as list view.',
        deps: 'REQ-1.1.',
        uiux: 'Inline chips/selects near the table header. Test IDs: requisitions__posting-status-filter, requisitions__from-date, requisitions__to-date.',
        dev: 'State: inlinePostingStatus, inlineFromDate, inlineToDate.',
      },
      {
        id: 'REQ-2.5',
        title: 'Clear Filters resets every dimension',
        priority: 'High',
        userStory: 'As a recruiter, I want one button to clear all filters, so that I can return to the full list without hunting for each control.',
        description: 'A Clear Filters button appears whenever any external filter is active and resets the entire filter stack in one action. This control is a retained user preference and must not be removed.',
        ac: [
          'The Clear Filters button is visible only when at least one filter is active (hasExternalFilters true).',
          'Clicking it resets: quickSearch, widgetFilters, inlineStatus, inlineJobTitles, inlinePostingStatus, inlineFromDate, inlineToDate, openFilterActive, typeFilter, and page (back to 1).',
          'After clearing, the table shows the full non-deleted set and the records count reflects the total.',
          'The button uses the secondary button style with a close icon.',
        ],
        rules: ['Per retained product preference, this button must remain present and reset all dimensions at once.'],
        data: ['No persistence; resets in-memory filter state.'],
        apis: ['None.'],
        permissions: 'Same as list view.',
        deps: 'All of Feature 2.',
        uiux: 'IqorSecondaryButton with CloseIcon, placed next to the records count. Test ID: requisitions__clear-filters-button.',
        dev: 'Guarded by hasExternalFilters; single handler resets all filter state atomically.',
      },
    ],
  },

  // ── FEATURE 3 ──────────────────────────────────────────────────────────────
  {
    id: 3,
    title: 'Row Actions, Status & Posting Status',
    intro: 'Each requisition row exposes context-aware actions (pinned + overflow menu) and renders status and posting-status chips. Actions vary by status, type, and the user role.',
    stories: [
      {
        id: 'REQ-3.1',
        title: 'Context-aware row actions menu',
        priority: 'High',
        userStory: 'As a recruiter, I want row actions that adapt to the requisition state, so that I only see actions that are valid right now.',
        description: 'A sticky Actions column shows pinned icon actions plus an overflow menu; the action set is computed per row from status, type, and user role.',
        ac: [
          'Pinned actions typically include View Approval Details, Job Posting, and Clone; the overflow (MoreVert) menu holds the rest.',
          'Create Candidate opens the Assign Candidate editor scoped to that requisition.',
          'View Candidates routes to the Talent Pipeline filtered to the requisition (or opens the confidential candidate list for confidential reqs).',
          'Job Posting opens the job posting list/editor for the requisition.',
          'Close/Cancel Requisition opens the Close Requisition modal (see REQ-3.4).',
          'Approve/Reject appears only when status is Pending Approval AND the current user is an active approver in the chain.',
          'Actions that are invalid for the current status are hidden or disabled (e.g., Create Candidate hidden for Closed/Cancelled).',
        ],
        rules: [
          'getRowActions computes the menu from status + requisition_category + is_confidential + role.',
          'Confidential requisitions route View Candidates to the confidential list, not the public pipeline.',
        ],
        data: ['requisitions.status, requisition_category, is_confidential; approval chain (approvals / current_approver).'],
        apis: ['Navigations are client-side; downstream actions call their respective endpoints (candidates, job-postings, requisitions PUT).'],
        permissions: 'Approve/Reject restricted to the active approver. Close/Cancel restricted to recruiter/owner/admin. Create Candidate restricted to recruiting roles.',
        deps: 'Features 5-11 for the destinations.',
        uiux: 'Popover menu follows iQor popover rules (padded paper, rounded items, primary-hovered background). Test IDs: requisitions__row-actions-{requisitionId}, requisitions__action-{name}-{requisitionId}.',
        dev: 'Handler getRowActions; pinned vs overflow split in actionsColumn.',
      },
      {
        id: 'REQ-3.2',
        title: 'Status chips with canonical states',
        priority: 'High',
        userStory: 'As a recruiter, I want a clear status chip per requisition, so that I can see at a glance whether it is open, pending, or closed.',
        description: 'Status renders as a colored chip mapped from a fixed status vocabulary to semantic color tokens.',
        ac: [
          'Status chip color mapping: Open=green, Pending Approval=yellow, Closed=blue, Rejected=red, Cancelled=neutral.',
          'Colors use semantic extended tokens (e.g. --text-extended-green-hard), never raw palette scales.',
          'An unknown/legacy status falls back to a neutral chip rather than crashing or rendering an empty chip.',
          'The status value is also searchable via quick search and filterable.',
        ],
        rules: ['Status vocabulary: Open, Pending Approval, Closed, Rejected, Cancelled (extendable).'],
        data: ['requisitions.status (default Open).'],
        apis: ['Status is set by create/update/close routes (PUT /api/requisitions/:id).'],
        permissions: 'View for all; transitions gated by role (approval, close).',
        deps: 'REQ-1.1.',
        uiux: 'Chip via statusBadge mapping. Test ID: requisitions__status-chip-{requisitionId}.',
        dev: 'statusBadge color map keyed by status string.',
      },
      {
        id: 'REQ-3.3',
        title: 'Posting-status chips (multi-audience)',
        priority: 'Medium',
        userStory: 'As a recruiter, I want to see where each requisition is posted, so that I know whether candidates can find it.',
        description: 'Posting status renders one or more chips derived server-side from live job postings, including remote labeling.',
        ac: [
          'Possible posting statuses: Externally Posted, Internally Posted, Not Posted, Expired.',
          'The server injects postingStatusLabels (which can include audience + remote, e.g. "External - Remote") and jobPostingIsRemote per row; the row renders these as chips.',
          'A requisition posted to both audiences shows both chips (hasBothPostingTypes true).',
          'When all postings are expired/removed, the chip is Not Posted (or Expired per the recompute rules), reflecting the denormalized posting_status.',
        ],
        rules: [
          'posting_status and the jobPostingLinkId/Type/EndDate fields are a denormalized cache of job_postings, owned by recomputeRequisitionPostingState; the list must read these, never hand-derive its own.',
        ],
        data: ['requisitions.posting_status, has_both_posting_types, job_posting_type, job_posting_end_date; live job_postings for the injected labels.'],
        apis: ['GET /api/requisitions injects postingStatusLabels and jobPostingIsRemote.'],
        permissions: 'Same as list view.',
        deps: 'Feature 10 (posting lifecycle) owns the underlying state.',
        uiux: 'One or more chips; remote indicated in the label. Test ID: requisitions__posting-status-{requisitionId}.',
        dev: 'Reads server-injected postingStatusLabels.',
      },
      {
        id: 'REQ-3.4',
        title: 'Close / cancel a requisition',
        priority: 'High',
        userStory: 'As a recruiter or owner, I want to close or cancel a requisition with a reason, so that the pipeline reflects reality and we capture why it ended.',
        description: 'The Close Requisition modal captures a structured close reason and optional notes, then transitions the requisition to a terminal state.',
        ac: [
          'GIVEN an open requisition, WHEN the user chooses Close/Cancel, THEN the Close Requisition modal opens with a required Reason for Closing select (Filled, Cancelled, Budget, Restructure, Duplicate, Other) and an optional notes field.',
          'Submitting calls PUT /api/requisitions/:id setting status to Closed (or Cancelled), recording close_date and the reason/notes.',
          'Cancel/escape in the modal makes no change; a discard confirmation appears only if notes were entered.',
          'After closing, the row chip updates to Closed/Cancelled and status-gated actions (Create Candidate, posting actions) are hidden/disabled.',
          'Closing does not delete the requisition or its candidates; it is a status transition only.',
        ],
        rules: [
          'Reason is required; Other should prompt for free-text in notes.',
          'Closing is reversible only via an explicit reopen flow (not in scope here).',
        ],
        data: ['requisitions.status, close_date, notes; reason persisted (notes/metadata).'],
        apis: ['PUT /api/requisitions/:id.'],
        permissions: 'Restricted to recruiter/requisition owner/admin; not available to view-only users.',
        deps: 'REQ-3.1.',
        uiux: 'CloseRequisitionModal { open, onClose, onConfirm, requisition }. Test IDs: close-requisition-modal, close-requisition-modal__reason-select.',
        dev: 'Parent Requisitions.tsx performs the PUT on confirm.',
      },
      {
        id: 'REQ-3.5',
        title: 'Clone a requisition',
        priority: 'Low',
        userStory: 'As a recruiter, I want to clone an existing requisition, so that I can quickly create a similar opening without re-entering everything.',
        description: 'Clone pre-fills the New Requisition flow from an existing requisition, excluding identity and lifecycle fields.',
        ac: [
          'Cloning opens the create flow pre-populated with the source requisition fields EXCEPT requisition_id, status, posting state, approvals, candidate counts, and timestamps.',
          'The cloned draft starts in the standard create lifecycle (Draft/Pending Approval) and gets a fresh requisition_id on save.',
          'Confidential source requisitions clone into the confidential create flow and remain is_confidential=true.',
        ],
        rules: ['Identity, lifecycle, posting, and approval state never carry over to a clone.'],
        data: ['Copies requisition core/org/comp fields into a new row on save.'],
        apis: ['POST /api/requisitions on save.'],
        permissions: 'Recruiting roles only.',
        deps: 'Feature 5.',
        uiux: 'Clone action in row menu. Test ID: requisitions__action-clone-{requisitionId}.',
        dev: 'Reuses NewRequisitionPage with seeded initial values.',
      },
    ],
  },

  // ── FEATURE 4 ──────────────────────────────────────────────────────────────
  {
    id: 4,
    title: 'Export (PDF & CSV)',
    intro: 'Recruiters can export the current filtered+sorted requisition set to PDF or CSV for reporting and offline review.',
    stories: [
      {
        id: 'REQ-4.1',
        title: 'Export the current view to CSV',
        priority: 'Medium',
        userStory: 'As a recruiter, I want to export the filtered list to CSV, so that I can analyze requisitions in a spreadsheet.',
        description: 'Exports exactly the rows currently visible after filtering and sorting, with resolved display values.',
        ac: [
          'GIVEN any active filter/sort, WHEN the user clicks Export > CSV, THEN a CSV of sortedRequisitions (the current filtered+sorted set) downloads.',
          'Columns include the key requisition fields (ID, Job Title, Client, Location, Openings, Candidates, Hired, Status, Posting Status, Date Created) using resolved display names, not raw codes.',
          'Fields containing commas/quotes/newlines are properly escaped so the CSV opens cleanly.',
          'Exporting an empty result set produces a header-only file (or a disabled button) rather than erroring.',
        ],
        rules: ['Export always reflects the current filtered view, never the entire dataset when filters are active.'],
        data: ['In-memory sortedRequisitions with resolved names.'],
        apis: ['None (client-side generation).'],
        permissions: 'Same as list view; confidential rows excluded for non-entitled users (they are not in their list).',
        deps: 'Features 1-3.',
        uiux: 'Export control in the action bar with PDF/CSV choices. Test ID: requisitions__export-button.',
        dev: 'Handler exportRequisitionsToCSV.',
      },
      {
        id: 'REQ-4.2',
        title: 'Export the current view to PDF',
        priority: 'Low',
        userStory: 'As a recruiter, I want a PDF export, so that I can share a clean snapshot with stakeholders.',
        description: 'Generates a formatted PDF of the current filtered+sorted requisitions.',
        ac: [
          'Export > PDF produces a paginated, readable PDF of the current set with a title and generation date.',
          'The PDF reflects current filters/sort and resolved display values.',
          'Large sets paginate without clipping columns.',
        ],
        rules: ['Mirrors CSV scoping rules.'],
        data: ['In-memory sortedRequisitions.'],
        apis: ['None (client-side).'],
        permissions: 'Same as list view.',
        deps: 'REQ-4.1 scoping.',
        uiux: 'Same export control. Test ID: requisitions__export-pdf.',
        dev: 'Handler exportRequisitionsToPDF.',
      },
    ],
  },

  // ── FEATURE 5 ──────────────────────────────────────────────────────────────
  {
    id: 5,
    title: 'Create New Requisition (incl. AI assist)',
    intro: 'The New Requisition flow lets recruiters create a requisition manually or bootstrap it from natural-language text / a document via AI parsing, then complete it in the full detail editor.',
    stories: [
      {
        id: 'REQ-5.1',
        title: 'Start a new requisition',
        priority: 'High',
        userStory: 'As a recruiter, I want to create a new requisition, so that I can open a new role for hiring.',
        description: 'New Requisition opens a full-page editor (EditLayout) where the recruiter enters all requisition data and saves a draft or submits for approval.',
        ac: [
          'GIVEN the user clicks New Requisition, WHEN the editor opens, THEN an empty requisition form renders with Requisition ID assigned on save and Status shown read-only.',
          'The form enforces required fields before submit (see Feature 6) and supports saving an incomplete Draft.',
          'On save, POST /api/requisitions persists the row and returns the created requisition with its requisition_id.',
          'The work_location value is validated server-side against active foundation-object codes; an invalid code is rejected with a clear error.',
          'On success the user returns to the list (or detail) and the new requisition appears.',
        ],
        rules: [
          'New non-confidential requisitions enter the approval lifecycle (Pending Approval) unless business rules set Open; confidential requisitions are forced to Open on create.',
          'requisition_id is unique and server-assigned.',
        ],
        data: ['requisitions (all create-time columns).'],
        apis: ['POST /api/requisitions; GET /api/foundation-objects for dropdowns.'],
        permissions: 'Recruiting roles (recruiter/coordinator/admin).',
        deps: 'Feature 6 (form), foundation-object seeds.',
        uiux: 'Full-page EditLayout. Test ID: new-requisition-page__root.',
        dev: 'Component NewRequisitionPage; setShowNewReqPage(true) entry.',
      },
      {
        id: 'REQ-5.2',
        title: 'AI-assisted requisition pre-fill (parse text / document)',
        priority: 'Medium',
        userStory: 'As a recruiter, I want to paste a description or upload a document and have the form pre-filled, so that I save time on data entry.',
        description: 'AI parsing extracts structured fields and a detected requisition type from free text or an uploaded document and maps them into the form.',
        ac: [
          'GIVEN free text (or a document) provided to the AI assist, WHEN the user runs parse, THEN POST /api/ai/parse-requisition returns parsedFields (label/value pairs) and a detectedType.',
          'Parsed labels map to form fields via AI_LABEL_TO_FIELD (e.g. "openings" -> number_of_openings); unmapped labels are ignored, not crammed into wrong fields.',
          'The detected type pre-selects the typology when the user has not already chosen one.',
          'Parsing pre-fills only empty fields by default and never overwrites values the user already typed without confirmation.',
          'If the AI service is unavailable, parsing fails gracefully with a message and the user can still fill the form manually (no crash, no partial corruption).',
        ],
        rules: ['AI output is advisory; the recruiter remains responsible for final values before submit.'],
        data: ['Writes into the in-form requisition draft only until saved.'],
        apis: ['POST /api/ai/parse-requisition (regex + keyword mapping; STRUCTURED_LABEL_ALIASES; detects Exempt/Agent-Hourly/etc.).'],
        permissions: 'Recruiting roles.',
        deps: 'REQ-5.1; REQ-6.x fields.',
        uiux: 'Assist panel with input + run button; shows which fields were filled. Test ID: new-requisition-page__ai-assist.',
        dev: 'Mapping AI_LABEL_TO_FIELD in RequisitionDetail.',
      },
    ],
  },

  // ── FEATURE 6 ──────────────────────────────────────────────────────────────
  {
    id: 6,
    title: 'Requisition Detail Editor (form, cascades, geo-pay, validation)',
    intro: 'The detail editor (RequisitionDetailView) is the heart of data capture: sectioned fields, foundation-object cascades (Location -> Legal Entity -> Vertical -> Profit Center -> Client), geo-pay salary auto-population, conditional requirements (nesting), and draft/submit transitions.',
    stories: [
      {
        id: 'REQ-6.1',
        title: 'Capture core requisition details',
        priority: 'High',
        userStory: 'As a recruiter, I want to enter the core role details, so that the requisition is well-defined for approval and posting.',
        description: 'Core section captures the identifying and demand fields with required-field enforcement and canonical autocompletes.',
        ac: [
          'Required core fields: Job Title (autocomplete with canonical suggestions), Requisition Type, Employee Class, Number of Openings, Hiring Manager.',
          'Job Title autocomplete suggestions come from GET /api/requisitions/distinct-values?field=jobTitle (returns {name, code}); selecting one stores the canonical code.',
          'Number of Openings accepts only positive integers; invalid input is blocked with a validation message.',
          'Hiring Manager and Requisition Owner support searchable suggestions from distinct-values.',
          'Submit is blocked until all required core fields are valid; each missing field shows an inline error.',
        ],
        rules: ['Competency Indicator is auto-derived from Job Title; Requisition Owner auto-fills from work-location metadata when empty.'],
        data: ['requisitions.job_title, requisition_type, employee_class, number_of_openings, hiring_manager, requisition_owner, competency_indicator.'],
        apis: ['GET /api/requisitions/distinct-values?field=jobTitle|hiringManager|requisitionOwner; GET /api/foundation-objects for type/class.'],
        permissions: 'Recruiting roles; some fields editable by owner/admin only after approval.',
        deps: 'Feature 5.',
        uiux: 'Collapsible sections via toggleSection. Field IDs: jobTitle, requisitionType, employeeClass, numberOfOpenings, hiringManager.',
        dev: 'Handler handleChange; validation in handleSubmit.',
      },
      {
        id: 'REQ-6.2',
        title: 'Organization & location cascade',
        priority: 'High',
        userStory: 'As a recruiter, I want location and org fields to cascade, so that I only pick valid combinations and Client is derived automatically.',
        description: 'Selecting Work Location drives a dependent cascade through Legal Entity, Vertical, Profit Center, and a read-only derived Client, plus Cost Center constraints.',
        ac: [
          'Selecting Work Location filters the available Legal Entity options; Legal Entity filters Vertical (getVerticalsForLegalEntity); Vertical filters Profit Center; Profit Center derives Client (read-only).',
          'Changing a parent selection resets now-invalid child selections rather than leaving an inconsistent combination.',
          'Cost Center options are restricted by Profit Center and Work Location.',
          'Functional Area filters Functional Sub Area.',
          'All option lists come from GET /api/foundation-objects with the correct type and parentCode and render in returned order.',
          'Work Location is required; submit is blocked without it because it also drives geo-pay and validation.',
        ],
        rules: [
          'Cascade order: Work Location -> Legal Entity -> Vertical -> Profit Center -> Client (derived); Cost Center constrained by Profit Center + Work Location.',
          'Server re-validates work_location against active codes on create/update.',
        ],
        data: ['requisitions.work_location, legal_entity, vertical, profit_center, client, cost_center, functional_area, functional_sub_area; foundation_objects (object_type, parent_code).'],
        apis: ['GET /api/foundation-objects?type=&parentCode= for each level.'],
        permissions: 'Recruiting roles.',
        deps: 'REQ-6.1; foundation-object hierarchy seeds.',
        uiux: 'Dependent selects with disabled state until parent chosen. Field IDs: workLocation, legalEntity, vertical, profitCenter, client, costCenter.',
        dev: 'Helper getVerticalsForLegalEntity and parent-code lookups in handleChange.',
      },
      {
        id: 'REQ-6.3',
        title: 'Geo-pay salary auto-population',
        priority: 'High',
        userStory: 'As a recruiter, I want salary fields to auto-populate from the location country, so that I post compliant, locally-correct ranges in the right currency.',
        description: 'On Work Location selection, the geo_pay_component for the location country supplies currency and a default salary range, auto-filling empty salary fields and computing the midpoint.',
        ac: [
          'GIVEN a Work Location is selected, WHEN handleChange fires, THEN getGeoPayForLocation resolves the parent country code and looks up the geo_pay_component foundation object.',
          'Targeted Salary auto-populates with the country default ONLY when the field is currently empty (never overwrites a user value).',
          'Minimum and Maximum Salary auto-fill from the geo range when empty; Mid-Point auto-computes as round((min + max) / 2).',
          'A currency InputAdornment (correct symbol via getCurrencySymbol, e.g. $, peso, rupee) is shown on Targeted/Minimum/Mid/Maximum salary fields, and a suggested-range hint appears.',
          'If no geo_pay_component exists for the country, fields stay editable with no adornment/hint and no error.',
        ],
        rules: ['Geo-pay only fills empty fields; user-entered salaries are preserved.'],
        data: ['requisitions.targeted_salary, minimum_salary, mid_point_salary, maximum_salary, currency; foundation_objects geo_pay_component (currency, defaultSalary, salaryRangeMin/Max).'],
        apis: ['GET /api/foundation-objects?type=geo_pay_component (loaded with other lookups).'],
        permissions: 'Recruiting roles.',
        deps: 'REQ-6.2 (work location).',
        uiux: 'InputAdornment currency + range hint. Field IDs: targetedSalary, minimumSalary, midPointSalary, maximumSalary.',
        dev: 'Helpers getGeoPayForLocation, applyGeoPayToSalaryFields, getCurrencySymbol (geoPayHelpers.ts).',
      },
      {
        id: 'REQ-6.4',
        title: 'Work environment & additional info',
        priority: 'Medium',
        userStory: 'As a recruiter, I want to capture work-environment and logistics details, so that downstream onboarding and posting are accurate.',
        description: 'Radio/select fields capture work model and additional requirements.',
        ac: [
          'Work in Office (Work in Office / Work at Home), Hybrid (Yes/No), Onsite at iQor (Yes/No), and BYOD (Yes/No) are captured; Work in Office and Work Shift are required.',
          'Additional fields: Trainer, Language Requirements, Competency Indicator (auto-derived), and logistics flags (laptop, phone, relocation, immigration, travel) are captured.',
          'Conditional logistics fields appear only when relevant (e.g., travel percentage only when travel required is yes).',
        ],
        rules: ['Work Shift and Work in Office are required for submit.'],
        data: ['requisitions.work_in_office, is_hybrid, onsite_at_location, byod, work_shift, trainer, language_requirements, competency_indicator, relocation_assistance, immigration_assistance, travel_required, travel_percentage, is_laptop_needed, is_call_phone_needed.'],
        apis: ['GET /api/foundation-objects (work_shift, language_requirement, competency_indicator).'],
        permissions: 'Recruiting roles.',
        deps: 'REQ-6.1.',
        uiux: 'Radio groups; conditional reveals. Field IDs: workInOffice, isHybrid, byod, workShift, trainer.',
        dev: 'handleChange branches for conditional fields.',
      },
      {
        id: 'REQ-6.5',
        title: 'Training & nesting (conditional requirements)',
        priority: 'Medium',
        userStory: 'As a recruiter, I want training and nesting dates captured with conditional rules, so that ramp planning is complete and consistent.',
        description: 'Training dates are required; nesting dates become required only when the program requires nesting.',
        ac: [
          'Training Start Date and Training End Date are required; Training End must be on/after Training Start.',
          'WHEN Program Requires Nesting = Yes, THEN Nesting Start Date and Nesting End Date become required and must fall on/after training; WHEN No, nesting dates are hidden/cleared.',
          'Date inconsistencies (end before start) are blocked with inline validation.',
        ],
        rules: ['Nesting required iff program_requires_nesting = Yes.'],
        data: ['requisitions.training_start_date, training_end_date, program_requires_nesting, nesting_start_date, nesting_end_date.'],
        apis: ['Persisted via POST/PUT /api/requisitions.'],
        permissions: 'Recruiting roles.',
        deps: 'REQ-6.1.',
        uiux: 'Conditional nesting block. Field IDs: trainingStartDate, trainingEndDate, programRequiresNesting, nestingStartDate, nestingEndDate.',
        dev: 'Validation in handleSubmit; nesting columns covered by startup assertCriticalColumns.',
      },
      {
        id: 'REQ-6.6',
        title: 'Save draft vs submit for approval',
        priority: 'High',
        userStory: 'As a recruiter, I want to save a draft or submit for approval, so that I can work incrementally and only route complete requisitions.',
        description: 'Two distinct actions: Save persists a Draft without full validation; Submit validates all required fields and transitions to the approval lifecycle.',
        ac: [
          'Save (handleSave) persists the requisition with status Draft even if some non-required fields are empty; it does not enforce the full required set.',
          'Submit (handleSubmit) validates ALL required fields and, on success, sets status to Pending Approval (or Open per business rules) and persists.',
          'Submit with missing required fields is blocked and scrolls to / highlights the first invalid field.',
          'Create uses POST /api/requisitions; editing an existing requisition uses PUT/PATCH /api/requisitions/:id.',
          'The detail editor opens from the list via setSelectedRequisition + detail modal/drawer; Cancel uses the discard dialog when there are unsaved changes.',
        ],
        rules: ['Draft bypasses required-field gates; Submit enforces them. Status transitions: Draft -> Pending Approval -> Open -> Closed/Cancelled.'],
        data: ['requisitions.status and all edited columns; updated_at maintained by trigger.'],
        apis: ['POST /api/requisitions (create); PUT/PATCH /api/requisitions/:id (update).'],
        permissions: 'Recruiting roles; post-approval edits may be limited to owner/admin.',
        deps: 'All of Feature 6.',
        uiux: 'Footer Save/Submit; discard confirmation on cancel. Test ID: requisition-detail-view.',
        dev: 'Handlers handleSave, handleSubmit.',
      },
    ],
  },

  // ── FEATURE 7 ──────────────────────────────────────────────────────────────
  {
    id: 7,
    title: 'Confidential Requisitions',
    intro: 'Confidential requisitions are non-public roles managed through a dedicated modal and a separate candidate population; candidates are assigned manually or via a unique non-guessable apply link.',
    stories: [
      {
        id: 'REQ-7.1',
        title: 'Create a confidential requisition',
        priority: 'High',
        userStory: 'As a recruiter on a sensitive role, I want to create a confidential requisition, so that the opening is not publicly discoverable and only entitled users can see it.',
        description: 'The ConfidentialRequisitionModal creates a requisition with is_confidential forced true, a constrained field set, and an immediate Open status.',
        ac: [
          'Opening the modal in create mode shows fields: Job Title, Req Type, Employee Class (Contingent filtered out), Openings, Legal Entity, Vertical, Functional Area, Location, and salary fields (Targeted, Min, Mid, Max).',
          'On save, POST /api/requisitions persists with is_confidential=true and status Open (confidential reqs are forced Open on create).',
          'A unique, non-guessable apply link / link id is generated for the requisition (confidential_link / job_posting_link_id) and surfaced in the modal link panel.',
          'Confidential requisitions are excluded from the standard candidate listing and only appear to entitled users in the main list.',
          'Employee Class never offers Contingent for confidential requisitions.',
        ],
        rules: ['is_confidential is forced true; status forced Open on create; Contingent employee class excluded.'],
        data: ['requisitions.is_confidential, confidential_level, confidential_link, confidential_link_id, status; plus core/org/comp fields.'],
        apis: ['POST /api/requisitions; GET /api/foundation-objects.'],
        permissions: 'Only users with the confidential-create/view entitlement; others cannot open the modal or see resulting rows.',
        deps: 'Feature 6 fields; entitlement model.',
        uiux: 'ConfidentialRequisitionModal { open, onClose, onSave, requisition, mode }. Test IDs: confidential-requisition-modal, confidential-requisition-modal__submit-button, confidential-requisition-modal__link-panel.',
        dev: 'Create route forces status Open for confidential.',
      },
      {
        id: 'REQ-7.2',
        title: 'Confidential candidate handling',
        priority: 'High',
        userStory: 'As a recruiter, I want confidential candidates kept separate from the public pipeline, so that sensitive applicants stay private.',
        description: 'Confidential requisitions route candidate viewing/creation to the confidential candidate endpoints and list.',
        ac: [
          'View Candidates on a confidential requisition opens the confidential candidate list (GET /api/confidential-candidates/by-requisition/:requisitionId), not the public Talent Pipeline.',
          'Confidential candidate counts on the list row come from GET /api/confidential-candidates.',
          'Candidates can be created confidentially (POST /api/confidential-candidates) with auto-generated CONF-* ids and placeholder contact data when missing.',
          'Confidential candidates never appear in GET /api/candidates (standard listing excludes is_confidential=true).',
        ],
        rules: ['Confidential population is isolated from the standard candidate listing end to end.'],
        data: ['candidates.is_confidential=true; CONF-* candidate_id.'],
        apis: ['GET/POST /api/confidential-candidates; .../by-requisition/:id; prehire-complete variant.'],
        permissions: 'Confidential-view entitlement required.',
        deps: 'REQ-7.1; Talent Pipeline confidential views.',
        uiux: 'Routes to confidential list surface.',
        dev: 'Row action getRowActions branches on is_confidential.',
      },
    ],
  },

  // ── FEATURE 8 ──────────────────────────────────────────────────────────────
  {
    id: 8,
    title: 'Contingent Worker Requisitions',
    intro: 'Contingent Worker requisitions handle the contract/contingent workforce with a distinct typology, default employee class, and themed header, integrated into the standard create/detail flow.',
    stories: [
      {
        id: 'REQ-8.1',
        title: 'Create and manage a contingent worker requisition',
        priority: 'Medium',
        userStory: 'As a recruiter, I want to raise contingent worker requisitions, so that contract roles are tracked distinctly from permanent ones.',
        description: 'The contingent flow reuses the create/detail editor with typology-specific defaults and visual treatment.',
        ac: [
          'Selecting the Contingent Worker typology sets employee_class to Contingent by default and tags requisition_category accordingly.',
          'The RequisitionTypologyHeader uses the contingent (violet) treatment so the type is unmistakable.',
          'The contingent flow is driven by the contingent_worker parent code in the Job Library for job-title suggestions.',
          'Contingent requisitions surface in the list under the Contingent Worker quick-filter card.',
          'Contingent candidate status examples follow the Contingent Worker pipeline (per Talent Pipeline rules) without affecting permanent pipelines.',
        ],
        rules: ['employee_class defaults to Contingent; category Contingent Worker; violet typology theming reserved for contingent.'],
        data: ['requisitions.employee_class, requisition_category, labor_category.'],
        apis: ['POST/PUT /api/requisitions; GET /api/foundation-objects (employee_class, job_title under contingent_worker).'],
        permissions: 'Recruiting roles.',
        deps: 'Features 5-6; Job Library (Feature 12).',
        uiux: 'RequisitionTypologyHeader violet variant. Test ID: requisitions__card-contingent.',
        dev: 'Typology defaults applied in NewRequisitionPage / RequisitionDetail.',
      },
    ],
  },

  // ── FEATURE 9 ──────────────────────────────────────────────────────────────
  {
    id: 9,
    title: 'Approvals & Approval Chain',
    intro: 'Requisitions route through an approval chain. The Approvals Detail modal manages approvers, captures decisions, supports reassignment, and records a full interaction history.',
    stories: [
      {
        id: 'REQ-9.1',
        title: 'View and act on approval details',
        priority: 'High',
        userStory: 'As an approver, I want to review a pending requisition and approve or reject it, so that hiring only proceeds with sign-off.',
        description: 'The Approvals Detail modal shows the approval chain and history and lets the active approver record a decision.',
        ac: [
          'GIVEN a requisition in Pending Approval where the current user is the active approver, WHEN they open Approvals Detail, THEN they can Approve or Reject with an optional comment.',
          'Approving advances the chain; when the final approver approves, status transitions to Open (and final_approval_date is set).',
          'Rejecting sets status to Rejected and records the rejecting user, comment, and timestamp.',
          'The modal shows a history table of Assigned / Approved / Rejected / Reassigned actions with actor and timestamp.',
          'Users who are not the active approver see the details read-only (no Approve/Reject).',
        ],
        rules: ['Only the active approver can decide; decisions are appended to approval history, never overwritten.'],
        data: ['requisitions.status, approvals (json), approval_history (json), current_approver, final_approval_date, approval_interactions (jsonb).'],
        apis: ['PUT /api/requisitions/:id (updates approval array/status).'],
        permissions: 'Approve/Reject restricted to the active approver; reassignment restricted per policy; others read-only.',
        deps: 'Feature 6 submit (creates Pending Approval).',
        uiux: 'ApprovalsDetailModal { open, onClose, requisition, onUpdated }. Test IDs: approvals-detail-modal, approvals-detail-modal__history-table, approvals-detail-modal__footer-save.',
        dev: 'Decision/reassignment writes to approvals + approval_interactions.',
      },
      {
        id: 'REQ-9.2',
        title: 'Reassign an approver',
        priority: 'Medium',
        userStory: 'As an approver or admin, I want to reassign the approval to another user, so that absence or wrong routing does not block hiring.',
        description: 'Reassignment changes the active approver and logs the action with optional comment.',
        ac: [
          'GIVEN status is Pending Approval, WHEN a reassignment is performed, THEN the active approver changes to the selected user (by Domain ID) and an entry { user, comment, action: Reassigned, date } is appended to approval_interactions.',
          'Reassignment is disallowed once the requisition is no longer Pending Approval.',
          'The history table reflects the Reassigned action immediately after save.',
        ],
        rules: ['Reassignment allowed only while Pending Approval; interactions are append-only.'],
        data: ['requisitions.current_approver, approval_interactions (jsonb append).'],
        apis: ['PUT /api/requisitions/:id.'],
        permissions: 'Approver/admin per policy.',
        deps: 'REQ-9.1.',
        uiux: 'Approver select (Domain ID) + comment in the modal.',
        dev: 'approval_interactions covered by startup assertCriticalColumns.',
      },
    ],
  },

  // ── FEATURE 10 ─────────────────────────────────────────────────────────────
  {
    id: 10,
    title: 'Job Posting Editor & Lifecycle',
    intro: 'Job postings are first-class records linked to a requisition. The editor (with AI assist) creates internal/external postings on valid cycle dates; the backend enforces overlap rules and recomputes the requisition posting-status cache atomically.',
    stories: [
      {
        id: 'REQ-10.1',
        title: 'Author a job posting (rich editor + AI assist)',
        priority: 'High',
        userStory: 'As a recruiter, I want a rich job-posting editor with AI help, so that I can publish polished, compliant postings quickly.',
        description: 'JobPostingEditor provides a WYSIWYG editor with AI assist actions and posting metadata (audience, dates, location).',
        ac: [
          'The editor captures Posting Title, City, State, Country, Posting Type (Internal/External), and Start/End dates plus rich HTML content.',
          'AI assist (POST /api/ai/job-posting-assist) offers actions: generate_full, improve, fix_grammar, make_professional, make_inclusive, summarize, and custom; output is semantic HTML inserted into the editor.',
          'If the AI service is unavailable, a deterministic local fallback (buildSectionedPosting) still produces structured content; the editor never hard-fails.',
          'Start/End must be valid cycle dates (getNextValidCycleDate restricts to the 1st or 15th of a month); invalid picks are corrected/blocked.',
          'Saving creates/updates a job_postings row linked to the requisition.',
        ],
        rules: ['Cycle-date rule: postings start on the 1st or 15th. AI content must be semantic HTML.'],
        data: ['job_postings.posting_title, position_type, posting_type, city, state, country, start_date, end_date, is_remote, content, status.'],
        apis: ['POST/PUT /api/requisitions/:id/job-postings; POST /api/ai/job-posting-assist.'],
        permissions: 'Recruiting roles; posting visible per audience.',
        deps: 'Requisition must exist (Feature 5/6).',
        uiux: 'Froala-based editor; AI quick actions + tone/length options. Test ID: job-posting-editor.',
        dev: 'Helpers getNextValidCycleDate, QUICK_ACTION_EXAMPLES, STYLE_OPTIONS.',
      },
      {
        id: 'REQ-10.2',
        title: 'Posting overlap validation',
        priority: 'High',
        userStory: 'As a recruiter, I want the system to reject overlapping postings of the same audience, so that a requisition never has two conflicting active postings.',
        description: 'The backend performs a hard-stop overlap check per audience before persisting a posting.',
        ac: [
          'GIVEN an existing non-deleted posting of a given type (Internal/External) for a requisition, WHEN creating/editing a posting of the same type whose date window overlaps it, THEN the API rejects with a clear validation error and persists nothing.',
          'Non-overlapping or different-audience postings are allowed.',
          'The check runs inside the same transaction as the write so partial state is impossible.',
        ],
        rules: ['Overlap is evaluated per audience (Internal vs External) on non-deleted postings.'],
        data: ['job_postings (per requisition, per posting_type, date windows).'],
        apis: ['POST/PUT /api/requisitions/:id/job-postings (validates overlap).'],
        permissions: 'Recruiting roles.',
        deps: 'REQ-10.1.',
        uiux: 'Inline error surfaced in the editor on overlap.',
        dev: 'Overlap check + withTransaction in job-postings route.',
      },
      {
        id: 'REQ-10.3',
        title: 'Denormalized posting-status recompute',
        priority: 'High',
        userStory: 'As a recruiter, I want the requisition posting status to always reflect live postings, so that the list and chips are trustworthy.',
        description: 'After any posting write, recomputeRequisitionPostingState recalculates the requisition posting_status and caches the winning posting onto the requisition row.',
        ac: [
          'After create/update/delete of a posting, the server recomputes from non-deleted Published postings whose end_date is null or on/after today.',
          'If an External posting qualifies -> posting_status = Externally Posted; else if Internal qualifies -> Internally Posted; else -> Not Posted.',
          'The most-recently-updated qualifying posting (the "winner") has its link id, type, and end date cached onto requisitions (job_posting_link_id, job_posting_type, job_posting_end_date).',
          'has_both_posting_types is set true when both audiences qualify; job_posting_history records the action (posted/reposted/removed) with timestamp and actor.',
          'Recompute runs in the same transaction as the posting write (atomic).',
        ],
        rules: [
          'requisitions posting_status + jobPostingLinkId/Type/EndDate are a cache owned solely by recompute; no other code path may set them directly.',
          'end_date is text and may be NULL or empty string; every read predicate must treat both as "no end date" and every write canonicalizes empty string to null.',
        ],
        data: ['requisitions.posting_status, job_posting_link_id, job_posting_type, job_posting_end_date, has_both_posting_types, job_posting_history; job_postings.*.'],
        apis: ['Triggered by job-postings POST/PUT/DELETE.'],
        permissions: 'System-internal (no direct user trigger).',
        deps: 'REQ-10.1, REQ-10.2.',
        uiux: 'Surfaces via list posting-status chips (REQ-3.3).',
        dev: 'recomputeRequisitionPostingState in storage; reads guard NULL/empty end_date.',
      },
      {
        id: 'REQ-10.4',
        title: 'Job posting history & repost/remove',
        priority: 'Medium',
        userStory: 'As a recruiter, I want a history of posting actions and the ability to repost or remove, so that I can manage a requisition advertisement lifecycle over time.',
        description: 'Posting actions are recorded to an append-only history; reposting and removal update the live set and recompute status.',
        ac: [
          'Each posted/reposted/removed action appends an entry to job_posting_history with action, posting type, relevant dates, timestamp, and actor.',
          'Removing a posting soft-removes it from the active set and triggers recompute (status may fall back to another audience or Not Posted).',
          'Reposting creates a new valid-cycle window subject to the overlap rule.',
          'History is visible to recruiters reviewing the requisition.',
        ],
        rules: ['History is append-only; removal does not erase prior history.'],
        data: ['requisitions.job_posting_history (jsonb), internal/external posting date caches; job_postings.deleted_at for removal.'],
        apis: ['POST/PUT/DELETE /api/requisitions/:id/job-postings.'],
        permissions: 'Recruiting roles.',
        deps: 'REQ-10.1-10.3.',
        uiux: 'History list within posting management. ',
        dev: 'job_posting_history covered by startup assertCriticalColumns.',
      },
    ],
  },

  // ── FEATURE 11 ─────────────────────────────────────────────────────────────
  {
    id: 11,
    title: 'Job Posting & Job Details Modals (viewing / sharing)',
    intro: 'Read-oriented modals expose the posting to recruiters and candidates: the public-facing posting with a shareable link (when externally posted and not expired) and an internal job-details summary.',
    stories: [
      {
        id: 'REQ-11.1',
        title: 'View and share the public job posting',
        priority: 'Medium',
        userStory: 'As a recruiter, I want to preview and copy the public posting link, so that I can share live, externally-posted roles.',
        description: 'JobPostingModal shows the public posting and a shareable link, gated on external posting status and non-expiry.',
        ac: [
          'JobPostingModal renders the public-facing posting content with a Copy-to-Clipboard action.',
          'The shareable apply link is shown ONLY when posting status is Externally Posted; it is hidden otherwise.',
          'The link is hidden when job_posting_end_date is in the past (expired).',
          'Copy-to-Clipboard confirms the copy with a transient success indicator.',
        ],
        rules: ['Share link visible only for live external postings (not expired).'],
        data: ['requisitions.posting_status, job_posting_link_id, job_posting_end_date; job_postings.content.'],
        apis: ['Reads requisition + postings (GET /api/requisitions/:id, GET /api/requisitions/:id/job-postings).'],
        permissions: 'Recruiting roles; public apply page is separate and unauthenticated by link.',
        deps: 'Feature 10.',
        uiux: 'JobPostingModal { open, onClose, requisition }. Test ID: job-posting-modal.',
        dev: 'GET /api/requisitions/:id heals a missing job_posting_link_id for published/confidential rows.',
      },
      {
        id: 'REQ-11.2',
        title: 'View internal job details summary',
        priority: 'Low',
        userStory: 'As a hiring stakeholder, I want a concise internal job-details view, so that I can understand the role without editing it.',
        description: 'JobDetailsModal summarizes the role requirements/benefits for internal review and candidate-facing previews.',
        ac: [
          'JobDetailsModal shows a read-only summary of the role (requirements, benefits, key attributes).',
          'It does not expose edit controls or the shareable external link.',
          'It is reachable from the requisition and from candidate-facing preview contexts.',
        ],
        rules: ['Read-only; no edit or share affordances.'],
        data: ['requisitions job description fields.'],
        apis: ['Reads requisition data.'],
        permissions: 'Any entitled viewer.',
        deps: 'Feature 6 content.',
        uiux: 'JobDetailsModal. Test ID: job-details-modal.',
        dev: 'Pure presentational modal.',
      },
    ],
  },

  // ── FEATURE 12 ─────────────────────────────────────────────────────────────
  {
    id: 12,
    title: 'Jobs Library / Job Templates',
    intro: 'A central library of standard job descriptions powers job-title autocompletes and lets recruiters reuse normalized, well-formatted content; it also supports search and Excel export.',
    stories: [
      {
        id: 'REQ-12.1',
        title: 'Browse, search, and reuse job templates',
        priority: 'Medium',
        userStory: 'As a recruiter, I want a searchable library of standard job descriptions, so that I can reuse consistent, normalized content.',
        description: 'The Job Library dialog lists standard job codes/titles with normalized HTML content, searchable by code or title.',
        ac: [
          'The library lists job codes and titles sourced from the job title library data; search filters by job code or title (case-insensitive substring).',
          'Selecting a template provides normalized HTML (bullet text converted to clean <ul>/<li>) for use in postings/requisitions.',
          'The library distinguishes typology categories (e.g., contingent_worker parent code) for the relevant flows.',
        ],
        rules: ['Library content is normalized to semantic HTML before reuse.'],
        data: ['Job title library data (jobTitleLibrary.json) + foundation_objects job_title.'],
        apis: ['GET /api/foundation-objects?type=job_title; GET /api/requisitions/distinct-values?field=jobTitle.'],
        permissions: 'Recruiting roles.',
        deps: 'Feature 6 autocompletes.',
        uiux: 'Job Library dialog. Test IDs: job-library-dialog__root, job-library-dialog__table.',
        dev: 'Normalization util converts bullets to <ul>/<li>.',
      },
      {
        id: 'REQ-12.2',
        title: 'Export job library to Excel',
        priority: 'Low',
        userStory: 'As a recruiter, I want to export job codes to Excel, so that I can review or share the catalog offline.',
        description: 'Exports selected or all job codes/titles to an Excel file.',
        ac: [
          'The user can export either the selected rows or all rows to Excel.',
          'The export includes job code and title (and description where applicable).',
          'Exporting an empty selection falls back to exporting all, or disables the action, rather than producing a corrupt file.',
        ],
        rules: ['Export reflects current selection/filter.'],
        data: ['Job library data.'],
        apis: ['Client-side generation.'],
        permissions: 'Recruiting roles.',
        deps: 'REQ-12.1.',
        uiux: 'Export control in the library dialog. Test ID: job-library-dialog__export.',
        dev: 'Spreadsheet generation client-side.',
      },
    ],
  },

  // ── FEATURE 13 ─────────────────────────────────────────────────────────────
  {
    id: 13,
    title: 'Cross-Cutting: Data Integrity, Permissions & Quality',
    intro: 'Non-functional and platform guarantees that apply across the module: soft delete, denormalization correctness, schema-drift safety, validation at the API boundary, permissions, and accessibility/testability.',
    stories: [
      {
        id: 'REQ-13.1',
        title: 'Soft delete and referential integrity',
        priority: 'High',
        userStory: 'As a platform owner, I want deletes to be soft and references protected, so that we never lose history or orphan candidates.',
        description: 'Requisitions and job postings are soft-deleted; candidate references are protected by foreign keys.',
        ac: [
          'DELETE /api/requisitions/:id sets deleted_at (soft) rather than hard-deleting; all list/detail reads filter deleted_at IS NULL.',
          'candidates.requisition_id references requisitions.requisition_id with RESTRICT, so a requisition with candidates cannot be hard-deleted out from under them.',
          'job_postings.requisition_id references requisitions.id with CASCADE; soft-removing/deleting follows the documented rules.',
          'forceDelete (hard delete) is used only deliberately, never by the standard delete path.',
        ],
        rules: ['Soft delete everywhere; FK RESTRICT on candidate->requisition (targets the business key requisition_id); CASCADE on job_postings->requisition.'],
        data: ['requisitions.deleted_at, job_postings.deleted_at; FKs as above; relevant indexes including deleted_at.'],
        apis: ['DELETE /api/requisitions/:id (soft); storage delete vs forceDelete.'],
        permissions: 'Delete restricted to owner/admin.',
        deps: 'Schema + storage layer.',
        uiux: 'N/A (platform).',
        dev: 'Storage delete sets deleted_at; reads use isNull(deleted_at).',
      },
      {
        id: 'REQ-13.2',
        title: 'Server-side validation & work-location enforcement',
        priority: 'High',
        userStory: 'As a platform owner, I want the API to validate input, so that bad data never reaches the database.',
        description: 'Create/update routes validate payloads and enforce that work_location is an active foundation-object code.',
        ac: [
          'POST/PUT /api/requisitions validate the body (schema) and reject invalid payloads with a 4xx and a clear message.',
          'work_location is re-validated against active foundation-object codes on both create and update; an invalid/inactive code is rejected.',
          'For published/confidential requisitions, the API ensures a job_posting_link_id exists (heals if missing) so apply links never break.',
          'distinct-values for jobTitle returns deterministic { name, code } objects so the client always stores canonical codes.',
        ],
        rules: ['Validation lives at the API boundary; work-location codes cached with a short TTL.'],
        data: ['foundation_objects work_location (active codes); requisitions.work_location, job_posting_link_id.'],
        apis: ['POST/PUT /api/requisitions; GET /api/requisitions/distinct-values.'],
        permissions: 'Enforced server-side regardless of client.',
        deps: 'Foundation-object seeds.',
        uiux: 'Errors surfaced inline in the editor.',
        dev: 'createCandidateSchema-equivalent requisition validation; work_location cache.',
      },
      {
        id: 'REQ-13.3',
        title: 'Schema-drift safety & migrations',
        priority: 'Medium',
        userStory: 'As a platform owner, I want startup drift checks and a safe migration path, so that production never silently 500s on a missing column.',
        description: 'Critical requisition columns are asserted at boot; production schema changes flow through the Publish diff, not ad-hoc pushes.',
        ac: [
          'At startup, assertCriticalColumns verifies must-exist requisition columns (deleted_at, approval_interactions, job_posting_history, nesting_start_date, nesting_end_date) and job_postings columns (deleted_at, is_remote).',
          'In production a missing critical column throws at boot with a clear re-publish message; in development it warns.',
          'Dev schema changes apply via drizzle-kit push; production schema changes apply only through the Replit Publish diff (never push to prod DATABASE_URL).',
          'When a new must-exist column is added, it is appended to CRITICAL_COLUMNS.',
        ],
        rules: ['Never run drizzle-kit push against prod; never add startup DDL to self-heal prod; the fix for drift is always re-publish.'],
        data: ['information_schema.columns allowlist (CRITICAL_COLUMNS).'],
        apis: ['N/A (boot check).'],
        permissions: 'Platform/deploy.',
        deps: 'Deployment flow.',
        uiux: 'N/A.',
        dev: 'assertCriticalColumns in lib/db; called before app.listen.',
      },
      {
        id: 'REQ-13.4',
        title: 'Permissions / role model across the module',
        priority: 'Medium',
        userStory: 'As a security owner, I want clearly defined permissions per action, so that only the right roles can change requisitions.',
        description: 'A consistent role model gates list visibility, edits, approvals, closures, and confidential access.',
        ac: [
          'Roles: Recruiter, Requisition Owner, Hiring Manager, Approver, Recruiting Coordinator, Admin (confidential-view is an additional entitlement).',
          'Viewing the list is allowed for all recruiting roles; confidential rows require the confidential entitlement.',
          'Create/edit/draft/submit restricted to recruiting roles; post-approval edits limited to owner/admin.',
          'Approve/Reject restricted to the active approver; reassignment per policy; Close/Cancel restricted to owner/recruiter/admin.',
          'Permission checks are enforced server-side, not only hidden in the UI.',
        ],
        rules: ['UI hiding is convenience; the server is the source of truth for authorization.'],
        data: ['User role/entitlement claims (auth context).'],
        apis: ['All mutating requisition/job-posting/approval endpoints enforce role checks.'],
        permissions: 'Self-describing (this story defines the model).',
        deps: 'Auth/identity layer.',
        uiux: 'Actions hidden/disabled per role; server still authorizes.',
        dev: 'Centralize role checks in route middleware.',
      },
      {
        id: 'REQ-13.5',
        title: 'Accessibility & testability (data-testid coverage)',
        priority: 'Low',
        userStory: 'As a QA/automation engineer, I want consistent test IDs and accessible controls, so that the module is reliably testable and usable.',
        description: 'Every meaningful element carries a kebab-case data-testid and controls meet basic a11y expectations.',
        ac: [
          'All buttons, inputs, selects, links, table headers/rows, modals, and chips expose data-testid following {component}__{element}; repeated rows append the requisition id.',
          'Modals expose a labelled close control; selects/radios are keyboard operable; color is never the sole signal for status (text label accompanies chip color).',
          'Popovers/menus follow the iQor popover rules (padded paper, rounded items, primary-hovered background).',
          'Filter/sort/pagination controls are reachable and operable via keyboard.',
        ],
        rules: ['Per project standard, data-testid is mandatory on all meaningful elements; styling uses semantic tokens only.'],
        data: ['N/A.'],
        apis: ['N/A.'],
        permissions: 'N/A.',
        deps: 'All features.',
        uiux: 'Consistent test-id scheme; semantic tokens; .font-style-* typography.',
        dev: 'Enforced in component reviews; enables Playwright e2e.',
      },
    ],
  },
];

// ════════════════════════════════════════════════════════════════════════════
//  RENDERING
// ════════════════════════════════════════════════════════════════════════════

const TOTAL_STORIES = FEATURES.reduce((n, f) => n + f.stories.length, 0);
const TOTAL_FEATURES = FEATURES.length;
console.log(`Loaded catalog: ${TOTAL_STORIES} stories across ${TOTAL_FEATURES} features`);

const C = {
  navy: '003366', navyLight: '1a4d8f', headerBg: 'E8EDF5', rowOdd: 'F5F7FA',
  rowEven: 'FFFFFF', border: 'C5CDD8', labelBg: 'EEF2F8', sectionBar: '2563EB',
  storyBg: 'FAFBFD', highText: 'CC0000', medText: '8B6A00', lowText: '0055AA',
};
const PRIO_COLORS = { High: { text: C.highText }, Medium: { text: C.medText }, Low: { text: C.lowText } };

const BODY = 10; // 10pt body font, per request
// docx `size` is in half-points (10pt = 20), so a point value n -> n*2.
function pts(n) { return Math.round(n * 2); }
function spacerPara(after = 80) { return new Paragraph({ text: '', spacing: { before: 0, after } }); }
function styledText(text, opts = {}) {
  return new TextRun({ text, bold: opts.bold, italics: opts.italics, color: opts.color, size: opts.size || pts(BODY), font: 'Calibri', ...opts });
}
function labelPara(label) {
  return new Paragraph({
    children: [styledText(label, { bold: true, color: C.navyLight, size: pts(BODY) })],
    spacing: { before: 120, after: 40 },
    shading: { type: ShadingType.SOLID, color: C.labelBg, fill: C.labelBg },
    indent: { left: 180 },
  });
}
function contentPara(text, opts = {}) {
  return new Paragraph({ children: [styledText(text, { size: pts(BODY), ...opts })], spacing: { before: 0, after: 40 }, indent: { left: 360 } });
}
function bulletPara(text) {
  return new Paragraph({ children: [styledText(text, { size: pts(BODY) })], bullet: { level: 0 }, spacing: { before: 0, after: 40 }, indent: { left: 540, hanging: 180 } });
}
function sectionHeading(text) {
  return new Paragraph({
    children: [styledText(text, { bold: true, color: 'FFFFFF', size: pts(13) })],
    heading: HeadingLevel.HEADING_2, spacing: { before: 480, after: 160 },
    shading: { type: ShadingType.SOLID, color: C.sectionBar, fill: C.sectionBar }, indent: { left: 180 },
  });
}
function storyHeading(id, title, priority) {
  const prio = PRIO_COLORS[priority] || PRIO_COLORS.Medium;
  return new Paragraph({
    children: [
      styledText(`${id} — ${title}  `, { bold: true, size: pts(11), color: C.navy }),
      styledText(`[${priority}]`, { bold: true, size: pts(9), color: prio.text }),
    ],
    heading: HeadingLevel.HEADING_3, spacing: { before: 320, after: 80 },
    shading: { type: ShadingType.SOLID, color: C.storyBg, fill: C.storyBg },
    border: { left: { style: BorderStyle.SINGLE, size: 12, color: C.sectionBar } }, indent: { left: 180 },
  });
}
function bulletBlock(label, items) {
  const out = [labelPara(label)];
  for (const it of items) out.push(bulletPara(it));
  return out;
}
function storySection(story) {
  const p = [];
  p.push(storyHeading(story.id, story.title, story.priority));
  p.push(labelPara('User Story'));
  p.push(contentPara(story.userStory, { italics: true }));
  if (story.description) { p.push(labelPara('Description')); p.push(contentPara(story.description)); }
  if (story.rules && story.rules.length) p.push(...bulletBlock('Business Rules', story.rules));
  if (story.ac && story.ac.length) p.push(...bulletBlock('Acceptance Criteria', story.ac));
  if (story.data && story.data.length) p.push(...bulletBlock('Data & Schema Requirements', story.data));
  if (story.apis && story.apis.length) p.push(...bulletBlock('API Dependencies', story.apis));
  if (story.permissions) { p.push(labelPara('Permissions')); p.push(contentPara(story.permissions)); }
  if (story.deps) { p.push(labelPara('Dependencies')); p.push(contentPara(story.deps)); }
  if (story.uiux) { p.push(labelPara('UI/UX Notes')); p.push(contentPara(story.uiux)); }
  if (story.dev) { p.push(labelPara('Dev Notes')); p.push(contentPara(story.dev)); }
  return p;
}

function buildAppendixTable() {
  const headerRow = new TableRow({
    tableHeader: true,
    children: ['ID', 'Title', 'Feature', 'Priority'].map(h =>
      new TableCell({
        children: [new Paragraph({ children: [styledText(h, { bold: true, color: 'FFFFFF', size: pts(9) })] })],
        shading: { type: ShadingType.SOLID, color: C.sectionBar, fill: C.sectionBar },
        margins: { top: 60, bottom: 60, left: 80, right: 80 },
      })
    ),
  });
  const allStories = FEATURES.flatMap(f => f.stories.map(s => ({ ...s, featureTitle: `F${f.id} — ${f.title}` })));
  const dataRows = allStories.map((s, idx) =>
    new TableRow({
      children: [s.id, s.title, s.featureTitle, s.priority].map(cell =>
        new TableCell({
          children: [new Paragraph({ children: [styledText(cell, { size: pts(8.5) })] })],
          shading: { type: ShadingType.SOLID, color: idx % 2 === 0 ? C.rowOdd : C.rowEven, fill: idx % 2 === 0 ? C.rowOdd : C.rowEven },
          margins: { top: 40, bottom: 40, left: 80, right: 80 },
        })
      ),
    })
  );
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    columnWidths: [1000, 3200, 3000, 800],
    rows: [headerRow, ...dataRows],
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: C.border },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: C.border },
      left: { style: BorderStyle.SINGLE, size: 4, color: C.border },
      right: { style: BorderStyle.SINGLE, size: 4, color: C.border },
      insideH: { style: BorderStyle.SINGLE, size: 2, color: C.border },
      insideV: { style: BorderStyle.SINGLE, size: 2, color: C.border },
    },
  });
}

const today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

const titlePageParagraphs = [
  spacerPara(1200),
  new Paragraph({ children: [styledText('Requisitions Module', { bold: true, size: pts(28), color: C.navy })], alignment: AlignmentType.CENTER, spacing: { after: 120 } }),
  new Paragraph({ children: [styledText('Product Backlog — Features & User Stories', { bold: true, size: pts(18), color: C.navyLight })], alignment: AlignmentType.CENTER, spacing: { after: 200 } }),
  new Paragraph({ children: [styledText(`Date: ${today}`, { size: pts(11), color: '555555' })], alignment: AlignmentType.CENTER, spacing: { after: 80 } }),
  new Paragraph({ children: [styledText('Module: iQor Talent App — Recruiting', { size: pts(11), color: '555555' })], alignment: AlignmentType.CENTER, spacing: { after: 80 } }),
  new Paragraph({ children: [styledText(`Total Stories: ${TOTAL_STORIES}  |  Features: ${TOTAL_FEATURES}`, { size: pts(11), color: '555555' })], alignment: AlignmentType.CENTER, spacing: { after: 600 } }),
  new Paragraph({ children: [new PageBreak()] }),
];

const scopeParagraphs = [
  new Paragraph({ children: [styledText('Scope Statement', { bold: true, size: pts(14), color: C.navy })], heading: HeadingLevel.HEADING_1, spacing: { before: 0, after: 160 } }),
  new Paragraph({
    children: [styledText(
      `This document is a deep, backlog-ready product specification of the iQor Requisitions module — the surface where recruiters create, approve, post, and manage job requisitions across Agent/Hourly, Exempt/Salaried, Contingent Worker, and Confidential typologies. It captures ${TOTAL_STORIES} user stories grouped into ${TOTAL_FEATURES} feature areas spanning the main list and data table; search, filters and quick cards; row actions, status and posting-status; export; requisition creation with AI assist; the full detail editor with foundation-object cascades, geo-pay auto-population and conditional validation; confidential and contingent flows; the approval chain; the job posting editor and lifecycle with overlap rules and denormalized posting-status recompute; posting/job-details viewing modals; the jobs library; and cross-cutting data integrity, permissions, schema-drift safety and accessibility. Each story is written in user-story format with detailed, independently testable acceptance criteria (including alternate and edge paths), business rules, data/schema requirements, API dependencies, permissions, dependencies, UI/UX notes and developer notes — so that human and AI developers have everything needed to implement and verify the backlog item.`,
      { size: pts(BODY) }
    )],
    spacing: { before: 0, after: 200 },
  }),
  new Paragraph({ children: [new PageBreak()] }),
];

function tocEntry(label, count, opts = {}) {
  const children = [styledText(label, { bold: opts.bold, size: pts(opts.bold ? 11 : 10), color: opts.bold ? C.navy : '333333' })];
  if (count != null) { children.push(new TextRun({ text: '\t', font: 'Calibri' })); children.push(styledText(`${count} ${count === 1 ? 'story' : 'stories'}`, { size: pts(9), color: '777777' })); }
  return new Paragraph({ children, tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX, leader: 'dot' }], spacing: { before: 0, after: opts.bold ? 60 : 40 }, indent: { left: opts.indent ? 180 : 0 } });
}

const tocParagraphs = [
  new Paragraph({ children: [styledText('Table of Contents', { bold: true, size: pts(14), color: C.navy })], heading: HeadingLevel.HEADING_1, spacing: { before: 0, after: 160 } }),
  tocEntry('Scope Statement', null, { bold: true }),
  tocEntry('How to Read This Document', null, { bold: true }),
  spacerPara(60),
  ...FEATURES.map(f => tocEntry(`Feature ${f.id} — ${f.title}`, f.stories.length, { bold: true, indent: true })),
  spacerPara(60),
  tocEntry('Appendix — Summary Table', TOTAL_STORIES, { bold: true }),
  new Paragraph({ children: [new PageBreak()] }),
];

const legendParagraphs = [
  new Paragraph({ children: [styledText('How to Read This Document', { bold: true, size: pts(14), color: C.navy })], heading: HeadingLevel.HEADING_1, spacing: { before: 0, after: 160 } }),
  labelPara('ID Scheme'),
  contentPara('REQ-<feature#>.<story#>  —  e.g. REQ-6.3 = Feature 6, Story 3.'),
  labelPara('Priority'),
  contentPara('High — must-have; core recruiter workflow or correctness/compliance.'),
  contentPara('Medium — important; meaningful operational or UX value.'),
  contentPara('Low — nice-to-have polish, power-user, or accessibility refinement.'),
  labelPara('Story Anatomy'),
  contentPara('Each story includes: User Story, Description, Business Rules, Acceptance Criteria (Given/When/Then or checklist, including alternate/edge paths), Data & Schema Requirements, API Dependencies, Permissions, Dependencies, UI/UX Notes, and Dev Notes.'),
  labelPara('Acceptance Criteria Format'),
  contentPara('Written so each criterion is independently testable; happy path plus the relevant negative/edge paths are stated explicitly.'),
  new Paragraph({ children: [new PageBreak()] }),
];

const featureBodyParagraphs = [];
for (const feature of FEATURES) {
  featureBodyParagraphs.push(sectionHeading(`Feature ${feature.id} — ${feature.title}`));
  featureBodyParagraphs.push(new Paragraph({ children: [styledText(feature.intro, { size: pts(BODY), italics: true })], spacing: { before: 80, after: 160 }, indent: { left: 180 } }));
  for (const story of feature.stories) { featureBodyParagraphs.push(...storySection(story)); featureBodyParagraphs.push(spacerPara(80)); }
}
featureBodyParagraphs.push(new Paragraph({ children: [new PageBreak()] }));

const appendixParagraphs = [
  new Paragraph({ children: [styledText('Appendix — Summary Table', { bold: true, size: pts(14), color: C.navy })], heading: HeadingLevel.HEADING_1, spacing: { before: 0, after: 80 } }),
  new Paragraph({ children: [styledText('All user stories at a glance, by ID. Use for priority triage, sprint planning, and backlog import verification.', { size: pts(9.5), italics: true })], spacing: { before: 0, after: 160 } }),
  buildAppendixTable(),
  spacerPara(200),
];

const doc = new Document({
  numbering: { config: [{ reference: 'bullets', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 180 } }, run: { font: 'Symbol', size: pts(BODY) } } }] }] },
  styles: { default: { document: { run: { font: 'Calibri', size: pts(BODY) } } } },
  sections: [{
    properties: { page: { margin: { top: convertInchesToTwip(1), right: convertInchesToTwip(1), bottom: convertInchesToTwip(1), left: convertInchesToTwip(1.1) } } },
    headers: { default: new Header({ children: [new Paragraph({ children: [styledText('iQor Talent App  ·  Requisitions Module  ·  Product Backlog', { size: pts(8.5), color: '888888' })], border: { bottom: { style: BorderStyle.SINGLE, size: 2, color: C.border } }, spacing: { after: 60 } })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ children: [styledText(`Generated ${today}  ·  iQor Talent App  ·  CONFIDENTIAL DRAFT`, { size: pts(8), color: 'AAAAAA' })], alignment: AlignmentType.CENTER, border: { top: { style: BorderStyle.SINGLE, size: 2, color: C.border } }, spacing: { before: 60 } })] }) },
    children: [
      ...titlePageParagraphs,
      ...scopeParagraphs,
      ...tocParagraphs,
      ...legendParagraphs,
      ...featureBodyParagraphs,
      ...appendixParagraphs,
    ],
  }],
});

const outDir = path.join(__dirname, '..', 'docs');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, 'Requisitions_Module_Backlog.docx');
const buffer = await Packer.toBuffer(doc);
fs.writeFileSync(outPath, buffer);
console.log(`✓ Written to ${outPath}  (${(buffer.length / 1024).toFixed(1)} KB)`);
