import { Box, Typography, Chip, IconButton } from "@mui/material";
import CloseBorderFilledUrl from "@/assets/icons/CloseBorderFilled.svg?url";
import RequisitionAgentHourlyBorderFilledUrl from "@/assets/icons/RequisitionAgentHourlyBorderFilled.svg?url";
import RequisitionExemptSalariedBorderFilledUrl from "@/assets/icons/RequisitionExemptSalariedBorderFilled.svg?url";
import RequisitionContingentBorderFilledUrl from "@/assets/icons/RequisitionContingentBorderFilled.svg?url";
import RequisitionConfidentialBorderFilledUrl from "@/assets/icons/RequisitionConfidentialBorderFilled.svg?url";

export type RequisitionTypology =
  | "Agent/Hourly"
  | "Exempt"
  | "Contingent Worker"
  | "Confidential";

const TYPOLOGY_PALETTE: Record<
  RequisitionTypology,
  { color: "teal" | "yellow" | "violet" | "orange"; icon: string; chipLabel: string }
> = {
  "Agent/Hourly": {
    color: "teal",
    icon: RequisitionAgentHourlyBorderFilledUrl,
    chipLabel: "Agent / Hourly",
  },
  Exempt: {
    color: "yellow",
    icon: RequisitionExemptSalariedBorderFilledUrl,
    chipLabel: "Exempt / Salaried",
  },
  "Contingent Worker": {
    color: "violet",
    icon: RequisitionContingentBorderFilledUrl,
    chipLabel: "Contingent Worker",
  },
  Confidential: {
    color: "orange",
    icon: RequisitionConfidentialBorderFilledUrl,
    chipLabel: "Confidential",
  },
};

interface RequisitionTypologyHeaderProps {
  category: RequisitionTypology;
  title: string;
  subtitle?: React.ReactNode;
  onClose?: () => void;
  closeDisabled?: boolean;
  extraChips?: React.ReactNode;
  showChip?: boolean;
  testIdPrefix?: string;
}

export function RequisitionTypologyHeader({
  category,
  title,
  subtitle,
  onClose,
  closeDisabled = false,
  extraChips,
  showChip = true,
  testIdPrefix = "requisition-typology-header",
}: RequisitionTypologyHeaderProps) {
  const hp = TYPOLOGY_PALETTE[category];
  const bgSubtle = `var(--background-extended-${hp.color}-subtle)`;
  const bgSoft = `var(--background-extended-${hp.color}-soft)`;
  const textHard = `var(--text-extended-${hp.color}-hard)`;
  const textMain = `var(--text-extended-${hp.color}-main)`;

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        px: "var(--spacing-24)",
        py: "var(--spacing-24)",
        backgroundColor: bgSubtle,
        borderRadius: "var(--border-radius-10)",
      }}
      data-testid={`${testIdPrefix}__root`}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: "var(--spacing-12)", minWidth: 0 }}>
        <Box
          sx={{
            width: "var(--spacing-40)",
            height: "var(--spacing-40)",
            minWidth: "var(--spacing-40)",
            minHeight: "var(--spacing-40)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: "var(--border-radius-8)",
            backgroundColor: `var(--background-extended-${hp.color}-main)`,
          }}
          data-testid={`${testIdPrefix}__icon-wrap`}
        >
          <Box
            component="span"
            sx={{
              display: "inline-block",
              width: "var(--spacing-24)",
              height: "var(--spacing-24)",
              backgroundColor: "var(--background-paper-main)",
              mask: `url("${hp.icon}") no-repeat center`,
              maskSize: "contain",
              WebkitMask: `url("${hp.icon}") no-repeat center`,
              WebkitMaskSize: "contain",
            }}
          />
        </Box>
        <Box sx={{ display: "flex", flexDirection: "column", gap: "var(--spacing-2)", minWidth: 0 }}>
          <Typography
            className="font-style-18"
            sx={{ color: textHard, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}
            data-testid={`${testIdPrefix}__title`}
          >
            {title}
          </Typography>
          {subtitle && (
            <Box
              className="font-style-9"
              sx={{ color: textMain, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}
              data-testid={`${testIdPrefix}__subtitle`}
            >
              {subtitle}
            </Box>
          )}
        </Box>
        {showChip && (
          <Chip
            className="font-style-8"
            label={hp.chipLabel}
            size="small"
            sx={{
              backgroundColor: bgSoft,
              color: textHard,
              border: `var(--stroke-1) solid ${textMain}`,
              height: "var(--spacing-24)",
              borderRadius: "var(--border-radius-pill)",
            }}
            data-testid={`${testIdPrefix}__chip`}
          />
        )}
        {extraChips}
      </Box>
      {onClose && (
        <IconButton
          onClick={closeDisabled ? undefined : onClose}
          aria-label="Close"
          disabled={closeDisabled}
          data-testid={`${testIdPrefix}__close`}
          sx={{
            width: "var(--spacing-32)",
            height: "var(--spacing-32)",
            color: textHard,
            opacity: closeDisabled ? 0.4 : 1,
            "&:hover": { backgroundColor: closeDisabled ? "transparent" : bgSoft },
          }}
        >
          <Box
            component="span"
            sx={{
              display: "inline-block",
              width: "var(--spacing-24)",
              height: "var(--spacing-24)",
              backgroundColor: textHard,
              mask: `url("${CloseBorderFilledUrl}") no-repeat center`,
              maskSize: "contain",
              WebkitMask: `url("${CloseBorderFilledUrl}") no-repeat center`,
              WebkitMaskSize: "contain",
            }}
          />
        </IconButton>
      )}
    </Box>
  );
}
