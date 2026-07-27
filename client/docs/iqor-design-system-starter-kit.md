# iQor Design System — Starter Kit

A self-contained guide for partner teams who want to replicate the iQor look and
feel in a new React project. This document covers every file to copy, every
dependency to install, the setup order, and ready-to-paste code for the most
common UI patterns.

---

## 1 — Checklist: files to copy

Copy these files from the iQor project into your own `src/` tree.

```
iQor project                           → your project
─────────────────────────────────────────────────────
client/src/styles/iqor_tokens_V1.5.css → src/styles/iqor_tokens.css
client/src/styles/mui-components.css   → src/styles/mui-components.css
client/src/styles/shared.ts            → src/styles/shared.ts
client/src/components/iqorDialog.tsx   → src/components/iqorDialog.tsx
client/src/components/DataTable.tsx    → src/components/DataTable.tsx
client/src/components/SingleDatePicker.tsx → src/components/SingleDatePicker.tsx
client/src/assets/icons/               → src/assets/icons/   (copy full folder)
```

---

## 2 — npm dependencies

```bash
# React + Vite (if not already installed)
npm install react react-dom
npm install -D vite @vitejs/plugin-react typescript

# MUI core + date pickers
npm install @mui/material @emotion/react @emotion/styled
npm install @mui/x-date-pickers date-fns

# (optional) MUI icons — only needed if you use MoreVertIcon etc.
npm install @mui/icons-material
```

Exact versions used in iQor:

| Package | Version |
|---|---|
| `@mui/material` | `^7.3.9` |
| `@mui/x-date-pickers` | `^9.0.2` |
| `date-fns` | `^3.6.0` |
| `typescript` | `~5.9.2` |

---

## 3 — Project setup

### 3a. Vite config — `@` alias

```ts
// vite.config.ts
import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': path.resolve(__dirname, 'src') },
    dedupe: ['react', 'react-dom', '@emotion/react', '@emotion/styled'],
  },
});
```

### 3b. Entry point — `src/main.tsx`

This is the exact bootstrap used by iQor. **Order matters:** token CSS must be
imported before `mui-components.css`, and `StyledEngineProvider injectFirst` must
wrap everything so that MUI's emotion styles are injected before our CSS overrides.

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { StyledEngineProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';

import './styles/iqor_tokens.css';       // 1. design tokens (CSS vars)
import './styles/mui-components.css';    // 2. MUI baseline overrides

import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StyledEngineProvider injectFirst>   {/* CSS-in-JS after global CSS */}
      <CssBaseline />
      <App />
    </StyledEngineProvider>
  </StrictMode>,
);
```

### 3c. App root — wrap with `LocalizationProvider`

Required for `SingleDatePicker` (uses MUI x-date-pickers internally).

```tsx
// src/App.tsx
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';

export default function App() {
  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      {/* your routes / layout here */}
    </LocalizationProvider>
  );
}
```

---

## 4 — Design tokens

All visual properties (color, spacing, border-radius, shadow, typography) are CSS
custom properties defined in `iqor_tokens.css`. **Always use the semantic token
family that matches the role** — never use raw palette variables directly in
components.

### Token families and when to use each

| Family | CSS var prefix | Use for |
|---|---|---|
| Text | `--text-*` | `color:` on text, labels |
| Background | `--background-*` | `background-color:` on surfaces |
| Border | `--border-*` | `border-color:` |
| Icon | `--icon-*` | `background-color:` on mask-image icons |
| Action | `--action-*` | hover/selected/disabled interactive states |
| Shadow | `--shadow-1` … `--shadow-5` | `box-shadow:` |
| Spacing | `--spacing-{N}` | margin, padding, gap, width, height |
| Border radius | `--border-radius-{N}` | `border-radius:` |
| Stroke | `--stroke-1` … `--stroke-4` | `border-width:` |

### Semantic colour variants

Every colour family has four variants:

```
--{family}-{role}-main    ← default
--{family}-{role}-subtle  ← very light tint (backgrounds)
--{family}-{role}-soft    ← light tint
--{family}-{role}-hard    ← dark shade
```

### Most-used tokens quick reference

```css
/* Text */
--text-primary-main      /* main body / label text (navy-600) */
--text-primary-soft      /* placeholder / muted text (navy-200) */
--text-neutral-main      /* secondary label (grey-600) */
--text-disabled          /* disabled text (grey-400) */
--text-softer            /* white text on dark bg (grey-0) */
--text-error-main        /* validation error (red-600) */

