// Client-side types for the Email Templates admin module.
// The event / recipient / status catalogs are served by /api/email-templates/catalog
// so the client stays aligned with the server without duplicating the source of truth.

export type EmailTemplateRecipient = "Candidate" | "Recruiter" | "Manager";
export type EmailTemplateStatus = "Draft" | "Active" | "Inactive";

/** Wildcard used by geo / workLocation to mean "applies to every scope". */
export const EMAIL_TEMPLATE_SCOPE_ALL = "All";

export interface EmailTemplate {
  id: string;
  name: string;
  event: string;
  recipient: EmailTemplateRecipient;
  /** Country / GEO code from the `country` foundation objects, or "All". */
  geo: string;
  /** Work location code from the `work_location` foundation objects, or "All". */
  workLocation: string;
  subject: string;
  content: string | null;
  status: EmailTemplateStatus;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface EmailTemplateEventOption {
  key: string;
  label: string;
  group: string;
  defaultRecipients: EmailTemplateRecipient[];
}

export interface EmailTemplateRecipientOption {
  key: EmailTemplateRecipient;
  label: string;
}

export interface EmailTemplateCatalog {
  events: EmailTemplateEventOption[];
  recipients: EmailTemplateRecipientOption[];
  statuses: EmailTemplateStatus[];
}
