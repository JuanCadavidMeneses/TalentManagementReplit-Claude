import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Checkbox,
  Chip,
  MenuItem,
  Select,
  FormControlLabel,
  Grid,
  Divider,
  CircularProgress,
  TextField,
  InputAdornment,
} from '@mui/material';
import { IqorCheckbox } from '@/components/IqorCheckbox';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import { formSelectProps, FormFieldLabel, formCheckboxSx, formCheckboxLabelSx } from '@/styles/shared';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import CheckIcon from '@mui/icons-material/Check';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import { Candidate } from '../../../types/candidate';
import { OfferTemplate } from '../../../types/offerLetter';
import { LetterTemplateApi, letterTemplateToOfferTemplate } from '../../../services/offerLetterStorage';
import AdminBorderFilledUrl from '@/assets/icons/AdminBorderFilled.svg?url';
import ApprovalBorderFilledUrl from '@/assets/icons/ApprovalBorderFilled.svg?url';
import ReportingBorderFilledUrl from '@/assets/icons/ReportingBorderFilled.svg?url';
import { IqorModal, IqorPrimaryButton, IqorSecondaryButton } from '@/components/iqorDialog';

interface OfferCalculatorModalProps {
  open: boolean;
  onClose: () => void;
  candidates: Candidate[];
  selectedCandidateForCalc?: Candidate | null;
  onGenerateVerbalOffer: (data: {
    hourlyRate: string;
    workAtHome: boolean;
    byod: boolean;
    marketSegment: string;
    workLocation: string;
    account: string;
    employeeClass: string;
    selectedTemplateId: string;
  }) => void;
}

const selectSx = {};
const selectWithPlaceholderSx = (value: string) => ({
  '& .MuiSelect-select': {
    color: value === '' ? 'var(--text-primary-soft)' : 'var(--text-primary-main)',
  },
});

const FieldLabel = ({ children, required }: { children: React.ReactNode; required?: boolean }) => (
  <FormFieldLabel text={String(children)} required={required} />
);

const FieldLabelMuted = ({ children }: { children: React.ReactNode }) => (
  <Typography className="font-style-7" sx={{ color: 'var(--text-disabled)', letterSpacing: '.01em', mb: 'var(--spacing-4)', display: 'block' }}>
    {children}
  </Typography>
);

const MoneyInput = ({ value, onChange, disabled, placeholder, testId }: { value: string; onChange?: (v: string) => void; disabled?: boolean; placeholder?: string; testId?: string }) => (
  <TextField
    data-testid={testId}
    fullWidth
    type="number"
    value={value}
    onChange={e => onChange?.(e.target.value)}
    disabled={disabled}
    placeholder={placeholder || '0.00'}
    inputProps={{ className: 'font-style-9' }}
    sx={{
      '& input[type=number]::-webkit-outer-spin-button, & input[type=number]::-webkit-inner-spin-button': { WebkitAppearance: 'none', margin: 0 },
      '& input[type=number]': { MozAppearance: 'textfield' },
    }}
    InputProps={{
      startAdornment: (
        <InputAdornment position="start">
          <Typography className="font-style-9" sx={{ color: 'var(--text-primary-soft)' }}>₱</Typography>
        </InputAdornment>
      ),
    }}
  />
);

