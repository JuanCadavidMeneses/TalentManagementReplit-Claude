import { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  TextField,
  Select,
  MenuItem,
  Radio,
  RadioGroup,
  FormControlLabel,
  FormControl,
  Checkbox,
} from '@mui/material';
import { IqorCheckbox } from '@/components/IqorCheckbox';
import { LetterTemplateApi } from '../../../services/offerLetterStorage';
import type { LetterTemplate } from '../../admin/offerLetterTypes';
import { Candidate, SalaryData } from '../../../types/candidate';
import ApprovalBorderFilledUrl from '@/assets/icons/ApprovalBorderFilled.svg?url';
import GenerateLetterBorderFilledUrl from '@/assets/icons/GenerateLetterBorderFilled.svg?url';
import { formFieldSx, formSelectSx, formSelectProps, formRadioSx, formRadioLabelSx, FormFieldLabel } from '@/styles/shared';
import { IqorModal, IqorPrimaryButton, IqorSecondaryButton } from '@/components/iqorDialog';
import SingleDatePicker from '@/components/SingleDatePicker';

interface CreateLegalOfferModalProps {
  open: boolean;
  onClose: () => void;
  selectedCandidates: Candidate[];
  onGenerate: (salaryData: SalaryData, templateId: string) => void;
}

interface Approver {
  id: string;
  name: string;
  role: string;
  email: string;
}

const APPROVERS_LIST: Approver[] = [
  { id: 'approver-1', name: 'Sarah Johnson', role: 'HR Manager', email: 'sarah.johnson@company.com' },
  { id: 'approver-2', name: 'Michael Chen', role: 'Department Head', email: 'michael.chen@company.com' },
];

