# Azure DevOps User Stories — iQor Talent App

Six user stories covering: Admin Menu, Offer Letter Management, Salary Calculator, Generate Verbal Offer, Generate Legal Offer, and PreHire Validation. Each story includes field mapping, flows, acceptance criteria, and design-system requirements.

---

## Shared Design System Requirements (applies to ALL stories)

These acceptance criteria apply to every story below:

- **Components**: MUI components only (no Tailwind, no MUI ThemeProvider). Base styles come from `iqor_tokens_V1.5.css` + `StyledEngineProvider injectFirst`.
- **Tokens**: Semantic CSS variables only — never raw palette scales.
  - Text: `--text-primary-main`, `--text-neutral-main`, `--text-disabled`, `--text-softer` (on dark), etc.
  - Backgrounds: `--background-paper-main`, `--background-neutral-subtle`, `--background-primary-main` (navy), `--background-success-soft`, etc.
  - Borders: `--border-neutral-soft`, `--border-primary-subtle`; Icons: `--icon-primary-main`, etc.
  - Shadows: `--shadow-1` … `--shadow-5`. Spacing: standard tokens (`--spacing-4`, `--spacing-8`, `--spacing-12`, `--spacing-16`, `--spacing-20`, `--spacing-24`…).
- **Typography**: `.font-style-*` utility classes, not MUI `variant`.
- **Icons**: monochrome SVGs imported as URL (`?url`) rendered via CSS `mask-image` so they can be recolored with `--icon-*` tokens.
- **Popovers/Menus**: inner padding `--spacing-4` on the paper, list items with `--border-radius-8`, hover/focus background `--action-primary-hovered`.
- **Section headers ("navy band")**: card section headers use `--background-primary-main` background with `--text-softer` title (helper text at ~72% opacity) — consistent across Salary Calculator GEO tabs and other parameterization cards.
- **Buttons**: canonical `IqorPrimaryButton` / `IqorSecondaryButton` / `IqorDangerButton`; modals use `IqorModal` with `{ open, onClose }` contract.
- **Testability**: every meaningful element carries a `data-testid` following `{component-name}__{element-description}` in kebab-case; repeated items append the item id/index; child components receive a `testIdPrefix`.

---

## User Story 1 — Admin Menu

**Title:** Admin Menu — tabbed administration hub

**As an** HR administrator,
**I want** a single Admin page with tabs for each administration module,
**so that** I can manage offer letters, salary calculator parameters, and future configuration areas from one place.

### Description
The Admin page (`AdminPage`) is a vertical layout with a scrollable horizontal MUI `Tabs` bar. Navigation is state-driven (no router). Tabs:

| Tab | State | Renders |
|---|---|---|
| TRIP Payment Details | Placeholder | Coming-soon panel |
| TRIP Award Plans | Placeholder | Coming-soon panel |
| Termination Rehire Eligibility | Placeholder | Coming-soon panel |
| Offer Letters | Active | Offer Letters list (Story 2) |
| Salary Calculator | Active | Salary Calculator config (Story 3) |

### Flows
1. User opens Admin from the main navigation (state-based `selectedPage`).
2. Default tab renders; clicking a tab swaps the panel without a page reload.
3. Active tab is visually indicated per design system (primary underline/indicator, `--text-primary-main`).

### Acceptance Criteria
- [ ] Tab bar is horizontally scrollable when tabs overflow.
- [ ] Placeholder tabs render an empty state (icon + message) using neutral tokens.
- [ ] Offer Letters and Salary Calculator tabs render their functional modules.
- [ ] Tab switching preserves unsaved state warnings where applicable (Salary Calculator dirty check).
- [ ] All shared design-system criteria above.

---

## User Story 2 — Offer Letter Management (Admin > Offer Letters)

**Title:** Offer Letter template management (list + WYSIWYG editor)

**As an** HR administrator,
**I want** to create, edit, duplicate, export, and deactivate offer letter templates with dynamic tokens and fillable input controls,
**so that** recruiters generate consistent Verbal and Legal offer letters synced with candidate data.

### Description
Two surfaces: the **Offer Letters list** and a full-screen **Letter Template Editor** (Froala WYSIWYG). Backing store: `letter_templates` table via `/api/letter-templates`.

### List page — columns & actions

