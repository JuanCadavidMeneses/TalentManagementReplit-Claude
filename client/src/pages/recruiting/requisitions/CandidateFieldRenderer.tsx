import { useMemo } from 'react';
import {
  Box,
  Button,
  IconButton,
  TextField,
  Select,
  MenuItem,
  Switch,
  FormControlLabel,
  Typography,
  Grid,
  Paper,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import SingleDatePicker from '@/components/SingleDatePicker';
import {
  formFieldSx,
  formSelectSx,
  formSelectProps,
  formSwitchSx,
  FormFieldLabel,
  FormFieldError,
  ensureTrailingPeriod,
} from '@/styles/shared';
import { useLookup } from '@/hooks/useLookup';
import type {
  CandidateFieldDef,
  CandidateFieldSchema,
  CandidateFieldSectionDef,
  NationalIdTypeDef,
} from '@/services/candidateFieldSchemaService';

const sectionTitleSx = {
  color: 'var(--text-primary-hard)',
  marginBottom: 'var(--spacing-16)',
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--spacing-4)',
};

const fieldSlug = (s: string) =>
  s
    .replace(/([A-Z])/g, '-$1')
    .toLowerCase()
    .replace(/^-/, '');

export type CandidateFieldValue = string | boolean;

export type CandidateFieldValues = Record<string, CandidateFieldValue>;

export interface CandidateFieldErrors {
  [key: string]: string | undefined;
}

/**
 * Validate a single schema field against its current value.
 * Returns an error message string or null.
 *
 * Notes:
 * - For numeric fields the value is coerced to its digit-only form for the
 *   length check (so dashed display formats can be allowed but the underlying
 *   length is validated).
 * - For the special National ID `nationalId` field, callers may also pass
 *   `nationalIdTypes` + the currently selected card type code to apply the
 *   per-type regex (see `validateNationalId` below).
 */
export function validateField(
  field: CandidateFieldDef,
  value: CandidateFieldValue | undefined,
): string | null {
  const isEmpty =
    value === undefined || value === null || value === '' || value === false;

  if (field.required) {
    if (field.type === 'boolean') {
      if (value !== true) return `${field.label} is required.`;
    } else if (isEmpty) {
      return `${field.label} is required.`;
    }
  }

  if (isEmpty) return null;

  if (field.type === 'numeric') {
    const raw = String(value);
    const digits = raw.replace(/\D/g, '');
    if (!/^\d+$/.test(raw)) {
      return `${field.label} must contain digits only.`;
    }
    if (typeof field.digitsMin === 'number' && digits.length < field.digitsMin) {
      const range =
        field.digitsMax && field.digitsMax !== field.digitsMin
          ? `${field.digitsMin}-${field.digitsMax}`
          : `${field.digitsMin}`;
      return `${field.label} must be ${range} digits.`;
    }
    if (typeof field.digitsMax === 'number' && digits.length > field.digitsMax) {
      const range =
        field.digitsMin && field.digitsMin !== field.digitsMax
          ? `${field.digitsMin}-${field.digitsMax}`
          : `${field.digitsMax}`;
      return `${field.label} must be ${range} digits.`;
    }
  }

  return null;
}

export function validateNationalId(
  value: string,
  selectedTypeCode: string | undefined,
  nationalIdTypes: NationalIdTypeDef[],
): string | null {
  if (!value) return null;
  if (!selectedTypeCode) return null;
  const type = nationalIdTypes.find((t) => t.code === selectedTypeCode);
  if (!type?.regex) return null;
  try {
    const re = new RegExp(`^(?:${type.regex})$`);
    if (!re.test(value)) {
      const ex = type.displayFormat ? ` (expected format: ${type.displayFormat})` : '';
      return `National Id must match ${type.name}${ex}.`;
    }
  } catch {
    return null;
  }
  return null;
}

