import { Router, type IRouter, type Request, type Response } from "express";

const router: IRouter = Router();

interface ParsedField {
  label: string;
  value: string;
}

interface ParseResult {
  fields: ParsedField[];
  detectedType: string | null;
}

const STRUCTURED_LABEL_ALIASES: Record<string, string> = {
  "job title": "Job Title",
  "title": "Job Title",
  "client": "Client",
  "program": "Client",
  "location": "Location",
  "site": "Location",
  "work location": "Location",
  "openings": "Openings",
  "number of openings": "Openings",
  "language": "Language",
  "languages": "Language",
  "language requirements": "Language",
  "shift": "Shift",
  "work shift": "Shift",
  "hiring manager": "Hiring Manager",
  "requisition owner": "Requisition Owner",
  "owner": "Requisition Owner",
  "recruiter": "Requisition Owner",
  "vertical": "Vertical",
  "profit center": "Profit Center",
  "profit center client": "Profit Center Client",
  "functional area": "Functional Area",
  "functional sub area": "Functional Sub Area",
  "functional subarea": "Functional Sub Area",
  "cost center": "Cost Center",
  "target hire date": "Target Hire Date",
  "hire date": "Target Hire Date",
  "targeted salary": "Targeted Salary",
  "target salary": "Targeted Salary",
  "minimum salary": "Minimum Salary",
  "min salary": "Minimum Salary",
  "maximum salary": "Maximum Salary",
  "max salary": "Maximum Salary",
  "midpoint salary": "Midpoint Salary",
  "tier": "Tier",
  "employee class": "Employee Class",
  "trainer": "Trainer",
  "legal entity": "Legal Entity",
  "requisition type": "Requisition Type",
  "hiring manager team": "Hiring Manager Team",
  "recruiting team": "Recruiting Team",
  "coordinator team": "Coordinator Team",
  "competency indicator": "Competency Indicator",
  "competency": "Competency Indicator",
  "work in office": "Work in Office",
  "hybrid": "Hybrid",
  "onsite at iqor": "Onsite at iQor",
  "onsite at iqor locations": "Onsite at iQor",
  "byod": "BYOD",
};

const KNOWN_TITLES = [
  "bilingual customer service agent",
  "bilingual csr",
  "customer service agent",
  "technical support specialist",
  "tech support specialist",
  "senior program manager",
  "program manager",
  "operations manager",
  "senior product director",
  "software engineer",
  "project manager",
  "team lead",
  "director of operations",
  "collections agent",
  "quality analyst",
  "workforce management analyst",
  "data entry specialist",
  "recruiter",
  "analyst",
  "director",
  "manager",
  "coordinator",
  "specialist",
  "supervisor",
];

const KNOWN_CLIENTS = [
  "credit one",
  "at&t",
  "att",
  "google",
  "meta",
  "verizon",
  "t-mobile",
  "tmobile",
  "sprint",
  "comcast",
  "directv",
  "accenture",
  "walmart",
  "amazon",
  "fedex",
  "ups",
  "ahs",
  "acme corp",
];

const CLIENT_DISPLAY: Record<string, string> = {
  "credit one": "Credit One",
  "at&t": "AT&T",
  "att": "AT&T",
  "google": "Google",
  "meta": "Meta",
  "verizon": "Verizon",
  "t-mobile": "T-Mobile",
  "tmobile": "T-Mobile",
  "sprint": "Sprint",
  "comcast": "Comcast",
  "directv": "DirecTV",
  "accenture": "Accenture",
  "walmart": "Walmart",
  "amazon": "Amazon",
  "fedex": "FedEx",
  "ups": "UPS",
  "ahs": "AHS",
  "acme corp": "Acme Corp",
};

