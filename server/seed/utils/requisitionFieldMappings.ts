/**
 * Maps the legacy free-text values used by older requisition seed data
 * (and any rows still in the database from before Task #18) to the
 * canonical foundation_objects `code` values that the Requisition Detail
 * form's Autocomplete components expect. Without this normalization the
 * stored value doesn't match any option `code`, the Autocomplete falls
 * back to a synthetic `{ code: value, name: value }` entry, and the form
 * renders "Name (Code)" with the value duplicated on both sides.
 *
 * People-name fields (hiringManager, requisitionOwner, primaryRecruiter,
 * primaryCoordinator, trainer, approvals[].approver) are normalised to
 * `firstname.lastname` Domain IDs to match the production identifier
 * convention. "TBD" / "N/A" / blank values become empty strings.
 */

const LEGAL_ENTITY_CODES: Record<string, string> = {
  'TechCorp Inc.': '1720',
  'Global Services LLC': '1737',
  'Pinnacle Holdings': '1729',
  'Nexus Operations': '4810',
};

// Maps the legacy `client` text used by older seed data to canonical
// foundation_objects codes. Used as a fallback when a row has no
// (or an unmapped) profitCenter / costCenter.
const CLIENT_TO_PROFIT_CENTER: Record<string, string> = {
  'CREDIT ONE FINANCIAL': 'CREDITOCS',
  'MEDIA TECH': 'ATT',
  'VERIZON': 'VERIZONCOL',
  'T-MOBILE': 'TMOBILECC',
  'SPRINT': 'SPRINTQA',
  'COMCAST': 'COMCASTWFM',
  'META': 'METAOPS',
  'ACCENTURE': 'ACCENTUREIT',
  'TASKUS': 'TASKUSDATA',
  'GOOGLE': 'GOOGLE',
  'AMERICAN HOME SHIELD': 'AHSCLARK',
  'GLOBAL TECH SOLUTIONS': 'ATT',
  'PINNACLE INSURANCE': 'HMA',
  'NEXUS HEALTHCARE': 'APRIA',
  // Demo-only clients that have no foundation catalog entry; map each to a
  // geographically/vertically plausible catalog profit center so no
  // requisition renders a blank Profit Center cell.
  'STRIPE': 'CREDITSHOP',
  'NORTHERN TELECOM': 'BELL',
  'NILE COMMUNICATIONS': 'WALMARTEGY',
  'PACIFIC RIM SERVICES': 'HONGKONG',
  'CANAL SUPPORT GROUP': 'ASURIONPAN',
  'VISTULA OUTSOURCING': 'OPERATIONS',
  'CARIBBEAN CARE': 'AHSTTD',
  'BHARAT SOLUTIONS': 'CONNS',
  'SUMMIT WIRELESS': 'ASURIONCHA',
  'AZTECA SERVICES': 'DIDI',
  'GLOBAL CONNECT': 'AMZNDAVAO',
};

const CLIENT_TO_COST_CENTER: Record<string, string> = {
  'CREDIT ONE FINANCIAL': 'PH011027',
  'MEDIA TECH': 'PH101021',
  'VERIZON': 'PH990001',
  'T-MOBILE': 'PH990002',
  'SPRINT': 'PH990003',
  'COMCAST': 'PH990004',
  'META': 'PH990005',
  'ACCENTURE': 'PH990006',
  'TASKUS': 'PH990007',
  'GOOGLE': 'IN011008',
  'AMERICAN HOME SHIELD': 'PH011004',
  'GLOBAL TECH SOLUTIONS': 'PH101021',
  'PINNACLE INSURANCE': 'US211012',
  'NEXUS HEALTHCARE': 'US211011',
};

const VERTICAL_CODES: Record<string, string> = {
  'Customer Service': 'VT07',
  'Technology': 'VT08',
  'Technical Support': 'VT08',
  'Telecommunications': 'VT08',
  'Financial Services': 'VT06',
  'Sales': 'VT09',
  'Quality Assurance': 'VT10',
  'Operations': 'VT10',
  'Program Management': 'VT09',
  'Information Technology': 'VT09',
  'Data Processing': 'VT05',
  'Healthcare': 'VT07',
  'Collections': 'VT06',
  'Training & Development': 'VT09',
  'Human Resources': 'VT09',
  'Finance': 'VT09',
};

const PROFIT_CENTER_CODES: Record<string, string> = {
  'Credit One-CS': 'CREDITOCS',
  'AT&T': 'ATT',
  'DTV - ESP': 'DTVESP',
  'Verizon-Coll': 'VERIZONCOL',
  'T-Mobile-CC': 'TMOBILECC',
  'Sprint-QA': 'SPRINTQA',
  'Comcast-WFM': 'COMCASTWFM',
  'Meta-Ops': 'METAOPS',
  'Meta-Eng': 'METAOPS',
  'Accenture-IT': 'ACCENTUREIT',
  'TaskUs-Data': 'TASKUSDATA',
  'Google': 'GOOGLE',
  'AHS - Clark': 'AHSCLARK',
  'Stripe': 'CREDITSHOP',
  'Media Tech-IT': 'ATT',
};