/* Backgrounds */
--background-paper-main      /* card / modal surface (white) */
--background-paper-subtle    /* page background (navy-25) */
--background-neutral-soft    /* disabled field bg (grey-100) */
--background-primary-main    /* primary button fill (navy-500) */
--background-error-main      /* danger button fill (red-500) */
--background-success-main    /* success button fill (green-500) */

/* Borders */
--border-primary-soft    /* default input border (navy-200) */
--border-neutral-soft    /* disabled input border (grey-200) */
--border-error-main      /* error input border (red-600) */

/* Icons */
--icon-primary-main      /* default icon colour (navy-500) */
--icon-primary-subtle    /* muted/empty-state icon (navy-100) */
--icon-success-main      /* green icon (green-500) */
--icon-error-main        /* red icon (red-500) */
--icon-disabled          /* disabled icon (grey-300) */

/* Actions (interactive states) */
--action-primary-hovered   /* hover bg on nav/buttons */
--action-primary-selected  /* selected/active bg */
--action-disabled          /* disabled button fill */

/* Spacing (px equivalents) */
--spacing-4   /* 4px  */   --spacing-8   /* 8px  */
--spacing-12  /* 12px */   --spacing-16  /* 16px */
--spacing-20  /* 20px */   --spacing-24  /* 24px */
--spacing-32  /* 32px */   --spacing-40  /* 40px */
--spacing-48  /* 48px */

/* Shape */
--border-radius-8     /* standard input / card corner */
--border-radius-16    /* modal / large card corner */
--border-radius-pill  /* fully rounded (buttons, badges) */

/* Strokes */
--stroke-1  /* 1px border */   --stroke-2  /* 2px border */

/* Shadows */
--shadow-1  /* subtle */  --shadow-2  /* card */  --shadow-3  /* modal */
```

---

## 5 — Typography

Typography is applied via CSS classes, not MUI `variant` prop.

```tsx
// ✅ correct
<Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)' }}>
  Label text
</Typography>

// ❌ wrong — do not use variant prop
<Typography variant="body1">Label text</Typography>
```

### Class reference (most common)

| Class | Use |
|---|---|
| `.font-style-1` | Page hero / display heading |
| `.font-style-4` | Large section heading |
| `.font-style-7` | Standard body / table cell text |
| `.font-style-8` | Small label / badge / chip |
| `.font-style-9` | Form label, button text, small body |
| `.font-style-10` | Semi-bold small label |
| `.font-style-11` | Muted / secondary body |
| `.font-style-16` | Modal / dialog title |

---

## 6 — Icon usage pattern

All icons in `src/assets/icons/` are SVG files used via the CSS `mask-image`
technique. This lets you recolour any icon with a single token.

```tsx
import CheckIcon from '@/assets/icons/CheckCircleBorderFilled.svg?url';
// Note the ?url suffix — required in Vite to get the URL string, not the component.

<Box
  component="span"
  sx={{
    display: 'inline-block',
    width: 'var(--spacing-20)',       // icon size
    height: 'var(--spacing-20)',
    flexShrink: 0,
    backgroundColor: 'var(--icon-primary-main)',  // controls the colour
    mask: `url("${CheckIcon}") no-repeat center`,
    maskSize: 'contain',
    WebkitMask: `url("${CheckIcon}") no-repeat center`,
    WebkitMaskSize: 'contain',
  }}
/>
```

**Rules:**
- Monochrome SVG icons → use `mask-image` + `backgroundColor` token.
- PNG emoji/coloured assets → use a regular `<img>` tag or `<Box component="img">`.
- Always use the `?url` Vite import suffix, not the raw SVG import (which returns
  a component and breaks the mask).

---

## 7 — Button components

Copy `src/components/iqorDialog.tsx`. It exports five ready-to-use button variants.
All share the same base style (pill shape, no text-transform, no shadow).

```tsx
import {
  IqorPrimaryButton,
  IqorSecondaryButton,
  IqorDangerButton,
  IqorOutlinedDangerButton,
  IqorSuccessButton,
} from '@/components/iqorDialog';

