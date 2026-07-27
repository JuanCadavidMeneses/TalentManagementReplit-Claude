# iQor UI Component Gallery

Complete code reference for every reusable UI element in the iQor Talent App.
All components use MUI 7, iQor semantic CSS tokens, and the mask-image SVG icon pattern.

---

## Setup

Every page that uses these components needs these two files imported (already done in `main.tsx`):

```tsx
import 'client/src/styles/iqor_tokens_V1.5.css';
import 'client/src/styles/mui-components.css';
```

And the app root must be wrapped in:

```tsx
import { StyledEngineProvider, CssBaseline } from '@mui/material';

<StyledEngineProvider injectFirst>
  <CssBaseline />
  {children}
</StyledEngineProvider>
```

---

## 1. Pill Search Input

Rounded pill-shaped search bar with a leading search icon.

**Source:** `client/src/pages/recruiting/requisitions/Requisitions.tsx`

```tsx
import { TextField, InputAdornment, Box } from '@mui/material';
import SearchBorderFilledUrl from '@/assets/icons/SearchBorderFilled.svg?url';

const [quickSearch, setQuickSearch] = useState('');

<TextField
  size="small"
  placeholder="Search By Requisition Details"
  value={quickSearch}
  onChange={(e) => { setQuickSearch(e.target.value); setPage(0); }}
  data-testid="requisitions__search-input"
  slotProps={{
    input: {
      startAdornment: (
        <InputAdornment position="start">
          <Box
            component="span"
            sx={{
              display: 'inline-block',
              width: 'var(--spacing-20)',
              height: 'var(--spacing-20)',
              minWidth: 'var(--spacing-20)',
              minHeight: 'var(--spacing-20)',
              flexShrink: 0,
              backgroundColor: 'var(--icon-neutral-main)',
              mask: `url("${SearchBorderFilledUrl}") no-repeat center`,
              maskSize: 'contain',
              WebkitMask: `url("${SearchBorderFilledUrl}") no-repeat center`,
              WebkitMaskSize: 'contain',
            }}
          />
        </InputAdornment>
      ),
      className: 'font-style-9',
    },
  }}
  sx={{
    width: 'var(--spacing-320)',
    '& .MuiOutlinedInput-root': {
      borderRadius: 'var(--border-radius-pill)',
      height: 'var(--spacing-40)',
      backgroundColor: 'transparent',
      border: 'var(--stroke-1) solid var(--border-primary-soft)',
      color: 'var(--text-primary-soft)',
      paddingLeft: 'var(--spacing-12)',
      paddingTop: 'var(--spacing-8)',
      paddingBottom: 'var(--spacing-8)',
      overflow: 'hidden',
      '& fieldset': { border: 'none', borderRadius: 'var(--border-radius-pill)' },
      '&:hover': {
        backgroundColor: 'var(--action-primary-hovered-surface)',
        '& .MuiInputBase-input': { color: 'var(--text-primary-main)' },
      },
      '&.Mui-focused': { borderColor: 'var(--border-primary-soft)' },
      '& .MuiInputBase-input': {
        padding: 0,
        color: 'var(--text-primary-soft)',
        '&::placeholder': { color: 'var(--text-primary-soft)', opacity: 1 },
      },
    },
  }}
/>
```

| Token | Role |
|---|---|
| `var(--border-radius-pill)` | Fully rounded |
| `var(--spacing-320)` | Width (320 px) |
| `var(--spacing-40)` | Height (40 px) |
| `var(--border-primary-soft)` | Border colour |
| `var(--text-primary-soft)` | Text + placeholder |
| `var(--action-primary-hovered-surface)` | Hover background |
| `var(--icon-neutral-main)` | Icon colour |

---

## 2. Form Field Label

External label rendered above any form input. Supports required asterisk and error state.

**Source:** `client/src/styles/shared.ts` → `FormFieldLabel`

```tsx
import { FormFieldLabel } from '@/styles/shared';

<FormFieldLabel text="Job Title" required />
<FormFieldLabel text="Comments" />
<FormFieldLabel text="Email" error />
```

Internally it renders a `Typography` with `className="font-style-9"` and:

