import { Box, InputAdornment, TextField, Typography } from "@mui/material";
import InfoRoundedBorderFilledIcon from "@/assets/icons/InfoRoundedBorderFilled.svg?url";
import WarningBorderFilledIcon from "@/assets/icons/WarningBorderFilled.svg?url";
import {
  MaskIcon,
  ScFieldLabel,
  ScNavyBandCard,
  scFieldSx,
  validateNonNegative,
  validatePercent,
  validatePositiveInt,
  type IndConfigForm,
} from "./salaryCalculatorShared";

type IndGroup = keyof IndConfigForm;

interface IndFieldDef {
  group: IndGroup;
  key: string;
  label: string;
  adornment?: { position: "start" | "end"; text: string };
  validator: (value: string) => string | null;
}

const IND_GROUPS: Array<{ title: string; group: IndGroup; fields: IndFieldDef[] }> = [
  {
    title: "Hours & Salary Structure",
    group: "hoursSalaryStructure",
    fields: [
      {
        group: "hoursSalaryStructure",
        key: "workingHoursPerMonth",
        label: "Working Hours / Month",
        adornment: { position: "end", text: "hrs" },
        validator: validatePositiveInt,
      },
      {
        group: "hoursSalaryStructure",
        key: "basicPctOfMonthlyBase",
        label: "Basic (% of Monthly Base)",
        adornment: { position: "end", text: "%" },
        validator: validatePercent,
      },
      {
        group: "hoursSalaryStructure",
        key: "adhocPctOfBasic",
        label: "Adhoc (% of Basic)",
        adornment: { position: "end", text: "%" },
        validator: validatePercent,
      },
      {
        group: "hoursSalaryStructure",
        key: "hraPctOfBasic",
        label: "HRA (% of Basic)",
        adornment: { position: "end", text: "%" },
        validator: validatePercent,
      },
    ],
  },
  {
    title: "Provident Fund",
    group: "providentFund",
    fields: [
      {
        group: "providentFund",
        key: "pfContributionRatePct",
        label: "PF Contribution Rate",
        adornment: { position: "end", text: "%" },
        validator: validatePercent,
      },
      {
        group: "providentFund",
        key: "pfThreshold",
        label: "PF Threshold",
        adornment: { position: "start", text: "₹" },
        validator: validateNonNegative,
      },
    ],
  },
  {
    title: "ESIC",
    group: "esic",
    fields: [
      {
        group: "esic",
        key: "grossThreshold",
        label: "ESIC Gross Threshold",
        adornment: { position: "start", text: "₹" },
        validator: validateNonNegative,
      },
      {
        group: "esic",
        key: "employeeRatePct",
        label: "ESIC Employee Rate",
        adornment: { position: "end", text: "%" },
        validator: validatePercent,
      },
      {
        group: "esic",
        key: "employerRatePct",
        label: "ESIC Employer Rate",
        adornment: { position: "end", text: "%" },
        validator: validatePercent,
      },
    ],
  },
  {
    title: "Gratuity & Statutory Bonus",
    group: "gratuityBonus",
    fields: [
      {
        group: "gratuityBonus",
        key: "gratuityRatePct",
        label: "Gratuity Rate",
        adornment: { position: "end", text: "%" },
        validator: validatePercent,
      },
      {
        group: "gratuityBonus",
        key: "statutoryBonusRatePct",
        label: "Statutory Bonus Rate",
        adornment: { position: "end", text: "%" },
        validator: validatePercent,
      },
      {
        group: "gratuityBonus",
        key: "bonusCapBasic",
        label: "Bonus Cap (Basic ≤)",
        adornment: { position: "start", text: "₹" },
        validator: validateNonNegative,
      },
    ],
  },
  {
    title: "Insurance (Fixed Monthly Amounts)",
    group: "insurance",
    fields: [
      {
        group: "insurance",
        key: "accidentalInsuranceMonthly",
        label: "Accidental Insurance",
        adornment: { position: "end", text: "₹/mo" },
        validator: validateNonNegative,
      },
      {
        group: "insurance",
        key: "termInsuranceMonthly",
        label: "Term Insurance",
        adornment: { position: "end", text: "₹/mo" },
        validator: validateNonNegative,
      },
    ],
  },
];

const BUSINESS_RULES = [
  "HRA is 50% of Basic — confirmed business rule.",
  "PF has no statutory contribution cap. When Basic > PF Threshold, 12% applies to the full Basic amount.",
  "ESIC Employee contribution is included inside the CTC total.",
  "Net In Hand does not subtract TDS or Professional Tax (out of scope by design).",
  "To reproduce the source workbook exactly: set Accidental Insurance to ₹12.50.",
];

