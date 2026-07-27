import { useState } from "react";
import { Box, Chip, Typography, Snackbar, Alert } from "@mui/material";
import CopyBorderFilledUrl from "@/assets/icons/CopyBorderFilled.svg?url";
import { IqorModal, IqorPrimaryButton } from "@/components/iqorDialog";
import { isJobPostingExpired } from "./requisitionConstants";
import { JobPostingLinkPanel } from "./JobPostingLinkPanel";

interface JobPostingModalProps {
  open: boolean;
  onClose: () => void;
  requisition?: any;
  forceHideLink?: boolean;
  onExited?: () => void;
}

function sanitizeHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/on\w+="[^"]*"/gi, '')
    .replace(/on\w+='[^']*'/gi, '');
}

function formatDate(value?: string | null): string {
  if (!value) return '';
  const s = String(value).trim();
  if (!s) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(s);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function JobPostingModal({ open, onClose, requisition, forceHideLink = false, onExited }: JobPostingModalProps) {
  const [copySuccess, setCopySuccess] = useState(false);
  const postingStatus = requisition?.posting || 'None';
  const content = requisition?.jobPostingContent || '';
  const jobPostingLinkId: string | undefined =
    requisition?.jobPostingLinkId || requisition?.confidentialLinkId;
  // Apply link should only appear for postings that are exposed to external
  // candidates: Externally Posted. Internally Posted jobs are visible only
  // to internal employees through other channels and must not surface a
  // public /apply/<id> URL here. Confidential publishings keep their
  // existing behavior since they intentionally use the confidential share
  // link.
  const audienceStatus = requisition?.postingStatus;
  const isExternallyVisible = audienceStatus === 'Externally Posted';
  const showLink =
    !forceHideLink &&
    Boolean(jobPostingLinkId) &&
    (isExternallyVisible || postingStatus === 'Confidential') &&
    audienceStatus !== 'Internally Posted' &&
    !isJobPostingExpired(requisition?.jobPostingEndDate);
  const applyUrl = showLink && typeof window !== 'undefined'
    ? `${window.location.origin}/apply/${jobPostingLinkId}`
    : '';

  const postingStatusColors: Record<string, { bg: string; text: string }> = {
    'Not Posted': { bg: 'var(--background-neutral-subtle)', text: 'var(--text-neutral-main)' },
    'Externally Posted': { bg: 'var(--background-success-subtle)', text: 'var(--text-success-main)' },
    'Internally Posted': { bg: 'var(--background-info-subtle)', text: 'var(--text-info-main)' },
  };
  const chipLabel = audienceStatus || 'Not Posted';
  const statusColor = postingStatusColors[chipLabel] || postingStatusColors['Not Posted'];

  const handleCopyToClipboard = () => {
    if (!content) return;
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = sanitizeHtml(content);
    const plainText = tempDiv.textContent || tempDiv.innerText || '';
    navigator.clipboard.writeText(plainText);
    setCopySuccess(true);
  };

  const jobTitle = requisition?.jobTitle || '';
  const requisitionId = requisition?.requisitionId || '';
  const isRemotePosting = requisition?.jobPostingIsRemote === true;
  const countryText =
    requisition?.jobPostingCountry && String(requisition.jobPostingCountry).trim().length > 0
      ? String(requisition.jobPostingCountry).trim()
      : '';
  const locationText = isRemotePosting
    ? countryText
      ? `Remote, ${countryText}`
      : 'Remote'
    : [
        requisition?.jobPostingCity,
        requisition?.jobPostingState,
        requisition?.jobPostingCountry,
      ]
        .filter((p) => p && String(p).trim().length > 0)
        .join(', ');
  const cleanedHtml = sanitizeHtml(content);
  const startDate = formatDate(requisition?.jobPostingStartDate);
  const endDate = formatDate(requisition?.jobPostingEndDate);
  const employeeClass =
    (requisition?.employeeClass && String(requisition.employeeClass).trim()) || '';
  const postingTypeBase =
    (requisition?.jobPostingType && String(requisition.jobPostingType).trim()) ||
    (requisition?.requisitionType && String(requisition.requisitionType).trim()) ||
    '';
  const postingTypeLabel = postingTypeBase
    ? (isRemotePosting ? `${postingTypeBase} - Remote` : postingTypeBase)
    : '';

  const postedLine = startDate && endDate
    ? `Posted ${startDate} – ${endDate}`
    : startDate
      ? `Posted ${startDate}`
      : endDate
        ? `Posted ${endDate}`
        : '';

  return (
    <>
      <IqorModal
        open={open}
        onClose={onClose}
        maxWidth="md"
        testId="job-posting-modal"
        PaperProps={{ sx: { maxHeight: '85vh' } }}
        TransitionProps={onExited ? { onExited } : undefined}
        title={
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)' }} data-testid="job-posting-modal__title">
            <Box component="span">Job Posting</Box>
            <Chip className="font-style-8"
              label={chipLabel}
              size="small"
              data-testid="job-posting-modal__status-chip"
              sx={{
                backgroundColor: statusColor.bg,
                color: statusColor.text,
                height: "var(--spacing-24)",
                borderRadius: 'var(--border-radius-pill)',
              }}
            />
          </Box>
        }
        actions={chipLabel === 'Not Posted' ? null : (
          <IqorPrimaryButton
            onClick={handleCopyToClipboard}
            disabled={!content}
            data-testid="job-posting-modal__copy-clipboard-button"
            size="large"
            sx={{
              '&:hover .copy-icon': { backgroundColor: 'var(--icon-primary-main)' },
              '&.Mui-disabled .copy-icon': { backgroundColor: 'var(--icon-disabled)' },
            }}
            startIcon={
              <Box
                component="span"
                className="copy-icon"
                sx={{
                  display: 'inline-block',
                  width: 'var(--spacing-20)',
                  height: 'var(--spacing-20)',
                  backgroundColor: 'var(--icon-softer)',
                  mask: `url("${CopyBorderFilledUrl}") no-repeat center`,
                  maskSize: 'contain',
                  WebkitMask: `url("${CopyBorderFilledUrl}") no-repeat center`,
                  WebkitMaskSize: 'contain',
                  transition: 'background-color 0.15s ease',
                }}
              />
            }
          >
            Copy to Clipboard
          </IqorPrimaryButton>
        )}
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-16)' }} data-testid="job-posting-modal__body">
          {/* Section 1: Job Posting Link (read-only with copy icon). */}
          {showLink && (
            <Box data-testid="job-posting-modal__section-link">
              <JobPostingLinkPanel link={applyUrl} testIdPrefix="job-posting-modal" />
            </Box>
          )}

          {/* Section 2: Labeled key/value details list (spec-aligned) */}
          <Box
            data-testid="job-posting-modal__section-details"
            sx={{
              backgroundColor: "var(--background-neutral-soft)",
              borderRadius: "var(--border-radius-8)",
              p: "var(--spacing-16)",
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
              gridAutoFlow: { xs: "row", sm: "column" },
              gridTemplateRows: { xs: "none", sm: "repeat(4, auto)" },
              columnGap: "var(--spacing-16)",
              rowGap: "var(--spacing-8)",
            }}
          >
            {(() => {
              const dash = '';
              const detailRows: Array<{ field: string; label: string; value: string }> = [
                { field: 'job-title', label: 'Job Title', value: jobTitle || dash },
                { field: 'requisition-id', label: 'Req. ID', value: requisitionId || dash },
                { field: 'job-posting-location', label: 'Job Posting Location', value: locationText || dash },
                { field: 'employee-class', label: 'Employee Class', value: employeeClass || dash },
                { field: 'posting-type', label: 'Posting Type', value: postingTypeLabel || dash },
                { field: 'posting-start-date', label: 'Posting Start Date', value: startDate || dash },
                { field: 'posting-end-date', label: 'Posting End Date', value: endDate || dash },
              ];
              return detailRows.map((row) => (
                <Box
                  key={row.field}
                  data-testid={`job-posting-modal__detail-${row.field}`}
                  sx={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 'var(--spacing-8)',
                    minWidth: 0,
                  }}
                >
                  <Typography
                    className="font-style-9"
                    data-testid={`job-posting-modal__detail-${row.field}-label`}
                    sx={{
                      color: 'var(--text-neutral-main)',
                      flex: '0 0 var(--spacing-160)',
                      fontWeight: 'var(--font-weight-semi-bold)',
                    }}
                  >
                    {row.label}
                  </Typography>
                  <Typography
                    className="font-style-9"
                    data-testid={`job-posting-modal__detail-${row.field}-value`}
                    sx={{
                      color: 'var(--text-primary-main)',
                      wordBreak: 'break-word',
                      flex: 1,
                      minWidth: 0,
                    }}
                  >
                    {row.value}
                  </Typography>
                </Box>
              ));
            })()}
          </Box>

          {/* Section 3: Job posting summary HTML (header + body + footer when added). */}
          {content ? (
            <Box
              data-testid="job-posting-modal__content"
              sx={{
                fontFamily: 'var(--font-family)',
                fontSize: 'var(--font-size-5)',
                fontWeight: 'var(--font-weight-regular)',
                lineHeight: 'var(--line-height-default)',
                color: 'var(--text-primary-main)',
                '& script, & iframe, & object, & embed': { display: 'none' },
                '& a': { color: 'var(--text-info-main)' },
                '& > *:first-of-type': { marginTop: 0 },
                '& > *:first-of-type > *:first-of-type': { marginTop: 0 },
                '& h1, & h2, & h3, & h4, & h5, & h6': {
                  marginTop: 'var(--spacing-16)',
                  marginBottom: 'var(--spacing-8)',
                  fontFamily: 'var(--font-family)',
                  fontSize: 'var(--font-size-5) !important',
                  fontWeight: 'var(--font-weight-semi-bold)',
                  lineHeight: 'var(--line-height-default)',
                  color: 'var(--text-harder)',
                },
                '& p, & ul, & ol': {
                  marginTop: 0,
                  marginBottom: 'var(--spacing-8)',
                  fontFamily: 'var(--font-family)',
                  fontSize: 'var(--font-size-5) !important',
                  fontWeight: 'var(--font-weight-regular)',
                  lineHeight: 'var(--line-height-default)',
                  color: 'var(--text-primary-main)',
                },
                '& li, & span, & strong, & em, & b, & i': {
                  fontFamily: 'var(--font-family)',
                  fontSize: 'var(--font-size-5) !important',
                  lineHeight: 'var(--line-height-default)',
                },
              }}
              dangerouslySetInnerHTML={{ __html: cleanedHtml }}
            />
          ) : (
            <Box
              data-testid="job-posting-modal__sample-content"
              sx={{ display: "flex", flexDirection: "column", gap: "var(--spacing-16)" }}
            >
              <Box>
                <Box className="font-style-10" sx={{ color: "var(--text-harder)", mb: "var(--spacing-8)" }}>
                  About the Role
                </Box>
                <Box className="font-style-9" sx={{ color: "var(--text-primary-main)", lineHeight: 1.6 }}>
                  Join our team and play a key role in delivering exceptional service and results.
                  You will collaborate with cross-functional teams, drive operational excellence, and
                  contribute to initiatives that have a measurable impact on our customers and business.
                </Box>
              </Box>

              <Box>
                <Box className="font-style-10" sx={{ color: "var(--text-harder)", mb: "var(--spacing-8)" }}>
                  Key Responsibilities
                </Box>
                <Box
                  component="ul"
                  className="font-style-9"
                  sx={{
                    color: "var(--text-primary-main)",
                    lineHeight: 1.6,
                    pl: "var(--spacing-20)",
                    m: 0,
                    "& li": { mb: "var(--spacing-4)" },
                  }}
                >
                  <li>Manage day-to-day responsibilities and meet defined performance targets.</li>
                  <li>Collaborate with internal teams to deliver high-quality outcomes for customers.</li>
                  <li>Identify opportunities for process improvement and contribute to ongoing initiatives.</li>
                  <li>Document workflows, decisions, and outcomes in a clear and structured manner.</li>
                  <li>Stay current with industry trends, tools, and best practices.</li>
                </Box>
              </Box>

              <Box>
                <Box className="font-style-10" sx={{ color: "var(--text-harder)", mb: "var(--spacing-8)" }}>
                  Required Skills
                </Box>
                <Box
                  component="ul"
                  className="font-style-9"
                  sx={{
                    color: "var(--text-primary-main)",
                    lineHeight: 1.6,
                    pl: "var(--spacing-20)",
                    m: 0,
                    "& li": { mb: "var(--spacing-4)" },
                  }}
                >
                  <li>Strong written and verbal communication skills.</li>
                  <li>Ability to work independently and as part of a team.</li>
                  <li>Solid problem-solving skills and attention to detail.</li>
                  <li>Proficiency with standard productivity and collaboration tools.</li>
                </Box>
              </Box>

              <Box>
                <Box className="font-style-10" sx={{ color: "var(--text-harder)", mb: "var(--spacing-8)" }}>
                  Preferred Skills
                </Box>
                <Box
                  component="ul"
                  className="font-style-9"
                  sx={{
                    color: "var(--text-primary-main)",
                    lineHeight: 1.6,
                    pl: "var(--spacing-20)",
                    m: 0,
                    "& li": { mb: "var(--spacing-4)" },
                  }}
                >
                  <li>Prior experience in a similar role or industry.</li>
                  <li>Familiarity with relevant systems, tools, or platforms.</li>
                  <li>Bilingual or multilingual communication abilities.</li>
                </Box>
              </Box>

              <Box>
                <Box className="font-style-10" sx={{ color: "var(--text-harder)", mb: "var(--spacing-8)" }}>
                  Qualifications
                </Box>
                <Box
                  component="ul"
                  className="font-style-9"
                  sx={{
                    color: "var(--text-primary-main)",
                    lineHeight: 1.6,
                    pl: "var(--spacing-20)",
                    m: 0,
                    "& li": { mb: "var(--spacing-4)" },
                  }}
                >
                  <li>High school diploma or equivalent required; bachelor's degree preferred.</li>
                  <li>Minimum of 1–2 years of relevant professional experience.</li>
                  <li>Must be authorized to work in the country of employment.</li>
                </Box>
              </Box>

              <Box>
                <Box className="font-style-10" sx={{ color: "var(--text-harder)", mb: "var(--spacing-8)" }}>
                  Education & Experience
                </Box>
                <Box className="font-style-9" sx={{ color: "var(--text-primary-main)", lineHeight: 1.6 }}>
                  A combination of relevant education, certifications, and hands-on experience will be
                  considered. Candidates with a track record of delivering results in fast-paced
                  environments are encouraged to apply.
                </Box>
              </Box>

              <Box>
                <Box className="font-style-10" sx={{ color: "var(--text-harder)", mb: "var(--spacing-8)" }}>
                  Benefits
                </Box>
                <Box
                  component="ul"
                  className="font-style-9"
                  sx={{
                    color: "var(--text-primary-main)",
                    lineHeight: 1.6,
                    pl: "var(--spacing-20)",
                    m: 0,
                    "& li": { mb: "var(--spacing-4)" },
                  }}
                >
                  <li>Competitive compensation and performance-based incentives.</li>
                  <li>Comprehensive medical, dental, and vision coverage.</li>
                  <li>Paid time off, holidays, and wellness programs.</li>
                  <li>Career development, training, and internal mobility opportunities.</li>
                  <li>Inclusive and supportive workplace culture.</li>
                </Box>
              </Box>

              <Box>
                <Box className="font-style-10" sx={{ color: "var(--text-harder)", mb: "var(--spacing-8)" }}>
                  Equal Opportunity
                </Box>
                <Box className="font-style-9" sx={{ color: "var(--text-primary-main)", lineHeight: 1.6 }}>
                  iQor is an Equal Opportunity Employer. We celebrate diversity and are committed to
                  creating an inclusive environment for all employees.
                </Box>
              </Box>
            </Box>
          )}
        </Box>
      </IqorModal>

      <Snackbar
        open={copySuccess}
        autoHideDuration={2000}
        onClose={() => setCopySuccess(false)}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        data-testid="job-posting-modal__copy-snackbar"
      >
        <Alert severity="success" onClose={() => setCopySuccess(false)} data-testid="job-posting-modal__copy-alert">
          Job posting copied to clipboard.
        </Alert>
      </Snackbar>
    </>
  );
}
