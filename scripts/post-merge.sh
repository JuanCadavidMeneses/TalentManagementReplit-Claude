#!/bin/bash
set -e
pnpm install --frozen-lockfile 2>/dev/null || pnpm install
pnpm --filter @workspace/db run push-force

# Install the data-dictionary pre-commit hook so contributors get a warning
# when db-docs/schema_tables.sql drifts from the live schema.
HOOK_SRC="scripts/git-hooks/pre-commit"
HOOK_DST=".git/hooks/pre-commit"
if [ -f "$HOOK_SRC" ] && [ -d ".git/hooks" ]; then
  cp "$HOOK_SRC" "$HOOK_DST"
  chmod +x "$HOOK_DST"
fi