export function CreateLegalOfferModal({
  open,
  onClose,
  selectedCandidates,
  onGenerate,
}: CreateLegalOfferModalProps) {
  const [templates, setTemplates] = useState<LetterTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [payrollFrequency, setPayrollFrequency] = useState('');
  const [targetedSalary, setTargetedSalary] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [targetHireDate, setTargetHireDate] = useState('');
  const [isRehire, setIsRehire] = useState('no');
  const [selectedApprovers, setSelectedApprovers] = useState<string[]>([]);

  useEffect(() => {
    if (open) {
      loadTemplates();
      // Auto-populate fields from first selected candidate
      if (selectedCandidates.length > 0) {
        const candidate = selectedCandidates[0];
        setTargetedSalary(candidate.salaryData?.targetedSalary?.toString() || '32000');
        setJobTitle('Customer Service Representative');
        setTargetHireDate(candidate.targetHireDate || '');
      }
      // Pre-select both default approvers
      setSelectedApprovers(['approver-1', 'approver-2']);
    }
  }, [open, selectedCandidates]);

  const loadTemplates = async () => {
    const allTemplates = await LetterTemplateApi.getAll();
    const legalOfferTemplates = allTemplates.filter(
      (t) => t.status === 'Active' && t.letterType === 'Legal Offer'
    );
    setTemplates(legalOfferTemplates);
  };

  const handleGenerate = () => {
    const now = new Date().toISOString();
    const salary = parseFloat(targetedSalary);

    const salaryData: SalaryData = {
      hourlyRate: 0,
      dailyRate: 0,
      monthlyRate: 0,
      yearlyRate: 0,
      workLocation: '',
      account: '',
      employeeClass: '',
      marketSegment: '',
      workAtHome: false,
      byod: false,
      generatedAt: now,
      payrollFrequency,
      targetedSalary: salary,
      jobTitle,
      targetHireDate,
      isRehire: isRehire === 'yes',
      approvers: selectedApprovers,
    };

    onGenerate(salaryData, selectedTemplateId);
    handleClose();
  };

  const handleClose = () => {
    setSelectedTemplateId('');
    setPayrollFrequency('');
    setTargetedSalary('');
    setJobTitle('');
    setTargetHireDate('');
    setIsRehire('no');
    setSelectedApprovers([]);
    onClose();
  };

  const handleToggleApprover = (approverId: string) => {
    setSelectedApprovers((prev) =>
      prev.includes(approverId) ? prev.filter((id) => id !== approverId) : [...prev, approverId]
    );
  };

  const isFormValid =
    selectedTemplateId &&
    payrollFrequency &&
    targetedSalary &&
    jobTitle &&
    targetHireDate &&
    selectedApprovers.length > 0;

  return (
    <IqorModal
      testId="create-legal-offer-modal__modal"
      open={open}
      onClose={handleClose}
      maxWidth="md"
      fullWidth
      title={`Create Legal Offer - ${selectedCandidates.length} candidate${selectedCandidates.length !== 1 ? 's' : ''}`}
      subtitle={selectedCandidates.map((c) => c.fullName).join(', ')}
      iconUrl={GenerateLetterBorderFilledUrl}
      bodySx={{ maxHeight: '70vh' }}
      actions={
        <>
          <IqorSecondaryButton data-testid="create-legal-offer-modal__cancel-button" onClick={handleClose}>Cancel</IqorSecondaryButton>
          <IqorPrimaryButton data-testid="create-legal-offer-modal__generate-button" onClick={handleGenerate} disabled={!isFormValid}>
            Generate Legal Offer
          </IqorPrimaryButton>
        </>
      }
    >
      <Typography
        className="font-style-12"
        sx={{
          color: 'var(--text-primary-main)',
          marginBottom: 'var(--spacing-16)',
          textAlign: 'center',
        }}
      >
        Enter the basic information for this offer
      </Typography>

        {/* Offer Template */}
        <Box sx={{ marginBottom: 'var(--spacing-4)' }}>
          <FormFieldLabel text="Letter Template" required />
          <Select
            data-testid="create-legal-offer-modal__template-select"
            fullWidth
            value={selectedTemplateId}
            onChange={(e) => setSelectedTemplateId(e.target.value)}
            displayEmpty
            sx={formSelectSx}
            IconComponent={formSelectProps.IconComponent}
            MenuProps={formSelectProps.MenuProps}
          >
            <MenuItem data-testid="create-legal-offer-modal__template-option-empty" value="" disabled>
              Select template
            </MenuItem>
            {templates.map((template) => (
              <MenuItem data-testid={`create-legal-offer-modal__template-option-${template.id}`} key={template.id} value={template.id}>
                {template.name}
              </MenuItem>
            ))}
          </Select>
        </Box>

        {/* Two Column Layout */}
        <Box sx={{ display: 'flex', gap: 'var(--spacing-4)', marginBottom: 'var(--spacing-4)' }}>
          {/* Payroll Pay Frequency */}
          <Box sx={{ flex: 1 }}>
            <FormFieldLabel text="Payroll Pay Frequency" />
            <Select
              data-testid="create-legal-offer-modal__payroll-frequency-select"
              fullWidth
              value={payrollFrequency}
              onChange={(e) => setPayrollFrequency(e.target.value)}
              displayEmpty
              sx={formSelectSx}
              IconComponent={formSelectProps.IconComponent}
              MenuProps={formSelectProps.MenuProps}
            >
              <MenuItem data-testid="create-legal-offer-modal__payroll-frequency-option-empty" value="" disabled>
                Select frequency
              </MenuItem>
              <MenuItem data-testid="create-legal-offer-modal__payroll-frequency-option-weekly" value="Weekly">Weekly</MenuItem>
              <MenuItem data-testid="create-legal-offer-modal__payroll-frequency-option-bi-weekly" value="Bi-weekly">Bi-weekly</MenuItem>
              <MenuItem data-testid="create-legal-offer-modal__payroll-frequency-option-semi-monthly" value="Semi-monthly">Semi-monthly</MenuItem>
              <MenuItem data-testid="create-legal-offer-modal__payroll-frequency-option-monthly" value="Monthly">Monthly</MenuItem>
            </Select>
          </Box>

          {/* Targeted Salary */}
          <Box sx={{ flex: 1 }}>
            <FormFieldLabel text="Targeted Salary (Auto Populated)" />
            <TextField
              data-testid="create-legal-offer-modal__targeted-salary-input"
              fullWidth
              type="number"
              value={targetedSalary}
              onChange={(e) => setTargetedSalary(e.target.value)}
              placeholder="32000"
              sx={formFieldSx}
            />
          </Box>
        </Box>

        {/* Two Column Layout */}
        <Box sx={{ display: 'flex', gap: 'var(--spacing-4)', marginBottom: 'var(--spacing-4)' }}>
          {/* Job Title */}
          <Box sx={{ flex: 1 }}>
            <FormFieldLabel text="Job Title (Auto Populated)" />
            <TextField
              data-testid="create-legal-offer-modal__job-title-input"
              fullWidth
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="Customer Service Representative"
              sx={formFieldSx}
            />
          </Box>

          {/* Target Hire Date */}
          <Box data-testid="create-legal-offer-modal__target-hire-date-wrapper" sx={{ flex: 1 }}>
            <FormFieldLabel text="Target Hire Date" />
            <SingleDatePicker
              variant="input"
              value={targetHireDate}
              onChange={setTargetHireDate}
            />
          </Box>
        </Box>

        {/* Is Rehire */}
        <Box sx={{ marginBottom: 'var(--spacing-8)' }}>
          <FormFieldLabel text="Is applicant(s) Rehire?" />
          <FormControl>
            <RadioGroup data-testid="create-legal-offer-modal__rehire-radio-group" row value={isRehire} onChange={(e) => setIsRehire(e.target.value)}>
              <FormControlLabel
                value="no"
                control={<Radio data-testid="create-legal-offer-modal__rehire-radio-no" sx={formRadioSx} />}
                label="No"
                sx={formRadioLabelSx}
              />
              <FormControlLabel
                value="yes"
                control={<Radio data-testid="create-legal-offer-modal__rehire-radio-yes" sx={formRadioSx} />}
                label="Yes"
                sx={formRadioLabelSx}
              />
            </RadioGroup>
          </FormControl>
        </Box>

        {/* Approvers Section */}
        <Box
          sx={{
            borderTop: 'var(--stroke-1) solid var(--border-neutral-soft)',
            paddingTop: 'var(--spacing-8)',
          }}
        >
          <Typography
            className="font-style-12"
            sx={{
              color: 'var(--text-primary-main)',
              marginBottom: 'var(--spacing-2)',
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--spacing-8)',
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
                backgroundColor: 'var(--background-neutral-hard)',
                mask: `url("${ApprovalBorderFilledUrl}") no-repeat center`,
                maskSize: 'contain',
                WebkitMask: `url("${ApprovalBorderFilledUrl}") no-repeat center`,
                WebkitMaskSize: 'contain',
              }}
            />
            Select Approvers *
          </Typography>
          <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', marginBottom: 'var(--spacing-4)' }}>
            Select one or more approvers who will review this offer before it's sent to the candidate
          </Typography>

          {/* Approvers List */}
          <Box
            data-testid="create-legal-offer-modal__approvers-list"
            sx={{
              border: 'var(--stroke-1) solid var(--border-neutral-soft)',
              borderRadius: 'var(--border-radius-8)',
              maxHeight: 'calc(var(--spacing-8) * 10)',
              overflowY: 'auto',
            }}
          >
            {APPROVERS_LIST.map((approver) => (
              <Box
                data-testid={`create-legal-offer-modal__approver-item-${approver.id}`}
                key={approver.id}
                sx={{
                  padding: 'var(--spacing-4)',
                  borderBottom: 'var(--stroke-1) solid var(--border-neutral-subtle)',
                  '&:last-child': {
                    borderBottom: 'none',
                  },
                  '&:hover': {
                    backgroundColor: 'var(--background-neutral-subtle)',
                  },
                  cursor: 'pointer',
                }}
                onClick={() => handleToggleApprover(approver.id)}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
                  <IqorCheckbox data-testid={`create-legal-offer-modal__approver-checkbox-${approver.id}`} checked={selectedApprovers.includes(approver.id)} />
                  <Box sx={{ flex: 1 }}>
                    <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)' }}>
                      {approver.name}
                    </Typography>
                    <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>
                      {approver.role} • {approver.email}
                    </Typography>
                  </Box>
                </Box>
              </Box>
            ))}
          </Box>

          {/* Selected Count */}
          {selectedApprovers.length > 0 && (
            <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)', marginTop: 'var(--spacing-4)' }}>
              {selectedApprovers.length} approver{selectedApprovers.length !== 1 ? 's' : ''} selected
            </Typography>
          )}
        </Box>
    </IqorModal>
  );
}