| Column | Content |
|---|---|
| Template Name | text |
| Country | full country label (e.g. "Philippines" for PHL) |
| Letter Type | `Legal Offer` \| `Verbal Offer` |
| Status | chip: Active (success tokens) / Inactive (error tokens) |
| Created / Updated Date | `MMM D, YYYY` |
| Actions | Duplicate, Download HTML, Edit |

- **Search** filters by name, country code/label, letter type, status (real-time).
- **Sortable** columns: Name, Country, Letter Type, Status, Created, Updated.
- **Export** downloads CSV of the filtered rows.
- **Create Letter Template** opens the editor in create mode.

### Editor — field mapping

| Field | Type | Options / Validation | Required |
|---|---|---|---|
| Template Name | Text | non-empty | Yes |
| Letter Type | Select | Legal Offer, Verbal Offer | Yes |
| Country | Select | All, AUS, CAN, COL, EGY, HKG, IND, MEX, PAN, PHL, POL, TTO, USA | Yes |
| Status | Select/Toggle | Active, Inactive | Yes |
| Content | Froala WYSIWYG | HTML with token spans | Yes |

- **HR Tokens panel**: searchable, categorized token list (Dates, Job & Company, Compensation…). Insertion renders a non-editable `<span class="v4-token" data-token-key="KEY">{{KEY}}</span>`.
- **Input Controls panel**: insert fillable components — Text Input, Text Area, Date Picker, Dropdown, Radio, Checkbox, Signature, Signature Image, Matrix/Table, File Upload. Each component opens a configuration dialog with: Label (text), Required (checkbox), Render Mode (Fillable / Merge Only / Hidden), plus type-specific fields (options list; matrix rows/columns; file types PDF/DOCX/JPG/PNG/XLSX + max size MB; signature image upload).

### API flows
| Flow | Endpoint |
|---|---|
| List | `GET /api/letter-templates` |
| Create | `POST /api/letter-templates` `{name, letterType, country, status, content}` |
| Edit / (de)activate | `PUT /api/letter-templates/:id` |
| Duplicate | `POST /api/letter-templates/:id/duplicate` |
| Delete | `DELETE /api/letter-templates/:id` |
| Get one | `GET /api/letter-templates/:id` |

### Acceptance Criteria
- [ ] Only templates with `status='Active'` are offered to recruiters in Talent Pipeline flows (Stories 4 & 5).
- [ ] Tokens inserted in content are replaced at generation time by the token engine (strip highlighting → replace tokens → conditional blocks).
- [ ] Duplicate creates a new template with copied content and returns to the list.
- [ ] Download produces a standalone `.html` file of the template.
- [ ] All shared design-system criteria above.

---

## User Story 3 — Salary Calculator Configuration (Admin > Salary Calculator)

**Title:** Per-GEO salary calculator parameterization

**As an** HR administrator,
**I want** to configure the salary calculation engine parameters per country (GEO),
**so that** recruiter-facing offer calculators use governed, up-to-date values.

### Description
GEO tabs, each an independent engine stored in `salary_calculator_config` (`geoCode` PK, JSONB `config`, `engineType`, audit columns):

| GEO | Engine | Badge |
|---|---|---|
| PHL (Philippines) | VERBAL OFFER | PH |
| IND (India) | CTC MODEL | IN |

Every parameterization card uses the **navy band header** (same style/color across all sections and GEOs).

### PHL field mapping

| Section | Field | Type | Validation |
|---|---|---|---|
| Market Segments (per segment: Fresher / Adapter / Shifter / Rehire) | Name, Description | read-only text | — |
| | Default Increase % | numeric text + `%` adornment | percent 0–100, ≤2 decimals |
| | Salary Input Activated | toggle | disables % input & validation when off |
| Time Multipliers | Hours per Day, Days per Month, Days per Year | numeric | positive integer || Allowances (dynamic list) | Name | text | required, non-empty |
| | Amount | numeric | non-negative |
| | Currency | select | PHP, USD |
| | Frequency | select | Monthly, One-time |
| | Row actions | add / remove | "Add Allowance" button in the navy band header (paper background for contrast) |

### IND field mapping

