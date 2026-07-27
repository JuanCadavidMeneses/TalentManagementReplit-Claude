# Requisition Row Actions — Visibility by Status

Source: `client/src/pages/recruiting/requisitions/Requisitions.tsx`
(`getRowActions` ~line 1183, `actionsColumn` ~line 1330)

The **Actions** column (the icons at the end of each requisition row — approve,
clone, job postings, close, cancel, and the `⋮` "View More" kebab) changes based
on **two** things:

1. The requisition **Type** (category): `Agent/Hourly`, `Exempt/Salary`,
   `Contingent Worker`, or `Confidential`.
2. The requisition **Status**: `Pending Approval`, `Open`, `Closed`, `Cancelled`,
   or `Rejected`.

Some actions are also gated by extra conditions (candidate count, posting content,
and whether the current user is an approver).

### How "Type" is determined (`getReqCategory`)

```ts
if (req.isConfidential === true || req.posting === 'Confidential') return 'Confidential';
if (req.requisitionCategory === 'Contingent Worker')              return 'Contingent Worker';
if (req.requisitionCategory === 'Exempt')                         return 'Exempt';   // shown as "Exempt/Salary"
return 'Agent/Hourly';   // default
```

**Type takes priority over status in one case:** a **Confidential** requisition
ignores all status-based logic and always shows the same three actions
(see the Confidential section below).

---

## Quick reference — which actions show per status

Legend: ✅ shown · ⚪ conditional (see notes) · — hidden

| Action | Pending Approval | Open (active) | Closed | Cancelled | Rejected | Confidential (any) |
|---|:--:|:--:|:--:|:--:|:--:|:--:|
| **Approve** | ⚪¹ | — | — | — | — | — |
| **Reject** | ⚪¹ | — | — | — | — | — |
| **View Approval Details** | ✅ | ✅ | ✅ | ✅ | ✅ | — |
| **Clone Requisition** | — | ✅ | ✅ | ✅ | ✅ | ✅ |
| **View Job Postings** | — | ⚪² | — | ⚪³ | — | — |
| **Close Requisition** | — | ✅ | — | — | — | — |
| **Cancel Requisition** | — | ✅ | — | — | — | — |
| **Create Candidate** | — | ⚪⁴ | — | — | — | ✅ |
| **View Candidates** | — | ⚪⁵ | — | ⚪⁵ | — | ✅ |

**Notes**
1. **Approve / Reject** only appear if the current user is a pending approver —
   `currentUserCanDecide(req.approvals)` is true.
2. **View Job Postings** (Open): shown when `showPostingItem` is true —
   i.e. the requisition is **not** a Contingent Worker requisition.
   Its icon opens the existing posting if posted, otherwise the create-posting flow.
3. **View Job Postings** (Cancelled): shown only if the requisition already has
   posting content or was posted (`hasPostingContent || isPosted`).
4. **Create Candidate** (Open): shown only for **Contingent Worker** requisitions.
   (Non-contingent requisitions create candidates from the Talent Pipeline instead.)
5. **View Candidates**: shown when the requisition has at least one candidate
   (`reqCandidateCount > 0`) **or** it is a Contingent Worker requisition.

---

## Quick reference — which actions show per type

This table assumes an **Open** requisition (the status where the most actions
appear). `Confidential` is the exception — it ignores status entirely.

Legend: ✅ shown · ⚪ conditional · — hidden

| Action | Agent/Hourly | Exempt/Salary | Contingent Worker | Confidential |
|---|:--:|:--:|:--:|:--:|
| **View Approval Details** | ✅ | ✅ | ✅ | — |
| **Clone Requisition** | ✅ | ✅ | ✅ | ✅ |
| **View Job Postings** | ✅ | ✅ | — | — |
| **Close Requisition** | ✅ | ✅ | ✅ | — |
| **Cancel Requisition** | ✅ | ✅ | ✅ | — |
| **Create Candidate** | — | — | ✅ | ✅ |
| **View Candidates** | ⚪¹ | ⚪¹ | ✅ | ✅ |
| **Approve / Reject** | ⚪² | ⚪² | ⚪² | — |

**Notes**
1. **View Candidates** (Agent/Hourly & Exempt): shown only when the requisition
   already has at least one candidate (`reqCandidateCount > 0`). For these types
   candidates are created from the **Talent Pipeline**, not the row.
2. **Approve / Reject**: only on `Pending Approval` status **and** only if the
   current user is an approver — independent of type (but never on Confidential,
   which has no status-based actions).

### Key differences by type

- **Agent/Hourly** and **Exempt/Salary** behave **identically** for actions —
  neither is Contingent Worker nor Confidential, so both get the full posting +
  close/cancel + clone + approvals set, and **no** "Create Candidate" on the row.
- **Contingent Worker** is the only non-confidential type that shows
  **Create Candidate** on the row (when Open) and **View Candidates** always.
  It **never** shows **View Job Postings** (`showPostingItem` requires
  `!isContingentWorker`).
- **Confidential** overrides everything: exactly **Create Candidate**,
  **View Candidates**, **Clone Requisition** — regardless of status, and with no
  approvals / posting / close / cancel actions.