```tsx
// normal
sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-2)' }}

// error state
sx={{ color: 'var(--text-error-main)', mb: 'var(--spacing-2)' }}

// required asterisk
<span style={{ color: 'var(--text-error-main)' }}>*</span>
```

---

## 3. Standard Text Field (single-line)

The default form input. Baseline styles (height, padding, border) are applied globally by the MUI theme — no extra `sx` needed for simple fields.

**Source:** `client/src/pages/recruiting/requisitions/RequisitionDetail.tsx`

```tsx
import { TextField } from '@mui/material';
import { FormFieldLabel } from '@/styles/shared';

<FormFieldLabel text="Requisition ID" />
<TextField
  size="small"
  fullWidth
  placeholder="e.g. 12345"
  value={value}
  onChange={(e) => setValue(e.target.value)}
  inputProps={{ className: 'font-style-9' }}
  data-testid="my-component__field-name"
/>
```

Theme defaults (applied automatically via `mui-components.css`):

| Property | Value |
|---|---|
| Height | `var(--spacing-48)` |
| Border radius | `var(--border-radius-8)` |
| Border colour | `var(--border-primary-subtle)` |
| Text | `var(--text-primary-main)` |
| Placeholder | `var(--text-primary-soft)` |
| Focused border | `var(--border-primary-main)` |

---

## 4. Select / Dropdown

Standard select that uses the custom chevron icon and iQor-styled dropdown popover.

**Source:** `client/src/styles/shared.ts` → `formSelectProps`

```tsx
import { TextField, MenuItem } from '@mui/material';
import { FormFieldLabel, FormFieldError, formSelectProps } from '@/styles/shared';

<FormFieldLabel text="Status" required />
<TextField
  select
  size="small"
  fullWidth
  value={value}
  onChange={(e) => setValue(e.target.value)}
  slotProps={{ select: formSelectProps }}
  inputProps={{ className: 'font-style-9' }}
  data-testid="my-component__status-select"
>
  <MenuItem value="" className="font-style-9">Select...</MenuItem>
  <MenuItem value="open" className="font-style-9">Open</MenuItem>
  <MenuItem value="closed" className="font-style-9">Closed</MenuItem>
</TextField>
<FormFieldError message={error} />
```

`formSelectProps` sets:
- Custom chevron `IconComponent` (rotates on open)
- `MenuProps.PaperProps` — `padding: var(--spacing-4)`, `borderRadius: var(--border-radius-16)`, `boxShadow: var(--shadow-2)`, thin custom scrollbar
- Item gap: `var(--spacing-4)` via flex column on `MuiList-root`

---

## 5. Autocomplete

Multi-value or single-value combobox. Uses `formAutocompleteSx` + `formAutocompleteSlotProps` from `shared.ts`.

**Source:** `client/src/styles/shared.ts`

```tsx
import { Autocomplete, TextField } from '@mui/material';
import { FormFieldLabel, formAutocompleteSx, formAutocompleteSlotProps } from '@/styles/shared';

<FormFieldLabel text="Job Titles" />
<Autocomplete
  multiple                      // remove for single-select
  options={options}
  value={selected}
  onChange={(_, val) => setSelected(val)}
  slotProps={formAutocompleteSlotProps}
  renderInput={(params) => (
    <TextField
      {...params}
      size="small"
      placeholder="Search job titles..."
      inputProps={{ ...params.inputProps, className: 'font-style-9' }}
      data-testid="my-component__job-title-autocomplete"
    />
  )}
  sx={formAutocompleteSx}
/>
```

`formAutocompleteSx` sets min-height `var(--spacing-48)`, wraps chips with `rowGap: var(--spacing-4)`.

`formAutocompleteSlotProps` sets:
- Paper: `padding: var(--spacing-4)`, `borderRadius: var(--border-radius-16)`, `boxShadow: var(--shadow-2)`
- Options: `padding: var(--spacing-12)`, `borderRadius: var(--border-radius-8)`, hover `var(--action-primary-hovered)`, selected `var(--action-primary-selected)`
- Chip tags: pill shape `var(--border-radius-pill)`, height `var(--spacing-24)`

---