| Navy-band card | Field | Type | Validation |
|---|---|---|---|
| Hours & Salary Structure | Working Hours / Month | numeric (`hrs`) | positive integer |
| | Basic (% of Monthly Base) | numeric (`%`) | percent 0–100 |
| | Adhoc (% of Basic) | numeric (`%`) | percent 0–100 |
| | HRA (% of Basic) | numeric (`%`) | percent 0–100 |
| Provident Fund | PF Contribution Rate | numeric (`%`) | percent 0–100 |
| | PF Threshold | numeric (₹) | non-negative |
| ESIC | Gross Threshold | numeric (₹) | non-negative |
| | Employee Rate / Employer Rate | numeric (`%`) | percent 0–100 |
| Gratuity & Statutory Bonus | Gratuity Rate, Statutory Bonus Rate | numeric (`%`) | percent 0–100 |
| | Bonus Cap (Basic) | numeric (₹) | non-negative |
| Insurance | Accidental Insurance Monthly, Term Insurance Monthly | numeric (₹/mo) | non-negative |

### Flows
1. **Load**: `GET /api/admin/salary-config/:geo` populates a draft form; a saved snapshot is kept for dirty-checking.
2. **Edit**: field-level validation runs on change; errors render inline via helper text (error tokens).
3. **Save**: "Save Changes" enabled only when dirty and valid → draft (strings) converted to numeric config → `PUT /api/admin/salary-config/:geo` (server re-validates with Zod per GEO, including nested structures and skipping % validation on deactivated PHL segments) → snapshot refreshed from response. Concurrent saves are guarded (request sequence).
4. **Reset to Defaults**: `GET /api/admin/salary-config/:geo/defaults` fills the draft (still requires Save).

### Acceptance Criteria
- [ ] Each GEO tab loads, edits, and saves independently; switching tabs does not lose the other tab's saved state.
- [ ] Invalid values block Save and show inline errors (percent 0–100 with ≤2 decimals, positive integers for time fields, non-negative amounts).
- [ ] Deactivating a PHL segment disables its % input and excludes it from validation.
- [ ] Save is idempotent and reflects server-confirmed values; stale responses from an earlier save never overwrite a newer one.
- [ ] All parameterization section headers use the identical navy band style.
- [ ] All shared design-system criteria above.

---

## User Story 4 — Generate Verbal Offer (Talent Pipeline)

**Title:** Verbal Offer generation via Offer Calculator wizard

**As a** recruiter,
**I want** to calculate a verbal offer for a candidate in the Verbal Offer stage and generate the letter from an active Verbal Offer template,
**so that** the candidate receives an accurate, tokenized verbal offer synced with their data.

### Description
Stage-gated flow: available only for candidates in the **Verbal Offer** stage — via the pipeline action "Generate Verbal Offer (Salary Calculator)" or the **Create Verbal Offer** button in the candidate detail panel's Offers tab (button hidden in all other stages). Opens `OfferCalculatorModal` (2-step wizard) → `VerbalOfferPreviewModal`.

### Step 1 — Offer Calculator field mapping

| Field | Type | Options / Behavior |
|---|---|---|
| Candidate Segment | select | Fresher, Adapter, Shifter, Rehire |
| Previous Hourly Rate | money (₱) | required > 0; increase not applied for Rehire |
| Increase Rate % | numeric | default 10; forced 0 for Rehire |
| Work Location | select | Davao, Clark, Iloilo, Manila, Cebu, Bacolod |
| Account | select | Credit One Bank, T-Mobile, Walmart, PayPal, Amazon |
| Employee Class | select | Agent, Senior Agent, Team Lead, Supervisor |
| WAH / BYOD | checkboxes | drive allowances |

**Calculations** (read-only): New Hourly = prev × (1 + increase%); Daily = hourly × 8; Monthly = hourly × 8 × 22; Yearly = hourly × 8 × 262. Allowances: WAH ₱3,000; BYOD ₱1,800; Rice ₱2,000; Clothing ₱500; Laundry ₱650. Gross Monthly = New Monthly + total non-taxable allowances.

**Validation**: Next disabled until segment, location, account, employee class selected and previous hourly > 0.

### Step 2 — Template selection & summary
- Template list loads **Active** templates with `letterType='Verbal Offer'` from `GET /api/letter-templates`; shows count chip ("N available"), template cards (name, country, category, token count), single-select.
- Empty state directs the admin to Letter Template Management.
- **Offer Summary** panel: Hourly Rate, Monthly Rate, Gross Monthly, Location, Account, Employee Class + WAH/BYOD/segment chips.
- Generate is disabled until a template is selected.

