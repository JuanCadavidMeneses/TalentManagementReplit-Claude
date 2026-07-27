import React, { useState, useMemo } from 'react';
import {
  Box,
  Typography,
  TextField,
  Grid,
  MenuItem,
  Paper,
  CircularProgress,
  Alert,
} from '@mui/material';
import { IqorPrimaryButton } from '@/components/iqorDialog';
import type { Candidate } from '../../../types/candidate';
import {
  formFieldSx,
  formMultilineFieldSx,
  FormFieldLabel,
  formSelectProps,
} from '@/styles/shared';
import { useCandidateFieldSchema } from '@/hooks/useCandidateFieldSchema';

const COUNTRY_NAME_TO_ISO3: Record<string, string> = {
  'Australia': 'AUS',
  'Canada': 'CAN',
  'Colombia': 'COL',
  'Egypt': 'EGY',
  'Hong Kong': 'HKG',
  'India': 'IND',
  'Mexico': 'MEX',
  'Panama': 'PAN',
  'Philippines': 'PHL',
  'Poland': 'POL',
  'Trinidad and Tobago': 'TTO',
  'United States': 'USA',
};

const DEFAULT_PHONE_DIGITS = 10;

function phoneDigitsMax(schema: ReturnType<typeof useCandidateFieldSchema>['schema'], fieldKey: 'mobilePrimaryPhone' | 'secondaryPhone'): number {
  const f = schema?.sections?.contact?.fields?.find((x) => x.key === fieldKey);
  return typeof f?.digitsMax === 'number' ? f.digitsMax : DEFAULT_PHONE_DIGITS;
}

function phonePlaceholder(digitsMax: number): string {
  return Array(digitsMax).fill('_').join(' ');
}

function sanitizePhone(raw: string, digitsMax: number): string {
  return raw.replace(/\D/g, '').slice(0, digitsMax);
}

function formatPhoneDigits(digits: string): string {
  if (!digits) return '';
  const chunks: string[] = [];
  let start = 0;
  while (digits.length - start > 4) {
    chunks.push(digits.slice(start, start + 3));
    start += 3;
  }
  if (start < digits.length) chunks.push(digits.slice(start));
  return chunks.join(' ');
}

interface PersonalInformationProps {
  candidate: Candidate;
  onUpdate: () => void;
}

const CONTACT_METHODS = ['Email', 'Phone', 'SMS'];

const EDUCATION_LEVELS = [
  'High School/GED',
  'Some College',
  'Associate Degree',
  'Bachelor Degree',
  'Master Degree',
  'Doctorate',
  'Professional Degree',
];

const COUNTRIES = [
  'Colombia',
  'United States',
  'Canada',
  'Mexico',
  'Panama',
  'Trinidad and Tobago',
  'Poland',
  'Egypt',
  'India',
  'Philippines',
  'Australia',
];

const US_STATES = [
  'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado',
  'Connecticut', 'Delaware', 'Florida', 'Georgia', 'Hawaii', 'Idaho',
  'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana',
  'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota',
  'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada',
  'New Hampshire', 'New Jersey', 'New Mexico', 'New York',
  'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon',
  'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota',
  'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington',
  'West Virginia', 'Wisconsin', 'Wyoming'
];

const COLOMBIA_DEPARTMENTS = [
  'Antioquia', 'Atlántico', 'Bogotá D.C.', 'Bolívar', 'Boyacá',
  'Caldas', 'Caquetá', 'Cauca', 'Cesar', 'Chocó', 'Córdoba',
  'Cundinamarca', 'Guainía', 'Guaviare', 'Huila', 'La Guajira',
  'Magdalena', 'Meta', 'Nariño', 'Norte de Santander', 'Putumayo',
  'Quindío', 'Risaralda', 'San Andrés y Providencia', 'Santander',
  'Sucre', 'Tolima', 'Valle del Cauca', 'Vaupés', 'Vichada'
];

interface FieldWrapperProps {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}

const FieldWrapper: React.FC<FieldWrapperProps> = ({ label, required, children }) => (
  <Box>
    <FormFieldLabel text={label} required={required} />
    {children}
  </Box>
);

