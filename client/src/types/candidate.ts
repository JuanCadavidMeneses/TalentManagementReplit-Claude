export type CandidateStatus =
  | "Prescreening"
  | "Preoffer Docs"
  | "Verbal Offer"
  | "Recruiter Interview"
  | "Manager Interview"
  | "Offer (Legal)"
  | "PreOnboarding"
  | "Background Check"
  | "PreHire Validation"
  | "Ready for Hire"
  | "New Hire"
  | "Rejected / Withdraw";

export type CandidateType = "Internal" | "External";
export type HireType = "New Hire" | "Rehire";

export type RejectionCategory =
  | "Compensation"
  | "Position Filled"
  | "Candidate Withdrew"
  | "Failed Background Check"
  | "No Show"
  | "Not Qualified"
  | "Better Opportunity"
  | "Other";

export type TimelineEventType =
  | "status_change"
  | "field_edit"
  | "note_added"
  | "document_uploaded"
  | "offer_sent"
  | "rejection"
  | "withdrawal";

export interface CandidateTimelineEvent {
  id: string;
  candidateId: string;
  eventType: TimelineEventType;
  fromValue?: string;
  toValue?: string;
  fieldName?: string;
  notes?: string;
  performedBy: string;
  performedByRole?: string;
  createdAt: string;
}

export type SubStatus =
  | "Pending review"
  | "In progress"
  | "Completed"
  | "No show"
  | "Disqualified"
  | "Pending documents"
  | "Documents sent"
  | "Documents received"
  | "Incomplete"
  | "Verbal offer pending"
  | "Verbal offer extended"
  | "Verbal offer accepted"
  | "Verbal offer declined"
  | "Offer pending"
  | "Offer sent"
  | "Offer rejected"
  | "Offer accepted"
  | "Pending start"
  | "Onboarding initiated"
  | "Forms completed"
  | "Pending signature"
  | "Pending submission"
  | "Submitted"
  | "In review"
  | "Failed"
  | "Dispute filed"
  | "Pending validation"
  | "Docs under review"
  | "Validated"
  | "Rejected"
  | "Cleared for hire"
  | "Start date confirmed"
  | "Pending start date"
  | "On hold"
  | "Hired"
  | "No show day 1"
  | "Rescinded"
  | "Candidate withdrew"
  | "Req. closed"
  | "Failed assessment"
  | "Background failed"
  | "No show – multiple"
  | "Application received"
  | "Under review"
  | "Screened – passed"
  | "Screened – failed"
  | "Interview scheduled"
  | "Interview completed"
  | "Pending feedback"
  | "Interview passed"
  | "Interview failed"
  | "Recruiter Interview"
  | "Manager Interview"
  | "Prescreen"
  | "Preoffer Docs"
  | "New Offer"
  | "Offer Sent for Approval"
  | "Background Check"
  | "PreHire Validation"
  | "PreHire Validation Completed"
  | "New Hire"
  // Reference-table lifecycle vocabulary (Agent/Hourly + Salaried Exempt)
  | "Apply / Prescreening"
  | "In Review"
  | "Candidate Rejected / Dispositioned"
  | "Preoffer docs"
  | "Documents Completed"
  | "Documents In Review"
  | "Verbal offer"
  | "Verbal offer rejected"
  | "Offer (Legal)"
  | "PreOnboarding"
  | "Onboarding started"
  | "Documents pending"
  | "Onboarding Completed"
  | "Background check"
  | "Background started"
  | "Background complete"
  | "Background passed"
  | "Background Incompleted"
  | "PreHire validation"
  | "Validation started"
  | "Validation complete"
  | "Validation rejected"
  | "Ready for hire"
  | "Candidate withdrawn"
  | "Recruiter interview"
  | "Manager interview"
  | "Hire"
  | "Cleared"
  | "N/A";

