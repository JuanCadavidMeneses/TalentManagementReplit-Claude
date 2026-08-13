import { useState, useEffect, useRef, useMemo } from 'react';
import {
  Button,
  Box,
  Typography,
  TextField,
  CircularProgress,
  Snackbar,
  Alert,
  Chip,
  Radio,
  RadioGroup,
  FormControlLabel,
  Popover,
  Menu,
  MenuItem,
  IconButton,
} from '@mui/material';
import ArrowForwardFilledUrl from '@/assets/icons/ArrowForwardFilled.svg?url';
import CloseIcon from '@mui/icons-material/Close';
import { format } from 'date-fns';
import { IqorPrimaryButton, IqorSecondaryButton } from '@/components/iqorDialog';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import SingleDatePicker from '@/components/SingleDatePicker';

import FroalaEditor from 'react-froala-wysiwyg';
import FroalaEditorLib from 'froala-editor';
import 'froala-editor/css/froala_style.min.css';
import 'froala-editor/css/froala_editor.pkgd.min.css';
import 'froala-editor/js/plugins/paragraph_format.min.js';
import 'froala-editor/js/plugins/lists.min.js';
import 'froala-editor/js/plugins/align.min.js';
import 'froala-editor/js/plugins/font_size.min.js';
import 'froala-editor/js/plugins/font_family.min.js';
import 'froala-editor/js/plugins/colors.min.js';
import 'froala-editor/js/plugins/link.min.js';
import 'froala-editor/js/plugins/table.min.js';
import 'froala-editor/js/plugins/char_counter.min.js';
import 'froala-editor/js/plugins/fullscreen.min.js';
import 'froala-editor/js/plugins/code_view.min.js';
import { formRadioSx, formRadioLabelSx, FormFieldLabel, formFieldSx, FormFieldError } from '@/styles/shared';
import { EditLayout } from '@/components/layout/EditLayout';
import JobDescriptionsLibraryUrl from '@/assets/icons/JobDescriptionsLibrary.svg?url';
import AIFilledUrl from '@/assets/icons/AIFilled.svg?url';
import AIEditFilledUrl from '@/assets/icons/AIEditFilled.svg?url';
import AIRewriteFilledUrl from '@/assets/icons/AIRewriteFilled.svg?url';
import ShortenEmojiUrl from '@/assets/emojis/AIShortenTextEmoji.png?url';
import ExpandEmojiUrl from '@/assets/emojis/AIExpandTextEmoji.png?url';
import ProfessionalEmojiUrl from '@/assets/emojis/AIProfessionalTextEmoji.png?url';
import CasualEmojiUrl from '@/assets/emojis/AICasualTextEmoji.png?url';
import PersuasiveEmojiUrl from '@/assets/emojis/AIPersuasiveTextEmoji.png?url';
import FriendlyEmojiUrl from '@/assets/emojis/AIFriendlyTextEmoji.png?url';
import TechnicalEmojiUrl from '@/assets/emojis/AITechnicalTextEmoji.png?url';
import PolishEmojiUrl from '@/assets/emojis/AIPolishForClarityTextEmoji.png?url';
import FixGrammarEmojiUrl from '@/assets/emojis/AIFixGrammarTextEmoji.png?url';
import { JobPostingPublishedModal } from './JobPostingPublishedModal';
import { JobLibraryDialog } from './JobLibraryDialog';
import jobTitleLibraryData from '@/data/jobTitleLibrary.json';
import { REQUISITION_TYPES } from './requisitionConstants';
import {
  getIntroParagraph,
  getFooterParagraph,
  EEO_FOOTER_PARAGRAPH,
  INTRO_PARAGRAPH_EXTERNAL,
  INTRO_PARAGRAPH_INTERNAL,
  splitHeaderAndBody,
  splitHeaderBodyFooter,
  extractLeadingParagraph,
  extractTrailingParagraph,
  paragraphMatchesCanonicalIntro,
  paragraphMatchesCanonicalFooter,
  combineHeaderAndBody,
  combineHeaderBodyFooter,
  collapseDuplicateLeadingIntro,
  stripLeadingHeader,
  stripTrailingFooter,
} from '../../../../../shared/jobPostingIntro';


interface RequisitionData {
  requisitionId?: string;
  jobTitle?: string;
  hiringManager?: string;
  requisitionType?: string;
  positionType?: string;
  location?: string;
  onsiteAtLocation?: string;
  posting?: string;
  targetHireDate?: string;
  numberOfOpenings?: string;
  workShift?: string;
  employeeClass?: string;
  isConfidential?: boolean;
  workInOffice?: string;
  jobPostingContent?: string;
  jobPostingLinkId?: string;
  jobPostingCity?: string;
  jobPostingState?: string;
  jobPostingCountry?: string;
  jobPostingType?: string;
  jobPostingStartDate?: string;
  jobPostingEndDate?: string;
  internalPostingStartDate?: string;
  internalPostingEndDate?: string;
  externalPostingStartDate?: string;
  externalPostingEndDate?: string;
  isRemote?: boolean;
  workLocation?: string;
  country?: string;
  createdAt?: string;
  vertical?: string;
  functionalArea?: string;
  targetedSalary?: string;
  minimumSalary?: string;
  maximumSalary?: string;
  trainingStartDate?: string;
  trainingEndDate?: string;
  slaTarget?: string;
  fte?: string;
  languageRequirements?: string;
  trainer?: string;
}

interface WorkLocationItem {
  code: string;
  name: string;
  parentCode?: string;
}

const COUNTRY_CODE_MAP: Record<string, string> = {
  PHL: 'Philippines',
  PH: 'Philippines',
  USA: 'United States',
  US: 'United States',
  CAN: 'Canada',
  CA: 'Canada',
  MEX: 'Mexico',
  MX: 'Mexico',
  IND: 'India',
  IN: 'India',
  GBR: 'United Kingdom',
  UK: 'United Kingdom',
  AUS: 'Australia',
  AU: 'Australia',
  PAN: 'Panama',
  COL: 'Colombia',
  TTO: 'Trinidad and Tobago',
  POL: 'Poland',
  EGY: 'Egypt',
  HKG: 'Hong Kong',
};

// Common iQor job titles (used as suggestions in the Job Title combobox).
const JOB_TITLE_OPTIONS: string[] = [
  'Agent',
  'Customer Service Agent',
  'Customer Service Representative',
  'Customer Care Representative',
  'Senior Agent',
  'Senior Customer Service Agent',
  'Technical Support Specialist',
  'Sales Representative',
  'Inbound Sales Representative',
  'Collections Specialist',
  'Quality Analyst',
  'Quality Assurance Analyst',
  'Senior Quality Coach',
  'Workforce Management Analyst',
  'Workforce Planning Lead',
  'Operations Team Lead',
  'Operations Manager',
  'Senior Operations Manager',
  'Director of Operations',
  'Director of Operations - APAC',
  'Trainer - New Hire Programs',
  'Learning & Development Specialist',
  'HR Business Partner',
  'Project Coordinator',
  'Senior Program Manager',
  'Information Security Analyst',
  'Network Operations Engineer',
  'Junior Software Developer (Intern)',
  'Senior Software Engineer',
  'Senior Solutions Architect',
  'Finance Analyst II',
  'Vice President of Customer Experience',
];

// States / regions per country. Keyed by the country *name* used in the form.
const STATES_BY_COUNTRY: Record<string, string[]> = {
  'United States': [
    'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado',
    'Connecticut', 'Delaware', 'District of Columbia', 'Florida', 'Georgia',
    'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky',
    'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota',
    'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire',
    'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota',
    'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island',
    'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont',
    'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming',
  ],
  Canada: [
    'Alberta', 'British Columbia', 'Manitoba', 'New Brunswick',
    'Newfoundland and Labrador', 'Northwest Territories', 'Nova Scotia',
    'Nunavut', 'Ontario', 'Prince Edward Island', 'Quebec', 'Saskatchewan',
    'Yukon',
  ],
  Mexico: [
    'Aguascalientes', 'Baja California', 'Baja California Sur', 'Campeche',
    'Chiapas', 'Chihuahua', 'Coahuila', 'Colima', 'Distrito Federal', 'Durango',
    'Guanajuato', 'Guerrero', 'Hidalgo', 'Jalisco', 'México', 'Michoacán',
    'Morelos', 'Nayarit', 'Nuevo León', 'Oaxaca', 'Puebla', 'Querétaro',
    'Quintana Roo', 'San Luis Potosí', 'Sinaloa', 'Sonora', 'Tabasco',
    'Tamaulipas', 'Tlaxcala', 'Veracruz', 'Yucatán', 'Zacatecas',
  ],
  Philippines: [
    'Bicol Region', 'Cagayan Valley', 'Calabarzon', 'Caraga',
    'Central Luzon', 'Central Visayas', 'Cordillera Administrative Region',
    'Davao Region', 'Eastern Visayas', 'Ilocos Region', 'Metro Manila',
    'Mimaropa', 'Northern Mindanao', 'Pampanga', 'Soccsksargen',
    'Western Visayas', 'Zamboanga Peninsula',
  ],
  India: [
    'Andhra Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa',
    'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
    'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya',
    'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim',
    'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand',
    'West Bengal',
  ],
  Australia: [
    'Australian Capital Territory', 'New South Wales', 'Northern Territory',
    'Queensland', 'South Australia', 'Tasmania', 'Victoria', 'Western Australia',
  ],
  Colombia: [
    'Antioquia', 'Atlántico', 'Bogota D.C.', 'Bolívar', 'Boyacá', 'Caldas',
    'Cauca', 'Cesar', 'Córdoba', 'Cundinamarca', 'Huila', 'La Guajira',
    'Magdalena', 'Meta', 'Nariño', 'Norte de Santander', 'Quindío',
    'Risaralda', 'Santander', 'Sucre', 'Tolima', 'Valle del Cauca',
  ],
  Panama: [
    'Bocas del Toro', 'Chiriquí', 'Coclé', 'Colón', 'Darién', 'Herrera',
    'Los Santos', 'Panamá', 'Panamá Oeste', 'Veraguas',
  ],
  'Trinidad and Tobago': ['Tobago', 'Trinidad'],
  Poland: [
    'Greater Poland', 'Kuyavia-Pomerania', 'Lesser Poland', 'Lodz', 'Lower Silesia',
    'Lublin', 'Lubusz', 'Masovia', 'Opole', 'Podlaskie', 'Pomerania', 'Silesia',
    'Subcarpathia', 'Swietokrzyskie', 'Warmia-Masuria', 'West Pomerania',
  ],
  Egypt: [
    'Alexandria', 'Aswan', 'Asyut', 'Beheira', 'Beni Suef', 'Cairo',
    'Dakahlia', 'Damietta', 'Faiyum', 'Gharbia', 'Giza', 'Ismailia',
    'Kafr el-Sheikh', 'Luxor', 'Matrouh', 'Minya', 'Monufia',
    'New Valley', 'North Sinai', 'Port Said', 'Qalyubia', 'Qena',
    'Red Sea', 'Sharqia', 'Sohag', 'South Sinai', 'Suez',
  ],
  'Hong Kong': ['Hong Kong Island', 'Kowloon', 'New Territories'],
  'United Kingdom': ['England', 'Northern Ireland', 'Scotland', 'Wales'],
  'El Salvador': [
    'Ahuachapán', 'Cabañas', 'Chalatenango', 'Cuscatlán', 'La Libertad',
    'La Paz', 'La Unión', 'Morazán', 'San Miguel', 'San Salvador',
    'San Vicente', 'Santa Ana', 'Sonsonate', 'Usulután',
  ],
};

const US_STATE_CODES = new Set([
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA', 'HI', 'ID', 'IL',
  'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT',
  'NE', 'NV', 'NH', 'NJ', 'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI',
  'SC', 'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY', 'DC',
]);

function parseLocation(req: RequisitionData | null | undefined): {
  city: string;
  state: string;
  country: string;
} {
  if (!req) return { city: '', state: '', country: '' };

  const raw = (req.location || '').trim();
  let city = '';
  let state = '';
  let country = '';

  // Detect remote/WAH mode so we don't fall back to onsiteAtLocation for city
  const modeToken = raw.includes(' - ') ? raw.split(' - ')[0].trim().toLowerCase() : '';
  const isRemote = modeToken === 'wah' || modeToken === 'remote' || modeToken === 'work at home' || modeToken === 'work-at-home';

  if (raw) {
    // Strip leading mode prefix like "Onsite - ", "Hybrid - ", "WAH - "
    const afterMode = raw.includes(' - ') ? raw.split(' - ').slice(1).join(' - ').trim() : raw;
    const parts = afterMode.split(',').map((s) => s.trim()).filter(Boolean);

    if (parts.length >= 2) {
      city = parts[0];
      const tail = parts[parts.length - 1];
      const upper = tail.toUpperCase();
      if (US_STATE_CODES.has(upper)) {
        state = upper;
        country = 'United States';
      } else if (COUNTRY_CODE_MAP[upper]) {
        country = COUNTRY_CODE_MAP[upper];
      } else {
        country = tail;
      }
    } else if (parts.length === 1) {
      const only = parts[0];
      const upper = only.toUpperCase();
      if (COUNTRY_CODE_MAP[upper]) {
        country = COUNTRY_CODE_MAP[upper];
      } else {
        country = only;
      }
    }
  }

  // Fallback for city using onsiteAtLocation, but skip remote/WAH postings
  if (!isRemote && !city && req.onsiteAtLocation && req.onsiteAtLocation !== 'N/A') {
    city = req.onsiteAtLocation;
  }

  return { city, state, country };
}

