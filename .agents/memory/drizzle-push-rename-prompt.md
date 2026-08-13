---
name: Drizzle push column rename prompt
description: drizzle-kit push crashes non-interactively when it detects a column rename; use manual SQL rename first
---

**Rule:** When a schema change renames a column, `pnpm --filter @workspace/db run push` throws in `promptColumnsConflicts` because the interactive "created or renamed?" prompt cannot render in a non-TTY shell (even with `--force`).

**Why:** drizzle-kit's rename disambiguation is TTY-only; the agent shell has no TTY, so the push dies before applying anything.

**How to apply:** Run the rename yourself first (`ALTER TABLE x RENAME COLUMN a TO b;` plus `SET DEFAULT` if the schema declares one) via executeSql, then re-run push — it should report "No changes detected", confirming schema and DB agree. Prod still flows through the Publish UI, which does show the rename confirmation.