## 6. Multiline TextField (Textarea)

Vertically expanding textarea. Add `formMultilineFieldSx` to top-align content.

**Source:** `client/src/pages/recruiting/requisitions/RequisitionDetail.tsx`

```tsx
import { TextField } from '@mui/material';
import { FormFieldLabel, formMultilineFieldSx } from '@/styles/shared';

<FormFieldLabel text="Comments" />
<TextField
  multiline
  minRows={3}
  maxRows={6}
  fullWidth
  value={value}
  onChange={(e) => setValue(e.target.value)}
  placeholder="Add a comment..."
  inputProps={{ className: 'font-style-9' }}
  sx={formMultilineFieldSx}
  data-testid="my-component__comments-textarea"
/>
```

`formMultilineFieldSx`:
```ts
{ '& .MuiOutlinedInput-root.MuiInputBase-multiline': { alignItems: 'flex-start' } }
```

---

## 7. Field Error Message

Small red helper text rendered below an invalid field.

**Source:** `client/src/styles/shared.ts` → `FormFieldError`

```tsx
import { FormFieldError } from '@/styles/shared';

<FormFieldError message={errorMessage} />
// renders nothing when message is undefined/empty
```

Internally:
```tsx
<Typography className="font-style-7" sx={{ color: 'var(--text-error-main)', mt: 'var(--spacing-2)' }}>
  {message}
</Typography>
```

---

## 8. Error Border (opt-in)

Apply a red border to any field without using MUI's built-in `error` prop:

**Source:** `client/src/styles/shared.ts` → `formFieldErrorSx`

```tsx
import { formFieldErrorSx } from '@/styles/shared';

<TextField sx={formFieldErrorSx} ... />
```

```ts
{
  '& .MuiOutlinedInput-root .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--border-error-main)' },
  '& .MuiOutlinedInput-root:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--border-error-main)' },
  '& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--border-error-main)' },
}
```

---

## 9. Radio Button

**Source:** `client/src/styles/shared.ts` → `formRadioSx` / `formRadioLabelSx`

```tsx
import { Radio, RadioGroup, FormControlLabel } from '@mui/material';
import { formRadioSx, formRadioLabelSx } from '@/styles/shared';

<RadioGroup value={value} onChange={(e) => setValue(e.target.value)} row>
  <FormControlLabel
    value="yes"
    control={<Radio sx={formRadioSx} />}
    label="Yes"
    sx={formRadioLabelSx}
  />
  <FormControlLabel
    value="no"
    control={<Radio sx={formRadioSx} />}
    label="No"
    sx={formRadioLabelSx}
  />
</RadioGroup>
```

`formRadioSx`: padding `var(--spacing-4)`, checked colour `var(--background-primary-main)`
`formRadioLabelSx`: label text `var(--text-primary-main)`

---

## 10. Checkbox

**Source:** `client/src/styles/shared.ts` → `formCheckboxSx` / `formCheckboxLabelSx`

```tsx
import { Checkbox, FormControlLabel } from '@mui/material';
import { formCheckboxSx, formCheckboxLabelSx } from '@/styles/shared';

<FormControlLabel
  control={<Checkbox sx={formCheckboxSx} checked={checked} onChange={(e) => setChecked(e.target.checked)} />}
  label="I confirm"
  sx={formCheckboxLabelSx}
/>
```

---

## 11. Switch / Toggle

**Source:** `client/src/styles/shared.ts` → `formSwitchSx`

```tsx
import { Switch, FormControlLabel } from '@mui/material';
import { formSwitchSx } from '@/styles/shared';

<FormControlLabel
  control={<Switch checked={on} onChange={(e) => setOn(e.target.checked)} sx={formSwitchSx} />}
  label="Active"
/>
```

`formSwitchSx`: thumb and track use `var(--background-primary-main)` when checked.

---

## 12. Buttons

**Source:** `client/src/components/iqorDialog.tsx`