// Pick the canonical cost-center code per profit center. Where a profit
// center has multiple cost centers in foundationObjectsData.json, prefer
// the Philippines-based one to match the seeded work locations.
const COST_CENTER_CODES: Record<string, string> = {
  'Credit One-CS': 'PH011027',
  'AT&T': 'PH101021',
  'DTV - ESP': 'US291006',
  'Verizon-Coll': 'PH990001',
  'T-Mobile-CC': 'PH990002',
  'Sprint-QA': 'PH990003',
  'Comcast-WFM': 'PH990004',
  'Meta-Ops': 'PH990005',
  'Meta-Eng': 'PH990005',
  'Accenture-IT': 'PH990006',
  'TaskUs-Data': 'PH990007',
  'Google': 'IN011008',
  'AHS - Clark': 'PH011004',
};

const FUNCTIONAL_AREA_CODES: Record<string, string> = {
  'Operations': 'OP01',
  'Sales': 'SM01',
  'Quality': 'OP01',
  'Quality Assurance': 'OP01',
  'IT Support': 'IT01',
  'IT Services': 'IT01',
  'Information Technology': 'IT01',
  'Collections': 'OP01',
  'Workforce Management': 'OP01',
  'Program Management': 'BD01',
  'Executive Leadership': 'EA01',
  'Human Resources': 'HR01',
  'Finance': 'FI01',
  'Marketing': 'MC01',
  'Legal': 'LE01',
};

const FUNCTIONAL_SUB_AREA_CODES: Record<string, string> = {
  'Support': 'OP01_0002',
  'Customer Care': 'OP01_0002',
  'Inbound': 'SM01_0003',
  'Outbound': 'SM01_0003',
  'Recovery': 'OP01_0002',
  'Operations': 'OP01_0001',
  'Team Leadership': 'OP01_0001',
  'Strategic Initiatives': 'OP01_0014',
  'Strategy': 'OP01_0014',
  'Manual QA': 'OP01_0005',
  'Monitoring': 'OP01_0005',
  'Scheduling': 'OP01_0012',
  'Project Management': 'OP01_0015',
  'Network': 'IT01_0011',
  'Technical': 'IT01_0003',
  'Data Services': 'IT01_0012',
};

// Legacy location names without an exact match are mapped to the closest
// canonical work_location code from foundationObjectsData.json.
const WORK_LOCATION_CODES: Record<string, string> = {
  'Davao': 'PHDS01',
  'Davao 02': 'PHDS10',
  'Clark 01': 'PHPM01',
  'Plano 07': 'USTX07',
  'Fairview': 'PHMM01',
  'BGC Taguig': 'PHMM01',
  'Manila': 'PHMM01',
  'Bogota': 'COAN01',
  'Medellin': 'COAN01',
  'Mexico City': 'MXDF02',
  'San Salvador': 'PAPN01',
  'Panama City': 'PAPN01',
  // Repair previously-stored invalid codes that earlier backfill runs
  // wrote (these are not real work_location codes; remap to valid ones).
  'PHFV01': 'PHMM01',
  'MXCM02': 'MXDF02',
  'PAPA01': 'PAPN01',
};

// Hiring managers / trainers / approvers that appear in seed data, keyed
// to deterministic Domain IDs. Any name not in this map falls back to
// `firstname.lastname` derived from the input.
const PEOPLE_DOMAIN_IDS: Record<string, string> = {
  'Grace Garay': 'grace.garay',
  'Maria Rodriguez': 'maria.rodriguez',
};

const PLACEHOLDER_PEOPLE = new Set(['', 'tbd', 'n/a', 'na', 'none']);

const DOMAIN_ID_RE = /^[a-z0-9]+\.[a-z0-9]+$/;

