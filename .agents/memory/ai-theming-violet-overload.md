---
name: AI theming vs overloaded extended-violet
description: Why AI re-theming must be surface-by-surface, not a blanket token swap
---

The canonical iQor "AI / Ava" accent is a gradient that leads with **extended-blue then extended-red** (`background-extended-blue-* → background-extended-red-*`; text/border/icon use the matching `text-`/`border-`/`icon-extended-blue|red-*` families). Apply it to every genuine AI surface: backgrounds (gradient), borders/icons/text (lead blue).

**Constraint:** `extended-violet` is **overloaded** in this app — it is ALSO the non-AI color for:
- Contingent Worker requisition type
- "Verified" document status
- "Legal" offer chips
- Notes (timeline/activity)
- Microsoft Teams integration toggle

**Why:** A blanket find/replace of violet→blue/red corrupts all those unrelated features.

**How to apply:** When re-theming AI, change only surfaces tied to Ava/AI (look for `Ava`, `AI`, `AutoAwesomeIcon`, fit-score, AI-classify/briefing/summary). Leave violet on Verified/Legal/Notes/Teams/Contingent-Worker. Token gotchas: `text-extended-blue` only has `soft|main|hard` (NO `subtle`); use `background-`/`icon-` subtle for light fills. `iconBg`/`tagBg` are consumed via `background:` so gradients work; `iconColor`/`iconBorder`/chip `backgroundColor` are solid — lead with a blue token there. For gradient-filling an MUI SvgIcon use `client/src/components/AiGradientIcon.tsx` (hidden svg linearGradient + `fill:url(#id)`, `useId` for uniqueness).