### Preview & letter generation
`VerbalOfferPreviewModal` resolves the selected template (`lt-*` id → `/api/letter-templates/:id`), runs the token pipeline (strip token highlighting → replace tokens → conditional blocks), sanitizes with DOMPurify, and offers **Export PDF** and **Save** (persists salaryData + timeline note).

**Token mapping (candidate/calculator sync):**

| Token | Source |
|---|---|
| TODAY | current date |
| CANDIDATE_FULL_NAME / EMPLOYEEFULLNAME | candidate.fullName |
| CANDIDATE_PROFILE_FIRST_NAME / LAST_NAME | split of fullName |
| CANDIDATE_EMAIL / EMPLOYEEEMAIL | candidate.email |
| CANDIDATE_PHONE / CANDIDATE_ID / DOMAINID | candidate fields |
| JOB_OFFER_JOB_TITLE | salaryData.jobTitle → account → default |
| JOB_OFFER_EMPLOYEE_BASE_SALARY | monthlyRate (→ targetedSalary fallback) |
| JOB_OFFER_HOURLY/DAILY/YEARLY_RATE | calculator outputs |
| JOB_OFFER_PAY_FREQUENCY | salaryData.payrollFrequency → "monthly" |
| JOB_REQUISITION_WORK_LOCATION | calculator work location → candidate.workLocation |
| JOB_REQUISITION_LEGAL_ENTITY | GEO map (e.g. PHL → iQor Philippines Inc.) |
| JOB_OFFER_ACCOUNT / MARKET_SEGMENT / WORK_AT_HOME / BYOD | calculator inputs |
| JOB_OFFER_* allowances | fixed hourly basis × 8 × 22 |
| REQUISITION_OWNER / HIRING_MANAGER / CLIENT | candidate fields |

### Acceptance Criteria
- [ ] "Create Verbal Offer" appears only for candidates in the Verbal Offer stage.
- [ ] Step 2 lists only Active Verbal Offer templates; count chip matches list length.
- [ ] Preview and PDF show the selected candidate's real data and the calculator values (no sample placeholders).
- [ ] Back returns to Step 1 preserving inputs; Save records the offer against the candidate.
- [ ] All shared design-system criteria above.

---

## User Story 5 — Create Legal Offer (Talent Pipeline)

**Title:** Legal Offer creation with approvals and templated letter

**As a** recruiter,
**I want** to create a legal offer for a candidate in the Offer (Legal) stage using an active Legal Offer template,
**so that** a formal, approver-routed offer letter is generated with the candidate's data.

### Description
Stage-gated flow: available only for candidates in the **Offer (Legal)** stage — via the pipeline action "Create Legal Offer" or the **Create Offer** button in the candidate detail panel's Offers tab (hidden in other stages). Opens `CreateLegalOfferModal` → `VerbalOfferPreviewModal` with `offerType='Legal'`.

### Field mapping

| Field | Type | Behavior |
|---|---|---|
| Select template | select | Active templates with `letterType='Legal Offer'` from `/api/letter-templates`; required |
| Payroll Frequency | select | Weekly, Bi-weekly, Semi-monthly, Monthly |
| Targeted Salary | money | prefilled from candidate salary data (default 32,000) |
| Job Title | text | prefilled (default "Customer Service Representative") |
| Target Hire Date | date picker | prefilled from candidate.targetHireDate |
| Rehire | radio Yes/No | maps to isRehire |
| Approvers | multi-select checkboxes | from approvers list; preselected defaults |

### Flow
1. Recruiter selects candidate in Offer (Legal) → Create Legal Offer.
2. Completes form; Generate builds `SalaryData` (payrollFrequency, targetedSalary, jobTitle, targetHireDate, isRehire, approvers) and passes the template id.
3. Preview renders the Legal template with full token sync (same mapping table as Story 4; base salary uses Targeted Salary; hire date and job title come from this form).
4. Export PDF / Save (status transitions per pipeline rules; timeline entry recorded).

