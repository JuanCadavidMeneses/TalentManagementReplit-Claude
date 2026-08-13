import { useState, useEffect } from 'react';
import { Box, Typography } from '@mui/material';
import { Candidate, SalaryData } from '../../../types/candidate';
import { OfferTemplate, TokenValue } from '../../../types/offerLetter';
import { OfferLetterStorage, LetterTemplateApi, letterTemplateToOfferTemplate } from '../../../services/offerLetterStorage';
import { replaceTokens, processConditionalBlocks, stripTokenHighlighting } from '../../../utils/tokenEngine';
import { exportToPDF } from '../../../utils/exportUtils';
import DOMPurify from 'dompurify';
import ChevronLeftBorderFilledUrl from '@/assets/icons/ChevronLeftBorderFilled.svg?url';
import DownloadBorderFilledUrl from '@/assets/icons/DownloadBorderFilled.svg?url';
import GenerateLetterBorderFilledUrl from '@/assets/icons/GenerateLetterBorderFilled.svg?url';
import SaveBorderFilledUrl from '@/assets/icons/SaveBorderFilled.svg?url';
import {
  IqorModal,
  IqorOutlinedDangerButton,
  IqorPrimaryButton,
  IqorSecondaryButton,
} from '@/components/iqorDialog';

interface VerbalOfferPreviewModalProps {
  open: boolean;
  onClose: () => void;
  candidates: Candidate[];
  salaryData: SalaryData;
  templateId: string;
  onSave: (template: OfferTemplate | null, generateHtmlForCandidate: (candidate: Candidate) => string) => void;
  onGoBack?: () => void;
  offerType?: 'Verbal' | 'Legal';
}

