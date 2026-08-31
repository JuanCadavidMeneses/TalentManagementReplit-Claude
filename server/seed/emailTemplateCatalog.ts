// Shared catalog of Talent Pipeline email events and recipients.
// Server routes and seed both consume this list; the client mirrors it via /api/email-templates/catalog.

export type EmailTemplateEventGroup =
  | "Application"
  | "Assessments"
  | "Documents"
  | "Offers"
  | "PreOnboarding"
  | "Background Check"
  | "Stage Change"
  | "Rejection";

export interface EmailTemplateEvent {
  key: string;
  label: string;
  group: EmailTemplateEventGroup;
  defaultRecipients: EmailTemplateRecipientKey[];
}

export type EmailTemplateRecipientKey = "Candidate" | "Recruiter" | "Manager";

export const EMAIL_TEMPLATE_RECIPIENTS: Array<{
  key: EmailTemplateRecipientKey;
  label: string;
}> = [
  { key: "Candidate", label: "Candidate" },
  { key: "Recruiter", label: "Recruiter" },
  { key: "Manager", label: "Hiring Manager" },
];

export const EMAIL_TEMPLATE_STATUSES = ["Draft", "Active", "Inactive"] as const;
export type EmailTemplateStatus = (typeof EMAIL_TEMPLATE_STATUSES)[number];

export const EMAIL_TEMPLATE_EVENTS: EmailTemplateEvent[] = [
  // Application
  {
    key: "application.received",
    label: "Application Received",
    group: "Application",
    defaultRecipients: ["Candidate"],
  },
  {
    key: "application.status.pre_selection_passed",
    label: "Application Status Update - Pre-selection Passed",
    group: "Application",
    defaultRecipients: ["Candidate"],
  },
  {
    key: "application.screening.confirmation",
    label: "Screening Confirmation",
    group: "Application",
    defaultRecipients: ["Candidate"],
  },
  // Assessments
  {
    key: "assessment.invitation",
    label: "Assessment Invitation",
    group: "Assessments",
    defaultRecipients: ["Candidate"],
  },
  {
    key: "assessment.reminder",
    label: "Assessment Reminder",
    group: "Assessments",
    defaultRecipients: ["Candidate"],
  },
  {
    key: "interview.invitation",
    label: "Interview Invitation",
    group: "Assessments",
    defaultRecipients: ["Candidate", "Manager"],
  },
  {
    key: "interview.scheduled",
    label: "Interview Scheduled",
    group: "Assessments",
    defaultRecipients: ["Candidate", "Manager"],
  },
  // Documents
  {
    key: "documents.upload_request",
    label: "Document Upload Request",
    group: "Documents",
    defaultRecipients: ["Candidate"],
  },
  {
    key: "documents.reminder",
    label: "Document Reminder",
    group: "Documents",
    defaultRecipients: ["Candidate"],
  },
  {
    key: "documents.rejected",
    label: "Document Rejected - Re-upload Requested",
    group: "Documents",
    defaultRecipients: ["Candidate"],
  },
  // Offers
  {
    key: "offer.verbal.extended",
    label: "Verbal Offer Extended",
    group: "Offers",
    defaultRecipients: ["Candidate"],
  },
  {
    key: "offer.verbal.pending_action",
    label: "Action Required - Verbal Offer Pending",
    group: "Offers",
    defaultRecipients: ["Recruiter"],
  },
  {
    key: "offer.legal.generated",
    label: "Legal Offer Generated",
    group: "Offers",
    defaultRecipients: ["Candidate"],
  },
  {
    key: "offer.legal.pending_signature",
    label: "Action Required - Legal Offer Pending Signature",
    group: "Offers",
    defaultRecipients: ["Recruiter", "Manager"],
  },
  {
    key: "offer.accepted",
    label: "Offer Accepted - Welcome",
    group: "Offers",
    defaultRecipients: ["Candidate", "Recruiter"],
  },
  // PreOnboarding
  {
    key: "preonboarding.checklist_available",
    label: "Pre-Onboarding Checklist Available",
    group: "PreOnboarding",
    defaultRecipients: ["Candidate"],
  },
  {
    key: "preonboarding.form_complete",
    label: "Complete Pre-Onboarding Form",
    group: "PreOnboarding",
    defaultRecipients: ["Candidate"],
  },
  // Background Check
  {
    key: "bgc.initiated",
    label: "Background Check Initiated",
    group: "Background Check",
    defaultRecipients: ["Candidate", "Recruiter"],
  },
  {
    key: "bgc.result",
    label: "Background Check Result",
    group: "Background Check",
    defaultRecipients: ["Recruiter"],
  },
  // Stage change (generic)
  {
    key: "stage.changed",
    label: "Stage Change Notification",
    group: "Stage Change",
    defaultRecipients: ["Candidate", "Recruiter"],
  },
  // Rejection
  {
    key: "rejection.notification",
    label: "Rejected / Withdraw Notification",
    group: "Rejection",
    defaultRecipients: ["Candidate"],
  },
];