const LOCATION_PATTERNS: { pattern: RegExp; value: string }[] = [
  { pattern: /\bonsite\s*[-—]\s*clark,?\s*phl\b/i, value: "Onsite - Clark, PHL" },
  { pattern: /\bonsite\s*[-—]\s*bgc,?\s*phl\b/i, value: "Onsite - BGC, PHL" },
  { pattern: /\bonsite\s*[-—]\s*davao,?\s*phl\b/i, value: "Onsite - Davao, PHL" },
  { pattern: /\bin\s+clark,?\s*(philippines|phl|ph)\b/i, value: "Onsite - Clark, PHL" },
  { pattern: /\bin\s+bgc,?\s*(taguig,?\s*)?(philippines|phl|ph)\b/i, value: "Onsite - BGC, PHL" },
  { pattern: /\bin\s+davao,?\s*(philippines|phl|ph)\b/i, value: "Onsite - Davao, PHL" },
  { pattern: /\bclark,?\s*phl\b/i, value: "Onsite - Clark, PHL" },
  { pattern: /\bbgc,?\s*phl\b/i, value: "Onsite - BGC, PHL" },
  { pattern: /\bdavao,?\s*phl\b/i, value: "Onsite - Davao, PHL" },
  { pattern: /\bclark\s+phl\b/i, value: "Onsite - Clark, PHL" },
  { pattern: /\bnew\s+york\b/i, value: "New York" },
  { pattern: /\bsan\s+antonio\b/i, value: "San Antonio" },
  { pattern: /\bmanila\b/i, value: "Manila" },
  { pattern: /\bcebu\b/i, value: "Cebu" },
];

function titleCase(text: string): string {
  return text.replace(/\b\w/g, (c) => c.toUpperCase());
}

function extractStructuredFields(description: string): Map<string, string> {
  const found = new Map<string, string>();
  // Split on newlines, periods, and bullets to get likely "Label: Value" segments.
  const segments = description.split(/\n|(?<=\.)\s+|•|\u2022/);
  for (const raw of segments) {
    const segment = raw.trim();
    if (!segment) continue;
    const m = segment.match(/^([A-Za-z][A-Za-z &/]{2,40}?)\s*[:=]\s*(.+?)\.?\s*$/);
    if (!m) continue;
    const labelKey = m[1].trim().toLowerCase().replace(/\s+/g, " ");
    const canonical = STRUCTURED_LABEL_ALIASES[labelKey];
    if (!canonical) continue;
    const value = m[2].trim();
    if (!value) continue;
    if (!found.has(canonical)) {
      found.set(canonical, value);
    }
  }
  return found;
}