export function VerbalOfferPreviewModal({
  open,
  onClose,
  candidates,
  salaryData,
  templateId,
  onSave,
  onGoBack,
  offerType = 'Verbal',
}: VerbalOfferPreviewModalProps) {
  const [template, setTemplate] = useState<OfferTemplate | null>(null);
  const candidate = candidates[0] || null;

  useEffect(() => {
    const loadTemplate = async () => {
      if (templateId.startsWith('lt-')) {
        const letterTemplate = await LetterTemplateApi.getById(templateId);
        setTemplate(letterTemplate ? letterTemplateToOfferTemplate(letterTemplate) : null);
        return;
      }
      const loaded = await OfferLetterStorage.getById(templateId);
      setTemplate(loaded || null);
    };
    if (templateId) {
      loadTemplate();
    }
  }, [templateId]);

  const generateTokenValuesForCandidate = (candidateToGenerate: Candidate | null): TokenValue => {
    if (!template || !candidateToGenerate) return {};

    const values: TokenValue = {};

    const today = new Date();
    const formattedToday = today.toLocaleDateString('en-US', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const nameParts = candidateToGenerate.fullName.split(' ');
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';

    const locationParts = candidateToGenerate.workLocation.split(', ');
    const city = locationParts[0] || candidateToGenerate.workLocation;
    const country = locationParts[1] || '';

    const geoMap: { [key: string]: string } = {
      'Davao, PHL': 'PHL',
      'Manila, PHL': 'PHL',
      'Cebu, PHL': 'PHL',
      'USA': 'USA',
      'Canada': 'CAND',
      'Mexico': 'MEX',
      'Panama': 'PAN',
      'Colombia': 'COL',
      'Trinidad': 'TTO',
      'Poland': 'POL',
      'Egypt': 'EGY',
      'India': 'IND',
      'Australia': 'AUS',
    };

    const geo = geoMap[candidateToGenerate.workLocation] || 'PHL';

    const legalEntityMap: { [key: string]: string } = {
      'PHL': 'iQor Philippines Inc.',
      'USA': 'iQor US Inc.',
      'CAND': 'iQor Canada Inc.',
      'MEX': 'iQor Mexico S. de R.L. de C.V.',
      'PAN': 'iQor Panama S.A.',
      'COL': 'iQor Colombia S.A.S.',
      'TTO': 'iQor Trinidad Ltd.',
      'POL': 'iQor Poland Sp. z o.o.',
      'EGY': 'iQor Egypt LLC',
      'IND': 'iQor India Private Limited',
      'AUS': 'iQor Australia Pty Ltd',
    };

    const legalEntity = legalEntityMap[geo] || legalEntityMap['PHL'];

    const currencyMap: { [key: string]: string } = {
      'PHL': 'PHP',
      'USA': 'USD',
      'CAND': 'CAD',
      'MEX': 'MXN',
      'PAN': 'USD',
      'COL': 'COP',
      'TTO': 'TTD',
      'POL': 'PLN',
      'EGY': 'EGP',
      'IND': 'INR',
      'AUS': 'AUD',
    };

    const currency = currencyMap[geo] || 'PHP';

    values['TODAY'] = formattedToday;
    values['JOB_OFFER_TARGET_HIRE_DATE'] = salaryData.targetHireDate || candidateToGenerate.targetHireDate;
    values['CANDIDATE_FULL_NAME'] = candidateToGenerate.fullName;
    values['CANDIDATE_PROFILE_FIRST_NAME'] = firstName;
    values['CANDIDATE_PROFILE_LAST_NAME'] = lastName;
    values['CANDIDATE_PROFILE_ADDRESS'] = candidateToGenerate.email;
    values['CANDIDATE_PROFILE_CITY'] = city;
    values['CANDIDATE_PROFILE_STATE'] = country;
    values['CANDIDATE_PROFILE_ZIP'] = '';
    values['CANDIDATE_EMAIL'] = candidateToGenerate.email;
    values['CANDIDATE_PHONE'] = candidateToGenerate.phone;
    values['CANDIDATE_ID'] = candidateToGenerate.candidateId;
    
    values['JOB_REQUISITION_LEGAL_ENTITY'] = legalEntity;
    values['JOB_OFFER_JOB_TITLE'] = salaryData.jobTitle || salaryData.account || 'Customer Service Representative';
    values['JOB_REQUISITION_WORK_LOCATION'] = salaryData.workLocation || candidateToGenerate.workLocation;
    values['JOB_REQUISITION_ID'] = candidateToGenerate.requisitionId;
    values['APPLICATION_ID'] = candidateToGenerate.applicationId;
    values['APPLICATION_DATE'] = candidateToGenerate.applicationDate;

    const baseSalary =
      salaryData.monthlyRate || salaryData.targetedSalary || 0;
    values['JOB_OFFER_EMPLOYEE_BASE_SALARY'] = baseSalary.toFixed(2);
    values['JOB_OFFER_HOURLY_RATE'] = salaryData.hourlyRate.toFixed(2);
    values['JOB_OFFER_DAILY_RATE'] = salaryData.dailyRate.toFixed(2);
    values['JOB_OFFER_YEARLY_RATE'] = salaryData.yearlyRate.toFixed(2);
    values['JOB_OFFER_CURRENCY'] = currency;
    values['JOB_OFFER_PAY_FREQUENCY'] = salaryData.payrollFrequency || 'monthly';
    
    values['JOB_OFFER_ACCOUNT'] = salaryData.account;
    values['JOB_OFFER_EMPLOYEE_CLASS'] = salaryData.employeeClass;
    values['JOB_OFFER_MARKET_SEGMENT'] = salaryData.marketSegment;
    values['JOB_OFFER_WORK_AT_HOME'] = salaryData.workAtHome ? 'Yes' : 'No';
    values['JOB_OFFER_BYOD'] = salaryData.byod ? 'Yes' : 'No';

    const hourlyRate = salaryData.hourlyRate;
    const riceAllowanceHourly = 13.33;
    const clothingAllowanceHourly = 3.33;
    const laundryAllowanceHourly = 2.0;
    const mealAllowanceHourly = 6.33;

    values['JOB_OFFER_RICE_ALLOWANCE'] = (riceAllowanceHourly * 8 * 22).toFixed(2);
    values['JOB_OFFER_CLOTHING_ALLOWANCE'] = (clothingAllowanceHourly * 8 * 22).toFixed(2);
    values['JOB_OFFER_DETAIL_LAUNDRY_ALLOWANCE'] = (laundryAllowanceHourly * 8 * 22).toFixed(2);
    values['JOB_OFFER_MEAL_ALLOWANCE'] = (mealAllowanceHourly * 8 * 22).toFixed(2);

    values['EMPLOYEEFULLNAME'] = candidateToGenerate.fullName;
    values['EMPLOYEEEMAIL'] = candidateToGenerate.email;
    values['DOMAINID'] = candidateToGenerate.candidateId;

    values['REQUISITION_OWNER'] = candidateToGenerate.requisitionOwner;
    values['REQUISITION_OWNER_EMAIL'] = 'kristajoy.calma@iqor.com';
    values['HIRING_MANAGER'] = candidateToGenerate.hiringManager;
    values['CLIENT'] = candidateToGenerate.client;

    template.tokens.forEach((token) => {
      if (!values[token.key]) {
        values[token.key] = token.sample ?? '';
      }
    });

    return values;
  };

  const generateHtmlForCandidate = (candidateToGenerate: Candidate): string => {
    if (!template) return '';

    const tokenValues = generateTokenValuesForCandidate(candidateToGenerate);
    
    const strippedBody = stripTokenHighlighting(template.html);
    const strippedHeader = stripTokenHighlighting(template.theme?.headerHtml || '');
    const strippedFooter = stripTokenHighlighting(template.theme?.footerHtml || '');

    let headerHtml = replaceTokens(strippedHeader, tokenValues, template.tokens, template.meta.locale);
    let bodyHtml = replaceTokens(strippedBody, tokenValues, template.tokens, template.meta.locale);
    let footerHtml = replaceTokens(strippedFooter, tokenValues, template.tokens, template.meta.locale);

    bodyHtml = processConditionalBlocks(bodyHtml, tokenValues);
    headerHtml = processConditionalBlocks(headerHtml, tokenValues);
    footerHtml = processConditionalBlocks(footerHtml, tokenValues);

    const fontFamily = template.theme?.fontFamily?.trim() || 'var(--font-family)';

    const fullHTML = `
      <div style="font-family: ${fontFamily}; font-size: var(--font-size-5); font-weight: var(--font-weight-regular); line-height: var(--line-height-default); color: var(--text-primary-main); padding: var(--spacing-4);">
        ${headerHtml ? `<div style="margin-bottom: var(--spacing-4); padding-bottom: var(--spacing-2); border-bottom: var(--stroke-1) solid var(--border-neutral-soft);">${headerHtml}</div>` : ''}
        <div style="margin: var(--spacing-4) 0;">${bodyHtml}</div>
        ${footerHtml ? `<div style="margin-top: var(--spacing-10); padding-top: var(--spacing-2); border-top: var(--stroke-1) solid var(--border-neutral-soft); font-size: var(--font-size-4); color: var(--text-neutral-main);">${footerHtml}</div>` : ''}
      </div>
    `;

    return DOMPurify.sanitize(fullHTML);
  };

  const generatePreview = (): string => {
    if (!template) {
      return '<p style="color: var(--text-error-main); padding: var(--spacing-4);">No enabled Offer Letter template found. Please create and enable a template in Letter Template Management.</p>';
    }
    if (!candidate) {
      return '<p style="color: var(--text-error-main); padding: var(--spacing-4);">No candidate selected. Please select a candidate first.</p>';
    }

    return generateHtmlForCandidate(candidate);
  };

  const handleSave = () => {
    if (!candidate) return;
    const preGeneratedHtml = template ? generateHtmlForCandidate(candidate) : '';
    const generateFn = (_candidateToGenerate: Candidate): string => preGeneratedHtml;
    onSave(template, generateFn);
    onClose();
  };

  const handleDownloadPDF = () => {
    if (!template || !candidate) return;
    
    const tokenValues = generateTokenValuesForCandidate(candidate);
    exportToPDF(template, tokenValues);
  };

  return (
    <IqorModal
      testId="verbal-offer-preview-modal__modal"
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      title={`${offerType} Offer Preview — ${candidates.length} candidate${candidates.length > 1 ? 's' : ''}`}
      subtitle={candidates.map((c) => c.fullName.split(' ')[0]).join(', ')}
      iconUrl={GenerateLetterBorderFilledUrl}
      noBodyPadding
      bodySx={{ backgroundColor: 'var(--background-neutral-subtle)', maxHeight: '75vh' }}
      actionsJustify={onGoBack ? 'space-between' : 'flex-end'}
      actions={
        <>
          {onGoBack && (
            <IqorSecondaryButton
              data-testid="verbal-offer-preview-modal__go-back-button"
              onClick={onGoBack}
              startIcon={<Box
                component="span"
                sx={{
                  display: 'inline-block',
                  width: 'var(--spacing-16)',
                  height: 'var(--spacing-16)',
                  minWidth: 'var(--spacing-16)',
                  minHeight: 'var(--spacing-16)',
                  flexShrink: 0,
                  backgroundColor: 'currentColor',
                  mask: `url("${ChevronLeftBorderFilledUrl}") no-repeat center`,
                  maskSize: 'contain',
                  WebkitMask: `url("${ChevronLeftBorderFilledUrl}") no-repeat center`,
                  WebkitMaskSize: 'contain',
                }}
              />}
            >
              Go Back
            </IqorSecondaryButton>
          )}
          <Box sx={{ display: 'flex', gap: 'var(--spacing-8)' }}>
            <IqorSecondaryButton data-testid="verbal-offer-preview-modal__close-button" onClick={onClose}>Close Preview</IqorSecondaryButton>
            <IqorOutlinedDangerButton
              data-testid="verbal-offer-preview-modal__download-pdf-button"
              onClick={handleDownloadPDF}
              disabled={!template}
              startIcon={<Box
                component="span"
                sx={{
                  display: 'inline-block',
                  width: 'var(--spacing-16)',
                  height: 'var(--spacing-16)',
                  minWidth: 'var(--spacing-16)',
                  minHeight: 'var(--spacing-16)',
                  flexShrink: 0,
                  backgroundColor: 'currentColor',
                  mask: `url("${DownloadBorderFilledUrl}") no-repeat center`,
                  maskSize: 'contain',
                  WebkitMask: `url("${DownloadBorderFilledUrl}") no-repeat center`,
                  WebkitMaskSize: 'contain',
                }}
              />}
            >
              Download PDF
            </IqorOutlinedDangerButton>
            <IqorPrimaryButton
              data-testid="verbal-offer-preview-modal__save-button"
              onClick={handleSave}
              disabled={!template}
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
                  mask: `url("${SaveBorderFilledUrl}") no-repeat center`,
                  maskSize: 'contain',
                  WebkitMask: `url("${SaveBorderFilledUrl}") no-repeat center`,
                  WebkitMaskSize: 'contain',
                }}
              />}
            >
              Generate Letter
            </IqorPrimaryButton>
          </Box>
        </>
      }
    >
      <Box data-testid="verbal-offer-preview-modal__body" sx={{ p: 0 }}>
        {candidates.length > 1 && (
          <Box
            data-testid="verbal-offer-preview-modal__multi-candidate-note"
            sx={{
              margin: 'var(--spacing-4)',
              marginBottom: 'var(--spacing-4)',
              padding: 'var(--spacing-4)',
              backgroundColor: 'var(--background-info-subtle)',
              border: 'var(--stroke-1) solid var(--border-secondary-soft)',
              borderRadius: 'var(--border-radius-8)',
            }}
          >
            <Typography className="font-style-9"
              sx={{
                color: 'var(--text-secondary-hard)',
                lineHeight: 'var(--line-height-default)',
              }}
            >
              <strong>Note:</strong> This preview shows the offer for {candidate.fullName}. When you save, a personalized offer letter will be generated for each of the {candidates.length} selected candidates using their individual information.
            </Typography>
          </Box>
        )}
        <Box
          data-testid="verbal-offer-preview-modal__preview-container"
          sx={{
            minHeight: '60vh',
            maxHeight: '70vh',
            overflow: 'auto',
            backgroundColor: 'var(--background-paper-main)',
            margin: 'var(--spacing-4)',
            marginTop: candidates.length > 1 ? 'var(--spacing-4)' : 'var(--spacing-4)',
            borderRadius: 'var(--border-radius-8)',
            border: 'var(--stroke-1) solid var(--border-neutral-soft)',
          }}
        >
          <div data-testid="verbal-offer-preview-modal__preview-html" dangerouslySetInnerHTML={{ __html: generatePreview() }} />
        </Box>
      </Box>
    </IqorModal>
  );
}