/**
 * Normalize the value emitted by SingleDatePicker (which can be a string or
 * a Date | null depending on the shape of `value` it received) into the
 * `YYYY-MM-DD` ISO date string we persist on job postings.
 */
function normalizeDatePickerValue(next: string | Date | null | undefined): string {
  if (next == null || next === '') return '';
  if (typeof next === 'string') return next;
  if (next instanceof Date) {
    if (isNaN(next.getTime())) return '';
    const y = next.getFullYear();
    const m = String(next.getMonth() + 1).padStart(2, '0');
    const d = String(next.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return '';
}

function normalizeDateInput(value: string | undefined | null): string {
  if (!value) return '';
  // Accept ISO timestamps or yyyy-mm-dd; coerce to yyyy-mm-dd
  const s = String(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
}

function formatLocalISO(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function addDaysToISO(iso: string, days: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  d.setDate(d.getDate() + days);
  return formatLocalISO(d);
}

function diffDaysISO(startISO: string, endISO: string): number {
  const startMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startISO);
  const endMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(endISO);
  if (!startMatch || !endMatch) return 0;
  const start = new Date(Number(startMatch[1]), Number(startMatch[2]) - 1, Number(startMatch[3]));
  const end = new Date(Number(endMatch[1]), Number(endMatch[2]) - 1, Number(endMatch[3]));
  return Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
}

// Returns the next valid posting cycle date for the given posting type,
// relative to `today`. External cycles on the 1st of the month, Internal
// on the 15th. If today is already past the cycle day, rolls forward to
// the next valid cycle day (15th for External when today is between the
// 2nd and 15th, or the 1st of next month otherwise).
function getNextValidCycleDate(postingType: string, today: Date = new Date()): string {
  const year = today.getFullYear();
  const month = today.getMonth();
  const day = today.getDate();
  const firstOfNextMonth = (): string => {
    const next = new Date(year, month + 1, 1);
    return formatLocalISO(next);
  };

  if (postingType === 'Internal') {
    if (day <= 15) {
      return formatLocalISO(new Date(year, month, 15));
    }
    return firstOfNextMonth();
  }

  // External (default)
  if (day <= 1) {
    return formatLocalISO(new Date(year, month, 1));
  }
  if (day <= 15) {
    return formatLocalISO(new Date(year, month, 15));
  }
  return firstOfNextMonth();
}

// Sanitizes a candidate start date: if it is today or in the future, keep
// it as-is; otherwise return the next valid cycle date for the posting
// type so the form never opens with an expired start date.
function sanitizeStartDate(
  candidate: string | undefined | null,
  postingType: string,
  today: Date = new Date(),
): string {
  const todayISO = formatLocalISO(today);
  const normalized = normalizeDateInput(candidate);
  if (normalized && normalized >= todayISO) return normalized;
  return getNextValidCycleDate(postingType, today);
}

// Recomputes a posting end date relative to a (possibly bumped) start
// date. If the original end was after the original start and not in the
// past, preserves the original duration; otherwise falls back to
// start + 30. Always returns a date that is on or after `newStart` and
// not in the past.
function sanitizePostingEndDate(
  originalStart: string | undefined | null,
  originalEnd: string | undefined | null,
  newStart: string,
  today: Date = new Date(),
): string {
  const todayISO = formatLocalISO(today);
  const origStart = normalizeDateInput(originalStart);
  const origEnd = normalizeDateInput(originalEnd);
  const fallback = addDaysToISO(newStart, 30);

  if (origStart && origEnd && origEnd > origStart && origEnd >= todayISO) {
    const duration = diffDaysISO(origStart, origEnd);
    if (duration > 0) {
      const candidate = addDaysToISO(newStart, duration);
      if (candidate >= newStart && candidate >= todayISO) {
        return candidate;
      }
    }
  }

  if (fallback >= newStart && fallback >= todayISO) return fallback;
  return newStart >= todayISO ? newStart : fallback;
}

interface JobPostingEditorProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: {
    content: string;
    jobPostingLinkId: string;
    status: string;
    postingTitle: string;
    city: string;
    state: string;
    country: string;
    postingType: string;
    startDate: string;
    endDate: string;
    internalStartDate: string;
    internalEndDate: string;
    externalStartDate: string;
    externalEndDate: string;
    positionType: string;
    isRemote: boolean;
  }) => void | Promise<string | null | void>;
  requisition?: RequisitionData | null;
  existingPosting?: {
    id?: string;
    jobPostingLinkId?: string | null;
    postingTitle?: string | null;
    positionType?: string | null;
    postingType?: string | null;
    city?: string | null;
    state?: string | null;
    country?: string | null;
    startDate?: string | null;
    endDate?: string | null;
    internalStartDate?: string | null;
    internalEndDate?: string | null;
    externalStartDate?: string | null;
    externalEndDate?: string | null;
    isRemote?: boolean | null;
    content?: string | null;
    status?: string | null;
  } | null;
}

const STYLE_OPTIONS: Array<{ value: string; label: string; icon: string; instruction: string }> = [
  { value: 'shorten', label: 'Shorten', icon: ShortenEmojiUrl, instruction: 'Rewrite the following text to be significantly shorter while preserving the key meaning.' },
  { value: 'expand', label: 'Expand', icon: ExpandEmojiUrl, instruction: 'Expand the following text with more detail, examples, and supporting information.' },
  { value: 'professional', label: 'Professional', icon: ProfessionalEmojiUrl, instruction: 'Rewrite the following text in a polished, professional, corporate tone.' },
  { value: 'casual', label: 'Casual', icon: CasualEmojiUrl, instruction: 'Rewrite the following text in a casual, conversational tone.' },
  { value: 'persuasive', label: 'Persuasive', icon: PersuasiveEmojiUrl, instruction: 'Rewrite the following text to be more persuasive and compelling.' },
  { value: 'friendly', label: 'Friendly', icon: FriendlyEmojiUrl, instruction: 'Rewrite the following text in a warm, friendly tone.' },
  { value: 'technical', label: 'Technical', icon: TechnicalEmojiUrl, instruction: 'Rewrite the following text using more precise, technical language.' },
  { value: 'polish', label: 'Polish for clarity', icon: PolishEmojiUrl, instruction: 'Polish the following text for clarity, grammar, and readability without changing its meaning.' },
  { value: 'fix_grammar', label: 'Fix grammar', icon: FixGrammarEmojiUrl, instruction: 'Correct any spelling, grammar, and punctuation errors in the following text without changing its meaning, tone, or wording beyond what is needed for correctness.' },
];

// Recolors a monochrome iQor SVG (imported via `?url`) using the CSS mask
// technique. Mirrors the proven pattern in IqorCheckbox: a *quoted* url inside
// the `mask`/`WebkitMask` shorthand. The longhand `maskImage` + unquoted url
// form silently fails on Vite dev asset URLs and renders a solid square.
const maskIconSx = (url: string, size: string, color: string) => ({
  display: 'inline-block',
  width: size,
  height: size,
  flexShrink: 0,
  backgroundColor: color,
  mask: `url("${url}") no-repeat center`,
  WebkitMask: `url("${url}") no-repeat center`,
  maskSize: 'contain',
  WebkitMaskSize: 'contain',
});

// Renders a full-color emoji asset (PNG in client/src/assets/emojis) as an
// <img>. These are multi-color, so the mask technique would strip their color.
function EmojiIcon({
  url,
  size = 'var(--spacing-20)',
  testId,
}: {
  url: string;
  size?: string;
  testId?: string;
}) {
  return (
    <Box
      component="img"
      src={url}
      alt=""
      aria-hidden="true"
      data-testid={testId}
      sx={{ width: size, height: size, flexShrink: 0, objectFit: 'contain' }}
    />
  );
}

const QUICK_ACTIONS = [
  { value: 'improve', label: 'Improve' },
  { value: 'fix_grammar', label: 'Fix Grammar' },
  { value: 'make_professional', label: 'Professional Tone' },
  { value: 'make_engaging', label: 'More Engaging' },
  { value: 'make_inclusive', label: 'Inclusive Language' },
  { value: 'summarize', label: 'Summarize' },
];

type PromptVariant = 'general' | 'entry_level' | 'technical';

const QUICK_ACTION_EXAMPLES: Record<string, Record<PromptVariant, string>> = {
  improve: {
    general:
      'Improve the following request to generate a complete job posting for a [Job Title], ensuring clarity, completeness, and better structure.',
    entry_level:
      'Improve a request to create a job description for a [Job Title] focused on customer service or entry-level roles, making it clearer and more effective.',
    technical:
      'Improve a request to generate a detailed job posting for a technical or specialized [Job Title], enhancing clarity and depth.',
  },
  fix_grammar: {
    general:
      'Correct the grammar and wording of a request that asks for a complete job posting for a [Job Title], including summary, responsibilities, skills, education, and physical requirements.',
    entry_level:
      'Fix grammar and wording in a request that asks for a customer service or entry-level job description for a [Job Title].',
    technical:
      'Correct grammar and wording in a request for generating a technical job posting for a [Job Title].',
  },
  make_professional: {
    general:
      'Rewrite a request to generate a job posting for a [Job Title] using a more professional and corporate tone.',
    entry_level:
      'Rewrite a request for an entry-level or customer service job description for a [Job Title] using a professional tone.',
    technical:
      'Rewrite a request for a technical or specialized job posting for a [Job Title] using a highly professional tone.',
  },
  make_engaging: {
    general:
      'Enhance a request for generating a job posting for a [Job Title] to make it more engaging and appealing to candidates.',
    entry_level:
      'Make a request for generating a customer service or entry-level job description for a [Job Title] more engaging and candidate-friendly.',
    technical:
      'Make a request for generating a technical job posting for a [Job Title] more engaging and attractive to skilled candidates.',
  },
  make_inclusive: {
    general:
      'Revise a request for generating a job posting for a [Job Title] to ensure inclusive and bias-free language.',
    entry_level:
      'Adapt a request for an entry-level or customer service job description for a [Job Title] to use inclusive and accessible language.',
    technical:
      'Revise a request for a technical job posting for a [Job Title] to ensure inclusive and unbiased language.',
  },
  summarize: {
    general:
      'Summarize a request that asks for generating a complete job posting for a [Job Title] with all key sections.',
    entry_level:
      'Summarize a request for creating a job description for a [Job Title] focused on customer service or entry-level tasks.',
    technical:
      'Summarize a request for generating a detailed technical job posting for a [Job Title].',
  },
};

function detectPromptVariant(prompt: string): 'general' | 'entry_level' | 'technical' | null {
  const p = prompt.toLowerCase();
  if (
    p.includes('technical or specialized') ||
    p.includes('specialized or technical') ||
    p.includes('technical job posting') ||
    p.includes('write a detailed job posting') ||
    (p.includes('technical') && (p.includes('job posting') || p.includes('specialized')))
  ) {
    return 'technical';
  }
  if (
    p.includes('entry-level') ||
    p.includes('entry level') ||
    p.includes('customer service') ||
    (p.includes('create a job description') && p.includes('simple, engaging language'))
  ) {
    return 'entry_level';
  }
  if (
    p.includes('generate a complete job posting') ||
    p.includes('complete job posting') ||
    p.includes('corporate job board') ||
    p.includes('all key sections')
  ) {
    return 'general';
  }
  return null;
}

interface JobLibraryEntry {
  jobCode: string;
  jobTitle: string;
  jobSummary: string;
  responsibilities: string;
  skillsRequirements: string;
  educationRequirements: string;
  physicalRequirements: string;
}

const JOB_LIBRARY_ROWS = jobTitleLibraryData as JobLibraryEntry[];

function normalizeJobTitle(value: string): string {
  return (value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Seniority / level suffixes that carry no role meaning. Stripped from the
// token sets used for scoring so e.g. "Finance Analyst II" doesn't match
// "Business Analyst II" purely on the shared "analyst"+"ii" tokens.
const JOB_LEVEL_TOKENS = new Set(['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii']);

function jobTitleScoringTokens(title: string): string[] {
  const all = normalizeJobTitle(title).split(' ').filter(Boolean);
  const meaningful = all.filter((t) => !JOB_LEVEL_TOKENS.has(t) && !/^\d+$/.test(t));
  return meaningful.length > 0 ? meaningful : all;
}

// Find the Job Library row that best matches a requisition's Job Title so the
// editor can prefill the description, saving recruiters from writing it from
// scratch. Strategy: exact normalized match → Sørensen–Dice token-set
// similarity (after dropping seniority-level noise tokens), accepting only a
// strong match (>= 0.6) so a generic fragment (e.g. "Agent" for "Senior
// Customer Service Agent") or an unrelated title falls back to the blank
// placeholder template rather than prefilling a misleading description.
function findBestJobLibraryMatch(jobTitle: string): JobLibraryEntry | null {
  const target = normalizeJobTitle(jobTitle);
  if (!target) return null;

  const exact = JOB_LIBRARY_ROWS.find((r) => normalizeJobTitle(r.jobTitle) === target);
  if (exact) return exact;

  const targetTokens = new Set(jobTitleScoringTokens(jobTitle));
  if (targetTokens.size === 0) return null;

  let best: JobLibraryEntry | null = null;
  let bestScore = 0;
  for (const r of JOB_LIBRARY_ROWS) {
    const rowTokens = new Set(jobTitleScoringTokens(r.jobTitle));
    if (rowTokens.size === 0) continue;
    let overlap = 0;
    for (const t of targetTokens) {
      if (rowTokens.has(t)) overlap++;
    }
    if (overlap === 0) continue;
    const dice = (2 * overlap) / (targetTokens.size + rowTokens.size);
    if (dice > bestScore) {
      bestScore = dice;
      best = r;
    }
  }
  return bestScore >= 0.6 ? best : null;
}

// Render one description section, using the library content when present
// (already-HTML content is inserted as-is, plain text is wrapped in <p>) and
// falling back to the editable placeholder when the library cell is blank.
function librarySectionHtml(label: string, content: string, fallback: string): string {
  const header = `<h3 style="color:var(--text-harder);">${label}</h3>`;
  const trimmed = (content || '').replace(/&nbsp;/g, ' ').trim();
  const textOnly = trimmed.replace(/<[^>]*>/g, '').trim();
  if (!trimmed || !textOnly) return `${header}${fallback}`;
  if (/<\/?[a-z][^>]*>/i.test(trimmed)) return `${header}${trimmed}`;
  return `${header}<p>${trimmed}</p>`;
}

function buildPrefilledTemplate(req: RequisitionData, _postingType: string, useLibrary: boolean): string {
  const isConfidential = req.isConfidential === true;
  const confidentialBanner = isConfidential
    ? '<p style="color:var(--text-extended-orange-main);font-style:italic;margin-top:0;">Confidential Requisition</p>'
    : '';

  // Prefill from the Job Library row that best matches the requisition Job
  // Title — only when creating a brand-new posting (useLibrary). Per spec, the
  // editor opens WITHOUT the boilerplate Header/Footer paragraphs. The user
  // explicitly opts in via the "Click to add Header/Footer" toggle button next
  // to the editor.
  const match = useLibrary ? findBestJobLibraryMatch(req.jobTitle || '') : null;
  if (match) {
    return [
      confidentialBanner,
      librarySectionHtml('Job Summary', match.jobSummary, '<p>Enter job summary here...</p>'),
      librarySectionHtml('Responsibilities', match.responsibilities, '<ul><li>Responsibility 1</li><li>Responsibility 2</li><li>Responsibility 3</li></ul>'),
      librarySectionHtml('Skills Requirements', match.skillsRequirements, '<ul><li>Skill 1</li><li>Skill 2</li><li>Skill 3</li></ul>'),
      librarySectionHtml('Education Requirements', match.educationRequirements, '<p>Enter education requirements here...</p>'),
      librarySectionHtml('Physical Requirements', match.physicalRequirements, '<p>Enter physical requirements here...</p>'),
    ].join('');
  }

  return `${confidentialBanner}<h3 style="color:var(--text-harder);">Job Summary</h3><p>Enter job summary here...</p><h3 style="color:var(--text-harder);">Responsibilities</h3><ul><li>Responsibility 1</li><li>Responsibility 2</li><li>Responsibility 3</li></ul><h3 style="color:var(--text-harder);">Skills Requirements</h3><ul><li>Skill 1</li><li>Skill 2</li><li>Skill 3</li></ul><h3 style="color:var(--text-harder);">Education Requirements</h3><p>Enter education requirements here...</p><h3 style="color:var(--text-harder);">Physical Requirements</h3><p>Enter physical requirements here...</p>`;
}

// Detect whether the supplied posting content already contains the canonical
// Header and/or Footer paragraphs. Used so legacy postings reopen with the
// "Header added" toggle pre-enabled and the EEO footer preserved.
function detectHeaderFooterEnabled(content: string | null | undefined): boolean {
  if (!content) return false;
  const leading = extractLeadingParagraph(content);
  if (leading && paragraphMatchesCanonicalIntro(leading)) return true;
  const trailing = extractTrailingParagraph(content);
  if (trailing && paragraphMatchesCanonicalFooter(trailing)) return true;
  return false;
}

// Module-level pointers the active JobPostingEditor instance keeps up to date.
// The Froala "headerFooterToggle" command is registered once below (at module
// load time) and delegates to these pointers so it always reaches the live
// component. Module-level registration is required because the FroalaEditor
// React child mounts (and binds its toolbar to existing commands) before the
// parent JobPostingEditor's useEffects run in production builds — a
// useEffect-based RegisterCommand would bind the toolbar to a not-yet-existing
// command, producing a no-op click in prod even though it works in dev (where
// StrictMode's double-invoke of effects happens to register the command in
// time on the second mount).
let currentHeaderFooterToggle: (() => void) | null = null;
let currentHeaderFooterEnabledReader: () => boolean = () => false;
let currentRewriteOpener: ((anchor: HTMLElement) => void) | null = null;

(function registerRewriteCommand() {
  const F: any = FroalaEditorLib as any;
  if (!F?.RegisterCommand || !F?.DefineIcon) return;
  if (F.COMMANDS && F.COMMANDS.rewriteWithAI) return;
  if (F.DefineIconTemplate) {
    F.DefineIconTemplate(
      'rewriteAIText',
      '<span class="rewrite-ai-glyph" aria-hidden="true"></span><span class="fr-text-label">Rewrite with AI</span>',
    );
  }
  F.DefineIcon('rewriteWithAI', {
    NAME: 'Rewrite with AI',
    template: 'rewriteAIText',
  });
  F.RegisterCommand('rewriteWithAI', {
    title: 'Rewrite with AI',
    focus: false,
    undo: false,
    refreshAfterCallback: false,
    callback: function (this: any) {
      // Anchor to the clicked editor's own toolbar button rather than the
      // first matching button in the document — important when multiple
      // editors / responsive duplicate toolbars are mounted.
      const tb = this?.$tb?.[0] as HTMLElement | undefined;
      const btn =
        tb?.querySelector<HTMLElement>('button[data-cmd="rewriteWithAI"]') ??
        document.querySelector<HTMLElement>('button[data-cmd="rewriteWithAI"]');
      if (!btn) return;
      currentRewriteOpener?.(btn);
    },
  });
})();

(function registerHeaderFooterCommand() {
  const F: any = FroalaEditorLib as any;
  if (!F?.RegisterCommand || !F?.DefineIcon) return;
  if (F.COMMANDS && F.COMMANDS.headerFooterToggle) return;
  if (F.DefineIconTemplate) {
    F.DefineIconTemplate(
      'headerFooterText',
      '<span class="hf-toggle-glyph" aria-hidden="true">+</span><span class="fr-text-label">[NAME]</span>',
    );
  }
  F.DefineIcon('headerFooterToggle', {
    NAME: 'Add Header / Footer',
    template: 'headerFooterText',
  });
  F.RegisterCommand('headerFooterToggle', {
    title: 'Add / Remove Header & Footer',
    focus: false,
    undo: false,
    refreshAfterCallback: true,
    callback: () => {
      currentHeaderFooterToggle?.();
    },
    refresh: function ($btn: any) {
      const enabled = currentHeaderFooterEnabledReader();
      const label = enabled ? 'Remove Header / Footer' : 'Add Header / Footer';
      const glyph = enabled ? '\u2212' : '+';
      if ($btn && $btn[0]) {
        const el = $btn[0] as HTMLElement;
        el.setAttribute('title', label);
        const span = el.querySelector('.fr-text-label');
        if (span) span.textContent = label;
        const glyphEl = el.querySelector('.hf-toggle-glyph');
        if (glyphEl) glyphEl.textContent = glyph;
        $btn.toggleClass('fr-active', enabled);
      }
    },
  });
})();

export function JobPostingEditor({ open, onClose, onSave, requisition, existingPosting }: JobPostingEditorProps) {
  const [content, setContent] = useState('');
  const [postingTitle, setPostingTitle] = useState('');
  const [fieldCity, setFieldCity] = useState('');
  const [fieldState, setFieldState] = useState('');
  const [fieldCountry, setFieldCountry] = useState('');
  const [fieldPostingType, setFieldPostingType] = useState('External');
  const [fieldStartDate, setFieldStartDate] = useState('');
  const [fieldEndDate, setFieldEndDate] = useState('');
  const [internalStartDate, setInternalStartDate] = useState('');
  const [internalEndDate, setInternalEndDate] = useState('');
  const [externalStartDate, setExternalStartDate] = useState('');
  const [externalEndDate, setExternalEndDate] = useState('');
  const [fieldIsRemote, setFieldIsRemote] = useState(false);
  const [positionType, setPositionType] = useState('');
  const [customPrompt, setCustomPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' | 'info' }>({ open: false, message: '', severity: 'info' });
  const [linkId, setLinkId] = useState('');
  const [aiExpanded, setAiExpanded] = useState(true);
  const [attemptedPublish, setAttemptedPublish] = useState(false);
  const [isAIInputFocused, setIsAIInputFocused] = useState(false);
  // When the user highlights text in the editor, the captured text is
  // appended directly into the AI prompt input (customPrompt) so the
  // assistant can act on the highlighted snippet without a separate UI.
  const onEditorSelectionRef = useRef<(text: string) => void>(() => {});
  const lastInjectedSelectionRef = useRef<string>('');
  onEditorSelectionRef.current = (text: string) => {
    if (!text || text === lastInjectedSelectionRef.current) return;
    lastInjectedSelectionRef.current = text;
    setCustomPrompt((prev) => {
      const trimmedPrev = prev.trimEnd();
      const separator = trimmedPrev ? `${trimmedPrev}\n\n` : '';
      return `${separator}"${text}"`;
    });
  };
  const [publishedModalOpen, setPublishedModalOpen] = useState(false);
  const [jobLibraryOpen, setJobLibraryOpen] = useState(false);
  const [rewriteAnchorEl, setRewriteAnchorEl] = useState<HTMLElement | null>(null);
  const [rewriteSelectedText, setRewriteSelectedText] = useState('');
  const [rewriteResult, setRewriteResult] = useState<string | null>(null);
  const [rewriteLastActionLabel, setRewriteLastActionLabel] = useState<string>('');
  const [rewriteLastActionIcon, setRewriteLastActionIcon] = useState<string>('');
  const [rewritePendingActionLabel, setRewritePendingActionLabel] = useState<string>('');
  const [rewritePendingActionIcon, setRewritePendingActionIcon] = useState<string>('');
  const [rewriteChatInput, setRewriteChatInput] = useState('');
  const [rewriteLoading, setRewriteLoading] = useState(false);
  const [styleMenuAnchor, setStyleMenuAnchor] = useState<HTMLElement | null>(null);
  const [workLocations, setWorkLocations] = useState<WorkLocationItem[]>([]);
  const [countries, setCountries] = useState<Array<{ code: string; name: string }>>([]);
  const [headerFooterEnabled, setHeaderFooterEnabled] = useState(false);
  const [titleRequiredError, setTitleRequiredError] = useState(false);
  const editorRef = useRef<FroalaEditor | null>(null);
  const lastTemplateRef = useRef<string | null>(null);
  const headerRef = useRef<string>('');
  const footerRef = useRef<string>('');
  const initialPostingValuesRef = useRef<{
    postingTitle: string;
    content: string;
    city: string;
    state: string;
    country: string;
    postingType: string;
    startDate: string;
    endDate: string;
    internalStartDate: string;
    internalEndDate: string;
    externalStartDate: string;
    externalEndDate: string;
    isRemote: boolean;
    positionType: string;
  } | null>(null);

  useEffect(() => {
    const fetchFoundationObjects = async () => {
      try {
        const response = await fetch('/api/foundation-objects');
        if (response.ok) {
          const data = await response.json();
          const locs: WorkLocationItem[] = data
            .filter((obj: Record<string, unknown>) => obj.objectType === 'work_location')
            .map((obj: Record<string, unknown>) => ({
              code: obj.code as string,
              name: obj.name as string,
              parentCode: (obj.parentCode as string | undefined) ?? undefined,
            }))
            .sort((a: WorkLocationItem, b: WorkLocationItem) => a.name.localeCompare(b.name));
          setWorkLocations(locs);

          const ctry: Array<{ code: string; name: string }> = data
            .filter((obj: Record<string, unknown>) => obj.objectType === 'country')
            .map((obj: Record<string, unknown>) => ({
              code: obj.code as string,
              name: obj.name as string,
            }))
            .sort((a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name));
          setCountries(ctry);
        }
      } catch (error) {
        console.error('Error fetching foundation objects:', error);
      }
    };
    fetchFoundationObjects();
  }, []);

  // Reverse map: country *name* -> code (e.g. "Philippines" -> "PHL"), built
  // from both the live API list and the static fallback so cascading still
  // works before the API call completes.
  const countryNameToCode = useMemo(() => {
    const m = new Map<string, string>();
    Object.entries(COUNTRY_CODE_MAP).forEach(([code, name]) => {
      if (!m.has(name)) m.set(name, code);
    });
    countries.forEach((c) => m.set(c.name, c.code));
    return m;
  }, [countries]);

  // Available countries for the combobox: prefer live API list, fall back to
  // the names in COUNTRY_CODE_MAP so the dropdown is never empty.
  const countryOptions = useMemo(() => {
    if (countries.length > 0) return countries.map((c) => c.name);
    const fallback = Array.from(new Set(Object.values(COUNTRY_CODE_MAP)));
    return fallback.sort((a, b) => a.localeCompare(b));
  }, [countries]);

  // States available for the currently selected country.
  const availableStates = useMemo(() => {
    if (!fieldCountry) return [] as string[];
    return STATES_BY_COUNTRY[fieldCountry] ?? [];
  }, [fieldCountry]);

  // Work locations filtered by country: when no country is picked, show every
  // iQor work location; otherwise restrict to the ones whose parentCode maps
  // to the selected country.
  const filteredWorkLocations = useMemo(() => {
    if (!fieldCountry) return workLocations;
    const targetCode = countryNameToCode.get(fieldCountry);
    if (!targetCode) return workLocations;
    return workLocations.filter((wl) => {
      if (!wl.parentCode) return false;
      // Match either the raw parentCode or the name resolved from it.
      return (
        wl.parentCode === targetCode ||
        COUNTRY_CODE_MAP[wl.parentCode] === fieldCountry
      );
    });
  }, [workLocations, fieldCountry, countryNameToCode]);

  useEffect(() => {
    if (open && requisition) {
      setPostingTitle(requisition.jobTitle || '');

      const parsed = parseLocation(requisition);
      setFieldCity(requisition.jobPostingCity ?? parsed.city);
      setFieldState(requisition.jobPostingState ?? parsed.state);
      setFieldCountry(
        requisition.jobPostingCountry ??
          (parsed.country || requisition.country || requisition.workLocation || '')
      );

      const rawType =
        requisition.jobPostingType ||
        (requisition.posting === 'Internal' ? 'Internal' : 'External');
      const inferredType = rawType === 'Internal' ? 'Internal' : 'External';
      setFieldPostingType(inferredType);

      // On opening the Create Job Posting flow, Start Date defaults to
      // today and End Date is intentionally blank. The existingPosting
      // override block below replaces these when editing a saved posting.
      const now = new Date();
      const startDate = formatLocalISO(now);
      const safeEnd = '';
      setFieldStartDate(startDate);
      setFieldEndDate(safeEnd);

      setInternalStartDate(normalizeDateInput(requisition.internalPostingStartDate) || (inferredType !== 'External' ? startDate : ''));
      setInternalEndDate(normalizeDateInput(requisition.internalPostingEndDate) || (inferredType !== 'External' ? safeEnd : ''));
      setExternalStartDate(normalizeDateInput(requisition.externalPostingStartDate) || (inferredType !== 'Internal' ? startDate : ''));
      setExternalEndDate(normalizeDateInput(requisition.externalPostingEndDate) || (inferredType !== 'Internal' ? safeEnd : ''));
      setFieldIsRemote(false);

      // requisitionType is the canonical column we save into; prefer it on reopen
      setPositionType(requisition.requisitionType || requisition.positionType || '');

      setCustomPrompt('');
      setAiExpanded(true);
      setTitleRequiredError(false);
      const rawInitial = requisition.jobPostingContent
        ? requisition.jobPostingContent
        : buildPrefilledTemplate(requisition, inferredType, !existingPosting);
      // Self-heal legacy data: if a posting was saved with two consecutive
      // copies of the same intro paragraph (an older bug in the AI Apply
      // path), collapse them to one before seeding the editor state. This
      // means just opening the posting cleans the duplication up.
      const initialContent = collapseDuplicateLeadingIntro(rawInitial);
      setContent(initialContent);
      if (requisition.jobPostingContent) {
        lastTemplateRef.current = null;
      } else {
        lastTemplateRef.current = initialContent;
      }
      // Detect Header/Footer toggle state by inspecting the saved content.
      // Legacy postings that already start with a canonical intro (or end
      // with the canonical EEO footer) reopen with the toggle enabled so
      // the existing self-healing in `splitHeaderAndBody` keeps working.
      const enabled = detectHeaderFooterEnabled(initialContent);
      setHeaderFooterEnabled(enabled);
      // Seed the protected-header / footer trackers based on what the
      // initial content actually contains.
      const leading = extractLeadingParagraph(initialContent);
      if (leading && paragraphMatchesCanonicalIntro(leading)) {
        headerRef.current = leading;
      } else {
        headerRef.current = '';
      }
      const trailing = extractTrailingParagraph(initialContent);
      if (trailing && paragraphMatchesCanonicalFooter(trailing)) {
        footerRef.current = trailing;
      } else {
        footerRef.current = '';
      }
      if (requisition.jobPostingLinkId) {
        setLinkId(requisition.jobPostingLinkId);
      } else {
        const newLinkId = `jp-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
        setLinkId(newLinkId);
      }

      // Hydrate from an existing job_postings row when editing a specific
      // posting. These overrides take precedence over the requisition-derived
      // defaults above. Only non-null fields override.
      if (existingPosting) {
        if (existingPosting.postingTitle != null) setPostingTitle(existingPosting.postingTitle || '');
        if (existingPosting.city != null) setFieldCity(existingPosting.city || '');
        if (existingPosting.state != null) setFieldState(existingPosting.state || '');
        if (existingPosting.country != null) setFieldCountry(existingPosting.country || '');
        if (existingPosting.postingType) {
          const t = existingPosting.postingType;
          setFieldPostingType(t === 'Internal' ? 'Internal' : 'External');
        }
        if (existingPosting.startDate != null) setFieldStartDate(normalizeDateInput(existingPosting.startDate) || '');
        if (existingPosting.endDate != null) setFieldEndDate(normalizeDateInput(existingPosting.endDate) || '');
        if (existingPosting.internalStartDate != null) setInternalStartDate(normalizeDateInput(existingPosting.internalStartDate) || '');
        if (existingPosting.internalEndDate != null) setInternalEndDate(normalizeDateInput(existingPosting.internalEndDate) || '');
        if (existingPosting.externalStartDate != null) setExternalStartDate(normalizeDateInput(existingPosting.externalStartDate) || '');
        if (existingPosting.externalEndDate != null) setExternalEndDate(normalizeDateInput(existingPosting.externalEndDate) || '');
        if (existingPosting.isRemote != null) setFieldIsRemote(existingPosting.isRemote === true);
        if (existingPosting.positionType != null) setPositionType(existingPosting.positionType || '');
        if (existingPosting.content != null && existingPosting.content.length > 0) {
          const initialContent = collapseDuplicateLeadingIntro(existingPosting.content);
          setContent(initialContent);
          lastTemplateRef.current = null;
          const enabled = detectHeaderFooterEnabled(initialContent);
          setHeaderFooterEnabled(enabled);
          const leading = extractLeadingParagraph(initialContent);
          headerRef.current =
            leading && paragraphMatchesCanonicalIntro(leading) ? leading : '';
          const trailing = extractTrailingParagraph(initialContent);
          footerRef.current =
            trailing && paragraphMatchesCanonicalFooter(trailing) ? trailing : '';
        }
        if (existingPosting.jobPostingLinkId) setLinkId(existingPosting.jobPostingLinkId);

        initialPostingValuesRef.current = {
          postingTitle: existingPosting.postingTitle ?? '',
          content: collapseDuplicateLeadingIntro(existingPosting.content),
          city: existingPosting.city ?? '',
          state: existingPosting.state ?? '',
          country: existingPosting.country ?? '',
          postingType: existingPosting.postingType === 'Internal' ? 'Internal' : 'External',
          startDate: normalizeDateInput(existingPosting.startDate) || '',
          endDate: normalizeDateInput(existingPosting.endDate) || '',
          internalStartDate: normalizeDateInput(existingPosting.internalStartDate) || '',
          internalEndDate: normalizeDateInput(existingPosting.internalEndDate) || '',
          externalStartDate: normalizeDateInput(existingPosting.externalStartDate) || '',
          externalEndDate: normalizeDateInput(existingPosting.externalEndDate) || '',
          isRemote: existingPosting.isRemote === true,
          positionType: existingPosting.positionType ?? '',
        };
      } else {
        initialPostingValuesRef.current = null;
      }
    }
  }, [open, requisition, existingPosting]);

  useEffect(() => {
    if (!open || !requisition) return;
    if (!headerFooterEnabled) return;
    const nextIntro = getIntroParagraph(fieldPostingType);
    setContent((current) => {
      if (!current) return current;
      // Use the tolerant splitter so a Froala-normalized intro is still
      // recognized as the leading header. Then rebuild via
      // combineHeaderBodyFooter so the result is guaranteed to contain the
      // new intro exactly once at the top — even if the body somehow
      // already starts with another intro paragraph.
      const { header: existingHeader, body, footer: existingFooter } = splitHeaderBodyFooter(
        current,
        headerRef.current,
        footerRef.current,
      );
      if (!existingHeader && !existingFooter) {
        // The user must have stripped both manually; honor that and don't
        // reinject. Sync the toggle state to off.
        setHeaderFooterEnabled(false);
        return current;
      }
      // Only swap a header that was already present — never auto-inject a
      // header into a legacy posting that only had a footer. Same goes for
      // the footer in the opposite direction: a legacy posting with only
      // a recognized intro must not silently gain the EEO footer here.
      const nextHeader = existingHeader ? nextIntro : '';
      const nextFooter = existingFooter || '';
      headerRef.current = nextHeader;
      footerRef.current = nextFooter;
      return combineHeaderBodyFooter(nextHeader, body, nextFooter);
    });
  }, [fieldPostingType, open, requisition, headerFooterEnabled]);

  const toggleHeaderFooterRef = useRef<() => void>(() => {});
  const headerFooterEnabledRef = useRef<boolean>(false);
  useEffect(() => { headerFooterEnabledRef.current = headerFooterEnabled; }, [headerFooterEnabled]);
  // Whenever the toggle state changes, ask Froala to re-run the button's
  // `refresh` callback so the label/icon stay in sync.
  useEffect(() => {
    const ed: any = editorRef.current as any;
    const inst = ed?.editor ?? ed?.getEditor?.();
    inst?.button?.bulkRefresh?.();
  }, [headerFooterEnabled]);

  // Keep the module-level state reader up to date so the once-registered
  // Froala command always reflects this live instance's toggle state.
  useEffect(() => {
    const reader = () => headerFooterEnabledRef.current;
    currentHeaderFooterEnabledReader = reader;
    return () => {
      if (currentHeaderFooterEnabledReader === reader) {
        currentHeaderFooterEnabledReader = () => false;
      }
    };
  }, []);

  const updateHeaderFooterButtonDom = () => {
    const enabled = headerFooterEnabledRef.current;
    const label = enabled ? 'Remove Header / Footer' : 'Add Header / Footer';
    const glyph = enabled ? '\u2212' : '+';
    // Some Froala flows (e.g. a model rebuild after our content change) can
    // re-render the toolbar mid-flight. Update every matching button in the
    // document so the label/icon are guaranteed to be correct after the
    // click, with no perceptible lag.
    document
      .querySelectorAll<HTMLElement>('button[data-cmd="headerFooterToggle"]')
      .forEach((el) => {
        el.setAttribute('title', label);
        const span = el.querySelector('.fr-text-label');
        if (span) span.textContent = label;
        const glyphEl = el.querySelector('.hf-toggle-glyph');
        if (glyphEl) glyphEl.textContent = glyph;
        el.classList.toggle('fr-active', enabled);
      });
  };

  const handleToggleHeaderFooter = () => {
    // Snapshot the pre-flip value off the ref (the source of truth) rather
    // than the React state closure — `headerFooterEnabled` from closure can
    // be stale relative to the ref in some production-only call orderings.
    const wasEnabled = headerFooterEnabledRef.current;
    // Flip the ref synchronously so Froala's `refreshAfterCallback` (which
    // runs right after our command callback) sees the new state on the very
    // first click — otherwise the button label visually lags one render
    // behind the actual content change.
    headerFooterEnabledRef.current = !wasEnabled;
    // Paint the new label/icon immediately, without waiting for Froala's
    // refresh cycle or a React re-render.
    updateHeaderFooterButtonDom();
    setContent((current) => {
      if (wasEnabled) {
        // Strip both header and footer.
        const { body } = splitHeaderBodyFooter(current, headerRef.current, footerRef.current);
        headerRef.current = '';
        footerRef.current = '';
        return body;
      }
      // Add header + footer based on current posting type.
      const nextIntro = getIntroParagraph(fieldPostingType);
      const nextFooter = EEO_FOOTER_PARAGRAPH;
      headerRef.current = nextIntro;
      footerRef.current = nextFooter;
      return combineHeaderBodyFooter(nextIntro, current, nextFooter);
    });
    setHeaderFooterEnabled(!wasEnabled);
  };

  // Keep both the local toggle ref and the module-level pointer (used by the
  // once-registered Froala command) pointing at the live handler.
  useEffect(() => {
    toggleHeaderFooterRef.current = handleToggleHeaderFooter;
    currentHeaderFooterToggle = handleToggleHeaderFooter;
    return () => {
      if (currentHeaderFooterToggle === handleToggleHeaderFooter) {
        currentHeaderFooterToggle = null;
      }
    };
  });

  const froalaConfig = useMemo(
    () => ({
      placeholderText: 'Start typing your job posting here, or use the AI assistant to generate content...',
      charCounterCount: true,
      // Flatten the toolbar so every text and paragraph button is visible
      // directly (no "more text"/"more paragraph" collapsed dropdowns and no
      // trailing "..." overflow toggle). Using the grouped object form with a
      // high `buttonsVisible` keeps every button on the bar without Froala
      // collapsing the overflow into a three-dots "more" button.
      toolbarButtons: {
        moreText: {
          buttons: ['bold', 'italic', 'underline', 'strikeThrough', 'fontFamily', 'fontSize', 'textColor', 'backgroundColor', 'clearFormatting'],
          buttonsVisible: 30,
        },
        moreParagraph: {
          buttons: ['paragraphFormat', 'alignLeft', 'alignCenter', 'alignRight', 'alignJustify', 'formatOLSimple', 'formatUL', 'outdent', 'indent'],
          buttonsVisible: 30,
        },
        moreRich: {
          buttons: ['insertLink', 'insertTable', 'insertHR'],
          buttonsVisible: 30,
        },
        moreMisc: {
          buttons: ['undo', 'redo', 'fullscreen', 'html', 'headerFooterToggle', 'rewriteWithAI'],
          buttonsVisible: 30,
          align: 'left',
        },
      },
      toolbarButtonsMD: {
        moreText: {
          buttons: ['bold', 'italic', 'underline', 'strikeThrough', 'fontFamily', 'fontSize', 'textColor', 'backgroundColor', 'clearFormatting'],
          buttonsVisible: 30,
        },
        moreParagraph: {
          buttons: ['paragraphFormat', 'alignLeft', 'alignCenter', 'alignRight', 'alignJustify', 'formatOLSimple', 'formatUL', 'outdent', 'indent'],
          buttonsVisible: 30,
        },
        moreRich: {
          buttons: ['insertLink', 'insertTable', 'insertHR'],
          buttonsVisible: 30,
        },
        moreMisc: {
          buttons: ['undo', 'redo', 'fullscreen', 'html', 'headerFooterToggle', 'rewriteWithAI'],
          buttonsVisible: 30,
          align: 'left',
        },
      },
      toolbarButtonsSM: [
        'bold', 'italic', 'underline', 'fontFamily', 'fontSize', 'textColor',
        '|',
        'paragraphFormat', 'alignLeft', 'alignCenter', 'formatOLSimple', 'formatUL', 'outdent', 'indent',
        '|',
        'insertLink', 'undo', 'redo',
      ],
      toolbarButtonsXS: [
        'bold', 'italic', 'underline', 'fontFamily', 'fontSize', 'textColor',
        '|',
        'paragraphFormat', 'alignLeft', 'alignCenter', 'formatOLSimple', 'formatUL', 'outdent', 'indent',
        '|',
        'insertLink', 'undo', 'redo',
      ],
      // Fill the parent container; internal Froala wrapper handles scrolling.
      heightMin: 0,
      heightMax: 100000,
      attribution: false,
      key: 'open',
      events: {
        'mouseup': function () {
          // `this` is the Froala editor instance
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const ed = this as any;
          const text = (ed?.selection?.text?.() ?? '').toString().trim();
          if (text) onEditorSelectionRef.current(text);
        },
        'keyup': function (event: KeyboardEvent) {
          if (!event.shiftKey && !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const ed = this as any;
          const text = (ed?.selection?.text?.() ?? '').toString().trim();
          if (text) onEditorSelectionRef.current(text);
        },
      },
    }),
    []
  );

  useEffect(() => {
    const opener = (anchor: HTMLElement) => {
      const ed: any = editorRef.current as any;
      const inst = ed?.editor ?? ed?.getEditor?.();
      const text = (inst?.selection?.text?.() ?? '').toString().trim();
      setRewriteSelectedText(text);
      setRewriteResult(null);
      setRewriteLastActionLabel('');
      setRewriteLastActionIcon('');
      setRewriteChatInput('');
      try { inst?.selection?.save?.(); } catch { /* noop */ }
      setRewriteAnchorEl(anchor);
    };
    currentRewriteOpener = opener;
    return () => {
      if (currentRewriteOpener === opener) currentRewriteOpener = null;
    };
  }, []);

  const closeRewritePopover = () => {
    setRewriteAnchorEl(null);
    setStyleMenuAnchor(null);
    // Return keyboard focus to the editor on close so the user isn't
    // stranded after dismissing the popover with Esc or the X button.
    try {
      const ed: any = editorRef.current as any;
      const inst = ed?.editor ?? ed?.getEditor?.();
      inst?.events?.focus?.();
    } catch {
      /* noop */
    }
  };

  const runRewrite = async (instruction: string, label: string, icon: string) => {
    setRewriteLoading(true);
    setRewriteLastActionLabel(label);
    setRewriteLastActionIcon(icon);
    try {
      const baseText = rewriteSelectedText || '';
      const customPromptText = baseText
        ? `${instruction}\n\nReturn ONLY the rewritten text in HTML, with no preamble, no commentary, and no surrounding code fences.\n\nText to rewrite:\n"""${baseText}"""`
        : `${instruction}\n\nReturn ONLY the resulting text in HTML, with no preamble, no commentary, and no surrounding code fences.`;
      const response = await fetch('/api/ai/job-posting-assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'custom',
          content: '',
          header: '',
          jobTitle: postingTitle || requisition?.jobTitle || '',
          requisitionData: requisition,
          customPrompt: customPromptText,
          postingType: fieldPostingType,
        }),
      });
      if (response.ok) {
        const data = await response.json();
        const ai = typeof data.content === 'string' ? data.content : '';
        setRewriteResult(ai);
      } else {
        setSnackbar({ open: true, message: 'AI assist failed. Please try again.', severity: 'error' });
      }
    } catch (error) {
      console.error('Rewrite AI error:', error);
      setSnackbar({ open: true, message: 'AI assist failed. Please try again.', severity: 'error' });
    } finally {
      setRewriteLoading(false);
    }
  };

  const handleStyleSelect = (opt: typeof STYLE_OPTIONS[number]) => {
    setStyleMenuAnchor(null);
    // Drop a ready-built prompt into the input so the user can review or
    // tweak it before sending, instead of firing the rewrite immediately.
    setRewriteChatInput(opt.instruction);
    // Remember the short label/icon so the title shows e.g. "Fix grammar"
    // instead of the full instruction text.
    setRewritePendingActionLabel(opt.label);
    setRewritePendingActionIcon(opt.icon);
  };

  const handleRewriteChatSend = () => {
    const trimmed = rewriteChatInput.trim();
    if (!trimmed) return;
    setRewriteChatInput('');
    // Use the selected style's short label/icon for the title when available;
    // otherwise (free-form prompt) fall back to a generic label.
    const label = rewritePendingActionLabel || 'Custom request';
    const icon = rewritePendingActionIcon || PolishEmojiUrl;
    setRewritePendingActionLabel('');
    setRewritePendingActionIcon('');
    runRewrite(trimmed, label, icon);
  };

  const handleRewriteInsert = () => {
    if (!rewriteResult) return;
    const ed: any = editorRef.current as any;
    const inst = ed?.editor ?? ed?.getEditor?.();
    if (!inst) {
      closeRewritePopover();
      return;
    }
    try { inst.events?.focus?.(); } catch { /* noop */ }
    try { inst.selection?.restore?.(); } catch { /* noop */ }
    try { inst.html?.insert?.(rewriteResult, true); } catch { /* noop */ }
    try { inst.undo?.saveStep?.(); } catch { /* noop */ }
    closeRewritePopover();
  };

  const handleAIQuickAction = (action: string) => {
    const examples = QUICK_ACTION_EXAMPLES[action];
    if (!examples) return;
    const variant = (detectPromptVariant(customPrompt) ?? 'general') as PromptVariant;
    const jobTitle = (postingTitle || requisition?.jobTitle || '').trim() || '[Job Title]';
    const example = examples[variant].replaceAll('[Job Title]', jobTitle);
    // If the user has already typed (or pasted highlighted text) into the
    // prompt input, scope the instruction to that content.
    const existing = customPrompt.trim();
    const next = existing ? `${example}\n\nApply this to the following text:\n${existing}` : example;
    setCustomPrompt(next);
  };

  const handleCustomAI = async () => {
    const trimmed = customPrompt.trim();
    if (!trimmed) {
      setSnackbar({ open: true, message: 'Please enter a custom instruction', severity: 'info' });
      return;
    }
    const variant = detectPromptVariant(trimmed);
    const effectiveJobTitle = (postingTitle || requisition?.jobTitle || '').trim();

    setIsLoading(true);
    const { header, body: bodyOnly, footer } = splitHeaderBodyFooter(
      content,
      headerRef.current,
      footerRef.current,
    );
    try {
      const body = variant
        ? {
            action: 'generate_full',
            promptVariant: variant,
            content: bodyOnly,
            header,
            jobTitle: effectiveJobTitle || 'Position',
            requisitionData: requisition,
            customPrompt: trimmed,
            postingType: fieldPostingType,
          }
        : {
            action: 'custom',
            content: bodyOnly,
            header,
            jobTitle: effectiveJobTitle,
            requisitionData: requisition,
            customPrompt: trimmed,
            postingType: fieldPostingType,
          };
      const response = await fetch('/api/ai/job-posting-assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (response.ok) {
        const data = await response.json();
        const aiBody = typeof data.content === 'string' ? data.content : '';
        // Defensively rebuild via combineHeaderBodyFooter so we never end up
        // with two intros at the top or two footers at the bottom, even if
        // the AI response itself includes an intro/footer paragraph.
        const rebuilt = header || footer
          ? combineHeaderBodyFooter(header, aiBody, footer)
          : aiBody;
        setContent(collapseDuplicateLeadingIntro(rebuilt, header || null));
        lastTemplateRef.current = null;
        setSnackbar({
          open: true,
          message: variant ? 'Job posting generated successfully!' : 'AI content updated successfully!',
          severity: 'success',
        });
      } else {
        setSnackbar({ open: true, message: 'AI assist failed. Please try again.', severity: 'error' });
      }
    } catch (error) {
      console.error('AI assist error:', error);
      setSnackbar({ open: true, message: 'AI assist failed. Please try again.', severity: 'error' });
    } finally {
      setIsLoading(false);
      setCustomPrompt('');
      lastInjectedSelectionRef.current = '';
    }
  };

  const handleSave = async () => {
    const result = await onSave({
      content,
      jobPostingLinkId: linkId,
      status: 'Draft',
      postingTitle,
      city: fieldCity,
      state: fieldState,
      country: fieldCountry,
      postingType: fieldPostingType,
      startDate: fieldStartDate,
      endDate: fieldEndDate,
      internalStartDate,
      internalEndDate,
      externalStartDate,
      externalEndDate,
      positionType,
      isRemote: fieldIsRemote,
    });
    if (typeof result === 'string' && result) {
      setSnackbar({ open: true, message: result, severity: 'error' });
      return;
    }
    onClose();
  };

  const handlePublish = async () => {
    const audienceMissing = fieldPostingType !== 'Internal' && fieldPostingType !== 'External';
    const startMissing = !fieldStartDate;
    const titleMissing = !postingTitle.trim();

    if (titleMissing || audienceMissing || startMissing || endDateError) {
      setAttemptedPublish(true);
      setTitleRequiredError(titleMissing);
      return;
    }
    const result = await onSave({
      content,
      jobPostingLinkId: linkId,
      status: 'Published',
      postingTitle,
      city: fieldCity,
      state: fieldState,
      country: fieldCountry,
      postingType: fieldPostingType,
      startDate: fieldStartDate,
      endDate: fieldEndDate,
      internalStartDate,
      internalEndDate,
      externalStartDate,
      externalEndDate,
      positionType,
      isRemote: fieldIsRemote,
    });
    if (typeof result === 'string' && result) {
      // Hard-stop: keep the editor open so the user can adjust dates
      // or audience and retry. Do not navigate away.
      setSnackbar({ open: true, message: result, severity: 'error' });
      return;
    }
    setPublishedModalOpen(true);
  };

  const handlePublishedDone = () => {
    setPublishedModalOpen(false);
    onClose();
  };

  const fullLink = `${window.location.origin}/apply/${linkId}`;
  const createdDate = requisition?.createdAt ? new Date(requisition.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];

  const endDateError =
    fieldStartDate && fieldEndDate && fieldEndDate < fieldStartDate
      ? 'End Date must be on or after Start Date'
      : '';
  const todayISO = formatLocalISO(new Date());
  const isEditingExistingPosting = Boolean(existingPosting);
  const onlyEndDateChanged = isEditingExistingPosting && Boolean(fieldEndDate);
  const audienceRequiredError =
    attemptedPublish && fieldPostingType !== 'Internal' && fieldPostingType !== 'External';
  const audienceRequiredMessage = audienceRequiredError
    ? 'Please select External or Internal.'
    : '';
  const startDateRequiredError = attemptedPublish && !fieldStartDate;
  const startDateMessage = startDateRequiredError
    ? 'Posting Start Date is required.'
    : '';
  const endDateMessage = endDateError;


  if (!open) return null;

  const editorTitle = isEditingExistingPosting ? 'Job Posting Details' : 'Create Job Posting';
  const handleEditorBack = () => {
    onClose();
  };

  const editorBottomBar = (
    <>
      <IqorSecondaryButton data-testid="job-posting-editor__cancel-button" onClick={onClose}>Cancel</IqorSecondaryButton>
      <IqorPrimaryButton
        onClick={handlePublish}
        disabled={!!endDateError}
        // Note: intentionally NOT disabled when dates are missing so the
        // user can click Publish and see the validation error.
        data-testid="publish-job-posting-button"
        sx={{
          backgroundColor: 'var(--background-primary-main)',
          '&:hover': {
            backgroundColor: 'var(--background-primary-main)',
            color: 'var(--text-softer)',
          },
        }}
      >
        Publish Job Posting
      </IqorPrimaryButton>
    </>
  );

  const isWorkAtHome = requisition?.workInOffice === 'Work at Home';
  const editorHeaderRightSlot = (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)' }}>
      {isWorkAtHome && (
        <Chip className="font-style-8"
          label="Remote"
          size="small"
          data-testid="job-posting-header-work-at-home-chip"
          sx={{
            backgroundColor: 'var(--background-paper-main)',
            color: 'var(--text-primary-main)',
            border: 'var(--stroke-1) solid var(--border-neutral-soft)',
            height: "var(--spacing-24)",
            '& .MuiChip-label': { px: 'var(--spacing-10)' },
          }}
        />
      )}
      <IqorPrimaryButton
        startIcon={<Box
          component="span"
          sx={{
            display: 'inline-block',
            width: "var(--spacing-20)",
            height: "var(--spacing-20)",
            minWidth: "var(--spacing-18)",
            minHeight: "var(--spacing-18)",
            flexShrink: 0,
            backgroundColor: 'currentColor',
            mask: `url("${JobDescriptionsLibraryUrl}") no-repeat center`,
            maskSize: 'contain',
            WebkitMask: `url("${JobDescriptionsLibraryUrl}") no-repeat center`,
            WebkitMaskSize: 'contain',
          }}
        />}
        onClick={() => setJobLibraryOpen(true)}
        sx={{
          whiteSpace: 'nowrap',
          backgroundColor: 'transparent',
          color: 'var(--text-primary-main)',
          border: 'var(--stroke-1) solid var(--background-primary-main)',
          '&:hover': { backgroundColor: 'var(--action-primary-hovered-surface)' },
        }}
        data-testid="job-posting-editor__job-library-button"
      >
        Jobs Library
      </IqorPrimaryButton>
    </Box>
  );

  return (
    <>
      <Box data-testid="job-posting-editor__root" sx={{ position: 'fixed', inset: 0, zIndex: 1300, background: 'var(--background-paper-main)' }}>
        <EditLayout
          title={editorTitle}
          onBack={handleEditorBack}
          headerRightSlot={editorHeaderRightSlot}
          bottomBar={editorBottomBar}
          noContentPadding
        >
          <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 'var(--spacing-32)', pt: 'var(--spacing-40)', px: 'var(--spacing-40)' }}>
            {/* === Unified Requisition Profile + Job Posting Details (4-col grid) === */}
            <Box
              data-testid="job-posting-editor__requisition-profile-card"
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                columnGap: 'var(--spacing-8)',
                rowGap: 'var(--spacing-8)',
                backgroundColor: 'var(--background-paper-main)',
              }}
            >
              {(() => {
                const createdDate = (() => {
                  const raw = requisition?.createdAt;
                  if (!raw) return format(new Date(), 'MMM d, yyyy');
                  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
                  const d = dateOnlyMatch
                    ? new Date(Number(dateOnlyMatch[1]), Number(dateOnlyMatch[2]) - 1, Number(dateOnlyMatch[3]))
                    : new Date(raw);
                  return isNaN(d.getTime()) ? '—' : format(d, 'MMM d, yyyy');
                })();
                const row1: Array<{ testId: string; label: string; value: string }> = [
                  { testId: 'position-type', label: 'Position Type', value: positionType || requisition?.requisitionType || requisition?.positionType || '' },
                  { testId: 'country', label: 'Country', value: fieldCountry || '' },
                ];
                const row2: Array<{ testId: string; label: string; value: string }> = [
                  { testId: 'state', label: 'State', value: fieldState || '' },
                  { testId: 'work-location', label: 'Work Location', value: fieldCity || '' },
                  { testId: 'created-date', label: 'Created Date', value: createdDate },
                ];
                return (
                  <>
                    <Box
                      data-testid="job-posting-editor__profile-card-requisition-id"
                      sx={{ minWidth: 0 }}
                    >
                      <FormFieldLabel text="Requisition ID" />
                      <TextField
                        inputProps={{ className: 'font-style-11' }}
                        value={requisition?.requisitionId || ''}
                        disabled
                        fullWidth
                        sx={formFieldSx}
                      />
                    </Box>
                    <Box
                      data-testid="job-posting-editor__profile-card-job-title"
                      sx={{ minWidth: 0 }}
                    >
                      <FormFieldLabel text="Job Title" required />
                      <TextField
                        inputProps={{
                          className: 'font-style-11',
                          'data-testid': 'job-posting-editor__job-title-input',
                        }}
                        value={postingTitle}
                        onChange={(e) => {
                          setPostingTitle(e.target.value);
                          if (e.target.value.trim()) setTitleRequiredError(false);
                        }}
                        fullWidth
                        disabled={isEditingExistingPosting}
                        error={titleRequiredError}
                        sx={formFieldSx}
                      />
                      {titleRequiredError && (
                        <Box data-testid="job-posting-editor__job-title-error">
                          <FormFieldError message="Job Title is required." />
                        </Box>
                      )}
                    </Box>
                    {row1.map((cell) => (
                      <Box
                        key={cell.testId}
                        data-testid={`job-posting-editor__profile-card-${cell.testId}`}
                        sx={{ minWidth: 0 }}
                      >
                        <FormFieldLabel text={cell.label} />
                        <TextField
                          inputProps={{ className: 'font-style-11' }}
                          value={cell.value}
                          disabled
                          fullWidth
                          sx={formFieldSx}
                        />
                      </Box>
                    ))}
                    {row2.map((cell) => (
                      <Box
                        key={cell.testId}
                        data-testid={`job-posting-editor__profile-card-${cell.testId}`}
                        sx={{ minWidth: 0 }}
                      >
                        <FormFieldLabel text={cell.label} />
                        <TextField
                          inputProps={{ className: 'font-style-11' }}
                          value={cell.value}
                          disabled
                          fullWidth
                          sx={formFieldSx}
                        />
                      </Box>
                    ))}
                    {/* Empty placeholder cell to keep 4-column alignment */}
                    <Box aria-hidden sx={{ minWidth: 0 }} />
                  </>
                );
              })()}

              {/* Full-width horizontal divider */}
              <Box
                data-testid="job-posting-editor__profile-details-divider"
                sx={{
                  gridColumn: '1 / -1',
                  borderTop: '1px solid var(--border-neutral-soft)',
                  my: 'var(--spacing-16)',
                }}
              />

              {/* === Editable Job Posting Details — row 3 (4 cols) === */}
              <Box data-testid="job-posting-editor__details-card" sx={{ minWidth: 0 }}>
                <FormFieldLabel text="Is this External or Internal?" required />
                <RadioGroup
                  data-testid="job-posting-editor__posting-type-radio-group"
                  row
                  value={fieldPostingType}
                  onChange={isEditingExistingPosting ? undefined : (e) => {
                    const value = e.target.value;
                    setFieldPostingType(value);
                    if (value !== 'External' && value !== 'Internal') return;

                    // Restore the saved start/end pair for this audience if present;
                    // otherwise compute defaults from the next valid cycle date.
                    const savedStart = value === 'Internal' ? internalStartDate : externalStartDate;
                    const savedEnd = value === 'Internal' ? internalEndDate : externalEndDate;

                    if (savedStart) {
                      setFieldStartDate(savedStart);
                      setFieldEndDate(savedEnd || '');
                      return;
                    }

                    const now = new Date();
                    const todayISO = formatLocalISO(now);

                    if (value === 'Internal') {
                      setFieldStartDate(todayISO);
                      setFieldEndDate('');
                      setInternalStartDate(todayISO);
                      setInternalEndDate('');
                      return;
                    }

                    const nextStart = getNextValidCycleDate(value, now);
                    setFieldStartDate(nextStart);
                    setExternalStartDate(nextStart);
                    setFieldEndDate((current) => {
                      const next =
                        current && current >= nextStart && current >= todayISO
                          ? current
                          : addDaysToISO(nextStart, 30);
                      setExternalEndDate(next);
                      return next;
                    });
                  }}
                  sx={{ height: 'var(--spacing-48)', flexWrap: 'nowrap', alignItems: 'center', '& .MuiFormControlLabel-root:first-of-type': { ml: 0 } }}
                >
                  <FormControlLabel value="External" disabled={isEditingExistingPosting} control={<Radio data-testid="job-posting-editor__posting-type-radio-external" sx={formRadioSx} />} label={<span className="font-style-11">External</span>} sx={formRadioLabelSx} />
                  <FormControlLabel value="Internal" disabled={isEditingExistingPosting} control={<Radio data-testid="job-posting-editor__posting-type-radio-internal" sx={formRadioSx} />} label={<span className="font-style-11">Internal</span>} sx={formRadioLabelSx} />
                </RadioGroup>
                {audienceRequiredError && (
                  <Typography
                    data-testid="job-posting-editor__posting-type-error"
                    className="font-style-13"
                    sx={{ color: 'var(--text-error-main)', mt: 'var(--spacing-4)' }}
                  >
                    {audienceRequiredMessage}
                  </Typography>
                )}
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <FormFieldLabel text="Is this a Remote Job Posting?" />
                <RadioGroup
                  data-testid="job-posting-editor__remote-radio-group"
                  row
                  value={fieldIsRemote ? 'Yes' : 'No'}
                  onChange={(e) => setFieldIsRemote(e.target.value === 'Yes')}
                  sx={{
                    minHeight: 'var(--spacing-48)',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    maxWidth: '100%',
                    '& .MuiFormControlLabel-root': { mr: 'var(--spacing-12)', ml: 0 },
                    '& .MuiFormControlLabel-root:last-of-type': { mr: 0 },
                  }}
                >
                  <FormControlLabel value="No" disabled={isEditingExistingPosting} control={<Radio data-testid="job-posting-editor__remote-radio-no" sx={formRadioSx} />} label={<span className="font-style-11">No</span>} sx={formRadioLabelSx} />
                  <FormControlLabel value="Yes" disabled={isEditingExistingPosting} control={<Radio data-testid="job-posting-editor__remote-radio-yes" sx={formRadioSx} />} label={<span className="font-style-11">Yes</span>} sx={formRadioLabelSx} />
                </RadioGroup>
              </Box>
              <Box sx={{ minWidth: 0 }} data-testid="job-posting-editor__posting-start-date">
                  <FormFieldLabel text="Posting Start Date" required />
                  <SingleDatePicker
                    variant="input"
                    size="small"
                    placeholder="MM/DD/YYYY"
                    value={fieldStartDate || ''}
                    minDate={todayISO}
                    disabled={isEditingExistingPosting}
                    onChange={(next) => {
                      const v = normalizeDatePickerValue(next);
                      setFieldStartDate(v);
                      if (fieldPostingType === 'Internal') setInternalStartDate(v);
                      else if (fieldPostingType === 'External') setExternalStartDate(v);
                      if (v) setAttemptedPublish(false);
                    }}
                    error={!!startDateRequiredError}
                  />
                  {startDateMessage && (
                    <Box data-testid="job-posting-editor__posting-start-date-error">
                      <FormFieldError message={startDateMessage} />
                    </Box>
                  )}
                </Box>
              <Box sx={{ minWidth: 0 }} data-testid="job-posting-editor__posting-end-date">
                <FormFieldLabel text="Posting End Date" />
                <SingleDatePicker
                  variant="input"
                  size="small"
                  placeholder="MM/DD/YYYY"
                  value={fieldEndDate || ''}
                  minDate={isEditingExistingPosting ? (fieldStartDate || undefined) : (fieldStartDate || todayISO)}
                  onChange={(next) => {
                    const v = normalizeDatePickerValue(next);
                    setFieldEndDate(v);
                    if (fieldPostingType === 'Internal') setInternalEndDate(v);
                    else if (fieldPostingType === 'External') setExternalEndDate(v);
                  }}
                  error={!!endDateError}
                />
                {endDateMessage && (
                  <Box data-testid="job-posting-editor__posting-end-date-error">
                    <FormFieldError message={endDateMessage} />
                  </Box>
                )}
              </Box>
            </Box>

            {/* === Editor Section: AI Assistant (left) + Froala (right) ===
                On tall viewports this fills the remaining space and only the
                Froala wrapper scrolls internally. On short viewports the row
                falls back to a 560px minimum (enough for the AI Assistant card
                + a usable Froala area) and the EditLayout MainContainer scrolls
                so the AI card / quick-action chips no longer collapse. */}
            <Box
              sx={{
                flex: 1,
                minHeight: '820px',
                display: 'grid',
                gridTemplateColumns: '1fr',
                gap: 'var(--spacing-16)',
                alignItems: 'stretch',
                marginBottom: 'var(--spacing-40)',
              }}
            >
              {false && (
              <Box
                data-testid="job-posting-editor__ai-assistant-card"
                sx={{
                  height: '100%',
                  minHeight: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 'var(--spacing-12)',
                  p: 'var(--spacing-16)',
                  border: 'var(--stroke-1) solid var(--border-neutral-soft)',
                  borderRadius: 'var(--border-radius-8)',
                  backgroundColor: 'var(--background-paper-main)',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)' }}>
                  <Box
                    component="svg"
                    viewBox="0 0 24 24"
                    sx={{ width: 'var(--spacing-20)', height: 'var(--spacing-20)', flexShrink: 0 }}
                  >
                    <defs>
                      <linearGradient id="jpAIHeaderGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="var(--text-error-main)" />
                        <stop offset="100%" stopColor="var(--text-secondary-main)" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M12.1802 3.51518C12.3581 3.54447 12.527 3.61674 12.6721 3.72675C12.8658 3.87364 13.0064 4.07983 13.072 4.31386C13.0733 4.31867 13.0748 4.32421 13.076 4.32905L14.3049 9.09783C14.3419 9.24132 14.4168 9.37265 14.5216 9.47743C14.6263 9.58222 14.7577 9.65704 14.9012 9.69406L19.6699 10.9229L19.6821 10.926L19.8532 10.9887C20.0173 11.0646 20.1615 11.1795 20.2722 11.3248C20.42 11.5188 20.5 11.7562 20.5 12C20.5 12.2439 20.42 12.4811 20.2722 12.6752C20.1245 12.8692 19.9172 13.0092 19.6821 13.074L19.6699 13.0781V13.0771L14.9012 14.307C14.7577 14.344 14.6263 14.4188 14.5216 14.5236C14.417 14.6283 14.3419 14.7589 14.3049 14.9022L13.075 19.672C13.0738 19.6766 13.0733 19.6815 13.072 19.6861C13.0065 19.9202 12.8657 20.1263 12.6721 20.2733C12.4784 20.4202 12.2412 20.5 11.998 20.5C11.7549 20.4999 11.5184 20.4201 11.3248 20.2733C11.1312 20.1263 10.9905 19.9202 10.925 19.6861C10.9237 19.6815 10.9231 19.6766 10.9219 19.672L9.69203 14.9022C9.65499 14.7588 9.58011 14.6283 9.47541 14.5236C9.3707 14.4189 9.24019 14.344 9.09682 14.307L4.32702 13.0771C4.32138 13.0756 4.31542 13.0736 4.30981 13.072C4.07682 13.0058 3.87182 12.8654 3.72574 12.6721C3.61609 12.527 3.54428 12.3579 3.51518 12.1802L3.5 12L3.51518 11.8198C3.54431 11.6423 3.61625 11.4738 3.72574 11.3289L3.8462 11.1932C3.97638 11.0693 4.13518 10.9776 4.30981 10.928C4.31536 10.9264 4.32143 10.9254 4.32702 10.924L9.09682 9.69305C9.24016 9.65607 9.37068 9.58103 9.47541 9.47642C9.5801 9.3718 9.65492 9.24111 9.69203 9.09783L10.9219 4.32905L10.926 4.31386C10.9916 4.07979 11.1322 3.87366 11.3258 3.72675L11.4787 3.62957C11.6383 3.54523 11.8167 3.50004 11.999 3.5L12.1802 3.51518Z"
                      fill="url(#jpAIHeaderGradient)"
                    />
                  </Box>
                  <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)' }}>AI Writing Assistant</Typography>
                </Box>
                <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)' }}>
                  Highlight any text in the editor to send it here, or type a custom instruction. Then pick a quick action.
                </Typography>

                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-8)' }}>
                  {QUICK_ACTIONS.map((action) => (
                    /* canonical-button-exception: AI quick-action chip uses a brand red->blue
                       gradient hover treatment that is unique to the AI assistant surface. */
                    <Button
                      key={action.value}
                      data-testid={`job-posting-editor__quick-action-${action.value}`}
                      variant="outlined"
                      size="small"
                      disabled={isLoading}
                      onClick={() => handleAIQuickAction(action.value)}
                      className="font-style-9"
                      sx={{
                        textTransform: 'none',
                        boxShadow: 'none',
                        borderColor: 'var(--border-neutral-main)',
                        color: 'var(--text-primary-main)',
                        borderRadius: 'var(--border-radius-pill)',
                        px: 'var(--spacing-12)',
                        transition: 'border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease',
                        '&:hover': {
                          borderColor: 'transparent',
                          backgroundImage:
                            'linear-gradient(var(--text-softer), var(--text-softer)), linear-gradient(90deg, var(--border-error-main) 0%, var(--text-secondary-main) 100%)',
                          backgroundOrigin: 'border-box',
                          backgroundClip: 'padding-box, border-box',
                          backgroundColor: 'transparent',
                          color: 'var(--text-primary-hard)',
                        },
                      }}
                    >
                      {action.label}
                    </Button>
                  ))}
                </Box>

                <Box
                  sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--spacing-8)',
                    width: '100%',
                    flex: 1,
                    minHeight: 0,
                    position: 'relative',
                    backgroundColor: 'var(--background-paper-main)',
                    borderRadius: 'var(--border-radius-12)',
                    border: 'var(--stroke-2) solid transparent',
                    backgroundImage:
                      'linear-gradient(var(--background-paper-main), var(--background-paper-main)), linear-gradient(90deg, var(--border-extended-blue-main) 0%, var(--border-extended-red-main) 100%)',
                    backgroundOrigin: 'border-box',
                    backgroundClip: 'padding-box, border-box',
                    p: 'var(--spacing-8)',
                    transition: 'box-shadow 0.2s ease',
                    boxShadow: isAIInputFocused
                      ? '0 0 0 3px color-mix(in srgb, var(--text-error-main) 25%, transparent), 0 0 12px color-mix(in srgb, var(--text-error-main) 20%, transparent)'
                      : 'none',
                  }}
                >
                  <TextField
                    data-testid="job-posting-editor__ai-prompt-input"
                    variant="standard"
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    onFocus={() => setIsAIInputFocused(true)}
                    onBlur={() => setIsAIInputFocused(false)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        if (!isLoading && customPrompt.trim()) handleCustomAI();
                      }
                    }}
                    placeholder="Type a custom instruction…"
                    fullWidth
                    multiline
                    InputProps={{ disableUnderline: true }}
                    sx={{
                      flex: 1,
                      minHeight: 0,
                      display: 'flex',
                      '& .MuiInputBase-root': {
                        flex: 1,
                        minHeight: 0,
                        alignItems: 'flex-start',
                        overflowY: 'auto',
                        overflowX: 'hidden',
                        // Let the textarea grow with its content so the
                        // wrapper (which is the scroll container) can scroll
                        // through every line, instead of clipping to its
                        // fixed height.
                        '& > textarea': {
                          height: 'auto !important',
                          minHeight: '100% !important',
                          boxSizing: 'border-box',
                          overflow: 'visible !important',
                          whiteSpace: 'pre-wrap',
                          wordBreak: 'break-word',
                          resize: 'none',
                        },
                      },
                      '& .MuiInputBase-input': {
                        color: 'var(--text-primary-hard)',
                        px: 'var(--spacing-12)',
                        py: 'var(--spacing-12)',
                        '&::placeholder': { color: 'var(--text-primary-soft)', opacity: 1 },
                      },
                    }}
                  />
                  {/* canonical-button-exception: AI Apply CTA uses brand red->blue gradient. */}
                  <Button
                    className="font-style-10"
                    data-testid="job-posting-editor__ai-apply-button"
                    variant="text"
                    size="small"
                    onClick={handleCustomAI}
                    disabled={isLoading || !customPrompt.trim()}
                    startIcon={isLoading ? <CircularProgress data-testid="job-posting-editor__ai-loading-spinner" size={14} sx={{ color: 'inherit' }} /> : <AutoAwesomeIcon className="font-style-9" />}
                    sx={{
                      alignSelf: 'flex-end',
                      textTransform: 'none',
                      color: 'var(--text-softer)',
                      backgroundImage: 'linear-gradient(90deg, var(--background-extended-blue-main) 0%, var(--background-extended-red-main) 100%)',
                      borderRadius: 'var(--border-radius-pill)',
                      px: 'var(--spacing-12)',
                      py: 'var(--spacing-4)',
                      minWidth: 'auto',
                      whiteSpace: 'nowrap',
                      boxShadow: 'none',
                      '&:hover': { backgroundImage: 'linear-gradient(90deg, var(--background-extended-blue-main) 0%, var(--background-extended-red-main) 100%)' },
                      '&.Mui-disabled': { color: 'var(--text-disabled)', backgroundImage: 'none', backgroundColor: 'var(--background-neutral-soft)' },
                    }}
                  >
                    Apply
                  </Button>
                </Box>
              </Box>
              )}

              {/* Froala Editor (right column) — fills column height; only the
                  inner Froala wrapper scrolls. No outer border (Froala draws
                  its own) to avoid the double-border effect. The compact
                  toolbar above the editor hosts the Header/Footer toggle so
                  it sits next to the content actions, not floating above
                  the whole row. */}
              <Box
                data-testid="job-posting-editor__editor-container"
                sx={{
                  height: '100%',
                  minHeight: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 'var(--spacing-8)',
                }}
              >
                <Box
                  data-testid="job-posting-editor__froala-container"
                  sx={{
                    flex: 1,
                    minHeight: 0,
                    display: 'flex',
                    flexDirection: 'column',
                  '& .fr-box': {
                    display: 'flex',
                    flexDirection: 'column',
                    flex: 1,
                    minHeight: 0,
                    height: '100%',
                  },
                  '& .fr-wrapper': {
                    flex: 1,
                    minHeight: '0 !important',
                    overflow: 'auto !important',
                    scrollbarWidth: 'thin',
                    scrollbarColor: 'transparent transparent',
                    '&::-webkit-scrollbar': {
                      width: '8px',
                      height: '8px',
                      backgroundColor: 'transparent',
                    },
                    '&::-webkit-scrollbar-track': {
                      backgroundColor: 'transparent',
                    },
                    '&::-webkit-scrollbar-thumb': {
                      backgroundColor: 'transparent',
                    },
                    '&::-webkit-scrollbar-corner': {
                      backgroundColor: 'transparent',
                    },
                  },
                  '& .fr-element': {
                    minHeight: '0 !important',
                  },
                  '& .fr-toolbar button[data-cmd="headerFooterToggle"]': {
                    width: 'auto !important',
                    minWidth: 'unset !important',
                    padding: '0 var(--spacing-12) !important',
                    display: 'inline-flex !important',
                    alignItems: 'center',
                    gap: 'var(--spacing-4)',
                    transition: 'background-color 0.2s ease, color 0.2s ease',
                  },
                  '& .fr-toolbar button[data-cmd="headerFooterToggle"] .hf-toggle-glyph': {
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 'var(--spacing-16)',
                    height: 'var(--spacing-16)',
                    fontSize: 'var(--spacing-16)',
                    lineHeight: 1,
                    fontWeight: 700,
                  },
                  '& .fr-toolbar button[data-cmd="headerFooterToggle"] .fr-text-label': {
                    display: 'inline-block',
                    whiteSpace: 'nowrap',
                    color: 'var(--text-primary-main)',
                    lineHeight: 'var(--spacing-38)',
                  },
                  '& .fr-toolbar button[data-cmd="headerFooterToggle"] .fr-sr-only': {
                    display: 'none',
                  },
                  '& .fr-toolbar button[data-cmd="rewriteWithAI"]': {
                    width: 'auto !important',
                    minWidth: 'unset !important',
                    height: 'auto !important',
                    padding: 'var(--spacing-10) var(--spacing-12) !important',
                    margin: 'var(--spacing-4) !important',
                    display: 'inline-flex !important',
                    alignItems: 'center',
                    gap: 'var(--spacing-8)',
                    backgroundImage: 'linear-gradient(90deg, var(--background-extended-blue-main) 0%, var(--background-extended-red-main) 100%) !important',
                    backgroundColor: 'transparent !important',
                    color: 'var(--text-softer) !important',
                    borderRadius: 'var(--border-radius-pill) !important',
                    boxShadow: 'var(--shadow-1)',
                  },
                  '& .fr-toolbar button[data-cmd="rewriteWithAI"]:hover, & .fr-toolbar button[data-cmd="rewriteWithAI"].fr-btn-hover': {
                    backgroundImage: 'linear-gradient(90deg, var(--background-extended-blue-main) 0%, var(--background-extended-red-main) 100%) !important',
                    backgroundColor: 'transparent !important',
                    filter: 'brightness(1.05)',
                  },
                  '& .fr-toolbar button[data-cmd="rewriteWithAI"] .rewrite-ai-glyph': {
                    display: 'inline-block',
                    width: 'var(--spacing-16)',
                    height: 'var(--spacing-16)',
                    backgroundColor: 'var(--text-softer)',
                    mask: `url("${AIEditFilledUrl}") no-repeat center`,
                    WebkitMask: `url("${AIEditFilledUrl}") no-repeat center`,
                    maskSize: 'contain',
                    WebkitMaskSize: 'contain',
                  },
                  '& .fr-toolbar button[data-cmd="rewriteWithAI"] .fr-text-label': {
                    display: 'inline-block',
                    whiteSpace: 'nowrap',
                    color: 'var(--text-softer)',
                    lineHeight: 1,
                    fontWeight: 600,
                  },
                  '& .fr-toolbar button[data-cmd="rewriteWithAI"] .fr-sr-only': {
                    display: 'none',
                  },
                }}
              >
                <FroalaEditor
                  ref={editorRef}
                  model={content}
                  onModelChange={(model: string) => {
                    setContent(model);
                    if (headerRef.current) {
                      if (!model.startsWith(headerRef.current)) {
                        headerRef.current = extractLeadingParagraph(model);
                      }
                    }
                  }}
                  config={froalaConfig}
                />
                </Box>
              </Box>
            </Box>
          </Box>
        </EditLayout>
      </Box>

      <Popover
        data-testid="job-posting-editor__rewrite-popover"
        open={Boolean(rewriteAnchorEl)}
        anchorEl={rewriteAnchorEl}
        onClose={closeRewritePopover}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            sx: {
              mt: 'var(--spacing-8)',
              width: 720,
              maxWidth: 'calc(100vw - var(--spacing-32))',
              padding: 'var(--spacing-24)',
              borderRadius: 'var(--border-radius-12)',
              boxShadow: 'var(--shadow-4)',
              background:
                'linear-gradient(var(--background-paper-main), var(--background-paper-main)) padding-box, linear-gradient(90deg, var(--border-extended-blue-main) 0%, var(--border-extended-red-main) 100%) border-box',
              border: '2px solid transparent',
            },
          },
        }}
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-12)' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)' }}>
            <Box
              aria-hidden="true"
              sx={{
                width: 'var(--spacing-24)',
                height: 'var(--spacing-24)',
                backgroundImage: 'linear-gradient(135deg, var(--background-extended-blue-main) 0%, var(--background-extended-red-main) 100%)',
                mask: `url("${AIFilledUrl}") no-repeat center`,
                WebkitMask: `url("${AIFilledUrl}") no-repeat center`,
                maskSize: 'contain',
                WebkitMaskSize: 'contain',
              }}
              data-testid="job-posting-editor__rewrite-popover-badge"
            />
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-2)' }}>
              <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)' }} data-testid="job-posting-editor__rewrite-popover-title">
                AI Assistant
              </Typography>
            </Box>
            {rewriteLastActionLabel && (
              <>
                <Typography className="font-style-10" sx={{ color: 'var(--text-neutral-main)' }}>•</Typography>
                <Typography className="font-style-10" sx={{ color: 'var(--text-neutral-main)', display: 'inline-flex', alignItems: 'center', gap: 'var(--spacing-4)' }} data-testid="job-posting-editor__rewrite-popover-action-label">
                  {rewriteLastActionIcon && (
                    <EmojiIcon
                      url={rewriteLastActionIcon}
                      size="var(--spacing-16)"
                      testId="job-posting-editor__rewrite-popover-action-icon"
                    />
                  )}
                  {rewriteLastActionLabel}
                </Typography>
              </>
            )}
            <Box sx={{ flex: 1 }} />
            <IconButton
              size="small"
              onClick={closeRewritePopover}
              data-testid="job-posting-editor__rewrite-popover-close"
              sx={{ color: 'var(--icon-neutral-main)' }}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          </Box>

          {(rewriteSelectedText || rewriteResult || rewriteLoading) && (
            <Box
              data-testid="job-posting-editor__rewrite-popover-content-box"
              sx={{
                position: 'relative',
                padding: 'var(--spacing-20)',
                borderRadius: 'var(--border-radius-12)',
                background:
                  'linear-gradient(135deg, var(--background-extended-blue-soft, #E8F0FE) 0%, var(--background-extended-red-soft, #FDEAEA) 100%)',
                minHeight: 'var(--spacing-80)',
                maxHeight: 400,
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--spacing-8)',
                scrollbarWidth: 'thin',
                scrollbarColor: 'transparent transparent',
                '&::-webkit-scrollbar': {
                  width: '8px',
                  height: '8px',
                  backgroundColor: 'transparent',
                },
                '&::-webkit-scrollbar-track': {
                  backgroundColor: 'transparent',
                },
                '&::-webkit-scrollbar-thumb': {
                  backgroundColor: 'transparent',
                },
                '&::-webkit-scrollbar-corner': {
                  backgroundColor: 'transparent',
                },
              }}
            >
              {rewriteLoading ? (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)', color: 'var(--text-neutral-main)' }}>
                  <CircularProgress size={16} />
                  <Typography className="font-style-10" data-testid="job-posting-editor__rewrite-popover-loading">Rewriting…</Typography>
                </Box>
              ) : rewriteResult ? (
                <>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 'var(--spacing-8)' }}>
                    <Box
                      data-testid="job-posting-editor__rewrite-popover-result"
                      className="fr-view"
                      sx={{
                        flex: 1,
                        color: 'var(--text-primary-main)',
                        '& p': { margin: 0, marginBottom: 'var(--spacing-4)' },
                      }}
                      dangerouslySetInnerHTML={{ __html: rewriteResult }}
                    />
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <IqorPrimaryButton
                      onClick={handleRewriteInsert}
                      data-testid="job-posting-editor__rewrite-popover-insert"
                    >
                      Insert
                    </IqorPrimaryButton>
                  </Box>
                </>
              ) : (
                <Typography
                  className="font-style-10"
                  sx={{ color: 'var(--text-neutral-main)', whiteSpace: 'pre-wrap' }}
                  data-testid="job-posting-editor__rewrite-popover-selected-text"
                >
                  {rewriteSelectedText}
                </Typography>
              )}
            </Box>
          )}

          {!rewriteSelectedText && !rewriteResult && !rewriteLoading && (
            <Typography
              className="font-style-9"
              sx={{ color: 'var(--text-primary-soft)' }}
              data-testid="job-posting-editor__rewrite-popover-empty-hint"
            >
              Highlight text in the editor first, or type a prompt below to generate new content.
            </Typography>
          )}

          <Box>
            <Button
              data-testid="job-posting-editor__rewrite-popover-change-style-button"
              onClick={(e) => setStyleMenuAnchor(e.currentTarget)}
              disabled={rewriteLoading}
              className="font-style-10"
              sx={{
                textTransform: 'none',
                color: 'var(--text-softer)',
                background:
                  'linear-gradient(90deg, var(--background-extended-blue-main) 0%, var(--background-extended-red-main) 100%)',
                borderRadius: 'var(--border-radius-pill)',
                px: 'var(--spacing-12)',
                py: 'var(--spacing-8)',
                minWidth: 'auto',
                boxShadow: 'none',
                '&:hover': {
                  background:
                    'linear-gradient(90deg, var(--background-extended-blue-main) 0%, var(--background-extended-red-main) 100%)',
                  filter: 'brightness(1.05)',
                  boxShadow: 'var(--shadow-1)',
                },
                '&.Mui-disabled': {
                  background: 'var(--action-disabled)',
                  color: 'var(--text-disabled)',
                },
              }}
              startIcon={
                <Box
                  aria-hidden="true"
                  sx={maskIconSx(AIRewriteFilledUrl, 'var(--spacing-16)', 'var(--text-softer)')}
                />
              }
            >
              Select a style to rewrite
            </Button>
            <Menu
              anchorEl={styleMenuAnchor}
              open={Boolean(styleMenuAnchor)}
              onClose={() => setStyleMenuAnchor(null)}
              slotProps={{
                paper: {
                  sx: {
                    padding: 'var(--spacing-4)',
                    borderRadius: 'var(--border-radius-12)',
                    boxShadow: 'var(--shadow-3)',
                  },
                },
              }}
              data-testid="job-posting-editor__rewrite-popover-style-menu"
            >
              {STYLE_OPTIONS.map((opt) => (
                <MenuItem
                  key={opt.value}
                  onClick={() => handleStyleSelect(opt)}
                  data-testid={`job-posting-editor__rewrite-popover-style-option-${opt.value}`}
                  sx={{
                    borderRadius: 'var(--border-radius-8)',
                    gap: 'var(--spacing-8)',
                    color: 'var(--text-primary-main)',
                    '&:hover': { backgroundColor: 'var(--action-primary-hovered)' },
                    '&.Mui-focusVisible': { backgroundColor: 'var(--action-primary-hovered)' },
                  }}
                >
                  <EmojiIcon
                    url={opt.icon}
                    size="var(--spacing-20)"
                    testId={`job-posting-editor__rewrite-popover-style-option-icon-${opt.value}`}
                  />
                  <span>{opt.label}</span>
                </MenuItem>
              ))}
            </Menu>
          </Box>

          <Box
            sx={{
              display: 'flex',
              alignItems: 'flex-end',
              gap: 'var(--spacing-8)',
              padding: 'var(--spacing-12)',
              borderRadius: 'var(--border-radius-12)',
              border: '1px solid var(--border-neutral-soft)',
              backgroundColor: 'var(--background-paper-main)',
            }}
          >
            <TextField
              value={rewriteChatInput}
              onChange={(e) => setRewriteChatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  if (!rewriteLoading && rewriteChatInput.trim()) handleRewriteChatSend();
                }
              }}
              placeholder="Describe how you'd like the highlighted text rewritten, or pick a style above."
              variant="standard"
              fullWidth
              multiline
              minRows={4}
              maxRows={10}
              disabled={rewriteLoading}
              data-testid="job-posting-editor__rewrite-popover-chat-input"
              slotProps={{
                input: {
                  disableUnderline: true,
                  sx: {
                    px: 'var(--spacing-4)',
                    color: 'var(--text-primary-main)',
                    alignItems: 'flex-start',
                  },
                },
              }}
            />
            <IconButton
              size="small"
              onClick={handleRewriteChatSend}
              disabled={rewriteLoading || !rewriteChatInput.trim()}
              data-testid="job-posting-editor__rewrite-popover-send"
              sx={{
                backgroundImage: 'linear-gradient(135deg, var(--background-extended-blue-main) 0%, var(--background-extended-red-main) 100%)',
                color: 'var(--text-softer)',
                '&:hover': { backgroundImage: 'linear-gradient(135deg, var(--background-extended-blue-main) 0%, var(--background-extended-red-main) 100%)', filter: 'brightness(1.05)' },
                '&.Mui-disabled': { backgroundImage: 'none', backgroundColor: 'var(--background-neutral-soft)', color: 'var(--icon-disabled)' },
              }}
            >
              <Box
                aria-hidden="true"
                sx={maskIconSx(ArrowForwardFilledUrl, 'var(--spacing-20)', 'currentColor')}
              />
            </IconButton>
          </Box>

          <Typography
            className="font-style-7"
            sx={{ color: 'var(--text-primary-soft)' }}
            data-testid="job-posting-editor__rewrite-popover-disclaimer"
          >
            AI-generated content is reviewed to ensure alignment with iQor communication standards and values, including professionalism, inclusivity, compliance, and protection of sensitive information.
          </Typography>
        </Box>
      </Popover>

      <Snackbar
        data-testid="job-posting-editor__snackbar"
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert
          data-testid={`job-posting-editor__snackbar-alert-${snackbar.severity}`}
          severity={snackbar.severity}
          onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
          sx={
            snackbar.severity === 'error'
              ? {
                  backgroundColor: 'var(--background-error-main)',
                  color: 'var(--text-softer)',
                  borderRadius: 'var(--border-radius-12)',
                  '& .MuiAlert-icon': { color: 'var(--icon-softer)' },
                  '& .MuiAlert-action .MuiSvgIcon-root': { color: 'var(--icon-softer)' },
                  '& .MuiIconButton-root': { color: 'var(--icon-softer)' },
                }
              : { borderRadius: 'var(--border-radius-12)' }
          }
        >
          {snackbar.message}
        </Alert>
      </Snackbar>

      <JobPostingPublishedModal
        open={publishedModalOpen}
        link={fullLink}
        onDone={handlePublishedDone}
        postingType={fieldPostingType}
        isRemote={fieldIsRemote}
        requisition={requisition ? { requisitionId: requisition.requisitionId, jobTitle: postingTitle || requisition.jobTitle, jobPostingEndDate: fieldEndDate || null } : null}
        onlyEndDateChanged={onlyEndDateChanged}
        endDate={fieldEndDate}
      />

      <JobLibraryDialog
        open={jobLibraryOpen}
        onClose={() => setJobLibraryOpen(false)}
      />
    </>
  );
}
