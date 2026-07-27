import { Box, Typography } from "@mui/material";
import type { SxProps, Theme } from "@mui/material";

/* ============================= Types ============================= */

export type SalaryCalcGeo = "PHL" | "IND";

export const GEO_META: Record<
  SalaryCalcGeo,
  { country: string; engineLabel: string; badge: string }
> = {
  PHL: { country: "Philippines", engineLabel: "VERBAL OFFER", badge: "PH" },
  IND: { country: "India", engineLabel: "CTC MODEL", badge: "IN" },
};

export interface PhlMarketSegmentForm {
  id: string;
  name: string;
  description: string;
  defaultIncreasePct: string;
  salaryInputActivated: boolean;
}

export interface PhlAllowanceForm {
  id: string;
  name: string;
  amount: string;
  currency: string;
  frequency: string;
}

export interface PhlConfigForm {
  marketSegments: PhlMarketSegmentForm[];
  timeMultipliers: {
    hoursPerDay: string;
    daysPerMonth: string;
    daysPerYear: string;
  };
  allowances: PhlAllowanceForm[];
}

export interface IndConfigForm {
  hoursSalaryStructure: {
    workingHoursPerMonth: string;
    basicPctOfMonthlyBase: string;
    adhocPctOfBasic: string;
    hraPctOfBasic: string;
  };
  providentFund: {
    pfContributionRatePct: string;
    pfThreshold: string;
  };
  esic: {
    grossThreshold: string;
    employeeRatePct: string;
    employerRatePct: string;
  };
  gratuityBonus: {
    gratuityRatePct: string;
    statutoryBonusRatePct: string;
    bonusCapBasic: string;
  };
  insurance: {
    accidentalInsuranceMonthly: string;
    termInsuranceMonthly: string;
  };
}

export const ALLOWANCE_CURRENCIES = ["PHP", "USD"];
export const ALLOWANCE_FREQUENCIES = ["Monthly", "One-time"];

/* ======================= Config <-> Form ========================= */

const numToStr = (v: unknown) => (v === null || v === undefined ? "" : String(v));

export function phlConfigToForm(config: any): PhlConfigForm {
  return {
    marketSegments: (config?.marketSegments ?? []).map((s: any) => ({
      id: String(s.id ?? s.name ?? Math.random().toString(36).slice(2)),
      name: String(s.name ?? ""),
      description: String(s.description ?? ""),
      defaultIncreasePct: numToStr(s.defaultIncreasePct),
      salaryInputActivated: !!s.salaryInputActivated,
    })),
    timeMultipliers: {
      hoursPerDay: numToStr(config?.timeMultipliers?.hoursPerDay),
      daysPerMonth: numToStr(config?.timeMultipliers?.daysPerMonth),
      daysPerYear: numToStr(config?.timeMultipliers?.daysPerYear),
    },
    allowances: (config?.allowances ?? []).map((a: any) => ({
      id: String(a.id ?? Math.random().toString(36).slice(2)),
      name: String(a.name ?? ""),
      amount: numToStr(a.amount),
      currency: String(a.currency ?? "PHP"),
      frequency: String(a.frequency ?? "Monthly"),
    })),
  };
}

export function phlFormToConfig(form: PhlConfigForm) {
  return {
    marketSegments: form.marketSegments.map((s) => ({
      id: s.id,
      name: s.name,
      description: s.description,
      defaultIncreasePct: Number(s.defaultIncreasePct),
      salaryInputActivated: s.salaryInputActivated,
    })),
    timeMultipliers: {
      hoursPerDay: Number(form.timeMultipliers.hoursPerDay),
      daysPerMonth: Number(form.timeMultipliers.daysPerMonth),
      daysPerYear: Number(form.timeMultipliers.daysPerYear),
    },
    allowances: form.allowances.map((a) => ({
      id: a.id,
      name: a.name.trim(),
      amount: Number(a.amount),
      currency: a.currency,
      frequency: a.frequency,
    })),
  };
}

