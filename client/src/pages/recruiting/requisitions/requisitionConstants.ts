export const REQUISITION_TYPES = [
  'Attrition Replacement',
  'Attrition Replacement - Urgent',
  'Career Advancement Replacement',
  'Career Advancement - Urgent',
  'Growth- Ramp',
  'Growth- Urgent',
  'Other - Urgent',
  'Prior Recruiting Deficit',
];

/**
 * Public apply links are only shared for postings that are exposed to
 * external candidates: 'Externally Posted'. Internally Posted requisitions
 * reach candidates through internal channels and must never produce a
 * /apply/<id> URL from the Share dialog or the View Job Posting modal,
 * even if the row carries a non-null jobPostingLinkId.
 */
export function isExternallyVisiblePostingStatus(
  postingStatus?: string | null,
): boolean {
  return postingStatus === 'Externally Posted';
}

/**
 * Returns the public /apply/<id> URL for a requisition, or '' when the
 * requisition is not eligible for an external apply link (internal-only,
 * expired, or missing link id). Pure helper so the gating rule can be
 * unit-tested independently of the Requisitions page render tree.
 */
export function buildShareApplyLink(args: {
  origin: string;
  postingStatus?: string | null;
  jobPostingLinkId?: string | null;
  jobPostingEndDate?: string | null;
}): string {
  const { origin, postingStatus, jobPostingLinkId, jobPostingEndDate } = args;
  if (!jobPostingLinkId) return '';
  if (isJobPostingExpired(jobPostingEndDate)) return '';
  if (!isExternallyVisiblePostingStatus(postingStatus)) return '';
  return `${origin}/apply/${jobPostingLinkId}`;
}

export function isJobPostingExpired(endDate?: string | null): boolean {
  if (!endDate) return false;
  const trimmed = String(endDate).trim();
  if (!trimmed) return false;
  const isoDateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  let endDay: Date;
  if (isoDateMatch) {
    const [, y, m, d] = isoDateMatch;
    endDay = new Date(Number(y), Number(m) - 1, Number(d));
  } else {
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) return false;
    endDay = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  }
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return endDay.getTime() < today.getTime();
}
