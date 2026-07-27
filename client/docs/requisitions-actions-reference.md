# Requisitions Tracker — Actions Column Reference

Source: `client/src/pages/recruiting/requisitions/Requisitions.tsx` (Actions column, `getRowActions()`, `renderPinnedAction()`).

The Actions column is sticky-right. Which icons appear depends on the requisition's **status**, **category** (Agent/Hourly, Exempt/Salary, Contingent Worker, Confidential), **posting state**, and **candidate count**. A maximum of **4** icons are pinned inline; extras collapse into a **View More** (⋮ `MoreVertIcon`) overflow menu.

---

## 1. Actions by Requisition State

### A. Confidential requisitions (`isConfidential === true`)

| Action | Icon | Color | Visibility | Flow |
|---|---|---|---|---|
| Create Candidate | `AddEmployeeBorderFilled.svg` | `--icon-primary-main` | Always | Opens the **Assign Candidate** full-page editor (`AssignCandidateView`) to create a candidate profile for the requisition. |
| View Candidates | `DirectReportsBorderFilled.svg` | `--icon-primary-main` | Always | Opens the **Candidates List** view (confidential mode); fetches candidates via `/api/confidential-candidates/by-requisition/:id`. |
| Clone Requisition | `CopyBorderFilled.svg` | `--icon-primary-main` | Always | Computes the next sequential Requisition ID, copies all fields (omits `id`, `createdAt`, `approvals`, links), opens the **Requisition Detail** modal pre-filled with status `Pending Approval`. |

### B. Status = `Pending Approval` (non-confidential)

| Action | Icon | Color | Visibility | Flow |
|---|---|---|---|---|
| Approve | `CheckCircleBorderFilled.svg` (green check in circle) | `--icon-success-main`, hover bg `--icon-success-subtle` | Only if the current user is a pending approver (`currentUserCanDecide(req.approvals)`) | Opens the **Approve** confirmation modal with an optional **Comment** field (`approveComment`); on confirm, marks the user's approval `Approved` via `PUT /api/requisitions/:id`. When all approvers approve, status moves to `Open`. |
| Reject | `CancelBorderFilled.svg` (red X in circle) | `--icon-error-main`, hover bg `--icon-error-subtle` | Only if the current user is a pending approver | Opens the **Decline** modal with a required **Reason** field (`declineReason`); on confirm, records the rejection and status moves to `Rejected`. |
| View Approval Details | `ApprovalBorderFilled.svg` (blue check in box) | `--icon-primary-main` | Always | Opens the **Approvals Detail** modal (`ApprovalsDetailModal`) showing the approval chain: approver name, role, decision, date, status, comments. |

### C. Status = `Rejected` (non-confidential)

| Action | Icon | Color | Visibility | Flow |
|---|---|---|---|---|
| View Approval Details | `ApprovalBorderFilled.svg` | `--icon-primary-main` | Always | Opens the Approvals Detail modal (shows the rejection reason). |
| Clone Requisition | `CopyBorderFilled.svg` | `--icon-primary-main` | Always | Same clone flow as above — the usual path to resubmit a rejected requisition. |

### D. Status = `Closed`

| Action | Icon | Color | Visibility | Flow |
|---|---|---|---|---|
| View Approval Details | `ApprovalBorderFilled.svg` | `--icon-primary-main` | Always | Opens the Approvals Detail modal. |
| Clone Requisition | `CopyBorderFilled.svg` | `--icon-primary-main` | Always | Standard clone flow. |

### E. Status = `Open` / `Cancelled` (non-confidential) — pinned set

Pinned order (max 4, remainder goes to View More ⋮):