export function indConfigToForm(config: any): IndConfigForm {
  return {
    hoursSalaryStructure: {
      workingHoursPerMonth: numToStr(config?.hoursSalaryStructure?.workingHoursPerMonth),
      basicPctOfMonthlyBase: numToStr(config?.hoursSalaryStructure?.basicPctOfMonthlyBase),
      adhocPctOfBasic: numToStr(config?.hoursSalaryStructure?.adhocPctOfBasic),
      hraPctOfBasic: numToStr(config?.hoursSalaryStructure?.hraPctOfBasic),
    },
    providentFund: {
      pfContributionRatePct: numToStr(config?.providentFund?.pfContributionRatePct),
      pfThreshold: numToStr(config?.providentFund?.pfThreshold),
    },
    esic: {
      grossThreshold: numToStr(config?.esic?.grossThreshold),
      employeeRatePct: numToStr(config?.esic?.employeeRatePct),
      employerRatePct: numToStr(config?.esic?.employerRatePct),
    },
    gratuityBonus: {
      gratuityRatePct: numToStr(config?.gratuityBonus?.gratuityRatePct),
      statutoryBonusRatePct: numToStr(config?.gratuityBonus?.statutoryBonusRatePct),
      bonusCapBasic: numToStr(config?.gratuityBonus?.bonusCapBasic),
    },
    insurance: {
      accidentalInsuranceMonthly: numToStr(config?.insurance?.accidentalInsuranceMonthly),
      termInsuranceMonthly: numToStr(config?.insurance?.termInsuranceMonthly),
    },
  };
}

export function indFormToConfig(form: IndConfigForm) {
  const num = (v: string) => Number(v);
  return {
    hoursSalaryStructure: {
      workingHoursPerMonth: num(form.hoursSalaryStructure.workingHoursPerMonth),
      basicPctOfMonthlyBase: num(form.hoursSalaryStructure.basicPctOfMonthlyBase),
      adhocPctOfBasic: num(form.hoursSalaryStructure.adhocPctOfBasic),
      hraPctOfBasic: num(form.hoursSalaryStructure.hraPctOfBasic),
    },
    providentFund: {
      pfContributionRatePct: num(form.providentFund.pfContributionRatePct),
      pfThreshold: num(form.providentFund.pfThreshold),
    },
    esic: {
      grossThreshold: num(form.esic.grossThreshold),
      employeeRatePct: num(form.esic.employeeRatePct),
      employerRatePct: num(form.esic.employerRatePct),
    },
    gratuityBonus: {
      gratuityRatePct: num(form.gratuityBonus.gratuityRatePct),
      statutoryBonusRatePct: num(form.gratuityBonus.statutoryBonusRatePct),
      bonusCapBasic: num(form.gratuityBonus.bonusCapBasic),
    },
    insurance: {
      accidentalInsuranceMonthly: num(form.insurance.accidentalInsuranceMonthly),
      termInsuranceMonthly: num(form.insurance.termInsuranceMonthly),
    },
  };
}

/* ========================== Validators =========================== */

export function validatePercent(value: string): string | null {
  if (value.trim() === "") return "Required";
  if (!/^\d+(\.\d{1,2})?$/.test(value.trim())) return "0\u2013100, up to 2 decimals";
  const n = Number(value);
  if (n < 0 || n > 100) return "Must be between 0 and 100";
  return null;
}

export function validateNonNegative(value: string): string | null {
  if (value.trim() === "") return "Required";
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return "Must be a non-negative number";
  return null;
}

export function validatePositiveInt(value: string): string | null {
  if (value.trim() === "") return "Required";
  if (!/^\d+$/.test(value.trim()) || Number(value) <= 0) return "Must be a positive whole number";
  return null;
}

/* ============================ Styles ============================= */