function parseDescription(description: string): ParseResult {
  const fields: ParsedField[] = [];
  let detectedType: string | null = null;

  if (/confidential/i.test(description)) {
    detectedType = "Confidential";
    fields.push({ label: "Type", value: "Confidential" });
  } else if (/exempt|salaried/i.test(description)) {
    detectedType = "Exempt";
    fields.push({ label: "Type", value: "Exempt / Salaried" });
  } else if (/contingent|contract|temporary/i.test(description)) {
    detectedType = "Contingent Worker";
    fields.push({ label: "Type", value: "Contingent Worker" });
  } else if (/agent|hourly|csr|call center|customer service/i.test(description)) {
    detectedType = "Agent/Hourly";
    fields.push({ label: "Type", value: "Agent / Hourly" });
  }

  const structured = extractStructuredFields(description);

  // Job Title
  const structuredTitle = structured.get("Job Title");
  if (structuredTitle) {
    fields.push({ label: "Job Title", value: titleCase(structuredTitle) });
  } else {
    for (const t of KNOWN_TITLES) {
      const re = new RegExp(`\\b(${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})\\b`, "i");
      const m = description.match(re);
      if (m) {
        fields.push({ label: "Job Title", value: titleCase(m[1]) });
        break;
      }
    }
  }

  // Client
  const structuredClient = structured.get("Client");
  if (structuredClient) {
    fields.push({ label: "Client", value: structuredClient });
  } else {
    const lower = description.toLowerCase();
    let matched: string | null = null;
    for (const c of KNOWN_CLIENTS) {
      const idx = lower.indexOf(c);
      if (idx === -1) continue;
      const before = lower[idx - 1];
      const after = lower[idx + c.length];
      const isWordBoundary = (ch: string | undefined) =>
        ch === undefined || /[^a-z0-9&-]/.test(ch);
      if (isWordBoundary(before) && isWordBoundary(after)) {
        matched = c;
        break;
      }
    }
    if (matched) {
      fields.push({ label: "Client", value: CLIENT_DISPLAY[matched] ?? titleCase(matched) });
    }
  }

  // Location
  const structuredLocation = structured.get("Location");
  if (structuredLocation) {
    fields.push({ label: "Location", value: structuredLocation });
  } else {
    for (const { pattern, value } of LOCATION_PATTERNS) {
      if (pattern.test(description)) {
        fields.push({ label: "Location", value });
        break;
      }
    }
  }

  // Openings
  const structuredOpenings = structured.get("Openings");
  if (structuredOpenings) {
    const n = structuredOpenings.match(/\d+/);
    if (n) fields.push({ label: "Openings", value: n[0] });
  } else {
    const openingsMatch = description.toLowerCase().match(/(\d+)\s*opening/);
    if (openingsMatch) {
      fields.push({ label: "Openings", value: openingsMatch[1] });
    }
  }

  // Language
  const structuredLang = structured.get("Language");
  if (structuredLang) {
    fields.push({ label: "Language", value: structuredLang });
  } else if (/bilingual/i.test(description)) {
    fields.push({ label: "Language", value: "English and Tagalog - Bilingual" });
  } else if (/english\s*[-–]\s*fluent/i.test(description)) {
    fields.push({ label: "Language", value: "English - Fluent" });
  }

  // Shift — always normalize to one of the five allowed values:
  // Day Shift, Evening Shift, Mid Shift, Overnight Shift, Weekend Shift.
  const normalizeShift = (raw: string): string | null => {
    const v = raw.trim().toLowerCase();
    if (!v) return null;
    if (/^day\s*shift$|^day$|morning|flex/.test(v)) return "Day Shift";
    if (/^mid\s*shift$|^mid$/.test(v)) return "Mid Shift";
    if (/night|graveyard|overnight/.test(v)) return "Overnight Shift";
    if (/evening|afternoon|rotating|rotation|rotational|split/.test(v)) return "Evening Shift";
    if (/weekend/.test(v)) return "Weekend Shift";
    return null;
  };
  const structuredShift = structured.get("Shift");
  const shiftSource = structuredShift ?? description;
  const normalizedShift = normalizeShift(shiftSource) ?? normalizeShift(description);
  if (normalizedShift) {
    fields.push({ label: "Shift", value: normalizedShift });
  }

  // Salary Range -> Minimum / Maximum
  const salaryRange = description.match(
    /salary\s*range\s*[:=]\s*([₱$€£]?\s*[\d,.]+(?:\/mo)?)\s*[-–to]+\s*([₱$€£]?\s*[\d,.]+(?:\/mo)?)/i,
  );
  if (salaryRange) {
    fields.push({ label: "Minimum Salary", value: salaryRange[1].replace(/\s+/g, "") });
    fields.push({ label: "Maximum Salary", value: salaryRange[2].replace(/\s+/g, "") });
  } else {
    const minS = structured.get("Minimum Salary");
    if (minS) fields.push({ label: "Minimum Salary", value: minS });
    const maxS = structured.get("Maximum Salary");
    if (maxS) fields.push({ label: "Maximum Salary", value: maxS });
  }

  // Generic pass-through for the remaining structured labels.
  const passThrough = [
    "Hiring Manager",
    "Requisition Owner",
    "Vertical",
    "Profit Center",
    "Profit Center Client",
    "Functional Area",
    "Functional Sub Area",
    "Cost Center",
    "Target Hire Date",
    "Targeted Salary",
    "Midpoint Salary",
    "Tier",
    "Employee Class",
    "Trainer",
    "Legal Entity",
    "Requisition Type",
    "Hiring Manager Team",
    "Recruiting Team",
    "Coordinator Team",
    "Competency Indicator",
    "Work in Office",
    "Hybrid",
    "Onsite at iQor",
    "BYOD",
  ];
  for (const label of passThrough) {
    const value = structured.get(label);
    if (value) {
      fields.push({ label, value });
    }
  }

  return { fields, detectedType };
}

router.post("/ai/parse-requisition", (async (req: Request, res: Response) => {
  try {
    const { description } = req.body as { description?: string };

    if (!description || description.trim().length < 5) {
      res.status(400).json({
        error: "Description is too short. Please provide more details.",
        fields: [],
        detectedType: null,
      });
      return;
    }

    const result = parseDescription(description.trim());

    if (result.fields.length === 0) {
      res.status(200).json({
        error: "Could not parse the description. Please try rephrasing or fill the form manually.",
        fields: [],
        detectedType: null,
      });
      return;
    }

    res.json({
      fields: result.fields,
      detectedType: result.detectedType,
    });
  } catch (error) {
    console.error("Error in AI parse requisition:", error);
    res.status(500).json({
      error: "Failed to process AI request",
      fields: [],
      detectedType: null,
    });
  }
}) as (req: Request, res: Response) => void);

export default router;