```tsx
import { IqorPrimaryButton, IqorSecondaryButton, IqorDangerButton, IqorSuccessButton } from '@/components/iqorDialog';

<IqorPrimaryButton onClick={handleSave} data-testid="my-component__save-btn">
  Save
</IqorPrimaryButton>

<IqorSecondaryButton onClick={handleCancel} data-testid="my-component__cancel-btn">
  Cancel
</IqorSecondaryButton>

<IqorDangerButton onClick={handleDelete} data-testid="my-component__delete-btn">
  Delete
</IqorDangerButton>

<IqorSuccessButton onClick={handleApprove} data-testid="my-component__approve-btn">
  Approve
</IqorSuccessButton>
```

All four accept standard MUI `Button` props (`size`, `disabled`, `startIcon`, `endIcon`, `sx`, etc.).

### Button with SVG icon

```tsx
import AddBorderFilledUrl from '@/assets/icons/AddBorderFilled.svg?url';

<IqorPrimaryButton
  startIcon={
    <Box component="span" sx={{
      display: 'inline-block',
      width: 'var(--spacing-20)',
      height: 'var(--spacing-20)',
      backgroundColor: 'currentColor',
      mask: `url("${AddBorderFilledUrl}") no-repeat center`,
      maskSize: 'contain',
      WebkitMask: `url("${AddBorderFilledUrl}") no-repeat center`,
      WebkitMaskSize: 'contain',
    }} />
  }
  data-testid="my-component__add-btn"
>
  New Requisition
</IqorPrimaryButton>
```

> **Icon rule:** Always wrap the mask URL in double quotes inside the template literal:
> `` mask: `url("${iconUrl}") no-repeat center` `` — without quotes it renders as a solid square.

---

## 13. Filters Button with Active Badge

A secondary button with a notification badge showing the number of active filters.

**Source:** `client/src/pages/recruiting/requisitions/Requisitions.tsx`

```tsx
import { Badge, Tooltip, Box } from '@mui/material';
import { IqorSecondaryButton } from '@/components/iqorDialog';
import FilterListFilledUrl from '@/assets/icons/FilterListFilled.svg?url';

<Tooltip title="Advanced Search" arrow>
  <Badge
    badgeContent={activeFilterCount}
    invisible={activeFilterCount === 0}
    anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
    sx={{
      '& .MuiBadge-badge': {
        backgroundColor: 'var(--background-primary-main)',
        color: 'var(--text-softer)',
      },
    }}
  >
    <IqorSecondaryButton
      className="font-style-9"
      size="small"
      onClick={handleToggleFilters}
      startIcon={
        <Box component="span" sx={{
          display: 'inline-block',
          width: 'var(--spacing-16)',
          height: 'var(--spacing-16)',
          backgroundColor: 'var(--icon-primary-main)',
          mask: `url("${FilterListFilledUrl}") no-repeat center`,
          maskSize: 'contain',
          WebkitMask: `url("${FilterListFilledUrl}") no-repeat center`,
          WebkitMaskSize: 'contain',
        }} />
      }
      sx={{
        whiteSpace: 'nowrap',
        height: 'var(--spacing-40)',
        py: 'var(--spacing-8)',
        px: 'var(--spacing-16)',
        backgroundColor: isOpen ? 'var(--action-primary-hovered-surface)' : 'var(--background-primary-soft)',
        color: 'var(--text-primary-main)',
        '&:hover': {
          backgroundColor: 'var(--action-primary-hovered-surface)',
          color: 'var(--text-primary-main)',
        },
      }}
    >
      Filters
    </IqorSecondaryButton>
  </Badge>
</Tooltip>
```

---

## 14. Status Chip

Pill-shaped coloured label. Used for requisition status and type columns.

**Source:** `client/src/pages/recruiting/requisitions/Requisitions.tsx`

