---
name: Icon mask rendering vs emoji assets
description: How to render iQor icons (monochrome SVG via CSS mask) vs emoji assets (colored PNG via img), and the mask-url quoting gotcha.
---

# Rendering icons in the iQor client

Two distinct asset families — do not mix the rendering techniques:

- **Monochrome icons**: `client/src/assets/icons/*.svg` — single-color glyphs. Recolor them with the **CSS mask** technique so they take a theme token color.
- **Colored emoji assets**: `client/src/assets/emojis/*.png` (e.g. `AIShortenTextEmoji.png`, one per AI rewrite style) — multi-color. Render as `<img>` (`<Box component="img" src={url} .../>`). Masking them strips the color, so never mask an emoji PNG.

## The mask-url quoting gotcha (caused a real bug)

CSS mask in a MUI `sx` / emotion object **must** use the quoted shorthand form, mirroring the proven helper in `client/src/components/IqorCheckbox.tsx`:

```ts
mask: `url("${url}") no-repeat center`,
WebkitMask: `url("${url}") no-repeat center`,
maskSize: 'contain',
WebkitMaskSize: 'contain',
```

**Do NOT** use the longhand `maskImage: \`url(${url})\`` with an **unquoted** URL. With Vite dev asset URLs (`import x from '....svg?url'`) the unquoted longhand declaration silently fails and the element renders as a **solid filled square** (the `backgroundColor` box with no mask applied). It fails quietly — no console error, typecheck passes.

**Why:** Vite-served asset URLs break unquoted `url(...)` parsing; the whole mask declaration becomes invalid → no clip → solid box. The quoted shorthand is what every working mask icon in the app uses.

**How to apply:** When recoloring an SVG via mask anywhere in the client, copy the quoted shorthand pattern. If you see solid-color squares where icons should be, this quoting is the first thing to check.