export function indFormErrors(form: IndConfigForm): Record<string, string> {
  const errors: Record<string, string> = {};
  IND_GROUPS.forEach(({ fields }) => {
    fields.forEach((f) => {
      const value = (form[f.group] as Record<string, string>)[f.key] ?? "";
      const err = f.validator(value);
      if (err) errors[`${f.group}-${f.key}`] = err;
    });
  });
  return errors;
}

interface SalaryCalculatorIndProps {
  form: IndConfigForm;
  errors: Record<string, string>;
  onChange: (next: IndConfigForm) => void;
}

export default function SalaryCalculatorInd({ form, errors, onChange }: SalaryCalculatorIndProps) {
  const updateField = (group: IndGroup, key: string, value: string) => {
    onChange({
      ...form,
      [group]: { ...(form[group] as Record<string, string>), [key]: value },
    });
  };

  return (
    <Box
      data-testid="salary-calculator-ind__root"
      sx={{ display: "flex", flexDirection: "column", gap: "var(--spacing-24)" }}
    >
      <Box
        data-testid="salary-calculator-ind__scope-note"
        sx={{
          display: "flex",
          alignItems: "center",
          gap: "var(--spacing-8)",
          padding: "var(--spacing-10) var(--spacing-16)",
          backgroundColor: "var(--background-neutral-subtle)",
          border: "var(--stroke-1) solid var(--border-neutral-soft)",
          borderRadius: "var(--border-radius-8)",
        }}
      >
        <MaskIcon
          url={InfoRoundedBorderFilledIcon}
          size="var(--spacing-16)"
          color="var(--icon-primary-main)"
        />
        <Typography className="font-style-9" sx={{ color: "var(--text-primary-main)" }}>
          These settings apply to both Calculator A and Calculator B simultaneously.
        </Typography>
      </Box>

      {IND_GROUPS.map(({ title, group, fields }) => (
        <ScNavyBandCard
          key={group}
          title={title}
          testIdPrefix={`salary-calculator-ind__${group}`}
        >
          {fields.map((f) => {
            const value = (form[f.group] as Record<string, string>)[f.key] ?? "";
            const errKey = `${f.group}-${f.key}`;
            return (
              <Box key={f.key} sx={{ width: "var(--spacing-192)" }}>
                <ScFieldLabel
                  label={f.label}
                  testId={`salary-calculator-ind__${group}-${f.key}-label`}
                />
                <TextField
                  fullWidth
                  value={value}
                  error={!!errors[errKey]}
                  helperText={errors[errKey]}
                  onChange={(e) => updateField(f.group, f.key, e.target.value)}
                  sx={scFieldSx}
                  slotProps={{
                    input: {
                      ...(f.adornment?.position === "start"
                        ? {
                            startAdornment: (
                              <InputAdornment position="start">{f.adornment.text}</InputAdornment>
                            ),
                          }
                        : {}),
                      ...(f.adornment?.position === "end"
                        ? {
                            endAdornment: (
                              <InputAdornment position="end">{f.adornment.text}</InputAdornment>
                            ),
                          }
                        : {}),
                    },
                    htmlInput: {
                      "data-testid": `salary-calculator-ind__${group}-${f.key}-input`,
                      inputMode: "decimal",
                    },
                  }}
                />
              </Box>
            );
          })}
        </ScNavyBandCard>
      ))}

      <Box
        data-testid="salary-calculator-ind__business-rules"
        sx={{
          backgroundColor: "var(--background-warning-soft)",
          border: "var(--stroke-1) solid var(--border-warning-soft)",
          borderLeft: "var(--stroke-4) solid var(--border-warning-main)",
          borderRadius: "var(--border-radius-8)",
          padding: "var(--spacing-16) var(--spacing-20)",
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: "var(--spacing-8)", mb: "var(--spacing-8)" }}>
          <MaskIcon
            url={WarningBorderFilledIcon}
            size="var(--spacing-18)"
            color="var(--icon-warning-main)"
          />
          <Typography className="font-style-10" sx={{ color: "var(--text-warning-hard)" }}>
            Business Rules & Notes
          </Typography>
        </Box>
        <Box
          component="ul"
          data-testid="salary-calculator-ind__business-rules-list"
          sx={{ margin: 0, paddingLeft: "var(--spacing-24)", display: "flex", flexDirection: "column", gap: "var(--spacing-4)" }}
        >
          {BUSINESS_RULES.map((rule, i) => (
            <Typography
              key={i}
              component="li"
              className="font-style-9"
              data-testid={`salary-calculator-ind__business-rule-${i}`}
              sx={{ color: "var(--text-warning-hard)" }}
            >
              {rule}
            </Typography>
          ))}
        </Box>
      </Box>
    </Box>
  );
}