```tsx
import { Chip } from '@mui/material';

// Status colour map
const statusBadge: Record<string, { bg: string; text: string }> = {
  Open:             { bg: 'var(--background-extended-green-soft)',  text: 'var(--text-extended-green-hard)' },
  'Pending Approval': { bg: 'var(--background-extended-yellow-soft)', text: 'var(--text-extended-yellow-hard)' },
  Closed:           { bg: 'var(--background-extended-blue-soft)',   text: 'var(--text-extended-blue-hard)' },
  Rejected:         { bg: 'var(--background-extended-red-soft)',    text: 'var(--text-extended-red-hard)' },
  Cancelled:        { bg: 'var(--background-neutral-soft)',         text: 'var(--text-neutral-main)' },
};
const defaultStatusBadge = { bg: 'var(--background-neutral-soft)', text: 'var(--text-neutral-main)' };

// Type colour map
const typeChipColors = {
  'Agent/Hourly':     { bg: 'var(--background-extended-teal-soft)',   text: 'var(--text-extended-teal-hard)' },
  'Exempt':           { bg: 'var(--background-extended-yellow-soft)', text: 'var(--text-extended-yellow-hard)' },
  'Contingent Worker':{ bg: 'var(--background-extended-violet-soft)', text: 'var(--text-extended-violet-hard)' },
  'Confidential':     { bg: 'var(--background-extended-orange-soft)', text: 'var(--text-extended-orange-hard)' },
};

// Usage
const sb = statusBadge[status] ?? defaultStatusBadge;
<Chip
  className="font-style-8"
  label={status}
  size="small"
  sx={{
    backgroundColor: sb.bg,
    color: sb.text,
    height: 'var(--spacing-24)',
    borderRadius: 'var(--border-radius-pill)',
  }}
/>
```

---

## 15. Summary / Stat Cards

Clickable filter cards at the top of the Requisitions page. Each card has an icon pill, a label, and a count. Cards have unselected and selected (active) colour states.

**Source:** `client/src/pages/recruiting/requisitions/Requisitions.tsx`

```tsx
import { Box } from '@mui/material';

// Token pairs — one entry per card
const cards = [
  {
    label: 'Total Open', icon: 'CheckCircleBorderFilled',
    unselected: { bg: 'var(--background-extended-green-subtle)',  iconBg: 'var(--background-extended-green-main)',   iconColor: 'var(--icon-softer)', text: 'var(--text-extended-green-main)' },
    selected:   { bg: 'var(--background-extended-green-main)',   iconBg: 'var(--background-paper-main)',             iconColor: 'var(--icon-extended-green-main)', text: 'var(--text-softer)' },
  },
  {
    label: 'Agent / Hourly', icon: 'RequisitionAgentHourlyBorderFilled',
    unselected: { bg: 'var(--background-extended-teal-subtle)',  iconBg: 'var(--background-extended-teal-main)',    iconColor: 'var(--icon-softer)', text: 'var(--text-extended-teal-main)' },
    selected:   { bg: 'var(--background-extended-teal-main)',   iconBg: 'var(--background-paper-main)',             iconColor: 'var(--icon-extended-teal-main)', text: 'var(--text-softer)' },
  },
  {
    label: 'Exempt / Salaried', icon: 'RequisitionExemptSalariedBorderFilled',
    unselected: { bg: 'var(--background-extended-yellow-subtle)', iconBg: 'var(--background-extended-yellow-main)', iconColor: 'var(--icon-softer)', text: 'var(--text-extended-yellow-main)' },
    selected:   { bg: 'var(--background-extended-yellow-main)',  iconBg: 'var(--background-paper-main)',             iconColor: 'var(--icon-extended-yellow-main)', text: 'var(--text-softer)' },
  },
  {
    label: 'Contingent Worker', icon: 'RequisitionContingentBorderFilled',
    unselected: { bg: 'var(--background-extended-violet-subtle)', iconBg: 'var(--background-extended-violet-main)', iconColor: 'var(--icon-softer)', text: 'var(--text-extended-violet-main)' },
    selected:   { bg: 'var(--background-extended-violet-main)',  iconBg: 'var(--background-paper-main)',             iconColor: 'var(--icon-extended-violet-main)', text: 'var(--text-softer)' },
  },
  {
    label: 'Confidential', icon: 'RequisitionConfidentialBorderFilled',
    unselected: { bg: 'var(--background-extended-orange-subtle)', iconBg: 'var(--background-extended-orange-main)', iconColor: 'var(--icon-softer)', text: 'var(--text-extended-orange-main)' },
    selected:   { bg: 'var(--background-extended-orange-main)',  iconBg: 'var(--background-paper-main)',             iconColor: 'var(--icon-extended-orange-main)', text: 'var(--text-softer)' },
  },
];

{cards.map((card) => {
  const isActive = /* your active state check */;
  const tokens = isActive ? card.selected : card.unselected;
  return (
    <Box
      key={card.label}
      onClick={() => { /* toggle filter */ }}
      sx={{
        flex: 1,
        minWidth: 'var(--spacing-192)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 'var(--spacing-12)',
        px: 'var(--spacing-24)',
        py: 'var(--spacing-16)',
        backgroundColor: tokens.bg,
        borderRadius: 'var(--border-radius-12)',
        cursor: 'pointer',
        transition: 'all 0.2s ease-in-out',
        '&:hover': { opacity: 0.85 },
      }}
    >
      {/* Left: icon pill + label */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)' }}>
        <Box sx={{
          width: 'var(--spacing-40)',
          height: 'var(--spacing-40)',
          borderRadius: 'var(--border-radius-pill)',
          backgroundColor: tokens.iconBg,
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        }}>
          <Box component="span" sx={{
            display: 'inline-block',
            width: 'var(--spacing-20)', height: 'var(--spacing-20)',
            minWidth: 'var(--spacing-20)', minHeight: 'var(--spacing-20)',
            flexShrink: 0,
            backgroundColor: tokens.iconColor,
            mask: `url("${iconMap[card.icon]}") no-repeat center`,
            maskSize: 'contain',
            WebkitMask: `url("${iconMap[card.icon]}") no-repeat center`,
            WebkitMaskSize: 'contain',
          }} />
        </Box>
        <Box className="font-style-12" sx={{ color: tokens.text }}>
          {card.label}
        </Box>
      </Box>

      {/* Right: count */}
      <Box className="font-style-16" sx={{ color: tokens.text, flexShrink: 0 }}>
        {count}
      </Box>
    </Box>
  );
})}
```

