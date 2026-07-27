import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Typography,
  Paper,
  TextField,
  Select,
  MenuItem,
  Switch,
  FormControlLabel,
  RadioGroup,
  Radio,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Grid,
  Chip,
  IconButton,
  CircularProgress,
  Autocomplete,
  Divider,
} from '@mui/material';
import { PageBreadcrumb } from '../../../components/PageBreadcrumb';
import { IqorModal, IqorPrimaryButton, IqorSecondaryButton, IqorSuccessButton } from '@/components/iqorDialog';
import type { Candidate } from '../../../types/candidate';
import type { PrehireProfile } from '../../../types/prehireProfile';
import { getPrehireProfile, savePrehireProfile } from '../../../types/prehireProfile';
import { formFieldSx, formSelectSx, formSelectProps, formSwitchSx, formRadioSx, formRadioLabelSx, formAutocompleteSx, formAutocompleteSlotProps, FormFieldError, FormFieldLabel } from '@/styles/shared';
import { useTrainers } from '@/hooks/useTrainers';
import SingleDatePicker from '@/components/SingleDatePicker';
import CheckBorderFilledUrl from '@/assets/icons/CheckBorderFilled.svg?url';
import CloseBorderFilledUrl from '@/assets/icons/CloseBorderFilled.svg?url';
import EditBorderFilledUrl from '@/assets/icons/EditBorderFilled.svg?url';
import PreviewBorderFilledUrl from '@/assets/icons/PreviewBorderFilled.svg?url';
import SaveBorderFilledUrl from '@/assets/icons/SaveBorderFilled.svg?url';
import { useLookup } from '@/hooks/useLookup';

interface FoundationObject {
  id: string;
  objectType: string;
  code: string;
  name: string;
  parentCode: string | null;
  parentType: string | null;
  metadata: any;
}

interface CandidatePrehirePageProps {
  candidate: Candidate;
  onBack: () => void;
  embedded?: boolean;
}

const sectionPaperSx = {
  padding: 'var(--spacing-8)',
  borderRadius: 'var(--border-radius-12)',
  border: 'var(--stroke-1) solid var(--border-neutral-soft)',
  marginBottom: 'var(--spacing-8)',
};

const sectionTitleSx = {
  color: 'var(--text-primary-main)',
  marginBottom: 'var(--spacing-8)',
};

const fieldLabelSx = {
  color: 'var(--text-primary-main)',
  marginBottom: 'var(--spacing-2)',
};

const disabledBg = { backgroundColor: 'var(--background-neutral-subtle)' };

const tableHeaderSx = {
  backgroundColor: 'var(--background-neutral-soft)',
  '& th': {
    color: 'var(--text-primary-main)',
    padding: 'var(--spacing-12)',
    fontFamily: 'var(--font-family)',
    fontSize: 'var(--font-size-5)',
    fontWeight: 'var(--font-weight-semi-bold)',
    lineHeight: 'var(--line-height-default)',
  },
};

const tableBodyCellSx = {
  '& td': { padding: 'var(--spacing-12)' },
};

function createDefaultProfile(candidate: Candidate): PrehireProfile {
  return {
    prehireStatus: candidate.status || '',
    prehireSubStatus: candidate.subStatus || '',
    prescreenInterviewCompleted: '',
    prescreenInterviewDate: '',
    finalInterviewResult: '',
    finalInterviewComplete: '',
    finalInterviewDate: '',
    applicationSigned: '',
    applicationSignedDate: '',
    offerSentDate: '',
    offerResponseDate: '',
    offerResponse: '',
    backgroundCheckCompleted: '',
    backgroundCheckDate: '',
    backgroundCheckResult: '',
    preOnboardingCompleted: '',
    preOnboardingCompletedDate: '',
    targetHireDate: candidate.targetHireDate || '',
    departmentCode: '',
    mostRecentPrehireValidationCompletedBy: '',
    mostRecentPrehireValidationCompletedDate: '',
    mostRecentNoShowActionBy: '',
    mostRecentNoShowDate: '',
    org: {
      jobReqId: candidate.requisitionId || '',
      country: '',
      legalEntity: '',
      workLocation: candidate.workLocation || '',
      functionalArea: candidate.functionalArea || '',
      functionalSubArea: '',
      vertical: '',
      profitCenter: '',
      opContactCenter: '',
      client: candidate.client || '',
      deptCode: '',
      costCenter: '',
      supervisorManager: candidate.hiringManager || '',
    },
    job: {
      hireDate: candidate.targetHireDate || '',
      event: 'Hiring',
      eventReason: 'New Position',
      jobTitle: candidate.positionApplied || candidate.currentJobTitle || '',
      localJobTitle: '',
      payGrade: '',
      standardWeeklyWorkHours: '',
      iqorFTE: '',
      isFulltimeEmployee: true,
      employeeClass: '',
      targetEndDateSeasonalTemp: '',
      probationaryPeriodEndDate: '',
      employeeNoticePeriod: '',
      workMode: 'Onsite',
      willBeHybrid: 'NO',
      ableToBeOnsite: 'YES',
      isEmailNeeded: true,
      byod: 'NO',
      competencyIndicator: '',
      loadingOneSelf: 'NO',
      trainer: '',
    },
    progression: {
      trainingStartDate: '',
      trainingEndDate: '',
      nestingStartDate: '',
      nestingEndDate: '',
    },
    employmentDates: {
      originalHireDate: candidate.targetHireDate || '',
      acquisitionDate: '',
    },
    compensation: {
      payGroup: '',
      recurringPay: [],
      nonRecurringPay: [],
    },
    personal: {
      firstName: candidate.firstName || candidate.fullName?.split(' ')[0] || '',
      middleName: candidate.middleName || '',
      lastName: candidate.lastName || candidate.fullName?.split(' ').slice(-1)[0] || '',
      secondLastName: '',
      salutation: candidate.salutation || '',
      suffix: candidate.suffix || '',
      gender: candidate.gender || '',
      maritalStatus: candidate.maritalStatus || '',
      dateOfBirth: candidate.dateOfBirth || '',
      countryOfBirth: candidate.countryOfBirth || '',
      nationality: candidate.nationality || '',
      primaryLanguage: candidate.primaryLanguage || '',
      secondaryLanguage: candidate.secondaryLanguage || '',
    },
    additionalPersonal: {
      placeOfBirthCityTown: '',
      mothersMaidenFirstName: '',
      mothersMaidenMiddleName: '',
      mothersMaidenLastName: '',
    },
    address: {
      houseNumber: '',
      streetVillageSubdivisionBarangay: candidate.addressLine1 || '',
      cityMunicipality: candidate.city || '',
      province: candidate.state || '',
      zipCode: candidate.postalCode || '',
    },
    nationalIds: {
      pagibigNumber: '',
      philhealthNumber: '',
      tin: '',
      sssNumber: '',
    },
    contact: {
      mobilePrimaryPhone: candidate.phone || '',
      secondaryPhone: candidate.secondaryPhone || '',
      personalEmail: candidate.email || '',
    },
    emergencyContacts: (() => {
      const blank = () => ({ name: '', relationship: '', personalEmail: '', primaryPhone: '' });
      const mapped = (candidate.emergencyContacts ?? []).map(ec => ({
        name: ec.name,
        relationship: ec.relationship,
        personalEmail: ec.email,
        primaryPhone: ec.phone,
      }));
      while (mapped.length < 2) mapped.push(blank());
      return mapped;
    })(),
    onboardingDocuments: [],
    prehireValidationCompleted: false,
  };
}

