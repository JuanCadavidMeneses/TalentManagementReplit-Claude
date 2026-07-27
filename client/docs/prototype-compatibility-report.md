# Prototype Compatibility Report

**Audience:** developers integrating UX prototypes into the iQor Talent App
**Reference:** `attached_assets/UX-Prototype-Guide_1777594603347.md` ("TalentPipeline — UX Prototype Compatibility Guide")
**Audited:** main branch, `client/src` only (43 `.tsx` files)

This document compares the current state of the project against the prototype guide so that:
1. UX prototype authors know which guide rules are stricter or looser here.
2. Devs integrating a prototype know what they need to convert and what they don't.
3. Cleanup work needed to bring this codebase to full guide compliance is enumerated.

---

## 1. Stack version comparison

| Item | Guide expects | This project | Status |
|---|---|---|---|
| React | 19.x | **19.1.0** | ✅ Match |
| TypeScript | 5.x, strict | **5.9.2**, strict on | ✅ Match |
| Vite | 6.x | **7.3.0** | ⚠️ Newer than guide. No behavior break. |
| MUI Material | v6 | **v7.3.9** | ⚠️ Newer than guide. See §2 below. |
| MUI Icons | (implied v6) | **v7.3.9** | ⚠️ Newer. |
| React Router | v7 | **not installed** | ❌ Not used. Navigation is state-based via `selectedPage` in `client/src/components/layout/BasicLayout.tsx`. |
| Redux Toolkit | 2.x | **not installed** | ❌ Not used. State is local React state + Context (`client/src/context/NotificationContext.tsx`). |
| react-redux | (implied) | **not installed** | ❌ Not used. |

### Implications for prototype authors
- A prototype that ships `react-router-dom` routes will need its routes flattened into a `selectedPage`-style switch when integrated, **or** the dev team must add React Router as a dependency first. Discuss before starting.
- A prototype that ships Redux slices will need to be reworked to use local state + Context, **or** the dev team must add Redux Toolkit first. Discuss before starting.
- Prototypes can target MUI v6 — v7 is mostly source-compatible. The one rule that does NOT apply here is "use `Unstable_Grid2`": v7 dropped that path; the v7 `Grid` (imported from `@mui/material`) is the new Grid2 with no `item` prop.

---

## 2. MUI v6 → v7 deltas worth knowing

MUI v7 is mostly a drop-in upgrade from v6, but a few things differ from the guide:

| Guide rule | v7 reality |
|---|---|
| `import Grid from '@mui/material/Unstable_Grid2'` | **Wrong in v7.** Use `import { Grid } from '@mui/material'`. The default `Grid` is now Grid2 (no `item` prop, no nested `container` requirement). |
| `<Grid xs={6}>` | Still works in v7, but the canonical v7 form is `<Grid size={6}>` or `<Grid size={{ xs: 6 }}>`. Prefer `size`. |
| All other MUI rules in the guide (no inline styles, no hard-coded colors, use `sx`, use `Typography` variants, etc.) | Apply identically in v7. |

---

## 3. Project rules NOT in the guide (also mandatory)

These come from `replit.md` and are project-specific. Prototype authors must follow them too:

### 3.1 `data-testid` is mandatory
Every meaningful element needs `data-testid="{component-name}__{element-description}"` in kebab-case. Full rules in `replit.md` under "React `data-testid` Rules".

### 3.2 Styling tokens
This project uses **CSS variables from `iqor_tokens_V1.5.css`**, NOT MUI theme tokens, for color/border/icon/background/spacing.
- ✅ `var(--text-primary-main)`, `var(--background-paper-main)`, `var(--border-neutral-soft)`, `var(--spacing-8)`
- ❌ `color: 'primary.main'` (MUI theme), `color: '#1976d2'` (hex), `color: 'var(--navy-500)'` (raw palette)
- Spacing must use semantic tokens `--spacing-2 / 4 / 8 / 10 / 12`. No `--spacing-3 / 5 / 6`.
- This is a **stricter** rule than the guide.

### 3.3 No MUI ThemeProvider
The guide assumes prototypes can rely on MUI theme tokens (`color="primary"`, `color="text.secondary"`, etc.). This project does **not** wrap children in a custom MUI ThemeProvider — colors come from CSS variables. Prototypes that lean heavily on MUI palette tokens will need conversion.

### 3.4 Typography
Use `className="font-style-*"` from the project's typography stylesheet, not MUI `<Typography variant="...">`. The guide says the opposite. Convert during integration.

