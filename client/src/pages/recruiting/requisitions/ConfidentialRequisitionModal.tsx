import { useState, useEffect, useRef } from 'react';
import {
  TextField,
  Box,
  Typography,
  MenuItem,
  IconButton,
  Snackbar,
  Alert,
  Tooltip,
  InputAdornment,
} from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import RefreshIcon from '@mui/icons-material/Refresh';
import SingleDatePicker from '@/components/SingleDatePicker';
import CheckCircleBorderFilledUrl from '@/assets/icons/CheckCircleBorderFilled.svg?url';
import LockBorderFilledUrl from '@/assets/icons/LockBorderFilled.svg?url';
import { formFieldSx, formSelectProps, FormFieldLabel } from '@/styles/shared';
import { IqorModal, IqorPrimaryButton, IqorSecondaryButton } from '@/components/iqorDialog';
import { useLookup } from '@/hooks/useLookup';
import {
  getGeoPayForLocation,
  applyGeoPayToSalaryFields,
  getCurrencySymbol,
} from './geoPayHelpers';

interface FoundationItem {
  code: string;
  name: string;
  parentCode?: string;
  metadata?: Record<string, unknown> | null;
}

interface ConfidentialRequisitionModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (requisition: any) => void;
  requisition?: any;
  mode: 'create' | 'view';
}

const REQUISITION_TYPES_STANDARD = ['New Position', 'Replacement', 'Temporary', 'Contract'];
const REQUISITION_TYPES_URGENT = ['Others - Urgent', 'Attrition Replacement - Urgent', 'Career Advancement - Urgent'];
// EMPLOYEE_CLASSES values are loaded from the database via
// useLookup('employee_class') inside the component. Confidential
// requisitions use the same standard set as Agent/Hourly and Exempt,
// minus the Contingent option (which is reserved for Contingent Worker).
const FALLBACK_EMPLOYEE_CLASSES = ['Employee', 'Intern', 'Temporary/Seasonal'];
const VERTICALS = ['Customer Service', 'Sales', 'Operations', 'Technology', 'Finance', 'Human Resources', 'Marketing'];
const FUNCTIONAL_AREAS = [
  'Business Development (BD01)',
  'Executive & General Admin (EA01)',
  'Finance (FI01)',
  'Global Support (GS01)',
  'Human Resources (HR01)',
  'Information Technology (IT01)',
  'Legal (LE01)',
  'Marketing & Communications (MC01)',
  'Operations (OP01)',
  'Sales & Marketing (SM01)',
];

const getInitialFormData = () => ({
  requisitionId: 'New',
  status: 'N/A',
  jobTitle: '',
  requisitionType: '',
  employeeClass: '',
  numberOfOpenings: '1',
  legalEntity: '',
  vertical: '',
  profitCenter: '',
  functionalArea: '',
  costCenter: '',
  targetHireDate: '',
  targetedSalary: '',
  requisitionOwner: '',
  minimumSalary: '',
  midPointSalary: '',
  maximumSalary: '',
  location: '',
  createdAt: new Date().toISOString().split('T')[0],
  isConfidential: true,
  confidentialLink: '',
  confidentialLinkId: '',
});