---

## 16. Data Table

Sortable, paginated table with optional loading skeleton and empty state.

**Source:** `client/src/components/DataTable.tsx`

```tsx
import DataTable from '@/components/DataTable';

type Row = { id: string; name: string; status: string };

<DataTable<Row>
  columns={[
    { id: 'name',   label: 'Name',   width: 'var(--spacing-192)' },
    { id: 'status', label: 'Status', width: 'var(--spacing-120)',
      render: (row) => <StatusChip status={row.status} /> },
  ]}
  data={rows}
  getRowId={(row) => row.id}
  testId="my-view__table"
  onRowClick={(row) => handleSelect(row)}
  selectedRowId={selectedId}
  loading={isLoading}
  emptyMessage="No records found"
  wrapCells               // optional: allow cell text to wrap
/>
```

---

## 17. Table Pagination

Attached beneath a `DataTable`. Carries the full iQor font and token treatment.

**Source:** `client/src/pages/recruiting/requisitions/Requisitions.tsx`

```tsx
import { TablePagination } from '@mui/material';

const [page, setPage] = useState(0);
const [rowsPerPage, setRowsPerPage] = useState(10);

<TablePagination
  component="div"
  className="font-style-9"
  count={totalRows}
  page={page}
  onPageChange={(_, newPage) => setPage(newPage)}
  rowsPerPage={rowsPerPage}
  onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
  rowsPerPageOptions={[5, 10, 25, 50]}
  slotProps={{
    toolbar:       { className: 'font-style-9' },
    selectLabel:   { className: 'font-style-9' },
    displayedRows: { className: 'font-style-9' },
    select:        { className: 'font-style-9' },
    menuItem:      { className: 'font-style-9' },
  }}
  sx={{
    flexShrink: 0,
    backgroundColor: 'var(--background-paper-main)',
    border: 'var(--stroke-1) solid var(--border-primary-subtle)',
    borderTop: 'none',
    borderBottomLeftRadius: 'var(--border-radius-12)',
    borderBottomRightRadius: 'var(--border-radius-12)',
    '& .MuiTablePagination-toolbar': { minHeight: 'var(--spacing-44)' },
    '& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows, & .MuiTablePagination-select, & .MuiTablePagination-actions, & .MuiInputBase-root': {
      color: 'var(--text-neutral-main)',
    },
  }}
/>
```