// Agent / Hourly lifecycle (offer-docs flow). Each bucket's first sub-status is
// the bucket's own default; "Candidate Rejected / Dispositioned" is available in
// every bucket. Source of truth: attached_assets reference table.
export const AGENT_SUBSTATUS_MAP: Record<string, SubStatus[]> = {
  "Prescreening": ["Apply / Prescreening", "In Review", "Candidate Rejected / Dispositioned"],
  "Preoffer Docs": ["Preoffer docs", "Documents Completed", "Documents In Review", "Candidate Rejected / Dispositioned"],
  "Verbal Offer": ["Verbal offer", "Verbal offer extended", "Verbal offer accepted", "Verbal offer rejected", "Candidate Rejected / Dispositioned"],
  "Offer (Legal)": ["Offer (Legal)", "Offer sent", "Offer accepted", "Offer rejected", "Candidate Rejected / Dispositioned"],
  "PreOnboarding": ["PreOnboarding", "Onboarding initiated", "Onboarding started", "Documents pending", "Onboarding Completed", "Candidate Rejected / Dispositioned"],
  "Background Check": ["Background check", "Background started", "Background complete", "Background passed", "Background failed", "Background Incompleted", "Candidate Rejected / Dispositioned"],
  "PreHire Validation": ["PreHire validation", "Validation started", "Validation complete", "Validation rejected", "Candidate Rejected / Dispositioned"],
  "Ready for Hire": ["Ready for hire", "Candidate Rejected / Dispositioned"],
  "New Hire": ["Hired", "No show day 1", "Candidate Rejected / Dispositioned"],
  "Rejected / Withdraw": ["Candidate withdrawn", "Candidate Rejected / Dispositioned"],
};

// Salaried Exempt lifecycle (interview flow). Source of truth: reference table.
export const EXEMPT_SUBSTATUS_MAP: Record<string, SubStatus[]> = {
  "Prescreening": ["Apply / Prescreening", "In Review", "Candidate Rejected / Dispositioned"],
  "Recruiter Interview": ["Recruiter interview", "Interview scheduled", "Interview passed", "Interview failed", "Candidate Rejected / Dispositioned"],
  "Manager Interview": ["Manager interview", "Interview scheduled", "Interview passed", "Interview failed", "Candidate Rejected / Dispositioned"],
  "Offer (Legal)": ["Offer (Legal)", "Offer sent", "Offer accepted", "Candidate Rejected / Dispositioned"],
  "PreOnboarding": ["PreOnboarding", "Onboarding initiated", "Onboarding started", "Documents pending", "Onboarding Completed", "Candidate Rejected / Dispositioned"],
  "Background Check": ["Pending submission", "Submitted", "In review", "Cleared", "Failed", "Dispute filed", "Candidate Rejected / Dispositioned"],
  "PreHire Validation": ["PreHire validation", "Validation started", "Validation complete", "Validation rejected", "Candidate Rejected / Dispositioned"],
  "Ready for Hire": ["Ready for hire", "Candidate Rejected / Dispositioned"],
  "New Hire": ["Hire", "No show day 1", "Candidate Rejected / Dispositioned"],
  "Rejected / Withdraw": ["Candidate withdrawn", "Candidate Rejected / Dispositioned"],
};

export type DocumentStatus =
  | "Pending (11)"
  | "Pending (2)"
  | "Completed"
  | "N/A";

export interface SalaryData {
  hourlyRate: number;
  dailyRate: number;
  monthlyRate: number;
  yearlyRate: number;
  workLocation: string;
  account: string;
  employeeClass: string;
  marketSegment: string;
  workAtHome: boolean;
  byod: boolean;
  generatedAt: string;
  payrollFrequency?: string;
  targetedSalary?: number;
  jobTitle?: string;
  targetHireDate?: string;
  isRehire?: boolean;
  approvers?: string[];
}

export interface VerbalOfferData {
  templateId: string;
  templateName: string;
  generatedHtml: string;
  salaryData: SalaryData;
  generatedAt: string;
}

export interface Candidate {
  id: string;
  email: string;
  phone: string;
  fullName: string;
  candidateId: string;
  requisitionId: string;
  applicationId: string;
  applicationDate: string;
  requisitionOwner: string;
  hiringManager: string;
  client: string;
  workLocation: string;
  targetHireDate: string;
  status: CandidateStatus;
  subStatus: SubStatus;
  documentStatus: DocumentStatus;
  salaryData?: SalaryData;
  verbalOfferData?: VerbalOfferData;
  createdAt: string;
  updatedAt: string;
  yearsOfExperience?: string;
  positionApplied?: string;
  functionalArea?: string;
  salaryExpectation?: string;
  location?: string;
  geoRegion?: string;