export function validateSection(
  section: CandidateFieldSectionDef | null,
  values: CandidateFieldValues,
  nationalIdTypes?: NationalIdTypeDef[],
): CandidateFieldErrors {
  const errs: CandidateFieldErrors = {};
  if (!section) return errs;
  for (const f of section.fields) {
    const err = validateField(f, values[f.key]);
    if (err) errs[f.key] = err;
  }
  if (nationalIdTypes && nationalIdTypes.length > 0) {
    const v = values['nationalId'];
    const t = values['nationalIdCardType'];
    if (typeof v === 'string' && typeof t === 'string') {
      const err = validateNationalId(v, t, nationalIdTypes);
      if (err) errs['nationalId'] = err;
    }
  }
  return errs;
}

export interface NationalIdEntry {
  nationalIdCardType: string;
  nationalId: string;
}

export interface NationalIdEntryError {
  nationalIdCardType?: string;
  nationalId?: string;
}

/**
 * Validate an array of National ID entries for countries with multiple ID types
 * (currently India and Philippines). Returns a parallel array of per-row errors.
 *
 * Optionality rule: if every entry is fully empty, the whole section is treated
 * as optional (no errors). A partially-filled row always fails validation.
 */
export function validateNationalIdEntries(
  entries: NationalIdEntry[],
  nationalIdTypes: NationalIdTypeDef[],
): NationalIdEntryError[] {
  const allEmpty = entries.every((e) => !e.nationalIdCardType && !e.nationalId);
  if (allEmpty) return entries.map(() => ({}));

  return entries.map((entry) => {
    const err: NationalIdEntryError = {};
    if (!entry.nationalIdCardType) err.nationalIdCardType = 'National Id Card Type is required.';
    if (!entry.nationalId) err.nationalId = 'National Id is required.';
    if (entry.nationalIdCardType && entry.nationalId) {
      const type = nationalIdTypes.find((t) => t.code === entry.nationalIdCardType);
      if (type?.regex) {
        try {
          const re = new RegExp(`^(?:${type.regex})$`);
          if (!re.test(entry.nationalId)) {
            const ex = type.displayFormat ? ` (expected format: ${type.displayFormat})` : '';
            err.nationalId = `National Id must match ${type.name}${ex}.`;
          }
        } catch {
          // ignore invalid regex
        }
      }
    }
    return err;
  });
}

interface MultiNationalIdSectionProps {
  entries: NationalIdEntry[];
  nationalIdTypes: NationalIdTypeDef[];
  onChange: (entries: NationalIdEntry[]) => void;
  errors?: NationalIdEntryError[];
  disabled?: boolean;
  testIdPrefix?: string;
}

