---
name: AI document verification decisions
description: Durable behavioral rules for candidate-document AI verification.
---

- Manual verification always trumps AI status: AI may only move a document between pipeline states (uploaded/validated/rejected); a human "verified" flag is set exclusively by recruiters, is displayed above any AI state, and AI must never set or clear it.
- **Why:** recruiters need a human sign-off layer above AI; both recruiter document views assume this split.
- Applying AI-extracted values to a candidate profile must use only server-stored extraction results for that specific document — never caller-supplied values — and document routes must be scoped to the owning candidate.
- **Why:** completion review rejected the first version for cross-candidate access and value-injection risk; regression tests enforce these rules.
- Extracted government-ID values must be masked in server logs (keep last ~3 chars).
- Drizzle `ne(col, x)` (SQL `<>`) silently drops NULL rows; wrap nullable columns with `or(isNull(col), ne(col, x))` or seeds/queries match nothing.
