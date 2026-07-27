export interface HRTokenDef {
  key: string;
  label: string;
  category: string;
  sample: string;
}

export const TOKEN_CATEGORY_ORDER = [
  "Dates",
  "Job & Company",
  "Compensation",
  "Allowances",
  "Hiring Manager",
  "Candidate Info",
  "Employee Info",
  "Code of Conduct",
  "Legal & Procedural",
  "Hearing & Explanation",
  "Signatory",
];

export const HR_TOKENS: HRTokenDef[] = [
  { key: "TODAY", label: "Today's Date", category: "Dates", sample: "10 Jul, 2026" },
  { key: "JOB_OFFER_TARGET_HIRE_DATE", label: "Target Hire Date", category: "Dates", sample: "01 Jan, 2025" },
  { key: "NOTICEDATE", label: "Notice Date", category: "Dates", sample: "15 Jan, 2025" },
  { key: "ISSUANCEDATE", label: "Issuance Date", category: "Dates", sample: "15 Jan, 2025" },
  { key: "RELATEDNTE_ISSUEDATE", label: "Related NTE Issue Date", category: "Dates", sample: "10 Jan, 2025" },
  { key: "WRITTENEXPLANATIONRECEIVEDDATE", label: "Written Explanation Received Date", category: "Dates", sample: "12 Jan, 2025" },
  { key: "CLARIFICATORYHEARINGDATE", label: "Clarificatory Hearing Date", category: "Dates", sample: "20 Jan, 2025" },
  { key: "HEARINGDATE", label: "Hearing Date", category: "Dates", sample: "20 Jan, 2025" },
  { key: "EFFECTIVEDATE", label: "Effective Date", category: "Dates", sample: "01 Feb, 2025" },
  { key: "STARTDATE", label: "Start Date", category: "Dates", sample: "15 Jan, 2025" },
  { key: "ENDDATE", label: "End Date", category: "Dates", sample: "31 Dec, 2025" },
  { key: "DEADLINEDATE", label: "Deadline Date", category: "Dates", sample: "28 Jan, 2025" },
  { key: "REVIEWDATE", label: "Review Date", category: "Dates", sample: "01 Mar, 2025" },
  { key: "EXPIRATIONDATE", label: "Expiration Date", category: "Dates", sample: "31 Jan, 2025" },
  { key: "JOB_REQUISITION_LEGAL_ENTITY", label: "Legal Entity (Company Name)", category: "Job & Company", sample: "iQor Philippines Inc." },
  { key: "JOB_OFFER_JOB_TITLE", label: "Job Title", category: "Job & Company", sample: "Customer Service Representative" },
  { key: "JOB_REQUISITION_WORK_LOCATION", label: "Work Location", category: "Job & Company", sample: "Makati City, Philippines" },
  { key: "DOMAINID", label: "Domain ID", category: "Job & Company", sample: "EMP-2025-001234" },
  { key: "JOB_OFFER_EMPLOYEE_BASE_SALARY", label: "Base Salary Amount", category: "Compensation", sample: "25000" },
  { key: "JOB_OFFER_CURRENCY", label: "Currency", category: "Compensation", sample: "PHP" },
  { key: "JOB_OFFER_PAY_FREQUENCY", label: "Pay Frequency", category: "Compensation", sample: "monthly" },
  { key: "JOB_OFFER_RICE_ALLOWANCE", label: "Rice Allowance", category: "Allowances", sample: "1500" },
  { key: "JOB_OFFER_CLOTHING_ALLOWANCE", label: "Clothing Allowance", category: "Allowances", sample: "500" },
  { key: "JOB_OFFER_DETAIL_LAUNDRY_ALLOWANCE", label: "Laundry Allowance", category: "Allowances", sample: "300" },
  { key: "JOB_OFFER_MEAL_ALLOWANCE", label: "Meal Allowance", category: "Allowances", sample: "1000" },
  { key: "REQUISITION_OWNER", label: "Hiring Manager Name", category: "Hiring Manager", sample: "Maria Santos, HR Director" },
  { key: "REQUISITION_OWNER_EMAIL", label: "Hiring Manager Email", category: "Hiring Manager", sample: "maria.santos@iqor.com" },
  { key: "CANDIDATE_FULL_NAME", label: "Candidate Full Name", category: "Candidate Info", sample: "John Michael Doe" },
  { key: "CANDIDATE_PROFILE_FIRST_NAME", label: "Candidate First Name", category: "Candidate Info", sample: "John" },
  { key: "CANDIDATE_PROFILE_ADDRESS", label: "Candidate Address", category: "Candidate Info", sample: "123 Main Street" },
  { key: "CANDIDATE_PROFILE_CITY", label: "Candidate City", category: "Candidate Info", sample: "Manila" },
  { key: "CANDIDATE_PROFILE_STATE", label: "Candidate State/Province", category: "Candidate Info", sample: "Metro Manila" },
  { key: "CANDIDATE_PROFILE_ZIP", label: "Candidate ZIP/Postal Code", category: "Candidate Info", sample: "1000" },
  { key: "EMPLOYEEFULLNAME", label: "Employee Full Name", category: "Employee Info", sample: "Juan Dela Cruz" },
  { key: "EMPLOYEEEMAIL", label: "Employee Email", category: "Employee Info", sample: "juan.delacruz@iqor.com" },
  { key: "EMPLOYEEADDRESSLINE1", label: "Employee Address Line 1", category: "Employee Info", sample: "123 Main Street" },
  { key: "EMPLOYEEADDRESSLINE2", label: "Employee Address Line 2", category: "Employee Info", sample: "Barangay San Antonio" },
  { key: "EMPLOYEEADDRESSLINE3", label: "Employee Address Line 3", category: "Employee Info", sample: "Makati City" },
  { key: "EMPLOYEEADDRESSLINE4", label: "Employee Address Line 4", category: "Employee Info", sample: "Metro Manila 1203" },
  { key: "COC_NUMBER", label: "COC Number", category: "Code of Conduct", sample: "COC-2025-0042" },
  { key: "COC_TITLE", label: "COC Title", category: "Code of Conduct", sample: "Attendance Policy Violation" },
  { key: "COC_DESCRIPTION", label: "COC Description", category: "Code of Conduct", sample: "Failure to report to work without prior notice or valid reason." },
  { key: "LABORCODE_ARTICLEORPROVISION", label: "Labor Code Article/Provision", category: "Legal & Procedural", sample: "Article 297 (formerly Article 282)" },
  { key: "FACTSANDCIRCUMSTANCES", label: "Facts and Circumstances", category: "Legal & Procedural", sample: "On January 5, 2025, the employee failed to report to work without prior notice or valid reason." },
  { key: "FINDINGS", label: "Findings", category: "Legal & Procedural", sample: "After careful review of the evidence presented, the committee finds that the employee violated the company attendance policy." },
  { key: "DECISION", label: "Decision", category: "Legal & Procedural", sample: "Based on the findings, the committee has decided to issue a written warning to the employee." },
  { key: "DA_TYPE", label: "Disciplinary Action Type", category: "Legal & Procedural", sample: "Written Warning" },
  { key: "EXPLANATIONRECIPIENTNAME", label: "Explanation Recipient Name", category: "Hearing & Explanation", sample: "HR Department" },
  { key: "EXPLANATIONRECIPIENTEMAIL", label: "Explanation Recipient Email", category: "Hearing & Explanation", sample: "hr@iqor.com" },
  { key: "EXPLANATIONDUEINDAYS", label: "Explanation Due In Days", category: "Hearing & Explanation", sample: "5" },
  { key: "HEARINGDAYOFWEEK", label: "Hearing Day of Week", category: "Hearing & Explanation", sample: "Monday" },
  { key: "HEARINGTIME", label: "Hearing Time", category: "Hearing & Explanation", sample: "10:00AM" },
  { key: "HEARINGLOCATIONORPLATFORM", label: "Hearing Location/Platform", category: "Hearing & Explanation", sample: "Conference Room A / Microsoft Teams" },
  { key: "SIGNATORYNAME", label: "Signatory Name", category: "Signatory", sample: "Maria Santos" },
  { key: "SIGNATORYJOBTITLE", label: "Signatory Job Title", category: "Signatory", sample: "HR Director" },
];