function stripDiacritics(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function toDomainId(value: string | null | undefined): string {
  const raw = (value ?? '').trim();
  if (!raw) return '';
  const lower = raw.toLowerCase();
  if (PLACEHOLDER_PEOPLE.has(lower)) return '';
  if (DOMAIN_ID_RE.test(lower)) return lower;
  if (PEOPLE_DOMAIN_IDS[raw]) return PEOPLE_DOMAIN_IDS[raw];

  const cleaned = stripDiacritics(raw)
    .toLowerCase()
    .replace(/[^a-z0-9\s.-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  // Strict: a Domain ID must have at least two distinct tokens
  // (firstname.lastname). Single-token inputs are not valid Domain IDs
  // and are returned as empty so callers can apply a fallback.
  if (parts.length < 2) return '';
  // Use first token + last token so middle initials/names are dropped.
  const candidate = `${parts[0]}.${parts[parts.length - 1]}`.replace(/\.+/g, '.');
  return DOMAIN_ID_RE.test(candidate) ? candidate : '';
}

function mapWith(map: Record<string, string>, value: string | null | undefined): string {
  const raw = (value ?? '').trim();
  if (!raw) return '';
  return map[raw] ?? raw;
}

export interface RequisitionLike {
  legalEntity?: string | null;
  vertical?: string | null;
  profitCenter?: string | null;
  costCenter?: string | null;
  functionalArea?: string | null;
  functionalSubArea?: string | null;
  workLocation?: string | null;
  location?: string | null;
  client?: string | null;
  hiringManager?: string | null;
  trainer?: string | null;
  requisitionOwner?: string | null;
  primaryRecruiter?: string | null;
  primaryCoordinator?: string | null;
  approvals?: Array<{ approver?: string | null; [k: string]: unknown }> | null;
  [k: string]: unknown;
}

const FOUNDATION_CODE_RE = /^[A-Z0-9_]+$/;

export function normalizeRequisitionFields<T extends RequisitionLike>(req: T): T {
  const profitCenterRaw = (req.profitCenter ?? '').trim();
  const costCenterRaw = (req.costCenter ?? '').trim();
  const clientRaw = (req.client ?? '').trim();

  // Resolve profit center: explicit map -> client fallback -> if the
  // raw value already looks like a canonical code, keep it -> blank.
  const mappedPC = PROFIT_CENTER_CODES[profitCenterRaw];
  const profitCenter =
    mappedPC ??
    (profitCenterRaw && FOUNDATION_CODE_RE.test(profitCenterRaw)
      ? profitCenterRaw
      : CLIENT_TO_PROFIT_CENTER[clientRaw] ?? '');

  // Cost center: explicit map -> profit-center map -> client fallback ->
  // canonical-looking raw -> blank.
  const mappedCC =
    COST_CENTER_CODES[costCenterRaw] ?? COST_CENTER_CODES[profitCenterRaw];
  const costCenter =
    mappedCC ??
    (costCenterRaw && FOUNDATION_CODE_RE.test(costCenterRaw)
      ? costCenterRaw
      : CLIENT_TO_COST_CENTER[clientRaw] ?? '');

  const next: T = {
    ...req,
    legalEntity: mapWith(LEGAL_ENTITY_CODES, req.legalEntity),
    vertical: mapWith(VERTICAL_CODES, req.vertical),
    profitCenter,
    costCenter,
    functionalArea: mapWith(FUNCTIONAL_AREA_CODES, req.functionalArea),
    functionalSubArea: mapWith(FUNCTIONAL_SUB_AREA_CODES, req.functionalSubArea),
    hiringManager: toDomainId(req.hiringManager),
    trainer: toDomainId(req.trainer),
    requisitionOwner: toDomainId(req.requisitionOwner),
    primaryRecruiter: toDomainId(req.primaryRecruiter),
    primaryCoordinator: toDomainId(req.primaryCoordinator),
  } as T;

  // People-field fallbacks: every requisition must have non-empty
  // Domain IDs. When a field is missing/placeholder ("TBD"/"N/A"), fall
  // back to the closest related person on the same row so we never
  // store an empty Domain ID.
  const peopleNext = next as RequisitionLike;
  const owner = peopleNext.requisitionOwner || peopleNext.primaryRecruiter || peopleNext.hiringManager || '';
  if (!peopleNext.hiringManager) peopleNext.hiringManager = owner;
  if (!peopleNext.requisitionOwner) peopleNext.requisitionOwner = owner;
  if (!peopleNext.primaryRecruiter) peopleNext.primaryRecruiter = owner;
  if (!peopleNext.primaryCoordinator) {
    peopleNext.primaryCoordinator = peopleNext.primaryRecruiter || owner;
  }
  if (!peopleNext.trainer) {
    peopleNext.trainer = peopleNext.primaryRecruiter || peopleNext.hiringManager || owner;
  }

  // Legacy `location` is the user-facing free-text label; the
  // foundation-code lookup belongs in `workLocation`. If `workLocation`
  // is empty but `location` is set, copy the mapped code over.
  const wl = (req.workLocation ?? '').trim();
  const loc = (req.location ?? '').trim();
  if (wl) {
    (next as RequisitionLike).workLocation = mapWith(WORK_LOCATION_CODES, wl);
  } else if (loc && WORK_LOCATION_CODES[loc]) {
    (next as RequisitionLike).workLocation = WORK_LOCATION_CODES[loc];
  }

  if (Array.isArray(req.approvals)) {
    (next as RequisitionLike).approvals = req.approvals.map((a) => ({
      ...a,
      approver: toDomainId(a?.approver as string | null | undefined),
    }));
  }

  return next;
}

// Re-exported maps for the boot-time backfill so it can detect "needs
// updating" without re-deriving the legacy → code mapping.
export const REQUISITION_FIELD_MAPS = {
  legalEntity: LEGAL_ENTITY_CODES,
  vertical: VERTICAL_CODES,
  profitCenter: PROFIT_CENTER_CODES,
  costCenter: COST_CENTER_CODES,
  functionalArea: FUNCTIONAL_AREA_CODES,
  functionalSubArea: FUNCTIONAL_SUB_AREA_CODES,
  workLocation: WORK_LOCATION_CODES,
};
