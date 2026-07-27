# `data-testid` Status Report

**Audience:** developers writing tests, doing QA automation, or reviewing component testability
**Scope:** `client/src/**/*.tsx`
**Rule source:** `replit.md` → "React `data-testid` Rules (mandatory)"
**Last sweep:** retroactive backfill across the entire app, dispatched as 11 parallel batches.

---

## 1. Headline numbers

| Metric | Before sweep | After sweep |
|---|---|---|
| `.tsx` files in scope | 43 | 43 |
| Files with at least one `data-testid` | 14 (33 %) | **39 (91 %)** |
| Total `data-testid` occurrences | 47 | **1,103** |
| Net new ids added | — | **~1,056** |

Project typecheck after the sweep: clean. The two pre-existing TypeScript errors in `Requisitions.tsx` (`jobPostingEndDate` field, stray `className` prop on `EditLayout`) were already there and were not introduced by this work.

---

## 2. Naming convention enforced

```
data-testid="{component-name}__{element-description}"
```

- `{component-name}` is the file's basename in kebab-case. `RequisitionDetail.tsx` → `requisition-detail`. `JobPostingEditor.tsx` → `job-posting-editor`.
- `{element-description}` is a short kebab-case label of the element's purpose: `submit-button`, `email-input`, `status-select`, `header-row`, `tab-overview`, `close-icon`.
- Mapped/repeated elements append the row's stable id when one exists, otherwise the index: `requisitions__row-{requisitionId}`, `candidate-portal__document-row-{doc.id}`, `new-requisition-page__example-prompt-chip-{idx}`.
- Nested children that are mapped receive a `testIdPrefix` from the parent so child ids carry the row context, avoiding collisions across rows.

Existing test ids that already followed this convention were preserved unchanged so any tests already referencing them keep passing.

---

## 3. Coverage by file (descending)

| File | Test ids |
|---|---:|
| `pages/recruiting/talent-pipeline/CandidateDetailPanel.tsx` | 175 |
| `pages/recruiting/talent-pipeline/TalentPipeline.tsx` | 104 |
| `pages/recruiting/talent-pipeline/CandidatePortal.tsx` | 98 |
| `pages/recruiting/talent-pipeline/CandidatePrehirePage.tsx` | 69 |
| `pages/recruiting/talent-pipeline/PreOnboarding.tsx` | 62 |
| `pages/recruiting/requisitions/AssignCandidate.tsx` | 57 |
| `pages/recruiting/talent-pipeline/CandidateDetailView.tsx` | 49 |
| `pages/recruiting/talent-pipeline/OfferCalculatorModal.tsx` | 48 |
| `pages/recruiting/requisitions/Requisitions.tsx` | 40 |
| `pages/recruiting/requisitions/RequisitionDetail.tsx` | 39 |
| `pages/recruiting/requisitions/ConfidentialRequisitionModal.tsx` | 35 |
| `pages/recruiting/talent-pipeline/PersonalInformation.tsx` | 28 |
| `pages/recruiting/requisitions/ApprovalsDetailModal.tsx` | 28 |
| `components/RequisitionWidget.tsx` | 27 |
| `pages/recruiting/requisitions/JobPostingEditor.tsx` | 25 |
| `pages/recruiting/requisitions/NewRequisitionPage.tsx` | 21 |
| `pages/recruiting/talent-pipeline/CreateLegalOfferModal.tsx` | 20 |
| `components/layout/EditLayout.tsx` | 18 |
| `pages/recruiting/requisitions/JobPostingModal.tsx` | 15 |
| `components/RequisitionsFilterWidget.tsx` | 15 |
| `components/DataTable.tsx` | 14 |
| `pages/recruiting/requisitions/JobDetailsModal.tsx` | 12 |
| `pages/recruiting/talent-pipeline/ChangePassword.tsx` | 11 |
| `pages/recruiting/requisitions/CloseRequisitionModal.tsx` | 11 |
| `pages/recruiting/requisitions/JobPostingPublishedModal.tsx` | 9 |
| `pages/recruiting/talent-pipeline/VerbalOfferPreviewModal.tsx` | 8 |
| `components/layout/TopAppBar.tsx` | 8 |
| `pages/employeeSignature/SignaturePadComponent.tsx` | 7 |
| `components/layout/SideNav.tsx` | 7 |
| `components/SingleDatePicker.tsx` | 6 |
| `components/IqorModal.tsx` | 6 |
| `components/FilterPopover.tsx` | 6 |
| `components/PageBreadcrumb.tsx` | 5 |
| `components/TabContainer.tsx` | 4 |
| `components/layout/BasicLayout.tsx` | 4 |
| `components/DateRangePicker.tsx` | 4 |
| `components/layout/MainContainer.tsx` | 3 |
| `components/layout/AppLauncher.tsx` | 3 |
| `components/RecruiterAssistant.tsx` | 2 |

