---
name: Seed FK target self-containment
description: Candidate/child seeds must own or guarantee their requisition FK targets — never reuse req IDs that exist only because the UI created them.
---

# Seed FK target self-containment

When a seed inserts child rows (e.g. candidates) that FK-reference a requisition,
the referenced `requisition_id` must be guaranteed to exist on a fresh `SEED_RESET=1`
boot. Only two kinds of req IDs are safe to attach to:

1. Req IDs created by another seed file that runs **earlier** in the boot order
   (e.g. `seedRequisitions` 56001-56018, `seedAdditionalRequisitions` 56019-56037).
2. Req IDs the seed **creates itself** (own/dedicated reqs) before inserting children.

**Why:** A req ID that only exists in the live dev DB because someone created it in
the UI (e.g. 56047/56048) is NOT recreated on a fresh reseed. A seed that hard-codes
`createReq:false` against such an ID passes on the current DB but FK-fails on a fresh
`SEED_RESET`. This bit the Agent/Hourly country-examples seed.

**How to apply:** Give each entity an optional `preferredReqId` (reuse only if it
exists AND passes the same eligibility predicate the front-end uses) plus a mandatory
`ownReqId` in a reserved range that the seed creates on demand as a fallback. Resolve
`chosenReqId` = preferred-if-eligible else ensure-create own. Wrap each entity in
try/catch so one missing FK target can't abort the rest of the batch. Keep the child
idempotency key (e.g. `candidate_id`) stable so reruns never duplicate.