| # | Action | Icon | Color | Visibility | Flow |
|---|---|---|---|---|---|
| 1 | View Approval Details | `ApprovalBorderFilled.svg` | `--icon-primary-main` | Always | Opens the Approvals Detail modal. |
| 2 | View Job Postings | `JobPostingBorderFilled.svg` | `--icon-primary-main` | Not Contingent Worker; for `Cancelled` only if it has posting content or is posted; hidden while `Pending Approval` | Opens the **Job Postings** list modal. From there the user can create/edit a posting (opens `JobPostingEditor`). "Posted" is derived from live `postingStatusLabels` (fallback: `postingStatus` = Internally/Externally Posted). |
| 3 | Clone Requisition | `CopyBorderFilled.svg` | `--icon-primary-main` | Always | Standard clone flow. |
| 4 | Close Requisition | `CloseRequisitionBorderFilled.svg` | `--icon-primary-main` | Only if status is not `Closed` and not `Cancelled` | Opens the **Close Requisition** modal (`CloseRequisitionModal`) with fields **Close Reason** and confirmation; sets status to `Closed`. |
| 5 | Cancel Requisition | `CancelRequisitionBorderFilled.svg` | `--icon-error-main` (red) | Only if status is exactly `Open` | Opens the **Cancel Requisition** modal with a required **Cancellation Reason** field (`cancelReason`); on confirm `PUT /api/requisitions/:id` sets status `Cancelled` and appends a `{action: 'Cancelled', reason, timestamp}` entry to `approvals`. |

Additional row actions that join the set via `getRowActions()` (pinned if room, otherwise in View More ⋮):

| Action | Icon | Color | Visibility | Flow |
|---|---|---|---|---|
| Create Candidate | `AddEmployeeBorderFilled.svg` | `--icon-primary-main` | Only `Open` **Contingent Worker** requisitions | Opens the Assign Candidate full-page editor. |
| View Candidates | `DirectReportsBorderFilled.svg` | `--icon-primary-main` | Candidate count > 0, or any Contingent Worker requisition | Contingent Worker → opens the Candidates List view; other categories → navigates to **Talent Pipeline** filtered by the requisition. |
| View More | `MoreVertIcon` (MUI, vertical ⋮) | `--icon-primary-main` | Only when more than 4 actions apply | Opens the overflow actions menu (`Menu`) with the remaining items. |

---

## 2. Icon Inventory

| Icon file (`client/src/assets/icons/`) | Rendered as | Used for |
|---|---|---|
| `CheckCircleBorderFilled.svg` | Green circle check | Approve |
| `CancelBorderFilled.svg` | Red circle X | Reject |
| `ApprovalBorderFilled.svg` | Blue/navy check-in-box | View Approval Details |
| `CopyBorderFilled.svg` | Duplicate/copy | Clone Requisition |
| `JobPostingBorderFilled.svg` | Job posting | View Job Postings |
| `CloseRequisitionBorderFilled.svg` | Close requisition | Close Requisition |
| `CancelRequisitionBorderFilled.svg` | Cancel requisition (red) | Cancel Requisition |
| `AddEmployeeBorderFilled.svg` | Add person | Create Candidate |
| `DirectReportsBorderFilled.svg` | People/group | View Candidates |
| `MoreVertIcon` (MUI component) | Vertical ellipsis ⋮ | View More overflow menu |

All SVG icons render at 20×20 px via CSS `mask` on a `Box`, tinted with the semantic color tokens noted above. Each icon has an arrow **Tooltip** with the action name, and disabled icons render at 40% opacity (disabled items are also filtered out of the row set).

---

## 3. Modal Fields Triggered by Actions

| Modal | Fields |
|---|---|
| Approve | Comment (optional, `approveComment`) |
| Decline / Reject | Reason (required, `declineReason`) |
| Cancel Requisition | Cancellation Reason (required, `cancelReason`) |
| Close Requisition | Close Reason + confirmation (`CloseRequisitionModal`) |
| Approvals Detail | Read-only: Approver Name, Role, Decision, Date, Status, Comments; rejection/cancellation entries include Reason and Timestamp |
| Clone → Requisition Detail | Full requisition form pre-filled; new sequential Requisition ID; status reset to `Pending Approval`; approvals cleared |

---

## 4. Flow Summary

```
Pending Approval ──Approve (all approvers)──▶ Open
Pending Approval ──Reject──▶ Rejected ──Clone──▶ new Pending Approval
Open ──Close Requisition──▶ Closed
Open ──Cancel Requisition──▶ Cancelled
Open (Contingent/Confidential) ──Create Candidate──▶ Candidate profile ──▶ View Candidates
Open ──View Job Postings──▶ create/edit posting ──▶ Internally/Externally Posted
Any state ──Clone──▶ copy with next ID, status Pending Approval
```

Test IDs follow `requisitions__<action>-<requisitionId>` (e.g. `requisitions__approve-action-56044`, `requisitions__row-action-close-56025`, `requisitions__more-actions-button-56017`).
