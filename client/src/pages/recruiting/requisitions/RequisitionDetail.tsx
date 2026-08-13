import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  TextField,
  Box,
  Typography,
  MenuItem,
  Radio,
  RadioGroup,
  FormControlLabel,
  FormControl,
  Chip,
  Divider,
  Autocomplete,
  Snackbar,
  Alert,
  Tooltip,
  InputAdornment,
  Avatar,
  IconButton,
} from '@mui/material';
import { IqorModal, IqorPrimaryButton, IqorSecondaryButton } from '@/components/iqorDialog';
import { DataTable, type DataTableColumn } from '@/components/DataTable';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import SingleDatePicker from '@/components/SingleDatePicker';
import { PageBreadcrumb } from '../../../components/PageBreadcrumb';
import LockBorderFilledUrl from '@/assets/icons/LockBorderFilled.svg?url';
import InfoBorderFilledUrl from '@/assets/icons/InfoRoundedBorderFilled.svg?url';
import HistoryBorderFilledUrl from '@/assets/icons/HistoryBorderFilled.svg?url';
import ArrowBackFilledIcon from '@/assets/icons/ArrowBackFilled.svg';
import {
  formFieldSx,
  formMultilineFieldSx,
  FormFieldLabel,
  FormFieldError,
  formSelectProps,
  formRadioSx,
  formRadioLabelSx,
  formAutocompleteSx,
  formAutocompleteSlotProps,
} from '@/styles/shared';
import { REQUISITION_TYPES } from './requisitionConstants';
import { useLookup } from '@/hooks/useLookup';
import { formatNameCode } from '@/utils/formatNameCode';
import { useTrainers } from '@/hooks/useTrainers';
import {
  getGeoPayForLocation,
  applyGeoPayToSalaryFields,
  getCurrencySymbol,
} from './geoPayHelpers';

interface CommentItem {
  id: string;
  author: string;
  text: string;
  timestamp: string;
  action?: 'Add' | 'Edit' | 'Approval';
}

const DEMO_COMMENTS: CommentItem[] = [
  {
    id: 'demo-comment-add',
    author: 'Maya Patel',
    text: 'Opened to backfill a West region Customer Care attrition gap. Aligned to the Feb 9 training cohort.',
    timestamp: '2026-01-08T09:15:00',
    action: 'Add',
  },
  {
    id: 'demo-comment-edit',
    author: 'Maya Patel',
    text: 'Bumped targeted salary to the geo midpoint and switched Work Location to Manila (onsite-only). SLA updated to 30 days.',
    timestamp: '2026-01-09T14:42:00',
    action: 'Edit',
  },
  {
    id: 'demo-comment-approval',
    author: 'Daniel Reyes',
    text: 'Approved — budget validated against the Q1 plan. Please proceed with internal and external posting in parallel.',
    timestamp: '2026-01-10T11:05:00',
    action: 'Approval',
  },
];

interface RequisitionRecord {
  [key: string]: string | string[] | boolean | number | CommentItem[] | Record<string, unknown>[] | undefined | null;
}

interface RequisitionProp {
  id?: string;
  requisitionId?: string;
  jobTitle?: string;
  requisitionType?: string;
  employeeClass?: string;
  numberOfOpenings?: string;
  hiringManager?: string;
  workLocation?: string;
  legalEntity?: string;
  vertical?: string;
  profitCenter?: string;
  client?: string;
  functionalArea?: string;
  functionalSubArea?: string;
  costCenter?: string;
  targetHireDate?: string;
  targetedSalary?: string;
  workInOffice?: string;
  isHybrid?: string;
  onsiteAtLocation?: string;
  byod?: string;
  workShift?: string;
  trainer?: string;
  languageRequirements?: string;
  competencyIndicator?: string;
  requisitionOwner?: string;
  minimumSalary?: string;
  midPointSalary?: string;
  maximumSalary?: string;
  createdAt?: string;
  hiringManagerTeam?: string;
  primaryRecruiter?: string;
  recruitingTeam?: string;
  primaryCoordinator?: string;
  coordinatorTeam?: string;
  tier?: string;
  finalApprovalDate?: string;
  closeDate?: string;
  lastUpdatedDate?: string;
  isEmailNeeded?: string;
  isTrainingInOffice?: string;
  willHaveDirectReports?: string;
  relocationAssistance?: string;
  immigrationAssistance?: string;
  travelRequired?: string;
  isCallPhoneNeeded?: string;
  isLaptopNeeded?: string;
  isOpsInterviewRequired?: string;
  trainingStartDate?: string;
  trainingEndDate?: string;
  programRequiresNesting?: string;
  nestingStartDate?: string;
  nestingEndDate?: string;
  slaTarget?: string;
  requisitionContext?: string;
  status?: string;
  isConfidential?: boolean;
  confidentialLink?: string;
  confidentialLinkId?: string;
  posting?: string;
  postingStatus?: string;
  jobPostingLinkId?: string;
  jobPostingType?: string;
  jobPostingStartDate?: string;
  jobPostingEndDate?: string;
  internalPostingStartDate?: string;
  internalPostingEndDate?: string;
  externalPostingStartDate?: string;
  externalPostingEndDate?: string;
  jobPostingHistory?: Array<{
    action: 'posted' | 'reposted' | 'removed';
    postingType: string;
    internalStartDate?: string | null;
    internalEndDate?: string | null;
    externalStartDate?: string | null;
    externalEndDate?: string | null;
    startDate?: string | null;
    endDate?: string | null;
    timestamp: string;
    actor?: string | null;
  }>;
  comments?: CommentItem[];
}

interface ParsedAiField {
  label: string;
  value: string;
}

interface AiPrefillData {
  prompt?: string;
  parsedFields?: ParsedAiField[];
  files?: File[];
}

interface RequisitionDetailViewProps {
  onClose: () => void;
  onSave: (requisition: RequisitionRecord) => void;
  requisition?: RequisitionProp | null;
  mode: 'create' | 'edit' | 'view';
  isConfidential?: boolean;
  requisitionCategory?: string;
  useEditLayout?: boolean;
  onSubmitRef?: React.MutableRefObject<(() => void) | null>;
  aiPrefillData?: AiPrefillData | null;
  hideIdAndStatus?: boolean;
  isCloneMode?: boolean;
}

const AI_LABEL_TO_FIELD: Record<string, string> = {
  'job title': 'jobTitle',
  'client': 'client',
  'profit center client': 'client',
  'location': 'workLocation',
  'openings': 'numberOfOpenings',
  'language': 'languageRequirements',
  'shift': 'workShift',
  'hiring manager': 'hiringManager',
  'requisition owner': 'requisitionOwner',
  'vertical': 'vertical',
  'profit center': 'profitCenter',
  'functional area': 'functionalArea',
  'functional sub area': 'functionalSubArea',
  'cost center': 'costCenter',
  'target hire date': 'targetHireDate',
  'targeted salary': 'targetedSalary',
  'minimum salary': 'minimumSalary',
  'maximum salary': 'maximumSalary',
  'midpoint salary': 'midPointSalary',
  'tier': 'tier',
  'employee class': 'employeeClass',
  'trainer': 'trainer',
  'legal entity': 'legalEntity',
  'requisition type': 'requisitionType',
  'hiring manager team': 'hiringManagerTeam',
  'primary recruiter': 'primaryRecruiter',
  'recruiting team': 'recruitingTeam',
  'primary coordinator': 'primaryCoordinator',
  'coordinator team': 'coordinatorTeam',
  'competency indicator': 'competencyIndicator',
  'work in office': 'workInOffice',
  'hybrid': 'isHybrid',
  'onsite at iqor': 'onsiteAtLocation',
  'byod': 'byod',
};

const RADIO_FIELD_OPTIONS: Record<string, { options: string[]; default: string }> = {
  workInOffice: { options: ['Work in Office', 'Work at Home'], default: 'Work in Office' },
  isHybrid: { options: ['Yes', 'No'], default: 'No' },
  onsiteAtLocation: { options: ['Yes', 'No'], default: 'No' },
  byod: { options: ['Yes', 'No'], default: 'No' },
};

function normalizeRadioValue(key: string, raw: string): string | null {
  const cfg = RADIO_FIELD_OPTIONS[key];
  if (!cfg) return raw;
  const v = raw.trim();
  const exact = cfg.options.find((o) => o.toLowerCase() === v.toLowerCase());
  if (exact) return exact;
  if (cfg.options.includes('Yes') && cfg.options.includes('No')) {
    if (/^(y|yes|true|1)$/i.test(v)) return 'Yes';
    if (/^(n|no|false|0)$/i.test(v)) return 'No';
  }
  if (key === 'workInOffice') {
    if (/office|onsite|on-site|on site/i.test(v)) return 'Work in Office';
    if (/home|remote|wfh/i.test(v)) return 'Work at Home';
  }
  return cfg.default;
}

const DROPDOWN_OPTIONS: Record<string, string[]> = {
  languageRequirements: [
    'English', 'French', 'French/English', 'Other', 'Polish', 'Spanish', 'Spanish/English',
  ],
  competencyIndicator: ['Leading Department (LD)', 'Leading One Self (LO)', 'Leading Team (LT)', 'Leading Vision (LV)', 'Not Applicable (NA)', 'Leading Upper Team (UPS)'],
  workShift: ['Day Shift', 'Evening Shift', 'Mid Shift', 'Overnight Shift', 'Weekend Shift'],
};

const DROPDOWN_ALIASES: Record<string, Record<string, string>> = {
  languageRequirements: {
    'english - fluent': 'English',
    'english fluent': 'English',
    'fluent english': 'English',
    'spanish - fluent': 'Spanish',
    'fluent spanish': 'Spanish',
    'french - fluent': 'French',
    'fluent french': 'French',
    'polish - fluent': 'Polish',
    'fluent polish': 'Polish',
    'english and spanish': 'Spanish/English',
    'english and spanish - bilingual': 'Spanish/English',
    'english/spanish': 'Spanish/English',
    'spanish/english': 'Spanish/English',
    'bilingual english spanish': 'Spanish/English',
    'bilingual spanish english': 'Spanish/English',
    'english - fluent, spanish preferred': 'Spanish/English',
    'english and french': 'French/English',
    'english/french': 'French/English',
    'french/english': 'French/English',
    'bilingual english french': 'French/English',
    'bilingual french english': 'French/English',
  },
  competencyIndicator: {
    'entry': 'Entry Level',
    'entry level': 'Entry Level',
    'level 1': 'Entry Level',
    'beginner': 'Entry Level',
    'junior': 'Entry Level',
    'basic': 'Basic',
    'level 2': 'Intermediate',
    'intermediate': 'Intermediate',
    'mid': 'Intermediate',
    'mid-level': 'Intermediate',
    'level 3': 'Advanced',
    'advanced': 'Advanced',
    'senior': 'Advanced',
    'expert': 'Expert',
    'level 4': 'Expert',
    'level 5': 'Expert',
    'executive': 'Expert',
    'lead': 'Advanced',
  },
  workShift: {
    'day': 'Day Shift',
    'day shift': 'Day Shift',
    'morning': 'Day Shift',
    'morning shift': 'Day Shift',
    'flexible': 'Day Shift',
    'flex': 'Day Shift',
    'evening': 'Evening Shift',
    'evening shift': 'Evening Shift',
    'afternoon': 'Evening Shift',
    'afternoon shift': 'Evening Shift',
    'rotating': 'Evening Shift',
    'rotation': 'Evening Shift',
    'rotational': 'Evening Shift',
    'split': 'Evening Shift',
    'split shift': 'Evening Shift',
    'mid': 'Mid Shift',
    'mid shift': 'Mid Shift',
    'night': 'Overnight Shift',
    'night shift': 'Overnight Shift',
    'overnight': 'Overnight Shift',
    'overnight shift': 'Overnight Shift',
    'graveyard': 'Overnight Shift',
    'graveyard shift': 'Overnight Shift',
    'weekend': 'Weekend Shift',
    'weekend shift': 'Weekend Shift',
    'weekends': 'Weekend Shift',
  },
};

function normalizeDropdownValue(key: string, raw: string): string {
  const opts = DROPDOWN_OPTIONS[key];
  if (!opts) return raw;
  const v = raw.trim();
  const vLower = v.toLowerCase();
  const exact = opts.find((o) => o.toLowerCase() === vLower);
  if (exact) return exact;
  const aliases = DROPDOWN_ALIASES[key];
  if (aliases) {
    const aliasMatch = aliases[vLower];
    if (aliasMatch) return aliasMatch;
    const strippedLower = vLower.replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
    const aliasStripped = aliases[strippedLower];
    if (aliasStripped) return aliasStripped;
  }
  const forward = opts.find((o) => o.toLowerCase().includes(vLower));
  if (forward) return forward;
  const reverse = opts.find((o) => vLower.includes(o.toLowerCase()));
  if (reverse) return reverse;
  return opts[0];
}

function applyAiPrefill(
  base: ReturnType<typeof getInitialFormData>,
  prefill: AiPrefillData | null | undefined,
): ReturnType<typeof getInitialFormData> {
  if (!prefill?.parsedFields?.length) return base;
  const next = { ...base };
  for (const f of prefill.parsedFields) {
    const key = AI_LABEL_TO_FIELD[f.label.trim().toLowerCase()];
    if (!key) continue;
    const value = f.value;
    if (!value) continue;
    if (RADIO_FIELD_OPTIONS[key]) {
      const normalized = normalizeRadioValue(key, value);
      if (normalized != null) {
        (next as Record<string, string>)[key] = normalized;
      }
      continue;
    }
    if (DROPDOWN_OPTIONS[key]) {
      (next as Record<string, string>)[key] = normalizeDropdownValue(key, value);
      continue;
    }
    (next as Record<string, string>)[key] = value;
  }
  return next;
}

// Lookup arrays previously hardcoded here are now loaded from the database
// via useLookup('requisition_status' | 'employee_class' | 'work_shift' | 'sla_target')
// inside the component. SLA_TARGETS values come back as 'code' strings ('30',
// '60', '90'); display label is formatted at render site (`{t} days`).