export function ConfidentialRequisitionModal({
  open,
  onClose,
  onSave,
  requisition,
  mode,
}: ConfidentialRequisitionModalProps) {
  const employeeClassLookup = useLookup('employee_class');
  const EMPLOYEE_CLASSES = (employeeClassLookup.values.length > 0
    ? employeeClassLookup.values
    : FALLBACK_EMPLOYEE_CLASSES
  ).filter((c) => !/contingent/i.test(c));
  const [formData, setFormData] = useState(getInitialFormData());
  const [showLinkPanel, setShowLinkPanel] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);
  const [generatedLink, setGeneratedLink] = useState('');

  const [workLocations, setWorkLocations] = useState<FoundationItem[]>([]);
  const [geoPayComponents, setGeoPayComponents] = useState<FoundationItem[]>([]);
  const geoPayInitialApplied = useRef(false);

  useEffect(() => {
    const fetchFoundationObjects = async () => {
      try {
        const response = await fetch('/api/foundation-objects');
        if (!response.ok) return;
        const data = await response.json();
        const byType = (type: string): FoundationItem[] =>
          data
            .filter((obj: Record<string, unknown>) => obj.objectType === type)
            .map((obj: Record<string, unknown>) => ({
              code: obj.code as string,
              name: obj.name as string,
              parentCode: (obj.parentCode as string | undefined) ?? undefined,
              metadata: (obj.metadata as Record<string, unknown> | null) ?? null,
            }))
            .sort((a: FoundationItem, b: FoundationItem) => a.name.localeCompare(b.name));
        setWorkLocations(byType('work_location'));
        setGeoPayComponents(byType('geo_pay_component'));
      } catch {
        // Non-critical — salary fields remain empty if foundation data can't load
      }
    };
    fetchFoundationObjects();
  }, []);

  // Reset the geo-pay guard whenever the modal reopens or context changes.
  useEffect(() => {
    geoPayInitialApplied.current = false;
  }, [requisition, mode, open]);

  // On open: fill empty salary fields from geo pay when a location is already set.
  // Runs in both create and view modes so that existing requisitions with no salary data
  // still show the correct geo pay range when opened.
  useEffect(() => {
    if (geoPayInitialApplied.current) return;
    if (!workLocations.length || !geoPayComponents.length) return;

    setFormData((prev) => {
      if (!prev.location) return prev;
      const geoPayInfo = getGeoPayForLocation(prev.location, workLocations, geoPayComponents);
      if (!geoPayInfo) return prev;

      const allFilled =
        prev.minimumSalary && parseFloat(prev.minimumSalary) > 0 &&
        prev.midPointSalary && parseFloat(prev.midPointSalary) > 0 &&
        prev.maximumSalary && parseFloat(prev.maximumSalary) > 0 &&
        prev.targetedSalary && parseFloat(prev.targetedSalary) > 0;
      if (allFilled) return prev;

      geoPayInitialApplied.current = true;
      return applyGeoPayToSalaryFields(prev, geoPayInfo, { onlyIfEmpty: true });
    });
  }, [formData.location, workLocations, geoPayComponents, mode]);

  useEffect(() => {
    if (open && requisition && mode === 'view') {
      const { createdDate: legacyCreatedDate, ...rest } = requisition as Record<string, any>;
      setFormData({
        ...getInitialFormData(),
        ...rest,
        createdAt: rest.createdAt || legacyCreatedDate || new Date().toISOString().split('T')[0],
      });
      const link = requisition.confidentialLink || '';
      setShowLinkPanel(!!link);
      setGeneratedLink(link);
    } else if (open && mode === 'create') {
      setFormData(getInitialFormData());
      setShowLinkPanel(false);
      setGeneratedLink('');
    }
  }, [requisition, mode, open]);

  const handleChange = (field: string, value: any) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value };

      if (field === 'location' && value) {
        const geoPayInfo = getGeoPayForLocation(value, workLocations, geoPayComponents);
        return applyGeoPayToSalaryFields(next, geoPayInfo, { onlyIfEmpty: true });
      }

      if (field === 'minimumSalary' || field === 'maximumSalary') {
        const minVal = parseFloat(field === 'minimumSalary' ? value : next.minimumSalary);
        const maxVal = parseFloat(field === 'maximumSalary' ? value : next.maximumSalary);
        if (!Number.isNaN(minVal) && !Number.isNaN(maxVal) && minVal > 0 && maxVal > 0) {
          next.midPointSalary = String(Math.round((minVal + maxVal) / 2));
        }
      }
      return next;
    });
  };

  const generateConfidentialLink = () => {
    const linkId = `conf-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    const baseUrl = window.location.origin;
    const link = `${baseUrl}/apply/${linkId}`;
    return { linkId, link };
  };

  const handleSubmit = () => {
    const { linkId, link } = generateConfidentialLink();
    const newRequisition = {
      ...formData,
      id: requisition?.id || crypto.randomUUID(),
      requisitionId: mode === 'create' ? `CONF-${Math.floor(10000 + Math.random() * 90000)}` : formData.requisitionId,
      createdAt: requisition?.createdAt || new Date().toISOString().split('T')[0],
      status: 'Open',
      isConfidential: true,
      confidentialLink: link,
      confidentialLinkId: linkId,
      // Mirror the confidential link id into jobPostingLinkId so the
      // invariant "posting='Confidential' => non-null jobPostingLinkId"
      // holds at write time, not just after server heal-on-read.
      jobPostingLinkId: linkId,
      candidates: '0',
      hired: '0',
      posting: 'Confidential',
    };

    setGeneratedLink(link);
    setShowLinkPanel(true);
    onSave(newRequisition);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(generatedLink);
    setCopySuccess(true);
  };

  const handleRegenerateLink = () => {
    const { linkId, link } = generateConfidentialLink();
    setGeneratedLink(link);
  };

  const isViewMode = mode === 'view';

  const geoPay = workLocations.length > 0
    ? getGeoPayForLocation(formData.location, workLocations, geoPayComponents)
    : null;
  const salaryCurrency = getCurrencySymbol(geoPay?.currency);

  const locationOptions = workLocations.length > 0
    ? workLocations
    : null;

  return (
    <>
      <IqorModal
        open={open}
        onClose={onClose}
        maxWidth="md"
        fullWidth
        testId="confidential-requisition-modal"
        title={mode === 'create' ? 'Create Confidential Requisition' : 'Confidential Requisition Details'}
        iconUrl={LockBorderFilledUrl}
        bodySx={{ maxHeight: '70vh' }}
        actions={
          <>
            <IqorSecondaryButton onClick={onClose} data-testid="confidential-requisition-modal__cancel-button">
              {showLinkPanel ? 'Close' : 'Cancel'}
            </IqorSecondaryButton>
            {!showLinkPanel && !isViewMode && (
              <IqorPrimaryButton
                onClick={handleSubmit}
                data-testid="confidential-requisition-modal__submit-button"
                startIcon={<Box
                  component="span"
                  sx={{
                    display: 'inline-block',
                    width: 'var(--spacing-16)',
                    height: 'var(--spacing-16)',
                    minWidth: 'var(--spacing-16)',
                    minHeight: 'var(--spacing-16)',
                    flexShrink: 0,
                    backgroundColor: 'var(--background-paper-main)',
                    mask: `url("${LockBorderFilledUrl}") no-repeat center`,
                    maskSize: 'contain',
                    WebkitMask: `url("${LockBorderFilledUrl}") no-repeat center`,
                    WebkitMaskSize: 'contain',
                  }}
                />}
              >
                Submit
              </IqorPrimaryButton>
            )}
          </>
        }
      >
          <Box
            data-testid="confidential-requisition-modal__info-banner"
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--spacing-4)',
              padding: 'var(--spacing-8)',
              backgroundColor: 'var(--background-info-subtle)',
              borderRadius: 'var(--border-radius-4)',
              marginBottom: 'var(--spacing-12)',
              border: 'var(--stroke-1) solid var(--border-secondary-soft)',
            }}
          >
            <Box
              component="span"
              sx={{
                display: 'inline-block',
                width: 'var(--spacing-20)',
                height: 'var(--spacing-20)',
                minWidth: 'var(--spacing-20)',
                minHeight: 'var(--spacing-20)',
                flexShrink: 0,
                backgroundColor: 'var(--background-primary-main)',
                mask: `url("${LockBorderFilledUrl}") no-repeat center`,
                maskSize: 'contain',
                WebkitMask: `url("${LockBorderFilledUrl}") no-repeat center`,
                WebkitMaskSize: 'contain',
              }}
            />
            <Typography className="font-style-11" sx={{ color: 'var(--text-primary-hard)' }}>
              This requisition is confidential and will not be publicly posted. Candidates can be manually assigned using the Assign Candidate action.
            </Typography>
          </Box>

          {showLinkPanel && generatedLink && (
            <Box
              data-testid="confidential-requisition-modal__link-panel"
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--spacing-8)',
                padding: 'var(--spacing-12)',
                backgroundColor: 'var(--background-success-subtle)',
                borderRadius: 'var(--border-radius-4)',
                marginBottom: 'var(--spacing-12)',
                border: 'var(--stroke-1) solid var(--border-success-soft)',
              }}
            >
              <Box
                component="span"
                sx={{
                  display: 'inline-block',
                  width: 'var(--spacing-20)',
                  height: 'var(--spacing-20)',
                  minWidth: 'var(--spacing-20)',
                  minHeight: 'var(--spacing-20)',
                  flexShrink: 0,
                  backgroundColor: 'var(--background-success-hard)',
                  mask: `url("${CheckCircleBorderFilledUrl}") no-repeat center`,
                  maskSize: 'contain',
                  WebkitMask: `url("${CheckCircleBorderFilledUrl}") no-repeat center`,
                  WebkitMaskSize: 'contain',
                }}
              />
              <Box sx={{ flex: 1 }}>
                <Typography className="font-style-9" sx={{ color: 'var(--text-success-hard)', marginBottom: 'var(--spacing-2)' }}>
                  Confidential Link Generated
                </Typography>
                <Typography className="font-style-7" sx={{ color: 'var(--text-primary-main)', wordBreak: 'break-all' }}>
                  {generatedLink}
                </Typography>
              </Box>
              <Tooltip arrow title={copySuccess ? 'Copied!' : 'Copy link'}>
                <IconButton size="small" onClick={handleCopyLink} data-testid="confidential-requisition-modal__copy-link-button" sx={{ color: copySuccess ? 'var(--text-success-main)' : 'var(--text-neutral-main)' }}>
                  <ContentCopyIcon className="font-style-13" />
                </IconButton>
              </Tooltip>
              <Tooltip arrow title="Regenerate link">
                <IconButton size="small" onClick={handleRegenerateLink} data-testid="confidential-requisition-modal__regenerate-link-button" sx={{ color: 'var(--text-neutral-main)' }}>
                  <RefreshIcon className="font-style-13" />
                </IconButton>
              </Tooltip>
            </Box>
          )}

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-12)' }} data-testid="confidential-requisition-modal__form">
            <Box sx={{ display: 'flex', gap: 'var(--spacing-8)' }}>
              <Box sx={{ flex: 1 }}>
                <FormFieldLabel text="Job Title" required />
                <TextField
                  fullWidth
                  value={formData.jobTitle}
                  onChange={(e) => handleChange('jobTitle', e.target.value)}
                  disabled={isViewMode || showLinkPanel}
                  required
                  data-testid="confidential-requisition-modal__job-title-input"
                  sx={formFieldSx}
                />
              </Box>
              <Box sx={{ flex: 1 }}>
                <FormFieldLabel text="Requisition Type" required />
                <TextField
                  fullWidth
                  select
                  value={formData.requisitionType}
                  onChange={(e) => handleChange('requisitionType', e.target.value)}
                  disabled={isViewMode || showLinkPanel}
                  required
                  data-testid="confidential-requisition-modal__requisition-type-select"
                  sx={formFieldSx}
                  SelectProps={{ IconComponent: formSelectProps.IconComponent, MenuProps: formSelectProps.MenuProps }}
                >
                  <MenuItem value="" data-testid="confidential-requisition-modal__requisition-type-option-empty">Select..</MenuItem>
                  <MenuItem className="font-style-6" disabled sx={{ color: 'var(--text-neutral-main)', opacity: '1 !important' }} data-testid="confidential-requisition-modal__requisition-type-divider-standard">— Standard —</MenuItem>
                  {REQUISITION_TYPES_STANDARD.map((type) => (
                    <MenuItem key={type} value={type} data-testid={`confidential-requisition-modal__requisition-type-option-${type}`}>{type}</MenuItem>
                  ))}
                  <MenuItem className="font-style-6" disabled sx={{ color: 'var(--text-neutral-main)', opacity: '1 !important' }} data-testid="confidential-requisition-modal__requisition-type-divider-urgent">— Urgent —</MenuItem>
                  {REQUISITION_TYPES_URGENT.map((type) => (
                    <MenuItem key={type} value={type} data-testid={`confidential-requisition-modal__requisition-type-option-${type}`}>{type}</MenuItem>
                  ))}
                </TextField>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', gap: 'var(--spacing-8)' }}>
              <Box sx={{ flex: 1 }}>
                <FormFieldLabel text="Employee Class" required />
                <TextField
                  fullWidth
                  select
                  value={formData.employeeClass}
                  onChange={(e) => handleChange('employeeClass', e.target.value)}
                  disabled={isViewMode || showLinkPanel}
                  required
                  data-testid="confidential-requisition-modal__employee-class-select"
                  sx={formFieldSx}
                  SelectProps={{ IconComponent: formSelectProps.IconComponent, MenuProps: formSelectProps.MenuProps }}
                >
                  <MenuItem value="" data-testid="confidential-requisition-modal__employee-class-option-empty">Select..</MenuItem>
                  {EMPLOYEE_CLASSES.map((cls) => (
                    <MenuItem key={cls} value={cls} data-testid={`confidential-requisition-modal__employee-class-option-${cls}`}>{cls}</MenuItem>
                  ))}
                </TextField>
              </Box>
              <Box sx={{ flex: 1 }}>
                <FormFieldLabel text="Number Of Openings" required />
                <TextField
                  fullWidth
                  type="number"
                  value={formData.numberOfOpenings}
                  onChange={(e) => handleChange('numberOfOpenings', e.target.value)}
                  disabled={isViewMode || showLinkPanel}
                  required
                  inputProps={{ min: 1 }}
                  data-testid="confidential-requisition-modal__number-of-openings-input"
                  sx={formFieldSx}
                />
              </Box>
            </Box>

            <Box sx={{ display: 'flex', gap: 'var(--spacing-8)' }}>
              <Box sx={{ flex: 1 }}>
                <FormFieldLabel text="Vertical" required />
                <TextField
                  fullWidth
                  select
                  value={formData.vertical}
                  onChange={(e) => handleChange('vertical', e.target.value)}
                  disabled={isViewMode || showLinkPanel}
                  required
                  data-testid="confidential-requisition-modal__vertical-select"
                  sx={formFieldSx}
                  SelectProps={{ IconComponent: formSelectProps.IconComponent, MenuProps: formSelectProps.MenuProps }}
                >
                  <MenuItem value="" data-testid="confidential-requisition-modal__vertical-option-empty">Select..</MenuItem>
                  {VERTICALS.map((vert) => (
                    <MenuItem key={vert} value={vert} data-testid={`confidential-requisition-modal__vertical-option-${vert}`}>{vert}</MenuItem>
                  ))}
                </TextField>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', gap: 'var(--spacing-8)' }}>
              <Box sx={{ flex: 1 }}>
                <FormFieldLabel text="Functional Area" required />
                <TextField
                  fullWidth
                  select
                  value={formData.functionalArea}
                  onChange={(e) => handleChange('functionalArea', e.target.value)}
                  disabled={isViewMode || showLinkPanel}
                  required
                  data-testid="confidential-requisition-modal__functional-area-select"
                  sx={formFieldSx}
                  SelectProps={{ IconComponent: formSelectProps.IconComponent, MenuProps: formSelectProps.MenuProps }}
                >
                  <MenuItem value="" data-testid="confidential-requisition-modal__functional-area-option-empty">Select..</MenuItem>
                  {FUNCTIONAL_AREAS.map((area) => (
                    <MenuItem key={area} value={area} data-testid={`confidential-requisition-modal__functional-area-option-${area}`}>{area}</MenuItem>
                  ))}
                </TextField>
              </Box>
              <Box sx={{ flex: 1 }}>
                <FormFieldLabel text="Location" required />
                <TextField
                  fullWidth
                  select
                  value={formData.location}
                  onChange={(e) => handleChange('location', e.target.value)}
                  disabled={isViewMode || showLinkPanel}
                  required
                  data-testid="confidential-requisition-modal__location-select"
                  sx={formFieldSx}
                  SelectProps={{ IconComponent: formSelectProps.IconComponent, MenuProps: formSelectProps.MenuProps }}
                >
                  <MenuItem value="" data-testid="confidential-requisition-modal__location-option-empty">Select..</MenuItem>
                  {locationOptions
                    ? locationOptions.map((loc) => (
                        <MenuItem key={loc.code} value={loc.code} data-testid={`confidential-requisition-modal__location-option-${loc.code}`}>
                          {loc.name}
                        </MenuItem>
                      ))
                    : ['North America', 'Europe', 'Asia Pacific', 'Latin America', 'Remote'].map((loc) => (
                        <MenuItem key={loc} value={loc} data-testid={`confidential-requisition-modal__location-option-${loc}`}>{loc}</MenuItem>
                      ))
                  }
                </TextField>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', gap: 'var(--spacing-8)' }}>
              <Box sx={{ flex: 1 }}>
                <FormFieldLabel text="Legal Entity" />
                <TextField
                  fullWidth
                  value={formData.legalEntity}
                  onChange={(e) => handleChange('legalEntity', e.target.value)}
                  disabled={isViewMode || showLinkPanel}
                  data-testid="confidential-requisition-modal__legal-entity-input"
                  sx={formFieldSx}
                />
              </Box>
              <Box sx={{ flex: 1 }}>
                <FormFieldLabel text="Targeted Salary" />
                <TextField
                  fullWidth
                  type="number"
                  value={formData.targetedSalary}
                  onChange={(e) => handleChange('targetedSalary', e.target.value)}
                  disabled={isViewMode || showLinkPanel}
                  InputProps={salaryCurrency ? { startAdornment: <InputAdornment position="start">{salaryCurrency}</InputAdornment> } : undefined}
                  data-testid="confidential-requisition-modal__targeted-salary-input"
                  sx={formFieldSx}
                />
              </Box>
              <Box sx={{ flex: 1 }} data-testid="confidential-requisition-modal__target-hire-date-field">
                <FormFieldLabel text="Target Hire Date" required />
                <SingleDatePicker
                  variant="input"
                  value={formData.targetHireDate}
                  onChange={(v) => handleChange('targetHireDate', v)}
                  disabled={isViewMode || showLinkPanel}
                />
              </Box>
            </Box>

            <Box sx={{ display: 'flex', gap: 'var(--spacing-8)' }}>
              <Box sx={{ flex: 1 }}>
                <FormFieldLabel text="Minimum Salary" />
                <TextField
                  fullWidth
                  type="number"
                  value={formData.minimumSalary}
                  onChange={(e) => handleChange('minimumSalary', e.target.value)}
                  disabled={isViewMode || showLinkPanel}
                  InputProps={salaryCurrency ? { startAdornment: <InputAdornment position="start">{salaryCurrency}</InputAdornment> } : undefined}
                  data-testid="confidential-requisition-modal__minimum-salary-input"
                  sx={formFieldSx}
                />
              </Box>
              <Box sx={{ flex: 1 }}>
                <FormFieldLabel text="Mid-Point Salary" />
                <TextField
                  fullWidth
                  type="number"
                  value={formData.midPointSalary}
                  onChange={(e) => handleChange('midPointSalary', e.target.value)}
                  disabled={isViewMode || showLinkPanel}
                  InputProps={salaryCurrency ? { startAdornment: <InputAdornment position="start">{salaryCurrency}</InputAdornment> } : undefined}
                  data-testid="confidential-requisition-modal__mid-point-salary-input"
                  sx={formFieldSx}
                />
              </Box>
              <Box sx={{ flex: 1 }}>
                <FormFieldLabel text="Maximum Salary" />
                <TextField
                  fullWidth
                  type="number"
                  value={formData.maximumSalary}
                  onChange={(e) => handleChange('maximumSalary', e.target.value)}
                  disabled={isViewMode || showLinkPanel}
                  InputProps={salaryCurrency ? { startAdornment: <InputAdornment position="start">{salaryCurrency}</InputAdornment> } : undefined}
                  data-testid="confidential-requisition-modal__maximum-salary-input"
                  sx={formFieldSx}
                />
              </Box>
            </Box>
          </Box>
      </IqorModal>

      <Snackbar
        open={copySuccess}
        autoHideDuration={2000}
        onClose={() => setCopySuccess(false)}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        data-testid="confidential-requisition-modal__copy-snackbar"
      >
        <Alert severity="success" onClose={() => setCopySuccess(false)} data-testid="confidential-requisition-modal__copy-alert">
          Link copied to clipboard!
        </Alert>
      </Snackbar>
    </>
  );
}
