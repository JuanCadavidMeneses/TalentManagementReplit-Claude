# iQor Talent App

## Overview

Monolithic monorepo with a single Node.js process serving both a React frontend and an Express API. Top-level layout: `client/` (frontend), `server/` (backend), `lib/db` (Drizzle schema/connection).

## Stack

- **Node.js**: 24
- **Package manager**: pnpm (with `lib/*` as workspace package for `@workspace/db`)
- **TypeScript**: 5.9, target ES2022
- **Frontend**: React 19 + Vite 7 + MUI 7
- **Backend**: Express 5
- **Database**: PostgreSQL via Drizzle ORM

## Layout

- `client/` — React app (formerly `artifacts/RecruitmentApp`). `src/`, `public/`, `docs/`, `index.html` live here.
- `server/` — Express server. Entry `server/index.ts`. Routes in `server/routes/`, seeds in `server/seed/`, storage in `server/storage.ts`.
- `lib/db` (`@workspace/db`) — Drizzle ORM + PostgreSQL schema/connection. Push: `pnpm --filter @workspace/db run push`.
- `vite.config.ts` — root Vite config; `root = client/`, alias `@` → `client/src`, build outputs to `dist/public/`.
- `dist/` — build output: `dist/public/` (Vite client) + `dist/index.mjs` (esbuild server bundle) + `dist/foundationObjectsData.json` (copied seed data).

## Key Commands

- `pnpm run dev` — single-process dev server: Express on `$PORT` with Vite middleware (HMR + `/api/*`).
- `pnpm run build` — `vite build` + `esbuild` server bundle (Vite kept external) + copy seed JSON to `dist/`. **Does not run `db:push`.** Production schema changes flow through Replit's Publish UI, which diffs dev → prod and applies the SQL during publish (see Deployment Note). Dev schema is applied by `pnpm --filter @workspace/db run push` (run manually or by `scripts/post-merge.sh`).
- `pnpm run start` — `node dist/index.mjs` for production. Express serves `dist/public/` static + SPA fallback + `/api/*`.
- `pnpm run typecheck` — TS project references + app + server typecheck.

## Server Behavior

- Reads `PORT` (required). Throws if missing/invalid.
- Mounts CORS, JSON (10mb), urlencoded, then `/api/*` router.
- **Production** (`NODE_ENV=production`): serves `dist/public/` and falls back to `index.html` for non-`/api` routes.
- **Development**: lazy-imports Vite, mounts it as middleware (with HMR) so the same process delivers React + API.
- After `listen`, runs seeds: foundation objects, **reference / lookup data** (`seedReferenceData.ts` — salutation, suffix, gender, requisition_status, employee_class, work_shift, sla_target, geo_pay_component, language_requirement, competency_indicator, etc.), work locations & cost centers, requisitions, candidates, candidate data, then location backfills.

### Foundation objects import (`seedFoundationObjectsImport.ts`)

The workbook `attached_assets/iqor_foundation_objects_database*.xlsx` is the source of truth for `job_title`, `requisition_type`, `employee_class`, `work_location`, and `legal_entity` foundation objects. It is converted (one-time) to `server/seed/foundationObjectsImportData.json`, which is the runtime input for `seedFoundationObjectsImport()`. The seed:

- Runs after `seedWorkLocationsAndCostCenters` so the Excel data wins on overlapping `(object_type, code)` rows.
- Upserts on the `(object_type, code)` unique index. On conflict it overwrites `name`, `metadata`, `effective_date='2026-01-01'`, `end_date=NULL`, and bumps `updated_at`.
- Never deletes rows. Codes that exist in the DB but not in the workbook are left alone.
- Backfills `effective_date='2026-01-01'` on any pre-existing rows of those object types that still have NULL.
- Logs a per-type insert/update/unchanged table and asserts no duplicate codes, no missing `effective_date`, and no unexpected non-null `end_date`.
- Build script copies `foundationObjectsImportData.json` into `dist/` for production.

To re-import after the workbook changes: regenerate the JSON sidecar (a small `xlsx`-based script in code execution is fine; xlsx is a devDependency), commit it, restart the workflow.