export function MultiNationalIdSection({
  entries,
  nationalIdTypes,
  onChange,
  errors = [],
  disabled = false,
  testIdPrefix = 'assign-candidate',
}: MultiNationalIdSectionProps) {
  const selectedTypes = entries.map((e) => e.nationalIdCardType).filter(Boolean);

  const updateEntry = (
    index: number,
    key: 'nationalIdCardType' | 'nationalId',
    value: string,
  ) => {
    const next = entries.map((e, i) =>
      i === index ? { ...e, [key]: value } : e,
    );
    onChange(next);
  };

  const addEntry = () => {
    onChange([...entries, { nationalIdCardType: '', nationalId: '' }]);
  };

  const removeEntry = (index: number) => {
    onChange(entries.filter((_, i) => i !== index));
  };

  return (
    <Paper
      elevation={0}
      data-testid={`${testIdPrefix}__section-national-ids-multi`}
      sx={{ padding: 0, boxShadow: 'none', backgroundColor: 'transparent' }}
    >
      <Typography
        className="font-style-16"
        sx={{
          color: 'var(--text-primary-hard)',
          marginBottom: 'var(--spacing-24)',
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--spacing-4)',
        }}
        data-testid={`${testIdPrefix}__section-title-national-ids-multi`}
      >
        National IDs
      </Typography>

      {entries.map((entry, index) => {
        const rowErr = errors[index] || {};
        const availableTypes = nationalIdTypes.filter(
          (t) =>
            t.code === entry.nationalIdCardType ||
            !selectedTypes.includes(t.code),
        );
        const selectedTypeDef = nationalIdTypes.find(
          (t) => t.code === entry.nationalIdCardType,
        );
        const valuePlaceholder = selectedTypeDef?.displayFormat
          ? selectedTypeDef.displayFormat
          : 'Enter National Id';

        return (
          <Box
            key={index}
            data-testid={`${testIdPrefix}__national-id-row-${index}`}
            sx={{
              marginBottom:
                index < entries.length - 1 ? 'var(--spacing-12)' : 0,
            }}
          >
            <Grid container spacing={2} alignItems="flex-start">
              <Grid size={{ xs: 12, sm: 3 }}>
                <Box
                  data-testid={`${testIdPrefix}__national-id-type-field-${index}`}
                >
                  <FormFieldLabel text="National ID Card Type" required />
                  <Select
                    fullWidth
                    displayEmpty
                    value={entry.nationalIdCardType}
                    onChange={(e) =>
                      updateEntry(
                        index,
                        'nationalIdCardType',
                        e.target.value as string,
                      )
                    }
                    sx={formSelectSx}
                    error={Boolean(rowErr.nationalIdCardType)}
                    disabled={disabled}
                    IconComponent={formSelectProps.IconComponent}
                    MenuProps={formSelectProps.MenuProps}
                    data-testid={`${testIdPrefix}__national-id-type-select-${index}`}
                    renderValue={(selected) => {
                      const sel = (selected as string) ?? '';
                      if (!sel) {
                        return (
                          <span style={{ color: 'var(--text-primary-soft)' }}>
                            Select National Id Card Type
                          </span>
                        );
                      }
                      const match = nationalIdTypes.find((t) => t.code === sel);
                      return match ? match.name : sel;
                    }}
                  >
                    {availableTypes.map((t) => (
                      <MenuItem
                        key={t.code}
                        value={t.code}
                        data-testid={`${testIdPrefix}__national-id-type-option-${index}-${t.code}`}
                      >
                        {t.name}
                      </MenuItem>
                    ))}
                  </Select>
                  <FormFieldError message={rowErr.nationalIdCardType} />
                </Box>
              </Grid>

              <Grid size={{ xs: 12, sm: 3 }}>
                <Box
                  data-testid={`${testIdPrefix}__national-id-value-field-${index}`}
                >
                  <FormFieldLabel text="National ID" required />
                  <TextField
                    fullWidth
                    value={entry.nationalId}
                    onChange={(e) =>
                      updateEntry(index, 'nationalId', e.target.value)
                    }
                    placeholder={valuePlaceholder}
                    sx={formFieldSx}
                    error={Boolean(rowErr.nationalId)}
                    helperText={ensureTrailingPeriod(rowErr.nationalId) || undefined}
                    disabled={disabled}
                    inputProps={{
                      'data-testid': `${testIdPrefix}__national-id-value-input-${index}`,
                    }}
                  />
                </Box>
              </Grid>

              {!disabled && entries.length > 1 && index > 0 && (
                <Grid
                  size={{ xs: 12, sm: 2 }}
                  sx={{ display: 'flex', alignItems: 'center', paddingTop: 'var(--spacing-24)' }}
                >
                  <IconButton
                    onClick={() => removeEntry(index)}
                    size="small"
                    data-testid={`${testIdPrefix}__national-id-remove-${index}`}
                    aria-label={`Remove National ID row ${index + 1}`}
                    sx={{
                      color: 'var(--icon-neutral-main)',
                      '&:hover': { color: 'var(--icon-primary-main)' },
                    }}
                  >
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </Grid>
              )}
            </Grid>
          </Box>
        );
      })}

      {!disabled && entries.length < nationalIdTypes.length && (
        <Box sx={{ marginTop: 'var(--spacing-12)' }}>
          <Button
            onClick={addEntry}
            data-testid={`${testIdPrefix}__national-id-add-button`}
            sx={{
              color: 'var(--text-primary-main)',
              textTransform: 'none',
              padding: 0,
              minWidth: 0,
              fontWeight: 600,
              '&:hover': { backgroundColor: 'transparent', textDecoration: 'underline' },
            }}
          >
            + Add National ID
          </Button>
        </Box>
      )}
    </Paper>
  );
}