// Primary — navy fill, white text
<IqorPrimaryButton onClick={handleSave}>Save</IqorPrimaryButton>

// Secondary — transparent, navy text, hover fill
<IqorSecondaryButton onClick={handleCancel}>Cancel</IqorSecondaryButton>

// Danger — red fill, white text
<IqorDangerButton onClick={handleDelete}>Delete</IqorDangerButton>

// Outlined Danger — red border + text, hover fills red
<IqorOutlinedDangerButton onClick={handleRemove}>Remove</IqorOutlinedDangerButton>

// Success — green fill, white text
<IqorSuccessButton onClick={handleApprove}>Approve</IqorSuccessButton>
```

### Base style (all buttons share this)

```ts
const baseButtonSx = {
  textTransform: 'none',
  borderRadius: 'var(--border-radius-pill)',
  px: 'var(--spacing-16)',
  py: 'var(--spacing-8)',
  boxShadow: 'none',
};
```

### Token map per variant

| Variant | Background | Text | Hover bg | Hover text |
|---|---|---|---|---|
| Primary | `--background-primary-main` | `--text-softer` | `--action-primary-hovered` | `--text-primary-hard` |
| Secondary | transparent | `--text-primary-main` | `--action-primary-hovered` | same |
| Danger | `--background-error-main` | `--text-softer` | `--action-error-hovered` | `--text-error-hard` |
| OutlinedDanger | transparent | `--text-error-main` | `--action-error-hovered` | `--text-error-hard` |
| Success | `--background-success-main` | `--text-softer` | `--action-success-hovered` | `--text-success-hard` |

All variants use `--action-disabled` bg and `--text-disabled` text when disabled.

---

## 8 — Form fields

### Text input

```tsx
import { Box, TextField } from '@mui/material';
import { FormFieldLabel, formFieldSx } from '@/styles/shared';

<Box>
  <FormFieldLabel text="Field Label" required />
  <TextField
    inputProps={{ className: 'font-style-9' }}
    value={value}
    onChange={(e) => setValue(e.target.value)}
    placeholder="Enter value"
    sx={formFieldSx}   // = {} — styling comes from mui-components.css
    fullWidth
  />
</Box>
```

The global `mui-components.css` provides all visual rules for standard
`TextField` (outlined, non-small):

| Property | Token |
|---|---|
| Height | `--spacing-48` (48 px) |
| Border radius | `--border-radius-8` |
| Border | `--stroke-1` solid `--border-primary-soft` |
| Padding | `--spacing-12` |
| Text colour | `--text-primary-main` |
| Placeholder | `--text-primary-soft` |
| Disabled bg | `--background-neutral-soft` |
| Disabled border | `--border-neutral-soft` |
| Disabled text | `--text-disabled` |
| Error border | `--border-error-main` |

### Select (dropdown)

```tsx
import { TextField, MenuItem } from '@mui/material';
import { FormFieldLabel, selectPlaceholderProps } from '@/styles/shared';

<Box>
  <FormFieldLabel text="Status" />
  <TextField
    select
    inputProps={{ className: 'font-style-9' }}
    SelectProps={selectPlaceholderProps('Select status...')}
    value={value}
    onChange={(e) => setValue(e.target.value)}
    sx={formFieldSx}
    fullWidth
  >
    <MenuItem value="open">Open</MenuItem>
    <MenuItem value="closed">Closed</MenuItem>
  </TextField>
</Box>
```

### Date picker (input variant)

```tsx
import SingleDatePicker from '@/components/SingleDatePicker';
import { FormFieldLabel } from '@/styles/shared';

<Box>
  <FormFieldLabel text="Target Hire Date" required />
  <SingleDatePicker
    variant="input"
    value={date}
    onChange={(v) => setDate(v)}
    minDate={new Date().toISOString().split('T')[0]}
  />
</Box>
```

For a read-only / disabled date:

```tsx
<SingleDatePicker variant="input" value={record.createdAt} onChange={() => {}} disabled />
```

`disabled` applies `opacity: 0.6` + `cursor: not-allowed` to the whole container.

### Form field label component

```tsx
// FormFieldLabel renders a Typography with class font-style-9 above the input.
// Props: text (required), required (boolean), error (boolean)