### Country-specific candidate field schemas (`seedCountryFieldSchemas.ts`)

The workbook `attached_assets/Country_Specific_Fields_*.xlsx` is the source of truth for the per-country Create Candidate form used by Confidential / Contingent Worker requisitions. It is converted (one-time) to `server/seed/countryFieldSchemaData.json`, which is the runtime input for `seedCountryFieldSchemas()`. The seed runs right after `seedFoundationObjectsImport` and writes three foundation object types:

- `candidate_field_schema` — one row per ISO3 country (AUS, CAN, COL, EGY, HKG, IND, MEX, PAN, PHL, POL, TTO, USA). `metadata` carries the full field schema: `{country, sections: {additionalInfo, address, nationalIds, contact}, nationalIdTypes, payComponentCodes}`. Each field is `{key, label, type, required, picklistCode?, validation?, digitsMin?, digitsMax?, displayFormat?}`.
- `pay_component_catalog` — one row per `(country, payComponentCode)` with `code = "${country}__${payComponentCode}"`, `parent_code = country`, `parent_type = 'country'`, and the full pay-component definition in `metadata` (frequency, currency, defaultOnOffer, removable, isRecurring). This is distinct from the existing `geo_pay_component` (salary range auto-population), which is left untouched.
- One foundation-object type per picklist catalog (e.g. `geo_picklist_state_usa`, `national_id_type_ind`, `geo_picklist_region_mex`, etc). Rows carry `sortOrder` in `metadata` so the API returns options in workbook order.

Upserts on `(object_type, code)`; never deletes outside `SEED_RESET=1`. Build script copies `countryFieldSchemaData.json` into `dist/`.

**Endpoint**: `GET /api/candidate-field-schema?country=XXX` returns `{country, sections, nationalIdTypes, picklists: {<picklistCode>: [...]}, payComponents: [...]}` — the schema is joined with all referenced picklist rows and the country's pay components in one call. Without `?country`, returns a map keyed by ISO3.

### Lookup data (DB-driven dropdowns)

All dropdown options that used to be hardcoded `const` arrays in components live in `foundation_objects` and are fetched via `GET /api/foundation-objects?type=<objectType>`. Client code uses `client/src/hooks/useLookup.ts` (which delegates to `client/src/services/lookupService.ts` for an in-memory promise cache). See `client/docs/db-driven-data-report.md` for the full list of objectTypes. The `/api/seed-data` POST endpoint is a deprecated no-op — server seeds run automatically on boot.

### Candidate lifecycle (PreHire Validation)

After Create Candidate is saved, `AssignCandidateView` switches to a read-only "Candidate Details" view with floating Edit + PreHire Validation Complete buttons (bottom-right). `Edit` flips the form to editable and shows footer Save / Cancel (Cancel uses the Discard dialog). `PreHire Validation Complete` calls `POST /api/(confidential-)candidates/:id/prehire-complete` which generates a unique Domain ID (`iqor.firstname.lastname[-N]`, see `server/lib/prehire.ts`) and sets `status='PreHire Validation Completed'`. Floating actions are hidden when status is `PreHire Validation Completed` or `Hired` (terminal). Screen mode is driven by `screenMode: 'create' | 'details-read' | 'details-edit'` on `AssignCandidateView`; in `details-read` every form input (text, select, toggle, radio, dates, autocomplete, pay table rows, upload dropzone, document delete) is disabled or hidden. `candidates.domainId` is a unique nullable text column populated by the PreHire endpoint.

### Geo pay components (salary auto-population)

The `geo_pay_component` foundation object type maps country codes to currencies and default salary ranges. When the user selects a Work Location on the requisition form, the Targeted Salary field is auto-populated with the country's default salary (only if the field is currently empty), and a currency label (InputAdornment) and suggested range hint appear. The same currency adornment also applies to the Minimum, Mid-Point, and Maximum Salary fields. The mapping uses the work location's `parentCode` (country code) to look up the matching `geo_pay_component`. The helper function `getGeoPayForLocation()` in `RequisitionDetail.tsx` handles this lookup.

### Seed reset flag (important)

