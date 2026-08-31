import {
  HR_TOKENS,
  HRTokenDef,
  TOKEN_CATEGORY_ORDER,
  replaceTokensWithSampleData as replaceHRTokensWithSampleData,
} from "./letterEditorTokens";

// Talent Pipeline-specific tokens layered on top of the HR token catalog.
// Same shape as HRTokenDef so the same UI can render them.
const PIPELINE_TOKENS: HRTokenDef[] = [
  {
    key: "CANDIDATE_NAME",
    label: "Candidate Name",
    category: "Pipeline",
    sample: "John Michael Doe",
  },
  {
    key: "RECRUITER_NAME",
    label: "Recruiter Name",
    category: "Pipeline",
    sample: "Sarah Johnson",
  },
  {
    key: "MANAGER_NAME",
    label: "Hiring Manager Name",
    category: "Pipeline",
    sample: "Michael Chen",
  },
  {
    key: "REQUISITION_ID",
    label: "Requisition ID",
    category: "Pipeline",
    sample: "56047",
  },
  {
    key: "JOB_TITLE",
    label: "Job Title",
    category: "Pipeline",
    sample: "Customer Service Representative",
  },
  {
    key: "STAGE",
    label: "Current Stage",
    category: "Pipeline",
    sample: "Interview",
  },
  {
    key: "DOCUMENT_LIST",
    label: "Documents Requested",
    category: "Pipeline",
    sample: "Government ID, Payslip, TIN Document",
  },
  {
    key: "OFFER_LINK",
    label: "Offer Signing Link",
    category: "Pipeline",
    sample: "https://apply.iqor.com/offer/abc123",
  },
  {
    key: "APPLICATION_URL",
    label: "Application URL",
    category: "Pipeline",
    sample: "https://apply.iqor.com/jobs/56047",
  },
  {
    key: "DUE_DATE",
    label: "Due Date",
    category: "Pipeline",
    sample: "15 Sep, 2026",
  },
];

// Combined catalog: pipeline tokens first, then all HR tokens.
export const EMAIL_TOKENS: HRTokenDef[] = [...PIPELINE_TOKENS, ...HR_TOKENS];

// Pipeline category shown first in the picker; the HR categories keep their original order.
export const EMAIL_TOKEN_CATEGORY_ORDER = ["Pipeline", ...TOKEN_CATEGORY_ORDER];

const PIPELINE_SAMPLE_MAP: Record<string, string> = Object.fromEntries(
  PIPELINE_TOKENS.map((t) => [t.key, t.sample]),
);

/**
 * Replace both HR and pipeline tokens with sample values.
 * Recognises {{TOKEN}}, [[TOKEN]] and <span class="v4-token" data-token-key="TOKEN">…</span>.
 */
export function replaceEmailTokensWithSampleData(html: string): string {
  if (!html) return html;
  let result = replaceHRTokensWithSampleData(html);
  result = result.replace(
    /<span[^>]*class="v4-token"[^>]*data-token-key="([^"]+)"[^>]*>.*?<\/span>/gi,
    (_match, tokenKey) => PIPELINE_SAMPLE_MAP[tokenKey] || tokenKey,
  );
  result = result.replace(/\{\{([A-Za-z0-9_]+)\}\}/g, (_m, key) =>
    PIPELINE_SAMPLE_MAP[key] || `{{${key}}}`,
  );
  result = result.replace(/\[\[([A-Za-z0-9_]+)\]\]/g, (_m, key) =>
    PIPELINE_SAMPLE_MAP[key] || `[[${key}]]`,
  );
  return result;
}

/**
 * Extract the referenced token keys from an HTML body.
 * Used to warn the author about tokens that are not in the catalog.
 */
export function extractTokenKeys(html: string): string[] {
  if (!html) return [];
  const keys = new Set<string>();
  html.replace(/\{\{([A-Za-z0-9_]+)\}\}/g, (_m, k) => {
    keys.add(k);
    return _m;
  });
  html.replace(/\[\[([A-Za-z0-9_]+)\]\]/g, (_m, k) => {
    keys.add(k);
    return _m;
  });
  html.replace(
    /<span[^>]*class="v4-token"[^>]*data-token-key="([^"]+)"[^>]*>/gi,
    (_m, k) => {
      keys.add(k);
      return _m;
    },
  );
  return Array.from(keys);
}

const KNOWN_TOKEN_KEYS = new Set(EMAIL_TOKENS.map((t) => t.key));

export function findUnknownTokens(html: string): string[] {
  return extractTokenKeys(html).filter((k) => !KNOWN_TOKEN_KEYS.has(k));
}