<FormFieldLabel text="Job Title" required error={!!errors.jobTitle} />
```

| Prop | Effect |
|---|---|
| `required` | prepends a red `*` |
| `error` | switches label colour to `--text-error-main` |

---

## 9 — Data table

Copy `src/components/DataTable.tsx`. It is a full-featured table with sorting,
pagination, selection, expansion, sticky columns, and an empty state slot.

```tsx
import DataTable, { DataTableColumn } from '@/components/DataTable';

const columns: DataTableColumn<MyRow>[] = [
  { id: 'name', label: 'Name', width: 'var(--spacing-144)', sortable: true,
    render: (row) => <span>{row.name}</span> },
  { id: 'status', label: 'Status', sortable: true },
  { id: 'actions', label: 'Actions', sortable: false, sticky: 'right',
    render: (row) => <ActionButtons row={row} /> },
];

<DataTable
  columns={columns}
  data={rows}
  testId="my-table"
  emptyContent={
    <Box sx={{ display:'flex', flexDirection:'column', alignItems:'center',
               gap:'var(--spacing-8)', py:'var(--spacing-24)' }}>
      <Box component="span" sx={{
        display:'inline-block', width:'var(--spacing-48)', height:'var(--spacing-48)',
        backgroundColor:'var(--icon-primary-subtle)',
        mask:`url("${DirectorySearchBorderFilledUrl}") no-repeat center`,
        maskSize:'contain',
        WebkitMask:`url("${DirectorySearchBorderFilledUrl}") no-repeat center`,
        WebkitMaskSize:'contain',
      }} />
      <Typography className="font-style-11" sx={{ color:'var(--text-primary-soft)' }}>
        No records found
      </Typography>
    </Box>
  }
/>
```

### Table header styles

Table headers use these tokens automatically (set in `mui-components.css`):

| Property | Token |
|---|---|
| Header background | `--background-primary-subtle` |
| Header text | `--text-primary-main` + `.font-style-9` |
| Row hover | `--action-primary-hovered` |
| Row border | `--border-neutral-soft` |
| Cell padding | `--spacing-12` horizontal, `--spacing-8` vertical |

---

## 10 — Modal / dialog

```tsx
import { IqorModal, IqorPrimaryButton, IqorSecondaryButton } from '@/components/iqorDialog';

<IqorModal
  open={isOpen}
  onClose={handleClose}
  title="Confirm Action"
  subtitle="This cannot be undone."
  testId="confirm-modal"
  actions={
    <>
      <IqorSecondaryButton onClick={handleClose}>Cancel</IqorSecondaryButton>
      <IqorPrimaryButton onClick={handleConfirm}>Confirm</IqorPrimaryButton>
    </>
  }
>
  <Typography className="font-style-9">
    Are you sure you want to proceed?
  </Typography>
</IqorModal>
```

| Token | Role |
|---|---|
| `--background-paper-main` | modal background |
| `--border-radius-16` | modal corner radius |
| `--shadow-2` | popover shadow; `--shadow-3` for modals |
| `--spacing-24` | modal padding |
| `--spacing-32` | gap between header/body/footer |

---

## 11 — Popover / menu rules

All MUI `Menu` and `Popover` elements must follow these rules:

```tsx
slotProps={{
  paper: {
    sx: {
      padding: 'var(--spacing-4)',
      borderRadius: 'var(--border-radius-8)',
    },
  },
}}

// List items:
<MenuItem sx={{
  borderRadius: 'var(--border-radius-8)',
  '&:hover': { backgroundColor: 'var(--action-primary-hovered)' },
  '&.Mui-focusVisible': { backgroundColor: 'var(--action-primary-hovered)' },
}}>
  Label
