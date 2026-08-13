---
name: MUI base styling lives in mui-components.css, not a theme
description: Why App.tsx has no createTheme and how the StyledEngineProvider injectFirst cascade works for MUI component styling
---

# MUI component styling is plain CSS in mui-components.css

There is intentionally **no `createTheme`/`ThemeProvider`** in the app. All MUI
component base styling (Alert, Tooltip, OutlinedInput, Select, Radio, Checkbox,
FormControlLabel, MenuItem, Autocomplete, etc.) lives as plain CSS rules in
`client/src/styles/mui-components.css`, targeting MUI's stable class names
(`.MuiOutlinedInput-root`, `.MuiInputBase-input`, `.Mui-disabled`, …).

`main.tsx` imports `iqor_tokens.css` then `mui-components.css`, and wraps the app
in `<StyledEngineProvider injectFirst>`.

**Why:** the user wants App.tsx to stay the app root only. Critically, the user
also requires `iqor_tokens.css` to remain their **pure, untouched token source** —
do NOT append component CSS to it and do NOT add tokens they didn't define. So the
MUI component rules live in a separate `mui-components.css` that only *consumes*
existing tokens. `injectFirst` moves MUI's emotion styles to the top of `<head>`
so the later-loaded static CSS wins over MUI's own defaults at equal specificity.

**How to apply / gotchas:**
- Keep the `:not(.MuiInputBase-sizeSmall)` guard on input baseline rules — compact
  40px filter widgets (RequisitionsFilterWidget etc.) style themselves and must
  stay untouched by the 48px baseline.
- Cascade order is now: MUI-default (emotion) < component `sx` (emotion) <
  static iqor_tokens.css rules at EQUAL specificity. So a component `sx` can no
  longer override a baseline property the CSS sets at equal specificity — it must
  use a higher-specificity nested selector (this already matches how the old theme
  behaved, since theme styleOverrides used the same 0,3,0 nested selectors).
- Font sizing for inputs/labels/menu is done by replicating `font-style-N` token
  declarations directly on the MUI class (not by injecting the className via
  defaultProps).
- MenuItem rendered line-height is `--line-height-default` (1.4), not 1.6 — the old
  theme set 1.6 but the `font-style-9` class's `!important` line-height overrode it,
  so 1.4 is the faithful value.