export const PersonalInformation: React.FC<PersonalInformationProps> = ({ candidate, onUpdate }) => {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    firstName: candidate.firstName || '',
    middleName: candidate.middleName || '',
    lastName: candidate.lastName || '',
    email: candidate.email || '',
    phone: candidate.phone || '',
    secondaryPhone: candidate.secondaryPhone || '',
    preferredContactMethod: candidate.preferredContactMethod || 'Email',
    countryOfResidence: candidate.countryOfResidence || '',
    addressLine1: candidate.addressLine1 || '',
    addressLine2: candidate.addressLine2 || '',
    addressLine3: candidate.addressLine3 || '',
    city: candidate.city || '',
    state: candidate.state || '',
    postalCode: candidate.postalCode || '',
    educationLevel: candidate.educationLevel || '',
  });

  const countryIso3 = useMemo(
    () => COUNTRY_NAME_TO_ISO3[formData.countryOfResidence] ?? null,
    [formData.countryOfResidence],
  );
  const { schema: countrySchema } = useCandidateFieldSchema(countryIso3);

  const primaryPhoneMax = phoneDigitsMax(countrySchema, 'mobilePrimaryPhone');
  const secondaryPhoneMax = phoneDigitsMax(countrySchema, 'secondaryPhone');

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setSuccess(false);
    setError('');
  };

  const handlePhoneChange = (field: 'phone' | 'secondaryPhone', raw: string) => {
    const max = field === 'phone' ? primaryPhoneMax : secondaryPhoneMax;
    handleChange(field, sanitizePhone(raw, max));
  };

  const handleSave = async () => {
    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      const response = await fetch(`/api/candidates/${candidate.candidateId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          fullName: `${formData.firstName} ${formData.middleName} ${formData.lastName}`.trim().replace(/\s+/g, ' '),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to update personal information');
      }

      setSuccess(true);
      setTimeout(() => {
        onUpdate();
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const getStateOptions = () => {
    if (formData.countryOfResidence === 'Colombia') return COLOMBIA_DEPARTMENTS;
    if (formData.countryOfResidence === 'United States') return US_STATES;
    return [];
  };

  return (
    <Box data-testid="personal-information__root" sx={{
      width: '100%',
      height: '100%',
      overflow: 'auto',
    }}>
      <Paper
        data-testid="personal-information__container"
        elevation={0}
        sx={{
          backgroundColor: 'var(--background-neutral-subtle)',
          padding: { xs: 'var(--spacing-4)', md: 'var(--spacing-8)' },
          margin: '0 auto',
        }}
      >
        <Box
          data-testid="personal-information__header"
          sx={{
            backgroundColor: 'var(--background-primary-main)',
            padding: { xs: 'var(--spacing-4)', md: 'var(--spacing-8)' },
            marginBottom: { xs: 'var(--spacing-4)', md: 'var(--spacing-8)' },
            borderRadius: 'var(--border-radius-8)',
          }}
        >
          <Typography className="font-style-18"
            sx={{
              color: 'var(--text-softer)',
            }}
          >
            Personal Information
          </Typography>
        </Box>

        {success && (
          <Alert data-testid="personal-information__success-alert" severity="success" sx={{ marginBottom: 'var(--spacing-4)' }}>
            Personal information updated successfully!
          </Alert>
        )}

        {error && (
          <Alert data-testid="personal-information__error-alert" severity="error" sx={{ marginBottom: 'var(--spacing-4)' }}>
            {error}
          </Alert>
        )}

        <Paper
          data-testid="personal-information__form-container"
          elevation={0}
          sx={{
            padding: { xs: 'var(--spacing-4)', md: 'var(--spacing-8)' },
            backgroundColor: 'var(--background-paper-main)',
            borderRadius: 'var(--border-radius-8)',
          }}
        >
          <Grid container spacing={3}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FieldWrapper label="Candidate ID">
                <TextField
                  data-testid="personal-information__candidate-id-input"
                  value={candidate.candidateId}
                  fullWidth
                  disabled
                  sx={formFieldSx}
                />
              </FieldWrapper>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <FieldWrapper label="Email Address" required>
                <TextField
                  data-testid="personal-information__email-input"
                  value={formData.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  fullWidth
                  type="email"
                  sx={formFieldSx}
                />
              </FieldWrapper>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <FieldWrapper label="Legal First Name" required>
                <TextField
                  data-testid="personal-information__first-name-input"
                  value={formData.firstName}
                  onChange={(e) => handleChange('firstName', e.target.value)}
                  fullWidth
                  sx={formFieldSx}
                />
              </FieldWrapper>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <FieldWrapper label="Middle Name">
                <TextField
                  data-testid="personal-information__middle-name-input"
                  value={formData.middleName}
                  onChange={(e) => handleChange('middleName', e.target.value)}
                  fullWidth
                  sx={formFieldSx}
                />
              </FieldWrapper>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <FieldWrapper label="Legal Last Name" required>
                <TextField
                  data-testid="personal-information__last-name-input"
                  value={formData.lastName}
                  onChange={(e) => handleChange('lastName', e.target.value)}
                  fullWidth
                  sx={formFieldSx}
                />
              </FieldWrapper>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <FieldWrapper label="Mobile/Primary Number" required>
                <TextField
                  data-testid="personal-information__phone-input"
                  value={formatPhoneDigits(formData.phone)}
                  onChange={(e) => handlePhoneChange('phone', e.target.value)}
                  fullWidth
                  placeholder={phonePlaceholder(primaryPhoneMax)}
                  sx={formFieldSx}
                />
              </FieldWrapper>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <FieldWrapper label="Secondary Phone (optional)">
                <TextField
                  data-testid="personal-information__secondary-phone-input"
                  value={formatPhoneDigits(formData.secondaryPhone)}
                  onChange={(e) => handlePhoneChange('secondaryPhone', e.target.value)}
                  fullWidth
                  placeholder={phonePlaceholder(secondaryPhoneMax)}
                  sx={formFieldSx}
                />
              </FieldWrapper>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <FieldWrapper label="Preferred Contact Method" required>
                <TextField
                  data-testid="personal-information__preferred-contact-method-select"
                  select
                  value={formData.preferredContactMethod}
                  onChange={(e) => handleChange('preferredContactMethod', e.target.value)}
                  fullWidth
                  sx={formFieldSx}
                  SelectProps={formSelectProps}
                >
                  {CONTACT_METHODS.map(method => (
                    <MenuItem data-testid={`personal-information__preferred-contact-method-option-${method.toLowerCase()}`} key={method} value={method}>{method}</MenuItem>
                  ))}
                </TextField>
              </FieldWrapper>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <FieldWrapper label="Country/Region of Residence" required>
                <TextField
                  data-testid="personal-information__country-select"
                  select
                  value={formData.countryOfResidence}
                  onChange={(e) => handleChange('countryOfResidence', e.target.value)}
                  fullWidth
                  sx={formFieldSx}
                  SelectProps={formSelectProps}
                >
                  {COUNTRIES.map(country => (
                    <MenuItem data-testid={`personal-information__country-option-${country.toLowerCase().replace(/\s+/g, '-')}`} key={country} value={country}>{country}</MenuItem>
                  ))}
                </TextField>
              </FieldWrapper>
            </Grid>

            <Grid size={12}>
              <FieldWrapper label="Address Line 1" required>
                <TextField
                  data-testid="personal-information__address-line-1-input"
                  value={formData.addressLine1}
                  onChange={(e) => handleChange('addressLine1', e.target.value)}
                  fullWidth
                  multiline
                  rows={2}
                  sx={formMultilineFieldSx}
                />
              </FieldWrapper>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <FieldWrapper label="Address Line 2">
                <TextField
                  data-testid="personal-information__address-line-2-input"
                  value={formData.addressLine2}
                  onChange={(e) => handleChange('addressLine2', e.target.value)}
                  fullWidth
                  sx={formFieldSx}
                />
              </FieldWrapper>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <FieldWrapper label="Address Line 3">
                <TextField
                  data-testid="personal-information__address-line-3-input"
                  value={formData.addressLine3}
                  onChange={(e) => handleChange('addressLine3', e.target.value)}
                  fullWidth
                  sx={formFieldSx}
                />
              </FieldWrapper>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <FieldWrapper label="City" required>
                <TextField
                  data-testid="personal-information__city-input"
                  value={formData.city}
                  onChange={(e) => handleChange('city', e.target.value)}
                  fullWidth
                  sx={formFieldSx}
                />
              </FieldWrapper>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <FieldWrapper label="State/Province" required>
                <TextField
                  data-testid="personal-information__state-select"
                  select
                  value={formData.state}
                  onChange={(e) => handleChange('state', e.target.value)}
                  fullWidth
                  disabled={!formData.countryOfResidence || getStateOptions().length === 0}
                  sx={formFieldSx}
                  SelectProps={formSelectProps}
                >
                  {getStateOptions().map(state => (
                    <MenuItem data-testid={`personal-information__state-option-${state.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} key={state} value={state}>{state}</MenuItem>
                  ))}
                </TextField>
              </FieldWrapper>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <FieldWrapper label="Zip/Postal Code">
                <TextField
                  data-testid="personal-information__postal-code-input"
                  value={formData.postalCode}
                  onChange={(e) => handleChange('postalCode', e.target.value)}
                  fullWidth
                  sx={formFieldSx}
                />
              </FieldWrapper>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <FieldWrapper label="What is your highest level of education?">
                <TextField
                  data-testid="personal-information__education-level-select"
                  select
                  value={formData.educationLevel}
                  onChange={(e) => handleChange('educationLevel', e.target.value)}
                  fullWidth
                  sx={formFieldSx}
                  SelectProps={formSelectProps}
                >
                  {EDUCATION_LEVELS.map(level => (
                    <MenuItem data-testid={`personal-information__education-level-option-${level.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} key={level} value={level}>{level}</MenuItem>
                  ))}
                </TextField>
              </FieldWrapper>
            </Grid>
          </Grid>

          <Box sx={{ display: 'flex', justifyContent: 'flex-end', marginTop: 'var(--spacing-8)' }}>
            <IqorPrimaryButton data-testid="personal-information__save-button" onClick={handleSave} disabled={loading}>
              {loading ? <CircularProgress data-testid="personal-information__save-spinner" size={24} sx={{ color: 'var(--text-softer)' }} /> : 'Save'}
            </IqorPrimaryButton>
          </Box>
        </Paper>
      </Paper>
    </Box>
  );
};