interface CandidateFieldProps {
  field: CandidateFieldDef;
  value: CandidateFieldValue | undefined;
  onChange: (key: string, value: CandidateFieldValue) => void;
  error?: string;
  testIdPrefix?: string;
  disabled?: boolean;
}

export function CandidateField({
  field,
  value,
  onChange,
  error,
  testIdPrefix = 'assign-candidate',
  disabled = false,
}: CandidateFieldProps) {
  const slug = fieldSlug(field.key);
  const testId = `${testIdPrefix}__field-${field.key}`;
  const placeholder = field.displayFormat
    ? field.displayFormat
    : `Enter ${field.label}`;

  const helper = field.validationFormatExample
    ? `Format: ${field.validationFormatExample}`
    : undefined;

  const numericHint: string | undefined =
    field.type === 'numeric' && typeof field.digitsMin === 'number'
      ? field.digitsMax && field.digitsMax !== field.digitsMin
        ? `Must be ${field.digitsMin}–${field.digitsMax} digits.`
        : `Must be ${field.digitsMin} digits.`
      : undefined;

  if (field.type === 'picklist') {
    return (
      <PicklistField
        field={field}
        value={typeof value === 'string' ? value : ''}
        onChange={onChange}
        error={error}
        helper={helper}
        slug={slug}
        testId={testId}
        testIdPrefix={testIdPrefix}
        disabled={disabled}
      />
    );
  }

  if (field.type === 'boolean') {
    return (
      <Box data-testid={testId}>
        <FormFieldLabel text={field.label} required={field.required} />
        <Box>
          <FormControlLabel
            control={
              <Switch
                checked={value === true}
                onChange={(e) => onChange(field.key, e.target.checked)}
                sx={formSwitchSx}
                disabled={disabled}
                data-testid={`${testIdPrefix}__switch-${slug}`}
              />
            }
            label={value === true ? 'Yes' : 'No'}
          />
        </Box>
        <FormFieldError message={error} />
      </Box>
    );
  }

  if (field.type === 'date') {
    return (
      <Box data-testid={testId}>
        <FormFieldLabel text={field.label} required={field.required} />
        <SingleDatePicker
          variant="input"
          size="medium"
          value={typeof value === 'string' ? value : ''}
          onChange={(v) => onChange(field.key, v)}
          disabled={disabled}
        />
        <FormFieldError message={error} />
      </Box>
    );
  }

  // text / numeric
  return (
    <Box data-testid={testId}>
      <FormFieldLabel text={field.label} required={field.required} />
      <TextField
        fullWidth
        value={typeof value === 'string' ? value : ''}
        onChange={(e) => {
          let next = e.target.value;
          if (field.type === 'numeric' && typeof field.digitsMax === 'number') {
            const digits = next.replace(/\D/g, '');
            next = digits.slice(0, field.digitsMax);
          }
          onChange(field.key, next);
        }}
        placeholder={placeholder}
        sx={formFieldSx}
        error={Boolean(error)}
        disabled={disabled}
        inputProps={{
          'data-testid': `${testIdPrefix}__input-${slug}`,
          ...(field.type === 'numeric'
            ? { inputMode: 'numeric' as const, pattern: '[0-9]*' }
            : {}),
        }}
      />
      {error ? (
        <FormFieldError message={error} />
      ) : (helper || numericHint) ? (
        <Typography
          className="font-style-7"
          sx={{ color: 'var(--text-neutral-main)', mt: '2px' }}
        >
          {ensureTrailingPeriod(helper ?? numericHint)}
        </Typography>
      ) : null}
    </Box>
  );
}

