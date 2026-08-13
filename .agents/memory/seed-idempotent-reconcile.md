---
name: Seed idempotent reconcile for known rows
description: How to force specific seeded requisition rows to a known state when the seed otherwise only inserts missing rows
---

The requisition seed (`server/seed/seedRequisitions.ts`) only **inserts missing**
rows (matched by `requisitionId`) and early-returns once the table looks
"already seeded"; without `SEED_RESET=1` it never updates or deletes existing
rows. So editing a baseline row's fields (e.g. its `approvals`) has **no effect**
on a DB that already has that `requisitionId` — in dev or prod.

**Rule:** to guarantee a *specific* row converges to a known state on every boot
(both dev and prod), add a small idempotent reconcile block at the **top** of
`seedRequisitions()`, OUTSIDE the main try/early-return — model it on the existing
"56016 status fixup" block. Target rows by `requisitionId`, create-if-missing
else update only the fields you own (`status`, `approvals`). This stays
non-destructive to every other row.

**Why:** a normal restart keeps UI-created/edited data intact by design (see
`SEED_RESET` note in replit.md). Dedicated *test* requisitions that must always
start from a fixed state are the exception and need an explicit reconcile.

**How to apply:** used for the approval-flow test requisitions 56044/56045/56046
(current user `sarah.johnson` as approver). Also note `normalizeRequisitionFields`
rewrites `approvals[].approver` names → `firstname.lastname` domain IDs at seed
time, and the client's `isCurrentUserApprover` matches on either the name or the
domain id.