**Total: 1,103 across 39 files.**

---

## 4. Files intentionally NOT covered

These four files have no `data-testid` attributes — by design, because they render no meaningful UI of their own:

| File | Why |
|---|---|
| `client/src/main.tsx` | Entry point. Just providers. |
| `client/src/App.tsx` | Wraps `BasicLayout` in `ThemeProvider` / `LocalizationProvider`. No DOM of its own. |
| `client/src/components/PortalAssistant.tsx` | Renders an empty `<Box />` placeholder. |
| `client/src/context/NotificationContext.tsx` | Renders only a Context Provider. |

If meaningful UI is added to any of these in the future, the rule applies and ids must be added then.

---

## 5. Conventions used by element type

| Element | Pattern | Example |
|---|---|---|
| Buttons (any clickable) | `__{name}-button` | `requisition-detail__submit-button` |
| Icon buttons | `__{name}-icon-button` or `__{name}-button` | `requisitions__view-approvals-button` |
| Text inputs | `__{field}-input` | `change-password__current-password-input` |
| Select inputs | `__{field}-select` | `talent-pipeline__status-select` |
| Select options (mapped) | `__{field}-option-{value}` | `job-posting-editor__position-type-option-{type}` |
| Date pickers | `__date-{field}` | `requisition-detail__date-targetHireDate` |
| Modals / dialogs | `__{name}-modal` (root) + `__{name}-modal-close-button` | `talent-pipeline__email-modal`, `talent-pipeline__email-modal-close-button` |
| Tables | `__{name}-table`, rows `__row-{id}`, headers `__th-{col}` | `candidate-portal__applications-table`, `__applications-row-{app.id}` |
| Tabs | `__tab-{slug}` and tab panels `__tab-panel-{slug}` | `talent-pipeline__tab-overview` |
| Alerts / snackbars | `__{name}-alert`, `__{name}-snackbar` | `assign-candidate__success-alert` |
| Spinners / loaders | `__{name}-spinner` or `__loading-state` | `candidate-portal__loading-spinner` |
| Section wrappers | `__{region}` | `candidate-portal__dashboard`, `__applications-section` |
| Mapped list items | `__{thing}-item-{id}` (or `-{idx}` if no stable id) | `candidate-portal__task-item-{task.id}` |

---

## 6. Notes for test authors

1. **Prefer `data-testid` over CSS selectors or text matching.** Both for stability and because text labels move around between sprints.
2. **For mapped rows, use the stable id.** `requisitions__row-56003` will survive reordering and pagination changes; an index-based selector won't.
3. **For child components inside a mapped row**, the parent passes `testIdPrefix` so child ids inherit the row context. Example: a row at index 3 with id `56003` rendering a `RowSummary` child gives that child's button id `requisition-widget__row-56003__expand-button`. When writing a test, use the full prefixed path.
4. **`DataTable.tsx` keeps its own pre-existing `testId`-prop pattern** (`testId={someId}` on each cell, generating `${testId}-...` ids). It was not rewritten because tests may already depend on it.
5. **Some MUI components forward `data-testid` to a wrapper, not the inner DOM element you may want to click.** Most of the ids here go on the MUI root, which is what tests need (e.g. for `<Dialog>`, the root paper). For `<TextField>` we put the id on the `TextField`; if you need the inner `<input>`, use `getByTestId('foo-input').querySelector('input')` or pass `inputProps={{ 'data-testid': 'foo-input-inner' }}` in the component when adding tests there.

---

## 7. Going forward

The rule lives in `replit.md` and applies to any new component or modification. Reviewers should reject PRs that add UI without ids on the elements listed in the rule:

- All `<button>` and clickable elements
- All form fields (`<input>`, `<select>`, `<textarea>`, MUI equivalents)
- All `<a>` links and `<form>` elements
- Navigation containers, modals + their close buttons
- Lists (`<ul>`, `<ol>`) and individual mapped items (with id or index)
- Section/region wrappers
- Loading spinners / skeletons
- Error and success message containers
- Tables, rows, header cells
- Tabs, accordion triggers and their panels
- Any conditionally rendered element

---

## 8. How the numbers were measured

To regenerate this report:

```bash
# Per-file counts
rg -c "data-testid" client/src -g "*.tsx" | sort -t: -k2 -n -r

# Total occurrences
rg -c "data-testid" client/src -g "*.tsx" --no-filename | awk '{s+=$1} END{print s}'

# Files with no testids
comm -23 \
  <(find client/src -name "*.tsx" | sort) \
  <(rg -l "data-testid" client/src -g "*.tsx" | sort)

# App typecheck
pnpm exec tsc -p tsconfig.app.json --noEmit
```
