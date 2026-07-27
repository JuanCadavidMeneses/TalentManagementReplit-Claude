import { Box, Chip, Typography } from '@mui/material';
import { IqorModal, IqorPrimaryButton } from '@/components/iqorDialog';
import { JobPostingLinkPanel } from './JobPostingLinkPanel';

const postingStatusMap: Record<string, { bg: string; text: string }> = {
  'Internal': { bg: 'var(--background-info-subtle)', text: 'var(--text-info-main)' },
  'External': { bg: 'var(--background-success-subtle)', text: 'var(--text-success-main)' },
};

interface JobPostingPublishedModalProps {
  open: boolean;
  link: string;
  onDone: () => void;
  postingType?: string;
  isRemote?: boolean | null;
  requisition?: { requisitionId?: string; jobTitle?: string; jobPostingEndDate?: string | null } | null;
  onlyEndDateChanged?: boolean;
  endDate?: string;
}

function formatEndDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

export function JobPostingPublishedModal({ open, link, onDone, postingType, isRemote, requisition, onlyEndDateChanged, endDate }: JobPostingPublishedModalProps) {
  const normalizedType = postingType === 'Internal' ? 'Internal' : 'External';
  const statusStyle = postingStatusMap[normalizedType];
  const statusLabel = isRemote === true ? `${normalizedType} - Remote` : normalizedType;

  const subtitle =
    requisition?.requisitionId || requisition?.jobTitle
      ? `${requisition?.requisitionId || ''} \u00B7 ${requisition?.jobTitle || ''}`
      : undefined;

  return (
    <IqorModal
      open={open}
      onClose={onDone}
      maxWidth="md"
      testId="job-posting-published-modal"
      hideCloseButton
      title={
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)' }} data-testid="job-posting-published-modal__title">
          <Box component="span">Generate Job Posting</Box>
          <Chip className="font-style-8"
            label={statusLabel}
            size="small"
            data-testid="job-posting-published-modal__status-chip"
            sx={{
              backgroundColor: statusStyle.bg,
              color: statusStyle.text,
              height: "var(--spacing-24)",
              borderRadius: 'var(--border-radius-pill)',
            }}
          />
        </Box>
      }
      subtitle={subtitle}
      actions={
        <IqorPrimaryButton
          onClick={onDone}
          data-testid="job-posting-published-modal__done-button"
          sx={{
            backgroundColor: 'var(--background-primary-main)',
            '&:hover': { backgroundColor: 'var(--background-primary-main)' },
          }}
        >
          Done
        </IqorPrimaryButton>
      }
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-16)' }} data-testid="job-posting-published-modal__body">
        {onlyEndDateChanged && endDate ? (
          <Typography
            className="font-style-11"
            data-testid="job-posting-published-modal__inactivation-message"
            sx={{ color: 'var(--text-harder)' }}
          >
            The job posting will be inactivated as of {formatEndDate(endDate)}.
          </Typography>
        ) : (
          <>
            <Typography className="font-style-11" sx={{ color: 'var(--text-harder)' }} data-testid="job-posting-published-modal__success-message">
              Your job posting has been published successfully. Share the link below with candidates to apply:
            </Typography>

            <JobPostingLinkPanel link={link} testIdPrefix="job-posting-published-modal" />
          </>
        )}
      </Box>
    </IqorModal>
  );
}