export type ComponentType =
  | "text"
  | "textarea"
  | "date"
  | "dropdown"
  | "radio"
  | "checkbox"
  | "signature"
  | "signatureImage"
  | "matrix"
  | "file";

export const COMPONENT_TYPES: { type: ComponentType; label: string }[] = [
  { type: "text", label: "Text Input" },
  { type: "textarea", label: "Text Area" },
  { type: "date", label: "Date Picker" },
  { type: "dropdown", label: "Dropdown" },
  { type: "radio", label: "Radio Buttons" },
  { type: "checkbox", label: "Checkbox" },
  { type: "signature", label: "Signature" },
  { type: "signatureImage", label: "Signature Image" },
  { type: "matrix", label: "Matrix/Table" },
  { type: "file", label: "File Upload" },
];

export const TOKEN_SPAN_STYLE =
  "display: inline-block; padding: 2px 8px; border-radius: var(--border-radius-24); background-color: var(--background-primary-subtle); border: var(--stroke-1) solid var(--border-primary-subtle); color: var(--text-primary-main); font-family: var(--font-family); font-size: var(--font-size-5); vertical-align: baseline; white-space: nowrap;";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export type RenderMode = "Fillable" | "MergeOnly" | "Hidden";

export const RENDER_MODE_OPTIONS: { value: RenderMode; label: string }[] = [
  { value: "Fillable", label: "Fillable (User can fill)" },
  { value: "MergeOnly", label: "Merge Only (Pre-filled, read-only)" },
  { value: "Hidden", label: "Hidden" },
];