---

## 18. Modal / Dialog

**Source:** `client/src/components/iqorDialog.tsx` → `IqorModal`

```tsx
import { IqorModal, IqorPrimaryButton, IqorSecondaryButton } from '@/components/iqorDialog';

<IqorModal
  open={open}
  onClose={handleClose}
  title="Confirm Action"
  testId="my-feature__confirm-modal"
  actions={
    <>
      <IqorSecondaryButton onClick={handleClose} data-testid="my-feature__modal-cancel">
        Cancel
      </IqorSecondaryButton>
      <IqorPrimaryButton onClick={handleConfirm} data-testid="my-feature__modal-confirm">
        Confirm
      </IqorPrimaryButton>
    </>
  }
>
  <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)' }}>
    Are you sure you want to proceed?
  </Typography>
</IqorModal>
```

---

## 19. Popover / Menu

All popovers must follow the iQor popover rules from `replit.md`:

```tsx
import { Menu, MenuItem } from '@mui/material';

<Menu
  anchorEl={anchorEl}
  open={Boolean(anchorEl)}
  onClose={() => setAnchorEl(null)}
  slotProps={{
    paper: {
      sx: {
        padding: 'var(--spacing-4)',
        borderRadius: 'var(--border-radius-16)',
        boxShadow: 'var(--shadow-2)',
        mt: 'var(--spacing-4)',
        '& .MuiList-root': { display: 'flex', flexDirection: 'column', gap: 'var(--spacing-4)', padding: 0 },
      },
    },
  }}
>
  <MenuItem
    onClick={handleItem}
    className="font-style-9"
    sx={{
      py: 'var(--spacing-8)',
      px: 'var(--spacing-12)',
      borderRadius: 'var(--border-radius-8)',
      '&:hover': { backgroundColor: 'var(--action-primary-hovered)' },
    }}
  >
    Export as CSV
  </MenuItem>
</Menu>
```

---

## 20. SVG Icon (mask pattern)

The standard way to render any monochrome SVG icon so it inherits colour via `backgroundColor`.

```tsx
import MyIconUrl from '@/assets/icons/MyIcon.svg?url';

<Box
  component="span"
  sx={{
    display: 'inline-block',
    width: 'var(--spacing-20)',
    height: 'var(--spacing-20)',
    minWidth: 'var(--spacing-20)',
    minHeight: 'var(--spacing-20)',
    flexShrink: 0,
    backgroundColor: 'var(--icon-neutral-main)',   // or any icon token
    mask: `url("${MyIconUrl}") no-repeat center`,  // quotes around URL are mandatory
    maskSize: 'contain',
    WebkitMask: `url("${MyIconUrl}") no-repeat center`,
    WebkitMaskSize: 'contain',
  }}
/>
```

Common icon tokens:

| Token | Use |
|---|---|
| `var(--icon-neutral-main)` | Default grey icon |
| `var(--icon-primary-main)` | Primary navy icon |
| `var(--icon-disabled)` | Disabled state |
| `currentColor` | Inherits parent text colour (use inside buttons) |

---

## 21. Typography Classes

Use `className` — never MUI `variant` prop.

| Class | Use |
|---|---|
| `font-style-7` | Error / caption text |
| `font-style-8` | Chip label |
| `font-style-9` | Body / form input / placeholder |
| `font-style-10` | Section heading |
| `font-style-11` | Autocomplete option / table cell |
| `font-style-12` | Card label |
| `font-style-16` | Page title / large count |

```tsx
<Typography className="font-style-16" sx={{ color: 'var(--text-primary-main)' }}>
  Requisitions Tracker
</Typography>
<Typography className="font-style-9" sx={{ color: 'var(--text-primary-soft)' }}>
  42 Records
</Typography>
```

---

## 22. data-testid Naming Convention

```
{component-name}__{element-description}          // single element
{component-name}__{element-description}-{id}     // repeated elements (append id or index)
```

Examples:
```
requisitions__search-input
requisitions__summary-card-agent
requisitions__table-row-56001
my-form__submit-button
candidate-detail__first-name-field
```
