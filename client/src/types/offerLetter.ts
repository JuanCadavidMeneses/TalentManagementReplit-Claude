export type TokenType = 'text' | 'currency' | 'date' | 'multiline';

export type TokenCategory = 'Dates' | 'Job & Company' | 'Compensation' | 'Allowances' | 'Hiring Manager' | 'Other';

export type TokenGroup = 'Core' | 'Recruitment' | 'Global';

export interface TokenDef {
  key: string;
  label: string;
  type: TokenType;
  category: TokenCategory;
  sample?: string;
  format?: string;
  required?: boolean;
  isActive?: boolean;
  group?: TokenGroup;
  description?: string;
}

export type GeoRegion = 'All' | 'USA' | 'CAN' | 'MEX' | 'PAN' | 'COL' | 'TTO' | 'POL' | 'EGY' | 'IND' | 'PHL' | 'AUS' | 'HKG' | (string & {});

export type LetterCategory = 'Employee Letter' | 'Offer Letter' | 'Email Template';
export type LetterSubcategory = 'Legal Offer' | 'Verbal Offer' | 'Change Letter' | 'DA Letter' | 'Welcome Letter' | 'Pre Onboarding Document Request' | 'Legal Offer Email' | 'Verbal Offer Email';

export type LetterType = 'Employee Letter' | 'Offer Letter' | 'Verbal Offer Letter';