const getInitialFormData = () => ({
  requisitionId: 'New',
  status: '',
  jobTitle: '',
  requisitionType: '',
  employeeClass: '',
  numberOfOpenings: '',
  hiringManager: '',
  workLocation: '',
  legalEntity: '',
  vertical: '',
  profitCenter: '',
  client: '',
  functionalArea: '',
  functionalSubArea: '',
  costCenter: '',
  targetHireDate: '',
  targetedSalary: '',
  workInOffice: '',
  isHybrid: '',
  onsiteAtLocation: '',
  byod: '',
  workShift: '',
  trainer: '',
  languageRequirements: '',
  competencyIndicator: '',
  requisitionOwner: 'Current User',
  minimumSalary: '',
  midPointSalary: '',
  maximumSalary: '',
  createdAt: new Date().toISOString().split('T')[0],
  hiringManagerTeam: '',
  primaryRecruiter: '',
  recruitingTeam: '',
  primaryCoordinator: '',
  coordinatorTeam: '',
  tier: '',
  finalApprovalDate: '',
  closeDate: '',
  lastUpdatedDate: '',
  isEmailNeeded: '',
  isTrainingInOffice: '',
  willHaveDirectReports: '',
  relocationAssistance: '',
  immigrationAssistance: '',
  travelRequired: '',
  isCallPhoneNeeded: '',
  isLaptopNeeded: '',
  isOpsInterviewRequired: '',
  trainingStartDate: '',
  trainingEndDate: '',
  programRequiresNesting: '',
  nestingStartDate: '',
  nestingEndDate: '',
  slaTarget: '',
  requisitionContext: '',
});



const sxTextField = formFieldSx;
const sxMultilineTextField = formMultilineFieldSx;
const sxSelectProps = formSelectProps;
const sxRadio = formRadioSx;
const sxRadioLabel = formRadioLabelSx;
const FieldLabel = FormFieldLabel;

const JOB_TITLE_CATEGORY_PARENT: Record<string, string> = {
  'Agent/Hourly': 'agent_hourly',
  'Exempt/Salaried': 'exempt_salaried',
  'Exempt': 'exempt_salaried',
  'Contingent Worker': 'contingent_worker',
};

const selectPlaceholderProps = (
  label: string,
  getOptionLabel?: (value: string) => string,
) => ({
  ...sxSelectProps,
  displayEmpty: true,
  renderValue: (selected: unknown) => {
    const sel = (selected as string) ?? '';
    if (!sel) {
      return (
        <span style={{ color: 'var(--text-primary-soft)' }}>
          {`Select your ${label}`}
        </span>
      );
    }
    return getOptionLabel ? getOptionLabel(sel) : sel;
  },
});

const ADDITIONAL_SECTION_FIELDS = new Set([
  'isEmailNeeded',
  'isTrainingInOffice',
  'willHaveDirectReports',
]);

// Single source of truth for the human-readable label of every validatable
// field. The form's FieldLabel/RadioField components consume these so the
// snackbar wording stays in sync with what the user sees on screen.
const FIELD_LABELS: Record<string, string> = {
  jobTitle: 'Job Title',
  requisitionType: 'Requisition Type',
  employeeClass: 'Employee Class',
  numberOfOpenings: 'Number Of Openings',
  hiringManager: 'Hiring Manager',
  workLocation: 'Work Location',
  legalEntity: 'Legal Entity',
  vertical: 'Vertical',
  profitCenter: 'Profit Center',
  functionalArea: 'Functional Area',
  functionalSubArea: 'Functional Sub Area',
  costCenter: 'Cost Center',
  targetHireDate: 'Target Hire Date',
  targetedSalary: 'Targeted Salary',
  workInOffice: 'Employee(s) will Work in Office',
  isHybrid: 'Will employee be hybrid',
  onsiteAtLocation: 'Able to be onsite at iQor locations',
  byod: 'BYOD',
  workShift: 'Work Shift',
  isEmailNeeded: 'Is email needed',
  isTrainingInOffice: 'Is training in office',
  willHaveDirectReports: 'Will have direct reports',
  trainingStartDate: 'Training Start Date',
  trainingEndDate: 'Training End Date',
  programRequiresNesting: 'Program Requires Nesting',
  nestingStartDate: 'Nesting Start Date',
  nestingEndDate: 'Nesting End Date',
};

// Top-to-bottom form order including non-required cascade-validated fields
// (legalEntity, vertical) so the snackbar lists errors in the order the user
// would scroll through them.
const VALIDATION_FIELD_ORDER = [
  'jobTitle',
  'requisitionType',
  'employeeClass',
  'numberOfOpenings',
  'hiringManager',
  'workLocation',
  'trainingStartDate',
  'trainingEndDate',
  'programRequiresNesting',
  'nestingStartDate',
  'nestingEndDate',
  'legalEntity',
  'vertical',
  'profitCenter',
  'functionalArea',
  'functionalSubArea',
  'costCenter',
  'targetHireDate',
  'targetedSalary',
  'workInOffice',
  'isHybrid',
  'onsiteAtLocation',
  'byod',
  'workShift',
  'isEmailNeeded',
  'isTrainingInOffice',
  'willHaveDirectReports',
] as const;

function buildValidationErrorMessage(
  _validationErrors: Record<string, string>,
): string {
  return 'All required fields must be completed.';
}

type FormDataShape = ReturnType<typeof getInitialFormData>;

interface FoundationItem {
  code: string;
  name: string;
  parentCode?: string;
  metadata?: Record<string, unknown> | null;
}

// ---------- Cascade helpers ----------
// Foundation-object relationships read from the metadata exposed by
// /api/foundation-objects. Pure functions so they can be reused from both
// `handleChange` and the AI pre-fill path.

function getLegalEntityCodeForLocation(
  workLocationCode: string,
  workLocations: FoundationItem[],
): string | null {
  if (!workLocationCode) return null;
  const wl = workLocations.find((w) => w.code === workLocationCode);
  const code = (wl?.metadata as Record<string, unknown> | undefined)?.[
    'legalEntityCode'
  ];
  return typeof code === 'string' && code ? code : null;
}

function getLegalEntitiesForLocation(
  workLocationCode: string,
  workLocations: FoundationItem[],
  legalEntities: FoundationItem[],
): FoundationItem[] {
  const leCode = getLegalEntityCodeForLocation(workLocationCode, workLocations);
  if (!leCode) return legalEntities;
  return legalEntities.filter((le) => le.code === leCode);
}

function getAllowedVerticalsForLegalEntity(
  legalEntityCode: string,
  legalEntities: FoundationItem[],
): string[] | null {
  if (!legalEntityCode) return null;
  const le = legalEntities.find((l) => l.code === legalEntityCode);
  const raw = (le?.metadata as Record<string, unknown> | undefined)?.[
    'allowedVerticals'
  ];
  if (Array.isArray(raw) && raw.length > 0) {
    return raw.filter((x): x is string => typeof x === 'string');
  }
  return null; // null => no restriction
}

function getVerticalsForLegalEntity(
  legalEntityCode: string,
  legalEntities: FoundationItem[],
  verticals: FoundationItem[],
): FoundationItem[] {
  const allowed = getAllowedVerticalsForLegalEntity(legalEntityCode, legalEntities);
  if (!allowed) return verticals;
  return verticals.filter((v) => allowed.includes(v.code));
}

function getProfitCentersForVertical(
  verticalCode: string,
  profitCenters: FoundationItem[],
): FoundationItem[] {
  if (!verticalCode) return profitCenters;
  return profitCenters.filter((pc) => pc.parentCode === verticalCode);
}

function getClientForProfitCenter(
  profitCenterCode: string,
  profitCenters: FoundationItem[],
): { code: string; name: string } | null {
  if (!profitCenterCode) return null;
  const pc = profitCenters.find((p) => p.code === profitCenterCode);
  const meta = (pc?.metadata ?? {}) as Record<string, unknown>;
  const code = meta['clientCode'];
  const name = meta['clientName'];
  if (typeof code === 'string' && code) {
    return { code, name: typeof name === 'string' ? name : '' };
  }
  return null;
}

function deriveCompetencyFromJobTitle(jobTitle: string): string {
  const t = (jobTitle || '').toLowerCase();
  if (!t) return '';
  if (/(chief|ceo|cto|cfo|coo|president(?!\s+of)|founder)/.test(t)) return 'Leading Vision (LV)';
  if (/(vp|vice president|svp|evp)/.test(t)) return 'Leading Upper Team (UPS)';
  if (/(director|head of|dept head|department head)/.test(t)) return 'Leading Department (LD)';
  if (/(manager|lead|principal|architect|supervisor)/.test(t)) return 'Leading Team (LT)';
  if (/(sr\.?|senior|jr\.?|junior|trainee|intern|entry|specialist|analyst|agent|associate|representative|clerk|assistant|coordinator)/.test(t)) return 'Leading One Self (LO)';
  return 'Not Applicable (NA)';
}

interface CascadeContext {
  workLocations: FoundationItem[];
  legalEntities: FoundationItem[];
  verticals: FoundationItem[];
  profitCenters: FoundationItem[];
  functionalSubAreas: FoundationItem[];
}

// Apply the cascade invariants to `data`. When `triggeredBy` is set, the
// matching parent's *children* are cleared if they are now invalid; otherwise
// only obviously stale derived values (Profit Center Client) are refreshed.
function applyCascade(
  data: FormDataShape,
  ctx: CascadeContext,
  triggeredBy?:
    | 'workLocation'
    | 'legalEntity'
    | 'vertical'
    | 'profitCenter'
    | 'functionalArea',
): FormDataShape {
  const next: FormDataShape = { ...data };

  // workLocation -> legalEntity
  if (next.workLocation) {
    const allowedLEs = getLegalEntitiesForLocation(
      next.workLocation,
      ctx.workLocations,
      ctx.legalEntities,
    );
    const leCodeForWL = getLegalEntityCodeForLocation(
      next.workLocation,
      ctx.workLocations,
    );
    if (
      next.legalEntity &&
      leCodeForWL &&
      !allowedLEs.some((l) => l.code === next.legalEntity)
    ) {
      if (triggeredBy === 'workLocation') next.legalEntity = '';
    }
    if (!next.legalEntity && allowedLEs.length === 1) {
      next.legalEntity = allowedLEs[0].code;
    }
  } else if (triggeredBy === 'workLocation') {
    next.legalEntity = '';
  }

  // legalEntity -> vertical
  if (next.legalEntity) {
    const allowed = getAllowedVerticalsForLegalEntity(
      next.legalEntity,
      ctx.legalEntities,
    );
    if (allowed && next.vertical && !allowed.includes(next.vertical)) {
      if (triggeredBy === 'workLocation' || triggeredBy === 'legalEntity') {
        next.vertical = '';
      }
    }
  } else if (triggeredBy === 'workLocation' || triggeredBy === 'legalEntity') {
    next.vertical = '';
  }

  // vertical -> profitCenter
  if (next.profitCenter) {
    const pc = ctx.profitCenters.find((p) => p.code === next.profitCenter);
    if (pc && next.vertical && pc.parentCode !== next.vertical) {
      if (
        triggeredBy === 'workLocation' ||
        triggeredBy === 'legalEntity' ||
        triggeredBy === 'vertical'
      ) {
        next.profitCenter = '';
      }
    }
  } else if (
    triggeredBy === 'workLocation' ||
    triggeredBy === 'legalEntity' ||
    triggeredBy === 'vertical'
  ) {
    next.profitCenter = '';
  }

  // profitCenter -> client (always derived)
  if (next.profitCenter) {
    const client = getClientForProfitCenter(next.profitCenter, ctx.profitCenters);
    next.client = client ? client.code : '';
  } else {
    next.client = '';
  }

  // functionalArea -> functionalSubArea
  if (next.functionalSubArea) {
    const fsa = ctx.functionalSubAreas.find(
      (f) => f.code === next.functionalSubArea,
    );
    if (fsa && next.functionalArea && fsa.parentCode !== next.functionalArea) {
      if (triggeredBy === 'functionalArea') next.functionalSubArea = '';
    }
  } else if (triggeredBy === 'functionalArea') {
    next.functionalSubArea = '';
  }

  return next;
}

interface ValidateCascadeOptions {
  workLocations?: FoundationItem[];
  legalEntities?: FoundationItem[];
  verticals?: FoundationItem[];
  profitCenters?: FoundationItem[];
  functionalSubAreas?: FoundationItem[];
}

const EDIT_MODE_LOCKED_FIELDS: ReadonlySet<string> = new Set([
  'jobTitle',
  'employeeClass',
  'workLocation',
  'legalEntity',
  'vertical',
  'profitCenter',
  'functionalArea',
  'functionalSubArea',
  'costCenter',
]);

function getLockedFieldsForMode(mode: 'create' | 'edit' | 'view'): ReadonlySet<string> | undefined {
  return mode === 'edit' ? EDIT_MODE_LOCKED_FIELDS : undefined;
}

function validateRequisition(
  data: FormDataShape,
  showWillHaveDirectReports: boolean,
  cascade?: ValidateCascadeOptions,
  lockedFields?: ReadonlySet<string>,
  showTrainingAndNesting: boolean = true,
): Record<string, string> {
  const isLocked = (field: string) => !!lockedFields?.has(field);
  const errs: Record<string, string> = {};
  const requireStr = (key: keyof FormDataShape, msg: string) => {
    const v = data[key];
    if (!v || !String(v).trim()) errs[key as string] = msg;
  };

  requireStr('jobTitle', 'Job Title is required');
  requireStr('requisitionType', "'Requisition Type' is required");
  requireStr('employeeClass', 'Employee Class is required');
  requireStr('hiringManager', 'Hiring Manager is required');

  const openings = Number(data.numberOfOpenings);
  if (
    !data.numberOfOpenings ||
    !Number.isFinite(openings) ||
    !Number.isInteger(openings) ||
    openings < 1 ||
    openings > 999
  ) {
    errs.numberOfOpenings =
      'Number of openings is required and must be within the range 1-999';
  }

  requireStr('workLocation', 'Work Location is required');
  requireStr('profitCenter', 'Profit Center is required');
  requireStr('functionalArea', 'Functional Area is required');
  requireStr('functionalSubArea', 'Functional Sub Area is required');
  requireStr('costCenter', 'Cost Center is required');
  requireStr('targetHireDate', 'Target Hire Date is required');

  const salary = Number(data.targetedSalary);
  if (!data.targetedSalary || !Number.isFinite(salary) || salary <= 0) {
    errs.targetedSalary = 'Target Salary is required and must be greater than 0';
  }

  requireStr('workInOffice', "'Employee(s) will Work in Office' is required");
  requireStr('isHybrid', "'Will employee be hybrid' is required");
  requireStr('onsiteAtLocation', "'Able to be onsite at iQor location' is required");
  requireStr('byod', "'Byod' is required");
  requireStr('workShift', 'Shift is required');
  requireStr('isEmailNeeded', "'Is email needed' is required");
  requireStr('isTrainingInOffice', "'Is Training in the office' is required");

  if (showWillHaveDirectReports) {
    requireStr('willHaveDirectReports', "'Will have direct reports' is required");
  }

  if (showTrainingAndNesting) {
    requireStr('trainingStartDate', 'Training Start Date is required');
    requireStr('trainingEndDate', 'Training End Date is required');
    requireStr('programRequiresNesting', "'Program Requires Nesting' is required");
    if (data.programRequiresNesting === 'Yes') {
      requireStr('nestingStartDate', 'Nesting Start Date is required');
      requireStr('nestingEndDate', 'Nesting End Date is required');
    }
  }

  if (
    !isLocked('legalEntity') &&
    cascade?.workLocations &&
    cascade?.legalEntities &&
    data.workLocation &&
    data.legalEntity
  ) {
    const allowed = getLegalEntitiesForLocation(
      data.workLocation,
      cascade.workLocations,
      cascade.legalEntities,
    );
    const leCodeForWL = getLegalEntityCodeForLocation(
      data.workLocation,
      cascade.workLocations,
    );
    if (leCodeForWL && !allowed.some((l) => l.code === data.legalEntity)) {
      errs.legalEntity = 'Legal Entity does not belong to the selected Work Location';
    }
  }
  if (
    !isLocked('vertical') &&
    cascade?.legalEntities &&
    cascade?.verticals &&
    data.legalEntity &&
    data.vertical
  ) {
    const allowed = getAllowedVerticalsForLegalEntity(data.legalEntity, cascade.legalEntities);
    if (allowed && !allowed.includes(data.vertical)) {
      errs.vertical = 'Vertical is not available for the selected Legal Entity';
    }
  }
  if (
    !isLocked('profitCenter') &&
    cascade?.profitCenters &&
    data.vertical &&
    data.profitCenter
  ) {
    const pc = cascade.profitCenters.find((p) => p.code === data.profitCenter);
    if (pc && pc.parentCode && pc.parentCode !== data.vertical) {
      errs.profitCenter = 'Profit Center does not belong to the selected Vertical';
    }
  }
  if (
    !isLocked('functionalSubArea') &&
    cascade?.functionalSubAreas &&
    data.functionalArea &&
    data.functionalSubArea
  ) {
    const fsa = cascade.functionalSubAreas.find((f) => f.code === data.functionalSubArea);
    if (fsa && fsa.parentCode && fsa.parentCode !== data.functionalArea) {
      errs.functionalSubArea =
        'Functional Sub Area does not belong to the selected Functional Area';
    }
  }

  return errs;
}

