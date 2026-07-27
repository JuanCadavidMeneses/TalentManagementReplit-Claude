import { Box, InputAdornment, MenuItem, Switch, TextField, Typography } from "@mui/material";
import AddBorderFilledIcon from "@/assets/icons/NewBorderFilled.svg?url";
import DeleteBorderFilledIcon from "@/assets/icons/DeleteBorderFilled.svg?url";
import { IqorSecondaryButton } from "@/components/iqorDialog";
import {
  ALLOWANCE_CURRENCIES,
  ALLOWANCE_FREQUENCIES,
  MaskIcon,
  ScCardHeader,
  ScFieldLabel,
  scCardSx,
  scFieldSx,
  validateNonNegative,
  validatePercent,
  validatePositiveInt,
  type PhlConfigForm,
} from "./salaryCalculatorShared";

const selectMenuProps = {
  PaperProps: {
    sx: {
      padding: "var(--spacing-4)",
      boxShadow: "var(--shadow-2)",
      "& .MuiMenuItem-root": {
        borderRadius: "var(--border-radius-8)",
        "&:hover, &.Mui-focusVisible": {
          backgroundColor: "var(--action-primary-hovered)",
        },
      },
    },
  },
};

const switchSx = {
  "& .MuiSwitch-switchBase.Mui-checked": {
    color: "var(--background-success-main)",
  },
  "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": {
    backgroundColor: "var(--background-success-main)",
  },
};

export function phlFormErrors(form: PhlConfigForm): Record<string, string> {
  const errors: Record<string, string> = {};
  form.marketSegments.forEach((s) => {
    if (!s.salaryInputActivated) return;
    const err = validatePercent(s.defaultIncreasePct);
    if (err) errors[`segment-${s.id}`] = err;
  });
  (["hoursPerDay", "daysPerMonth", "daysPerYear"] as const).forEach((k) => {
    const err = validatePositiveInt(form.timeMultipliers[k]);
    if (err) errors[`time-${k}`] = err;
  });
  form.allowances.forEach((a) => {
    if (a.name.trim() === "") errors[`allowance-name-${a.id}`] = "Required";
    const err = validateNonNegative(a.amount);
    if (err) errors[`allowance-amount-${a.id}`] = err;
  });
  return errors;
}

interface SalaryCalculatorPhlProps {
  form: PhlConfigForm;
  errors: Record<string, string>;
  onChange: (next: PhlConfigForm) => void;
  onDeleteAllowance: (id: string) => void;
}