export const FILE_TYPE_OPTIONS = ["PDF", "DOCX", "JPG", "PNG", "XLSX"];

export interface ComponentOption {
  label: string;
  value: string;
}

export interface LetterComponent {
  id: string;
  type: ComponentType;
  label: string;
  placeholder?: string;
  helpText?: string;
  required?: boolean;
  renderMode?: RenderMode;
  options?: ComponentOption[];
  signatureImage?: string;
  matrixRows?: string[];
  matrixColumns?: string[];
  matrixColumnHeaders?: string[];
  acceptedFileTypes?: string[];
  maxFileSize?: number;
}

export function getComponentTypeLabel(type: ComponentType): string {
  return COMPONENT_TYPES.find((c) => c.type === type)?.label || type;
}

export function createDefaultComponent(type: ComponentType, id: string): LetterComponent {
  const component: LetterComponent = {
    id,
    type,
    label: getComponentTypeLabel(type),
    required: false,
    renderMode: "Fillable",
  };
  if (type === "dropdown" || type === "radio" || type === "checkbox") {
    component.options = [
      { label: "Option 1", value: "Option 1" },
      { label: "Option 2", value: "Option 2" },
    ];
  }
  if (type === "matrix") {
    component.matrixRows = ["Row 1", "Row 2"];
    component.matrixColumns = ["Column 1", "Column 2"];
    component.matrixColumnHeaders = ["", ""];
  }
  if (type === "file") {
    component.acceptedFileTypes = ["PDF"];
    component.maxFileSize = 10;
  }
  return component;
}

function serializeConfig(component: LetterComponent): string {
  const { signatureImage: _omit, ...rest } = component;
  return escapeHtml(JSON.stringify(rest));
}