export default function OfferCalculatorModal({
  open,
  onClose,
  candidates,
  selectedCandidateForCalc,
  onGenerateVerbalOffer,
}: OfferCalculatorModalProps) {
  const [calcStep, setCalcStep] = useState<1 | 2>(1);

  const [candSegment, setCandSegment] = useState<'Fresher' | 'Adapter' | 'Shifter' | 'Rehire' | ''>('');

  const candFirstName = selectedCandidateForCalc?.firstName || selectedCandidateForCalc?.fullName?.split(' ')[0] || '';
  const candLastName = selectedCandidateForCalc?.lastName || selectedCandidateForCalc?.fullName?.split(' ').slice(1).join(' ') || '';
  const candEmail = selectedCandidateForCalc?.email || '';
  const candAppId = selectedCandidateForCalc?.applicationId || '';
  const candPrevCompany = selectedCandidateForCalc?.currentCompany || '';

  const [prevHourly, setPrevHourly] = useState('');
  const [increaseRate, setIncreaseRate] = useState('10');
  const [s2Location, setS2Location] = useState('');
  const [s2Account, setS2Account] = useState('');
  const [s2EmployeeClass, setS2EmployeeClass] = useState('');
  const [s2Wah, setS2Wah] = useState(false);
  const [s2Byod, setS2Byod] = useState(false);

  const [verbalTemplates, setVerbalTemplates] = useState<OfferTemplate[]>([]);
  const [selectedVerbalTemplate, setSelectedVerbalTemplate] = useState<OfferTemplate | null>(null);
  const [loadingTemplates, setLoadingTemplates] = useState(false);

  const prevHourlyNum = parseFloat(prevHourly) || 0;
  const prevDailyCalc = prevHourlyNum * 8;
  const prevMonthlyCalc = prevHourlyNum * 8 * 22;
  const prevYearlyCalc = prevHourlyNum * 8 * 262;

  const increaseNum = candSegment === 'Rehire' ? 0 : parseFloat(increaseRate) || 0;
  const newHourly = candSegment === 'Rehire'
    ? prevHourlyNum
    : prevHourlyNum * (1 + increaseNum / 100);
  const newMonthly = newHourly * 8 * 22;
  const newYearly = newHourly * 8 * 262;

  const wahAllowance = s2Wah ? 3000 : 0;
  const byodAllowance = s2Byod ? 1800 : 0;
  const riceAllowance = 2000;
  const clothingAllowance = 500;
  const laundryAllowance = 650;
  const totalNonTaxable = riceAllowance + clothingAllowance + laundryAllowance + wahAllowance + byodAllowance;
  const totalGrossMonthly = newMonthly + totalNonTaxable;

  const step1Valid = !!candSegment && !!s2Location && !!s2Account && !!s2EmployeeClass && prevHourlyNum > 0;
  const step2Valid = !!selectedVerbalTemplate;

  useEffect(() => {
    if (calcStep === 2 && verbalTemplates.length === 0 && !loadingTemplates) {
      setLoadingTemplates(true);
      LetterTemplateApi.getAll().then(all => {
        const verbal = all
          .filter(t => t.status === 'Active' && t.letterType === 'Verbal Offer')
          .map(letterTemplateToOfferTemplate);
        setVerbalTemplates(verbal);
        setLoadingTemplates(false);
      });
    }
  }, [calcStep]);

  const handleSelectTemplate = (tmpl: OfferTemplate) => {
    setSelectedVerbalTemplate(tmpl);
  };

  const handleResetCalculator = () => {
    setCalcStep(1);
    setCandSegment('');
    setPrevHourly(''); setIncreaseRate('10'); setS2Location('');
    setS2Account(''); setS2EmployeeClass(''); setS2Wah(false); setS2Byod(false);
    setSelectedVerbalTemplate(null);
  };

  const resetStep1 = () => {
    setPrevHourly(''); setIncreaseRate('10'); setS2Location('');
    setS2Account(''); setS2EmployeeClass(''); setS2Wah(false); setS2Byod(false);
  };

  const handleGenerateOffer = () => {
    onGenerateVerbalOffer({
      hourlyRate: newHourly.toFixed(2),
      workAtHome: s2Wah,
      byod: s2Byod,
      marketSegment: candSegment,
      workLocation: s2Location,
      account: s2Account,
      employeeClass: s2EmployeeClass,
      selectedTemplateId: selectedVerbalTemplate?.meta.id || '',
    });
  };

  return (
    <IqorModal
      testId="offer-calculator-modal__modal"
      open={open}
      onClose={onClose}
      maxWidth={false}
      fullWidth
      title="Offer Calculator"
      noBodyPadding
      bodySx={{ maxHeight: '75vh' }}
      PaperProps={{
        sx: {
          width: '56rem',
          maxWidth: '96vw',
          maxHeight: '92vh',
        },
      }}
      actions={
        <>
          <Box sx={{ display: 'flex', gap: 'var(--spacing-8)', flex: 1 }}>
            {calcStep === 1 && (
              <IqorSecondaryButton data-testid="offer-calculator-modal__cancel-button" onClick={onClose}>Cancel</IqorSecondaryButton>
            )}
            {calcStep === 2 && (
              <IqorSecondaryButton
                data-testid="offer-calculator-modal__back-button"
                onClick={() => { setCalcStep(1); setSelectedVerbalTemplate(null); }}
                startIcon={<ChevronLeftIcon />}
              >
                Back
              </IqorSecondaryButton>
            )}
          </Box>
          {calcStep === 1 && (
            <IqorPrimaryButton
              data-testid="offer-calculator-modal__next-button"
              disabled={!step1Valid}
              onClick={() => setCalcStep(2)}
              endIcon={<ChevronRightIcon />}
            >
              Next — Preview &amp; Generate
            </IqorPrimaryButton>
          )}
          {calcStep === 2 && (
            <IqorPrimaryButton
              data-testid="offer-calculator-modal__generate-button"
              disabled={!step2Valid}
              onClick={handleGenerateOffer}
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
                  mask: `url("${ApprovalBorderFilledUrl}") no-repeat center`,
                  maskSize: 'contain',
                  WebkitMask: `url("${ApprovalBorderFilledUrl}") no-repeat center`,
                  WebkitMaskSize: 'contain',
                }}
              />}
            >
              Generate Verbal Offer
            </IqorPrimaryButton>
          )}
        </>
      }
    >

      {calcStep === 1 && (
        <Box data-testid="offer-calculator-modal__step-1" sx={{ padding: 'var(--spacing-20) var(--spacing-24)', background: 'var(--background-paper-main)' }}>
          {selectedCandidateForCalc && (
            <Box data-testid="offer-calculator-modal__candidate-summary" sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)', padding: 'var(--spacing-8) var(--spacing-12)', background: 'var(--background-paper-subtle)', border: 'var(--stroke-1) solid var(--background-primary-subtle)', borderRadius: 'var(--border-radius-8)', mb: "var(--spacing-16)"}}>
              <Box className="font-style-9" sx={{ width: 'var(--spacing-40)', height: 'var(--spacing-40)', borderRadius: 'var(--border-radius-pill)', background: 'var(--background-primary-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-primary-main)', flexShrink: 0 }}>
                {candFirstName[0]}{candLastName[0]}
              </Box>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography className="font-style-11" sx={{ color: 'var(--text-primary-main)' }}>{candFirstName} {candLastName}</Typography>
                <Typography className="font-style-9" sx={{ color: 'var(--text-disabled)' }}>{candEmail} · {candAppId}</Typography>
              </Box>
              {candPrevCompany && (
                <Chip className="font-style-9" label={candPrevCompany} size="small" sx={{ height: 'var(--spacing-24)', borderRadius: 'var(--border-radius-pill)', background: 'var(--background-neutral-soft)', color: 'var(--text-primary-main)' }} />
              )}
            </Box>
          )}

          <Grid container spacing={2} sx={{ mb: "var(--spacing-16)"}}>
            <Grid size={6}>
              <FieldLabel required>Market Segment</FieldLabel>
              <Select data-testid="offer-calculator-modal__market-segment-select" fullWidth value={candSegment} IconComponent={formSelectProps.IconComponent} MenuProps={formSelectProps.MenuProps} onChange={e => setCandSegment(e.target.value as any)} displayEmpty sx={selectWithPlaceholderSx(candSegment)}>
                <MenuItem data-testid="offer-calculator-modal__market-segment-option-empty" value="" disabled>Select Market Segment</MenuItem>
                <MenuItem data-testid="offer-calculator-modal__market-segment-option-fresher" value="Fresher">Fresher — No previous employment</MenuItem>
                <MenuItem data-testid="offer-calculator-modal__market-segment-option-adapter" value="Adapter">Adapter — From a non-BPO company</MenuItem>
                <MenuItem data-testid="offer-calculator-modal__market-segment-option-shifter" value="Shifter">Shifter — From another BPO company</MenuItem>
                <MenuItem data-testid="offer-calculator-modal__market-segment-option-rehire" value="Rehire">Rehire — iQor revolving door policy</MenuItem>
              </Select>
            </Grid>
          </Grid>

          {candSegment && (
            <Box sx={{
              display: 'flex', alignItems: 'flex-start', gap: 'var(--spacing-8)',
              padding: 'var(--spacing-12) var(--spacing-16)', borderRadius: 'var(--border-radius-8)', mb: "var(--spacing-16)",
              background: candSegment === 'Rehire' ? 'var(--background-extended-yellow-subtle)' : 'var(--background-info-subtle)',
              border: `var(--stroke-1) solid ${candSegment === 'Rehire' ? 'var(--border-extended-yellow-soft)' : 'var(--border-info-soft)'}`,
              color: candSegment === 'Rehire' ? 'var(--text-extended-yellow-main)' : 'var(--text-secondary-main)',
            }}>
              <InfoOutlinedIcon className="font-style-9" sx={{ flexShrink: 0, mt: 'var(--spacing-2)' }} />
              <Typography className="font-style-9">
                {candSegment === 'Fresher' && 'Fresher: No previous employment. Amount fields are grayed out and the Increase field is hidden.'}
                {candSegment === 'Adapter' && 'Adapter: Coming from a non-BPO company. Amount fields are grayed out, Increase field is hidden.'}
                {candSegment === 'Shifter' && 'Shifter: Coming from another BPO company. Amount fields are editable and the Increase field is visible.'}
                {candSegment === 'Rehire' && 'Rehire: The offer salary will be the same as their previous salary. No increase applied.'}
              </Typography>
            </Box>
          )}

          {candSegment === 'Shifter' && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)', padding: 'var(--spacing-12) var(--spacing-16)', background: 'var(--background-info-subtle)', border: 'var(--stroke-1) solid var(--border-info-soft)', borderRadius: 'var(--border-radius-8)', mb: "var(--spacing-16)"}}>
              <InfoOutlinedIcon className="font-style-9" sx={{ color: 'var(--text-secondary-main)', flexShrink: 0 }} />
              <Typography className="font-style-9" sx={{ color: 'var(--text-secondary-main)' }}>
                NOTE: Our current agreed default increase limit is <strong>10%</strong> for all Clark &amp; Iloilo Telco candidates.
              </Typography>
            </Box>
          )}

          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: "var(--spacing-16)"}}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)' }}>
              <Typography className="font-style-7" sx={{ color: 'var(--text-primary-main)' }}>Previous Salary (Total Cash)</Typography>
            </Box>
            {/* canonical-button-exception: small inline "refresh" affordance with grey neutral text;
                aligned to canonical tokens (pill border-radius-98 inherited, no uppercase, no shadow). */}
            <IqorSecondaryButton data-testid="offer-calculator-modal__refresh-button" size="small" onClick={resetStep1} sx={{ color: 'var(--text-neutral-main)', border: 'none', '&:hover': { border: 'none', backgroundColor: 'var(--background-neutral-soft)' } }}>
              <RefreshIcon className="font-style-5" sx={{ mr: 'var(--spacing-4)' }} /> Refresh
            </IqorSecondaryButton>
          </Box>

          <Typography className="font-style-6" sx={{ color: 'var(--text-primary-soft)', textTransform: 'uppercase', letterSpacing: '.05em', mb: "var(--spacing-8)"}}>
            Calculated All In
          </Typography>

          <Grid container spacing={2} sx={{ mb: "var(--spacing-16)"}}>
            <Grid size={3}>
              <FieldLabelMuted>Hourly — All in</FieldLabelMuted>
              <MoneyInput
                testId="offer-calculator-modal__prev-hourly-input"
                value={prevHourly}
                onChange={v => setPrevHourly(v)}
                disabled={candSegment === 'Fresher' || candSegment === 'Adapter'}
                placeholder="0.00"
              />
            </Grid>
            <Grid size={3}>
              <FieldLabelMuted>Daily — All in</FieldLabelMuted>
              <MoneyInput testId="offer-calculator-modal__prev-daily-input" value={prevDailyCalc > 0 ? prevDailyCalc.toFixed(2) : ''} disabled placeholder="" />
            </Grid>
            <Grid size={3}>
              <FieldLabelMuted>Monthly — All in</FieldLabelMuted>
              <MoneyInput testId="offer-calculator-modal__prev-monthly-input" value={prevMonthlyCalc > 0 ? prevMonthlyCalc.toFixed(2) : ''} disabled placeholder="" />
            </Grid>
            <Grid size={3}>
              <FieldLabelMuted>Yearly — All in</FieldLabelMuted>
              <MoneyInput testId="offer-calculator-modal__prev-yearly-input" value={prevYearlyCalc > 0 ? prevYearlyCalc.toFixed(2) : ''} disabled placeholder="" />
            </Grid>
          </Grid>

          <Grid container spacing={2} sx={{ mb: "var(--spacing-16)"}}>
            {candSegment === 'Shifter' && (
              <Grid size={3}>
                <FieldLabel>Increase %</FieldLabel>
                <TextField
                  data-testid="offer-calculator-modal__increase-rate-input"
                  fullWidth
                  type="number"
                  value={increaseRate}
                  onChange={e => setIncreaseRate(e.target.value)}
                  inputProps={{ className: 'font-style-9' }}
                  sx={{
                    '& input[type=number]::-webkit-outer-spin-button, & input[type=number]::-webkit-inner-spin-button': { WebkitAppearance: 'none', margin: 0 },
                    '& input[type=number]': { MozAppearance: 'textfield' },
                  }}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end" sx={{
                        background: 'var(--background-neutral-subtle)',
                        alignSelf: 'stretch',
                        maxHeight: 'none',
                        height: 'auto',
                        m: 0,
                        px: 'var(--spacing-12)',
                        borderLeft: 'var(--stroke-1) solid var(--border-neutral-soft)',
                        borderRadius: '0 var(--border-radius-8) var(--border-radius-8) 0',
                      }}>
                        <Typography className="font-style-9" sx={{ color: 'var(--text-primary-soft)' }}>%</Typography>
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>
            )}
            <Grid size={candSegment === 'Shifter' ? 3 : 4}>
              <FieldLabel required>Work Location</FieldLabel>
              <Select data-testid="offer-calculator-modal__work-location-select" fullWidth value={s2Location} IconComponent={formSelectProps.IconComponent} MenuProps={formSelectProps.MenuProps} onChange={e => setS2Location(e.target.value)} displayEmpty sx={selectWithPlaceholderSx(s2Location)}>
                <MenuItem data-testid="offer-calculator-modal__work-location-option-empty" value="" disabled>Select Work Location</MenuItem>
                <MenuItem data-testid="offer-calculator-modal__work-location-option-davao" value="Davao">Davao</MenuItem>
                <MenuItem data-testid="offer-calculator-modal__work-location-option-clark" value="Clark">Clark</MenuItem>
                <MenuItem data-testid="offer-calculator-modal__work-location-option-iloilo" value="Iloilo">Iloilo</MenuItem>
                <MenuItem data-testid="offer-calculator-modal__work-location-option-manila" value="Manila">Manila</MenuItem>
                <MenuItem data-testid="offer-calculator-modal__work-location-option-cebu" value="Cebu">Cebu</MenuItem>
                <MenuItem data-testid="offer-calculator-modal__work-location-option-bacolod" value="Bacolod">Bacolod</MenuItem>
              </Select>
            </Grid>
            <Grid size={candSegment === 'Shifter' ? 3 : 4}>
              <FieldLabel required>Account</FieldLabel>
              <Select data-testid="offer-calculator-modal__account-select" fullWidth value={s2Account} IconComponent={formSelectProps.IconComponent} MenuProps={formSelectProps.MenuProps} onChange={e => setS2Account(e.target.value)} displayEmpty sx={selectWithPlaceholderSx(s2Account)}>
                <MenuItem data-testid="offer-calculator-modal__account-option-empty" value="" disabled>Select Account</MenuItem>
                <MenuItem data-testid="offer-calculator-modal__account-option-credit-one-bank" value="Credit One Bank">Credit One Bank</MenuItem>
                <MenuItem data-testid="offer-calculator-modal__account-option-t-mobile" value="T-Mobile">T-Mobile</MenuItem>
                <MenuItem data-testid="offer-calculator-modal__account-option-walmart" value="Walmart">Walmart</MenuItem>
                <MenuItem data-testid="offer-calculator-modal__account-option-paypal" value="PayPal">PayPal</MenuItem>
                <MenuItem data-testid="offer-calculator-modal__account-option-amazon" value="Amazon">Amazon</MenuItem>
              </Select>
            </Grid>
            <Grid size={candSegment === 'Shifter' ? 3 : 4}>
              <FieldLabel required>Employee Class</FieldLabel>
              <Select data-testid="offer-calculator-modal__employee-class-select" fullWidth value={s2EmployeeClass} IconComponent={formSelectProps.IconComponent} MenuProps={formSelectProps.MenuProps} onChange={e => setS2EmployeeClass(e.target.value)} displayEmpty sx={selectWithPlaceholderSx(s2EmployeeClass)}>
                <MenuItem data-testid="offer-calculator-modal__employee-class-option-empty" value="" disabled>Select Employee Class</MenuItem>
                <MenuItem data-testid="offer-calculator-modal__employee-class-option-agent" value="Agent">Agent</MenuItem>
                <MenuItem data-testid="offer-calculator-modal__employee-class-option-senior-agent" value="Senior Agent">Senior Agent</MenuItem>
                <MenuItem data-testid="offer-calculator-modal__employee-class-option-team-lead" value="Team Lead">Team Lead</MenuItem>
                <MenuItem data-testid="offer-calculator-modal__employee-class-option-supervisor" value="Supervisor">Supervisor</MenuItem>
              </Select>
            </Grid>
          </Grid>

          <Box sx={{ display: 'flex', gap: 'var(--spacing-20)', mb: "var(--spacing-16)"}}>
            <FormControlLabel
              data-testid="offer-calculator-modal__wah-checkbox-label"
              sx={formCheckboxLabelSx}
              control={<IqorCheckbox data-testid="offer-calculator-modal__wah-checkbox" checked={s2Wah} onChange={e => setS2Wah(e.target.checked)} sx={{ ...formCheckboxSx, '& > span': { width: 'var(--spacing-24)', height: 'var(--spacing-24)' } }} />}
              label={<Typography className="font-style-11" sx={{ color: 'var(--text-primary-main)' }}>WAH (Work at Home)</Typography>}
            />
            <FormControlLabel
              data-testid="offer-calculator-modal__byod-checkbox-label"
              sx={formCheckboxLabelSx}
              control={<IqorCheckbox data-testid="offer-calculator-modal__byod-checkbox" checked={s2Byod} onChange={e => setS2Byod(e.target.checked)} sx={{ ...formCheckboxSx, '& > span': { width: 'var(--spacing-24)', height: 'var(--spacing-24)' } }} />}
              label={<Typography className="font-style-11" sx={{ color: 'var(--text-primary-main)' }}>BYOD (Bring Your Own Device)</Typography>}
            />
          </Box>

          {prevHourlyNum > 0 && (
            <Box data-testid="offer-calculator-modal__offer-preview" sx={{ padding: 'var(--spacing-16) var(--spacing-20)', background: 'var(--background-info-subtle)', border: 'var(--stroke-1) solid var(--background-info-soft)', borderRadius: 'var(--border-radius-10)', mt: "var(--spacing-8)"}}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)', mb: "var(--spacing-16)"}}>
                <Box
                  component="span"
                  sx={{
                    display: 'inline-block',
                    width: 'var(--spacing-16)',
                    height: 'var(--spacing-16)',
                    minWidth: 'var(--spacing-16)',
                    minHeight: 'var(--spacing-16)',
                    flexShrink: 0,
                    backgroundColor: 'var(--background-primary-main)',
                    mask: `url("${ReportingBorderFilledUrl}") no-repeat center`,
                    maskSize: 'contain',
                    WebkitMask: `url("${ReportingBorderFilledUrl}") no-repeat center`,
                    WebkitMaskSize: 'contain',
                  }}
                />
                <Typography className="font-style-7" sx={{ color: 'var(--text-primary-main)' }}>Offer Preview</Typography>
              </Box>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: "var(--spacing-8)", borderBottom: 'var(--stroke-1) solid var(--background-info-soft)', mb: "var(--spacing-8)"}}>
                <Typography className="font-style-7" sx={{ color: 'var(--text-primary-main)' }}>New Hourly Rate:</Typography>
                <Typography className="font-style-18" sx={{ color: 'var(--text-primary-main)' }}>
                  ₱{newHourly.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: "var(--spacing-8)", borderBottom: 'var(--stroke-1) solid var(--border-info-soft)', mb: "var(--spacing-8)"}}>
                <Typography className="font-style-7" sx={{ color: 'var(--text-primary-main)' }}>New Monthly Rate:</Typography>
                <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)' }}>
                  ₱{newMonthly.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: "var(--spacing-8)", borderBottom: 'var(--stroke-1) solid var(--border-info-soft)', mb: "var(--spacing-8)"}}>
                <Typography className="font-style-7" sx={{ color: 'var(--text-primary-main)' }}>New Yearly Rate:</Typography>
                <Typography className="font-style-7" sx={{ color: 'var(--text-primary-main)' }}>
                  ₱{newYearly.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: "var(--spacing-8)", borderBottom: 'var(--stroke-1) solid var(--border-info-soft)', mb: "var(--spacing-8)"}}>
                <Typography className="font-style-7" sx={{ color: 'var(--text-primary-main)' }}>Increase Applied:</Typography>
                <Typography className="font-style-7" sx={{ color: candSegment === 'Rehire' ? 'var(--text-disabled)' : 'var(--text-neutral-main)' }}>
                  {candSegment === 'Rehire' ? 'No increase (Rehire)' : `+${increaseNum}%`}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: "var(--spacing-8)"}}>
                <Typography className="font-style-7" sx={{ color: 'var(--text-primary-main)' }}>Work Modality:</Typography>
                <Box sx={{ display: 'flex', gap: 'var(--spacing-4)' }}>
                  {s2Wah && <Chip className="font-style-8" label="WAH" size="small" sx={{ height: 'var(--spacing-24)', borderRadius: 'var(--border-radius-pill)', background: 'var(--background-neutral-soft)', color: 'var(--text-neutral-main)'}} />}
                  {s2Byod && <Chip className="font-style-8" label="BYOD" size="small" sx={{ height: 'var(--spacing-24)', borderRadius: 'var(--border-radius-pill)', background: 'var(--background-neutral-soft)', color: 'var(--text-neutral-main)'}} />}
                  {!s2Wah && !s2Byod && <Chip className="font-style-8" label="Onsite" size="small" sx={{ height: 'var(--spacing-24)', borderRadius: 'var(--border-radius-pill)', background: 'var(--background-neutral-soft)', color: 'var(--text-primary-main)'}} />}
                </Box>
              </Box>
            </Box>
          )}
        </Box>
      )}

      {calcStep === 2 && (
        <Box data-testid="offer-calculator-modal__step-2" sx={{ padding: 'var(--spacing-20) var(--spacing-24)', background: 'var(--background-paper-main)' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)', mb: "var(--spacing-16)"}}>
            <DescriptionOutlinedIcon className="font-style-9" sx={{ color: 'var(--text-primary-soft)' }} />
            <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)' }}>Select Verbal Offer Template</Typography>
            <Chip className="font-style-8" label={`${verbalTemplates.length} available`} size="small"
              sx={{ height: 'var(--spacing-24)', borderRadius: 'var(--border-radius-pill)', background: 'var(--background-primary-main)', color: 'var(--text-softer)', ml: 'auto' }} />
          </Box>

          {loadingTemplates ? (
            <Box data-testid="offer-calculator-modal__templates-loading" sx={{ display: 'flex', justifyContent: 'center', padding: 'var(--spacing-40)' }}>
              <CircularProgress data-testid="offer-calculator-modal__templates-spinner" size={24} sx={{ color: 'var(--text-primary-soft)' }} />
            </Box>
          ) : verbalTemplates.length === 0 ? (
            <Box data-testid="offer-calculator-modal__templates-empty" sx={{ textAlign: 'center', padding: 'var(--spacing-40) var(--spacing-20)', background: 'var(--background-neutral-subtle)', borderRadius: 'var(--border-radius-10)', border: 'var(--stroke-1) dashed var(--background-neutral-soft)' }}>
              <DescriptionOutlinedIcon className="font-style-13" sx={{ color: 'var(--icon-disabled)', mb: "var(--spacing-8)"}} />
              <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>
                No active Verbal Offer templates found.
              </Typography>
              <Typography className="font-style-5" sx={{ color: 'var(--text-disabled)', mt: 'var(--spacing-4)' }}>
                Create templates in Letter Template Management.
              </Typography>
            </Box>
          ) : (
            <Box data-testid="offer-calculator-modal__templates-list" sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-8)', mb: "var(--spacing-16)"}}>
              {verbalTemplates.map(tmpl => {
                const isSelected = selectedVerbalTemplate?.meta.id === tmpl.meta.id;
                return (
                  <Box
                    data-testid={`offer-calculator-modal__template-item-${tmpl.meta.id}`}
                    key={tmpl.meta.id}
                    onClick={() => handleSelectTemplate(tmpl)}
                    sx={{
                      display: 'flex', alignItems: 'center', gap: 'var(--spacing-12)',
                      padding: 'var(--spacing-12) var(--spacing-16)', borderRadius: 'var(--border-radius-10)', cursor: 'pointer',
                      border: 'var(--stroke-1) solid', transition: 'all 0.15s ease',
                      borderColor: isSelected ? 'var(--border-primary-main)' : 'var(--border-neutral-soft)',
                      background: isSelected ? 'var(--background-paper-subtle)' : 'var(--background-paper-main)',
                      '&:hover': { borderColor: 'var(--background-primary-soft)', background: 'var(--background-paper-subtle)' },
                    }}
                  >
                    <Box sx={{
                      width: 'var(--spacing-40)', height: 'var(--spacing-40)', borderRadius: 'var(--border-radius-10)', flexShrink: 0,
                      background: isSelected ? 'var(--background-primary-main)' : 'var(--background-neutral-soft)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      {isSelected
                        ? <CheckIcon className="font-style-9" sx={{ color: 'var(--text-softer)' }} />
                        : <DescriptionOutlinedIcon className="font-style-9" sx={{ color: 'var(--icon-disabled)' }} />
                      }
                    </Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography className="font-style-7" sx={{ color: isSelected ? 'var(--text-primary-main)' : 'var(--text-primary-soft)' }}>
                        {tmpl.meta.name}
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 'var(--spacing-8)', mt: 'var(--spacing-4)', flexWrap: 'wrap' }}>
                        <Chip className="font-style-8" label={tmpl.meta.geo || 'Global'} size="small" sx={{ height: 'var(--spacing-24)', borderRadius: 'var(--border-radius-pill)', background: 'var(--background-info-subtle)', color: 'var(--text-secondary-main)' }} />
                        <Chip className="font-style-8" label={tmpl.meta.letterCategory || 'General'} size="small" sx={{ height: 'var(--spacing-24)', borderRadius: 'var(--border-radius-pill)', background: 'var(--background-neutral-soft)', color: 'var(--text-neutral-main)' }} />
                        <Chip className="font-style-8" label={`${tmpl.tokens.length} tokens`} size="small" sx={{ height: 'var(--spacing-24)', borderRadius: 'var(--border-radius-pill)', background: 'var(--background-neutral-subtle)', color: 'var(--text-disabled)' }} />
                      </Box>
                    </Box>
                    {isSelected && (
                      <CheckCircleIcon className="font-style-13" sx={{ color: 'var(--text-neutral-main)', flexShrink: 0 }} />
                    )}
                  </Box>
                );
              })}
            </Box>
          )}

          <Divider sx={{ my: "var(--spacing-16)"}} />

          <Box data-testid="offer-calculator-modal__offer-summary" sx={{ background: 'var(--background-paper-subtle)', borderRadius: 'var(--border-radius-10)', padding: 'var(--spacing-16) var(--spacing-20)' }}>
            <Typography className="font-style-6" sx={{ color: 'var(--text-disabled)', textTransform: 'uppercase', letterSpacing: '.05em', mb: 'var(--spacing-8)' }}>Offer Summary</Typography>
            <Grid container spacing={2}>
              {[
                { label: 'Hourly Rate', value: `₱${newHourly.toFixed(2)}`, highlight: true },
                { label: 'Monthly Rate', value: `₱${newMonthly.toLocaleString('en-US', { minimumFractionDigits: 2 })}` },
                { label: 'Gross Monthly', value: `₱${totalGrossMonthly.toLocaleString('en-US', { minimumFractionDigits: 2 })}` },
                { label: 'Location', value: s2Location },
                { label: 'Account', value: s2Account },
                { label: 'Employee Class', value: s2EmployeeClass },
              ].map(row => (
                <Grid size={4} key={row.label}>
                  <Typography className="font-style-5" sx={{ color: 'var(--text-disabled)', mb: 'var(--spacing-2)' }}>{row.label}</Typography>
                  <Typography className={row.highlight ? 'font-style-15' : 'font-style-6'} sx={{ color: row.highlight ? 'var(--text-neutral-main)' : 'var(--text-primary-main)' }}>{row.value}</Typography>
                </Grid>
              ))}
            </Grid>
            <Box sx={{ display: 'flex', gap: 'var(--spacing-8)', mt: 'var(--spacing-12)' }}>
              {s2Wah && <Chip className="font-style-8" label="WAH" size="small" sx={{ height: 'var(--spacing-24)', borderRadius: 'var(--border-radius-pill)', background: 'var(--background-neutral-soft)', color: 'var(--text-neutral-main)' }} />}
              {s2Byod && <Chip className="font-style-8" label="BYOD" size="small" sx={{ height: 'var(--spacing-24)', borderRadius: 'var(--border-radius-pill)', background: 'var(--background-neutral-soft)', color: 'var(--text-neutral-main)' }} />}
              <Chip className="font-style-8" label={candSegment} size="small" sx={{ height: 'var(--spacing-24)', borderRadius: 'var(--border-radius-pill)', background: 'var(--background-info-subtle)', color: 'var(--text-secondary-main)' }} />
            </Box>
          </Box>
        </Box>
      )}
    </IqorModal>
  );
}