interface PicklistFieldProps {
  field: CandidateFieldDef;
  value: string;
  onChange: (key: string, value: CandidateFieldValue) => void;
  error?: string;
  helper?: string;
  slug: string;
  testId: string;
  testIdPrefix: string;
  disabled?: boolean;
}

function PicklistField({
  field,
  value,
  onChange,
  error,
  helper,
  slug,
  testId,
  testIdPrefix,
  disabled = false,
}: PicklistFieldProps) {
  const { options, loading } = useLookup(field.picklistCode || '');
  const visible = useMemo(
    () => options.map((o) => ({ value: o.code, label: o.name })),
    [options],
  );
  const placeholderText = loading
    ? 'Loading...'
    : `Select ${field.label}`;
  return (
    <Box data-testid={testId}>
      <FormFieldLabel text={field.label} required={field.required} />
      <Select
        fullWidth
        value={value}
        displayEmpty
        onChange={(e) => onChange(field.key, e.target.value as string)}
        sx={formSelectSx}
        error={Boolean(error)}
        disabled={disabled}
        IconComponent={formSelectProps.IconComponent}
        MenuProps={formSelectProps.MenuProps}
        data-testid={`${testIdPrefix}__select-${slug}`}
        renderValue={(selected) => {
          const sel = (selected as string) ?? '';
          if (!sel) {
            return (
              <span style={{ color: 'var(--text-primary-soft)' }}>
                {placeholderText}
              </span>
            );
          }
          const match = visible.find((o) => o.value === sel);
          return match ? match.label : sel;
        }}
      >
        {visible.map((o) => (
          <MenuItem
            key={o.value}
            value={o.value}
            data-testid={`${testIdPrefix}__select-${slug}-option-${o.value}`}
          >
            {o.label}
          </MenuItem>
        ))}
      </Select>
      <FormFieldError message={error || helper} />
    </Box>
  );
}

export type SectionKey = 'address' | 'nationalIds' | 'additionalInfo' | 'contact';

interface CandidateFieldSectionProps {
  sectionKey: SectionKey;
  schema: CandidateFieldSchema | null;
  values: CandidateFieldValues;
  errors?: CandidateFieldErrors;
  onChange: (key: string, value: CandidateFieldValue) => void;
  testIdPrefix?: string;
  /** Optional extra grid items rendered at the end of the section. */
  extras?: React.ReactNode;
  /** Override the section title. */
  titleOverride?: string;
  disabled?: boolean;
}

export function CandidateFieldSection({
  sectionKey,
  schema,
  values,
  errors,
  onChange,
  testIdPrefix = 'assign-candidate',
  extras,
  titleOverride,
  disabled = false,
}: CandidateFieldSectionProps) {
  const section = schema?.sections[sectionKey] ?? null;
  if (!section && !extras) return null;
  const title = titleOverride || section?.title || '';
  return (
    <Paper
      elevation={0}
      data-testid={`${testIdPrefix}__section-${fieldSlug(sectionKey)}`}
      sx={{
        padding: 0,
        boxShadow: 'none',
        backgroundColor: 'transparent',
      }}
    >
      {title ? (
        <Typography
          className="font-style-16"
          sx={sectionTitleSx}
          data-testid={`${testIdPrefix}__section-title-${fieldSlug(sectionKey)}`}
        >
          {title}
        </Typography>
      ) : null}
      <Grid container spacing={3}>
        {(section?.fields || []).map((f) => (
          <Grid key={f.key} size={{ xs: 12, sm: 6, md: 3 }}>
            <CandidateField
              field={f}
              value={values[f.key]}
              onChange={onChange}
              error={errors?.[f.key]}
              testIdPrefix={testIdPrefix}
              disabled={disabled}
            />
          </Grid>
        ))}
        {extras}
      </Grid>
    </Paper>
  );
}