export function generateComponentHtml(component: LetterComponent): string {
  const { id, type } = component;
  const label = component.label || getComponentTypeLabel(type);
  const requiredMark = component.required
    ? '<span style="color: var(--text-error-main); margin-left: 2px;">*</span>'
    : "";
  const configAttr = `data-component-config="${serializeConfig(component)}"`;
  const baseAttrs = `class="v4-component" data-component-id="${id}" data-component-type="${type}" ${configAttr} contenteditable="false"`;

  const capStyle =
    "display: inline-flex; align-items: center; width: var(--spacing-320); height: var(--spacing-56); padding: 0 var(--spacing-12); border: var(--stroke-1) dashed var(--border-primary-main); border-radius: var(--border-radius-8); background-color: var(--background-paper-main); font-family: var(--font-family); font-size: var(--font-size-6); color: var(--text-primary-hard); cursor: pointer; vertical-align: middle; box-sizing: border-box; overflow: hidden; white-space: nowrap; text-overflow: ellipsis;";

  if (type === "radio" || type === "checkbox") {
    const groupStyle =
      "display: inline-flex; align-items: center; gap: 12px; height: var(--spacing-56); padding: 0 var(--spacing-12); border: var(--stroke-1) dashed var(--border-primary-main); border-radius: var(--border-radius-8); background-color: var(--background-paper-main); font-family: var(--font-family); font-size: var(--font-size-6); color: var(--text-primary-hard); cursor: pointer; vertical-align: middle; box-sizing: border-box; white-space: nowrap;";
    const glyph = type === "radio" ? "&#9675;" : "&#9744;";
    const glyphSize = type === "radio" ? "18px" : "16px";
    const opts = component.options?.length
      ? component.options
      : [
          { label: "Option 1", value: "Option 1" },
          { label: "Option 2", value: "Option 2" },
        ];
    const optionsHtml = opts
      .map(
        (opt) =>
          `<span style="display: inline-flex; align-items: center; gap: 4px;"><span style="font-size: ${glyphSize}; line-height: 1; color: var(--text-primary-main);">${glyph}</span><span>${escapeHtml(opt.label)}</span></span>`,
      )
      .join("");
    return `<span ${baseAttrs} style="${groupStyle}">${optionsHtml}${requiredMark}</span>`;
  }

  if (type === "signatureImage") {
    const placeholderStyle =
      "display: inline-flex; align-items: center; gap: 8px; padding: var(--spacing-8) var(--spacing-12); border: var(--stroke-1) dashed var(--border-primary-soft); border-radius: var(--border-radius-8); background-color: var(--background-paper-main); font-family: var(--font-family); font-size: var(--font-size-5); color: var(--text-primary-soft); cursor: pointer; vertical-align: middle;";
    const safeSrc =
      component.signatureImage && component.signatureImage.startsWith("data:image/")
        ? escapeHtml(component.signatureImage)
        : null;
    const inner = safeSrc
      ? `<img src="${safeSrc}" alt="${escapeHtml(label)}" style="max-height: 60px; max-width: 240px; display: block;" />`
      : `[${escapeHtml(label)}]`;
    return `<span ${baseAttrs} style="${placeholderStyle}">${inner}</span>`;
  }

  return `<span ${baseAttrs} style="${capStyle}"><span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(label)}</span>${requiredMark}</span>`;
}

export function parseComponentFromElement(el: Element): LetterComponent {
  const id =
    el.getAttribute("data-component-id") ||
    `comp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const type = (el.getAttribute("data-component-type") || "text") as ComponentType;
  let component = createDefaultComponent(type, id);
  const raw = el.getAttribute("data-component-config");
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        component = { ...component, ...parsed, id, type };
      }
    } catch {
      // fall back to defaults for legacy/corrupt configs
    }
  }
  if (type === "signatureImage") {
    const src = el.querySelector("img")?.getAttribute("src");
    if (src && src.startsWith("data:image/")) {
      component.signatureImage = src;
    }
  }
  return component;
}

export function replaceTokensWithSampleData(html: string): string {
  if (!html) return html;
  const sampleMap: Record<string, string> = {};
  for (const t of HR_TOKENS) sampleMap[t.key] = t.sample;

  let result = html;
  result = result.replace(
    /<span[^>]*class="v4-token"[^>]*data-token-key="([^"]+)"[^>]*>.*?<\/span>/gi,
    (_match, tokenKey) => sampleMap[tokenKey] || tokenKey,
  );
  result = result.replace(/\{\{([A-Za-z0-9_]+)\}\}/g, (_m, key) => sampleMap[key] || `{{${key}}}`);
  result = result.replace(/\[\[([A-Za-z0-9_]+)\]\]/g, (_m, key) => sampleMap[key] || `[[${key}]]`);
  return result;
}