### 3.5 SVG icons
SVG icons are imported as URL strings and rendered via a `mask-image` Box:
```tsx
import iconUrl from "@/assets/icons/Foo.svg?url";
<Box sx={{ mask: `url(${iconUrl}) center / contain no-repeat`, bgcolor: "var(--icon-primary-main)" }} />
```
Prototypes using `@mui/icons-material` will need icon-by-icon conversion at integration time.

---

## 4. Current code violations of the guide

These are real grep counts on `client/src` at audit time. They represent cleanup work owed by **this codebase**, not by prototype authors.

| Guide rule | Violations | Files | Notes |
|---|---|---|---|
| No default `import React` | 8 occurrences | 8 files | Mechanical fix: remove the default import; keep named imports. |
| No `React.FC` / `: JSX.Element` return type | 4 occurrences | a few files | Mechanical fix: drop the annotation, let TS infer. |
| No `forwardRef` | 1 file | 1 | Convert to React 19 ref-as-prop. |
| No inline `style={{ ... }}` | 17 occurrences | 12 files | Convert each to `sx={{ ... }}`. |
| No `console.log` | 14 occurrences | 3 files | Remove or convert to a guarded debug helper. |
| No `any` (incl. `as any`, `: any`, `<any>`) | ~87 occurrences | 24 files | Per-file work, not a global sweep. |
| No `dangerouslySetInnerHTML` (or flag) | 4 files | rich-text/HTML preview surfaces | **Intentional.** Used for Job Posting preview, Verbal Offer preview, etc. Source HTML is sanitized via DOMPurify (already in `package.json`). Documented exception. |
| No `@ts-ignore` | 0 | — | ✅ Clean. |
| Hex colors in components | 1 file | — | Should move to a CSS token. |
| Old `<Grid item ...>` (v5 API) | 0 | — | ✅ Clean. |

### Suggested cleanup order
1. **Quick mechanical sweep** (one PR, ~30 minutes of edits): `import React`, `React.FC`/`JSX.Element`, the lone `forwardRef`, inline `style={{}}` → `sx`, the `console.log`s, the 1 hex literal.
2. **Scoped `any` removal** (separate task, file-by-file): the 87 `any` occurrences. These need real types, not blanket replacements.
3. **`dangerouslySetInnerHTML`**: leave alone, but verify each call goes through DOMPurify.

---

## 5. Handoff checklist (project-specific)

A prototype is ready to integrate when **all** of these hold:

- [ ] React 19 — no default React import, no `forwardRef`, no `: JSX.Element` return type
- [ ] MUI v6 or v7 — no inline styles, no hard-coded colors
- [ ] If MUI v6: uses `Unstable_Grid2`. If v7: uses the new `Grid` from `@mui/material` with the `size` prop
- [ ] TypeScript strict — no `any`, all props typed, all `useRef` typed
- [ ] No `console.log` statements
- [ ] No `dangerouslySetInnerHTML` (or flagged with a note + sanitizer plan)
- [ ] Mock data only — no real API calls
- [ ] `pnpm exec tsc -p tsconfig.app.json --noEmit` passes
- [ ] `data-testid` on every meaningful element per `replit.md` rule
- [ ] Colors/spacing/borders/icons use `iqor_tokens_V1.5.css` CSS variables (semantic tokens only, not raw palette)
- [ ] Typography uses `className="font-style-*"`, not MUI `<Typography variant>`
- [ ] No `react-router-dom` or Redux unless pre-discussed with dev team
- [ ] No MUI `ThemeProvider` wrapping the prototype's components

---

## 6. Where things live (quick map for integrators)

| Concern | Path |
|---|---|
| App entry | `client/src/main.tsx` → `client/src/App.tsx` → `BasicLayout` |
| Navigation switch | `client/src/components/layout/BasicLayout.tsx` (`selectedPage` state) |
| Layout chrome | `client/src/components/layout/{TopAppBar,SideNav,EditLayout,MainContainer}.tsx` |
| Recruiting pages | `client/src/pages/recruiting/{requisitions,talent-pipeline}/` |
| Shared components | `client/src/components/` (DataTable, IqorModal, FilterPopover, date pickers, etc.) |
| Tokens | `client/src/styles/iqor_tokens_V1.5.css` (semantic) |
| Typography classes | `client/src/styles/` (`.font-style-*`) |
| API client | relative `/api/*` calls, same-origin in dev and prod |
| API server | `server/` (Express 5, mounted via Vite middleware in dev) |

---

*Update this doc whenever the stack version, rule set, or violation counts change.*