</MenuItem>
```

---

## 12 — Summary: styling rules

1. **MUI components only** — no Tailwind, no custom CSS classes on components.
2. **Semantic tokens only** — never use raw palette vars (`--navy-500`, `--grey-200`) directly in component code. Use `--text-*`, `--background-*`, `--border-*`, `--icon-*`, `--action-*` instead.
3. **SVG icons via mask-image** — import with `?url` suffix, recolour via `backgroundColor` token.
4. **Typography via `.font-style-N` classes** — never use MUI `variant` prop.
5. **Spacing via tokens** — use `--spacing-{N}` for all margin, padding, gap, width, height. No arbitrary values.
6. **No ThemeProvider / createTheme** — MUI is used with its default theme; all overrides live in `mui-components.css`.
7. **`StyledEngineProvider injectFirst`** — must wrap the app root so global CSS wins over emotion.

---

## 13 — Prompt for your agent / team

Use this prompt when starting a new iQor-style project:

---

> **iQor Design System Setup Prompt**
>
> We are building a React + Vite + MUI project that must visually match the iQor
> design system. The following files have been copied from the iQor project and
> are already in the repo:
>
> - `src/styles/iqor_tokens.css` — all CSS custom properties (spacing, colour,
>   border-radius, shadow, typography variables)
> - `src/styles/mui-components.css` — global MUI component overrides (inputs,
>   selects, autocomplete, table headers)
> - `src/styles/shared.ts` — `FormFieldLabel`, `formFieldSx`, `selectPlaceholderProps`
>   helper components
> - `src/components/iqorDialog.tsx` — `IqorPrimaryButton`, `IqorSecondaryButton`,
>   `IqorDangerButton`, `IqorOutlinedDangerButton`, `IqorSuccessButton`,
>   `IqorModal`, `IqorModalHeader`, `IqorModalBody`, `IqorModalFooter`
> - `src/components/DataTable.tsx` — sortable, paginated data table
> - `src/components/SingleDatePicker.tsx` — date picker (input and filter variants)
> - `src/assets/icons/` — 545 SVG icon files
>
> **Rules to follow at all times:**
>
> 1. Use MUI components only. No Tailwind, no custom CSS frameworks.
> 2. Use only semantic CSS token families: `--text-*`, `--background-*`,
>    `--border-*`, `--icon-*`, `--action-*`, `--shadow-*`, `--spacing-*`,
>    `--border-radius-*`, `--stroke-*`. Never use raw palette variables like
>    `--navy-500` or `--grey-200` in component code.
> 3. SVG icons must be imported with the `?url` Vite suffix and rendered as a
>    `Box` with `mask-image` + `backgroundColor` token. Never import SVGs as React
>    components for monochrome icons.
> 4. Typography is controlled by `.font-style-{N}` CSS classes on `Typography`
>    or `className`. Never use the MUI `variant` prop.
> 5. Spacing must come from `--spacing-{N}` tokens. No arbitrary `px` values in
>    `sx` props.
> 6. Do not use `createTheme` or `ThemeProvider`. All MUI overrides are in
>    `mui-components.css`.
> 7. `StyledEngineProvider injectFirst` must be the outermost wrapper in
>    `main.tsx`.
> 8. Import CSS in this order: `iqor_tokens.css` first, then `mui-components.css`.
> 9. Wrap the app with `LocalizationProvider` (AdapterDateFns) for date pickers.
> 10. Use the `IqorPrimary/Secondary/Danger/Success` button components, never a
>     raw MUI `Button` with custom colours.
> 11. Form fields always have an external label using `FormFieldLabel` (not MUI's
>     built-in label). Label is above the field, not inside it.
> 12. Popovers/menus must add `padding: var(--spacing-4)` to the Paper and
>     `borderRadius: var(--border-radius-8)` to list items.

---

## 14 — Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| MUI styles override your CSS | Missing `injectFirst` | Add `<StyledEngineProvider injectFirst>` in `main.tsx` |
| Icon shows as a solid square | Using `mask` shorthand unquoted | Use `mask: \`url("${icon}") no-repeat center\`` (URL in quotes) |
| Icon import is undefined | Missing `?url` suffix | Change `import Foo from './Foo.svg'` → `import Foo from './Foo.svg?url'` |
| `@` alias not resolving | Missing Vite alias | Add `alias: { '@': path.resolve(__dirname, 'src') }` to `vite.config.ts` |
| Date picker crashes | Missing `LocalizationProvider` | Wrap app with `<LocalizationProvider dateAdapter={AdapterDateFns}>` |
| Inputs look wrong size | Using `size="small"` on full forms | Remove `size` prop; small guard in CSS targets `MuiInputBase-sizeSmall` |
