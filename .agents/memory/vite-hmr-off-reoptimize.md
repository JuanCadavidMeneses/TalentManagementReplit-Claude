---
name: Vite dev re-optimize crash with HMR off
description: Why "Invalid hook call / more than one copy of React" + "@emotion/react already loaded" crashes appear in dev on Replit, and the durable fix.
---

# Vite dev re-optimization + HMR off = duplicate React/emotion crash

**Symptom:** Dev-only frontend crash: "Invalid hook call", "Cannot read properties of null (reading 'useState')", and a warning "You are loading @emotion/react when it is already loaded ... multiple instances". `node_modules` has only single copies of react/react-dom/@emotion (no real duplicate install) and git is clean — so it is NOT a dependency-tree problem.

**UPDATE (July 2026):** HMR is now ENABLED — the HMR WebSocket is attached to the Express HTTP server via `hmr: { server: httpServer }` in `server/index.ts`, so it shares `$PORT` and works through Replit's proxy. The "WebSocket closed without opened" errors were NOT benign: they surfaced as unhandled rejections that tripped Replit's runtime-error overlay ("artifact crashed"). Never go back to `hmr: false`; if HMR must be constrained, attach it to the app's own HTTP server instead. The optimizeDeps.include list below is kept as belt-and-braces.

**Root cause (historical, when HMR was off):** HMR was disabled (`vite.config.ts` `server.hmr: false`). When Vite discovers a dependency it did not pre-bundle at startup and re-optimizes it mid-session, it normally tells the browser to do a full reload over the HMR WebSocket. With HMR off that reload never arrives, so the page keeps running the *stale* optimized chunks while newly-imported modules pull a *second* copy of React/emotion (different `?v=` hash) → two React instances → invalid hook call on the next hook (here it surfaced first in `useDomainIds` inside `ApprovalsDetailModal`).

**Two things that trigger a re-optimize:** (1) a stale `node_modules/.vite` cache left over from before a merge/dep change; (2) a third-party dep reached for the first time mid-session that was not pre-bundled at startup.

**Fix (durable):**
- Pre-bundle ALL third-party deps in `optimizeDeps.include` so Vite never re-optimizes mid-session (include the heavy/deferred ones: `@mui/x-date-pickers` + its sub-paths, `framer-motion`, `date-fns`, `dompurify`, `react-froala-wysiwyg`, `froala-editor`, `html2pdf.js`, `jszip`, plus `react/jsx-runtime` + `react/jsx-dev-runtime` so the JSX runtime lands in the single React chunk).
- After editing the include list, `rm -rf node_modules/.vite` then restart the `Start application` workflow.

**How to apply / gotchas:**
- When a new third-party dep is added to the client, add it to `optimizeDeps.include` too.
- Do NOT set `optimizeDeps.noDiscovery: true` as the fix — with HMR off it sounds tempting, but it makes the include list mandatory-complete; any dep left off is then served unbundled and can break (CJS) — more brittle, not less. The app currently has a fully static import graph (no `React.lazy`/dynamic `import()`), so startup crawl + explicit includes is the safe combination.
- This is dev-only. Production (`pnpm run start`) serves a real Rollup build and is unaffected.