export interface TemplateMeta {
  id: string;
  name: string;
  letterType: LetterType;
  letterCategory: LetterCategory;
  subcategory: LetterSubcategory;
  geo: GeoRegion;
  locale: string;
  paper: 'Letter' | 'A4';
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OfferTemplate {
  meta: TemplateMeta;
  html: string;
  tokens: TokenDef[];
  theme?: {
    primaryColor?: string;
    accentColor?: string;
    fontFamily?: string;
    logoBase64?: string;
    footerHtml?: string;
    headerHtml?: string;
    emailSubject?: string;
    emailSignature?: string;
  };
}

export interface TokenValue {
  [key: string]: string | number | undefined;
}

export const DEFAULT_TOKENS: TokenDef[] = [
  // Date Tokens
  { key: 'TODAY', label: 'Today\'s Date', type: 'date', category: 'Dates', format: 'DD-MMM-YYYY', sample: new Date().toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' }) },
  { key: 'JOB_OFFER_TARGET_HIRE_DATE', label: 'Target Hire Date', type: 'date', category: 'Dates', format: 'DD-MMM-YYYY', required: true, sample: '01-Jan-2025' },
  { key: 'NOTICEDATE', label: 'Notice Date', type: 'date', category: 'Dates', format: 'DD-MMM-YYYY', sample: '15-Jan-2025' },
  { key: 'ISSUANCEDATE', label: 'Issuance Date', type: 'date', category: 'Dates', format: 'DD-MMM-YYYY', sample: '15-Jan-2025' },
  { key: 'RELATEDNTE_ISSUEDATE', label: 'Related NTE Issue Date', type: 'date', category: 'Dates', format: 'DD-MMM-YYYY', sample: '10-Jan-2025' },
  { key: 'WRITTENEXPLANATIONRECEIVEDDATE', label: 'Written Explanation Received Date', type: 'date', category: 'Dates', format: 'DD-MMM-YYYY', sample: '12-Jan-2025' },
  { key: 'CLARIFICATORYHEARINGDATE', label: 'Clarificatory Hearing Date', type: 'date', category: 'Dates', format: 'DD-MMM-YYYY', sample: '20-Jan-2025' },
  { key: 'HEARINGDATE', label: 'Hearing Date', type: 'date', category: 'Dates', format: 'DD-MMM-YYYY', sample: '20-Jan-2025' },
  { key: 'DATECOACHED', label: 'Date Coached', type: 'date', category: 'Dates', format: 'DD-MMM-YYYY', sample: '08-Jan-2025' },
  { key: 'EFFECTIVEDATE', label: 'Effective Date', type: 'date', category: 'Dates', format: 'DD-MMM-YYYY', sample: '01-Feb-2025' },
  { key: 'STARTDATE', label: 'Start Date', type: 'date', category: 'Dates', format: 'DD-MMM-YYYY', sample: '15-Jan-2025' },
  { key: 'ENDDATE', label: 'End Date', type: 'date', category: 'Dates', format: 'DD-MMM-YYYY', sample: '31-Dec-2025' },
  { key: 'DEADLINEDATE', label: 'Deadline Date', type: 'date', category: 'Dates', format: 'DD-MMM-YYYY', sample: '28-Jan-2025' },
  { key: 'REVIEWDATE', label: 'Review Date', type: 'date', category: 'Dates', format: 'DD-MMM-YYYY', sample: '01-Mar-2025' },
  { key: 'EXPIRATIONDATE', label: 'Expiration Date', type: 'date', category: 'Dates', format: 'DD-MMM-YYYY', sample: '31-Jan-2025' },
  
  // Job & Company Information
  { key: 'JOB_REQUISITION_LEGAL_ENTITY', label: 'Legal Entity (Company Name)', type: 'text', category: 'Job & Company', required: true, sample: 'iQor Philippines Inc.' },
  { key: 'JOB_OFFER_JOB_TITLE', label: 'Job Title', type: 'text', category: 'Job & Company', required: true, sample: 'Customer Service Representative' },
  
  // Compensation - Base
  { key: 'JOB_OFFER_EMPLOYEE_BASE_SALARY', label: 'Base Salary Amount', type: 'currency', category: 'Compensation', format: 'PHP', required: true, sample: '25000' },
  { key: 'JOB_OFFER_CURRENCY', label: 'Currency', type: 'text', category: 'Compensation', sample: 'PHP' },
  { key: 'JOB_OFFER_PAY_FREQUENCY', label: 'Pay Frequency', type: 'text', category: 'Compensation', sample: 'monthly' },
  
  // Allowances (NTA - Non-Taxable Allowances)
  { key: 'JOB_OFFER_RICE_ALLOWANCE', label: 'Rice Allowance', type: 'currency', category: 'Allowances', format: 'PHP', sample: '1500' },
  { key: 'JOB_OFFER_CLOTHING_ALLOWANCE', label: 'Clothing Allowance', type: 'currency', category: 'Allowances', format: 'PHP', sample: '500' },
  { key: 'JOB_OFFER_DETAIL_LAUNDRY_ALLOWANCE', label: 'Laundry Allowance', type: 'currency', category: 'Allowances', format: 'PHP', sample: '300' },
  { key: 'JOB_OFFER_MEAL_ALLOWANCE', label: 'Meal Allowance', type: 'currency', category: 'Allowances', format: 'PHP', sample: '1000' },
  
  // Requisition Owner (Hiring Manager)
  { key: 'REQUISITION_OWNER', label: 'Hiring Manager Name', type: 'text', category: 'Hiring Manager', sample: 'Maria Santos, HR Director' },
  { key: 'REQUISITION_OWNER_EMAIL', label: 'Hiring Manager Email', type: 'text', category: 'Hiring Manager', sample: 'maria.santos@iqor.com' },
  
  // Candidate Information - Other
  { key: 'CANDIDATE_FULL_NAME', label: 'Candidate Full Name', type: 'text', category: 'Other', required: true, sample: 'John Michael Doe' },
  { key: 'CANDIDATE_PROFILE_FIRST_NAME', label: 'Candidate First Name', type: 'text', category: 'Other', required: true, sample: 'John' },
  { key: 'CANDIDATE_PROFILE_ADDRESS', label: 'Candidate Address', type: 'text', category: 'Other', sample: '123 Main Street' },
  { key: 'CANDIDATE_PROFILE_CITY', label: 'Candidate City', type: 'text', category: 'Other', sample: 'Manila' },
  { key: 'CANDIDATE_PROFILE_STATE', label: 'Candidate State/Province', type: 'text', category: 'Other', sample: 'Metro Manila' },
  { key: 'CANDIDATE_PROFILE_ZIP', label: 'Candidate ZIP/Postal Code', type: 'text', category: 'Other', sample: '1000' },
  
  // Employee Information (for Employee Letters) - Other
  { key: 'EMPLOYEEFULLNAME', label: 'Employee Full Name', type: 'text', category: 'Other', required: true, sample: 'Juan Dela Cruz' },
  { key: 'EMPLOYEEEMAIL', label: 'Employee Email', type: 'text', category: 'Other', sample: 'juan.delacruz@iqor.com' },
  { key: 'EMPLOYEEADDRESSLINE1', label: 'Employee Address Line 1', type: 'text', category: 'Other', sample: '123 Main Street' },
  { key: 'EMPLOYEEADDRESSLINE2', label: 'Employee Address Line 2', type: 'text', category: 'Other', sample: 'Barangay San Antonio' },
  { key: 'EMPLOYEEADDRESSLINE3', label: 'Employee Address Line 3', type: 'text', category: 'Other', sample: 'Makati City' },
  { key: 'EMPLOYEEADDRESSLINE4', label: 'Employee Address Line 4', type: 'text', category: 'Other', sample: 'Metro Manila 1203' },
  
  // Job & Company - Other
  { key: 'JOB_REQUISITION_WORK_LOCATION', label: 'Work Location', type: 'text', category: 'Other', sample: 'Makati City, Philippines' },
  { key: 'DOMAINID', label: 'Domain ID', type: 'text', category: 'Other', sample: 'EMP-2025-001234' },
  
  // Code of Conduct (COC) - Other
  { key: 'COC_NUMBER', label: 'COC Number', type: 'text', category: 'Other', sample: 'COC-2025-0042' },
  { key: 'COC_TITLE', label: 'COC Title', type: 'text', category: 'Other', sample: 'Attendance Policy Violation' },
  { key: 'COC_DESCRIPTION', label: 'COC Description', type: 'multiline', category: 'Other', sample: 'Failure to report to work without prior notice or valid reason.' },
  
  // Legal/Procedural - Other
  { key: 'LABORCODE_ARTICLEORPROVISION', label: 'Labor Code Article/Provision', type: 'text', category: 'Other', sample: 'Article 297 (formerly Article 282)' },
  { key: 'FACTSANDCIRCUMSTANCES', label: 'Facts and Circumstances', type: 'multiline', category: 'Other', sample: 'On January 5, 2025, the employee failed to report to work without prior notice or valid reason.' },
  { key: 'FINDINGS', label: 'Findings', type: 'multiline', category: 'Other', sample: 'After careful review of the evidence presented, the committee finds that the employee violated the company attendance policy.' },
  { key: 'DECISION', label: 'Decision', type: 'multiline', category: 'Other', sample: 'Based on the findings, the committee has decided to issue a written warning to the employee.' },
  
  // Explanation/Hearing Details - Other
  { key: 'EXPLANATIONRECIPIENTNAME', label: 'Explanation Recipient Name', type: 'text', category: 'Other', sample: 'HR Department' },
  { key: 'EXPLANATIONRECIPIENTEMAIL', label: 'Explanation Recipient Email', type: 'text', category: 'Other', sample: 'hr@iqor.com' },
  { key: 'EXPLANATIONDUEINDAYS', label: 'Explanation Due In Days', type: 'text', category: 'Other', sample: '5' },
  { key: 'HEARINGDAYOFWEEK', label: 'Hearing Day of Week', type: 'text', category: 'Other', sample: 'Monday' },
  { key: 'HEARINGTIME', label: 'Hearing Time', type: 'text', category: 'Other', sample: '10:00 AM' },
  { key: 'HEARINGLOCATIONORPLATFORM', label: 'Hearing Location/Platform', type: 'text', category: 'Other', sample: 'Conference Room A / Microsoft Teams' },
  
  // Signatory - Other
  { key: 'SIGNATORYNAME', label: 'Signatory Name', type: 'text', category: 'Other', sample: 'Maria Santos' },
  { key: 'SIGNATORYJOBTITLE', label: 'Signatory Job Title', type: 'text', category: 'Other', sample: 'HR Director' },
  
  // Disciplinary Action - Other
  { key: 'DA_TYPE', label: 'Disciplinary Action Type', type: 'text', category: 'Other', sample: 'Written Warning' },
  
  // Supervisor/Coach Information - Other
  { key: 'SUPERVISORNAME', label: 'Supervisor Name', type: 'text', category: 'Other', sample: 'Roberto Cruz' },
  { key: 'COACHNAME', label: 'Coach Name', type: 'text', category: 'Other', sample: 'Ana Garcia' },
  
  // Coaching Session Details - Other
  { key: 'SESSIONTYPE', label: 'Session Type', type: 'text', category: 'Other', sample: 'Performance Coaching' },
  { key: 'SUBJECTDETAIL', label: 'Subject Detail', type: 'text', category: 'Other', sample: 'Call Handling Time Improvement' },
  { key: 'CATEGORY', label: 'Category', type: 'text', category: 'Other', sample: 'Performance' },
  { key: 'INCIDENT', label: 'Incident', type: 'multiline', category: 'Other', sample: 'Average handle time exceeded target by 45 seconds over the past two weeks.' },
  { key: 'PREVIOUSACTIONTAKEN', label: 'Previous Action Taken', type: 'multiline', category: 'Other', sample: 'Verbal coaching provided on December 15, 2024.' },
  { key: 'COMPANYEXPECTATIONS', label: 'Company Expectations', type: 'multiline', category: 'Other', sample: 'Maintain average handle time within 6 minutes while ensuring customer satisfaction.' },
  { key: 'NEXTSTEPS', label: 'Next Steps', type: 'multiline', category: 'Other', sample: 'Employee will attend call efficiency training and follow-up coaching in two weeks.' },
  { key: 'COMMENTS', label: 'Comments', type: 'multiline', category: 'Other', sample: 'Employee acknowledged the feedback and committed to improvement.' },
  { key: 'COACHINGDURATIONMINUTES', label: 'Coaching Duration (Minutes)', type: 'text', category: 'Other', sample: '30' },
  { key: 'COACHORSUPERVISORCOMMENT', label: 'Coach/Supervisor Comment', type: 'multiline', category: 'Other', sample: 'Employee showed positive attitude during the session and asked clarifying questions.' },
  { key: 'EMPLOYEECOMMENTS', label: 'Employee Comments', type: 'multiline', category: 'Other', sample: 'I understand the feedback and will work on improving my call handling efficiency.' },
  { key: 'EMPLOYEEACKNOWLEDGED', label: 'Employee Acknowledged', type: 'text', category: 'Other', sample: 'Yes' },
];