### Acceptance Criteria
- [ ] "Create Offer" appears only for candidates in the Offer (Legal) stage.
- [ ] Template dropdown lists only Active Legal Offer templates from Admin > Offer Letters.
- [ ] Generated letter shows candidate name, job title, targeted salary, target hire date, pay frequency, work location, and legal entity from real data.
- [ ] Approver selection is captured with the offer record.
- [ ] All shared design-system criteria above.

---

## User Story 6 — PreHire Validation Form

**Title:** PreHire Validation review, completion, and Domain ID generation

**As a** recruiter/HR validator,
**I want** to review and complete a candidate's full PreHire Validation profile,
**so that** the candidate is issued a unique Domain ID and becomes Ready for Hire.

### Description
Full-page review of the candidate profile with screen modes `create` / `details-read` / `details-edit`. In `details-read`, every input (text, select, toggle, radio, dates, autocomplete, pay rows, upload dropzone, document delete) is disabled or hidden. Floating bottom-right actions: **Edit** and **PreHire Validation Complete** (hidden at terminal statuses `PreHire Validation Completed` / `Hired`). Edit switches to `details-edit` with footer Save / Cancel (Cancel opens Discard dialog).

### Status flow
`Profile Created` → (validation review) → **PreHire Validation Complete** action → `PreHire Validation Completed` → `Ready for Hire` → `Hired`.

Completion calls `POST /api/candidates/:id/prehire-complete` (or `/api/confidential-candidates/:id/prehire-complete`), which:
- Generates a unique **Domain ID**: `iqor.firstname.lastname`, appending `-N` on collision (stored in `candidates.domain_id`, unique nullable).
- Sets status/sub-status to `PreHire Validation Completed`.

### Field mapping (sections)

| Section | Fields |
|---|---|
| Application Summary (read-only) | Name, Client, Target Hire Date, WAH System Check, PreScreen Interview, Status/SubStatus, Req Job Title, Assessments, Application Signature, Work Location, Hiring Manager, Req Owner, Offer Sent/Accepted, Application ID, Job Req ID, Phone, Background Check, PreOnboarding, Email, PreHire Review Status |
| Organization | Country, Legal Entity, Work Location, Functional Area/SubArea, Vertical, Profit Center, Op. Contact Center, Client, Dept Code, Cost Center, Supervisor/Manager |
| Job Information | Hire Date, Event, Event Reason, Job Title, Local Job Title, Pay Grade, Std Weekly Work Hours, iQor FTE, Full-time toggle, Target End Date, Probationary Period End Date, Notice Period, Work Mode, Hybrid (Y/N), Able to be Onsite (Y/N), Email Needed toggle, BYOD (Y/N), Competency Indicator, Loading One Self (Y/N), Trainer |
| Progression & Dates | Training Start/End, Nesting Start/End, Original Hire Date, Acquisition Date |
| Compensation | Pay Group; Recurring Pay table (Code, Amount, Frequency); Non-Recurring (Code, Amount, Payout Date) |
| Personal Information | First/Middle/Last/Second Last Name, Salutation, Suffix, Gender, Marital Status, DOB, Country of Birth, Nationality, Languages, Place of Birth, Mother's Maiden Name |
| Address & Contact | House Number, Street/Village/Subdivision/Barangay, City/Municipality, Province, Zip; National IDs (PAG-IBIG, PHILHEALTH, TIN, SSS); Primary Mobile, Secondary Phone, Personal Email; Emergency Contacts (Name, Relationship, Email, Phone) |
| Onboarding Documents | Document Name, Signed status, View action |

Country-specific field schemas (sections, national ID types, picklists, pay components) are served by `GET /api/candidate-field-schema?country=XXX` for Confidential / Contingent Worker candidates.

### Validation rules
- Hire Date must be ≥ 7 days from today.
- At least one recurring pay component is required.
- Identity/contact required fields (Name, Email, Phone) validated before Save or Complete.

### Acceptance Criteria
- [ ] Read mode disables/hides every input; Edit mode enables them with footer Save/Cancel and a Discard confirmation.
- [ ] PreHire Validation Complete generates a unique Domain ID (collision-safe suffix) and sets the terminal status; floating actions disappear afterwards.
- [ ] Candidates list shows the three display chips: Profile Created / PreHire Validation Completed / Hired (sub-status text for the middle state is the literal "PreHire Validation Completed").
- [ ] Country-specific fields render per the candidate's country schema with picklists in workbook order.
- [ ] All shared design-system criteria above.
