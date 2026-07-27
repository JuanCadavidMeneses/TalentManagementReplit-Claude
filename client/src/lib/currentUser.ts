import CurrentUserAvatar from "@/assets/avatars/PHLFemaleAvatar10.png";

export interface CurrentUserData {
  firstName: string;
  lastName: string;
  domainId: string;
  initials: string;
  avatar: string;
  role: string;
}

export const CURRENT_USER: CurrentUserData = {
  firstName: "Sarah",
  lastName: "Johnson",
  domainId: "sarah.johnson",
  initials: "SJ",
  avatar: CurrentUserAvatar,
  role: "Hiring Manager",
};

export function getCurrentUserFullName(): string {
  return `${CURRENT_USER.firstName} ${CURRENT_USER.lastName}`;
}

export function isCurrentUserApprover(approver: {
  approverName?: string;
  approver?: string;
  approverDomainId?: string;
  domainId?: string;
}): boolean {
  const name = String(approver?.approverName || approver?.approver || "")
    .trim()
    .toLowerCase();
  const domain = String(approver?.approverDomainId || approver?.domainId || "")
    .trim()
    .toLowerCase();
  const fullName = getCurrentUserFullName().toLowerCase();
  const userDomain = CURRENT_USER.domainId.toLowerCase();
  if (!name && !domain) return false;
  return (
    name === fullName ||
    name === userDomain ||
    name === "current user" ||
    domain === userDomain
  );
}

/**
 * True when an approval entry is still awaiting a decision. Tolerates both the
 * seed shape ({ status }) and the UI shape ({ status, decision }), and treats
 * empty strings as pending.
 */
export function isApprovalPending(approver: {
  status?: string;
  decision?: string;
}): boolean {
  const s = String(approver?.status || "").toLowerCase();
  const d = String(approver?.decision || "").toLowerCase();
  return (s === "" || s === "pending") && (d === "" || d === "pending");
}

/**
 * True only when the current logged-in user is listed as an approver on this
 * requisition AND still has a pending decision. Drives both the approve/reject
 * action visibility and the guard that prevents acting twice.
 */
export function currentUserCanDecide(approvals: unknown): boolean {
  if (!Array.isArray(approvals)) return false;
  return approvals.some(
    (a: any) => isApprovalPending(a) && isCurrentUserApprover(a),
  );
}