export default function SalaryCalculatorPhl({
  form,
  errors,
  onChange,
  onDeleteAllowance,
}: SalaryCalculatorPhlProps) {
  const updateSegment = (id: string, patch: Partial<PhlConfigForm["marketSegments"][number]>) => {
    onChange({
      ...form,
      marketSegments: form.marketSegments.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  };

  const updateTime = (key: keyof PhlConfigForm["timeMultipliers"], value: string) => {
    onChange({ ...form, timeMultipliers: { ...form.timeMultipliers, [key]: value } });
  };

  const updateAllowance = (id: string, patch: Partial<PhlConfigForm["allowances"][number]>) => {
    onChange({
      ...form,
      allowances: form.allowances.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    });
  };

  const addAllowance = () => {
    onChange({
      ...form,
      allowances: [
        ...form.allowances,
        {
          id: `alw-${Date.now().toString(36)}`,
          name: "",
          amount: "",
          currency: "PHP",
          frequency: "Monthly",
        },
      ],
    });
  };

  const timeFields: Array<{
    key: keyof PhlConfigForm["timeMultipliers"];
    label: string;
  }> = [
    { key: "hoursPerDay", label: "Hours per Day" },
    { key: "daysPerMonth", label: "Days per Month" },
    { key: "daysPerYear", label: "Days per Year" },
  ];

  return (
    <Box
      data-testid="salary-calculator-phl__root"
      sx={{ display: "flex", flexDirection: "column", gap: "var(--spacing-24)" }}
    >
      {/* Market Segments */}
      <Box data-testid="salary-calculator-phl__market-segments-card" sx={scCardSx}>
        <ScCardHeader
          title="Market Segments"
          helper="Defines candidate categories and the default salary increase % each one receives."
          testIdPrefix="salary-calculator-phl__market-segments"
        />
        <Box sx={{ display: "flex", flexDirection: "column" }}>
          {form.marketSegments.map((segment, idx) => (
            <Box
              key={segment.id}
              data-testid={`salary-calculator-phl__segment-row-${segment.id}`}
              sx={{
                display: "flex",
                alignItems: "center",
                gap: "var(--spacing-16)",
                padding: "var(--spacing-12) var(--spacing-20)",
                borderBottom:
                  idx < form.marketSegments.length - 1
                    ? "var(--stroke-1) solid var(--border-neutral-subtle)"
                    : "none",
                flexWrap: "wrap",
              }}
            >
              <Box sx={{ flex: 1, minWidth: "var(--spacing-160)" }}>
                <Typography className="font-style-10" sx={{ color: "var(--text-primary-main)" }}>
                  {segment.name}
                </Typography>
                <Typography className="font-style-9" sx={{ color: "var(--text-neutral-main)" }}>
                  {segment.description}
                </Typography>
              </Box>
              <Box sx={{ width: "var(--spacing-160)" }}>
                <ScFieldLabel
                  label="Default Increase %"
                  testId={`salary-calculator-phl__segment-pct-label-${segment.id}`}
                />
                <TextField
                  fullWidth
                  value={segment.defaultIncreasePct}
                  disabled={!segment.salaryInputActivated}
                  error={segment.salaryInputActivated && !!errors[`segment-${segment.id}`]}
                  helperText={
                    segment.salaryInputActivated ? errors[`segment-${segment.id}`] : undefined
                  }
                  onChange={(e) => updateSegment(segment.id, { defaultIncreasePct: e.target.value })}
                  sx={scFieldSx}
                  slotProps={{
                    input: {
                      endAdornment: <InputAdornment position="end">%</InputAdornment>,
                    },
                    htmlInput: {
                      "data-testid": `salary-calculator-phl__segment-pct-input-${segment.id}`,
                      inputMode: "decimal",
                    },
                  }}
                />
              </Box>
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--spacing-4)",
                  width: "var(--spacing-176)",
                }}
              >
                <Switch
                  checked={segment.salaryInputActivated}
                  onChange={(_, checked) =>
                    updateSegment(segment.id, { salaryInputActivated: checked })
                  }
                  sx={switchSx}
                  data-testid={`salary-calculator-phl__segment-toggle-${segment.id}`}
                />
                <Typography
                  className="font-style-9"
                  data-testid={`salary-calculator-phl__segment-toggle-label-${segment.id}`}
                  sx={{
                    color: segment.salaryInputActivated
                      ? "var(--text-success-main)"
                      : "var(--text-neutral-main)",
                  }}
                >
                  {segment.salaryInputActivated ? "Activated" : "Deactivated"}
                </Typography>
              </Box>
            </Box>
          ))}
        </Box>
      </Box>

      {/* Time Multipliers */}
      <Box data-testid="salary-calculator-phl__time-multipliers-card" sx={scCardSx}>
        <ScCardHeader
          title="Time Multipliers"
          helper="Used to convert hourly rates to daily, monthly, and yearly equivalents."
          testIdPrefix="salary-calculator-phl__time-multipliers"
        />
        <Box
          sx={{
            display: "flex",
            gap: "var(--spacing-16)",
            padding: "var(--spacing-20)",
            flexWrap: "wrap",
          }}
        >
          {timeFields.map(({ key, label }) => (
            <Box key={key} sx={{ width: "var(--spacing-160)" }}>
              <ScFieldLabel label={label} testId={`salary-calculator-phl__time-label-${key}`} />
              <TextField
                fullWidth
                value={form.timeMultipliers[key]}
                error={!!errors[`time-${key}`]}
                helperText={errors[`time-${key}`]}
                onChange={(e) => updateTime(key, e.target.value)}
                sx={scFieldSx}
                slotProps={{
                  htmlInput: {
                    "data-testid": `salary-calculator-phl__time-input-${key}`,
                    inputMode: "numeric",
                  },
                }}
              />
            </Box>
          ))}
        </Box>
      </Box>

      {/* Allowances */}
      <Box data-testid="salary-calculator-phl__allowances-card" sx={scCardSx}>
        <ScCardHeader
          title="Allowances"
          helper="Recurring or one-time allowances added to the offer breakdown."
          testIdPrefix="salary-calculator-phl__allowances"
          rightSlot={
            <IqorSecondaryButton
              data-testid="salary-calculator-phl__add-allowance-button"
              onClick={addAllowance}
              startIcon={
                <MaskIcon
                  url={AddBorderFilledIcon}
                  size="var(--spacing-16)"
                  color="var(--icon-primary-main)"
                />
              }
              sx={{
                border: "var(--stroke-1) solid var(--border-neutral-soft)",
                whiteSpace: "nowrap",
                backgroundColor: "var(--background-paper-main)",
                "&:hover": {
                  backgroundColor: "var(--action-primary-hovered)",
                },
              }}
            >
              Add Allowance
            </IqorSecondaryButton>
          }
        />
        <Box sx={{ display: "flex", flexDirection: "column" }}>
          {form.allowances.length === 0 && (
            <Typography
              className="font-style-9"
              data-testid="salary-calculator-phl__allowances-empty"
              sx={{ color: "var(--text-neutral-main)", padding: "var(--spacing-20)" }}
            >
              No allowances configured. Use “Add Allowance” to create one.
            </Typography>
          )}
          {form.allowances.map((allowance, idx) => (
            <Box
              key={allowance.id}
              data-testid={`salary-calculator-phl__allowance-row-${allowance.id}`}
              sx={{
                display: "flex",
                alignItems: "flex-start",
                gap: "var(--spacing-12)",
                padding: "var(--spacing-12) var(--spacing-20)",
                borderBottom:
                  idx < form.allowances.length - 1
                    ? "var(--stroke-1) solid var(--border-neutral-subtle)"
                    : "none",
                flexWrap: "wrap",
              }}
            >
              <Box sx={{ flex: 2, minWidth: "var(--spacing-176)" }}>
                <ScFieldLabel
                  label="Name"
                  testId={`salary-calculator-phl__allowance-name-label-${allowance.id}`}
                />
                <TextField
                  fullWidth
                  value={allowance.name}
                  error={!!errors[`allowance-name-${allowance.id}`]}
                  helperText={errors[`allowance-name-${allowance.id}`]}
                  onChange={(e) => updateAllowance(allowance.id, { name: e.target.value })}
                  sx={scFieldSx}
                  slotProps={{
                    htmlInput: {
                      "data-testid": `salary-calculator-phl__allowance-name-input-${allowance.id}`,
                    },
                  }}
                />
              </Box>
              <Box sx={{ flex: 1, minWidth: "var(--spacing-112)" }}>
                <ScFieldLabel
                  label="Amount"
                  testId={`salary-calculator-phl__allowance-amount-label-${allowance.id}`}
                />
                <TextField
                  fullWidth
                  value={allowance.amount}
                  error={!!errors[`allowance-amount-${allowance.id}`]}
                  helperText={errors[`allowance-amount-${allowance.id}`]}
                  onChange={(e) => updateAllowance(allowance.id, { amount: e.target.value })}
                  sx={scFieldSx}
                  slotProps={{
                    htmlInput: {
                      "data-testid": `salary-calculator-phl__allowance-amount-input-${allowance.id}`,
                      inputMode: "decimal",
                    },
                  }}
                />
              </Box>
              <Box sx={{ width: "var(--spacing-112)" }}>
                <ScFieldLabel
                  label="Currency"
                  testId={`salary-calculator-phl__allowance-currency-label-${allowance.id}`}
                />
                <TextField
                  select
                  fullWidth
                  value={allowance.currency}
                  onChange={(e) => updateAllowance(allowance.id, { currency: e.target.value })}
                  sx={scFieldSx}
                  slotProps={{
                    select: {
                      MenuProps: selectMenuProps,
                    },
                    htmlInput: {
                      "data-testid": `salary-calculator-phl__allowance-currency-select-${allowance.id}`,
                    },
                  }}
                >
                  {ALLOWANCE_CURRENCIES.map((c) => (
                    <MenuItem key={c} value={c} className="font-style-9">
                      {c}
                    </MenuItem>
                  ))}
                </TextField>
              </Box>
              <Box sx={{ width: "var(--spacing-144)" }}>
                <ScFieldLabel
                  label="Frequency"
                  testId={`salary-calculator-phl__allowance-frequency-label-${allowance.id}`}
                />
                <TextField
                  select
                  fullWidth
                  value={allowance.frequency}
                  onChange={(e) => updateAllowance(allowance.id, { frequency: e.target.value })}
                  sx={scFieldSx}
                  slotProps={{
                    select: {
                      MenuProps: selectMenuProps,
                    },
                    htmlInput: {
                      "data-testid": `salary-calculator-phl__allowance-frequency-select-${allowance.id}`,
                    },
                  }}
                >
                  {ALLOWANCE_FREQUENCIES.map((f) => (
                    <MenuItem key={f} value={f} className="font-style-9">
                      {f}
                    </MenuItem>
                  ))}
                </TextField>
              </Box>
              <Box
                component="button"
                type="button"
                aria-label={`Delete ${allowance.name || "allowance"}`}
                data-testid={`salary-calculator-phl__allowance-delete-${allowance.id}`}
                onClick={() => onDeleteAllowance(allowance.id)}
                sx={{
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                  padding: "var(--spacing-8)",
                  borderRadius: "var(--border-radius-8)",
                  alignSelf: "flex-end",
                  mb: "var(--spacing-4)",
                  "&:hover": { backgroundColor: "var(--action-primary-hovered)" },
                }}
              >
                <MaskIcon
                  url={DeleteBorderFilledIcon}
                  size="var(--spacing-20)"
                  color="var(--icon-error-main)"
                />
              </Box>
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
}