  firstName?: string;
  middleName?: string;
  lastName?: string;
  secondaryPhone?: string;
  preferredContactMethod?: string;
  countryOfResidence?: string;
  addressLine1?: string;
  addressLine2?: string;
  addressLine3?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  educationLevel?: string;

  legalFirstName?: string;
  legalMiddleName?: string;
  legalLastName?: string;
  salutation?: string;
  suffix?: string;
  gender?: string;
  maritalStatus?: string;
  primaryLanguage?: string;
  secondaryLanguage?: string;
  dateOfBirth?: string;
  countryOfBirth?: string;
  nationality?: string;
  nationalIdCountry?: string;
  nationalId?: string;
  pagibigNumber?: string;
  philhealthNumber?: string;
  tinNumber?: string;
  sssNumber?: string;
  homeCountry?: string;
  homeStreet?: string;
  homeDepartment?: string;
  homeCity?: string;
  homePostalCode?: string;
  currentJobTitle?: string;
  currentSalary?: string;
  expectedSalary?: string;
  currentCompany?: string;
  noticePeriod?: string;
  department?: string;
  source?: string;
  recruiter?: string;
  priority?: string;
  skills?: string[];
  jobOpening?: string;
  appliedDate?: string;
  emergencyContacts?: Array<{
    relationship: string;
    name: string;
    phone: string;
    email: string;
  }>;
  
  candidateType?: CandidateType;
  hireType?: HireType;
  preferredName?: string;
  rejectionReason?: string;
  rejectionCategory?: RejectionCategory;
  withdrawnDate?: string;
  profilePhoto?: string;
  interviewData?: {
    interview1?: {
      interviewerName: string;
      date: string;
      feedback: string;
    };
    interview2?: {
      interviewerName: string;
      date: string;
      feedback: string;
    };
  };
  languageTier?: string;
  [key: string]: any;
}

export interface CandidateFilters {
  searchText?: string;
  status?: CandidateStatus;
  geo?: string;
}

export type DocumentUploadStatus =
  | "Pending"
  | "Uploaded"
  | "Approved"
  | "Rejected";

export interface CandidateDocument {
  id: string;
  name: string;
  mandatory: boolean;
  status: DocumentUploadStatus;
  fileName?: string;
  uploadedDate?: string;
}

export const PRESCREENING_DOCUMENTS: Omit<
  CandidateDocument,
  "id" | "status" | "fileName" | "uploadedDate"
>[] = [
  {
    name: "Previous employer's Payslip/Contract/COE or any document with your compensation details",
    mandatory: true,
  },
  {
    name: "1 (One) Valid ID",
    mandatory: true,
  },
];

export const ALL_DOCUMENTS: Omit<
  CandidateDocument,
  "id" | "status" | "fileName" | "uploadedDate"
>[] = [
  {
    name: "Previous employer's Payslip/Contract/COE or any document with your compensation details",
    mandatory: true,
  },
  {
    name: "1 (One) Valid ID",
    mandatory: true,
  },
  {
    name: "Certificate of Employment from Previous Employer (Optional)",
    mandatory: false,
  },
  {
    name: "Social Security Number",
    mandatory: true,
  },
  {
    name: "Tax Identification Number",
    mandatory: true,
  },
  {
    name: "Pag-ibig Number",
    mandatory: true,
  },
  {
    name: "Philhealth Number",
    mandatory: true,
  },
  {
    name: "Birth Certificate",
    mandatory: true,
  },
  {
    name: "NBI Clearance",
    mandatory: true,
  },
  {
    name: "Barangay Clearance",
    mandatory: true,
  },
  {
    name: "Marriage Contract (Optional)",
    mandatory: false,
  },
  {
    name: "School Record (Diploma/ TOR/Form-137/Grade Slip/COR)",
    mandatory: true,
  },
  {
    name: "Birth Certificate of Dependents (Optional)",
    mandatory: false,
  },
];
