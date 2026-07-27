# Requisition Creation Form — Dropdown Fields & Data

Source component: `client/src/pages/recruiting/requisitions/RequisitionDetail.tsx`

This document lists every dropdown (and dropdown-like) field in the Create / Edit
Requisition form, the control type used, where its data comes from, and the exact
values shown in each.

There are two kinds of dropdowns in this form:

1. **Fixed-option Selects** — MUI `Select` whose options come from a DB lookup
   (`foundation_objects` via `useLookup('<type>')`) or a code constant. Values are
   the same for every requisition.
2. **Foundation Autocompletes** — searchable `Autocomplete` whose options are
   DB-driven and **cascade** (each one filters by the value picked in a parent
   field). The lists are data-dependent, so the values below describe the source
   rather than a fixed enumeration.

---

## 1. Fixed-option Select dropdowns

### Status
- **Control:** `Select`
- **Data source:** `useLookup('requisition_status')`
- **Options:** `Cancelled`, `Closed`, `Rejected`, `Open`, `Pending Approval`
- **Note:** On a brand-new requisition this field is shown disabled with the value
  `Pending Approval`. The editable Select appears only for existing requisitions.

### Requisition Type *(required)*
- **Control:** `Select`
- **Data source:** `REQUISITION_TYPES` constant (`requisitionConstants.ts`)
- **Options:**
  - `Attrition Replacement`
  - `Attrition Replacement - Urgent`
  - `Career Advancement Replacement`
  - `Career Advancement - Urgent`
  - `Growth- Ramp`
  - `Growth- Urgent`
  - `Other - Urgent`
  - `Prior Recruiting Deficit`

### SLA Request
- **Control:** `Select`
- **Data source:** `useLookup('sla_target')` (codes)
- **Options (displayed):** `30 days`, `60 days`, `90 days`
- **Stored value:** the numeric code (`30`, `60`, `90`); the ` days` suffix is
  display-only.

### Employee Class *(required)*
- **Control:** `Select`
- **Data source:** `useLookup('employee_class')`
- **Full option set:** `Employee`, `Intern`, `Temporary/Seasonal`, `Contingent`
- **Filtering by requisition category:**
  - **Contingent Worker** requisitions → only `Contingent`
  - **All other** requisitions → `Employee`, `Intern`, `Temporary/Seasonal`

### Tier
- **Control:** `Select`
- **Data source:** static inline options
- **Options:** `Tier 0`, `Tier 1`, `Tier 2`, `Tier 3`

### Work Shift *(required)*
- **Control:** `Select`
- **Data source:** `useLookup('work_shift')`
- **Options:** `Day Shift`, `Evening Shift`, `Mid Shift`, `Overnight Shift`,
  `Weekend Shift`

### Language Requirements *(required)*
- **Control:** `Select`
- **Data source:** `useLookup('language_requirement')`
- **Options:** `English`, `French`, `French/English`, `Other`, `Polish`,
  `Spanish`, `Spanish/English`

---

## 2. Foundation Autocomplete dropdowns (DB-driven, cascading)

All of these read from `foundation_objects` and present a searchable list. Several
are **dependent** — they stay disabled (with a "Select X first" placeholder) until
their parent field has a value, then filter their options by the parent's code.

### Job Title *(required)*
- **Control:** free-solo `Autocomplete` (you can pick an existing title or type a new one)
- **Data source:** `job_title` foundation objects, filtered by the requisition's
  category (`Agent/Hourly` → `agent_hourly`, `Exempt/Salaried` → `exempt_salaried`,
  `Contingent Worker` → `contingent_worker`)

### Work Location *(required)*
- **Control:** `Autocomplete`
- **Data source:** `work_location` foundation objects (`workLocations`)
- **Drives:** Legal Entity, Cost Center, and salary currency/range (geo pay)

### Legal Entity
- **Control:** `Autocomplete` (disabled — auto-filled)
- **Data source:** derived from the selected **Work Location**
  (`getLegalEntitiesForLocation`); falls back to all legal entities when no
  location is chosen
- **Placeholder:** `Auto-filled from Work Location`

### Vertical *(required)*
- **Control:** `Autocomplete`
- **Data source:** filtered by the selected **Legal Entity**
  (`getVerticalsForLegalEntity`)
- **Disabled until:** a Legal Entity exists (placeholder `Select Legal Entity first`)

### Profit Center *(required)*
- **Control:** `Autocomplete` (with an info tooltip about raising a SupportHub
  ticket if the value is missing)
- **Data source:** filtered by the selected **Vertical**
  (`getProfitCentersForVertical`)
- **Disabled until:** a Vertical exists (placeholder `Select Vertical first`)

### Profit Center Client
- **Control:** read-only `TextField` (not a dropdown)
- **Data source:** auto-derived from the selected Profit Center
  (`getClientForProfitCenter`)
- **Placeholder:** `Auto-filled from Profit Center`

### Functional Area *(required)*
- **Control:** `Autocomplete`
- **Data source:** `functionalAreas` foundation objects

### Functional Sub Area *(required)*
- **Control:** `Autocomplete`
- **Data source:** `functionalSubAreas` filtered by the selected **Functional Area**
  (`fsa.parentCode === functionalArea`)
- **Disabled until:** a Functional Area exists (placeholder `Select Functional Area first`)

### Cost Center *(required)*
- **Control:** `Autocomplete` (with the same SupportHub info tooltip)
- **Data source:** `costCenters` filtered by **both** the selected Profit Center
  (`parentCode`) **and** Work Location (`metadata.workLocationCode`)
- **Disabled until:** both Work Location and Profit Center exist (placeholder
  `Select Work Location and Profit Center first`)

### Hiring Manager *(required)*
- **Control:** free-solo people `Autocomplete`
- **Data source:** people directory (type or pick a hiring manager)

### Trainer
- **Control:** people `Autocomplete`
- **Data source:** people directory

### Requisition Owner
- **Control:** people `Autocomplete`
- **Data source:** people directory

---

## Related fields that look like dropdowns but are not

- **Competency Indicator** — disabled `TextField`, auto-derived (not selectable).
  Underlying lookup `competency_indicator`: `Leading Department (LD)`,
  `Leading One Self (LO)`, `Leading Team (LT)`, `Leading Vision (LV)`,
  `Not Applicable (NA)`, `Leading Upper Team (UPS)`.
- **Target Hire Date**, **Created Date**, **Final Approval Date**, **Close Date**,
  **Last Updated Date**, **Training/Nesting Start & End** — date pickers, not dropdowns.
- **Targeted / Minimum / Mid-Point / Maximum Salary** — numeric inputs (with a
  currency adornment driven by the Work Location's country).

---

## Cascade summary

```
Work Location ──▶ Legal Entity ──▶ Vertical ──▶ Profit Center ──▶ Profit Center Client
      │                                              │
      └───────────────┬──────────────────────────────┘
                      ▼
                 Cost Center

Functional Area ──▶ Functional Sub Area

Requisition Category (Agent/Hourly | Exempt/Salaried | Contingent Worker)
      ├──▶ filters Job Title options
      └──▶ filters Employee Class options
```
