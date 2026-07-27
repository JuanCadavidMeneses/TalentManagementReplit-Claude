import React, { useState } from 'react';
import {
  Box,
  Typography,
  TextField,
  Grid,
  MenuItem,
  Paper,
  CircularProgress,
  Alert,
  Divider,
} from '@mui/material';
import { IqorPrimaryButton } from '@/components/iqorDialog';
import type { Candidate } from '../../../types/candidate';
import SingleDatePicker from '@/components/SingleDatePicker';
import { useLookup } from '@/hooks/useLookup';

interface PreOnboardingProps {
  candidate: Candidate;
  onUpdate: () => void;
}

// COUNTRIES kept locally as a fallback list of display names since this form
// historically used names (not codes) and the country lookup is keyed by ISO code.
const COUNTRIES = [
  'Colombia', 'United States', 'Canada', 'Mexico', 'Panama',
  'Trinidad and Tobago', 'Poland', 'Egypt', 'India', 'Philippines', 'Australia'
];

export const PreOnboarding: React.FC<PreOnboardingProps> = ({ candidate, onUpdate }) => {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const { values: SALUTATIONS } = useLookup('salutation');
  const { values: SUFFIXES } = useLookup('suffix');
  const { values: GENDERS } = useLookup('gender');
  const { values: MARITAL_STATUSES } = useLookup('marital_status');
  const { values: LANGUAGES } = useLookup('language');
  const { values: RELATIONSHIPS } = useLookup('relationship');
  
  const isRehire = candidate.hireType === 'Rehire';
  const isNewHire = candidate.hireType === 'New Hire' || !candidate.hireType;

  const existingEmergencyContacts = candidate.emergencyContacts as any || [
    { relationship: '', name: '', phone: '', email: '' },
    { relationship: '', name: '', phone: '', email: '' }
  ];

  const [formData, setFormData] = useState({
    email: candidate.email || '',
    phone: candidate.phone || '',
    preferredName: candidate.preferredName || '',
    legalFirstName: candidate.legalFirstName || '',
    legalMiddleName: candidate.legalMiddleName || '',
    legalLastName: candidate.legalLastName || '',
    salutation: candidate.salutation || '',
    suffix: candidate.suffix || '',
    gender: candidate.gender || '',
    maritalStatus: candidate.maritalStatus || '',
    primaryLanguage: candidate.primaryLanguage || '',
    secondaryLanguage: candidate.secondaryLanguage || '',
    dateOfBirth: candidate.dateOfBirth || '',
    countryOfBirth: candidate.countryOfBirth || '',
    nationality: candidate.nationality || '',
    nationalIdCountry: candidate.nationalIdCountry || '',
    nationalId: candidate.nationalId || '',
    pagibigNumber: candidate.pagibigNumber || '',
    philhealthNumber: candidate.philhealthNumber || '',
    tinNumber: candidate.tinNumber || '',
    sssNumber: candidate.sssNumber || '',
    homeCountry: candidate.homeCountry || '',
    homeStreet: candidate.homeStreet || '',
    homeDepartment: candidate.homeDepartment || '',
    homeCity: candidate.homeCity || '',
    homePostalCode: candidate.homePostalCode || '',
    emergencyContact1: {
      relationship: existingEmergencyContacts[0]?.relationship || '',
      name: existingEmergencyContacts[0]?.name || '',
      phone: existingEmergencyContacts[0]?.phone || '',
      email: existingEmergencyContacts[0]?.email || '',
    },
    emergencyContact2: {
      relationship: existingEmergencyContacts[1]?.relationship || '',
      name: existingEmergencyContacts[1]?.name || '',
      phone: existingEmergencyContacts[1]?.phone || '',
      email: existingEmergencyContacts[1]?.email || '',
    },
  });
  
  const [modifiedFields, setModifiedFields] = useState<Set<string>>(new Set());
  
  const handleFieldChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    const originalValue = (candidate as any)[field] || '';
    if (value !== originalValue) {
      setModifiedFields(prev => new Set(prev).add(field));
    } else {
      setModifiedFields(prev => {
        const newSet = new Set(prev);
        newSet.delete(field);
        return newSet;
      });
    }
    setSuccess(false);
    setError('');
  };

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setSuccess(false);
    setError('');
  };

  const handleEmergencyContactChange = (contactNumber: 1 | 2, field: string, value: string) => {
    const contactKey = `emergencyContact${contactNumber}` as 'emergencyContact1' | 'emergencyContact2';
    setFormData(prev => ({
      ...prev,
      [contactKey]: {
        ...prev[contactKey],
        [field]: value,
      }
    }));
    setSuccess(false);
    setError('');
  };

  const handleProceed = async () => {
    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      const emergencyContacts = [formData.emergencyContact1, formData.emergencyContact2];

      const updatePayload: Record<string, any> = {
        legalFirstName: formData.legalFirstName,
        legalMiddleName: formData.legalMiddleName,
        legalLastName: formData.legalLastName,
        salutation: formData.salutation,
        suffix: formData.suffix,
        gender: formData.gender,
        maritalStatus: formData.maritalStatus,
        primaryLanguage: formData.primaryLanguage,
        secondaryLanguage: formData.secondaryLanguage,
        dateOfBirth: formData.dateOfBirth,
        countryOfBirth: formData.countryOfBirth,
        nationality: formData.nationality,
        nationalIdCountry: formData.nationalIdCountry,
        nationalId: formData.nationalId,
        pagibigNumber: formData.pagibigNumber,
        philhealthNumber: formData.philhealthNumber,
        tinNumber: formData.tinNumber,
        sssNumber: formData.sssNumber,
        homeCountry: formData.homeCountry,
        homeStreet: formData.homeStreet,
        homeDepartment: formData.homeDepartment,
        homeCity: formData.homeCity,
        homePostalCode: formData.homePostalCode,
        preferredName: formData.preferredName,
        phone: formData.phone,
        emergencyContacts,
      };
      
      if (isNewHire) {
        updatePayload.email = formData.email;
      }

      const response = await fetch(`/api/candidates/${candidate.candidateId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatePayload),
      });

      if (!response.ok) {
        throw new Error('Failed to update pre-onboarding information');
      }
      
      if (modifiedFields.size > 0) {
        for (const field of modifiedFields) {
          await fetch(`/api/candidates/${candidate.id}/timeline`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              eventType: 'field_edit',
              fieldName: field,
              fromValue: (candidate as any)[field] || '',
              toValue: (formData as any)[field] || '',
              performedBy: 'Recruiter',
              performedByRole: 'Recruiter',
              notes: `Pre-onboarding field "${field}" updated`,
            }),
          });
        }
      }

      setSuccess(true);
      setModifiedFields(new Set());
      setTimeout(() => {
        onUpdate();
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box data-testid="pre-onboarding__root" sx={{
      width: '100%',
      height: '100%',
      overflow: 'auto',
    }}>
      <Paper
        data-testid="pre-onboarding__container"
        elevation={0}
        sx={{
          backgroundColor: 'var(--background-neutral-subtle)',
          padding: { xs: 'var(--spacing-4)', md: 'var(--spacing-8)' },
          margin: '0 auto',
        }}
      >
        <Box
          data-testid="pre-onboarding__header"
          sx={{
            backgroundColor: 'var(--background-paper-main)',
            padding: { xs: 'var(--spacing-4)', md: 'var(--spacing-8)' },
            marginBottom: { xs: 'var(--spacing-4)', md: 'var(--spacing-8)' },
            borderRadius: 'var(--border-radius-12)',
            border: 'var(--stroke-1) solid var(--border-neutral-soft)',
            display: 'flex',
            alignItems: 'center',
            gap: { xs: 'var(--spacing-2)', md: 'var(--spacing-4)' },
          }}
        >
          <Box className="font-style-16"
            sx={{
              width: 'var(--spacing-10)',
              height: 'var(--spacing-10)',
              borderRadius: 'var(--border-radius-pill)',
              backgroundColor: 'var(--background-info-soft)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-secondary-hard)',
            }}
          >
            1
          </Box>
          <Typography
            className="font-style-14"
            sx={{ color: 'var(--text-primary-main)' }}
          >
            Tell us about yourself
          </Typography>
        </Box>

        {success && (
          <Alert data-testid="pre-onboarding__success-alert" severity="success" sx={{ marginBottom: 'var(--spacing-4)' }}>
            Pre-onboarding information updated successfully!
          </Alert>
        )}

        {error && (
          <Alert data-testid="pre-onboarding__error-alert" severity="error" sx={{ marginBottom: 'var(--spacing-4)' }}>
            {error}
          </Alert>
        )}

        {isRehire && (
          <Alert 
            data-testid="pre-onboarding__rehire-alert"
            severity="info" 
            sx={{ 
              marginBottom: 'var(--spacing-4)',
              backgroundColor: 'var(--background-extended-orange-subtle)',
              border: 'var(--stroke-1) solid var(--border-extended-orange-soft)',
              '& .MuiAlert-icon': { color: 'var(--text-extended-orange-main)' }
            }}
          >
            <Typography className="font-style-10" sx={{ color: 'var(--text-extended-orange-hard)' }}>
              Rehire Candidate
            </Typography>
            <Typography className="font-style-9" sx={{ color: 'var(--text-extended-orange-hard)' }}>
              Please verify and correct any outdated information from the previous employment record.
            </Typography>
          </Alert>
        )}

        {modifiedFields.size > 0 && (
          <Alert 
            data-testid="pre-onboarding__modified-fields-alert"
            severity="warning" 
            sx={{ marginBottom: 'var(--spacing-4)' }}
          >
            You have modified {modifiedFields.size} field{modifiedFields.size > 1 ? 's' : ''}. Remember to save your changes.
          </Alert>
        )}

        <Paper
          data-testid="pre-onboarding__contact-info-section"
          elevation={0}
          sx={{
            padding: { xs: 'var(--spacing-4)', md: 'var(--spacing-8)' },
            backgroundColor: 'var(--background-paper-main)',
            borderRadius: 'var(--border-radius-8)',
            marginBottom: { xs: 'var(--spacing-4)', md: 'var(--spacing-8)' },
          }}
        >
          <Typography className="font-style-12"
            sx={{
              color: 'var(--text-primary-main)',
              backgroundColor: 'var(--background-neutral-soft)',
              padding: 'var(--spacing-4) var(--spacing-4)',
              marginBottom: 'var(--spacing-4)',
            }}
          >
            Contact Information
          </Typography>

          <Grid container spacing={3}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                data-testid="pre-onboarding__email-input"
                required
                label="Email Address"
                type="email"
                value={formData.email}
                onChange={(e) => handleFieldChange('email', e.target.value)}
                fullWidth
                disabled={!isNewHire}
                helperText={!isNewHire ? "Email can only be edited for new hires." : ""}
                sx={{
                  '& .MuiOutlinedInput-root': modifiedFields.has('email') ? {
                    backgroundColor: 'var(--background-success-subtle)',
                    '& fieldset': { borderColor: 'var(--action-success-selected)' }
                  } : {}
                }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                data-testid="pre-onboarding__phone-input"
                required
                label="Phone Number"
                value={formData.phone}
                onChange={(e) => handleFieldChange('phone', e.target.value)}
                fullWidth
                sx={{
                  '& .MuiOutlinedInput-root': modifiedFields.has('phone') ? {
                    backgroundColor: 'var(--background-success-subtle)',
                    '& fieldset': { borderColor: 'var(--action-success-selected)' }
                  } : {}
                }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                data-testid="pre-onboarding__preferred-name-input"
                label="Preferred Name (Optional)"
                value={formData.preferredName}
                onChange={(e) => handleFieldChange('preferredName', e.target.value)}
                fullWidth
                helperText="Name the candidate prefers to be called."
                sx={{
                  '& .MuiOutlinedInput-root': modifiedFields.has('preferredName') ? {
                    backgroundColor: 'var(--background-success-subtle)',
                    '& fieldset': { borderColor: 'var(--action-success-selected)' }
                  } : {}
                }}
              />
            </Grid>
          </Grid>
        </Paper>

        <Paper
          data-testid="pre-onboarding__legal-name-section"
          elevation={0}
          sx={{
            padding: { xs: 'var(--spacing-4)', md: 'var(--spacing-8)' },
            backgroundColor: 'var(--background-paper-main)',
            borderRadius: 'var(--border-radius-8)',
            marginBottom: { xs: 'var(--spacing-4)', md: 'var(--spacing-8)' },
          }}
        >
          <Typography className="font-style-12"
            sx={{
              color: 'var(--text-primary-main)',
              backgroundColor: 'var(--background-neutral-soft)',
              padding: 'var(--spacing-4) var(--spacing-4)',
              marginBottom: 'var(--spacing-4)',
            }}
          >
            Enter name as shown on National ID Card
          </Typography>

          <Grid container spacing={3}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                data-testid="pre-onboarding__legal-first-name-input"
                required
                label="First Name"
                value={formData.legalFirstName}
                onChange={(e) => handleChange('legalFirstName', e.target.value)}
                fullWidth
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                data-testid="pre-onboarding__legal-middle-name-input"
                label="Middle Name"
                value={formData.legalMiddleName}
                onChange={(e) => handleChange('legalMiddleName', e.target.value)}
                fullWidth
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                data-testid="pre-onboarding__legal-last-name-input"
                required
                label="Last Name"
                value={formData.legalLastName}
                onChange={(e) => handleChange('legalLastName', e.target.value)}
                fullWidth
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                data-testid="pre-onboarding__salutation-select"
                select
                label="Salutation"
                value={formData.salutation}
                onChange={(e) => handleChange('salutation', e.target.value)}
                fullWidth
              >
                {SALUTATIONS.map(sal => (
                  <MenuItem data-testid={`pre-onboarding__salutation-option-${sal.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} key={sal} value={sal}>{sal}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                data-testid="pre-onboarding__suffix-select"
                select
                label="Suffix"
                value={formData.suffix}
                onChange={(e) => handleChange('suffix', e.target.value)}
                fullWidth
              >
                {SUFFIXES.map(suf => (
                  <MenuItem data-testid={`pre-onboarding__suffix-option-${suf.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} key={suf} value={suf}>{suf}</MenuItem>
                ))}
              </TextField>
            </Grid>
          </Grid>
        </Paper>

        <Paper
          data-testid="pre-onboarding__gender-marital-section"
          elevation={0}
          sx={{
            padding: { xs: 'var(--spacing-4)', md: 'var(--spacing-8)' },
            backgroundColor: 'var(--background-paper-main)',
            borderRadius: 'var(--border-radius-8)',
            marginBottom: { xs: 'var(--spacing-4)', md: 'var(--spacing-8)' },
          }}
        >
          <Typography className="font-style-12"
            sx={{
              color: 'var(--text-primary-main)',
              backgroundColor: 'var(--background-neutral-soft)',
              padding: 'var(--spacing-4) var(--spacing-4)',
              marginBottom: 'var(--spacing-4)',
            }}
          >
            Enter Gender and Marital Status
          </Typography>

          <Grid container spacing={3}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                data-testid="pre-onboarding__gender-select"
                required
                select
                label="Gender"
                value={formData.gender}
                onChange={(e) => handleChange('gender', e.target.value)}
                fullWidth
              >
                {GENDERS.map(gender => (
                  <MenuItem data-testid={`pre-onboarding__gender-option-${gender.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} key={gender} value={gender}>{gender}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                data-testid="pre-onboarding__marital-status-select"
                required
                select
                label="Marital Status"
                value={formData.maritalStatus}
                onChange={(e) => handleChange('maritalStatus', e.target.value)}
                fullWidth
              >
                {MARITAL_STATUSES.map(status => (
                  <MenuItem data-testid={`pre-onboarding__marital-status-option-${status.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} key={status} value={status}>{status}</MenuItem>
                ))}
              </TextField>
            </Grid>
          </Grid>
        </Paper>

        <Paper
          data-testid="pre-onboarding__language-section"
          elevation={0}
          sx={{
            padding: { xs: 'var(--spacing-4)', md: 'var(--spacing-8)' },
            backgroundColor: 'var(--background-paper-main)',
            borderRadius: 'var(--border-radius-8)',
            marginBottom: { xs: 'var(--spacing-4)', md: 'var(--spacing-8)' },
          }}
        >
          <Typography className="font-style-12"
            sx={{
              color: 'var(--text-primary-main)',
              backgroundColor: 'var(--background-neutral-soft)',
              padding: 'var(--spacing-4) var(--spacing-4)',
              marginBottom: 'var(--spacing-4)',
            }}
          >
            Enter Language Skills
          </Typography>

          <Grid container spacing={3}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                data-testid="pre-onboarding__primary-language-select"
                select
                label="Primary Language"
                value={formData.primaryLanguage}
                onChange={(e) => handleChange('primaryLanguage', e.target.value)}
                fullWidth
              >
                {LANGUAGES.map(lang => (
                  <MenuItem data-testid={`pre-onboarding__primary-language-option-${lang.toLowerCase()}`} key={lang} value={lang}>{lang}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                data-testid="pre-onboarding__secondary-language-select"
                select
                label="Secondary Language"
                value={formData.secondaryLanguage}
                onChange={(e) => handleChange('secondaryLanguage', e.target.value)}
                fullWidth
              >
                {LANGUAGES.map(lang => (
                  <MenuItem data-testid={`pre-onboarding__secondary-language-option-${lang.toLowerCase()}`} key={lang} value={lang}>{lang}</MenuItem>
                ))}
              </TextField>
            </Grid>
          </Grid>
        </Paper>

        <Paper
          data-testid="pre-onboarding__biographical-section"
          elevation={0}
          sx={{
            padding: { xs: 'var(--spacing-4)', md: 'var(--spacing-8)' },
            backgroundColor: 'var(--background-paper-main)',
            borderRadius: 'var(--border-radius-8)',
            marginBottom: { xs: 'var(--spacing-4)', md: 'var(--spacing-8)' },
          }}
        >
          <Typography className="font-style-12"
            sx={{
              color: 'var(--text-primary-main)',
              backgroundColor: 'var(--background-neutral-soft)',
              padding: 'var(--spacing-4) var(--spacing-4)',
              marginBottom: 'var(--spacing-4)',
            }}
          >
            Biographical and National ID Information
          </Typography>

          <Grid container spacing={3}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Box data-testid="pre-onboarding__date-of-birth-wrapper">
                <Typography className="font-style-9" sx={{ mb: 'var(--spacing-2)', color: 'var(--text-primary-main)' }}>Date of Birth *</Typography>
                <SingleDatePicker
                  variant="input"
                  value={formData.dateOfBirth}
                  onChange={(v) => handleChange('dateOfBirth', v)}
                />
              </Box>
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                data-testid="pre-onboarding__country-of-birth-select"
                required
                select
                label="Country of Birth"
                value={formData.countryOfBirth}
                onChange={(e) => handleChange('countryOfBirth', e.target.value)}
                fullWidth
              >
                {COUNTRIES.map(country => (
                  <MenuItem data-testid={`pre-onboarding__country-of-birth-option-${country.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} key={country} value={country}>{country}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                data-testid="pre-onboarding__nationality-select"
                required
                select
                label="Nationality"
                value={formData.nationality}
                onChange={(e) => handleChange('nationality', e.target.value)}
                fullWidth
              >
                {COUNTRIES.map(country => (
                  <MenuItem data-testid={`pre-onboarding__nationality-option-${country.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} key={country} value={country}>{country}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                data-testid="pre-onboarding__national-id-country-input"
                required
                label="National ID Country"
                value={formData.nationalIdCountry}
                onChange={(e) => handleChange('nationalIdCountry', e.target.value)}
                fullWidth
                placeholder="e.g., COL"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                data-testid="pre-onboarding__national-id-input"
                required
                label="Cedula"
                value={formData.nationalId}
                onChange={(e) => handleChange('nationalId', e.target.value)}
                fullWidth
                placeholder="e.g., 1035914884"
              />
            </Grid>
          </Grid>

          {(formData.nationalIdCountry?.toLowerCase().includes('phil') || formData.nationalIdCountry?.toUpperCase() === 'PHL' || formData.countryOfBirth === 'Philippines' || formData.nationality === 'Philippines') && (
            <>
              <Divider sx={{ marginY: 'var(--spacing-4)' }} />
              <Typography className="font-style-10"
                sx={{
                  color: 'var(--text-primary-main)',
                  marginBottom: 'var(--spacing-4)',
                }}
              >
                National ID Information
              </Typography>
              <Grid container spacing={3}>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    data-testid="pre-onboarding__pagibig-number-input"
                    label="PAG-IBIG Number (ex format: NNNN-NNNNNN-NN)"
                    value={formData.pagibigNumber}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/[^0-9]/g, '').slice(0, 12);
                      let formatted = '';
                      for (let i = 0; i < raw.length; i++) {
                        if (i === 4 || i === 10) formatted += '-';
                        formatted += raw[i];
                      }
                      handleChange('pagibigNumber', formatted);
                    }}
                    fullWidth
                    placeholder="____-______-__"
                    inputProps={{ maxLength: 14 }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    data-testid="pre-onboarding__philhealth-number-input"
                    label="PHILHEALTH Number (ex format: NN-NNNNNNNNN-N)"
                    value={formData.philhealthNumber}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/[^0-9]/g, '').slice(0, 12);
                      let formatted = '';
                      for (let i = 0; i < raw.length; i++) {
                        if (i === 2 || i === 11) formatted += '-';
                        formatted += raw[i];
                      }
                      handleChange('philhealthNumber', formatted);
                    }}
                    fullWidth
                    placeholder="__-_________-_"
                    inputProps={{ maxLength: 14 }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    data-testid="pre-onboarding__tin-number-input"
                    label="TIN (ex format: NNN-NNN-NNN)"
                    value={formData.tinNumber}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/[^0-9]/g, '').slice(0, 9);
                      let formatted = '';
                      for (let i = 0; i < raw.length; i++) {
                        if (i === 3 || i === 6) formatted += '-';
                        formatted += raw[i];
                      }
                      handleChange('tinNumber', formatted);
                    }}
                    fullWidth
                    placeholder="___-___-___"
                    inputProps={{ maxLength: 11 }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    data-testid="pre-onboarding__sss-number-input"
                    label="SSS Number (ex format: NN-NNNNNNN-N)"
                    value={formData.sssNumber}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/[^0-9]/g, '').slice(0, 10);
                      let formatted = '';
                      for (let i = 0; i < raw.length; i++) {
                        if (i === 2 || i === 9) formatted += '-';
                        formatted += raw[i];
                      }
                      handleChange('sssNumber', formatted);
                    }}
                    fullWidth
                    placeholder="__-_______-_"
                    inputProps={{ maxLength: 12 }}
                  />
                </Grid>
              </Grid>
            </>
          )}
        </Paper>

        <Paper
          data-testid="pre-onboarding__home-address-section"
          elevation={0}
          sx={{
            padding: { xs: 'var(--spacing-4)', md: 'var(--spacing-8)' },
            backgroundColor: 'var(--background-paper-main)',
            borderRadius: 'var(--border-radius-8)',
            marginBottom: { xs: 'var(--spacing-4)', md: 'var(--spacing-8)' },
          }}
        >
          <Typography className="font-style-12"
            sx={{
              color: 'var(--text-primary-main)',
              backgroundColor: 'var(--background-neutral-soft)',
              padding: 'var(--spacing-4) var(--spacing-4)',
              marginBottom: 'var(--spacing-4)',
            }}
          >
            Primary Home Address
          </Typography>

          <Grid container spacing={3}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                data-testid="pre-onboarding__home-country-select"
                required
                select
                label="Country"
                value={formData.homeCountry}
                onChange={(e) => handleChange('homeCountry', e.target.value)}
                fullWidth
              >
                {COUNTRIES.map(country => (
                  <MenuItem data-testid={`pre-onboarding__home-country-option-${country.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} key={country} value={country}>{country}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                data-testid="pre-onboarding__home-street-input"
                required
                label="Street/Avenue Number"
                value={formData.homeStreet}
                onChange={(e) => handleChange('homeStreet', e.target.value)}
                fullWidth
                placeholder="e.g., Cra. 41 ## 57 sur - 53, U"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                data-testid="pre-onboarding__home-department-input"
                required
                label="Department"
                value={formData.homeDepartment}
                onChange={(e) => handleChange('homeDepartment', e.target.value)}
                fullWidth
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                data-testid="pre-onboarding__home-city-input"
                required
                label="City"
                value={formData.homeCity}
                onChange={(e) => handleChange('homeCity', e.target.value)}
                fullWidth
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                data-testid="pre-onboarding__home-postal-code-input"
                label="Postal Code"
                value={formData.homePostalCode}
                onChange={(e) => handleChange('homePostalCode', e.target.value)}
                fullWidth
              />
            </Grid>
          </Grid>
        </Paper>

        <Paper
          data-testid="pre-onboarding__emergency-contacts-section"
          elevation={0}
          sx={{
            padding: { xs: 'var(--spacing-4)', md: 'var(--spacing-8)' },
            backgroundColor: 'var(--background-paper-main)',
            borderRadius: 'var(--border-radius-8)',
            marginBottom: { xs: 'var(--spacing-4)', md: 'var(--spacing-8)' },
          }}
        >
          <Typography className="font-style-12"
            sx={{
              color: 'var(--text-primary-main)',
              backgroundColor: 'var(--background-neutral-soft)',
              padding: 'var(--spacing-4) var(--spacing-4)',
              marginBottom: 'var(--spacing-4)',
            }}
          >
            Tell us who to contact in Case of Emergency
          </Typography>

          <Typography className="font-style-10"
            sx={{
              color: 'var(--text-neutral-main)',
              marginBottom: 'var(--spacing-4)',
            }}
          >
            Emergency Contact 1
          </Typography>

          <Grid container spacing={3} sx={{ marginBottom: 'var(--spacing-8)' }}>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                data-testid="pre-onboarding__emergency-contact-1-relationship-select"
                required
                select
                label="Relationship"
                value={formData.emergencyContact1.relationship}
                onChange={(e) => handleEmergencyContactChange(1, 'relationship', e.target.value)}
                fullWidth
              >
                {RELATIONSHIPS.map(rel => (
                  <MenuItem data-testid={`pre-onboarding__emergency-contact-1-relationship-option-${rel.toLowerCase()}`} key={rel} value={rel}>{rel}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                data-testid="pre-onboarding__emergency-contact-1-name-input"
                required
                label="Name"
                value={formData.emergencyContact1.name}
                onChange={(e) => handleEmergencyContactChange(1, 'name', e.target.value)}
                fullWidth
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                data-testid="pre-onboarding__emergency-contact-1-phone-input"
                required
                label="Primary Phone Number"
                value={formData.emergencyContact1.phone}
                onChange={(e) => handleEmergencyContactChange(1, 'phone', e.target.value)}
                fullWidth
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                data-testid="pre-onboarding__emergency-contact-1-email-input"
                label="Email Address"
                type="email"
                value={formData.emergencyContact1.email}
                onChange={(e) => handleEmergencyContactChange(1, 'email', e.target.value)}
                fullWidth
              />
            </Grid>
          </Grid>

          <Typography className="font-style-10"
            sx={{
              color: 'var(--text-neutral-main)',
              marginBottom: 'var(--spacing-4)',
            }}
          >
            Emergency Contact 2
          </Typography>

          <Grid container spacing={3}>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                data-testid="pre-onboarding__emergency-contact-2-relationship-select"
                select
                label="Relationship"
                value={formData.emergencyContact2.relationship}
                onChange={(e) => handleEmergencyContactChange(2, 'relationship', e.target.value)}
                fullWidth
              >
                {RELATIONSHIPS.map(rel => (
                  <MenuItem data-testid={`pre-onboarding__emergency-contact-2-relationship-option-${rel.toLowerCase()}`} key={rel} value={rel}>{rel}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                data-testid="pre-onboarding__emergency-contact-2-name-input"
                label="Name"
                value={formData.emergencyContact2.name}
                onChange={(e) => handleEmergencyContactChange(2, 'name', e.target.value)}
                fullWidth
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                data-testid="pre-onboarding__emergency-contact-2-phone-input"
                label="Primary Phone Number"
                value={formData.emergencyContact2.phone}
                onChange={(e) => handleEmergencyContactChange(2, 'phone', e.target.value)}
                fullWidth
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                data-testid="pre-onboarding__emergency-contact-2-email-input"
                label="Email Address"
                type="email"
                value={formData.emergencyContact2.email}
                onChange={(e) => handleEmergencyContactChange(2, 'email', e.target.value)}
                fullWidth
              />
            </Grid>
          </Grid>
        </Paper>

        <Box data-testid="pre-onboarding__actions" sx={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--spacing-4)', marginTop: 'var(--spacing-4)' }}>
          <IqorPrimaryButton data-testid="pre-onboarding__save-button" onClick={handleProceed} disabled={loading}>
            {loading ? <CircularProgress data-testid="pre-onboarding__save-spinner" size={24} sx={{ color: 'var(--text-softer)' }} /> : 'Save & Proceed'}
          </IqorPrimaryButton>
        </Box>
      </Paper>
    </Box>
  );
};