All destructive paths in `server/seed/*.ts` are gated behind `SEED_RESET=1`. Without the flag, seeds only insert missing rows and keep whatever UI-created/edited data exists. With the flag, they perform full wipe-and-reseed. This was added because the previous unconditional drift-recovery branches were silently deleting requisitions, candidates, and the CAND-002 profile on every restart whenever a column was added or row counts dipped, making UI edits appear to "revert."

To force a clean reseed locally: `SEED_RESET=1 pnpm run dev` (or set `SEED_RESET=1` on the workflow once, then unset).

## API Routes (`/api/*`)

- `/healthz`, `/health`
- `/requisitions` (CRUD), `/candidates` (CRUD + bulk + sub-resources timeline/documents/offers/communications/tasks)
- `/confidential-candidates` (CRUD + `/by-requisition/:id`)
- `/seed-data` (POST), `/foundation-objects` (GET), `/templates` (CRUD)
- `/ai/job-posting-assist`, `/ai/parse-requisition`, `/ai/ava/*`

## React `data-testid` Rules (mandatory)

Every React component I create or modify must add `data-testid` attributes to all meaningful elements. Never omit, even for placeholder or static content.

**Naming:** `{component-name}__{element-description}` in kebab-case (e.g. `personal-view__submit-button`, `jobs-view__search-input`).

**Required on:**
- All `<button>` and clickable elements
- All `<input>`, `<select>`, `<textarea>` form fields
- All `<a>` links and `<form>` elements
- Navigation containers (`<nav>`, menu wrappers)
- Modal/dialog wrappers and their close buttons
- List containers (`<ul>`, `<ol>`) and individual `<li>` items (append index: `jobs-list__item-0`)
- Key section wrappers (`<section>`, region `<div>`s)
- Loading spinners / skeleton loaders
- Error and success message containers
- `<table>`, `<tr>`, `<th>`
- Tabs, accordion triggers and their panels
- Any conditionally rendered elements

**Uniqueness:**
- No two elements in the same component may share an id.
- For mapped/repeated elements, append the item's unique id or index: `{component}__{element}-{id}`.
- For nested child components, parent passes its prefix down via a `testIdPrefix` prop to avoid cross-component collisions.

## Frontend Styling Rules

1. **MUI components only** — no Tailwind, no MUI ThemeProvider.
2. **CSS variables only** from `iqor_tokens_V1.5.css` — **semantic tokens only**, never raw palette scales.
   - Text colors: `var(--text-primary-main)`, `var(--text-neutral-main)`, `var(--text-disabled)`, etc.
   - Backgrounds: `var(--background-paper-main)`, `var(--background-neutral-subtle)`, `var(--background-success-soft)`, etc.
   - Borders: `var(--border-neutral-soft)`, `var(--border-primary-subtle)`, `var(--border-disabled)`, etc.
   - Icons: `var(--icon-primary-main)`, `var(--icon-neutral-main)`, `var(--icon-disabled)`, etc.
   - Actions: `var(--action-primary-hovered)`, `var(--action-disabled)`, etc.
   - Shadows: `var(--shadow-1)` through `var(--shadow-5)`.
   - **NEVER** use raw palette tokens (e.g. `--navy-500`, `--grey-200`, `--blue-600`) directly in components.
   - **Match token family to role**: text color → `--text-*`, background → `--background-*`, border → `--border-*`, icon → `--icon-*`.
3. **SVG icons as URL strings** — `import iconUrl from "@/assets/icons/Foo.svg?url"` rendered via `mask-image` Box.
4. **Typography via `.font-style-*` classes**, not MUI `variant`.
5. **Spacing**: use standard tokens `--spacing-2`, `--spacing-4`, `--spacing-8`, `--spacing-10`, `--spacing-12`, etc. No custom values like `--spacing-3`, `--spacing-5`, `--spacing-6`.
6. **Popovers / Menus (iQor design system)**: All popovers (MUI `Menu`, `Popover`, dropdown lists, etc.) must:
   - Add inner padding on the popover paper (e.g. `padding: 'var(--spacing-4)'`).
   - Give list items / menu items a border radius (e.g. `borderRadius: 'var(--border-radius-8)'`).
   - Use `var(--action-primary-hovered)` for the list item hover (and focus-visible) background.