---

## Behaviour per status (detail)

### Pending Approval (non-confidential)
Inline icons only — this is a dedicated layout, not the pinned/kebab system:
- **Approve** — green check (`CheckCircleBorderFilled`), only if `currentUserCanDecide(req.approvals)`. Opens the approve dialog.
- **Reject** — red cancel (`CancelBorderFilled`), only if `currentUserCanDecide(req.approvals)`. Opens the decline dialog.
- **View Approval Details** — always. Opens the Approvals detail modal.

While Pending Approval, Job Postings / Close / Cancel are computed as **disabled**
and therefore filtered out (they never render at this status).

### Rejected (non-confidential)
Inline icons only:
- **View Approval Details**
- **Clone Requisition**

### Closed
Inline icons only:
- **View Approval Details**
- **Clone Requisition**

### Open (and any other "active" state) — pinned + kebab
This is the full pinned/overflow layout. Actions are assembled, then up to **4**
are pinned to the row; the rest collapse into the `⋮` **View More** kebab.

Always present:
- **View Approval Details** (pinned first)
- **Clone Requisition** (pinned)

Conditionally present (via `getRowActions`):
- **View Job Postings** — if `showPostingItem` (not a Contingent Worker req)
- **Close Requisition** — if `showCancelClose` (`!isClosed && !isCancelled`)
- **Cancel Requisition** — if `showCancelClose` **and** status is exactly `Open`
- **Create Candidate** — if `Open && Contingent Worker`
- **View Candidates** — if `candidateCount > 0 || Contingent Worker`

**Pinning rule:** `MAX_TOTAL = 4`. Pinned order is
`View Approval Details → View Job Postings → Clone → Close → Cancel`.
If there are more actions than fit (or any overflow actions like Create/View
Candidates exist), the 4th slot becomes the `⋮` **View More** kebab and the extras
move inside it.

### Cancelled
Uses the same pinned/kebab layout as Open, but because `isCancelled` is true:
- **Close** and **Cancel** are hidden (`showCancelClose` is false).
- **View Job Postings** shows only if `hasPostingContent || isPosted`.
- **View Approval Details** and **Clone** still show.
- **View Candidates** shows if `candidateCount > 0` (or contingent).

### Confidential requisitions (any status)
`req.isConfidential === true` short-circuits all status logic. Exactly three
actions, always:
- **Create Candidate**
- **View Candidates**
- **Clone Requisition**

---

## Gating conditions (verbatim from code)

```ts
const isPendingApproval = req.status === 'Pending Approval';
const isOpen            = req.status === 'Open';
const isClosed          = req.status === 'Closed';
const isCancelled       = req.status === 'Cancelled';
const isContingentWorker = getReqCategory(req) === 'Contingent Worker';

const hasPostingContent = ((req.jobPostingContent ?? '').toString().trim().length > 0);
const isPosted = liveLabels.length > 0
  || req.postingStatus === 'Externally Posted'
  || req.postingStatus === 'Internally Posted';

const showPostingItem = !isContingentWorker
  && (isCancelled ? (hasPostingContent || isPosted)
                  : (!isClosed || hasPostingContent || isPosted));
const showCancelClose = !isClosed && !isCancelled;

// Create Candidate:  isOpen && isContingentWorker
// View Candidates:   reqCandidateCount > 0 || isContingentWorker
// View Job Postings: showPostingItem            (disabled while isPendingApproval)
// Close:             showCancelClose            (disabled while isPendingApproval)
// Cancel:            showCancelClose            (disabled while isPendingApproval || status !== 'Open')

return actions.filter((a) => !a.disabled);  // disabled actions are dropped
```

---

## Action → icon & handler reference

| Action | Icon asset | Icon color | Handler |
|---|---|---|---|
| Approve | `CheckCircleBorderFilled` | `--icon-success-main` | opens approve dialog |
| Reject | `CancelBorderFilled` | `--icon-error-main` | opens decline dialog |
| View Approval Details | `ApprovalBorderFilled` | `--icon-primary-main` | `handleApproveRequisition` |
| Clone Requisition | `CopyBorderFilled` | `--icon-primary-main` | `handleCloneRequisition` |
| Create Candidate | `AddEmployeeBorderFilled` | `--icon-primary-main` | `handleAssignCandidate` |
| View Candidates | `DirectReportsBorderFilled` | `--icon-primary-main` | pipeline / confidential list |
| View Job Postings | `JobPostingBorderFilled` | `--icon-primary-main` | `handleJobPosting` / `handleCreateJobPosting` |
| Close Requisition | `CloseRequisitionBorderFilled` | `--icon-primary-main` | `handleCloseRequisition` |
| Cancel Requisition | `CancelRequisitionBorderFilled` | `--icon-error-main` | `handleCancelRequisition` |
| View More (kebab) | `MoreVertIcon` (MUI) | `--icon-primary-main` | opens overflow menu |

Each pinned icon is a 20×20 mask-image `Box` inside a `size="small"` `IconButton`
(`padding: var(--spacing-4)`), tooltip-wrapped with its label; disabled icons render
at `opacity: 0.4`.