export function CandidatePrehirePage({ candidate, onBack, embedded }: CandidatePrehirePageProps) {
  const [mode, setMode] = useState<'VIEW' | 'EDIT'>('VIEW');
  const [profile, setProfile] = useState<PrehireProfile | null>(null);
  const [editProfile, setEditProfile] = useState<PrehireProfile | null>(null);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [foundationObjects, setFoundationObjects] = useState<FoundationObject[]>([]);
  const [foLoading, setFoLoading] = useState(true);
  const { values: COMPETENCY_INDICATORS } = useLookup('competency_indicator');
  const { values: trainerOptions } = useTrainers();

  useEffect(() => {
    fetch('/api/foundation-objects')
      .then(res => res.json())
      .then((data: FoundationObject[]) => { setFoundationObjects(data); setFoLoading(false); })
      .catch(() => setFoLoading(false));
  }, []);

  const foByType = useMemo(() => {
    const map: Record<string, FoundationObject[]> = {};
    foundationObjects.forEach(obj => {
      if (!map[obj.objectType]) map[obj.objectType] = [];
      map[obj.objectType].push(obj);
    });
    Object.values(map).forEach(arr => arr.sort((a, b) => a.name.localeCompare(b.name)));
    return map;
  }, [foundationObjects]);

  const toSelectOptions = (items: FoundationObject[] | undefined) =>
    (items || []).map(i => ({ value: i.code, label: `${i.code} - ${i.name}` }));

  useEffect(() => {
    const loaded = getPrehireProfile(candidate.candidateId);
    let p = loaded || createDefaultProfile(candidate);
    if (p.targetHireDate && !p.employmentDates?.originalHireDate) {
      p = { ...p, employmentDates: { ...(p.employmentDates || { acquisitionDate: '' }), originalHireDate: p.targetHireDate } };
    }
    setProfile(p);
    setEditProfile(JSON.parse(JSON.stringify(p)));
  }, [candidate.candidateId]);

  if (!profile || !editProfile) return null;

  const current = mode === 'EDIT' ? editProfile : profile;

  const handleEdit = () => {
    setEditProfile(JSON.parse(JSON.stringify(profile)));
    setMode('EDIT');
  };

  const handleCancel = () => {
    setEditProfile(JSON.parse(JSON.stringify(profile)));
    setMode('VIEW');
  };

  const handleSave = () => {
    const errs: Record<string, string> = {};
    if (!editProfile?.targetHireDate) {
      errs.targetHireDate = 'Target Hire Date is required';
    }
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }
    setFormErrors({});
    savePrehireProfile(candidate.candidateId, editProfile);
    setProfile(JSON.parse(JSON.stringify(editProfile)));
    setMode('VIEW');
  };

  const handleValidationComplete = () => {
    const updated = { ...profile };
    updated.prehireValidationCompleted = true;
    updated.mostRecentPrehireValidationCompletedBy = 'HR Admin';
    updated.mostRecentPrehireValidationCompletedDate = new Date().toISOString();
    savePrehireProfile(candidate.candidateId, updated);
    setProfile(updated);
    setEditProfile(JSON.parse(JSON.stringify(updated)));
    setConfirmDialogOpen(false);
  };

  const updateField = (field: string, value: any) => {
    setEditProfile((prev: PrehireProfile | null) => {
      if (!prev) return prev;
      const next = { ...prev, [field]: value };
      if (field === 'targetHireDate' && value) {
        next.employmentDates = { ...prev.employmentDates, originalHireDate: value };
      }
      return next;
    });
    if (formErrors[field]) {
      setFormErrors(prev => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const updateNested = (section: string, field: string, value: any) => {
    setEditProfile((prev: PrehireProfile | null) => {
      if (!prev) return prev;
      return { ...prev, [section]: { ...(prev as any)[section], [field]: value } };
    });
  };

  const isEditing = mode === 'EDIT';
  const readOnly = !isEditing;

  const fieldSlug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  const renderField = (label: string, value: string, onChange?: (v: string) => void, opts?: { type?: string; alwaysReadOnly?: boolean; disabled?: boolean; select?: { value: string; label: string }[]; required?: boolean; error?: string }) => {
    const isDisabled = readOnly || opts?.alwaysReadOnly || opts?.disabled;
    const displayValue = (opts?.select && isDisabled)
      ? (opts.select.find(o => o.value === value)?.label || value)
      : value;
    const slug = fieldSlug(label);
    const showRequired = opts?.required && !readOnly;
    return (
      <Box data-testid={`candidate-prehire-page__field-${slug}`}>
        <Typography className="font-style-9" sx={fieldLabelSx} data-testid={`candidate-prehire-page__field-${slug}-label`}>
          {label}
          {showRequired && <Box component="span" sx={{ color: 'var(--text-error-main)', ml: '2px' }}>*</Box>}
        </Typography>
        {opts?.select && !isDisabled ? (
          <Select
            fullWidth
            value={value}
            displayEmpty
            onChange={(e) => onChange?.(e.target.value as string)}
            IconComponent={formSelectProps.IconComponent}
            MenuProps={formSelectProps.MenuProps}
            sx={formSelectSx}
            error={!!opts?.error}
            data-testid={`candidate-prehire-page__field-${slug}-select`}
          >
            <MenuItem value="" data-testid={`candidate-prehire-page__field-${slug}-option-empty`}><em>-- Select --</em></MenuItem>
            {opts.select.map(o => (
              <MenuItem key={o.value} value={o.value} data-testid={`candidate-prehire-page__field-${slug}-option-${fieldSlug(String(o.value))}`}>{o.label}</MenuItem>
            ))}
          </Select>
        ) : opts?.type === 'date' ? (
          <SingleDatePicker
            variant="input"
            size="medium"
            value={value}
            onChange={(v) => onChange?.(v)}
            disabled={isDisabled}
          />
        ) : (
          <TextField
            fullWidth
            type={opts?.type || 'text'}
            value={displayValue}
            onChange={(e) => onChange?.(e.target.value)}
            disabled={isDisabled}
            sx={isDisabled ? { ...formFieldSx, ...disabledBg } : formFieldSx}
            error={!!opts?.error}
            data-testid={`candidate-prehire-page__field-${slug}-input`}
          />
        )}
        {opts?.error && (
          <Box data-testid={`candidate-prehire-page__field-${slug}-error`}>
            <FormFieldError message={opts.error} />
          </Box>
        )}
      </Box>
    );
  };

  const renderSwitchField = (label: string, checked: boolean, onChange?: (v: boolean) => void) => {
    const slug = fieldSlug(label);
    return (
      <Box data-testid={`candidate-prehire-page__switch-${slug}`}>
        <Typography className="font-style-9" sx={fieldLabelSx} data-testid={`candidate-prehire-page__switch-${slug}-label`}>{label}</Typography>
        <FormControlLabel
          control={<Switch checked={checked} onChange={(e) => onChange?.(e.target.checked)} disabled={readOnly} sx={formSwitchSx} data-testid={`candidate-prehire-page__switch-${slug}-control`} />}
          label={checked ? 'Yes' : 'No'}
        />
      </Box>
    );
  };

  const summaryRows = [
    [
      { label: 'Name', value: candidate.fullName },
      { label: 'Client', value: candidate.client },
      { label: 'Target Hire Date', value: candidate.targetHireDate },
      { label: 'WAH System Check', value: 'N/A' },
      { label: 'PreScreen Interview', value: current.prescreenInterviewCompleted || '' },
    ],
    [
      { label: 'Status', value: candidate.status },
      { label: 'SubStatus', value: candidate.subStatus },
      { label: 'Req. Job Title', value: candidate.positionApplied || candidate.currentJobTitle || '' },
      { label: 'Assessments', value: 'N/A' },
      { label: 'Application Signature', value: current.applicationSignedDate || '' },
    ],
    [
      { label: 'Work Location', value: candidate.workLocation },
      { label: 'Hiring Manager', value: candidate.hiringManager },
      { label: 'Req Owner', value: candidate.requisitionOwner },
      { label: 'Offer Sent', value: current.offerSentDate || '' },
      { label: 'Offer Accepted', value: current.offerResponseDate || '' },
    ],
    [
      { label: 'Application ID', value: candidate.applicationId },
      { label: 'Job Req ID', value: candidate.requisitionId },
      { label: 'Phone Number', value: candidate.phone },
      { label: 'Background Check', value: current.backgroundCheckResult || '' },
      { label: 'PreOnboarding', value: current.preOnboardingCompletedDate || '' },
    ],
    [
      { label: 'Email Address', value: candidate.email },
      { label: 'PreHire Review', value: current.prehireValidationCompleted ? 'Completed' : 'Pending' },
      null,
      null,
      null,
    ],
  ];

  const yesNoOpts = [{ value: 'YES', label: 'YES' }, { value: 'NO', label: 'NO' }];

  return (
    <Box data-testid="candidate-prehire-page__root" sx={{ padding: embedded ? 'var(--spacing-4)' : 'var(--spacing-8)', backgroundColor: 'var(--background-neutral-subtle)', minHeight: embedded ? 'auto' : '100vh' }}>
      {!embedded && (
        <>
          <Box sx={{ marginBottom: 'var(--spacing-2)' }}>
            <PageBreadcrumb
              onBack={onBack}
              segments={[
                { label: 'Talent Pipeline', onClick: onBack },
                { label: 'Prehire Validation Review' },
              ]}
            />
          </Box>

          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--spacing-8)' }}>
            <Box>
              <Typography className="font-style-18" sx={{ color: 'var(--text-primary-main)' }}>
                Prehire Validation Review
              </Typography>
              <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)' }}>
                {candidate.fullName} — {candidate.candidateId}
              </Typography>
            </Box>
            {mode === 'VIEW' && (
              <Box sx={{ display: 'flex', gap: 'var(--spacing-4)' }}>
                <IqorSecondaryButton
                  startIcon={<Box
                    component="span"
                    sx={{
                      display: 'inline-block',
                      width: "var(--spacing-18)",
                      height: "var(--spacing-18)",
                      minWidth: "var(--spacing-18)",
                      minHeight: "var(--spacing-18)",
                      flexShrink: 0,
                      backgroundColor: 'var(--background-secondary-main)',
                      mask: `url("${EditBorderFilledUrl}") no-repeat center`,
                      maskSize: 'contain',
                      WebkitMask: `url("${EditBorderFilledUrl}") no-repeat center`,
                      WebkitMaskSize: 'contain',
                    }}
                  />}
                  onClick={handleEdit}
                  data-testid="candidate-prehire-page__edit-button"
                >
                  Edit
                </IqorSecondaryButton>
                <IqorSuccessButton
                  startIcon={<Box
                    component="span"
                    sx={{
                      display: 'inline-block',
                      width: "var(--spacing-18)",
                      height: "var(--spacing-18)",
                      minWidth: "var(--spacing-18)",
                      minHeight: "var(--spacing-18)",
                      flexShrink: 0,
                      backgroundColor: 'var(--background-paper-main)',
                      mask: `url("${CheckBorderFilledUrl}") no-repeat center`,
                      maskSize: 'contain',
                      WebkitMask: `url("${CheckBorderFilledUrl}") no-repeat center`,
                      WebkitMaskSize: 'contain',
                    }}
                  />}
                  onClick={() => setConfirmDialogOpen(true)}
                  disabled={current.prehireValidationCompleted}
                  data-testid="candidate-prehire-page__validation-complete-button"
                >
                  Prehire Validation Complete
                </IqorSuccessButton>
              </Box>
            )}
          </Box>
        </>
      )}
      {embedded && (
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-4)' }}>
          <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)'}}>PreHire Validation</Typography>
          {mode === 'VIEW' && (
            <Box sx={{ display: 'flex', gap: 'var(--spacing-4)' }}>
              <IqorSecondaryButton size="small"
                startIcon={<Box
                  component="span"
                  sx={{
                    display: 'inline-block',
                    width: "var(--spacing-14)",
                    height: "var(--spacing-14)",
                    minWidth: "var(--spacing-14)",
                    minHeight: "var(--spacing-14)",
                    flexShrink: 0,
                    backgroundColor: 'var(--background-secondary-main)',
                    mask: `url("${EditBorderFilledUrl}") no-repeat center`,
                    maskSize: 'contain',
                    WebkitMask: `url("${EditBorderFilledUrl}") no-repeat center`,
                    WebkitMaskSize: 'contain',
                  }}
                />}
                onClick={handleEdit}
                sx={{ height: "var(--spacing-32)" }}
                data-testid="candidate-prehire-page__edit-button-embedded">
                Edit
              </IqorSecondaryButton>
              <IqorSuccessButton size="small"
                startIcon={<Box
                  component="span"
                  sx={{
                    display: 'inline-block',
                    width: "var(--spacing-14)",
                    height: "var(--spacing-14)",
                    minWidth: "var(--spacing-14)",
                    minHeight: "var(--spacing-14)",
                    flexShrink: 0,
                    backgroundColor: 'var(--background-paper-main)',
                    mask: `url("${CheckBorderFilledUrl}") no-repeat center`,
                    maskSize: 'contain',
                    WebkitMask: `url("${CheckBorderFilledUrl}") no-repeat center`,
                    WebkitMaskSize: 'contain',
                  }}
                />}
                onClick={() => setConfirmDialogOpen(true)}
                disabled={current.prehireValidationCompleted}
                sx={{ height: "var(--spacing-32)" }}
                data-testid="candidate-prehire-page__validation-complete-button-embedded">
                Prehire Validation Complete
              </IqorSuccessButton>
            </Box>
          )}
        </Box>
      )}

      {/* A) Application Information Summary */}
      <Paper elevation={0} sx={sectionPaperSx} data-testid="candidate-prehire-page__section-application-info-summary">
        <Typography sx={sectionTitleSx}>Application Information Summary</Typography>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-4)' }}>
          {summaryRows.map((row, rowIdx) => (
            <Box key={rowIdx} data-testid={`candidate-prehire-page__summary-row-${rowIdx}`} sx={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 'var(--spacing-4)' }}>
              {row.map((item, colIdx) => (
                <Box key={colIdx} data-testid={item ? `candidate-prehire-page__summary-item-${fieldSlug(item.label)}` : `candidate-prehire-page__summary-empty-${rowIdx}-${colIdx}`}>
                  {item && (
                    <>
                      <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }} data-testid={`candidate-prehire-page__summary-label-${fieldSlug(item.label)}`}>{item.label}</Typography>
                      <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)' }} data-testid={`candidate-prehire-page__summary-value-${fieldSlug(item.label)}`}>
                        {item.value || ''}
                      </Typography>
                    </>
                  )}
                </Box>
              ))}
            </Box>
          ))}
        </Box>
      </Paper>

      {/* B) Prehire Validation Review */}
      <Paper elevation={0} sx={sectionPaperSx} data-testid="candidate-prehire-page__section-prehire-validation-review">
        <Typography sx={sectionTitleSx}>Prehire Validation Review</Typography>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, sm: 3 }}>{renderField('Status', current.prehireStatus, (v) => updateField('prehireStatus', v))}</Grid>
          <Grid size={{ xs: 12, sm: 3 }}>{renderField('Sub Status', current.prehireSubStatus, (v) => updateField('prehireSubStatus', v))}</Grid>
          <Grid size={{ xs: 12, sm: 3 }}>{renderField('Application Signed', current.applicationSigned, (v) => updateField('applicationSigned', v), { select: yesNoOpts })}</Grid>
          <Grid size={{ xs: 12, sm: 3 }}>{renderField('Application Signed Date', current.applicationSignedDate, (v) => updateField('applicationSignedDate', v), { type: 'date' })}</Grid>

          <Grid size={{ xs: 12, sm: 3 }}>{renderField('Prescreen Interview Completed?', current.prescreenInterviewCompleted, (v) => updateField('prescreenInterviewCompleted', v), { select: yesNoOpts })}</Grid>
          <Grid size={{ xs: 12, sm: 3 }}>{renderField('Prescreen Interview Date', current.prescreenInterviewDate, (v) => updateField('prescreenInterviewDate', v), { type: 'date' })}</Grid>
          <Grid size={{ xs: 12, sm: 3 }}>{renderField('Final Interview Complete', current.finalInterviewComplete, (v) => updateField('finalInterviewComplete', v), { select: yesNoOpts })}</Grid>
          <Grid size={{ xs: 12, sm: 3 }}>{renderField('Final Interview Date', current.finalInterviewDate, (v) => updateField('finalInterviewDate', v), { type: 'date' })}</Grid>

          <Grid size={{ xs: 12, sm: 3 }}>{renderField('Final Interview Result', current.finalInterviewResult, (v) => updateField('finalInterviewResult', v), { select: [{ value: 'Skipped', label: 'Skipped' }, { value: 'Pass', label: 'Pass' }, { value: 'Fail', label: 'Fail' }] })}</Grid>
          <Grid size={{ xs: 12, sm: 3 }}>{renderField('Offer Sent Date', current.offerSentDate, (v) => updateField('offerSentDate', v), { type: 'date' })}</Grid>
          <Grid size={{ xs: 12, sm: 3 }}>{renderField('Offer Response Date', current.offerResponseDate, (v) => updateField('offerResponseDate', v), { type: 'date' })}</Grid>
          <Grid size={{ xs: 12, sm: 3 }}>{renderField('Offer Response', current.offerResponse, (v) => updateField('offerResponse', v), { select: [{ value: 'Accepted', label: 'Accepted' }, { value: 'Rejected', label: 'Rejected' }, { value: 'No Response', label: 'No Response' }] })}</Grid>

          <Grid size={{ xs: 12, sm: 3 }}>{renderField('Background Check Completed', current.backgroundCheckCompleted, (v) => updateField('backgroundCheckCompleted', v), { select: yesNoOpts })}</Grid>
          <Grid size={{ xs: 12, sm: 3 }}>{renderField('Background Check Date', current.backgroundCheckDate, (v) => updateField('backgroundCheckDate', v), { type: 'date' })}</Grid>
          <Grid size={{ xs: 12, sm: 3 }}>{renderField('Background Check Result', current.backgroundCheckResult, (v) => updateField('backgroundCheckResult', v), { select: [{ value: 'Passed', label: 'Passed' }, { value: 'Failed', label: 'Failed' }, { value: 'Skipped', label: 'Skipped' }] })}</Grid>
          <Grid size={{ xs: 12, sm: 3 }}>{renderField('DepartmentCode', current.departmentCode, (v) => updateField('departmentCode', v))}</Grid>

          <Grid size={{ xs: 12, sm: 3 }}>{renderField('PreOnboarding Completed', current.preOnboardingCompleted, (v) => updateField('preOnboardingCompleted', v), { select: yesNoOpts })}</Grid>
          <Grid size={{ xs: 12, sm: 3 }}>{renderField('PreOnboarding Completed Date', current.preOnboardingCompletedDate, (v) => updateField('preOnboardingCompletedDate', v), { type: 'date' })}</Grid>
          <Grid size={{ xs: 12, sm: 3 }}>{renderField('Target Hire Date', current.targetHireDate, (v) => updateField('targetHireDate', v), { type: 'date', required: true, error: formErrors.targetHireDate })}</Grid>
          <Grid size={{ xs: 12, sm: 3 }}><Box /></Grid>

          <Grid size={{ xs: 12, sm: 3 }}>{renderField('Most Recent Prehire Validation Completed By', current.mostRecentPrehireValidationCompletedBy, undefined, { alwaysReadOnly: true })}</Grid>
          <Grid size={{ xs: 12, sm: 3 }}>{renderField('Most Recent Prehire Validation Completed Date', current.mostRecentPrehireValidationCompletedDate, undefined, { alwaysReadOnly: true })}</Grid>
          <Grid size={{ xs: 12, sm: 3 }}>{renderField('Most Recent No Show Action By', current.mostRecentNoShowActionBy, (v) => updateField('mostRecentNoShowActionBy', v))}</Grid>
          <Grid size={{ xs: 12, sm: 3 }}>{renderField('Most Recent No Show Date', current.mostRecentNoShowDate, (v) => updateField('mostRecentNoShowDate', v), { type: 'date' })}</Grid>
        </Grid>
      </Paper>

      {/* C) Organization Information */}
      <Paper elevation={0} sx={sectionPaperSx} data-testid="candidate-prehire-page__section-organization-information">
        <Typography sx={sectionTitleSx}>Organization Information</Typography>
        {foLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 'var(--spacing-8)' }}>
            <CircularProgress size={24} />
          </Box>
        ) : (
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, sm: 4 }}>
            {renderField('JobReqID', current.org.jobReqId, (v) => updateNested('org', 'jobReqId', v), { alwaysReadOnly: true })}
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            {renderField('Country', current.org.country, (v) => {
              updateNested('org', 'country', v);
              updateNested('org', 'legalEntity', '');
              updateNested('org', 'workLocation', '');
            }, { select: toSelectOptions(foByType['country']) })}
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            {renderField('Legal Entity', current.org.legalEntity, (v) => updateNested('org', 'legalEntity', v), {
              select: toSelectOptions(
                current.org.country
                  ? (foByType['legal_entity'] || []).filter(le => le.metadata?.country === current.org.country)
                  : foByType['legal_entity']
              )
            })}
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            {renderField('Work Location', current.org.workLocation, (v) => updateNested('org', 'workLocation', v), {
              select: toSelectOptions(
                current.org.country
                  ? (foByType['work_location'] || []).filter(wl => wl.parentCode === current.org.country)
                  : foByType['work_location']
              )
            })}
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            {renderField('Functional Area', current.org.functionalArea, (v) => {
              updateNested('org', 'functionalArea', v);
              updateNested('org', 'functionalSubArea', '');
            }, { select: toSelectOptions(foByType['functional_area']) })}
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            {renderField('Functional Sub Area', current.org.functionalSubArea, (v) => updateNested('org', 'functionalSubArea', v), {
              select: toSelectOptions(
                current.org.functionalArea
                  ? (foByType['functional_sub_area'] || []).filter(fsa => fsa.parentCode === current.org.functionalArea)
                  : foByType['functional_sub_area']
              )
            })}
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            {renderField('Vertical', current.org.vertical, (v) => {
              updateNested('org', 'vertical', v);
              updateNested('org', 'profitCenter', '');
              updateNested('org', 'costCenter', '');
            }, { select: toSelectOptions(foByType['vertical']) })}
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            {renderField('Profit Center', current.org.profitCenter, (v) => {
              updateNested('org', 'profitCenter', v);
              updateNested('org', 'costCenter', '');
            }, {
              select: toSelectOptions(
                current.org.vertical
                  ? (foByType['profit_center'] || []).filter(pc => pc.parentCode === current.org.vertical)
                  : foByType['profit_center']
              )
            })}
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            {renderField('Cost Center', current.org.costCenter, (v) => updateNested('org', 'costCenter', v), {
              select: toSelectOptions(
                current.org.profitCenter
                  ? (foByType['cost_center'] || []).filter(cc => cc.parentCode === current.org.profitCenter)
                  : foByType['cost_center']
              )
            })}
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            {renderField('Client', current.org.client, (v) => updateNested('org', 'client', v))}
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            {renderField('Dept Code', current.org.deptCode, (v) => updateNested('org', 'deptCode', v))}
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            {renderField('Supervisor/Manager', current.org.supervisorManager, (v) => updateNested('org', 'supervisorManager', v))}
          </Grid>
        </Grid>
        )}
      </Paper>

      {/* D) Job Information */}
      <Paper elevation={0} sx={sectionPaperSx} data-testid="candidate-prehire-page__section-job-information">
        <Typography sx={sectionTitleSx}>Job Information</Typography>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Hire Date', current.job.hireDate, (v) => updateNested('job', 'hireDate', v), { type: 'date' })}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Event', current.job.event, (v) => updateNested('job', 'event', v))}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Event Reason', current.job.eventReason, (v) => updateNested('job', 'eventReason', v))}</Grid>

          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Job Title', current.job.jobTitle, (v) => updateNested('job', 'jobTitle', v))}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Local Job Title', current.job.localJobTitle, (v) => updateNested('job', 'localJobTitle', v))}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Pay Grade Code', current.job.payGrade, (v) => updateNested('job', 'payGrade', v))}</Grid>

          <Grid size={{ xs: 12, sm: 4 }}>{renderField('iQor Standard Weekly Work Hour', current.job.standardWeeklyWorkHours, (v) => updateNested('job', 'standardWeeklyWorkHours', v))}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('iQor FTE', current.job.iqorFTE, (v) => updateNested('job', 'iqorFTE', v))}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Box data-testid="candidate-prehire-page__field-is-fulltime-employee">
              <FormFieldLabel text="Is Fulltime Employee?" />
              <RadioGroup row value={current.job.isFulltimeEmployee ? 'true' : 'false'} onChange={(e) => updateNested('job', 'isFulltimeEmployee', e.target.value === 'true')} data-testid="candidate-prehire-page__radio-group-is-fulltime-employee">
                <FormControlLabel value="true" disabled={readOnly} control={<Radio sx={formRadioSx} disabled={readOnly} data-testid="candidate-prehire-page__radio-is-fulltime-employee-true" />} label="Yes" sx={formRadioLabelSx} />
                <FormControlLabel value="false" disabled={readOnly} control={<Radio sx={formRadioSx} disabled={readOnly} data-testid="candidate-prehire-page__radio-is-fulltime-employee-false" />} label="No" sx={formRadioLabelSx} />
              </RadioGroup>
            </Box>
          </Grid>

          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Target End Date for Seasonal/Temp Employee', current.job.targetEndDateSeasonalTemp, (v) => updateNested('job', 'targetEndDateSeasonalTemp', v), { type: 'date' })}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Probationary Period End Date', current.job.probationaryPeriodEndDate, (v) => updateNested('job', 'probationaryPeriodEndDate', v), { type: 'date' })}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Employee Class', current.job.employeeClass, (v) => updateNested('job', 'employeeClass', v))}</Grid>

          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Employee Notice Period', current.job.employeeNoticePeriod, (v) => updateNested('job', 'employeeNoticePeriod', v), { select: [{ value: 'Yes', label: 'Yes' }, { value: 'No', label: 'No' }] })}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Work At Home/Work in Office', current.job.workMode, (v) => updateNested('job', 'workMode', v), { select: [{ value: 'Onsite', label: 'Work in Office' }, { value: 'Hybrid', label: 'Hybrid' }, { value: 'Work at Home', label: 'Work at Home' }] })}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Will Employee be Hybrid?', current.job.willBeHybrid, (v) => updateNested('job', 'willBeHybrid', v), { select: [{ value: 'YES', label: 'Yes' }, { value: 'NO', label: 'No' }] })}</Grid>

          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Able to be onsite at iQor location?', current.job.ableToBeOnsite, (v) => updateNested('job', 'ableToBeOnsite', v), { select: [{ value: 'YES', label: 'Yes' }, { value: 'NO', label: 'No' }] })}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('BYOD', current.job.byod, (v) => updateNested('job', 'byod', v), { select: [{ value: 'YES', label: 'Yes' }, { value: 'NO', label: 'No' }] })}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderSwitchField('Is Email Needed?', current.job.isEmailNeeded, (v) => updateNested('job', 'isEmailNeeded', v))}</Grid>

          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Competency Indicator', current.job.competencyIndicator, (v) => updateNested('job', 'competencyIndicator', v), { select: (() => {
            const opts = COMPETENCY_INDICATORS.map(s => ({ value: s, label: s }));
            const cur = current.job.competencyIndicator;
            if (cur && !COMPETENCY_INDICATORS.includes(cur)) opts.unshift({ value: cur, label: cur });
            return opts;
          })(), disabled: true })}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Box data-testid="candidate-prehire-page__field-trainer">
              <Typography className="font-style-9" sx={fieldLabelSx} data-testid="candidate-prehire-page__field-trainer-label">Trainer</Typography>
              <Autocomplete
                freeSolo
                disabled={readOnly}
                options={trainerOptions}
                value={current.job.trainer ? current.job.trainer : null}
                onChange={(_, newValue) => updateNested('job', 'trainer', (newValue ?? '') as string)}
                onInputChange={(_, newInput, reason) => {
                  if (reason === 'input') updateNested('job', 'trainer', newInput);
                  if (reason === 'clear') updateNested('job', 'trainer', '');
                }}
                isOptionEqualToValue={(option, value) => option === value}
                fullWidth
                sx={readOnly ? { ...formAutocompleteSx, ...disabledBg } : formAutocompleteSx}
                slotProps={formAutocompleteSlotProps}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    inputProps={{ ...params.inputProps, 'data-testid': 'candidate-prehire-page__field-trainer-input' }}
                  />
                )}
              />
            </Box>
          </Grid>
        </Grid>
      </Paper>

      <Divider sx={{ my: 'var(--spacing-8)' }} />

      {/* F) Employment Dates */}
      <Paper elevation={0} sx={sectionPaperSx} data-testid="candidate-prehire-page__section-employment-dates">
        <Typography sx={sectionTitleSx}>Employment Dates</Typography>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, sm: 6 }}>{renderField('Original Hire Date', current.employmentDates.originalHireDate, undefined, { type: 'date', alwaysReadOnly: true })}</Grid>
          <Grid size={{ xs: 12, sm: 6 }}>{renderField('Acquisition Date', current.employmentDates.acquisitionDate, (v) => updateNested('employmentDates', 'acquisitionDate', v), { type: 'date' })}</Grid>
        </Grid>
      </Paper>

      {/* G) Compensation Information */}
      <Paper elevation={0} sx={sectionPaperSx} data-testid="candidate-prehire-page__section-compensation-information">
        <Typography sx={sectionTitleSx}>Compensation Information</Typography>
        <Box sx={{ marginBottom: 'var(--spacing-4)' }}>
          {renderField('Pay Group', current.compensation.payGroup, (v) => updateNested('compensation', 'payGroup', v))}
        </Box>

        <Typography className="font-style-11" sx={{ ...sectionTitleSx, marginBottom: 'var(--spacing-4)' }}>Recurring Pay</Typography>
        <Table size="small" sx={{ marginBottom: 'var(--spacing-4)', ...tableBodyCellSx }}>
          <TableHead>
            <TableRow sx={tableHeaderSx}>
              <TableCell>Pay Component Code</TableCell>
              <TableCell>Amount</TableCell>
              <TableCell>Frequency</TableCell>
              {isEditing && <TableCell>Actions</TableCell>}
            </TableRow>
          </TableHead>
          <TableBody>
            {current.compensation.recurringPay.map((row, idx) => (
              <TableRow key={idx} data-testid={`candidate-prehire-page__recurring-pay-row-${idx}`}>
                <TableCell>
                  <TextField size="small" fullWidth value={row.payComponentCode} disabled={readOnly} sx={readOnly ? disabledBg : undefined}
                    data-testid={`candidate-prehire-page__recurring-pay-code-${idx}`}
                    onChange={(e) => {
                      const arr = [...editProfile.compensation.recurringPay];
                      arr[idx] = { ...arr[idx], payComponentCode: e.target.value };
                      setEditProfile(prev => prev ? { ...prev, compensation: { ...prev.compensation, recurringPay: arr } } : prev);
                    }} />
                </TableCell>
                <TableCell>
                  <TextField size="small" fullWidth value={row.amount} disabled={readOnly} sx={readOnly ? disabledBg : undefined}
                    data-testid={`candidate-prehire-page__recurring-pay-amount-${idx}`}
                    onChange={(e) => {
                      const arr = [...editProfile.compensation.recurringPay];
                      arr[idx] = { ...arr[idx], amount: e.target.value };
                      setEditProfile(prev => prev ? { ...prev, compensation: { ...prev.compensation, recurringPay: arr } } : prev);
                    }} />
                </TableCell>
                <TableCell>
                  <TextField size="small" fullWidth value={row.frequency} disabled={readOnly} sx={readOnly ? disabledBg : undefined}
                    data-testid={`candidate-prehire-page__recurring-pay-frequency-${idx}`}
                    onChange={(e) => {
                      const arr = [...editProfile.compensation.recurringPay];
                      arr[idx] = { ...arr[idx], frequency: e.target.value };
                      setEditProfile(prev => prev ? { ...prev, compensation: { ...prev.compensation, recurringPay: arr } } : prev);
                    }} />
                </TableCell>
                {isEditing && (
                  <TableCell>
                    <IconButton size="small" data-testid={`candidate-prehire-page__recurring-pay-delete-${idx}`} onClick={() => {
                      const arr = editProfile.compensation.recurringPay.filter((_, i) => i !== idx);
                      setEditProfile(prev => prev ? { ...prev, compensation: { ...prev.compensation, recurringPay: arr } } : prev);
                    }}>
                      <Box
                        component="span"
                        sx={{
                          display: 'inline-block',
                          width: "var(--spacing-16)",
                          height: "var(--spacing-16)",
                          minWidth: "var(--spacing-16)",
                          minHeight: "var(--spacing-16)",
                          flexShrink: 0,
                          backgroundColor: 'var(--text-error-hard)',
                          mask: `url("${CloseBorderFilledUrl}") no-repeat center`,
                          maskSize: 'contain',
                          WebkitMask: `url("${CloseBorderFilledUrl}") no-repeat center`,
                          WebkitMaskSize: 'contain',
                        }}
                      />
                    </IconButton>
                  </TableCell>
                )}
              </TableRow>
            ))}
            {current.compensation.recurringPay.length === 0 && (
              <TableRow data-testid="candidate-prehire-page__recurring-pay-empty-row"><TableCell colSpan={isEditing ? 4 : 3} sx={{ textAlign: 'center', color: 'var(--text-neutral-main)' }}>No recurring pay entries</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
        {isEditing && (
          <IqorSecondaryButton size="small" sx={{ marginBottom: 'var(--spacing-4)' }}
            data-testid="candidate-prehire-page__recurring-pay-add-row-button"
            onClick={() => {
              setEditProfile(prev => prev ? { ...prev, compensation: { ...prev.compensation, recurringPay: [...prev.compensation.recurringPay, { payComponentCode: '', amount: '', frequency: '' }] } } : prev);
            }}>
            Add Row
          </IqorSecondaryButton>
        )}

        <Typography className="font-style-11" sx={{ ...sectionTitleSx, marginBottom: 'var(--spacing-4)' }}>Non-Recurring Pay</Typography>
        <Table size="small" sx={tableBodyCellSx}>
          <TableHead>
            <TableRow sx={tableHeaderSx}>
              <TableCell>Pay Component Code</TableCell>
              <TableCell>Amount</TableCell>
              <TableCell>Payout Date</TableCell>
              {isEditing && <TableCell>Actions</TableCell>}
            </TableRow>
          </TableHead>
          <TableBody>
            {current.compensation.nonRecurringPay.map((row, idx) => (
              <TableRow key={idx} data-testid={`candidate-prehire-page__non-recurring-pay-row-${idx}`}>
                <TableCell>
                  <TextField size="small" fullWidth value={row.payComponentCode} disabled={readOnly} sx={readOnly ? disabledBg : undefined}
                    data-testid={`candidate-prehire-page__non-recurring-pay-code-${idx}`}
                    onChange={(e) => {
                      const arr = [...editProfile.compensation.nonRecurringPay];
                      arr[idx] = { ...arr[idx], payComponentCode: e.target.value };
                      setEditProfile(prev => prev ? { ...prev, compensation: { ...prev.compensation, nonRecurringPay: arr } } : prev);
                    }} />
                </TableCell>
                <TableCell>
                  <TextField size="small" fullWidth value={row.amount} disabled={readOnly} sx={readOnly ? disabledBg : undefined}
                    data-testid={`candidate-prehire-page__non-recurring-pay-amount-${idx}`}
                    onChange={(e) => {
                      const arr = [...editProfile.compensation.nonRecurringPay];
                      arr[idx] = { ...arr[idx], amount: e.target.value };
                      setEditProfile(prev => prev ? { ...prev, compensation: { ...prev.compensation, nonRecurringPay: arr } } : prev);
                    }} />
                </TableCell>
                <TableCell>
                  <TextField size="small" fullWidth value={row.payoutDate} disabled={readOnly} sx={readOnly ? disabledBg : undefined}
                    data-testid={`candidate-prehire-page__non-recurring-pay-payout-date-${idx}`}
                    onChange={(e) => {
                      const arr = [...editProfile.compensation.nonRecurringPay];
                      arr[idx] = { ...arr[idx], payoutDate: e.target.value };
                      setEditProfile(prev => prev ? { ...prev, compensation: { ...prev.compensation, nonRecurringPay: arr } } : prev);
                    }} />
                </TableCell>
                {isEditing && (
                  <TableCell>
                    <IconButton size="small" data-testid={`candidate-prehire-page__non-recurring-pay-delete-${idx}`} onClick={() => {
                      const arr = editProfile.compensation.nonRecurringPay.filter((_, i) => i !== idx);
                      setEditProfile(prev => prev ? { ...prev, compensation: { ...prev.compensation, nonRecurringPay: arr } } : prev);
                    }}>
                      <Box
                        component="span"
                        sx={{
                          display: 'inline-block',
                          width: "var(--spacing-16)",
                          height: "var(--spacing-16)",
                          minWidth: "var(--spacing-16)",
                          minHeight: "var(--spacing-16)",
                          flexShrink: 0,
                          backgroundColor: 'var(--text-error-hard)',
                          mask: `url("${CloseBorderFilledUrl}") no-repeat center`,
                          maskSize: 'contain',
                          WebkitMask: `url("${CloseBorderFilledUrl}") no-repeat center`,
                          WebkitMaskSize: 'contain',
                        }}
                      />
                    </IconButton>
                  </TableCell>
                )}
              </TableRow>
            ))}
            {current.compensation.nonRecurringPay.length === 0 && (
              <TableRow data-testid="candidate-prehire-page__non-recurring-pay-empty-row"><TableCell colSpan={isEditing ? 4 : 3} sx={{ textAlign: 'center', color: 'var(--text-neutral-main)' }}>No non-recurring pay entries</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
        {isEditing && (
          <IqorSecondaryButton size="small" sx={{ marginTop: 'var(--spacing-4)' }}
            data-testid="candidate-prehire-page__non-recurring-pay-add-row-button"
            onClick={() => {
              setEditProfile(prev => prev ? { ...prev, compensation: { ...prev.compensation, nonRecurringPay: [...prev.compensation.nonRecurringPay, { payComponentCode: '', amount: '', payoutDate: '' }] } } : prev);
            }}>
            Add Row
          </IqorSecondaryButton>
        )}
      </Paper>

      {/* H) Personal Data Information */}
      <Paper elevation={0} sx={sectionPaperSx} data-testid="candidate-prehire-page__section-personal-data-information">
        <Typography sx={sectionTitleSx}>Personal Data Information</Typography>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('First Name', current.personal.firstName, (v) => updateNested('personal', 'firstName', v))}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Middle Name', current.personal.middleName, (v) => updateNested('personal', 'middleName', v))}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Last Name', current.personal.lastName, (v) => updateNested('personal', 'lastName', v))}</Grid>

          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Second Last Name', current.personal.secondLastName, (v) => updateNested('personal', 'secondLastName', v))}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Salutation', current.personal.salutation, (v) => updateNested('personal', 'salutation', v))}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Suffix', current.personal.suffix, (v) => updateNested('personal', 'suffix', v))}</Grid>

          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Gender', current.personal.gender, (v) => updateNested('personal', 'gender', v))}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Marital Status', current.personal.maritalStatus, (v) => updateNested('personal', 'maritalStatus', v))}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Date Of Birth', current.personal.dateOfBirth, (v) => updateNested('personal', 'dateOfBirth', v))}</Grid>

          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Country of Birth', current.personal.countryOfBirth, (v) => updateNested('personal', 'countryOfBirth', v))}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Nationality', current.personal.nationality, (v) => updateNested('personal', 'nationality', v))}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Primary Language', current.personal.primaryLanguage, (v) => updateNested('personal', 'primaryLanguage', v))}</Grid>

          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Secondary Language', current.personal.secondaryLanguage, (v) => updateNested('personal', 'secondaryLanguage', v))}</Grid>
        </Grid>
      </Paper>

      {/* I) Additional Personal Information */}
      <Paper elevation={0} sx={sectionPaperSx} data-testid="candidate-prehire-page__section-additional-personal-information">
        <Typography sx={sectionTitleSx}>Additional Personal Information</Typography>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Place of Birth (City/Town)', current.additionalPersonal.placeOfBirthCityTown, (v) => updateNested('additionalPersonal', 'placeOfBirthCityTown', v))}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField("Mother's Maiden First Name", current.additionalPersonal.mothersMaidenFirstName, (v) => updateNested('additionalPersonal', 'mothersMaidenFirstName', v))}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField("Mother's Maiden Middle Name", current.additionalPersonal.mothersMaidenMiddleName, (v) => updateNested('additionalPersonal', 'mothersMaidenMiddleName', v))}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField("Mother's Maiden Last Name", current.additionalPersonal.mothersMaidenLastName, (v) => updateNested('additionalPersonal', 'mothersMaidenLastName', v))}</Grid>
        </Grid>
      </Paper>

      {/* J) Address Information */}
      <Paper elevation={0} sx={sectionPaperSx} data-testid="candidate-prehire-page__section-address-information">
        <Typography sx={sectionTitleSx}>Address Information</Typography>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('House Number', current.address.houseNumber, (v) => updateNested('address', 'houseNumber', v))}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Street/Village/Subdivision/Barangay', current.address.streetVillageSubdivisionBarangay, (v) => updateNested('address', 'streetVillageSubdivisionBarangay', v))}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('City/Municipality', current.address.cityMunicipality, (v) => updateNested('address', 'cityMunicipality', v))}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Province', current.address.province, (v) => updateNested('address', 'province', v))}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Zip Code', current.address.zipCode, (v) => updateNested('address', 'zipCode', v))}</Grid>
        </Grid>
      </Paper>

      {/* K) National ID Information */}
      <Paper elevation={0} sx={sectionPaperSx} data-testid="candidate-prehire-page__section-national-id-information">
        <Typography sx={sectionTitleSx}>National ID Information</Typography>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('PAG-IBIG Number', current.nationalIds.pagibigNumber, (v) => updateNested('nationalIds', 'pagibigNumber', v))}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('PHILHEALTH Number', current.nationalIds.philhealthNumber, (v) => updateNested('nationalIds', 'philhealthNumber', v))}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('TIN', current.nationalIds.tin, (v) => updateNested('nationalIds', 'tin', v))}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('SSS Number', current.nationalIds.sssNumber, (v) => updateNested('nationalIds', 'sssNumber', v))}</Grid>
        </Grid>
      </Paper>

      {/* L) Contact Information */}
      <Paper elevation={0} sx={sectionPaperSx} data-testid="candidate-prehire-page__section-contact-information">
        <Typography sx={sectionTitleSx}>Contact Information</Typography>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Primary Mobile Phone', current.contact.mobilePrimaryPhone, (v) => updateNested('contact', 'mobilePrimaryPhone', v))}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Secondary Phone Number', current.contact.secondaryPhone, (v) => updateNested('contact', 'secondaryPhone', v))}</Grid>
          <Grid size={{ xs: 12, sm: 4 }}>{renderField('Personal Email Address', current.contact.personalEmail, (v) => updateNested('contact', 'personalEmail', v))}</Grid>
        </Grid>
      </Paper>

      {/* M) Emergency Contact Information */}
      <Paper elevation={0} sx={sectionPaperSx} data-testid="candidate-prehire-page__section-emergency-contact-information">
        <Typography sx={sectionTitleSx}>Emergency Contact Information</Typography>
        <Table size="small" sx={tableBodyCellSx}>
          <TableHead>
            <TableRow sx={tableHeaderSx}>
              <TableCell>Name</TableCell>
              <TableCell>Relationship</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Phone</TableCell>
              {isEditing && <TableCell>Actions</TableCell>}
            </TableRow>
          </TableHead>
          <TableBody>
            {current.emergencyContacts.map((ec, idx) => (
              <TableRow key={idx} data-testid={`candidate-prehire-page__emergency-contact-row-${idx}`}>
                <TableCell>
                  <TextField size="small" fullWidth value={ec.name} disabled={readOnly} sx={readOnly ? disabledBg : undefined}
                    data-testid={`candidate-prehire-page__emergency-contact-name-${idx}`}
                    onChange={(e) => {
                      const arr = [...editProfile.emergencyContacts];
                      arr[idx] = { ...arr[idx], name: e.target.value };
                      setEditProfile(prev => prev ? { ...prev, emergencyContacts: arr } : prev);
                    }} />
                </TableCell>
                <TableCell>
                  <TextField size="small" fullWidth value={ec.relationship} disabled={readOnly} sx={readOnly ? disabledBg : undefined}
                    data-testid={`candidate-prehire-page__emergency-contact-relationship-${idx}`}
                    onChange={(e) => {
                      const arr = [...editProfile.emergencyContacts];
                      arr[idx] = { ...arr[idx], relationship: e.target.value };
                      setEditProfile(prev => prev ? { ...prev, emergencyContacts: arr } : prev);
                    }} />
                </TableCell>
                <TableCell>
                  <TextField size="small" fullWidth value={ec.personalEmail} disabled={readOnly} sx={readOnly ? disabledBg : undefined}
                    data-testid={`candidate-prehire-page__emergency-contact-email-${idx}`}
                    onChange={(e) => {
                      const arr = [...editProfile.emergencyContacts];
                      arr[idx] = { ...arr[idx], personalEmail: e.target.value };
                      setEditProfile(prev => prev ? { ...prev, emergencyContacts: arr } : prev);
                    }} />
                </TableCell>
                <TableCell>
                  <TextField size="small" fullWidth value={ec.primaryPhone} disabled={readOnly} sx={readOnly ? disabledBg : undefined}
                    data-testid={`candidate-prehire-page__emergency-contact-phone-${idx}`}
                    onChange={(e) => {
                      const arr = [...editProfile.emergencyContacts];
                      arr[idx] = { ...arr[idx], primaryPhone: e.target.value };
                      setEditProfile(prev => prev ? { ...prev, emergencyContacts: arr } : prev);
                    }} />
                </TableCell>
                {isEditing && (
                  <TableCell>
                    <IconButton size="small" data-testid={`candidate-prehire-page__emergency-contact-delete-${idx}`} onClick={() => {
                      const arr = editProfile.emergencyContacts.filter((_, i) => i !== idx);
                      setEditProfile(prev => prev ? { ...prev, emergencyContacts: arr } : prev);
                    }}>
                      <Box
                        component="span"
                        sx={{
                          display: 'inline-block',
                          width: "var(--spacing-16)",
                          height: "var(--spacing-16)",
                          minWidth: "var(--spacing-16)",
                          minHeight: "var(--spacing-16)",
                          flexShrink: 0,
                          backgroundColor: 'var(--text-error-hard)',
                          mask: `url("${CloseBorderFilledUrl}") no-repeat center`,
                          maskSize: 'contain',
                          WebkitMask: `url("${CloseBorderFilledUrl}") no-repeat center`,
                          WebkitMaskSize: 'contain',
                        }}
                      />
                    </IconButton>
                  </TableCell>
                )}
              </TableRow>
            ))}
            {current.emergencyContacts.length === 0 && (
              <TableRow data-testid="candidate-prehire-page__emergency-contact-empty-row"><TableCell colSpan={isEditing ? 5 : 4} sx={{ textAlign: 'center', color: 'var(--text-neutral-main)' }}>No emergency contacts</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
        {isEditing && (
          <IqorSecondaryButton size="small" sx={{ marginTop: 'var(--spacing-4)' }}
            data-testid="candidate-prehire-page__emergency-contact-add-button"
            onClick={() => {
              setEditProfile(prev => prev ? { ...prev, emergencyContacts: [...prev.emergencyContacts, { name: '', relationship: '', personalEmail: '', primaryPhone: '' }] } : prev);
            }}>
            Add Contact
          </IqorSecondaryButton>
        )}
      </Paper>

      {/* N) Onboarding Documents */}
      <Paper elevation={0} sx={sectionPaperSx} data-testid="candidate-prehire-page__section-onboarding-documents">
        <Typography sx={sectionTitleSx}>Onboarding Documents</Typography>
        <Table size="small" sx={tableBodyCellSx}>
          <TableHead>
            <TableRow sx={tableHeaderSx}>
              <TableCell>Document Name</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {current.onboardingDocuments.map((doc, idx) => (
              <TableRow key={idx} data-testid={`candidate-prehire-page__onboarding-document-row-${idx}`}>
                <TableCell data-testid={`candidate-prehire-page__onboarding-document-name-${idx}`}>{doc.documentName}</TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    className="font-style-8"
                    label={doc.signed === 'YES' ? 'Signed' : 'Not Signed'}
                    data-testid={`candidate-prehire-page__onboarding-document-status-${idx}`}
                    sx={{
                      height: 'var(--spacing-24)',
                      borderRadius: 'var(--border-radius-pill)',
                      backgroundColor: doc.signed === 'YES' ? 'var(--background-success-soft)' : 'var(--background-error-soft)',
                      color: doc.signed === 'YES' ? 'var(--text-success-hard)' : 'var(--text-error-hard)',
                    }}
                  />
                </TableCell>
                <TableCell>
                  <IqorSecondaryButton size="small"
                    startIcon={<Box
                      component="span"
                      sx={{
                        display: 'inline-block',
                        width: "var(--spacing-16)",
                        height: "var(--spacing-16)",
                        minWidth: "var(--spacing-16)",
                        minHeight: "var(--spacing-16)",
                        flexShrink: 0,
                        backgroundColor: 'var(--background-secondary-main)',
                        mask: `url("${PreviewBorderFilledUrl}") no-repeat center`,
                        maskSize: 'contain',
                        WebkitMask: `url("${PreviewBorderFilledUrl}") no-repeat center`,
                        WebkitMaskSize: 'contain',
                      }}
                    />}
                    onClick={() => window.open(doc.fileUrl, '_blank')}
                    data-testid={`candidate-prehire-page__onboarding-document-view-${idx}`}>
                    View
                  </IqorSecondaryButton>
                </TableCell>
              </TableRow>
            ))}
            {current.onboardingDocuments.length === 0 && (
              <TableRow data-testid="candidate-prehire-page__onboarding-document-empty-row"><TableCell colSpan={3} sx={{ textAlign: 'center', color: 'var(--text-neutral-main)' }}>No onboarding documents</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </Paper>

      {/* Floating action buttons in EDIT mode */}
      {isEditing && (
        <Box data-testid="candidate-prehire-page__fab-actions" sx={{
          position: 'fixed',
          bottom: 'var(--spacing-8)',
          right: 'var(--spacing-8)',
          display: 'flex',
          gap: 'var(--spacing-4)',
          zIndex: 1300,
        }}>
          <IqorSecondaryButton data-testid="candidate-prehire-page__cancel-button" onClick={handleCancel} startIcon={<Box
            component="span"
            sx={{
              display: 'inline-block',
              width: "var(--spacing-18)",
              height: "var(--spacing-18)",
              minWidth: "var(--spacing-18)",
              minHeight: "var(--spacing-18)",
              flexShrink: 0,
              backgroundColor: 'var(--background-neutral-hard)',
              mask: `url("${CloseBorderFilledUrl}") no-repeat center`,
              maskSize: 'contain',
              WebkitMask: `url("${CloseBorderFilledUrl}") no-repeat center`,
              WebkitMaskSize: 'contain',
            }}
          />}
            sx={{ backgroundColor: 'var(--background-paper-main)' }}>
            Cancel
          </IqorSecondaryButton>
          <IqorPrimaryButton data-testid="candidate-prehire-page__save-button" onClick={handleSave} startIcon={<Box
            component="span"
            sx={{
              display: 'inline-block',
              width: "var(--spacing-18)",
              height: "var(--spacing-18)",
              minWidth: "var(--spacing-18)",
              minHeight: "var(--spacing-18)",
              flexShrink: 0,
              backgroundColor: 'var(--background-paper-main)',
              mask: `url("${SaveBorderFilledUrl}") no-repeat center`,
              maskSize: 'contain',
              WebkitMask: `url("${SaveBorderFilledUrl}") no-repeat center`,
              WebkitMaskSize: 'contain',
            }}
          />}>
            Save
          </IqorPrimaryButton>
        </Box>
      )}

      {/* Confirmation Dialog */}
      <IqorModal
        open={confirmDialogOpen}
        onClose={() => setConfirmDialogOpen(false)}
        maxWidth="xs"
        fullWidth
        testId="candidate-prehire-page__confirm-dialog"
        title="Confirm Prehire Validation"
        actions={
          <>
            <IqorSecondaryButton data-testid="candidate-prehire-page__confirm-dialog-cancel-button" onClick={() => setConfirmDialogOpen(false)}>Cancel</IqorSecondaryButton>
            <IqorSuccessButton data-testid="candidate-prehire-page__confirm-dialog-confirm-button" onClick={handleValidationComplete}>
              Confirm
            </IqorSuccessButton>
          </>
        }
      >
        <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)' }} data-testid="candidate-prehire-page__confirm-dialog-message">
          Are you sure you want to mark the prehire validation as complete for {candidate.fullName}? This action will record your name and the current date/time.
        </Typography>
      </IqorModal>
    </Box>
  );
}