export const scFieldSx: SxProps<Theme> = {
  "& .MuiOutlinedInput-root": {
    fontFamily: "var(--font-family)",
    fontSize: "var(--font-size-5)",
    height: "var(--spacing-40)",
    borderRadius: "var(--border-radius-8)",
    backgroundColor: "var(--background-paper-main)",
    "& fieldset": { borderColor: "var(--border-neutral-soft)" },
    "&:hover fieldset": { borderColor: "var(--border-primary-soft)" },
    "&.Mui-focused fieldset": { borderColor: "var(--border-primary-main)" },
    "&.Mui-error fieldset": { borderColor: "var(--border-error-main)" },
    "&.Mui-disabled": { backgroundColor: "var(--background-neutral-subtle)" },
  },
  "& .MuiOutlinedInput-input": {
    padding: "var(--spacing-8) var(--spacing-12)",
  },
  "& .MuiOutlinedInput-input::placeholder": {
    color: "var(--text-primary-soft)",
    opacity: 1,
  },
  "& .MuiFormHelperText-root": {
    fontFamily: "var(--font-family)",
    fontSize: "var(--font-size-4)",
    color: "var(--text-error-main)",
    marginLeft: 0,
  },
  "& .MuiInputAdornment-root .MuiTypography-root": {
    fontFamily: "var(--font-family)",
    fontSize: "var(--font-size-4)",
    color: "var(--text-neutral-main)",
  },
};

export const scCardSx: SxProps<Theme> = {
  backgroundColor: "var(--background-paper-main)",
  border: "var(--stroke-1) solid var(--border-neutral-soft)",
  borderRadius: "var(--border-radius-16)",
  boxShadow: "var(--shadow-1)",
  overflow: "hidden",
};

/* ========================== Components =========================== */

export function MaskIcon({
  url,
  size = "var(--spacing-20)",
  color = "var(--icon-primary-main)",
  testId,
}: {
  url: string;
  size?: string;
  color?: string;
  testId?: string;
}) {
  return (
    <Box
      data-testid={testId}
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        backgroundColor: color,
        WebkitMask: `url("${url}") no-repeat center`,
        WebkitMaskSize: "contain",
        mask: `url("${url}") no-repeat center`,
        maskSize: "contain",
      }}
    />
  );
}

export function ScFieldLabel({ label, testId }: { label: string; testId: string }) {
  return (
    <Typography
      className="font-style-8"
      data-testid={testId}
      sx={{ color: "var(--text-primary-main)", mb: "var(--spacing-4)", whiteSpace: "nowrap" }}
    >
      {label}
    </Typography>
  );
}

export function ScCardHeader({
  title,
  helper,
  rightSlot,
  testIdPrefix,
}: {
  title: string;
  helper?: string;
  rightSlot?: React.ReactNode;
  testIdPrefix: string;
}) {
  return (
    <Box
      data-testid={`${testIdPrefix}__header`}
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "var(--spacing-16)",
        padding: "var(--spacing-10) var(--spacing-20)",
        backgroundColor: "var(--background-primary-main)",
      }}
    >
      <Box>
        <Typography className="font-style-10" sx={{ color: "var(--text-softer)" }}>
          {title}
        </Typography>
        {helper && (
          <Typography
            className="font-style-9"
            sx={{ color: "var(--text-softer)", opacity: 0.72, mt: "var(--spacing-2)" }}
          >
            {helper}
          </Typography>
        )}
      </Box>
      {rightSlot}
    </Box>
  );
}

export function ScNavyBandCard({
  title,
  children,
  testIdPrefix,
}: {
  title: string;
  children: React.ReactNode;
  testIdPrefix: string;
}) {
  return (
    <Box data-testid={`${testIdPrefix}__card`} sx={scCardSx}>
      <Box
        data-testid={`${testIdPrefix}__band`}
        sx={{
          backgroundColor: "var(--background-primary-main)",
          padding: "var(--spacing-10) var(--spacing-20)",
        }}
      >
        <Typography className="font-style-10" sx={{ color: "var(--text-softer)" }}>
          {title}
        </Typography>
      </Box>
      <Box
        data-testid={`${testIdPrefix}__body`}
        sx={{
          padding: "var(--spacing-20)",
          display: "flex",
          flexWrap: "wrap",
          gap: "var(--spacing-16)",
        }}
      >
        {children}
      </Box>
    </Box>
  );
}