export function RequisitionDetailView({
  onClose,
  onSave,
  requisition,
  mode,
  isConfidential = false,
  requisitionCategory,
  useEditLayout = false,
  onSubmitRef,
  aiPrefillData,
  hideIdAndStatus = false,
  isCloneMode = false,
}: RequisitionDetailViewProps) {
  const [formData, setFormData] = useState(getInitialFormData());
  const { values: REQUISITION_STATUSES } = useLookup('requisition_status');
  const { values: EMPLOYEE_CLASSES } = useLookup('employee_class');
  const { values: WORK_SHIFTS } = useLookup('work_shift');
  const { values: LANGUAGE_REQUIREMENTS } = useLookup('language_requirement');
  const { values: COMPETENCY_INDICATORS } = useLookup('competency_indicator');
  const { values: trainerOptions } = useTrainers();
  const { options: slaTargetOptions } = useLookup('sla_target');
  const SLA_TARGETS = slaTargetOptions.map((o) => o.code);
  const [functionalAreas, setFunctionalAreas] = useState<FoundationItem[]>([]);
  const [functionalSubAreas, setFunctionalSubAreas] = useState<FoundationItem[]>([]);
  const [legalEntities, setLegalEntities] = useState<FoundationItem[]>([]);
  const [verticals, setVerticals] = useState<FoundationItem[]>([]);
  const [profitCenters, setProfitCenters] = useState<FoundationItem[]>([]);
  const [clients, setClients] = useState<FoundationItem[]>([]);
  const [costCenters, setCostCenters] = useState<FoundationItem[]>([]);
  const [workLocations, setWorkLocations] = useState<FoundationItem[]>([]);
  const [geoPayComponents, setGeoPayComponents] = useState<FoundationItem[]>([]);
  const [jobTitleOptions, setJobTitleOptions] = useState<Array<{ name: string; code: string }>>([]);
  // Draft input value while user is typing in the Job Title Autocomplete.
  // null = not editing; the displayed input falls back to the formatted "Name (Code)".
  const [jobTitleDraft, setJobTitleDraft] = useState<string | null>(null);
  const [hiringManagerOptions, setHiringManagerOptions] = useState<string[]>([]);
  const [requisitionOwnerOptions, setRequisitionOwnerOptions] = useState<string[]>([]);
  const [primaryRecruiterOptions, setPrimaryRecruiterOptions] = useState<string[]>([]);
  const [recruitingTeamOptions, setRecruitingTeamOptions] = useState<string[]>([]);
  const [primaryCoordinatorOptions, setPrimaryCoordinatorOptions] = useState<string[]>([]);
  const [coordinatorTeamOptions, setCoordinatorTeamOptions] = useState<string[]>([]);
  const [hiringManagerTeamOptions, setHiringManagerTeamOptions] = useState<string[]>([]);

  // Track whether the initial geo-pay salary fill has already been applied
  // for the current requisition load so it doesn't re-run on every render.
  const geoPayInitialApplied = useRef(false);

  // Track the most recent value the form auto-filled into Requisition Owner
  // from a Work Location's `requisitionOwnerDomainId`. We only overwrite the
  // owner field on subsequent location changes when the current value is
  // empty or still equals this previous auto-filled value, so a manual edit
  // by the user is preserved.
  const lastAutoFilledOwnerRef = useRef<string | null>(null);

  const wioTouchedFieldsRef = useRef<Set<string>>(new Set());

  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    details: true,
    additional: false,
    comments: false,
  });

  const [comments, setComments] = useState<CommentItem[]>([]);
  const [newComment, setNewComment] = useState('');

  const commentHistoryColumns: DataTableColumn<CommentItem>[] = [
    {
      id: 'action',
      label: 'Action',
      width: "var(--spacing-128)",
      render: (row, rowIndex) => {
        const actionLabel = row.action ?? (rowIndex === 0 ? 'Add' : 'Edit');
        return (
          <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)' }}>
            {actionLabel}
          </Typography>
        );
      },
    },
    {
      id: 'author',
      label: 'Comment By',
      width: "var(--spacing-192)",
      render: (row) => (
        <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)' }}>
          {row.author}
        </Typography>
      ),
    },
    {
      id: 'timestamp',
      label: 'Comment Date',
      width: "var(--spacing-192)",
      render: (row) => {
        const d = new Date(row.timestamp);
        const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
        const hours24 = d.getHours();
        const ampm = hours24 >= 12 ? 'PM' : 'AM';
        const hours12 = hours24 % 12 || 12;
        const minutes = String(d.getMinutes()).padStart(2, '0');
        const formatted = `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()} ${hours12}:${minutes}${ampm}`;
        return (
          <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)' }}>
            {formatted}
          </Typography>
        );
      },
    },
    {
      id: 'text',
      label: 'Comment',
      wrap: true,
      render: (row) => (
        <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
          {row.text}
        </Typography>
      ),
    },
  ];

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({ open: false, message: '', severity: 'success' });
  const fieldRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const setFieldRef = useCallback(
    (name: string) => (el: HTMLDivElement | null) => {
      fieldRefs.current[name] = el;
    },
    [],
  );


  const resolveFoCode = useCallback(
    (value: string, list: { code: string }[] | { code: string; name: string }[]) => {
      if (!value) return value;
      if ((list as { code: string }[]).some((x) => x.code === value)) return value;
      const byName = (list as { code: string; name: string }[]).find(
        (x) => x.name === value,
      );
      return byName ? byName.code : value;
    },
    [],
  );

  useEffect(() => {
    setFormData((prev) => {
      const next = { ...prev };
      let changed = false;
      const apply = (key: keyof typeof prev, list: { code: string; name: string }[]) => {
        if (!list.length) return;
        const cur = (prev[key] as string) || '';
        const resolved = resolveFoCode(cur, list);
        if (resolved !== cur) {
          (next as Record<string, unknown>)[key as string] = resolved;
          changed = true;
        }
      };
      apply('workLocation', workLocations);
      apply('legalEntity', legalEntities);
      apply('vertical', verticals);
      apply('profitCenter', profitCenters);
      apply('client', clients);
      apply('costCenter', costCenters);
      return changed ? next : prev;
    });
  }, [workLocations, legalEntities, verticals, profitCenters, clients, costCenters, resolveFoCode]);

  useEffect(() => {
    const fetchFoundationObjects = async () => {
      try {
        const response = await fetch('/api/foundation-objects');
        if (response.ok) {
          const data = await response.json();
          const byType = (type: string): FoundationItem[] => data
            .filter((obj: Record<string, unknown>) => obj.objectType === type)
            .map((obj: Record<string, unknown>) => ({
              code: obj.code as string,
              name: obj.name as string,
              parentCode: (obj.parentCode as string | undefined) ?? undefined,
              metadata: (obj.metadata as Record<string, unknown> | null) ?? null,
            }))
            .sort((a: FoundationItem, b: FoundationItem) => a.name.localeCompare(b.name));

          setFunctionalAreas(byType('functional_area').sort((a, b) => a.code.localeCompare(b.code)));
          setFunctionalSubAreas(byType('functional_sub_area').sort((a, b) => a.code.localeCompare(b.code)));
          setLegalEntities(byType('legal_entity'));
          setVerticals(byType('vertical'));
          setProfitCenters(byType('profit_center'));
          setClients(byType('client'));
          setCostCenters(byType('cost_center'));
          setWorkLocations(byType('work_location'));
          setGeoPayComponents(byType('geo_pay_component'));
        }
      } catch (error) {
        console.error('Error fetching foundation objects:', error);
      }
    };
    fetchFoundationObjects();
  }, []);

  // Load distinct Hiring Manager and Requisition Owner values from existing
  // requisitions for searchable suggestions. Cached for the lifetime of the form.
  useEffect(() => {
    const fetchDistinctValues = async () => {
      try {
        const [hmRes, roRes] = await Promise.all([
          fetch('/api/requisitions/distinct-values?field=hiringManager'),
          fetch('/api/requisitions/distinct-values?field=requisitionOwner'),
        ]);
        if (hmRes.ok) {
          const data = await hmRes.json();
          if (Array.isArray(data)) setHiringManagerOptions(data as string[]);
        }
        if (roRes.ok) {
          const data = await roRes.json();
          if (Array.isArray(data)) setRequisitionOwnerOptions(data as string[]);
        }
      } catch (error) {
        console.error('Error fetching distinct requisition values:', error);
      }
    };
    fetchDistinctValues();
  }, []);

  // Load job title suggestions based on requisition type:
  //   - Confidential: fetch from distinct-values (preserves existing behaviour)
  //   - Agent/Hourly, Exempt/Salaried, Contingent Worker: fetch canonical
  //     category-scoped list from foundation_objects
  // Re-fetches whenever the category or confidential flag changes.
  useEffect(() => {
    let cancelled = false;
    const fetchJobTitles = async () => {
      try {
        if (isConfidential) {
          // Preserve the original behaviour for Confidential requisitions.
          const res = await fetch('/api/requisitions/distinct-values?field=jobTitle');
          if (!res.ok || cancelled) return;
          const data = await res.json();
          if (cancelled) return;
          if (Array.isArray(data)) {
            const opts = (data as Array<unknown>).map((item) => {
              if (typeof item === 'string') return { name: item, code: '' };
              if (item && typeof item === 'object') {
                const obj = item as { name?: string; code?: string };
                return { name: (obj.name ?? '').toString(), code: (obj.code ?? '').toString() };
              }
              return { name: '', code: '' };
            }).filter((o) => o.name);
            setJobTitleOptions(opts);
          }
          return;
        }

        const parentCode = JOB_TITLE_CATEGORY_PARENT[requisitionCategory ?? ''];
        if (!parentCode) return;
        const res = await fetch(
          `/api/foundation-objects?type=job_title&parentCode=${encodeURIComponent(parentCode)}`,
        );
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (cancelled) return;
        if (Array.isArray(data)) {
          const opts = (data as Array<{ name?: string; code?: string }>)
            .map((r) => ({ name: (r.name ?? '').trim(), code: (r.code ?? '').toString() }))
            .filter((o) => o.name)
            .sort((a, b) => a.name.localeCompare(b.name));
          setJobTitleOptions(opts);
        }
      } catch (err) {
        console.error('Error fetching job titles:', err);
      }
    };
    fetchJobTitles();
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requisitionCategory, isConfidential]);

  useEffect(() => {
    let cancelled = false;
    const fetchTeamOptions = async () => {
      try {
        const response = await fetch('/api/requisitions/team-options');
        if (!response.ok) return;
        const data = await response.json();
        if (cancelled) return;
        const asStrings = (v: unknown): string[] =>
          Array.isArray(v)
            ? v.filter((x): x is string => typeof x === 'string' && x.trim() !== '')
            : [];
        setPrimaryRecruiterOptions(asStrings(data.primaryRecruiters));
        setRecruitingTeamOptions(asStrings(data.recruitingTeams));
        setPrimaryCoordinatorOptions(asStrings(data.primaryCoordinators));
        setCoordinatorTeamOptions(asStrings(data.coordinatorTeams));
        setHiringManagerTeamOptions(asStrings(data.hiringManagerTeams));
      } catch (error) {
        console.error('Error fetching requisition team options:', error);
      }
    };
    fetchTeamOptions();
    return () => {
      cancelled = true;
    };
  }, []);

  // Once foundation data has loaded, normalize formData via the cascade so
  // derived values (Profit Center Client, single-match Legal Entity) are
  // populated for AI prefill or stored requisitions.
  useEffect(() => {
    if (workLocations.length === 0 && legalEntities.length === 0) return;
    setFormData((prev) => {
      const next = applyCascade(prev as FormDataShape, {
        workLocations,
        legalEntities,
        verticals,
        profitCenters,
        functionalSubAreas,
      });
      const sameKeys: (keyof FormDataShape)[] = [
        'legalEntity',
        'vertical',
        'profitCenter',
        'client',
        'functionalSubArea',
      ];
      const changed = sameKeys.some((k) => next[k] !== (prev as FormDataShape)[k]);
      return changed ? next : prev;
    });
  }, [workLocations, legalEntities, verticals, profitCenters, functionalSubAreas]);

  // Reset the geo-pay-initial-applied guard whenever the context changes so a
  // newly opened requisition (or a mode switch) gets a fresh fill pass.
  useEffect(() => {
    geoPayInitialApplied.current = false;
  }, [requisition, mode, isCloneMode]);

  // On initial load: if the work location is set but salary fields are empty,
  // fill them from geo pay data. Only runs once per requisition load (guarded
  // by the ref above) and never in view mode (view mode is read-only display).
  useEffect(() => {
    if (geoPayInitialApplied.current) return;
    if (mode === 'view') return;
    if (!workLocations.length || !geoPayComponents.length) return;

    setFormData((prev) => {
      if (!prev.workLocation) return prev;
      const geoPayInfo = getGeoPayForLocation(prev.workLocation, workLocations, geoPayComponents);
      if (!geoPayInfo) return prev;

      const allFilled =
        prev.minimumSalary && parseFloat(prev.minimumSalary) > 0 &&
        prev.midPointSalary && parseFloat(prev.midPointSalary) > 0 &&
        prev.maximumSalary && parseFloat(prev.maximumSalary) > 0;
      if (allFilled) return prev;

      geoPayInitialApplied.current = true;
      return applyGeoPayToSalaryFields(prev as ReturnType<typeof getInitialFormData>, geoPayInfo, { onlyIfEmpty: true }) as typeof prev;
    });
  }, [formData.workLocation, workLocations, geoPayComponents, mode]);

  useEffect(() => {
    if (requisition && (mode === 'edit' || mode === 'view' || (mode === 'create' && isCloneMode))) {
      setFormData({
        requisitionId: (requisition.requisitionId as string) || '',
        status: (requisition.status as string) || 'N/A',
        jobTitle: (requisition.jobTitle as string) || '',
        requisitionType: (requisition.requisitionType as string) || '',
        employeeClass: (requisition.employeeClass as string) || '',
        numberOfOpenings: (requisition.numberOfOpenings as string) || '',
        hiringManager: (requisition.hiringManager as string) || '',
        workLocation: (requisition.workLocation as string) || '',
        legalEntity: (requisition.legalEntity as string) || '',
        vertical: (requisition.vertical as string) || '',
        profitCenter: (requisition.profitCenter as string) || '',
        client: (requisition.client as string) || '',
        functionalArea: (requisition.functionalArea as string) || '',
        functionalSubArea: (requisition.functionalSubArea as string) || '',
        costCenter: (requisition.costCenter as string) || '',
        targetHireDate: (requisition.targetHireDate as string) || '',
        targetedSalary: (requisition.targetedSalary as string) || '',
        workInOffice: (requisition.workInOffice as string) || 'Work in Office',
        isHybrid: (requisition.isHybrid as string) || 'No',
        onsiteAtLocation: (requisition.onsiteAtLocation as string) || 'No',
        byod: (requisition.byod as string) || 'No',
        workShift: (requisition.workShift as string) || '',
        trainer: (requisition.trainer as string) || '',
        languageRequirements: (requisition.languageRequirements as string) || '',
        competencyIndicator: deriveCompetencyFromJobTitle((requisition.jobTitle as string) || '') || (requisition.competencyIndicator as string) || '',
        requisitionOwner: (requisition.requisitionOwner as string) || '',
        minimumSalary: (requisition.minimumSalary as string) || '',
        midPointSalary: (requisition.midPointSalary as string) || '',
        maximumSalary: (requisition.maximumSalary as string) || '',
        createdAt: (() => {
          const raw = (requisition.createdAt as string | Date | undefined)
            ?? ((requisition as RequisitionRecord).createdDate as string | Date | undefined);
          if (!raw) return new Date().toISOString().split('T')[0];
          try {
            return new Date(raw).toISOString().split('T')[0];
          } catch {
            return new Date().toISOString().split('T')[0];
          }
        })(),
        hiringManagerTeam: (requisition.hiringManagerTeam as string) || '',
        primaryRecruiter: (requisition.primaryRecruiter as string) || '',
        recruitingTeam: (requisition.recruitingTeam as string) || '',
        primaryCoordinator: (requisition.primaryCoordinator as string) || '',
        coordinatorTeam: (requisition.coordinatorTeam as string) || '',
        tier: (requisition.tier as string) || '',
        finalApprovalDate: (requisition.finalApprovalDate as string) || '',
        closeDate: (requisition.closeDate as string) || '',
        lastUpdatedDate: (requisition.lastUpdatedDate as string) || '',
        isEmailNeeded: (requisition.isEmailNeeded as string) || 'No',
        isTrainingInOffice: (requisition.isTrainingInOffice as string) || 'No',
        willHaveDirectReports: (requisition.willHaveDirectReports as string) || 'No',
        relocationAssistance: (requisition.relocationAssistance as string) || 'No',
        immigrationAssistance: (requisition.immigrationAssistance as string) || 'No',
        travelRequired: (requisition.travelRequired as string) || 'No',
        isCallPhoneNeeded: (requisition.isCallPhoneNeeded as string) || 'No',
        isLaptopNeeded: (requisition.isLaptopNeeded as string) || 'No',
        isOpsInterviewRequired: (requisition.isOpsInterviewRequired as string) || 'No',
        trainingStartDate: (requisition.trainingStartDate as string) || '',
        trainingEndDate: (requisition.trainingEndDate as string) || '',
        programRequiresNesting: (requisition.programRequiresNesting as string) || 'No',
        nestingStartDate: (requisition.nestingStartDate as string) || '',
        nestingEndDate: (requisition.nestingEndDate as string) || '',
        slaTarget: (requisition.slaTarget as string) || '',
        requisitionContext: (requisition.requisitionContext as string) || '',
      });

      const existingComments = requisition.comments;
      if (Array.isArray(existingComments) && existingComments.length > 0) {
        setComments(existingComments as CommentItem[]);
      } else {
        setComments(DEMO_COMMENTS);
      }
    } else if (mode === 'create') {
      setFormData(applyAiPrefill(getInitialFormData(), aiPrefillData));
      setComments([]);
    }
    wioTouchedFieldsRef.current = new Set();
    if (aiPrefillData?.parsedFields?.length) {
      for (const f of aiPrefillData.parsedFields) {
        const key = AI_LABEL_TO_FIELD[f.label.trim().toLowerCase()];
        if ((key === 'isHybrid' || key === 'onsiteAtLocation') && f.value) {
          wioTouchedFieldsRef.current.add(key);
        }
      }
    }
    // Treat the stored Requisition Owner as user-authored so reopening a
    // requisition does not allow a Work Location change to overwrite it.
    lastAutoFilledOwnerRef.current = null;
    setErrors({});
  }, [requisition, mode, isConfidential, aiPrefillData, isCloneMode]);

  const cascadeFields = new Set([
    'workLocation',
    'legalEntity',
    'vertical',
    'profitCenter',
    'functionalArea',
  ]);

  useEffect(() => {
    if (!formData.employeeClass) return;
    if (EMPLOYEE_CLASSES.length === 0) return;
    const isContingentReq = requisitionCategory === 'Contingent Worker';
    const currentIsContingent = /contingent/i.test(formData.employeeClass);
    if (isContingentReq !== currentIsContingent) {
      setFormData((prev) => ({ ...prev, employeeClass: '' }));
    }
  }, [requisitionCategory, formData.employeeClass, EMPLOYEE_CLASSES]);

  const handleChange = (field: string, value: string) => {
    // Profit Center Client is read-only/derived; ignore direct edits.
    if (field === 'client') return;

    if (field === 'isHybrid' || field === 'onsiteAtLocation') {
      wioTouchedFieldsRef.current.add(field);
    }

    setFormData((prev) => {
      let updated: FormDataShape = { ...prev, [field]: value } as FormDataShape;

      if (cascadeFields.has(field)) {
        updated = applyCascade(
          updated,
          {
            workLocations,
            legalEntities,
            verticals,
            profitCenters,
            functionalSubAreas,
          },
          field as
            | 'workLocation'
            | 'legalEntity'
            | 'vertical'
            | 'profitCenter'
            | 'functionalArea',
        );
      }

      if (field === 'workInOffice' && value === 'Work in Office') {
        updated.onsiteAtLocation = 'Yes';
        updated.isHybrid = 'No';
      }

      if (field === 'workLocation' && value) {
        const geoPayInfo = getGeoPayForLocation(value, workLocations, geoPayComponents);
        updated = applyGeoPayToSalaryFields(updated, geoPayInfo, { onlyIfEmpty: true }) as FormDataShape;

        const wl = workLocations.find((w) => w.code === value);
        const ownerId = (wl?.metadata as Record<string, unknown> | undefined)?.[
          'requisitionOwnerDomainId'
        ];
        if (typeof ownerId === 'string' && ownerId) {
          const currentOwner = (prev.requisitionOwner || '').trim();
          const previousAuto = lastAutoFilledOwnerRef.current;
          if (
            !currentOwner ||
            currentOwner === 'Current User' ||
            (previousAuto && currentOwner === previousAuto)
          ) {
            updated.requisitionOwner = ownerId;
            lastAutoFilledOwnerRef.current = ownerId;
          }
        }
      }

      if (field === 'requisitionOwner') {
        // The user typed/edited the owner directly => stop tracking auto-fill
        // so the next Work Location change does not clobber it.
        lastAutoFilledOwnerRef.current = null;
      }

      if (field === 'programRequiresNesting' && value !== 'Yes') {
        updated.nestingStartDate = '';
        updated.nestingEndDate = '';
      }

      if (field === 'minimumSalary' || field === 'maximumSalary') {
        const minVal = parseFloat(field === 'minimumSalary' ? value : updated.minimumSalary);
        const maxVal = parseFloat(field === 'maximumSalary' ? value : updated.maximumSalary);
        if (!Number.isNaN(minVal) && !Number.isNaN(maxVal) && minVal > 0 && maxVal > 0) {
          updated.midPointSalary = String(Math.round((minVal + maxVal) / 2));
        }
      }

      if (field === 'jobTitle') {
        const derived = deriveCompetencyFromJobTitle(value);
        if (derived) updated.competencyIndicator = derived;
      }

      if ((field === 'workLocation' || field === 'profitCenter') && updated.costCenter) {
        const stillValid =
          updated.workLocation &&
          updated.profitCenter &&
          costCenters.some(
            (cc) =>
              cc.code === updated.costCenter &&
              cc.parentCode === updated.profitCenter &&
              (cc.metadata as Record<string, unknown> | null | undefined)?.workLocationCode ===
                updated.workLocation,
          );
        if (!stillValid) {
          updated.costCenter = '';
        }
      }

      return updated;
    });

    setErrors((prev) => {
      if (Object.keys(prev).length === 0) return prev;
      const showWill =
        (isConfidential ? 'Confidential' : (requisitionCategory || 'Agent/Hourly')) !==
        'Agent/Hourly';
      let speculative: FormDataShape = { ...formData, [field]: value } as FormDataShape;
      if (cascadeFields.has(field)) {
        speculative = applyCascade(
          speculative,
          { workLocations, legalEntities, verticals, profitCenters, functionalSubAreas },
          field as
            | 'workLocation'
            | 'legalEntity'
            | 'vertical'
            | 'profitCenter'
            | 'functionalArea',
        );
      }
      if (field === 'workInOffice' && value === 'Work in Office') {
        speculative.onsiteAtLocation = 'Yes';
        speculative.isHybrid = 'No';
      }
      const fresh = validateRequisition(
        speculative,
        showWill,
        {
          workLocations,
          legalEntities,
          verticals,
          profitCenters,
          functionalSubAreas,
        },
        getLockedFieldsForMode(mode),
        (isConfidential ? 'Confidential' : (requisitionCategory || 'Agent/Hourly')) === 'Agent/Hourly',
      );
      const next = { ...prev };
      let changed = false;
      const reconcile = (key: string) => {
        if (fresh[key]) {
          if (next[key] !== fresh[key]) {
            next[key] = fresh[key];
            changed = true;
          }
        } else if (next[key]) {
          delete next[key];
          changed = true;
        }
      };
      reconcile(field);
      // Cascade can clear/invalidate downstream fields; reconcile them too.
      ['legalEntity', 'vertical', 'profitCenter', 'functionalSubArea', 'client', 'nestingStartDate', 'nestingEndDate'].forEach(reconcile);
      return changed ? next : prev;
    });
  };

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };


  const generateConfidentialLink = () => {
    const linkId = `conf-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    const baseUrl = window.location.origin;
    const link = `${baseUrl}/apply/${linkId}`;
    return { linkId, link };
  };

  const handleSubmit = async () => {
    const showWill =
      (isConfidential ? 'Confidential' : (requisitionCategory || 'Agent/Hourly')) !==
      'Agent/Hourly';
    const validationErrors = validateRequisition(
      formData as FormDataShape,
      showWill,
      {
        workLocations,
        legalEntities,
        verticals,
        profitCenters,
        functionalSubAreas,
      },
      getLockedFieldsForMode(mode),
      (isConfidential ? 'Confidential' : (requisitionCategory || 'Agent/Hourly')) === 'Agent/Hourly',
    );
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setSnackbar({
        open: true,
        message: buildValidationErrorMessage(validationErrors),
        severity: 'error',
      });
      const firstField = VALIDATION_FIELD_ORDER.find((f) => validationErrors[f]);
      if (firstField) {
        const inAdditional = ADDITIONAL_SECTION_FIELDS.has(firstField);
        setExpandedSections((prev) => ({
          ...prev,
          details: inAdditional ? prev.details : true,
          additional: inAdditional ? true : prev.additional,
        }));
        setTimeout(() => {
          const el = fieldRefs.current[firstField];
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            const focusable = el.querySelector(
              'input:not([type=hidden]), textarea, [role="radio"]',
            ) as HTMLElement | null;
            focusable?.focus();
          }
        }, 50);
      }
      return;
    }

    const SEQ_FALLBACK_START = 56013;
    let nextRequisitionId = formData.requisitionId;
    if (mode === 'create' && !isCloneMode) {
      try {
        const res = await fetch('/api/requisitions');
        const allRequisitions = res.ok ? await res.json() : [];
        const pattern = /^\d{5}$/;
        let maxSeq: number | null = null;
        for (const req of allRequisitions) {
          const id = (req.requisitionId as string) || '';
          if (pattern.test(id)) {
            const seq = parseInt(id, 10);
            if (maxSeq === null || seq > maxSeq) maxSeq = seq;
          }
        }
        nextRequisitionId = maxSeq === null ? String(SEQ_FALLBACK_START) : String(maxSeq + 1);
      } catch {
        nextRequisitionId = String(SEQ_FALLBACK_START);
      }
    }

    const normalizedFoundationFields = {
      workLocation: resolveFoCode(formData.workLocation || '', workLocations),
      legalEntity: resolveFoCode(formData.legalEntity || '', legalEntities),
      vertical: resolveFoCode(formData.vertical || '', verticals),
      profitCenter: resolveFoCode(formData.profitCenter || '', profitCenters),
      client: resolveFoCode(formData.client || '', clients),
      costCenter: resolveFoCode(formData.costCenter || '', costCenters),
    };

    const trimmedDraft = newComment.trim();
    const trimmedOwner = (formData.requisitionOwner || '').trim();
    const draftAuthor =
      trimmedOwner && trimmedOwner !== 'Current User' ? trimmedOwner : 'Current User';
    const draftComment: CommentItem | null = trimmedDraft
      ? {
          id: `cmt-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          author: draftAuthor,
          text: trimmedDraft,
          timestamp: new Date().toISOString(),
          action: mode === 'create' ? 'Add' : 'Edit',
        }
      : null;
    const commentsForSave = draftComment ? [...comments, draftComment] : comments;

    const newRequisition: RequisitionRecord = {
      ...formData,
      ...normalizedFoundationFields,
      id: (requisition?.id as string) || crypto.randomUUID(),
      requisitionId: nextRequisitionId,
      status: formData.status || 'Pending Approval',
      createdAt: (requisition?.createdAt as string) || new Date().toISOString().split('T')[0],
      comments: commentsForSave,
    };

    if (isConfidential && !isCloneMode) {
      const { linkId, link } = generateConfidentialLink();
      newRequisition.isConfidential = true;
      newRequisition.confidentialLink = link;
      newRequisition.confidentialLinkId = linkId;
      newRequisition.jobPostingLinkId = linkId;
      newRequisition.posting = 'Confidential';
      newRequisition.status = 'Open';
    } else if (isConfidential && isCloneMode) {
      // Cloning a confidential requisition: it goes into Pending Approval
      // with a fresh (unshared) link id. We still mint a jobPostingLinkId
      // up-front so the invariant "posting='Confidential' => non-null
      // jobPostingLinkId" holds even before approval, and the final
      // confidentialLink can be derived later when the clone is opened.
      const cloneLinkId = crypto.randomUUID();
      newRequisition.isConfidential = true;
      newRequisition.posting = 'Confidential';
      newRequisition.status = 'Pending Approval';
      newRequisition.confidentialLink = null;
      newRequisition.confidentialLinkId = null;
      newRequisition.jobPostingLinkId = cloneLinkId;
    }

    const requiresApproval = !isConfidential && mode === 'create' && newRequisition.status === 'Pending Approval';
    if (requiresApproval) {
      setPendingRequisition(newRequisition);
      setPendingDraftComment(draftComment);
      setApprovalModalOpen(true);
      return;
    }

    onSave(newRequisition);
    if (draftComment) {
      setComments(commentsForSave);
      setNewComment('');
    }
  };

  const [approvalModalOpen, setApprovalModalOpen] = useState(false);
  const [approvalModalView, setApprovalModalView] = useState<'approvers' | 'history'>('approvers');
  const [pendingRequisition, setPendingRequisition] = useState<RequisitionRecord | null>(null);
  const [pendingDraftComment, setPendingDraftComment] = useState<CommentItem | null>(null);

  useEffect(() => {
    if (approvalModalOpen) setApprovalModalView('approvers');
  }, [approvalModalOpen]);

  const approvalSteps = useMemo(() => ([
    { name: 'HR Operations', approver: 'HR Operations Team', status: 'Pending' as const },
    { name: 'Finance', approver: 'Finance Business Partner', status: 'Pending' as const },
    { name: 'Hiring Director', approver: formData.requisitionOwner || 'Department Director', status: 'Pending' as const },
    { name: 'Final Approval', approver: 'VP, People Operations', status: 'Pending' as const },
  ]), [formData.requisitionOwner]);

  const handleConfirmApproval = () => {
    if (pendingRequisition) {
      onSave(pendingRequisition);
      if (pendingDraftComment) {
        setComments((prev) => [...prev, pendingDraftComment]);
        setNewComment('');
      }
    }
    setApprovalModalOpen(false);
    setPendingRequisition(null);
    setPendingDraftComment(null);
  };

  useEffect(() => {
    if (onSubmitRef) {
      onSubmitRef.current = handleSubmit;
    }
    return () => {
      if (onSubmitRef) {
        onSubmitRef.current = null;
      }
    };
  });

  const isViewMode = mode === 'view';
  const isEditingExisting = mode === 'edit';
  const categoryLabel = isConfidential ? 'Confidential' : (requisitionCategory || 'Agent/Hourly');
  const isAgentHourly = categoryLabel === 'Agent/Hourly';
  const isPendingApproval = formData.status === 'Pending Approval' || (mode === 'create' && !formData.status);

  const sxGrid4 = {
    display: 'grid',
    gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)', lg: 'repeat(4, 1fr)' },
    gap: 'var(--spacing-24)',
    alignItems: 'start',
  };

  const sxRadioGroupRow = {
    minHeight: 'var(--spacing-48)',
    alignItems: 'center',
    flexWrap: 'nowrap' as const,
  };

  const RadioField = ({
    name,
    label,
    required,
    value,
    onChange,
    options = ['Yes', 'No'],
    error,
    disabled,
  }: {
    name?: string;
    label: string;
    required?: boolean;
    value: string;
    onChange: (v: string) => void;
    options?: string[];
    error?: string;
    disabled?: boolean;
  }) => (
    <Box
      ref={name ? setFieldRef(name) : undefined}
      data-testid={`requisition-detail__radio-${name || label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`}
    >
      <FieldLabel text={label} required={required} error={!!error} />
      <FormControl component="fieldset" disabled={isViewMode || disabled} sx={{ width: '100%' }} error={!!error}>
        <RadioGroup row value={value} onChange={(e) => onChange(e.target.value)} sx={sxRadioGroupRow}>
          {options.map((opt) => (
            <FormControlLabel
              key={opt}
              value={opt}
              control={<Radio sx={sxRadio} data-testid={`requisition-detail__radio-${name || label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${opt.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`} />}
              label={<span className="font-style-11">{opt}</span>}
              sx={sxRadioLabel}
            />
          ))}
        </RadioGroup>
      </FormControl>
      <FormFieldError message={error} />
    </Box>
  );

  const sxAccordion = {
    backgroundColor: 'var(--background-paper-main)',
    borderRadius: 'var(--border-radius-8)',
    border: 'var(--stroke-1) solid var(--border-neutral-soft)',
    mb: 'var(--spacing-16)',
    overflow: 'hidden',
    boxShadow: 'none',
    '&:before': { display: 'none' },
    '&.Mui-expanded': { margin: '0 0 var(--spacing-16) 0' },
  };

  const sxAccordionSummary = {
    px: 'var(--spacing-20)',
    py: 'var(--spacing-4)',
    backgroundColor: 'var(--background-neutral-subtle)',
    borderBottom: 'var(--stroke-1) solid var(--border-neutral-soft)',
    minHeight: 'var(--spacing-48)',
    '&.Mui-expanded': { minHeight: 'var(--spacing-48)' },
    '& .MuiAccordionSummary-content': { margin: 'var(--spacing-8) 0' },
    '& .MuiAccordionSummary-content.Mui-expanded': { margin: 'var(--spacing-8) 0' },
  };

  const sxSectionTitle = {
    color: 'var(--text-primary-hard)',
  };

  // ---------- Cascade-aware derived option lists ----------
  const availableLegalEntities = formData.workLocation
    ? getLegalEntitiesForLocation(formData.workLocation, workLocations, legalEntities)
    : legalEntities;
  const availableVerticals = formData.legalEntity
    ? getVerticalsForLegalEntity(formData.legalEntity, legalEntities, verticals)
    : verticals;
  const availableProfitCenters = formData.vertical
    ? getProfitCentersForVertical(formData.vertical, profitCenters)
    : profitCenters;
  const availableSubAreas = formData.functionalArea
    ? functionalSubAreas.filter((fsa) => fsa.parentCode === formData.functionalArea)
    : functionalSubAreas;
  const availableCostCenters = useMemo(() => {
    if (!formData.workLocation || !formData.profitCenter) return [];
    return costCenters.filter(
      (cc) =>
        cc.parentCode === formData.profitCenter &&
        (cc.metadata as Record<string, unknown> | null | undefined)?.workLocationCode ===
          formData.workLocation,
    );
  }, [costCenters, formData.workLocation, formData.profitCenter]);
  const profitCenterClient = getClientForProfitCenter(formData.profitCenter, profitCenters);
  const geoPay = useMemo(() => getGeoPayForLocation(formData.workLocation, workLocations, geoPayComponents), [formData.workLocation, workLocations, geoPayComponents]);
  const salaryCurrency = getCurrencySymbol(geoPay?.currency);


  // Build the option list for a string-based searchable Autocomplete. If the
  // current value isn't in the fetched list (e.g. an older requisition has a
  // value no longer in use), keep it as a selectable entry so the field
  // doesn't appear blank or trigger an out-of-options warning.
  const buildAutocompleteOptions = (
    options: string[],
    currentValue: string,
  ): string[] => {
    if (currentValue && !options.includes(currentValue)) {
      return [currentValue, ...options];
    }
    return options;
  };

  // Searchable Autocomplete for foundation-item dropdowns (Legal Entity,
  // Vertical, Functional Area, Functional Sub Area). Renders each option as
  // `Name (Code)` and matches typed text against both name and code.
  const renderFoundationAutocomplete = (props: {
    field:
      | 'legalEntity'
      | 'vertical'
      | 'functionalArea'
      | 'functionalSubArea'
      | 'workLocation'
      | 'profitCenter'
      | 'costCenter';
    options: FoundationItem[];
    value: string;
    placeholder: string;
    disabled: boolean;
    error: boolean;
  }) => {
    const { field, options, value, placeholder, disabled, error } = props;
    const optionsWithStale = (() => {
      if (value && !options.some((o) => o.code === value)) {
        return [{ code: value, name: value } as FoundationItem, ...options];
      }
      return options;
    })();
    const selected = value
      ? (optionsWithStale.find((o) => o.code === value) ?? null)
      : null;
    return (
      <Autocomplete<FoundationItem, false, false, false>
        options={optionsWithStale}
        value={selected}
        onChange={(_, newValue) => handleChange(field, newValue ? newValue.code : '')}
        getOptionLabel={(o) => formatNameCode(o.name, o.code)}
        isOptionEqualToValue={(o, v) => o.code === v.code}
        filterOptions={(opts, state) => {
          const q = state.inputValue.trim().toLowerCase();
          if (!q) return opts;
          return opts.filter(
            (o) =>
              o.name.toLowerCase().includes(q) ||
              o.code.toLowerCase().includes(q),
          );
        }}
        renderOption={(liProps, o) => {
          const { key, ...rest } = liProps as React.HTMLAttributes<HTMLLIElement> & { key?: React.Key };
          return (
            <li key={key} {...rest} className={`${rest.className ?? ''} font-style-11`}>{formatNameCode(o.name, o.code)}</li>
          );
        }}
        disabled={disabled}
        fullWidth
        sx={formAutocompleteSx}
        slotProps={formAutocompleteSlotProps}
        renderInput={(params) => (
          <TextField
            {...params}
            error={error}
            placeholder={placeholder}
            inputProps={{ ...params.inputProps, className: 'font-style-9' }}
          />
        )}
        data-testid={`requisition-detail__field-${field}`}
      />
    );
  };

  return (
    <Box sx={{
      minHeight: '100%',
      flex: useEditLayout ? 1 : undefined,
      overflow: useEditLayout ? 'auto' : undefined,
      scrollbarWidth: 'thin',
      scrollbarColor: 'var(--background-primary-soft) transparent',
      '&::-webkit-scrollbar': { width: 'var(--spacing-4)', backgroundColor: 'transparent' },
      '&::-webkit-scrollbar-track': { backgroundColor: 'transparent', border: 'none' },
      '&::-webkit-scrollbar-thumb': { backgroundColor: 'var(--background-primary-soft)', borderRadius: 'var(--border-radius-4)', border: 'none' },
    }}>
      {!useEditLayout && (
        <Box sx={{
          px: 'var(--spacing-24)',
          pt: 'var(--spacing-16)',
          pb: 'var(--spacing-12)',
          backgroundColor: 'var(--background-paper-main)',
        }}>
          <PageBreadcrumb
            onBack={onClose}
            segments={
              mode === 'create'
                ? [
                    { label: 'Requisitions', onClick: onClose },
                    { label: 'New Requisition' },
                  ]
                : [
                    { label: 'Requisitions', onClick: onClose },
                    { label: `${formData.requisitionId} — ${formData.jobTitle}` },
                  ]
            }
          />
        </Box>
      )}

      <Box sx={{ px: 'var(--spacing-40)', py: 'var(--spacing-40)' }}>

        {isConfidential && (
          <Box sx={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 'var(--spacing-8)',
            p: 'var(--spacing-12) var(--spacing-16)',
            backgroundColor: 'var(--background-info-subtle)',
            borderRadius: 'var(--border-radius-8)',
            mb: 'var(--spacing-16)',
            border: 'var(--stroke-1) solid var(--border-secondary-soft)',
          }}>
            <Box
              component="span"
              sx={{
                display: 'inline-block',
                width: "var(--spacing-20)",
                height: "var(--spacing-20)",
                minWidth: "var(--spacing-20)",
                minHeight: "var(--spacing-20)",
                flexShrink: 0,
                backgroundColor: 'var(--background-primary-main)',
                mask: `url("${LockBorderFilledUrl}") no-repeat center`,
                maskSize: 'contain',
                WebkitMask: `url("${LockBorderFilledUrl}") no-repeat center`,
                WebkitMaskSize: 'contain',
              }}
            />
            <Typography className="font-style-11" sx={{ color: 'var(--text-primary-hard)' }}>
              This requisition is confidential and will not be publicly posted. Candidates can be manually assigned using the Assign Candidate action.
            </Typography>
          </Box>
        )}

        {/* ── DETAILS SECTION ── */}
        <Box data-testid="requisition-detail__section-details" sx={{ mb: 'var(--spacing-24)' }}>
          <Typography sx={{ ...sxSectionTitle, mb: 'var(--spacing-16)' }} className="font-style-16">Requisition Details</Typography>
          <Box sx={{ pb: 'var(--spacing-8)' }}>

            <Box sx={sxGrid4}>
              {!hideIdAndStatus && (
                <>
                  <Box><FieldLabel text="Requisition ID" /><TextField inputProps={{ className: 'font-style-9' }} value={formData.requisitionId} disabled sx={sxTextField} fullWidth /></Box>
                  {mode === 'create' ? (
                    <Box><FieldLabel text="Status" /><TextField inputProps={{ className: 'font-style-9' }} sx={sxTextField} value={formData.status} placeholder="Pending Approval" disabled fullWidth /></Box>
                  ) : (
                    <Box><FieldLabel text="Status" /><TextField inputProps={{ className: 'font-style-9' }} sx={sxTextField} SelectProps={selectPlaceholderProps('Status')} select value={formData.status} onChange={(e) => handleChange('status', e.target.value)} disabled={isViewMode || isEditingExisting} fullWidth data-testid="requisition-detail__field-status">
                      {REQUISITION_STATUSES.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                    </TextField></Box>
                  )}
                </>
              )}
              <Box ref={setFieldRef('requisitionType')}><FieldLabel text={FIELD_LABELS.requisitionType} required error={!!errors.requisitionType} /><TextField inputProps={{ className: 'font-style-9' }} sx={sxTextField} error={!!errors.requisitionType} SelectProps={selectPlaceholderProps('Requisition Type')} select value={formData.requisitionType} onChange={(e) => handleChange('requisitionType', e.target.value)} disabled={isViewMode} fullWidth data-testid="requisition-detail__field-requisitionType">
                {REQUISITION_TYPES.map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}
              </TextField><FormFieldError message={errors.requisitionType} /></Box>

              <Box><FieldLabel text="SLA Request" /><TextField inputProps={{ className: 'font-style-9' }} sx={sxTextField} SelectProps={selectPlaceholderProps('SLA Request', (v) => `${v} days`)} select value={formData.slaTarget} onChange={(e) => handleChange('slaTarget', e.target.value)} disabled={isViewMode} fullWidth data-testid="requisition-detail__field-slaTarget">
                {SLA_TARGETS.map((t) => <MenuItem key={t} value={t}>{t} days</MenuItem>)}
              </TextField></Box>
              <Box ref={setFieldRef('employeeClass')}><FieldLabel text={FIELD_LABELS.employeeClass} required error={!!errors.employeeClass} /><TextField inputProps={{ className: 'font-style-9' }} sx={sxTextField} error={!!errors.employeeClass} SelectProps={selectPlaceholderProps('Employee Class')} select value={formData.employeeClass} onChange={(e) => handleChange('employeeClass', e.target.value)} disabled={isViewMode || isEditingExisting} fullWidth data-testid="requisition-detail__field-employeeClass">
                {EMPLOYEE_CLASSES.filter((c) => (requisitionCategory === 'Contingent Worker' ? /contingent/i.test(c) : !/contingent/i.test(c))).map((c) => <MenuItem key={c} value={c}>{c}</MenuItem>)}
              </TextField><FormFieldError message={errors.employeeClass} /></Box>
              <Box ref={setFieldRef('numberOfOpenings')}><FieldLabel text={FIELD_LABELS.numberOfOpenings} required error={!!errors.numberOfOpenings} /><TextField type="number" value={formData.numberOfOpenings} onChange={(e) => handleChange('numberOfOpenings', e.target.value)} disabled={isViewMode} inputProps={{ min: 1, max: 999, className: 'font-style-9' }} sx={sxTextField} error={!!errors.numberOfOpenings} fullWidth data-testid="requisition-detail__field-numberOfOpenings" /><FormFieldError message={errors.numberOfOpenings} /></Box>
              <Box ref={setFieldRef('hiringManager')}>
                <FieldLabel text={FIELD_LABELS.hiringManager} required error={!!errors.hiringManager} />
                <Autocomplete
                  freeSolo
                  fullWidth
                  disabled={isViewMode}
                  options={(() => {
                    const current = (formData.hiringManager ?? '').trim();
                    return current && !hiringManagerOptions.includes(current)
                      ? [current, ...hiringManagerOptions]
                      : hiringManagerOptions;
                  })()}
                  value={formData.hiringManager || null}
                  onChange={(_e, v) => handleChange('hiringManager', (v ?? '') as string)}
                  onInputChange={(_e, newInput, reason) => {
                    if (reason === 'input') handleChange('hiringManager', newInput);
                    if (reason === 'clear') handleChange('hiringManager', '');
                  }}
                  isOptionEqualToValue={(opt, val) => opt === val}
                  sx={formAutocompleteSx}
                  slotProps={formAutocompleteSlotProps}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      error={!!errors.hiringManager}
                      placeholder="Type to search hiring manager"
                      inputProps={{ ...params.inputProps, className: 'font-style-9', 'data-testid': 'requisition-detail__field-hiringManager' }}
                    />
                  )}
                />
                <FormFieldError message={errors.hiringManager} />
              </Box>
              <Box ref={setFieldRef('workLocation')}><FieldLabel text={FIELD_LABELS.workLocation} required error={!!errors.workLocation} />{renderFoundationAutocomplete({
                field: 'workLocation',
                options: workLocations,
                value: formData.workLocation,
                placeholder: 'Work Location',
                disabled: isViewMode || isEditingExisting,
                error: !!errors.workLocation,
              })}<FormFieldError message={errors.workLocation} /></Box>
              <Box ref={setFieldRef('legalEntity')}><FieldLabel text={FIELD_LABELS.legalEntity} error={!!errors.legalEntity} />{renderFoundationAutocomplete({
                field: 'legalEntity',
                options: availableLegalEntities,
                value: formData.legalEntity,
                placeholder: 'Auto-filled from Work Location',
                disabled: true,
                error: !!errors.legalEntity,
              })}<FormFieldError message={errors.legalEntity} /></Box>
              <Box ref={setFieldRef('vertical')}><FieldLabel text={FIELD_LABELS.vertical} required error={!!errors.vertical} />{renderFoundationAutocomplete({
                field: 'vertical',
                options: availableVerticals,
                value: formData.vertical,
                placeholder: formData.legalEntity ? 'Vertical' : 'Select Legal Entity first',
                disabled: isViewMode || isEditingExisting || !formData.legalEntity,
                error: !!errors.vertical,
              })}<FormFieldError message={errors.vertical} /></Box>

              <Box ref={setFieldRef('profitCenter')}><Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}><FieldLabel text={FIELD_LABELS.profitCenter} required error={!!errors.profitCenter} /><Tooltip title="If the Profit Center does not exist in the dropdown list then please raise a SupportHub Service Request ticket (HR Finance > Finance > S4HANA Cloud > New Profit Center/Cost Center)." arrow><Box component="img" src={InfoBorderFilledUrl} sx={{ width: 'var(--spacing-14)', height: 'var(--spacing-14)', cursor: 'help', opacity: 0.5, mb: 'var(--spacing-2)', '&:hover': { opacity: 0.8 } }} /></Tooltip></Box>{renderFoundationAutocomplete({
                field: 'profitCenter',
                options: availableProfitCenters,
                value: formData.profitCenter,
                placeholder: formData.vertical ? 'Profit Center' : 'Select Vertical first',
                disabled: isViewMode || isEditingExisting || !formData.vertical,
                error: !!errors.profitCenter,
              })}<FormFieldError message={errors.profitCenter} /></Box>
              <Box><FieldLabel text="Profit Center Client" /><TextField inputProps={{ className: 'font-style-9', readOnly: true }} sx={sxTextField} value={profitCenterClient ? formatNameCode(profitCenterClient.name, profitCenterClient.code) : ''} placeholder="Auto-filled from Profit Center" disabled fullWidth /></Box>
              <Box ref={setFieldRef('functionalArea')}><FieldLabel text={FIELD_LABELS.functionalArea} required error={!!errors.functionalArea} />{renderFoundationAutocomplete({
                field: 'functionalArea',
                options: functionalAreas,
                value: formData.functionalArea,
                placeholder: 'Functional Area',
                disabled: isViewMode || isEditingExisting,
                error: !!errors.functionalArea,
              })}<FormFieldError message={errors.functionalArea} /></Box>
              <Box ref={setFieldRef('functionalSubArea')}><FieldLabel text={FIELD_LABELS.functionalSubArea} required error={!!errors.functionalSubArea} />{renderFoundationAutocomplete({
                field: 'functionalSubArea',
                options: availableSubAreas,
                value: formData.functionalSubArea,
                placeholder: formData.functionalArea ? 'Functional Sub Area' : 'Select Functional Area first',
                disabled: isViewMode || isEditingExisting || !formData.functionalArea,
                error: !!errors.functionalSubArea,
              })}<FormFieldError message={errors.functionalSubArea} /></Box>

              <Box ref={setFieldRef('costCenter')}><Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}><FieldLabel text={FIELD_LABELS.costCenter} required error={!!errors.costCenter} /><Tooltip title="If the Cost Center does not exist in the dropdown list then please raise a SupportHub Service Request ticket (HR Finance > Finance > S4HANA Cloud > New Profit Center/Cost Center)." arrow><Box component="img" src={InfoBorderFilledUrl} sx={{ width: 'var(--spacing-14)', height: 'var(--spacing-14)', cursor: 'help', opacity: 0.5, mb: 'var(--spacing-2)', '&:hover': { opacity: 0.8 } }} /></Tooltip></Box>{renderFoundationAutocomplete({
                field: 'costCenter',
                options: availableCostCenters,
                value: formData.costCenter,
                placeholder:
                  !formData.workLocation || !formData.profitCenter
                    ? 'Select Work Location and Profit Center first'
                    : 'Cost Center',
                disabled: isViewMode || isEditingExisting || !formData.workLocation || !formData.profitCenter,
                error: !!errors.costCenter,
              })}<FormFieldError message={errors.costCenter} /></Box>
              <Box><FieldLabel text="Tier" /><TextField inputProps={{ className: 'font-style-9' }} sx={sxTextField} SelectProps={selectPlaceholderProps('Tier')} select value={formData.tier} onChange={(e) => handleChange('tier', e.target.value)} disabled={isViewMode} fullWidth data-testid="requisition-detail__field-tier">
                <MenuItem value="Tier 0">Tier 0</MenuItem>
                <MenuItem value="Tier 1">Tier 1</MenuItem>
                <MenuItem value="Tier 2">Tier 2</MenuItem>
                <MenuItem value="Tier 3">Tier 3</MenuItem>
              </TextField></Box>
              <Box ref={setFieldRef('targetHireDate')}><FieldLabel text={FIELD_LABELS.targetHireDate} required error={!!errors.targetHireDate} /><SingleDatePicker variant="input" error={!!errors.targetHireDate} value={formData.targetHireDate} onChange={(v) => handleChange('targetHireDate', v)} disabled={isViewMode} minDate={new Date().toISOString().split('T')[0]} data-testid="requisition-detail__date-targetHireDate" /><FormFieldError message={errors.targetHireDate} /></Box>
              <Box ref={setFieldRef('targetedSalary')}><FieldLabel text={FIELD_LABELS.targetedSalary} required error={!!errors.targetedSalary} /><TextField inputProps={{ className: 'font-style-9' }} InputProps={salaryCurrency ? { startAdornment: <InputAdornment position="start">{salaryCurrency}</InputAdornment> } : undefined} sx={sxTextField} error={!!errors.targetedSalary} type="number" value={formData.targetedSalary} onChange={(e) => handleChange('targetedSalary', e.target.value)} disabled={isViewMode} placeholder="0.00" fullWidth data-testid="requisition-detail__field-targetedSalary" /><FormFieldError message={errors.targetedSalary} /></Box>

              <RadioField
                name="workInOffice"
                label={`${FIELD_LABELS.workInOffice}?`}
                required
                value={formData.workInOffice}
                onChange={(v) => handleChange('workInOffice', v)}
                options={['Work in Office', 'Work at Home']}
                error={errors.workInOffice}
              />
              <RadioField
                name="isHybrid"
                label={`${FIELD_LABELS.isHybrid}?`}
                required
                value={formData.isHybrid}
                onChange={(v) => handleChange('isHybrid', v)}
                error={errors.isHybrid}
                disabled={formData.workInOffice === 'Work in Office'}
              />
              <RadioField
                name="onsiteAtLocation"
                label={`${FIELD_LABELS.onsiteAtLocation}?`}
                required
                value={formData.onsiteAtLocation}
                onChange={(v) => handleChange('onsiteAtLocation', v)}
                error={errors.onsiteAtLocation}
                disabled={formData.workInOffice === 'Work in Office'}
              />
              <RadioField
                name="byod"
                label={`${FIELD_LABELS.byod}?`}
                required
                value={formData.byod}
                onChange={(v) => handleChange('byod', v)}
                error={errors.byod}
              />

              <Box ref={setFieldRef('workShift')}><FieldLabel text={FIELD_LABELS.workShift} required error={!!errors.workShift} /><TextField inputProps={{ className: 'font-style-9' }} sx={sxTextField} error={!!errors.workShift} SelectProps={selectPlaceholderProps('Work Shift')} select value={formData.workShift} onChange={(e) => handleChange('workShift', e.target.value)} disabled={isViewMode} fullWidth data-testid="requisition-detail__field-workShift">
                {WORK_SHIFTS.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
              </TextField><FormFieldError message={errors.workShift} /></Box>
              <Box><FieldLabel text="Trainer" /><Autocomplete
                freeSolo
                options={trainerOptions}
                value={formData.trainer ? formData.trainer : null}
                onChange={(_, newValue) => handleChange('trainer', (newValue ?? '') as string)}
                onInputChange={(_, newInput, reason) => {
                  if (reason === 'input') handleChange('trainer', newInput);
                  if (reason === 'clear') handleChange('trainer', '');
                }}
                isOptionEqualToValue={(option, value) => option === value}
                disabled={isViewMode}
                fullWidth
                sx={formAutocompleteSx}
                slotProps={formAutocompleteSlotProps}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    placeholder="Type at least 3 chars to search"
                    inputProps={{ ...params.inputProps, className: 'font-style-9', 'data-testid': 'requisition-detail__field-trainer' }}
                  />
                )}
              /></Box>
              <Box><FieldLabel text="Language Requirements" required /><TextField inputProps={{ className: 'font-style-9' }} sx={sxTextField} SelectProps={selectPlaceholderProps('Language Requirements')} select value={formData.languageRequirements} onChange={(e) => handleChange('languageRequirements', e.target.value)} disabled={isViewMode} fullWidth data-testid="requisition-detail__field-languageRequirements">
                {LANGUAGE_REQUIREMENTS.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
              </TextField></Box>
              <Box><FieldLabel text="Competency Indicator" /><TextField inputProps={{ className: 'font-style-9' }} sx={sxTextField} placeholder="Competency Indicator" value={formData.competencyIndicator} disabled fullWidth data-testid="requisition-detail__field-competencyIndicator" /></Box>

              <Box ref={setFieldRef('jobTitle')}><FieldLabel text={FIELD_LABELS.jobTitle} required error={!!errors.jobTitle} />{(() => {
                const currentValue = formData.jobTitle
                  ? (jobTitleOptions.find((o) => o.name === formData.jobTitle)
                    ?? { name: formData.jobTitle, code: '' })
                  : null;
                const optionsList = (() => {
                  const cur = (formData.jobTitle || '').trim();
                  if (cur && !jobTitleOptions.some((o) => o.name === cur)) {
                    return [{ name: cur, code: '' }, ...jobTitleOptions];
                  }
                  return jobTitleOptions;
                })();
                const displayValue = jobTitleDraft !== null
                  ? jobTitleDraft
                  : currentValue ? formatNameCode(currentValue.name, currentValue.code) : '';
                const commitDraft = (text: string) => {
                  const trimmed = text.trim();
                  if (!trimmed) {
                    if (formData.jobTitle) handleChange('jobTitle', '');
                    return;
                  }
                  // Strip trailing " (CODE)" if user left the formatted label intact.
                  const m = trimmed.match(/^(.*\S)\s*\(\d{8}\)\s*$/);
                  const name = m ? m[1].trim() : trimmed;
                  if (name !== formData.jobTitle) handleChange('jobTitle', name);
                };
                return (<Autocomplete
                freeSolo
                options={optionsList}
                value={currentValue}
                inputValue={displayValue}
                onChange={(_, newValue) => {
                  if (newValue == null) {
                    handleChange('jobTitle', '');
                  } else if (typeof newValue === 'string') {
                    commitDraft(newValue);
                  } else {
                    handleChange('jobTitle', newValue.name);
                  }
                  setJobTitleDraft(null);
                }}
                onInputChange={(_, newInput, reason) => {
                  if (reason === 'input') {
                    setJobTitleDraft(newInput);
                  } else if (reason === 'clear') {
                    setJobTitleDraft(null);
                    handleChange('jobTitle', '');
                  } else if (reason === 'reset') {
                    setJobTitleDraft(null);
                  }
                }}
                onBlur={() => {
                  if (jobTitleDraft !== null) {
                    commitDraft(jobTitleDraft);
                    setJobTitleDraft(null);
                  }
                }}
                getOptionLabel={(o) => typeof o === 'string' ? o : formatNameCode(o.name, o.code)}
                isOptionEqualToValue={(option, value) =>
                  typeof option !== 'string' && typeof value !== 'string' && option.name === value.name
                }
                filterOptions={(opts, state) => {
                  const q = state.inputValue.trim().toLowerCase();
                  if (!q) return opts;
                  return opts.filter(
                    (o) =>
                      o.name.toLowerCase().includes(q) ||
                      o.code.toLowerCase().includes(q),
                  );
                }}
                renderOption={(props, o) => {
                  const { key, ...rest } = props as React.HTMLAttributes<HTMLLIElement> & { key?: React.Key };
                  return (
                    <li key={key} {...rest} className={`${rest.className ?? ''} font-style-11`}>{formatNameCode(o.name, o.code)}</li>
                  );
                }}
                disabled={isViewMode || isEditingExisting}
                fullWidth
                sx={formAutocompleteSx}
                slotProps={formAutocompleteSlotProps}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    error={!!errors.jobTitle}
                    placeholder="Type to search or add a new title"
                    inputProps={{ ...params.inputProps, className: 'font-style-9' }}
                  />
                )}
              />);
              })()}<FormFieldError message={errors.jobTitle} /></Box>
              <Box>
                <FieldLabel text="Requisition Owner" />
                <Autocomplete
                  freeSolo
                  fullWidth
                  disabled={isViewMode}
                  options={(() => {
                    const current = (formData.requisitionOwner ?? '').trim();
                    return current && !requisitionOwnerOptions.includes(current)
                      ? [current, ...requisitionOwnerOptions]
                      : requisitionOwnerOptions;
                  })()}
                  value={formData.requisitionOwner || null}
                  onChange={(_e, v) => handleChange('requisitionOwner', (v ?? '') as string)}
                  onInputChange={(_e, newInput, reason) => {
                    if (reason === 'input') handleChange('requisitionOwner', newInput);
                    if (reason === 'clear') handleChange('requisitionOwner', '');
                  }}
                  isOptionEqualToValue={(opt, val) => opt === val}
                  sx={formAutocompleteSx}
                  slotProps={formAutocompleteSlotProps}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      placeholder="firstname.lastname"
                      inputProps={{ ...params.inputProps, className: 'font-style-9', 'data-testid': 'requisition-detail__field-requisitionOwner' }}
                    />
                  )}
                />
              </Box>
              {formData.status && formData.status !== 'Pending Approval' && (
                <>
                  <Box><FieldLabel text="Minimum Salary" /><TextField inputProps={{ className: 'font-style-9' }} InputProps={salaryCurrency ? { startAdornment: <InputAdornment position="start">{salaryCurrency}</InputAdornment> } : undefined} sx={sxTextField} type="number" value={formData.minimumSalary} onChange={(e) => handleChange('minimumSalary', e.target.value)} disabled={isViewMode} placeholder="Enter your Minimum Salary" fullWidth data-testid="requisition-detail__field-minimumSalary" /></Box>
                  <Box><FieldLabel text="Mid-Point Salary" /><TextField inputProps={{ className: 'font-style-9' }} InputProps={salaryCurrency ? { startAdornment: <InputAdornment position="start">{salaryCurrency}</InputAdornment> } : undefined} sx={sxTextField} type="number" value={formData.midPointSalary} onChange={(e) => handleChange('midPointSalary', e.target.value)} disabled={isViewMode} placeholder="Enter your Mid-Point Salary" fullWidth data-testid="requisition-detail__field-midPointSalary" /></Box>
                  <Box><FieldLabel text="Maximum Salary" /><TextField inputProps={{ className: 'font-style-9' }} InputProps={salaryCurrency ? { startAdornment: <InputAdornment position="start">{salaryCurrency}</InputAdornment> } : undefined} sx={sxTextField} type="number" value={formData.maximumSalary} onChange={(e) => handleChange('maximumSalary', e.target.value)} disabled={isViewMode} placeholder="Enter your Maximum Salary" fullWidth data-testid="requisition-detail__field-maximumSalary" /></Box>
                </>
              )}

              <Box><FieldLabel text="Created Date" /><SingleDatePicker variant="input" value={formData.createdAt} onChange={() => {}} disabled /></Box>
            </Box>

          </Box>
        </Box>

        <Divider sx={{ borderColor: 'var(--border-neutral-soft)', my: 'var(--spacing-24)' }} />

        {/* ── ADDITIONAL SECTION ── */}
        <Box data-testid="requisition-detail__section-additional" sx={{ mb: 'var(--spacing-24)' }}>
          <Typography sx={{ ...sxSectionTitle, mb: 'var(--spacing-16)' }} className="font-style-16">Additional Details</Typography>
          <Box sx={{ pb: 'var(--spacing-8)' }}>

            <Box sx={sxGrid4}>
              {!isPendingApproval && (
                <Box>
                  <FieldLabel text="Hiring Manager's Team" />
                  <Autocomplete
                    multiple
                    fullWidth
                    disabled={isViewMode}
                    value={(formData.hiringManagerTeam || '')
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean)}
                    onChange={(_e, v) => handleChange('hiringManagerTeam', (v as string[]).join(', '))}
                    options={(() => {
                      const selected = (formData.hiringManagerTeam || '')
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean);
                      const merged = Array.from(
                        new Set<string>([...hiringManagerOptions, ...selected]),
                      );
                      return merged.sort((a, b) => a.localeCompare(b));
                    })()}
                    isOptionEqualToValue={(opt, val) => opt === val}
                    renderInput={(params) => (
                      <TextField {...params} placeholder="Select Hiring Manager's Team Members" />
                    )}
                    sx={formAutocompleteSx}
                    slotProps={formAutocompleteSlotProps}
                  />
                </Box>
              )}
              {!isPendingApproval && (
                <Box>
                  <FieldLabel text="Primary Recruiter" />
                  <Autocomplete
                    fullWidth
                    disabled={isViewMode}
                    value={formData.primaryRecruiter || null}
                    onChange={(_e, v) => handleChange('primaryRecruiter', v ?? '')}
                    options={(() => {
                      const current = (formData.primaryRecruiter ?? '').trim();
                      return current && !primaryRecruiterOptions.includes(current)
                        ? [current, ...primaryRecruiterOptions]
                        : primaryRecruiterOptions;
                    })()}
                    isOptionEqualToValue={(opt, val) => opt === val}
                    renderInput={(params) => (
                      <TextField {...params} placeholder="Select Primary Recruiter" />
                    )}
                    sx={formAutocompleteSx}
                    slotProps={formAutocompleteSlotProps}
                  />
                </Box>
              )}
              {!isPendingApproval && (
                <Box>
                  <FieldLabel text="Recruiting Team" />
                  <Autocomplete
                    fullWidth
                    disabled={isViewMode || formData.status !== 'Open'}
                    value={formData.recruitingTeam || null}
                    onChange={(_e, v) => handleChange('recruitingTeam', v ?? '')}
                    options={(() => {
                      const current = (formData.recruitingTeam ?? '').trim();
                      return current && !recruitingTeamOptions.includes(current)
                        ? [current, ...recruitingTeamOptions]
                        : recruitingTeamOptions;
                    })()}
                    isOptionEqualToValue={(opt, val) => opt === val}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        placeholder="Select Recruiting Team"
                        inputProps={{ ...params.inputProps, className: 'font-style-9' }}
                      />
                    )}
                    sx={formAutocompleteSx}
                    slotProps={formAutocompleteSlotProps}
                  />
                </Box>
              )}
              {!isPendingApproval && (
                <Box>
                  <FieldLabel text="Primary Coordinator" />
                  <Autocomplete
                    fullWidth
                    disabled={isViewMode}
                    value={formData.primaryCoordinator || null}
                    onChange={(_e, v) => handleChange('primaryCoordinator', v ?? '')}
                    options={(() => {
                      const current = (formData.primaryCoordinator ?? '').trim();
                      return current && !primaryCoordinatorOptions.includes(current)
                        ? [current, ...primaryCoordinatorOptions]
                        : primaryCoordinatorOptions;
                    })()}
                    isOptionEqualToValue={(opt, val) => opt === val}
                    renderInput={(params) => (
                      <TextField {...params} placeholder="Select primary coordinator..." />
                    )}
                    sx={formAutocompleteSx}
                    slotProps={formAutocompleteSlotProps}
                  />
                </Box>
              )}
              {!isPendingApproval && (
                <Box>
                  <FieldLabel text="Coordinator Team" />
                  <Autocomplete
                    fullWidth
                    disabled={isViewMode}
                    value={formData.coordinatorTeam || null}
                    onChange={(_e, v) => handleChange('coordinatorTeam', v ?? '')}
                    options={(() => {
                      const current = (formData.coordinatorTeam ?? '').trim();
                      return current && !coordinatorTeamOptions.includes(current)
                        ? [current, ...coordinatorTeamOptions]
                        : coordinatorTeamOptions;
                    })()}
                    isOptionEqualToValue={(opt, val) => opt === val}
                    renderInput={(params) => (
                      <TextField {...params} placeholder="Select coordinator team..." />
                    )}
                    sx={formAutocompleteSx}
                    slotProps={formAutocompleteSlotProps}
                  />
                </Box>
              )}
              {formData.status === 'Open' && (
                <>
                  <Box><FieldLabel text="Final Approval Date" /><SingleDatePicker variant="input" value={formData.finalApprovalDate} onChange={() => {}} disabled data-testid="requisition-detail__date-finalApprovalDate" /></Box>
                  <Box><FieldLabel text="Close Date" /><SingleDatePicker variant="input" value={formData.closeDate} onChange={() => {}} disabled data-testid="requisition-detail__date-closeDate" /></Box>
                  <Box><FieldLabel text="Last Updated Date" /><SingleDatePicker variant="input" value={formData.lastUpdatedDate} onChange={() => {}} disabled /></Box>
                </>
              )}
              <RadioField
                name="isEmailNeeded"
                label={`${FIELD_LABELS.isEmailNeeded}?`}
                required
                value={formData.isEmailNeeded}
                onChange={(v) => handleChange('isEmailNeeded', v)}
                error={errors.isEmailNeeded}
                disabled={isEditingExisting}
              />
              <RadioField
                name="isTrainingInOffice"
                label={`${FIELD_LABELS.isTrainingInOffice}?`}
                required
                value={formData.isTrainingInOffice}
                onChange={(v) => handleChange('isTrainingInOffice', v)}
                error={errors.isTrainingInOffice}
              />
              <RadioField
                label="Travel Required?"
                value={formData.travelRequired}
                onChange={(v) => handleChange('travelRequired', v)}
                disabled={isEditingExisting}
              />
              <RadioField
                label="Is cell phone needed?"
                value={formData.isCallPhoneNeeded}
                onChange={(v) => handleChange('isCallPhoneNeeded', v)}
                disabled={isEditingExisting}
              />

              {categoryLabel !== 'Agent/Hourly' && (
                <>
                  <RadioField
                    name="willHaveDirectReports"
                    label={`${FIELD_LABELS.willHaveDirectReports}?`}
                    required
                    value={formData.willHaveDirectReports}
                    onChange={(v) => handleChange('willHaveDirectReports', v)}
                    error={errors.willHaveDirectReports}
                    disabled={isEditingExisting}
                  />
                  <RadioField
                    label="Is laptop needed?"
                    value={formData.isLaptopNeeded}
                    onChange={(v) => handleChange('isLaptopNeeded', v)}
                    disabled={isEditingExisting}
                  />
                  <RadioField
                    label="Relocation Assistance Available?"
                    value={formData.relocationAssistance}
                    onChange={(v) => handleChange('relocationAssistance', v)}
                    disabled={isEditingExisting}
                  />
                  <RadioField
                    label="Immigration Assistance Available?"
                    value={formData.immigrationAssistance}
                    onChange={(v) => handleChange('immigrationAssistance', v)}
                    disabled={isEditingExisting}
                  />
                </>
              )}

              <RadioField
                label="Is OPS Interview Required?"
                value={formData.isOpsInterviewRequired}
                onChange={(v) => handleChange('isOpsInterviewRequired', v)}
                disabled={isEditingExisting}
              />

              {isAgentHourly && (
                <>
                  <Box ref={setFieldRef('trainingStartDate')}>
                    <FieldLabel text={FIELD_LABELS.trainingStartDate} required error={!!errors.trainingStartDate} />
                    <SingleDatePicker variant="input" error={!!errors.trainingStartDate} value={formData.trainingStartDate} onChange={(v) => handleChange('trainingStartDate', v)} disabled={isViewMode} data-testid="requisition-detail__date-trainingStartDate" />
                    <FormFieldError message={errors.trainingStartDate} />
                  </Box>
                  <Box ref={setFieldRef('trainingEndDate')}>
                    <FieldLabel text={FIELD_LABELS.trainingEndDate} required error={!!errors.trainingEndDate} />
                    <SingleDatePicker variant="input" error={!!errors.trainingEndDate} value={formData.trainingEndDate} onChange={(v) => handleChange('trainingEndDate', v)} disabled={isViewMode} data-testid="requisition-detail__date-trainingEndDate" />
                    <FormFieldError message={errors.trainingEndDate} />
                  </Box>
                  <RadioField
                    name="programRequiresNesting"
                    label={`${FIELD_LABELS.programRequiresNesting}?`}
                    required
                    value={formData.programRequiresNesting}
                    onChange={(v) => handleChange('programRequiresNesting', v)}
                    error={errors.programRequiresNesting}
                  />
                  {formData.programRequiresNesting === 'Yes' && (
                    <>
                      <Box ref={setFieldRef('nestingStartDate')}>
                        <FieldLabel text={FIELD_LABELS.nestingStartDate} required error={!!errors.nestingStartDate} />
                        <SingleDatePicker variant="input" error={!!errors.nestingStartDate} value={formData.nestingStartDate} onChange={(v) => handleChange('nestingStartDate', v)} disabled={isViewMode} data-testid="requisition-detail__date-nestingStartDate" />
                        <FormFieldError message={errors.nestingStartDate} />
                      </Box>
                      <Box ref={setFieldRef('nestingEndDate')}>
                        <FieldLabel text={FIELD_LABELS.nestingEndDate} required error={!!errors.nestingEndDate} />
                        <SingleDatePicker variant="input" error={!!errors.nestingEndDate} value={formData.nestingEndDate} onChange={(v) => handleChange('nestingEndDate', v)} disabled={isViewMode} data-testid="requisition-detail__date-nestingEndDate" />
                        <FormFieldError message={errors.nestingEndDate} />
                      </Box>
                    </>
                  )}
                </>
              )}
            </Box>

          </Box>
        </Box>

        <Divider sx={{ borderColor: 'var(--border-neutral-soft)', my: 'var(--spacing-24)' }} />

        {/* ── COMMENTS SECTION ── */}
        <Box data-testid="requisition-detail__section-comments" sx={{ mb: 'var(--spacing-24)' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)', mb: 'var(--spacing-16)' }}>
            <Typography sx={sxSectionTitle} className="font-style-16">Comments</Typography>
            {comments.length > 0 && (
              <Chip className="font-style-6"
                label={comments.length}
                size="small"
                sx={{
                  backgroundColor: 'var(--background-primary-soft)',
                  color: 'var(--text-primary-hard)',
                  height: 'var(--spacing-20)',
                  minWidth: 'var(--spacing-20)',
                }}
              />
            )}
          </Box>
          <Box sx={{ pb: 'var(--spacing-8)', display: 'flex', flexDirection: 'column', gap: 'var(--spacing-16)' }}>

            {!isViewMode && (
              <TextField
                multiline
                minRows={3}
                maxRows={6}
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Add a comment..."
                inputProps={{ className: 'font-style-9' }}
                sx={sxMultilineTextField}
                data-testid="requisition-detail__new-comment-input"
              />
            )}

            {comments.length > 0 && (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-12)' }}>
                <Typography className="font-style-10" sx={{ color: 'var(--text-primary-hard)' }}>
                  Comment History
                </Typography>
                <DataTable<CommentItem>
                  columns={commentHistoryColumns}
                  data={comments}
                  getRowId={(row) => row.id}
                  testId="requisition-detail__comments-table"
                  wrapCells
                />
              </Box>
            )}

            {Array.isArray(requisition?.jobPostingHistory) && (requisition?.jobPostingHistory?.length ?? 0) > 0 && (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-12)', mt: 'var(--spacing-16)' }}>
                <Typography className="font-style-10" sx={{ color: 'var(--text-primary-hard)' }}>
                  Posting History
                </Typography>
                <Box
                  data-testid="requisition-detail__posting-history-table"
                  sx={{
                    border: 'var(--stroke-1) solid var(--border-neutral-soft)',
                    borderRadius: 'var(--border-radius-8)',
                    overflow: 'hidden',
                  }}
                >
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: '1.2fr 1fr 1.4fr 1.4fr 1fr',
                      backgroundColor: 'var(--background-paper-soft)',
                      borderBottom: 'var(--stroke-1) solid var(--border-neutral-soft)',
                      px: 'var(--spacing-12)',
                      py: 'var(--spacing-8)',
                    }}
                  >
                    {['Action', 'Type', 'Internal Dates', 'External Dates', 'When'].map((h) => (
                      <Typography key={h} className="font-style-12" sx={{ color: 'var(--text-primary-soft)', fontWeight: 600 }}>
                        {h}
                      </Typography>
                    ))}
                  </Box>
                  {[...(requisition?.jobPostingHistory ?? [])]
                    .slice()
                    .reverse()
                    .map((entry, idx) => {
                      const fmt = (d?: string | null) => (d ? d : '—');
                      const internal = entry.internalStartDate || entry.internalEndDate
                        ? `${fmt(entry.internalStartDate)} → ${fmt(entry.internalEndDate)}`
                        : '—';
                      const external = entry.externalStartDate || entry.externalEndDate
                        ? `${fmt(entry.externalStartDate)} → ${fmt(entry.externalEndDate)}`
                        : '—';
                      const when = entry.timestamp
                        ? new Date(entry.timestamp).toLocaleString()
                        : '—';
                      const actionLabel = entry.action.charAt(0).toUpperCase() + entry.action.slice(1);
                      const actionColor =
                        entry.action === 'removed'
                          ? 'var(--text-error-main)'
                          : entry.action === 'reposted'
                            ? 'var(--text-extended-orange-hard)'
                            : 'var(--text-success-main)';
                      return (
                        <Box
                          key={`${entry.timestamp}-${idx}`}
                          data-testid={`requisition-detail__posting-history-row-${idx}`}
                          sx={{
                            display: 'grid',
                            gridTemplateColumns: '1.2fr 1fr 1.4fr 1.4fr 1fr',
                            px: 'var(--spacing-12)',
                            py: 'var(--spacing-8)',
                            borderBottom: 'var(--stroke-1) solid var(--border-neutral-soft)',
                            '&:last-child': { borderBottom: 'none' },
                          }}
                        >
                          <Typography className="font-style-11" sx={{ color: actionColor, fontWeight: 600 }}>
                            {actionLabel}
                          </Typography>
                          <Typography className="font-style-11" sx={{ color: 'var(--text-primary-hard)' }}>
                            {entry.postingType || ''}
                          </Typography>
                          <Typography className="font-style-11" sx={{ color: 'var(--text-primary-hard)' }}>
                            {internal}
                          </Typography>
                          <Typography className="font-style-11" sx={{ color: 'var(--text-primary-hard)' }}>
                            {external}
                          </Typography>
                          <Typography className="font-style-12" sx={{ color: 'var(--text-primary-soft)' }}>
                            {when}
                            {entry.actor ? ` · ${entry.actor}` : ''}
                          </Typography>
                        </Box>
                      );
                    })}
                </Box>
              </Box>
            )}

          </Box>
        </Box>

        {!useEditLayout && (
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--spacing-12)', py: 'var(--spacing-16)', mt: 'var(--spacing-4)' }}>
            <IqorSecondaryButton onClick={onClose} data-testid="requisition-detail__back-button">Cancel</IqorSecondaryButton>
            {!isViewMode && (
              /* canonical-button-exception: confidential mode uses navy primary; non-confidential
                 uses orange brand accent. Aligned to canonical tokens. */
              <IqorPrimaryButton
                onClick={handleSubmit}
                data-testid="requisition-detail__submit-button"
                startIcon={isConfidential ? <Box
                  component="span"
                  sx={{
                    display: 'inline-block',
                    width: "var(--spacing-16)",
                    height: "var(--spacing-16)",
                    minWidth: "var(--spacing-16)",
                    minHeight: "var(--spacing-16)",
                    flexShrink: 0,
                    backgroundColor: 'var(--background-paper-main)',
                    mask: `url("${LockBorderFilledUrl}") no-repeat center`,
                    maskSize: 'contain',
                    WebkitMask: `url("${LockBorderFilledUrl}") no-repeat center`,
                    WebkitMaskSize: 'contain',
                  }}
                /> : undefined}
                sx={isConfidential ? undefined : {
                  backgroundColor: 'var(--background-primary-main)',
                  '&:hover': { backgroundColor: 'var(--background-primary-main)' },
                }}
              >
                {isConfidential ? 'Submit' : (mode === 'create' ? 'Create Requisition' : 'Save Changes')}
              </IqorPrimaryButton>
            )}
          </Box>
        )}

      </Box>
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        data-testid="requisition-detail__snackbar"
      >
        <Alert
          severity={snackbar.severity}
          onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
          sx={{ width: '100%' }}
          data-testid="requisition-detail__snackbar-alert"
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
      <IqorModal
        open={approvalModalOpen}
        onClose={() => { setApprovalModalOpen(false); setPendingRequisition(null); }}
        maxWidth="sm"
        fullWidth
        testId="requisition-detail__approval-modal"
        title={
          <Box
            className="font-style-16"
            sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)' }}
            data-testid="requisition-detail__approval-modal-title"
          >
            {approvalModalView === 'history' && (
              <Tooltip title="Back to Approval Details" arrow>
                <IconButton
                  onClick={() => setApprovalModalView('approvers')}
                  aria-label="Back to Approval Details"
                  data-testid="requisition-detail__approval-modal-title-back"
                  sx={{
                    p: 'var(--spacing-4)',
                    mr: 'var(--spacing-4)',
                    '&:hover': { backgroundColor: 'var(--action-primary-hovered)' },
                  }}
                >
                  <Box
                    component="span"
                    sx={{
                      display: 'inline-block',
                      width: 'var(--spacing-20)',
                      height: 'var(--spacing-20)',
                      backgroundColor: 'var(--icon-primary-main)',
                      mask: `url("${ArrowBackFilledIcon}") no-repeat center`,
                      maskSize: 'contain',
                      WebkitMask: `url("${ArrowBackFilledIcon}") no-repeat center`,
                      WebkitMaskSize: 'contain',
                    }}
                  />
                </IconButton>
              </Tooltip>
            )}
            <span>Approval Details</span>
            {pendingRequisition?.requisitionId && (
              <Chip
                className="font-style-8"
                label={String(pendingRequisition.requisitionId)}
                size="small"
                data-testid="requisition-detail__approval-modal-requisition-id-chip"
                sx={{
                  backgroundColor: 'var(--background-neutral-soft)',
                  color: 'var(--text-primary-main)',
                  height: 'var(--spacing-24)',
                }}
              />
            )}
          </Box>
        }
        headerRightSlot={
          approvalModalView === 'approvers' ? (
            <Tooltip title="History" arrow>
              <IconButton
                onClick={() => setApprovalModalView('history')}
                aria-label="History"
                data-testid="requisition-detail__approval-modal-history-button"
                sx={{ p: 'var(--spacing-4)' }}
              >
                <Box
                  component="span"
                  aria-hidden
                  sx={{
                    display: 'inline-block',
                    width: 'var(--spacing-24)',
                    height: 'var(--spacing-24)',
                    flexShrink: 0,
                    backgroundColor: 'var(--icon-primary-main)',
                    mask: `url("${HistoryBorderFilledUrl}") no-repeat center`,
                    maskSize: 'contain',
                    WebkitMask: `url("${HistoryBorderFilledUrl}") no-repeat center`,
                    WebkitMaskSize: 'contain',
                  }}
                />
              </IconButton>
            </Tooltip>
          ) : null
        }
        bodySx={{ maxHeight: '70vh', display: 'flex', flexDirection: 'column', gap: 'var(--spacing-16)' }}
        actions={
          <>
            <IqorSecondaryButton
              onClick={() => { setApprovalModalOpen(false); setPendingRequisition(null); }}
              data-testid="requisition-detail__approval-cancel"
            >
              Cancel
            </IqorSecondaryButton>
            <IqorPrimaryButton
              onClick={handleConfirmApproval}
              data-testid="requisition-detail__approval-confirm"
            >
              Submit for Approval
            </IqorPrimaryButton>
          </>
        }
      >
        {approvalModalView === 'history' ? (
          <Box
            data-testid="requisition-detail__approval-modal-history-view"
            sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-12)' }}
          >
            <Box
              sx={{ py: 'var(--spacing-24)', textAlign: 'center' }}
              data-testid="requisition-detail__approval-modal-history-empty"
            >
              <Box className="font-style-12" sx={{ color: 'var(--text-neutral-main)' }}>
                No interactions yet
              </Box>
            </Box>
          </Box>
        ) : (
          <Box data-testid="requisition-detail__approval-modal-approvers-section">
            <Box className="font-style-12" sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-8)' }}>
              Approvers
            </Box>
            <Box
              data-testid="requisition-detail__approval-modal-approvers-list"
              sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-8)' }}
            >
              {approvalSteps.map((step, idx) => {
                const name = step.name;
                const role = step.approver;
                const initials = name
                  .split(/[.\s]+/)
                  .filter(Boolean)
                  .map((n) => n.charAt(0).toUpperCase())
                  .slice(0, 2)
                  .join('');
                return (
                  <Box
                    key={step.name}
                    data-testid={`requisition-detail__approval-step-${idx}`}
                    sx={{
                      backgroundColor: 'var(--background-primary-subtle)',
                      borderRadius: 'var(--border-radius-10)',
                      p: 'var(--spacing-12)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 'var(--spacing-12)',
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-12)' }}>
                      <Avatar
                        className="font-style-12"
                        sx={{
                          width: 'var(--spacing-56)',
                          height: 'var(--spacing-56)',
                          backgroundColor: 'var(--background-primary-main)',
                          color: 'var(--text-softer)',
                        }}
                      >
                        {initials || '?'}
                      </Avatar>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)' }}>
                          <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)' }}>
                            {name}
                          </Typography>
                          <Chip
                            label={step.status}
                            size="small"
                            data-testid={`requisition-detail__approval-step-${idx}-status`}
                            className="font-style-8"
                            sx={{
                              backgroundColor: 'var(--background-extended-yellow-soft)',
                              color: 'var(--text-extended-yellow-hard)',
                              height: 'var(--spacing-24)',
                            }}
                          />
                        </Box>
                        {role && (
                          <Typography className="font-style-7" sx={{ color: 'var(--text-primary-soft)' }}>
                            {role}
                          </Typography>
                        )}
                      </Box>
                    </Box>
                  </Box>
                );
              })}
            </Box>
          </Box>
        )}
      </IqorModal>
    </Box>
  );
}

