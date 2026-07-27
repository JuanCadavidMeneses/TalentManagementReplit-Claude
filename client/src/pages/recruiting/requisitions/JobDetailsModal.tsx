import { Box, Chip } from "@mui/material";
import CalendarBorderFilledIcon from "@/assets/icons/CalendarBorderFilled.svg";
import SearchBorderFilledIcon from "@/assets/icons/SearchBorderFilled.svg";
import { IqorModal, IqorPrimaryButton } from "@/components/iqorDialog";

const svgIcon = (src: string, size: number, color: string) => ({
  display: "inline-block",
  width: size,
  height: size,
  minWidth: size,
  minHeight: size,
  flexShrink: 0,
  backgroundColor: color,
  mask: `url("${src}") no-repeat center`,
  maskSize: "contain",
  WebkitMask: `url("${src}") no-repeat center`,
  WebkitMaskSize: "contain",
});

interface JobDetailsModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: any) => void;
  requisition?: any;
}

export function JobDetailsModal({ open, onClose, onSave, requisition }: JobDetailsModalProps) {
  const job = {
    id: requisition?.requisitionId || '',
    title: requisition?.jobTitle || 'Position',
    department: requisition?.functionalArea || requisition?.department || '',
    location: requisition?.location || requisition?.workLocation || '',
    employmentType: requisition?.employeeClass || 'Full-Time',
    salaryRange: requisition?.targetedSalary
      ? `$${requisition.targetedSalary}`
      : (requisition?.minimumSalary && requisition?.maximumSalary
          ? `$${requisition.minimumSalary} - $${requisition.maximumSalary}`
          : 'Not specified'),
    description: requisition?.description || `We are looking for a talented ${requisition?.jobTitle || 'professional'} to join our team.`,
    requirements: requisition?.requirements || [],
    benefits: requisition?.benefits || [],
  };

  return (
    <IqorModal
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      testId="job-details-modal"
      title={job.title}
      subtitle={`${job.id} · ${job.department}`}
      bodySx={{ maxHeight: "70vh", display: "flex", flexDirection: "column", gap: "var(--spacing-16)" }}
      actions={
        <IqorPrimaryButton onClick={() => { onSave(requisition); onClose(); }} data-testid="job-details-modal__save-button">Save</IqorPrimaryButton>
      }
    >
      <Box sx={{ display: "flex", gap: "var(--spacing-8)", flexWrap: "wrap" }} data-testid="job-details-modal__chips">
        <Chip className="font-style-7"
          icon={<Box component="span" sx={svgIcon(CalendarBorderFilledIcon, 14, "var(--icon-neutral-main)")} />}
          label={job.employmentType}
          size="small"
          data-testid="job-details-modal__employment-type-chip"
          sx={{
            backgroundColor: "var(--background-neutral-soft)",
            height: "var(--spacing-28)",
          }}
        />
        <Chip className="font-style-7"
          icon={<Box component="span" sx={svgIcon(SearchBorderFilledIcon, 14, "var(--icon-neutral-main)")} />}
          label={job.location}
          size="small"
          data-testid="job-details-modal__location-chip"
          sx={{
            backgroundColor: "var(--background-neutral-soft)",
            height: "var(--spacing-28)",
          }}
        />
        <Chip className="font-style-7"
          label={job.salaryRange}
          size="small"
          data-testid="job-details-modal__salary-chip"
          sx={{
            backgroundColor: "var(--background-success-soft)",
            color: "var(--text-success-main)",
            height: "var(--spacing-28)",
          }}
        />
      </Box>

      <Box data-testid="job-details-modal__about-section">
        <Box className="font-style-12" sx={{ color: "var(--text-primary-main)", mb: "var(--spacing-8)" }}>
          About the Role
        </Box>
        <Box className="font-style-9" sx={{ color: "var(--text-primary-main)", lineHeight: 1.6 }}>
          {job.description}
        </Box>
      </Box>

      {Array.isArray(job.requirements) && job.requirements.length > 0 && (
        <Box data-testid="job-details-modal__requirements-section">
          <Box className="font-style-12" sx={{ color: "var(--text-primary-main)", mb: "var(--spacing-8)" }}>
            Requirements
          </Box>
          <Box component="ul" sx={{ m: 0, pl: "var(--spacing-16)" }} data-testid="job-details-modal__requirements-list">
            {job.requirements.map((req: string, i: number) => (
              <Box
                component="li"
                key={i}
                className="font-style-9"
                data-testid={`job-details-modal__requirements-list-item-${i}`}
                sx={{ color: "var(--text-primary-main)", mb: "var(--spacing-4)", lineHeight: 1.6 }}
              >
                {req}
              </Box>
            ))}
          </Box>
        </Box>
      )}

      {Array.isArray(job.benefits) && job.benefits.length > 0 && (
        <Box data-testid="job-details-modal__benefits-section">
          <Box className="font-style-12" sx={{ color: "var(--text-primary-main)", mb: "var(--spacing-8)" }}>
            Benefits
          </Box>
          <Box component="ul" sx={{ m: 0, pl: "var(--spacing-16)" }} data-testid="job-details-modal__benefits-list">
            {job.benefits.map((benefit: string, i: number) => (
              <Box
                component="li"
                key={i}
                className="font-style-9"
                data-testid={`job-details-modal__benefits-list-item-${i}`}
                sx={{ color: "var(--text-primary-main)", mb: "var(--spacing-4)", lineHeight: 1.6 }}
              >
                {benefit}
              </Box>
            ))}
          </Box>
        </Box>
      )}
    </IqorModal>
  );
}