## Recruiting Pages

- **Navigation**: state-based via `selectedPage` in `BasicLayout` (no react-router).
- **API base**: relative `/api/*` (same-origin in dev and prod).
- **Main pages**: `client/src/pages/recruiting/requisitions/Requisitions.tsx`, `NewRequisitionPage.tsx`, `RequisitionDetail.tsx`.
- **Full-page editors (use `EditLayout`)**: `RequisitionDetail` (exports `RequisitionDetailView`), `JobPostingEditor`, `AssignCandidate` (exports `AssignCandidateView`).
- **Modals**: `ApprovalsDetailModal`, `CloseRequisitionModal`, `JobPostingModal`, `JobDetailsModal`, `ConfidentialRequisitionModal` — all use `{ open, onClose, requisition }`.
- **Shared**: `client/src/components/DataTable.tsx`.
- **Candidates List status mapping (Confidential / Contingent Worker)**: The "View Candidates" list maps candidate `status` to one of three display chips — `Profile Created`, `PreHire Validation Completed`, `Hired` — and a matching sub-status chip. Per the user story, the middle state's sub-status text is the literal string `PreHire Validation Completed` (same text in both chips). Seeds in `server/seed/seedConfidentialCandidates.ts` and `server/seed/seedCandidates.ts` (`applyContingentStatusExamples` + `seedExtraContingentExamples` for req 56017) guarantee every Confidential (56009, 56010, 56016) and Contingent Worker (56011, 56012, 56017) requisition surfaces one candidate per chip without touching any `New Hire`-stage candidate (so the Tracker's `Hired` column count stays stable).
- **Requisitions header — Clear Filters button (KEEP)**: A "Clear Filters" `IqorSecondaryButton` (with `CloseIcon`) is rendered next to the records count in `Requisitions.tsx` whenever `hasExternalFilters` is true. It resets `quickSearch`, `widgetFilters`, `inlineStatus`, `inlineJobTitles`, `inlinePostingStatus`, `inlineFromDate`, `inlineToDate`, and `page`. Per user preference, do not remove this button.

## Database Conventions (post-audit)

The DB layer was hardened in a Phase A+B+C audit. Key rules going forward:

- **Soft delete**: `candidates`, `requisitions`, and `job_postings` all carry a nullable `deleted_at` timestamp. The corresponding `Storage.delete(id)` methods soft-delete (set `deleted_at = now()`); use `Storage.forceDelete(id)` only when you need a real `DELETE`. All `getAll`/`getById`/`getByX` storage methods filter `deleted_at IS NULL` automatically.
- **Foreign keys**: `candidate_*.candidate_id → candidates.id` (CASCADE on delete), `candidates.requisition_id → requisitions.requisition_id` (RESTRICT — note the FK targets the unique business key, not the UUID PK), `job_postings.requisition_id → requisitions.id` (CASCADE). Don't insert candidate-related rows without a real candidate, and don't write candidates pointing at a non-existent `requisition_id`.
- **Indexes**: 19 indexes cover all FK columns plus hot filter columns (`status`, `posting_status`, `object_type`, `(object_type, parent_code)`, `current_job_title`, `deleted_at`, etc). When you add a new column you'll filter or join on, add an index for it in `lib/db/src/schema/index.ts` and re-push.
- **Updated_at trigger**: `set_updated_at()` fires `BEFORE UPDATE` on `requisitions`, `candidates`, `job_postings`, `foundation_objects`. Application code can still set `updatedAt` explicitly, but the trigger guarantees correctness if a code path forgets. Triggers are (re)installed idempotently on every server boot via `applyDbExtras()` in `lib/db/src/index.ts`.
- **Counts**: never `select * then .length`. Use `db.select({ c: sql<number>`count(*)::int` })` — the storage layer's `count()` methods already do this.
- **Multi-step writes**: use `withTransaction(async (tx) => { ... })` from `server/storage.ts` (re-export of `db.transaction`). The bulk-reject and bulk-update-status candidate routes are the canonical examples.
- **Pool config**: `lib/db/src/index.ts` reads `PGPOOL_MAX` (default 10), `PGPOOL_IDLE_MS` (30s), `PGPOOL_CONN_MS` (5s), and `PGSSL` (defaults to on in production). It also installs SIGTERM/SIGINT handlers that drain the pool on shutdown.
- **Known timestamp inconsistency**: `candidate_documents.uploaded_at` and `candidate_communications.sent_at` were not renamed to `created_at` because the JSON keys are surfaced to the frontend. Treat these as `created_at` semantically; document in the API response if you ever rename.
- **Migrations**: still using `drizzle-kit push` (schema-first). For destructive schema changes, snapshot `db-docs/DML.sql` first.

## Data Dictionary (`db-docs/`)

Two SQL files in `db-docs/` document the database schema and sample data for stakeholder review without needing live database access:

- `db-docs/schema_tables.sql` — `CREATE TABLE` statements for every table with column types, nullability, defaults, primary keys, unique constraints, and foreign keys.
- `db-docs/DML.sql` — `INSERT INTO` statements for current data (max 100 rows per table, ordered by primary key for stable diffs).

**Regenerate after any schema change:**

```bash
pnpm --filter @workspace/scripts run db:dump
```

The script lives at `scripts/src/generateDataDictionary.ts`. Re-run it and commit the updated files whenever `lib/db/src/schema/index.ts` is modified or new tables are added via `pnpm --filter @workspace/db run push`.

## Deployment Note

`.replit` has been manually configured and is correct. **Do not modify it.**

Current working configuration:
- Port mapping: `localPort = 5000` → `externalPort = 80` (webview/preview)
- `[deployment]` block has correct `build` and `run` commands
- `Start application` workflow runs `PORT=5000 pnpm run dev` and waits for port 5000
- HMR is enabled and its WebSocket is attached to the Express HTTP server (`hmr: { server: httpServer }` in `server/index.ts`), so it shares `$PORT` and works through Replit's proxy. Do not set `hmr: false` in `vite.config.ts` — that leaves the injected Vite client throwing unhandled "WebSocket closed without opened" rejections, which trip the runtime-error overlay.

The dev workflow and root scripts match the monolithic layout and are working correctly.

### Production schema migrations (read this before shipping a schema change)

The production database schema is **only** changed by Replit's Publish flow. When you click Publish, Replit diffs the dev DB against prod, prompts you in the Publish UI to confirm any renames, and applies the resulting SQL to prod as part of the publish.

- After editing `lib/db/src/schema/index.ts`, run `pnpm --filter @workspace/db run push` to apply it to **dev** and verify locally.
- Then **re-publish** so the new columns/tables land in prod. Renames will show a confirmation prompt — don't skip it or the column gets dropped + re-added (data loss).
- Never run `drizzle-kit push` against the production `DATABASE_URL`, never add `db:push` to the deployment build, and never add startup-time DDL to "self-heal" prod. The supported answer is re-publish.

### Startup drift check (`assertCriticalColumns`)

`lib/db/src/index.ts` exports `assertCriticalColumns()`, called once at startup from `server/index.ts` (before `app.listen`). It runs a read-only `information_schema.columns` query for a small allowlist of must-exist columns covering the recently-added candidate columns (`domain_id`, `vendor`, `is_confidential`, `deleted_at`), requisitions columns (`deleted_at`, `approval_interactions`, `job_posting_history`, `nesting_start_date`, `nesting_end_date`), and job_postings columns (`deleted_at`, `is_remote`) — i.e. columns Drizzle `select()` calls on hot read paths (candidates list, requisitions list, boot seeds) reference and that would otherwise cause silent 500s if missing in prod. In production a missing column throws and crashes the boot with a clear "re-publish" message, so deployment health surfaces drift instead of every `/api/candidates` (or `/api/requisitions`) request silently 500-ing. In development it only warns. When you add a new column the app cannot run without, append it to `CRITICAL_COLUMNS`. **The fix when this check trips is always re-publish from the Replit UI** — never run `drizzle-kit push` against the production `DATABASE_URL`, and never add startup-time DDL to self-heal prod.
