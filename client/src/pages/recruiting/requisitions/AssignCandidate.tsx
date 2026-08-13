import { useState, useEffect, useMemo, useRef } from 'react';
import {
  TextField,
  Box,
  Typography,
  IconButton,
  Snackbar,
  Alert,
  Divider,
  Chip,
  Grid,
  Select,
  MenuItem,
  Paper,
  Switch,
  FormControlLabel,
  Radio,
  RadioGroup,
  Tabs,
  Tab,
  Tooltip,
  Autocomplete,
  CircularProgress,
  Button,
} from '@mui/material';
import InfoBorderFilledUrl from '@/assets/icons/InfoRoundedBorderFilled.svg?url';
import { IqorPrimaryButton, IqorSecondaryButton } from '@/components/iqorDialog';
import AddIcon from '@mui/icons-material/Add';
import DeleteBorderFilledUrl from '@/assets/icons/DeleteBorderFilled.svg?url';
import SingleDatePicker from '@/components/SingleDatePicker';
import AddEmployeeFilledUrl from '@/assets/icons/AddEmployeeFilled.svg?url';
import ArrowBackFilledUrl from '@/assets/icons/ArrowBackFilled.svg?url';
import AttachFileFilledUrl from '@/assets/icons/AttachFileFilled.svg?url';
import PDFBorderFilledUrl from '@/assets/icons/PDFBorderFilled.svg?url';
import ReceiptBorderFilledUrl from '@/assets/icons/ReceiptBorderFilled.svg?url';
import UploadBorderFilledUrl from '@/assets/icons/UploadBorderFilled.svg?url';
import AIFilledUrl from '@/assets/icons/AIFilled.svg?url';
import { formFieldSx, formSelectSx, formSelectProps, formRadioSx, formRadioLabelSx, formSwitchSx, FormFieldLabel, FormFieldError, formAutocompleteSx, formAutocompleteSlotProps } from '@/styles/shared';
import { useTrainers } from '@/hooks/useTrainers';
import { getCurrencySymbol } from './geoPayHelpers';
import InputAdornment from '@mui/material/InputAdornment';
import { useCandidateFieldSchema } from '@/hooks/useCandidateFieldSchema';
import {
  CandidateFieldSection,
  MultiNationalIdSection,
  validateSection,
  validateNationalIdEntries,
  type CandidateFieldValues,
  type CandidateFieldErrors,
  type NationalIdEntry,
  type NationalIdEntryError,
} from './CandidateFieldRenderer';
import { BGC_VENDORS } from '@/constants/bgcVendors';

const formatPhoneDigits = (digits: string): string => {
  if (!digits) return '';
  const chunks: string[] = [];
  let start = 0;
  while (digits.length - start > 4) {
    chunks.push(digits.slice(start, start + 3));
    start += 3;
  }
  if (start < digits.length) chunks.push(digits.slice(start));
  return chunks.join(' ');
};

const PHONE_DIGITS_BY_COUNTRY: Record<string, number> = {
  AUS: 9,
  CAN: 10,
  COL: 10,
  EGY: 10,
  HKG: 8,
  IND: 10,
  MEX: 10,
  PAN: 8,
  PHL: 10,
  POL: 9,
  TTO: 7,
  USA: 10,
};

const TARGET_HIRE_DATE_MIN_ERROR =
  'Target Hire Date must not be earlier than 7 days from current date';

interface FoundationObject {
  id: string;
  objectType: string;
  code: string;
  name: string;
  parentCode: string | null;
  parentType: string | null;
  metadata: Record<string, string | number | boolean | null>;
}

interface AssignedCandidate {
  id: string;
  firstName: string;
  middleName: string;
  lastName: string;
  secondLastName: string;
  salutation: string;
  suffix: string;
  gender: string;
  maritalStatus: string;
  dateOfBirth: string;
  countryOfBirth: string;
  nationality: string;
  primaryLanguage: string;
  secondaryLanguage: string;
  houseNumber: string;
  street: string;
  city: string;
  province: string;
  zipCode: string;
  mobilePrimaryPhone: string;
  secondaryPhone: string;
  personalEmail: string;
  emergencyContacts: Array<{ name: string; relationship: string; phone: string; email: string }>;
  linkSent: boolean;
  linkSentDate: string;
  createdAt: string;
  jobReqId?: string;
  country?: string;
  legalEntity?: string;
  workLocation?: string;
  functionalArea?: string;
  functionalSubArea?: string;
  vertical?: string;
  profitCenter?: string;
  costCenter?: string;
  client?: string;
  deptCode?: string;
  supervisorManager?: string;
  hireDate?: string;
  event?: string;
  eventReason?: string;
  jobTitle?: string;
  localJobTitle?: string;
  payGrade?: string;
  standardWeeklyHours?: string;
  iqorFte?: string;
  isFulltimeEmployee?: boolean;
  targetEndDate?: string;
  probationEndDate?: string;
  employeeClass?: string;
  employeeNoticePeriod?: string;
  workLocation2?: string;
  isHybrid?: string;
  ableOnsiteIqor?: string;
  byod?: string;
  isEmailNeeded?: boolean;
  competencyIndicator?: string;
  trainer?: string;
  trainingStartDate?: string;
  trainingEndDate?: string;
  nestingStartDate?: string;
  nestingEndDate?: string;
  originalHireDate?: string;
  acquisitionDate?: string;
  payGroup?: string;
  placeOfBirth?: string;
  motherMaidenFirst?: string;
  motherMaidenMiddle?: string;
  motherMaidenLast?: string;
  pagIbigNumber?: string;
  philhealthNumber?: string;
  tinNumber?: string;
  sssNumber?: string;
  recurringPay?: PayItem[];
  nonRecurringPay?: NonRecurringPayItem[];
  documents?: DocumentItem[];
  vendor?: string;
}

interface PayItem {
  id: string;
  code: string;
  amount: string;
  frequency: string;
}

interface NonRecurringPayItem {
  id: string;
  code: string;
  amount: string;
  payoutDate: string;
}

interface PayComponentCatalogItem {
  code: string;
  name: string;
  frequencyCode?: string;
  frequencyName?: string;
  currency?: string | null;
  defaultOnOffer?: boolean;
  removable?: boolean;
  isRecurring?: boolean;
  payComponentCode?: string;
}

interface CountrySchemaResponse {
  country: string;
  payComponents?: PayComponentCatalogItem[];
}

interface DocumentItem {
  name: string;
  filePath: string;
  fileName: string;
}

interface RequisitionInfo {
  id?: string;
  requisitionId: string;
  jobTitle?: string;
  legalEntity?: string;
  location?: string;
  workLocation?: string;
  targetedSalary?: string;
  requisitionOwner?: string;
  hiringManager?: string;
  client?: string;
  requisitionCategory?: string;
  isConfidential?: boolean;
  employeeClass?: string;
  workInOffice?: string;
  isHybrid?: string;
  onsiteAtLocation?: string;
  byod?: string;
  isEmailNeeded?: string;
  trainer?: string;
  competencyIndicator?: string;
  targetHireDate?: string;
  country?: string;
  functionalArea?: string;
  functionalSubArea?: string;
  vertical?: string;
  profitCenter?: string;
  costCenter?: string;
}

export type CandidateScreenMode = 'create' | 'details-read' | 'details-edit';

export const PREHIRE_COMPLETED_STATUS = 'PreHire Validation Completed';
export const HIRED_STATUS = 'Hired';

export const isTerminalCandidateStatus = (status?: string | null): boolean =>
  status === PREHIRE_COMPLETED_STATUS || status === HIRED_STATUS;

interface AssignCandidateViewProps {
  onClose: () => void;
  onCancel?: () => void;
  requisition: RequisitionInfo | null;
  onCandidateAssigned?: (candidate?: any) => void;
  editCandidateId?: string;
  useEditLayout?: boolean;
  onSubmitRef?: React.MutableRefObject<(() => void) | null>;
  useConfidentialApi?: boolean;
  screenMode?: CandidateScreenMode;
  candidateStatus?: string;
  onRequestEdit?: () => void;
  onPrehireComplete?: (updated: any) => void;
  onFooterSlotChange?: (node: React.ReactNode) => void;
  onDirtyChange?: (dirty: boolean) => void;
}

const sectionTitleSx = {
  color: 'var(--text-primary-hard)',
  marginBottom: 'var(--spacing-16)',
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--spacing-4)',
};

const SALUTATION_OPTIONS = [
  { value: '', label: '-- Select --' },
  { value: 'Mr.', label: 'Mr.' },
  { value: 'Ms.', label: 'Ms.' },
  { value: 'Mrs.', label: 'Mrs.' },
  { value: 'Dr.', label: 'Dr.' },
];

const SUFFIX_OPTIONS = [
  { value: '', label: '-- Select --' },
  { value: 'Jr.', label: 'Jr.' },
  { value: 'Sr.', label: 'Sr.' },
  { value: 'II', label: 'II' },
  { value: 'III', label: 'III' },
  { value: 'IV', label: 'IV' },
];

const GENDER_OPTIONS = [
  { value: '', label: '-- Select --' },
  { value: 'Male', label: 'Male' },
  { value: 'Female', label: 'Female' },
  { value: 'Non-Binary', label: 'Non-Binary' },
  { value: 'Prefer not to say', label: 'Prefer not to say' },
];

const MARITAL_STATUS_OPTIONS = [
  { value: '', label: '-- Select --' },
  { value: 'Single', label: 'Single' },
  { value: 'Married', label: 'Married' },
  { value: 'Divorced', label: 'Divorced' },
  { value: 'Widowed', label: 'Widowed' },
  { value: 'Separated', label: 'Separated' },
];

const RELATIONSHIP_OPTIONS = [
  { value: '', label: '-- Select --' },
  { value: 'Spouse', label: 'Spouse' },
  { value: 'Parent', label: 'Parent' },
  { value: 'Sibling', label: 'Sibling' },
  { value: 'Child', label: 'Child' },
  { value: 'Friend', label: 'Friend' },
  { value: 'Other', label: 'Other' },
];

const emptyCandidate: Omit<AssignedCandidate, 'id' | 'linkSent' | 'linkSentDate' | 'createdAt'> = {
  firstName: '',
  middleName: '',
  lastName: '',
  secondLastName: '',
  salutation: '',
  suffix: '',
  gender: '',
  maritalStatus: '',
  dateOfBirth: '',
  countryOfBirth: '',
  nationality: '',
  primaryLanguage: '',
  secondaryLanguage: '',
  houseNumber: '',
  street: '',
  city: '',
  province: '',
  zipCode: '',
  mobilePrimaryPhone: '',
  secondaryPhone: '',
  personalEmail: '',
  emergencyContacts: [
    { name: '', relationship: '', phone: '', email: '' },
    { name: '', relationship: '', phone: '', email: '' },
  ],
  jobReqId: '',
  country: '',
  legalEntity: '',
  workLocation: '',
  functionalArea: '',
  functionalSubArea: '',
  vertical: '',
  profitCenter: '',
  costCenter: '',
  client: '',
  deptCode: '',
  supervisorManager: '',
  hireDate: '',
  event: '',
  eventReason: '',
  jobTitle: '',
  localJobTitle: '',
  payGrade: '',
  standardWeeklyHours: '',
  iqorFte: '',
  isFulltimeEmployee: false,
  targetEndDate: '',
  probationEndDate: '',
  employeeClass: '',
  employeeNoticePeriod: '',
  workLocation2: '',
  isHybrid: '',
  ableOnsiteIqor: '',
  byod: '',
  isEmailNeeded: false,
  competencyIndicator: '',
  trainer: '',
  trainingStartDate: '',
  trainingEndDate: '',
  nestingStartDate: '',
  nestingEndDate: '',
  originalHireDate: '',
  acquisitionDate: '',
  payGroup: '',
  placeOfBirth: '',
  motherMaidenFirst: '',
  motherMaidenMiddle: '',
  motherMaidenLast: '',
  pagIbigNumber: '',
  philhealthNumber: '',
  tinNumber: '',
  sssNumber: '',
  vendor: '',
};

export function AssignCandidateView({
  onClose,
  onCancel,
  requisition: requisitionProp,
  onCandidateAssigned,
  editCandidateId,
  useEditLayout,
  onSubmitRef,
  useConfidentialApi = true,
  screenMode = 'create',
  candidateStatus,
  onRequestEdit,
  onPrehireComplete,
  onFooterSlotChange,
  onDirtyChange,
}: AssignCandidateViewProps) {
  const readOnly = screenMode === 'details-read';
  // When no requisition is passed in (e.g. Talent Pipeline "Add Candidate"),
  // the recruiter may optionally attach one via the in-form requisition
  // search. Candidates saved without one become "Not Assigned" leads.
  const [pickedRequisition, setPickedRequisition] = useState<RequisitionInfo | null>(null);
  const [reqSearchOptions, setReqSearchOptions] = useState<RequisitionInfo[]>([]);
  const requisition = requisitionProp ?? pickedRequisition;
  const showRequisitionPicker = !requisitionProp && screenMode === 'create' && !editCandidateId;
  useEffect(() => {
    if (!showRequisitionPicker) return;
    let cancelled = false;
    fetch('/api/requisitions')
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (cancelled || !Array.isArray(data)) return;
        setReqSearchOptions(
          data
            .filter((r: any) => r.status === 'Open' && r.isConfidential !== true)
            .map((r: any) => r as RequisitionInfo),
        );
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [showRequisitionPicker]);
  const isContingentWorker = requisition?.requisitionCategory === 'Contingent Worker';
  const isTerminalStatus = isTerminalCandidateStatus(candidateStatus);
  const showReadModeActions = readOnly && !isTerminalStatus;
  const [prehireSubmitting, setPrehireSubmitting] = useState(false);
  const [formData, setFormData] = useState({ ...emptyCandidate, jobReqId: requisition?.requisitionId || '' });
  const { values: trainerOptions } = useTrainers();
  const submitHandlersRef = useRef<{ editing: boolean; save: () => void; update: () => void }>({
    editing: false,
    save: () => {},
    update: () => {},
  });

  // --- AI Assistant (Upload CV) ---------------------------------------------
  const aiCvInputRef = useRef<HTMLInputElement | null>(null);
  const [aiParsing, setAiParsing] = useState<null | 'cv'>(null);
  const [aiError, setAiError] = useState('');
  const [aiSummary, setAiSummary] = useState('');
  const [aiCvFileName, setAiCvFileName] = useState('');

  const applyAiFields = (fields: Record<string, string>, summary: string) => {
    setFormData((prev) => ({
      ...prev,
      firstName: prev.firstName || fields.firstName || '',
      lastName: prev.lastName || fields.lastName || '',
      personalEmail: prev.personalEmail || fields.email || '',
      mobilePrimaryPhone: prev.mobilePrimaryPhone || fields.phone || '',
      jobTitle: prev.jobTitle || fields.positionApplied || '',
      localJobTitle: prev.localJobTitle || fields.positionApplied || '',
    }));
    setAiSummary(summary || '');
  };

  const handleAiCvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAiCvFileName(file.name);
    setAiError('');
    setAiParsing('cv');
    try {
      const fd = new FormData();
      fd.append('cv', file);
      const res = await fetch('/api/ai/parse-cv', { method: 'POST', body: fd });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || 'Failed to analyze the CV');
      applyAiFields(data?.fields || {}, data?.summary || '');
    } catch (err: any) {
      setAiError(err?.message || 'Failed to analyze the CV');
    } finally {
      setAiParsing(null);
      if (aiCvInputRef.current) aiCvInputRef.current.value = '';
    }
  };

  const [editingCandidate, setEditingCandidate] = useState<string | null>(null);
  const [assignedCandidates, setAssignedCandidates] = useState<AssignedCandidate[]>([]);
  const [saveSuccess, setSaveSuccess] = useState('');
  const [saveError, setSaveError] = useState('');
  const [recurringPayError, setRecurringPayError] = useState('');
  const [recurringPayRowErrors, setRecurringPayRowErrors] = useState<Record<string, { code?: boolean; amount?: boolean; frequency?: boolean }>>({});
  const [nonRecurringPayError, setNonRecurringPayError] = useState('');
  const [nonRecurringPayRowErrors, setNonRecurringPayRowErrors] = useState<Record<string, { code?: boolean; amount?: boolean; payoutDate?: boolean }>>({});
  const [foundationObjects, setFoundationObjects] = useState<FoundationObject[]>([]);
  const [foundationObjectsLoaded, setFoundationObjectsLoaded] = useState(false);
  const [documents, setDocuments] = useState<{ id: string; name: string; file: File | null; filePath: string; uploading: boolean }[]>([]);
  const [isDocDragOver, setIsDocDragOver] = useState(false);
  const [docUploadError, setDocUploadError] = useState('');
  const [recurringPay, setRecurringPay] = useState<{id: string; code: string; amount: string; frequency: string}[]>([]);
  const [nonRecurringPay, setNonRecurringPay] = useState<{id: string; code: string; amount: string; payoutDate: string}[]>([]);
  const [editCandidateLoaded, setEditCandidateLoaded] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [payCatalog, setPayCatalog] = useState<PayComponentCatalogItem[]>([]);
  const [payCatalogLoaded, setPayCatalogLoaded] = useState(false);
  const [reqDefaultsDone, setReqDefaultsDone] = useState(false);
  const [payCatalogDefaultsDone, setPayCatalogDefaultsDone] = useState(false);
  const defaultsApplied = reqDefaultsDone && payCatalogDefaultsDone;
  const [countryFields, setCountryFields] = useState<CandidateFieldValues>({});
  const [countryFieldErrors, setCountryFieldErrors] = useState<CandidateFieldErrors>({});
  const [nationalIdEntries, setNationalIdEntries] = useState<NationalIdEntry[]>([
    { nationalIdCardType: '', nationalId: '' },
  ]);
  const [nationalIdErrors, setNationalIdErrors] = useState<NationalIdEntryError[]>([{}]);

  // Always-current refs so save handlers read the latest state regardless of React batching
  const formDataRef = useRef(formData);
  formDataRef.current = formData;
  const countryFieldsRef = useRef(countryFields);
  countryFieldsRef.current = countryFields;
  const nationalIdEntriesRef = useRef(nationalIdEntries);
  nationalIdEntriesRef.current = nationalIdEntries;
  const recurringPayRef = useRef(recurringPay);
  recurringPayRef.current = recurringPay;
  const nonRecurringPayRef = useRef(nonRecurringPay);
  nonRecurringPayRef.current = nonRecurringPay;
  // Stores the raw countryFields object from the last handleEditCandidate call so the
  // schema-hydration effect below can apply the proper multi-ID migration once
  // countrySchema is available (resolves the schema-load race condition).
  const rawEditCfRef = useRef<Record<string, unknown> | null>(null);

  const editSnapshotRef = useRef<{
    formData: typeof emptyCandidate & { jobReqId: string };
    recurringPay: PayItem[];
    nonRecurringPay: NonRecurringPayItem[];
    documents: { id: string; name: string; file: File | null; filePath: string; uploading: boolean }[];
    countryFields: CandidateFieldValues;
    nationalIdEntries: NationalIdEntry[];
  } | null>(null);
  const prevScreenModeRef = useRef<CandidateScreenMode | undefined>(screenMode);
  const createBaselineRef = useRef<{
    formData: string;
    recurringPay: string;
    nonRecurringPay: string;
    documents: string;
    countryFields: string;
    nationalIdEntries: string;
  } | null>(null);

  const serializeDocsForDirty = (
    docs: { id: string; name: string; file: File | null; filePath: string; uploading: boolean }[],
  ) => JSON.stringify(docs.map((d) => ({ name: d.name, filePath: d.filePath })));

  useEffect(() => {
    const prev = prevScreenModeRef.current;
    if (prev !== 'details-edit' && screenMode === 'details-edit') {
      editSnapshotRef.current = {
        formData: { ...formData },
        recurringPay: recurringPay.map((p) => ({ ...p })),
        nonRecurringPay: nonRecurringPay.map((p) => ({ ...p })),
        documents: documents.map((d) => ({ ...d })),
        countryFields: { ...countryFields },
        nationalIdEntries: nationalIdEntries.map((e) => ({ ...e })),
      };
      onDirtyChange?.(false);
    } else if (prev === 'details-edit' && screenMode === 'details-read' && editSnapshotRef.current) {
      const snap = editSnapshotRef.current;
      setFormData(snap.formData);
      setRecurringPay(snap.recurringPay);
      setNonRecurringPay(snap.nonRecurringPay);
      setDocuments(snap.documents);
      setCountryFields(snap.countryFields);
      setNationalIdEntries(snap.nationalIdEntries);
      setNationalIdErrors([{}]);
      setFieldErrors({});
      setCountryFieldErrors({});
      setSaveError('');
      editSnapshotRef.current = null;
      onDirtyChange?.(false);
    }
    prevScreenModeRef.current = screenMode;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screenMode]);

  useEffect(() => {
    if (screenMode !== 'create') {
      createBaselineRef.current = null;
      return;
    }
    if (editCandidateId) return;
    if (!defaultsApplied) return;
    if (createBaselineRef.current) return;
    createBaselineRef.current = {
      formData: JSON.stringify(formData),
      recurringPay: JSON.stringify(recurringPay),
      nonRecurringPay: JSON.stringify(nonRecurringPay),
      documents: serializeDocsForDirty(documents),
      countryFields: JSON.stringify(countryFields),
      nationalIdEntries: JSON.stringify(nationalIdEntries),
    };
    onDirtyChange?.(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultsApplied, screenMode, editCandidateId]);

  useEffect(() => {
    if (screenMode !== 'create') return;
    const base = createBaselineRef.current;
    if (!base) return;
    const dirty =
      JSON.stringify(formData) !== base.formData ||
      JSON.stringify(recurringPay) !== base.recurringPay ||
      JSON.stringify(nonRecurringPay) !== base.nonRecurringPay ||
      serializeDocsForDirty(documents) !== base.documents ||
      JSON.stringify(countryFields) !== base.countryFields ||
      JSON.stringify(nationalIdEntries) !== base.nationalIdEntries;
    onDirtyChange?.(dirty);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData, recurringPay, nonRecurringPay, documents, countryFields, nationalIdEntries, screenMode]);

  useEffect(() => {
    if (screenMode !== 'details-edit') return;
    const snap = editSnapshotRef.current;
    if (!snap) return;
    const dirty =
      JSON.stringify(formData) !== JSON.stringify(snap.formData) ||
      JSON.stringify(recurringPay) !== JSON.stringify(snap.recurringPay) ||
      JSON.stringify(nonRecurringPay) !== JSON.stringify(snap.nonRecurringPay) ||
      serializeDocsForDirty(documents) !== serializeDocsForDirty(snap.documents) ||
      JSON.stringify(countryFields) !== JSON.stringify(snap.countryFields) ||
      JSON.stringify(nationalIdEntries) !== JSON.stringify(snap.nationalIdEntries);
    onDirtyChange?.(dirty);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData, recurringPay, nonRecurringPay, documents, countryFields, nationalIdEntries, screenMode]);

  const HIRE_DATE_MIN_ERROR = 'Hire Date must not be earlier than 7 days from current date';

  const isHireDateBelowMin = (iso: string): boolean => {
    if (!iso) return false;
    const d = new Date(`${iso}T00:00:00`);
    if (isNaN(d.getTime())) return false;
    const min = new Date();
    min.setHours(0, 0, 0, 0);
    min.setDate(min.getDate() - 7);
    return d.getTime() < min.getTime();
  };

  const getPhoneRule = (
    key: 'mobilePrimaryPhone' | 'secondaryPhone' | 'emergencyContactPhone',
  ): { digitsMin?: number; digitsMax?: number } => {
    const lookupKey = key === 'emergencyContactPhone' ? 'mobilePrimaryPhone' : key;
    const f = countrySchema?.sections.contact?.fields.find((x) => x.key === lookupKey);
    return { digitsMin: f?.digitsMin, digitsMax: f?.digitsMax };
  };

  const getPhoneFormat = (key: 'mobilePrimaryPhone' | 'secondaryPhone' | 'emergencyContactPhone'): string => {
    const lookupKey = key === 'emergencyContactPhone' ? 'mobilePrimaryPhone' : key;
    const f = countrySchema?.sections.contact?.fields.find((x) => x.key === lookupKey);
    if (f?.displayFormat) {
      if (/^_+$/.test(f.displayFormat)) {
        return Array(f.displayFormat.length).fill('_').join(' ');
      }
      return f.displayFormat;
    }
    const { digitsMin, digitsMax } = f ?? {};
    if (typeof digitsMin === 'number' && typeof digitsMax === 'number') {
      if (digitsMin === digitsMax) return Array(digitsMin).fill('_').join(' ');
      return Array(digitsMax).fill('_').join(' ');
    }
    return '_ _ _ _ _ _ _ _ _ _';
  };

  const validatePhoneDigits = (
    label: string,
    raw: string,
    rule: { digitsMin?: number; digitsMax?: number },
  ): string | null => {
    if (!raw) return null;
    const digits = raw.replace(/\D/g, '');
    if (!/^\d+$/.test(raw)) return `${label} must contain digits only.`;
    const { digitsMin, digitsMax } = rule;
    if (typeof digitsMin === 'number' && digits.length < digitsMin) {
      const range =
        digitsMax && digitsMax !== digitsMin ? `${digitsMin}-${digitsMax}` : `${digitsMin}`;
      return `${label} must be ${range} digits.`;
    }
    if (typeof digitsMax === 'number' && digits.length > digitsMax) {
      const range =
        digitsMin && digitsMin !== digitsMax ? `${digitsMin}-${digitsMax}` : `${digitsMax}`;
      return `${label} must be ${range} digits.`;
    }
    return null;
  };

  const validateForm = (data: typeof formData): Record<string, string> => {
    const errs: Record<string, string> = {};
    if (showRequisitionPicker && !data.jobReqId) errs.jobReqId = 'Requisition is required';
    if (!data.firstName) errs.firstName = 'First Name is required';
    if (!data.lastName) errs.lastName = 'Last Name is required';
    if (!data.gender) errs.gender = 'Gender is required';
    if (!data.maritalStatus) errs.maritalStatus = 'Marital Status is required';
    if (!data.dateOfBirth) errs.dateOfBirth = 'Date of Birth is required';
    if (!data.countryOfBirth) errs.countryOfBirth = 'Country of Birth is required';
    if (!data.nationality) errs.nationality = 'Nationality is required';
    if (!data.personalEmail) {
      errs.personalEmail = 'Personal Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.personalEmail)) {
      errs.personalEmail = 'Please enter a valid email address';
    }
    if (!data.mobilePrimaryPhone) {
      errs.mobilePrimaryPhone = 'Primary Mobile Phone is required';
    } else {
      const err = validatePhoneDigits(
        'Primary Mobile Phone',
        data.mobilePrimaryPhone,
        getPhoneRule('mobilePrimaryPhone'),
      );
      if (err) errs.mobilePrimaryPhone = err;
    }
    if (data.secondaryPhone) {
      const err = validatePhoneDigits(
        'Secondary Phone',
        data.secondaryPhone,
        getPhoneRule('secondaryPhone'),
      );
      if (err) errs.secondaryPhone = err;
    }
    if (!data.hireDate) {
      errs.hireDate = 'Target Hire Date is required';
    } else if (isHireDateBelowMin(data.hireDate)) {
      errs.hireDate = HIRE_DATE_MIN_ERROR;
    }
    const ec0 = data.emergencyContacts[0];
    if (!ec0?.name) errs.emergencyContact0Name = 'Contact Name is required';
    if (!ec0?.relationship) errs.emergencyContact0Relationship = 'Relationship is required';
    if (!ec0?.phone) errs.emergencyContact0Phone = 'Phone is required';
    return errs;
  };

  // Generic Add Candidate (no requisition preselected, e.g. Talent Pipeline header):
  // keep the form as simple as possible — only the essentials are required.
  const validateSimpleForm = (data: typeof formData): Record<string, string> => {
    const errs: Record<string, string> = {};
    if (!data.jobReqId) errs.jobReqId = 'Requisition is required';
    if (!data.firstName) errs.firstName = 'First Name is required';
    if (!data.lastName) errs.lastName = 'Last Name is required';
    if (!data.personalEmail) {
      errs.personalEmail = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.personalEmail)) {
      errs.personalEmail = 'Please enter a valid email address';
    }
    if (data.mobilePrimaryPhone) {
      const err = validatePhoneDigits('Phone', data.mobilePrimaryPhone, getPhoneRule('mobilePrimaryPhone'));
      if (err) errs.mobilePrimaryPhone = err;
    }
    if (data.hireDate && isHireDateBelowMin(data.hireDate)) errs.hireDate = HIRE_DATE_MIN_ERROR;
    return errs;
  };

  const validateContingentForm = (data: typeof formData): Record<string, string> => {
    const errs: Record<string, string> = {};
    if (showRequisitionPicker && !data.jobReqId) errs.jobReqId = 'Requisition is required';
    if (!data.firstName) errs.firstName = 'First Name is required';
    if (!data.lastName) errs.lastName = 'Last Name is required';
    if (!data.personalEmail) {
      errs.personalEmail = 'Personal Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.personalEmail)) {
      errs.personalEmail = 'Please enter a valid email address';
    }
    if (!data.mobilePrimaryPhone) {
      errs.mobilePrimaryPhone = 'Primary Mobile Phone is required';
    } else {
      const rule = getPhoneRule('mobilePrimaryPhone');
      const hasSchemaRule =
        typeof rule.digitsMin === 'number' || typeof rule.digitsMax === 'number';
      if (hasSchemaRule) {
        const err = validatePhoneDigits('Primary Mobile Phone', data.mobilePrimaryPhone, rule);
        if (err) errs.mobilePrimaryPhone = err;
      } else if (countryCode && PHONE_DIGITS_BY_COUNTRY[countryCode]) {
        const required = PHONE_DIGITS_BY_COUNTRY[countryCode];
        const digits = data.mobilePrimaryPhone.replace(/\D/g, '');
        if (digits.length !== required) {
          errs.mobilePrimaryPhone = `Primary Mobile Phone for ${countryCode} must contain exactly ${required} digits`;
        }
      }
    }
    if (!data.hireDate) errs.hireDate = 'Hire Date is required';
    if (!data.vendor) errs.vendor = 'Vendor is required';
    const targetHireDate = requisition?.targetHireDate || '';
    if (targetHireDate && isHireDateBelowMin(targetHireDate)) {
      errs.hireDate = TARGET_HIRE_DATE_MIN_ERROR;
    }
    const ec0 = data.emergencyContacts[0];
    if (!ec0?.name) errs.emergencyContact0Name = 'Contact Name is required';
    if (!ec0?.relationship) errs.emergencyContact0Relationship = 'Relationship is required';
    if (!ec0?.phone) errs.emergencyContact0Phone = 'Phone is required';
    return errs;
  };

  const countryCode = useMemo(() => {
    const wlCode = requisition?.workLocation;
    if (!wlCode) return '';
    const wl = foundationObjects.find(
      (fo) => fo.objectType === 'work_location' && fo.code === wlCode,
    );
    return (wl?.parentCode || '').toUpperCase();
  }, [requisition?.workLocation, foundationObjects]);

  const { schema: countrySchema } = useCandidateFieldSchema(countryCode || null);

  const updateCountryField = (key: string, value: string | boolean) => {
    setCountryFields((prev) => {
      const next = { ...prev, [key]: value };
      countryFieldsRef.current = next;
      return next;
    });
    setCountryFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const isMultiNationalId = (countrySchema?.nationalIdTypes?.length ?? 0) > 1;

  const validateCountryFields = (): { fieldErrors: CandidateFieldErrors; nationalIdEntryErrors: NationalIdEntryError[] } => {
    if (!countrySchema) return { fieldErrors: {}, nationalIdEntryErrors: [] };
    // Contact section is rendered from formData (mobile/secondary/email) and
    // validated by validateForm/validateContingentForm via validatePhoneDigits
    // using the schema's digit rules. We intentionally skip
    // sections.contact here to avoid required-error conflicts on countryFields.
    const latestCountryFields = countryFieldsRef.current;
    const latestNationalIdEntries = nationalIdEntriesRef.current;
    const fieldErrors: CandidateFieldErrors = {
      ...validateSection(countrySchema.sections.address, latestCountryFields),
      ...validateSection(countrySchema.sections.additionalInfo, latestCountryFields),
    };
    let nationalIdEntryErrors: NationalIdEntryError[] = [];
    if (isMultiNationalId) {
      nationalIdEntryErrors = validateNationalIdEntries(latestNationalIdEntries, countrySchema.nationalIdTypes);
    } else {
      const singleErrs = validateSection(
        countrySchema.sections.nationalIds,
        latestCountryFields,
        countrySchema.nationalIdTypes,
      );
      Object.assign(fieldErrors, singleErrs);
    }
    return { fieldErrors, nationalIdEntryErrors };
  };
  // Always-current ref so the onSubmitRef closure calls the latest validateCountryFields
  // (which captures the current countrySchema) rather than the stale one from first render.
  const validateCountryFieldsRef = useRef(validateCountryFields);
  validateCountryFieldsRef.current = validateCountryFields;

  // Phase 2 — schema-hydration effect.
  // Runs once countrySchema is available (or re-runs if it changes) while an
  // editingCandidate is loaded. Applies the proper multi-ID vs single-ID migration
  // from the raw countryFields stored in rawEditCfRef by handleEditCandidate.
  // Using a ref + null-clear ensures this runs exactly once per candidate load.
  useEffect(() => {
    if (!editingCandidate) return;
    if (!countrySchema) return;
    const cfObj = rawEditCfRef.current;
    if (!cfObj) return;
    rawEditCfRef.current = null; // consume — don't re-run for subsequent schema changes
    if (isMultiNationalId) {
      const storedNationalIds = cfObj.nationalIds;
      if (Array.isArray(storedNationalIds) && storedNationalIds.length > 0) {
        setNationalIdEntries(
          storedNationalIds.map((e: unknown) => {
            const entry = e as Record<string, unknown>;
            return {
              nationalIdCardType: typeof entry.nationalIdCardType === 'string' ? entry.nationalIdCardType : '',
              nationalId: typeof entry.nationalId === 'string' ? entry.nationalId : '',
            };
          }),
        );
      } else if (cfObj.nationalIdCardType || cfObj.nationalId) {
        setNationalIdEntries([
          {
            nationalIdCardType: typeof cfObj.nationalIdCardType === 'string' ? cfObj.nationalIdCardType : '',
            nationalId: typeof cfObj.nationalId === 'string' ? cfObj.nationalId : '',
          },
        ]);
      }
      // else: blank default already set by handleEditCandidate
      // Strip multi-ID keys from flat countryFields — they now live in nationalIdEntries
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { nationalIds: _a, nationalIdCardType: _t, nationalId: _v, ...multiCf } = cfObj;
      setCountryFields(multiCf as CandidateFieldValues);
    } else {
      // Single/zero-ID: nationalIdCardType / nationalId stay in countryFields (already
      // set provisionally in Phase 1 minus the nationalIds array); nothing else to do.
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingCandidate, countrySchema]);

  const countryCurrencyFallback = useMemo(() => {
    if (!countryCode) return '';
    const gpc = foundationObjects.find(
      (fo) => fo.objectType === 'geo_pay_component' && fo.code === countryCode,
    );
    const c = gpc?.metadata?.currency;
    return typeof c === 'string' ? c : '';
  }, [countryCode, foundationObjects]);

  useEffect(() => {
    if (!countryCode) {
      setPayCatalog([]);
      setPayCatalogLoaded(true);
      return;
    }
    setPayCatalogLoaded(false);
    let cancelled = false;
    fetch(`/api/candidate-field-schema?country=${countryCode}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: CountrySchemaResponse | null) => {
        if (cancelled) return;
        setPayCatalog(Array.isArray(data?.payComponents) ? data!.payComponents : []);
        setPayCatalogLoaded(true);
      })
      .catch(() => { setPayCatalogLoaded(true); });
    return () => {
      cancelled = true;
    };
  }, [countryCode]);

  const recurringCatalog = useMemo(
    () =>
      payCatalog.filter(
        (p) => p.isRecurring !== false && !p.code.startsWith('NR_'),
      ),
    [payCatalog],
  );
  const nonRecurringCatalog = useMemo(
    () =>
      payCatalog.filter(
        (p) => p.isRecurring === false || p.code.startsWith('NR_'),
      ),
    [payCatalog],
  );

  const catalogByCode = useMemo(() => {
    const m = new Map<string, PayComponentCatalogItem>();
    for (const p of payCatalog) m.set(p.code, p);
    return m;
  }, [payCatalog]);

  const rowCurrency = (code: string): string => {
    const item = catalogByCode.get(code);
    const c = item?.currency || countryCurrencyFallback;
    return c || '';
  };

  const isMoneyInput = (v: string): boolean => /^\d*(\.\d{0,2})?$/.test(v);

  // Pre-populate default-on-offer rows on first render for a new candidate.
  // Waits for the pay catalog fetch to complete (payCatalogLoaded) so we know
  // whether there are any defaults to apply. Sets payCatalogDefaultsDone when
  // done so the combined defaultsApplied gate can open.
  useEffect(() => {
    if (editingCandidate || editCandidateId) return;
    if (payCatalogDefaultsDone) return;
    if (!payCatalogLoaded) return;
    if (recurringPay.length === 0) {
      const defaults = recurringCatalog
        .filter((p) => p.defaultOnOffer)
        .map((p, i) => ({
          id: `rp-default-${Date.now()}-${i}`,
          code: p.code,
          amount: '',
          frequency: p.frequencyName || p.frequencyCode || '',
        }));
      if (defaults.length > 0) setRecurringPay(defaults);
    }
    if (nonRecurringPay.length === 0) {
      const defaults = nonRecurringCatalog
        .filter((p) => p.defaultOnOffer)
        .map((p, i) => ({
          id: `nrp-default-${Date.now()}-${i}`,
          code: p.code,
          amount: '',
          payoutDate: '',
        }));
      if (defaults.length > 0) setNonRecurringPay(defaults);
    }
    setPayCatalogDefaultsDone(true);
  }, [payCatalog, payCatalogLoaded, recurringCatalog, nonRecurringCatalog, editingCandidate, editCandidateId, payCatalogDefaultsDone, recurringPay.length, nonRecurringPay.length]);

  useEffect(() => {
    fetch('/api/foundation-objects')
      .then(res => res.json())
      .then((data: FoundationObject[]) => setFoundationObjects(data))
      .catch(() => {})
      .finally(() => setFoundationObjectsLoaded(true));
  }, []);

  useEffect(() => {
    if (requisition) {
      loadAssignedCandidates();
    }
  }, [requisition]);

  useEffect(() => {
    if (editCandidateId && assignedCandidates.length > 0 && !editCandidateLoaded) {
      const candidate = assignedCandidates.find(c => c.id === editCandidateId);
      if (candidate) {
        handleEditCandidate(candidate);
        setEditCandidateLoaded(true);
      }
    }
  }, [editCandidateId, assignedCandidates, editCandidateLoaded]);

  // Look up a Competency Indicator default for a given job title.
  // Pattern: a foundation_objects row of type `competency_indicator` whose
  // parentCode matches the job title code is treated as the mapping. If no
  // such row exists (current seed state) we return '' so the field stays
  // blank and editable.
  const getCompetencyIndicatorDefault = (jobTitle: string): string => {
    if (!jobTitle) return '';
    const mapping = foundationObjects.find(
      (fo) =>
        fo.objectType === 'competency_indicator' &&
        fo.parentCode != null &&
        fo.parentCode.toLowerCase() === jobTitle.toLowerCase(),
    );
    return mapping?.code ?? '';
  };

  // Create-mode defaults from spec: seed read-only/derived values once, and
  // pull WAH/WIO + Hybrid/Onsite/BYOD/Email/Trainer from the requisition.
  // Uses its own reqDefaultsDone flag so the pay-catalog effect can run
  // independently without either blocking the other.
  useEffect(() => {
    if (editCandidateId) return;
    if (reqDefaultsDone) return;
    if (!requisition) {
      // No requisition (unassigned create via the optional picker): there are
      // no defaults to apply, so mark done to let the dirty baseline initialize.
      if (showRequisitionPicker && foundationObjectsLoaded) setReqDefaultsDone(true);
      return;
    }
    if (!foundationObjectsLoaded) return;
    const jobTitle = requisition.jobTitle || '';
    setFormData((prev) => ({
      ...prev,
      event: prev.event || 'Hire',
      eventReason: prev.eventReason || (isContingentWorker ? 'NEWCW' : 'New Hire'),
      jobTitle: prev.jobTitle || jobTitle,
      localJobTitle: prev.localJobTitle || jobTitle,
      standardWeeklyHours: prev.standardWeeklyHours || '40',
      iqorFte: prev.iqorFte || '1',
      isFulltimeEmployee: prev.isFulltimeEmployee || true,
      employeeClass: prev.employeeClass || requisition.employeeClass || '',
      workLocation2: prev.workLocation2 || (requisition.workInOffice === 'Work at Home' ? 'WAH' : requisition.workInOffice === 'Work in Office' ? 'WIO' : ''),
      isHybrid: prev.isHybrid || requisition.isHybrid || '',
      ableOnsiteIqor: prev.ableOnsiteIqor || requisition.onsiteAtLocation || '',
      byod: prev.byod || requisition.byod || '',
      isEmailNeeded: prev.isEmailNeeded || (requisition.isEmailNeeded === 'Yes' || requisition.isEmailNeeded === 'true'),
      competencyIndicator: prev.competencyIndicator || requisition.competencyIndicator || getCompetencyIndicatorDefault(jobTitle),
      trainer: prev.trainer || requisition.trainer || '',
      hireDate: prev.hireDate || requisition.targetHireDate || '',
      originalHireDate: prev.originalHireDate || prev.hireDate || requisition.targetHireDate || '',
      supervisorManager: prev.supervisorManager || requisition.hiringManager || '',
      country: prev.country || requisition.country || '',
      legalEntity: prev.legalEntity || requisition.legalEntity || '',
      workLocation: prev.workLocation || requisition.workLocation || '',
      functionalArea: prev.functionalArea || requisition.functionalArea || '',
      functionalSubArea: prev.functionalSubArea || requisition.functionalSubArea || '',
      vertical: prev.vertical || requisition.vertical || '',
      profitCenter: prev.profitCenter || requisition.profitCenter || '',
      costCenter: prev.costCenter || requisition.costCenter || '',
      client: prev.client || requisition.client || '',
      deptCode: prev.deptCode || (requisition as any).deptCode || '',
    }));
    setReqDefaultsDone(true);
  }, [requisition, editCandidateId, reqDefaultsDone, foundationObjects, foundationObjectsLoaded]);

  // WIO lock: when Work in Office is selected, force Hybrid/Onsite to No
  // and (visually) lock them. Re-enable when WAH is selected.
  // Bypassed for Contingent Worker (Hybrid/Onsite remain editable per story).
  useEffect(() => {
    if (isContingentWorker) return;
    if (formData.workLocation2 === 'WIO') {
      if (formData.isHybrid !== 'No' || formData.ableOnsiteIqor !== 'No') {
        setFormData((prev) => ({ ...prev, isHybrid: 'No', ableOnsiteIqor: 'No' }));
      }
    }
  }, [formData.workLocation2, isContingentWorker]);

  // Contingent Worker WAH/WIO sync: WAH → Able to be onsite = No, WIO → Yes.
  useEffect(() => {
    if (!isContingentWorker) return;
    if (formData.workLocation2 === 'WAH') {
      if (formData.ableOnsiteIqor !== 'No') {
        setFormData((prev) => ({ ...prev, ableOnsiteIqor: 'No' }));
      }
    } else if (formData.workLocation2 === 'WIO') {
      if (formData.ableOnsiteIqor !== 'Yes') {
        setFormData((prev) => ({ ...prev, ableOnsiteIqor: 'Yes' }));
      }
    }
  }, [formData.workLocation2, isContingentWorker]);

  // The requisition picker renders as a standard select bound to
  // formData.jobReqId; keep the picked requisition object in sync and re-run
  // its derived defaults when the selection changes.
  useEffect(() => {
    if (!showRequisitionPicker) return;
    const match = reqSearchOptions.find((r) => r.requisitionId === formData.jobReqId) ?? null;
    setPickedRequisition((prev) => {
      if ((prev?.requisitionId || '') === (match?.requisitionId || '')) return prev;
      if (match) {
        setReqDefaultsDone(false);
        // Job Title is read-only in this variant and always mirrors the
        // selected requisition, so overwrite it (unlike the other prev-||
        // defaults) whenever the selection changes.
        setFormData((prevData) => ({
          ...prevData,
          jobTitle: match.jobTitle || '',
          localJobTitle: match.jobTitle || '',
        }));
      }
      return match;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showRequisitionPicker, reqSearchOptions, formData.jobReqId]);

  // Keep the latest save/update closures in a ref so the onSubmitRef handler
  // never invokes a stale closure (e.g. one captured before a requisition was
  // picked in the optional requisition search).
  useEffect(() => {
    submitHandlersRef.current = {
      editing: !!editingCandidate,
      save: handleSaveCandidate,
      update: handleUpdateCandidate,
    };
  });

  useEffect(() => {
    if (!onSubmitRef) return;
    onSubmitRef.current = () => {
      const h = submitHandlersRef.current;
      if (h.editing) h.update();
      else h.save();
    };
    return () => { onSubmitRef.current = null; };
  }, [onSubmitRef]);

  useEffect(() => {
    if (recurringPay.length > 0 && recurringPay.every(r => r.code && r.frequency)) {
      setRecurringPayError('');
      setRecurringPayRowErrors(prev => Object.keys(prev).length ? {} : prev);
    } else if (Object.keys(recurringPayRowErrors).length === 0) {
      setRecurringPayError('');
    }
  }, [recurringPay, recurringPayRowErrors]);

  const loadAssignedCandidates = async () => {
    try {
      const url = useConfidentialApi
        ? `/api/confidential-candidates/by-requisition/${requisition?.requisitionId}`
        : `/api/candidates`;
      const res = await fetch(url);
      if (res.ok) {
        const raw = await res.json();
        const list = useConfidentialApi
          ? (raw as AssignedCandidate[])
          : (raw as AssignedCandidate[]).filter(
              (c: any) => c.requisitionId === requisition?.requisitionId,
            );
        setAssignedCandidates(list.map((c: any) => ({
          ...c,
          personalEmail: c.personalEmail ?? c.email ?? '',
          mobilePrimaryPhone: c.mobilePrimaryPhone ?? c.phone ?? '',
          id: c.id,
          linkSent: c.linkSent || false,
          linkSentDate: c.linkSentDate || '',
          createdAt: c.createdAt || '',
        })));
      }
    } catch (error) {
      console.error('Error loading candidates:', error);
    }
  };

  const updateField = (field: string, value: string | boolean) => {
    setFormData(prev => {
      const next = { ...prev, [field]: value };
      if (field === 'hireDate' && typeof value === 'string' && value) {
        next.originalHireDate = value;
      }
      formDataRef.current = next;
      return next;
    });
    setFieldErrors(prev => {
      const next = { ...prev };
      if (!isContingentWorker && field === 'hireDate' && typeof value === 'string' && value && isHireDateBelowMin(value)) {
        next.hireDate = HIRE_DATE_MIN_ERROR;
        return next;
      }
      if (!prev[field]) return prev;
      delete next[field];
      return next;
    });
  };

  const updateEmergencyContact = (idx: number, key: string, value: string) => {
    setFormData(prev => {
      const contacts = [...prev.emergencyContacts];
      contacts[idx] = { ...contacts[idx], [key]: value };
      const next = { ...prev, emergencyContacts: contacts };
      formDataRef.current = next;
      return next;
    });
    if (idx === 0) {
      const errorKey =
        key === 'name' ? 'emergencyContact0Name' :
        key === 'relationship' ? 'emergencyContact0Relationship' :
        key === 'phone' ? 'emergencyContact0Phone' :
        key === 'email' ? 'emergencyContact0Email' : null;
      if (errorKey && value) {
        setFieldErrors(prev => {
          if (!prev[errorKey]) return prev;
          const next = { ...prev };
          delete next[errorKey];
          return next;
        });
      }
    }
  };

  const resetForm = () => {
    setFormData({ ...emptyCandidate, jobReqId: requisition?.requisitionId || '' });
    setDocuments([]);
    setDocUploadError('');
    setIsDocDragOver(false);
    setRecurringPay([]);
    setNonRecurringPay([]);
    setFieldErrors({});
    setRecurringPayError('');
    setRecurringPayRowErrors({});
    setNonRecurringPayError('');
    setNonRecurringPayRowErrors({});
    setReqDefaultsDone(false);
    setPayCatalogDefaultsDone(false);
    setPayCatalogLoaded(false);
    setCountryFields({});
    setCountryFieldErrors({});
    setNationalIdEntries([{ nationalIdCardType: '', nationalId: '' }]);
    setNationalIdErrors([{}]);
  };

  // Document whitelist per the Create Candidate spec image.
  const ALLOWED_DOC_EXTENSIONS = ['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png'] as const;
  const ALLOWED_DOC_MIME_TYPES = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png',
  ] as const;
  const DOC_ACCEPT_ATTR = [...ALLOWED_DOC_MIME_TYPES, ...ALLOWED_DOC_EXTENSIONS].join(',');

  const handleDocFiles = (files: FileList | File[]) => {
    const fileArr = Array.from(files);
    if (fileArr.length === 0) return;
    const accepted: File[] = [];
    const rejected: string[] = [];
    for (const f of fileArr) {
      const lower = f.name.toLowerCase();
      const extOk = ALLOWED_DOC_EXTENSIONS.some((ext) => lower.endsWith(ext));
      const mimeOk = (ALLOWED_DOC_MIME_TYPES as readonly string[]).includes(f.type);
      const okType = extOk || mimeOk;
      const okSize = f.size <= 20 * 1024 * 1024;
      if (!okType) { rejected.push(`${f.name}: only PDF, DOC, DOCX, JPG, or PNG files are allowed`); continue; }
      if (!okSize) { rejected.push(`${f.name}: exceeds 20 MB limit`); continue; }
      accepted.push(f);
    }
    if (accepted.length > 0) {
      setDocuments(prev => [
        ...prev,
        ...accepted.map((f, i) => ({ id: `doc-${Date.now()}-${i}`, name: f.name, file: f, filePath: f.name, uploading: false })),
      ]);
    }
    setDocUploadError(rejected.length > 0 ? rejected.join('; ') : '');
  };

  const handleSaveCandidate = async () => {
    const latestFormData = formDataRef.current;
    const latestCountryFields = countryFieldsRef.current;
    const latestNationalIdEntries = nationalIdEntriesRef.current;
    const errs = showRequisitionPicker
      ? validateSimpleForm(latestFormData)
      : isContingentWorker ? validateContingentForm(latestFormData) : validateForm(latestFormData);
    const { fieldErrors: schemaFieldErrs, nationalIdEntryErrors: schemaIdEntryErrs } =
      (isContingentWorker || showRequisitionPicker) ? { fieldErrors: {}, nationalIdEntryErrors: [] } : validateCountryFieldsRef.current();
    const hasBaseErrs = Object.keys(errs).length > 0;
    const hasSchemaErrs = Object.keys(schemaFieldErrs).length > 0;
    const hasNationalIdErrs = schemaIdEntryErrs.some(
      (e) => e.nationalIdCardType || e.nationalId,
    );
    const latestRecurringPay = recurringPayRef.current;
    const recurringPayValid = showRequisitionPicker
      ? latestRecurringPay.every(r => r.code && r.amount && r.frequency)
      : latestRecurringPay.length > 0 && latestRecurringPay.every(r => r.code && r.amount && r.frequency);
    const recurringPayMsg = !recurringPayValid
      ? 'Base Pay Component record is mandatory to enter.'
      : '';
    const latestNonRecurringPay = nonRecurringPayRef.current;
    const nonRecurringPayMsg = latestNonRecurringPay.length > 0 && latestNonRecurringPay.some(r => !r.code || !r.amount || !r.payoutDate)
      ? 'All non-recurring pay fields are required.'
      : '';
    if (hasBaseErrs || hasSchemaErrs || hasNationalIdErrs || recurringPayMsg || nonRecurringPayMsg) {
      setFieldErrors(errs);
      setCountryFieldErrors(schemaFieldErrs);
      if (hasNationalIdErrs) setNationalIdErrors(schemaIdEntryErrs);
      if (recurringPayMsg) {
        setRecurringPayError(recurringPayMsg);
        if (latestRecurringPay.length > 0) {
          const rowErrs: Record<string, { code?: boolean; amount?: boolean; frequency?: boolean }> = {};
          latestRecurringPay.forEach(r => {
            const rowErr: { code?: boolean; amount?: boolean; frequency?: boolean } = {};
            if (!r.code) rowErr.code = true;
            if (!r.amount) rowErr.amount = true;
            if (!r.frequency) rowErr.frequency = true;
            if (Object.keys(rowErr).length > 0) rowErrs[r.id] = rowErr;
          });
          setRecurringPayRowErrors(rowErrs);
        }
      }
      if (nonRecurringPayMsg) {
        setNonRecurringPayError(nonRecurringPayMsg);
        const nrRowErrs: Record<string, { code?: boolean; amount?: boolean; payoutDate?: boolean }> = {};
        latestNonRecurringPay.forEach(r => {
          const rowErr: { code?: boolean; amount?: boolean; payoutDate?: boolean } = {};
          if (!r.code) rowErr.code = true;
          if (!r.amount) rowErr.amount = true;
          if (!r.payoutDate) rowErr.payoutDate = true;
          if (Object.keys(rowErr).length > 0) nrRowErrs[r.id] = rowErr;
        });
        setNonRecurringPayRowErrors(nrRowErrs);
      }
      const firstBase = Object.values(errs).find((v) => !!v);
      const firstSchema = Object.values(schemaFieldErrs).find((v) => !!v);
      const firstNationalId = schemaIdEntryErrs.map(e => e.nationalIdCardType || e.nationalId).find(Boolean);
      setSaveError(
        firstBase ||
          firstSchema ||
          firstNationalId ||
          recurringPayMsg ||
          nonRecurringPayMsg ||
          'Please fix the highlighted fields before saving.',
      );
      return;
    }
    setFieldErrors({});
    setCountryFieldErrors({});
    setNationalIdErrors(latestNationalIdEntries.map(() => ({})));
    setRecurringPayError('');
    setRecurringPayRowErrors({});
    setNonRecurringPayError('');
    setNonRecurringPayRowErrors({});

    try {
      const reqId = requisition?.requisitionId || '';
      const fullName = `${latestFormData.firstName} ${latestFormData.lastName}`.trim();
      const today = new Date().toISOString().split('T')[0];
      const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
      const requiredDefaults = useConfidentialApi
        ? {}
        : {
            id: `cand-ctw-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
            email: latestFormData.personalEmail,
            phone: latestFormData.mobilePrimaryPhone || 'N/A',
            fullName: fullName || latestFormData.personalEmail,
            candidateId: reqId ? `CTW-${reqId}-${rand}` : `CTW-NA-${rand}`,
            applicationId: `${reqId || Date.now().toString().slice(-6)}${Date.now().toString().slice(-5)}`,
            applicationDate: today,
            requisitionOwner: requisition?.requisitionOwner || 'Unassigned',
            hiringManager: requisition?.hiringManager || 'Unassigned',
            client: requisition?.client || 'N/A',
            workLocation: requisition?.workLocation || requisition?.location || 'Unspecified',
            targetHireDate: latestFormData.hireDate || today,
            status: 'Profile Created',
            subStatus: 'Pending PreHire Validation',
            documentStatus: 'Pending',
            candidateType: 'contingent',
            isConfidential: false,
          };

      const formDataForPayload = { ...latestFormData };
      // Philippine top-level IDs are superseded by countryFields.nationalIds for all
      // requisition types; remove them from every payload.
      delete (formDataForPayload as any).pagIbigNumber;
      delete (formDataForPayload as any).philhealthNumber;
      delete (formDataForPayload as any).tinNumber;
      delete (formDataForPayload as any).sssNumber;
      if (useConfidentialApi) {
        delete (formDataForPayload as any).placeOfBirth;
        delete (formDataForPayload as any).motherMaidenFirst;
        delete (formDataForPayload as any).motherMaidenMiddle;
        delete (formDataForPayload as any).motherMaidenLast;
      }
      const countryFieldsForCreate = isMultiNationalId
        ? {
            ...latestCountryFields,
            nationalIds: latestNationalIdEntries.filter(
              (e) => e.nationalIdCardType || e.nationalId,
            ),
          }
        : latestCountryFields;
      const candidateData = {
        requisitionId: reqId,
        ...formDataForPayload,
        ...requiredDefaults,
        linkSent: false,
        linkSentDate: '',
        recurringPay: latestRecurringPay.length > 0 ? latestRecurringPay : null,
        nonRecurringPay: nonRecurringPayRef.current.length > 0 ? nonRecurringPayRef.current : null,
        documents: documents.filter(d => d.filePath).map(d => ({ name: d.name, filePath: d.filePath, fileName: d.file?.name || '' })),
        countryFields: Object.keys(countryFieldsForCreate).length > 0 ? countryFieldsForCreate : null,
      };

      const endpoint = useConfidentialApi ? '/api/confidential-candidates' : '/api/candidates';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(candidateData),
      });

      if (!res.ok) throw new Error('Failed to save candidate');

      const savedCandidate = await res.json().catch(() => null);
      await loadAssignedCandidates();
      setSaveSuccess('Candidate assigned successfully');

      if (savedCandidate?.id) {
        setEditingCandidate(savedCandidate.id);
      } else {
        resetForm();
      }

      if (onCandidateAssigned) {
        onCandidateAssigned(savedCandidate);
      }
    } catch (error) {
      console.error('Error saving candidate:', error);
      setSaveError('Failed to save candidate. Please try again.');
    }
  };

  const handleUpdateCandidate = async () => {
    if (!editingCandidate) return;
    const latestFormData = formDataRef.current;
    const latestCountryFields = countryFieldsRef.current;
    const latestNationalIdEntries = nationalIdEntriesRef.current;
    const errs = isContingentWorker ? validateContingentForm(latestFormData) : validateForm(latestFormData);
    const { fieldErrors: schemaFieldErrs, nationalIdEntryErrors: schemaIdEntryErrs } =
      isContingentWorker ? { fieldErrors: {}, nationalIdEntryErrors: [] } : validateCountryFieldsRef.current();
    const hasBaseErrs = Object.keys(errs).length > 0;
    const hasSchemaErrs = Object.keys(schemaFieldErrs).length > 0;
    const hasNationalIdErrs = schemaIdEntryErrs.some(
      (e) => e.nationalIdCardType || e.nationalId,
    );
    const latestRecurringPay = recurringPayRef.current;
    const recurringPayValid = latestRecurringPay.length > 0 && latestRecurringPay.every(r => r.code && r.amount && r.frequency);
    const recurringPayMsg = !recurringPayValid
      ? 'Base Pay Component record is mandatory to enter.'
      : '';
    const latestNonRecurringPay = nonRecurringPayRef.current;
    const nonRecurringPayMsg = latestNonRecurringPay.length > 0 && latestNonRecurringPay.some(r => !r.code || !r.amount || !r.payoutDate)
      ? 'All non-recurring pay fields are required.'
      : '';
    if (hasBaseErrs || hasSchemaErrs || hasNationalIdErrs || recurringPayMsg || nonRecurringPayMsg) {
      setFieldErrors(errs);
      setCountryFieldErrors(schemaFieldErrs);
      if (hasNationalIdErrs) setNationalIdErrors(schemaIdEntryErrs);
      if (recurringPayMsg) {
        setRecurringPayError(recurringPayMsg);
        if (latestRecurringPay.length > 0) {
          const rowErrs: Record<string, { code?: boolean; amount?: boolean; frequency?: boolean }> = {};
          latestRecurringPay.forEach(r => {
            const rowErr: { code?: boolean; amount?: boolean; frequency?: boolean } = {};
            if (!r.code) rowErr.code = true;
            if (!r.amount) rowErr.amount = true;
            if (!r.frequency) rowErr.frequency = true;
            if (Object.keys(rowErr).length > 0) rowErrs[r.id] = rowErr;
          });
          setRecurringPayRowErrors(rowErrs);
        }
      }
      if (nonRecurringPayMsg) {
        setNonRecurringPayError(nonRecurringPayMsg);
        const nrRowErrs: Record<string, { code?: boolean; amount?: boolean; payoutDate?: boolean }> = {};
        latestNonRecurringPay.forEach(r => {
          const rowErr: { code?: boolean; amount?: boolean; payoutDate?: boolean } = {};
          if (!r.code) rowErr.code = true;
          if (!r.amount) rowErr.amount = true;
          if (!r.payoutDate) rowErr.payoutDate = true;
          if (Object.keys(rowErr).length > 0) nrRowErrs[r.id] = rowErr;
        });
        setNonRecurringPayRowErrors(nrRowErrs);
      }
      const firstBase = Object.values(errs).find((v) => !!v);
      const firstSchema = Object.values(schemaFieldErrs).find((v) => !!v);
      const firstNationalId = schemaIdEntryErrs.map(e => e.nationalIdCardType || e.nationalId).find(Boolean);
      setSaveError(
        firstBase ||
          firstSchema ||
          firstNationalId ||
          recurringPayMsg ||
          nonRecurringPayMsg ||
          'Please fix the highlighted fields before saving.',
      );
      return;
    }
    setFieldErrors({});
    setCountryFieldErrors({});
    setNationalIdErrors(latestNationalIdEntries.map(() => ({})));
    setRecurringPayError('');
    setRecurringPayRowErrors({});
    setNonRecurringPayError('');
    setNonRecurringPayRowErrors({});
    try {
      const endpoint = useConfidentialApi
        ? `/api/confidential-candidates/${editingCandidate}`
        : `/api/candidates/${editingCandidate}`;
      const formDataForUpdate = { ...latestFormData };
      // Philippine top-level IDs are superseded by countryFields.nationalIds for all
      // requisition types; remove them from every payload.
      delete (formDataForUpdate as any).pagIbigNumber;
      delete (formDataForUpdate as any).philhealthNumber;
      delete (formDataForUpdate as any).tinNumber;
      delete (formDataForUpdate as any).sssNumber;
      if (useConfidentialApi) {
        delete (formDataForUpdate as any).placeOfBirth;
        delete (formDataForUpdate as any).motherMaidenFirst;
        delete (formDataForUpdate as any).motherMaidenMiddle;
        delete (formDataForUpdate as any).motherMaidenLast;
      }
      const countryFieldsForUpdate = isMultiNationalId
        ? {
            ...latestCountryFields,
            nationalIds: latestNationalIdEntries.filter(
              (e) => e.nationalIdCardType || e.nationalId,
            ),
          }
        : latestCountryFields;
      const res = await fetch(endpoint, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formDataForUpdate,
          recurringPay: latestRecurringPay.length > 0 ? latestRecurringPay : null,
          nonRecurringPay: nonRecurringPayRef.current.length > 0 ? nonRecurringPayRef.current : null,
          documents: documents.filter(d => d.filePath).map(d => ({ name: d.name, filePath: d.filePath, fileName: d.file?.name || '' })),
          countryFields: Object.keys(countryFieldsForUpdate).length > 0 ? countryFieldsForUpdate : null,
        }),
      });
      if (!res.ok) throw new Error('Failed to update');
      const updated = await res.json().catch(() => null);
      editSnapshotRef.current = null;
      await loadAssignedCandidates();
      setSaveSuccess('Candidate updated successfully');
      if (onCandidateAssigned) {
        onCandidateAssigned(updated);
      }
    } catch (error) {
      console.error('Error updating candidate:', error);
      setSaveError('Failed to update candidate.');
    }
  };

  const handlePrehireComplete = async () => {
    const targetId = editingCandidate || editCandidateId;
    if (!targetId || prehireSubmitting) return;
    const latestRecurringPay = recurringPayRef.current;
    const recurringPayValid = latestRecurringPay.length > 0 && latestRecurringPay.every(r => r.code && r.amount && r.frequency);
    const recurringPayMsg = !recurringPayValid
      ? 'Base Pay Component record is mandatory to enter.'
      : '';
    const latestNonRecurringPay = nonRecurringPayRef.current;
    const nonRecurringPayMsg = latestNonRecurringPay.length > 0 && latestNonRecurringPay.some(r => !r.code || !r.amount || !r.payoutDate)
      ? 'All non-recurring pay fields are required.'
      : '';
    if (recurringPayMsg || nonRecurringPayMsg) {
      if (recurringPayMsg) {
        setRecurringPayError(recurringPayMsg);
        if (latestRecurringPay.length > 0) {
          const rowErrs: Record<string, { code?: boolean; amount?: boolean; frequency?: boolean }> = {};
          latestRecurringPay.forEach(r => {
            const rowErr: { code?: boolean; amount?: boolean; frequency?: boolean } = {};
            if (!r.code) rowErr.code = true;
            if (!r.amount) rowErr.amount = true;
            if (!r.frequency) rowErr.frequency = true;
            if (Object.keys(rowErr).length > 0) rowErrs[r.id] = rowErr;
          });
          setRecurringPayRowErrors(rowErrs);
        }
      }
      if (nonRecurringPayMsg) {
        setNonRecurringPayError(nonRecurringPayMsg);
        const nrRowErrs: Record<string, { code?: boolean; amount?: boolean; payoutDate?: boolean }> = {};
        latestNonRecurringPay.forEach(r => {
          const rowErr: { code?: boolean; amount?: boolean; payoutDate?: boolean } = {};
          if (!r.code) rowErr.code = true;
          if (!r.amount) rowErr.amount = true;
          if (!r.payoutDate) rowErr.payoutDate = true;
          if (Object.keys(rowErr).length > 0) nrRowErrs[r.id] = rowErr;
        });
        setNonRecurringPayRowErrors(nrRowErrs);
      }
      setSaveError(recurringPayMsg || nonRecurringPayMsg || 'Please fix the highlighted fields before saving.');
      return;
    }
    setPrehireSubmitting(true);
    try {
      const endpoint = useConfidentialApi
        ? `/api/confidential-candidates/${targetId}/prehire-complete`
        : `/api/candidates/${targetId}/prehire-complete`;
      const res = await fetch(endpoint, { method: 'POST' });
      if (!res.ok) throw new Error('Failed to complete PreHire validation');
      const updated = await res.json().catch(() => null);
      setSaveSuccess(`PreHire Validation Completed${updated?.domainId ? ` — Domain ID: ${updated.domainId}` : ''}`);
      await loadAssignedCandidates();
      if (onPrehireComplete) onPrehireComplete(updated);
    } catch (error) {
      console.error('Error completing PreHire validation:', error);
      setSaveError('Failed to complete PreHire validation.');
    } finally {
      setPrehireSubmitting(false);
    }
  };

  const prehireDisabled = prehireSubmitting || (!editingCandidate && !editCandidateId);
  const readModeFooterNode = useMemo(() => {
    if (!showReadModeActions) return null;
    return (
      <>
        {onRequestEdit && (
          <IqorSecondaryButton
            onClick={onRequestEdit}
            data-testid="assign-candidate__edit-button"
            sx={{
              border: 'var(--stroke-1) solid var(--border-primary-main)',
              color: 'var(--text-primary-main)',
              '&:hover': {
                border: 'var(--stroke-1) solid var(--border-primary-main)',
                backgroundColor: 'var(--action-primary-hovered)',
              },
            }}
          >
            Edit
          </IqorSecondaryButton>
        )}
        <IqorPrimaryButton
          onClick={handlePrehireComplete}
          disabled={prehireDisabled}
          data-testid="assign-candidate__prehire-button"
        >
          PreHire Validation Complete
        </IqorPrimaryButton>
      </>
    );
  }, [showReadModeActions, onRequestEdit, prehireDisabled]);

  useEffect(() => {
    if (!onFooterSlotChange) return;
    onFooterSlotChange(readModeFooterNode);
    return () => onFooterSlotChange(null);
  }, [onFooterSlotChange, readModeFooterNode]);

  const handleEditCandidate = (candidate: AssignedCandidate) => {
    setFormData({
      firstName: candidate.firstName || '',
      middleName: candidate.middleName || '',
      lastName: candidate.lastName || '',
      secondLastName: candidate.secondLastName || '',
      salutation: candidate.salutation || '',
      suffix: candidate.suffix || '',
      gender: candidate.gender || '',
      maritalStatus: candidate.maritalStatus || '',
      dateOfBirth: candidate.dateOfBirth || '',
      countryOfBirth: candidate.countryOfBirth || '',
      nationality: candidate.nationality || '',
      primaryLanguage: candidate.primaryLanguage || '',
      secondaryLanguage: candidate.secondaryLanguage || '',
      houseNumber: candidate.houseNumber || '',
      street: candidate.street || '',
      city: candidate.city || '',
      province: candidate.province || '',
      zipCode: candidate.zipCode || '',
      mobilePrimaryPhone: candidate.mobilePrimaryPhone || '',
      secondaryPhone: candidate.secondaryPhone || '',
      personalEmail: candidate.personalEmail || '',
      emergencyContacts: (() => {
        const arr = Array.isArray((candidate as any).emergencyContacts) ? (candidate as any).emergencyContacts : [];
        const first = arr[0] ?? {
          name: (candidate as any).emergencyContactName || '',
          relationship: (candidate as any).emergencyContactRelationship || '',
          phone: (candidate as any).emergencyContactPhone || '',
          email: (candidate as any).emergencyContactEmail || '',
        };
        const second = arr[1] ?? { name: '', relationship: '', phone: '', email: '' };
        return [
          { name: first.name || '', relationship: first.relationship || '', phone: first.phone || '', email: first.email || '' },
          { name: second.name || '', relationship: second.relationship || '', phone: second.phone || '', email: second.email || '' },
        ];
      })(),
      jobReqId: candidate.jobReqId || requisition?.requisitionId || '',
      country: candidate.country || '',
      legalEntity: candidate.legalEntity || '',
      workLocation: candidate.workLocation || '',
      functionalArea: candidate.functionalArea || '',
      functionalSubArea: candidate.functionalSubArea || '',
      vertical: candidate.vertical || '',
      profitCenter: candidate.profitCenter || '',
      costCenter: candidate.costCenter || '',
      client: candidate.client || '',
      deptCode: candidate.deptCode || '',
      supervisorManager: candidate.supervisorManager || '',
      hireDate: candidate.hireDate || '',
      event: candidate.event || '',
      eventReason: candidate.eventReason || '',
      jobTitle: candidate.jobTitle || '',
      localJobTitle: candidate.localJobTitle || '',
      payGrade: candidate.payGrade || '',
      standardWeeklyHours: candidate.standardWeeklyHours || '',
      iqorFte: candidate.iqorFte || '',
      isFulltimeEmployee: candidate.isFulltimeEmployee || false,
      targetEndDate: candidate.targetEndDate || '',
      probationEndDate: candidate.probationEndDate || '',
      employeeClass: candidate.employeeClass || '',
      employeeNoticePeriod: candidate.employeeNoticePeriod || '',
      workLocation2: candidate.workLocation2 || '',
      isHybrid: candidate.isHybrid || '',
      ableOnsiteIqor: candidate.ableOnsiteIqor || '',
      byod: candidate.byod || '',
      isEmailNeeded: candidate.isEmailNeeded || false,
      competencyIndicator: candidate.competencyIndicator || '',
      trainer: candidate.trainer || '',
      trainingStartDate: candidate.trainingStartDate || '',
      trainingEndDate: candidate.trainingEndDate || '',
      nestingStartDate: candidate.nestingStartDate || '',
      nestingEndDate: candidate.nestingEndDate || '',
      originalHireDate: candidate.originalHireDate || candidate.hireDate || '',
      acquisitionDate: candidate.acquisitionDate || '',
      payGroup: candidate.payGroup || '',
      placeOfBirth: candidate.placeOfBirth || '',
      motherMaidenFirst: candidate.motherMaidenFirst || '',
      motherMaidenMiddle: candidate.motherMaidenMiddle || '',
      motherMaidenLast: candidate.motherMaidenLast || '',
      pagIbigNumber: candidate.pagIbigNumber || '',
      philhealthNumber: candidate.philhealthNumber || '',
      tinNumber: candidate.tinNumber || '',
      sssNumber: candidate.sssNumber || '',
      vendor: candidate.vendor || '',
    });
    setRecurringPay(Array.isArray(candidate.recurringPay) ? candidate.recurringPay : []);
    setNonRecurringPay(Array.isArray(candidate.nonRecurringPay) ? candidate.nonRecurringPay : []);
    setDocuments(Array.isArray(candidate.documents) ? candidate.documents.map((d: DocumentItem, i: number) => ({ id: `doc-edit-${i}`, name: d.name || '', file: null, filePath: d.filePath || '', uploading: false })) : []);
    const cf = (candidate as { countryFields?: Record<string, unknown> | null }).countryFields;
    const cfObj = cf && typeof cf === 'object' ? cf : {};
    // Phase 1 — store raw countryFields for the schema-hydration effect below.
    // We cannot reliably use isMultiNationalId here because countrySchema may not yet
    // be loaded (e.g. editCandidateId path on first render). The provisional countryFields
    // keeps flat national-ID keys for single-entry countries; the useEffect below
    // strips them and populates nationalIdEntries once the schema resolves.
    rawEditCfRef.current = cfObj;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { nationalIds: _arr, ...provisionalCf } = cfObj;
    setCountryFields(provisionalCf as CandidateFieldValues);
    setNationalIdEntries([{ nationalIdCardType: '', nationalId: '' }]);
    setNationalIdErrors([{}]);
    setCountryFieldErrors({});
    setEditingCandidate(candidate.id);
  };

  const fieldSlug = (s: string) => s.replace(/([A-Z])/g, '-$1').toLowerCase().replace(/^-/, '');

  const renderSelectField = (label: string, value: string, field: string, options: { value: string; label: string }[], tooltip?: string, opts?: { readOnly?: boolean; required?: boolean }) => {
    const placeholderText = `Select ${label}`;
    const visibleOptions = options.filter(
      (o) => o.value !== '' && o.label !== '-- Select --'
    );
    const slug = fieldSlug(field);
    const errorMsg = fieldErrors[field];
    return (
      <Box data-testid={`assign-candidate__field-${slug}`}>
        {tooltip ? (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
            <FormFieldLabel text={label} required={opts?.required} />
            <Tooltip title={tooltip} arrow>
              <Box component="img" src={InfoBorderFilledUrl} sx={{ width: 'var(--spacing-14)', height: 'var(--spacing-14)', cursor: 'help', opacity: 0.5, mb: 'var(--spacing-2)', '&:hover': { opacity: 0.8 } }} />
            </Tooltip>
          </Box>
        ) : (
          <FormFieldLabel text={label} required={opts?.required} />
        )}
        <Select
          fullWidth
          value={value}
          displayEmpty
          disabled={readOnly || opts?.readOnly}
          onChange={(e) => updateField(field, e.target.value as string)}
          sx={formSelectSx}
          IconComponent={formSelectProps.IconComponent}
          MenuProps={formSelectProps.MenuProps}
          error={!!errorMsg}
          data-testid={`assign-candidate__select-${slug}`}
          renderValue={(selected) => {
            const sel = (selected as string) ?? '';
            if (!sel) {
              return (
                <span style={{ color: 'var(--text-primary-soft)' }}>
                  {placeholderText}
                </span>
              );
            }
            const match = visibleOptions.find((o) => o.value === sel);
            return match ? match.label : sel;
          }}
        >
          {visibleOptions.map(o => (
            <MenuItem key={o.value} value={o.value} data-testid={`assign-candidate__select-${slug}-option-${o.value}`}>{o.label}</MenuItem>
          ))}
        </Select>
        {errorMsg && (
          <Box data-testid={`assign-candidate__error-${slug}`}>
            <FormFieldError message={errorMsg} />
          </Box>
        )}
      </Box>
    );
  };

  const renderTextField = (label: string, value: string, field: string, opts?: { type?: string; required?: boolean; placeholder?: string; readOnly?: boolean; phone?: boolean }) => {
    const slug = fieldSlug(field);
    const errorMsg = fieldErrors[field];
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value;
      if (opts?.phone) {
        const digits = raw.replace(/\D/g, '');
        const { digitsMax } = getPhoneRule(field as 'mobilePrimaryPhone' | 'secondaryPhone' | 'emergencyContactPhone');
        updateField(field, typeof digitsMax === 'number' ? digits.slice(0, digitsMax) : digits);
      } else {
        updateField(field, raw);
      }
    };
    const displayValue = opts?.phone ? formatPhoneDigits(value) : value;
    return (
      <Box data-testid={`assign-candidate__field-${slug}`}>
        <FormFieldLabel text={label} required={opts?.required} />
        {opts?.type === 'date' ? (
          <>
            <SingleDatePicker
              variant="input"
              size="medium"
              value={value}
              onChange={(v) => updateField(field, v)}
              disabled={readOnly || opts?.readOnly}
            />
            {errorMsg && (
              <Box data-testid={`assign-candidate__error-${slug}`}>
                <FormFieldError message={errorMsg} />
              </Box>
            )}
          </>
        ) : (
          <>
            <TextField
              fullWidth
              value={displayValue}
              onChange={handleChange}
              type={opts?.type || 'text'}
              placeholder={opts?.placeholder ?? `Enter ${label}`}
              sx={formFieldSx}
              InputProps={(readOnly || opts?.readOnly) ? { readOnly: true } : undefined}
              disabled={readOnly || opts?.readOnly}
              error={!!errorMsg}
              data-testid={`assign-candidate__input-${slug}`}
            />
            {errorMsg && (
              <Box data-testid={`assign-candidate__error-${slug}`}>
                <FormFieldError message={errorMsg} />
              </Box>
            )}
          </>
        )}
      </Box>
    );
  };

  const renderToggleField = (label: string, value: boolean, field: string, opts?: { readOnly?: boolean }) => {
    const slug = fieldSlug(field);
    return (
      <Box data-testid={`assign-candidate__field-${slug}`}>
        <FormFieldLabel text={label} />
        <Switch
          checked={value}
          onChange={(e) => updateField(field, e.target.checked)}
          sx={formSwitchSx}
          disabled={readOnly || opts?.readOnly}
          data-testid={`assign-candidate__switch-${slug}`}
        />
      </Box>
    );
  };

  const renderRadioField = (label: string, value: string, field: string, options: {value: string; label: string}[], opts?: { readOnly?: boolean }) => {
    const slug = fieldSlug(field);
    return (
      <Box data-testid={`assign-candidate__field-${slug}`}>
        <FormFieldLabel text={label} />
        <RadioGroup row value={value} onChange={(e) => updateField(field, e.target.value)} data-testid={`assign-candidate__radio-group-${slug}`}>
          {options.map(o => (
            <FormControlLabel key={o.value} value={o.value} disabled={readOnly || opts?.readOnly} control={<Radio sx={formRadioSx} disabled={readOnly || opts?.readOnly} data-testid={`assign-candidate__radio-${slug}-${o.value}`} />} label={o.label} sx={formRadioLabelSx} />
          ))}
        </RadioGroup>
      </Box>
    );
  };

  const renderBooleanRadioField = (label: string, value: boolean, field: string, opts?: { readOnly?: boolean }) => {
    const slug = fieldSlug(field);
    return (
      <Box data-testid={`assign-candidate__field-${slug}`}>
        <FormFieldLabel text={label} />
        <RadioGroup row value={value ? 'Yes' : 'No'} onChange={(e) => updateField(field, e.target.value === 'Yes')} data-testid={`assign-candidate__radio-group-${slug}`}>
          {[{ value: 'Yes', label: 'Yes' }, { value: 'No', label: 'No' }].map(o => (
            <FormControlLabel key={o.value} value={o.value} disabled={readOnly || opts?.readOnly} control={<Radio sx={formRadioSx} disabled={readOnly || opts?.readOnly} data-testid={`assign-candidate__radio-${slug}-${o.value}`} />} label={o.label} sx={formRadioLabelSx} />
          ))}
        </RadioGroup>
      </Box>
    );
  };

  const countryOptions = useMemo(() => [{ value: '', label: '-- Select --' }, ...foundationObjects.filter(fo => fo.objectType === 'country').map(fo => ({ value: fo.code, label: fo.name }))], [foundationObjects]);

  const thSx = {
    padding: 'var(--spacing-4)',
    textAlign: 'left' as const,
    color: 'var(--text-primary-hard)',
    borderBottom: 'var(--stroke-2) solid var(--text-primary-main)',
  };

  const tdSx = {
    padding: 'var(--spacing-4)',
    borderBottom: 'var(--stroke-1) solid var(--border-neutral-soft)',
    verticalAlign: 'middle' as const,
  };

  const payTableContainerSx = {
    borderRadius: 'var(--border-radius-12)',
    overflow: 'hidden',
    border: 'var(--stroke-1) solid var(--border-primary-subtle)',
    backgroundColor: 'var(--background-paper-main)',
  };

  const payTheadSx = {
    backgroundColor: 'var(--background-primary-soft)',
  };

  const payThSx = {
    padding: 'var(--spacing-12)',
    textAlign: 'left' as const,
    color: 'var(--text-primary-main)',
    lineHeight: 'var(--line-height-default)',
    borderBottom: 'none',
  };

  const payTdSx = {
    padding: 'var(--spacing-12)',
    color: 'var(--text-primary-main)',
    borderBottom: 'none',
    borderTop: 'none',
    verticalAlign: 'middle' as const,
  };

  const getPayRowBgSx = (index: number) => ({
    backgroundColor: index % 2 === 0 ? 'var(--background-neutral-subtle)' : 'var(--background-paper-main)',
  });

  const inputInTableSx = {
    '& .MuiOutlinedInput-root': {
      borderRadius: 'var(--border-radius-8)',
      border: 'var(--stroke-1) solid var(--border-primary-soft)',
      backgroundColor: 'transparent',
      height: 'var(--spacing-40)',
      '& fieldset': { border: 'none' },
      '&:hover': { borderColor: 'var(--border-primary-soft)' },
      '&.Mui-focused': { borderColor: 'var(--border-primary-soft)' },
    },
    '& .MuiInputBase-input': {
      color: 'var(--text-primary-main)',
      padding: 'var(--spacing-8) var(--spacing-12)',
    },
    '& .MuiInputBase-input::placeholder': {
      color: 'var(--text-primary-soft)',
      opacity: 1,
    },
  };

  const selectInTableSx = {
    height: 'var(--spacing-40)',
    borderRadius: 'var(--border-radius-8)',
    border: 'var(--stroke-1) solid var(--border-primary-soft)',
    backgroundColor: 'transparent',
    color: 'var(--text-primary-main)',
    '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
    '&:hover .MuiOutlinedInput-notchedOutline': { border: 'none' },
    '&.Mui-focused .MuiOutlinedInput-notchedOutline': { border: 'none' },
    '& .MuiSelect-select': {
      padding: 'var(--spacing-8) var(--spacing-12)',
      color: 'var(--text-primary-main)',
    },
  };

  const deleteIconBtnSx = {
    color: 'var(--text-error-main)',
    '&:hover': { backgroundColor: 'var(--background-error-soft)' },
  };

  const deleteIconSx = {
    display: 'inline-block',
    width: 'var(--spacing-16)',
    height: 'var(--spacing-16)',
    backgroundColor: 'var(--icon-error-main)',
    mask: `url("${DeleteBorderFilledUrl}") no-repeat center`,
    maskSize: 'contain',
    WebkitMask: `url("${DeleteBorderFilledUrl}") no-repeat center`,
    WebkitMaskSize: 'contain',
  };

  const renderReadOnlyField = (label: string, value: string, testId: string) => (
    <Box data-testid={`assign-candidate__field-${testId}`}>
      <FormFieldLabel text={label} />
      <TextField
        fullWidth
        value={value || ''}
        sx={formFieldSx}
        InputProps={{ readOnly: true }}
        disabled
        data-testid={`assign-candidate__readonly-${testId}`}
      />
    </Box>
  );

  const formatMDY = (iso: string): string => {
    if (!iso) return '';
    const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return iso;
    return `${m[2]}/${m[3]}/${m[1]}`;
  };

  const renderContingentSections = () => {
    const targetHireDate = requisition?.targetHireDate || '';
    return (
      <>
        <Paper elevation={0} data-testid="assign-candidate__section-organization" sx={{ padding: 0, boxShadow: 'none', backgroundColor: 'transparent' }}>
          <Typography className="font-style-16" sx={sectionTitleSx}>
            Organization Information
          </Typography>
          <Grid container spacing={3}>
            <Grid size={{ xs: 12, sm: 3 }}>{renderReadOnlyField('Legal Entity', formData.legalEntity || requisition?.legalEntity || '', 'legal-entity')}</Grid>
            <Grid size={{ xs: 12, sm: 3 }}>{renderReadOnlyField('Work Location', formData.workLocation || requisition?.workLocation || '', 'work-location')}</Grid>
            <Grid size={{ xs: 12, sm: 3 }}>{renderReadOnlyField('Functional Area', formData.functionalArea || requisition?.functionalArea || '', 'functional-area')}</Grid>
            <Grid size={{ xs: 12, sm: 3 }}>{renderReadOnlyField('Functional SubArea', formData.functionalSubArea || requisition?.functionalSubArea || '', 'functional-sub-area')}</Grid>
            <Grid size={{ xs: 12, sm: 3 }}>{renderReadOnlyField('Vertical', formData.vertical || requisition?.vertical || '', 'vertical')}</Grid>
            <Grid size={{ xs: 12, sm: 3 }}>{renderReadOnlyField('Profit Center', formData.profitCenter || requisition?.profitCenter || '', 'profit-center')}</Grid>
            <Grid size={{ xs: 12, sm: 3 }}>{renderReadOnlyField('Cost Center', formData.costCenter || requisition?.costCenter || '', 'cost-center')}</Grid>
          </Grid>
        </Paper>

        <Divider sx={{ borderColor: 'var(--border-neutral-soft)' }} />

        <Paper elevation={0} data-testid="assign-candidate__section-basic-information" sx={{ padding: 0, boxShadow: 'none', backgroundColor: 'transparent' }}>
          <Typography className="font-style-16" sx={{ ...sectionTitleSx, marginBottom: 'var(--spacing-24)' }}>
            Basic Information
          </Typography>
          <Grid container spacing={3}>
            <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('First Name', formData.firstName, 'firstName', { required: true })}</Grid>
            <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Middle Name', formData.middleName, 'middleName')}</Grid>
            <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Last Name', formData.lastName, 'lastName', { required: true })}</Grid>
          </Grid>
        </Paper>

        <Divider sx={{ borderColor: 'var(--border-neutral-soft)' }} />

        <Paper elevation={0} data-testid="assign-candidate__section-contact" sx={{ padding: 0, boxShadow: 'none', backgroundColor: 'transparent' }}>
          <Typography className="font-style-16" sx={sectionTitleSx}>
            Contact
          </Typography>
          <Grid container spacing={3}>
            <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Primary Mobile Phone', formData.mobilePrimaryPhone, 'mobilePrimaryPhone', { required: true, placeholder: getPhoneFormat('mobilePrimaryPhone'), phone: true })}</Grid>
            <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Personal Email', formData.personalEmail, 'personalEmail', { required: true })}</Grid>
          </Grid>
        </Paper>

        <Divider sx={{ borderColor: 'var(--border-neutral-soft)' }} />

        <Paper elevation={0} data-testid="assign-candidate__section-job" sx={{ padding: 0, boxShadow: 'none', backgroundColor: 'transparent' }}>
          <Typography className="font-style-16" sx={sectionTitleSx}>
            Job Information
          </Typography>
          <Grid container spacing={3}>
            <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Event', formData.event || 'Hire', 'event', { readOnly: true })}</Grid>
            <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Event Reason', formData.eventReason || 'NEWCW', 'eventReason', { readOnly: true })}</Grid>
            <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Job Title', formData.jobTitle || requisition?.jobTitle || '', 'jobTitle', { readOnly: true })}</Grid>
            <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Local Job Title', formData.localJobTitle || '', 'localJobTitle')}</Grid>
            <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Employee Class', formData.employeeClass || requisition?.employeeClass || '', 'employeeClass', { readOnly: true })}</Grid>
            <Grid size={{ xs: 12, sm: 3 }}>{renderRadioField('Work At Home / Work in Office', formData.workLocation2 || '', 'workLocation2', [{ value: 'WAH', label: 'WAH' }, { value: 'WIO', label: 'WIO' }])}</Grid>
            <Grid size={{ xs: 12, sm: 3 }}>{renderRadioField('Will Employee be Hybrid?', formData.isHybrid || '', 'isHybrid', [{ value: 'Yes', label: 'Yes' }, { value: 'No', label: 'No' }])}</Grid>
            <Grid size={{ xs: 12, sm: 3 }}>{renderRadioField('Able to be onsite at iQor?', formData.ableOnsiteIqor || '', 'ableOnsiteIqor', [{ value: 'Yes', label: 'Yes' }, { value: 'No', label: 'No' }])}</Grid>
            <Grid size={{ xs: 12, sm: 3 }}>{renderRadioField('BYOD', formData.byod || '', 'byod', [{ value: 'Yes', label: 'Yes' }, { value: 'No', label: 'No' }])}</Grid>
            <Grid size={{ xs: 12, sm: 3 }}>{renderBooleanRadioField('Is Email Needed?', !!formData.isEmailNeeded, 'isEmailNeeded')}</Grid>
          </Grid>
        </Paper>

        <Divider sx={{ borderColor: 'var(--border-neutral-soft)' }} />

        <Paper elevation={0} data-testid="assign-candidate__section-employment-dates" sx={{ padding: 0, boxShadow: 'none', backgroundColor: 'transparent' }}>
          <Typography className="font-style-16" sx={sectionTitleSx}>
            Employment Dates
          </Typography>
          <Grid container spacing={3}>
            <Grid size={{ xs: 12, sm: 3 }}>
              <Box data-testid="assign-candidate__field-target-hire-date">
                <FormFieldLabel text="Target Hire Date" />
                <SingleDatePicker
                  variant="input"
                  size="medium"
                  value={targetHireDate || ''}
                  onChange={() => {}}
                  disabled
                />
              </Box>
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Hire Date', formData.hireDate || '', 'hireDate', { type: 'date', required: true })}</Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              {(() => {
                const errorMsg = fieldErrors.vendor;
                return (
                  <Box data-testid="assign-candidate__field-vendor">
                    <FormFieldLabel text="Vendor" required />
                    <Autocomplete
                      disabled={readOnly}
                      options={BGC_VENDORS as readonly string[]}
                      value={formData.vendor || null}
                      onChange={(_, newValue) => updateField('vendor', (newValue ?? '') as string)}
                      isOptionEqualToValue={(option, value) => option === value}
                      fullWidth
                      sx={formAutocompleteSx}
                      slotProps={formAutocompleteSlotProps}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          placeholder="Select Vendor"
                          error={!!errorMsg}
                          inputProps={{ ...params.inputProps, 'data-testid': 'assign-candidate__input-vendor' }}
                        />
                      )}
                      data-testid="assign-candidate__autocomplete-vendor"
                    />
                    {errorMsg && (
                      <Box data-testid="assign-candidate__error-vendor">
                        <FormFieldError message={errorMsg} />
                      </Box>
                    )}
                  </Box>
                );
              })()}
            </Grid>
          </Grid>
        </Paper>
      </>
    );
  };

  return (
    <>
      <Box data-testid="assign-candidate__root" sx={useEditLayout ? {
        flex: 1,
        minHeight: 0,
        overflow: 'auto',
        display: 'flex',
        flexDirection: 'column',
        px: 'var(--spacing-40)',
        py: 'var(--spacing-24)',
        '&::-webkit-scrollbar': { width: 'var(--spacing-4)', backgroundColor: 'transparent' },
        '&::-webkit-scrollbar-track': { backgroundColor: 'transparent', border: 'none' },
        '&::-webkit-scrollbar-thumb': { backgroundColor: 'var(--background-primary-soft)', borderRadius: 'var(--border-radius-4)', border: 'none' },
        scrollbarWidth: 'thin',
        scrollbarColor: 'var(--background-primary-soft) transparent',
      } : undefined}>
        {!useEditLayout && (
          <>
            {/* canonical-button-exception: text-style breadcrumb back link with leading icon;
                no chrome by design. Aligned to canonical tokens: no uppercase, no shadow. */}
            <IqorSecondaryButton
              data-testid="assign-candidate__back-button"
              onClick={onClose}
              sx={{
                color: 'var(--text-primary-main)',
                border: 'none',
                marginBottom: 'var(--spacing-8)',
                padding: 'var(--spacing-2) var(--spacing-4)',
                '&:hover': { border: 'none', backgroundColor: 'var(--background-neutral-soft)' },
              }}
            >
              <Box
                component="span"
                sx={{
                  display: 'inline-block',
                  width: 'var(--spacing-20)',
                  height: 'var(--spacing-20)',
                  minWidth: 'var(--spacing-20)',
                  minHeight: 'var(--spacing-20)',
                  flexShrink: 0,
                  backgroundColor: 'var(--background-primary-main)',
                  mask: `url("${ArrowBackFilledUrl}") no-repeat center`,
                  maskSize: 'contain',
                  WebkitMask: `url("${ArrowBackFilledUrl}") no-repeat center`,
                  WebkitMaskSize: 'contain',
                }}
              />
              <Box component="span" sx={{ ml: 'var(--spacing-4)' }}>{editCandidateId ? 'Back to Candidates' : 'Back to Requisitions'}</Box>
            </IqorSecondaryButton>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)', marginBottom: 'var(--spacing-8)' }}>
              <Box
                component="span"
                sx={{
                  display: 'inline-block',
                  width: 'var(--spacing-24)',
                  height: 'var(--spacing-24)',
                  minWidth: 'var(--spacing-24)',
                  minHeight: 'var(--spacing-24)',
                  flexShrink: 0,
                  backgroundColor: 'var(--background-primary-main)',
                  mask: `url("${AddEmployeeFilledUrl}") no-repeat center`,
                  maskSize: 'contain',
                  WebkitMask: `url("${AddEmployeeFilledUrl}") no-repeat center`,
                  WebkitMaskSize: 'contain',
                }}
              />
              <Typography className="font-style-18" sx={{ color: 'var(--text-primary-main)' }}>
                Assign Candidate
              </Typography>
              <Chip className="font-style-8"
                label={requisition?.requisitionId || ''}
                size="small"
                sx={{
                  backgroundColor: 'var(--background-neutral-soft)',
                  color: 'var(--text-neutral-main)',
                  height: "var(--spacing-24)",
                  marginLeft: 'auto',
                }}
                data-testid="assign-candidate__chip-requisition-id"
              />
            </Box>
          </>
        )}

        <Box sx={{ padding: 'var(--spacing-4) 0', pt: 'var(--spacing-16)' }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-32)' }}>
            {screenMode === 'create' && !editCandidateId && (
              <Box data-testid="assign-candidate__ai-assistant-card">
                <Box sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 'var(--spacing-12)',
                  padding: 'var(--spacing-16)',
                  borderRadius: 'var(--border-radius-16)',
                  background: 'linear-gradient(135deg, var(--background-extended-blue-subtle) 0%, var(--background-extended-red-subtle) 100%)',
                }}>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--spacing-12)' }}>
                    <Box
                      component="span"
                      sx={{
                        flexShrink: 0,
                        width: 'var(--spacing-24)',
                        height: 'var(--spacing-24)',
                        background: 'linear-gradient(135deg, var(--icon-extended-blue-main) 0%, var(--icon-extended-red-main) 100%)',
                        mask: `url("${AIFilledUrl}") no-repeat center`,
                        maskSize: 'contain',
                        WebkitMask: `url("${AIFilledUrl}") no-repeat center`,
                        WebkitMaskSize: 'contain',
                      }}
                    />
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)', flexWrap: 'wrap' }}>
                      <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)' }}>AI Assistant</Typography>
                      <Typography className="font-style-11" sx={{ color: 'var(--text-primary-main)' }}>•</Typography>
                      <Typography className="font-style-11" sx={{ color: 'var(--text-primary-main)' }}>
                        Upload a CV and AI will pre-fill the form for you.
                      </Typography>
                    </Box>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-12)', flexWrap: 'wrap' }}>
                    <input
                      data-testid="assign-candidate__ai-cv-file-input"
                      ref={aiCvInputRef}
                      type="file"
                      accept=".pdf,.txt,.doc,.docx,.png,.jpg,.jpeg"
                      style={{ display: 'none' }}
                      onChange={handleAiCvUpload}
                    />
                    {/* canonical-button-exception: AI accent buttons inside the AI-themed blue→red gradient panel */}
                    <Button
                      data-testid="assign-candidate__ai-upload-cv-button"
                      className="font-style-9"
                      variant="contained"
                      size="small"
                      disableElevation
                      onClick={() => aiCvInputRef.current?.click()}
                      disabled={aiParsing !== null}
                      startIcon={aiParsing === 'cv' ? <CircularProgress size={14} sx={{ color: 'var(--icon-secondary-main)' }} /> : (
                        <Box
                          component="span"
                          sx={{
                            width: 'var(--spacing-20)',
                            height: 'var(--spacing-20)',
                            backgroundColor: 'var(--icon-secondary-main)',
                            mask: `url("${UploadBorderFilledUrl}") no-repeat center`,
                            maskSize: 'contain',
                            WebkitMask: `url("${UploadBorderFilledUrl}") no-repeat center`,
                            WebkitMaskSize: 'contain',
                          }}
                        />
                      )}
                      sx={{
                        flex: '1 1 100%',
                        minWidth: 0,
                        height: 'var(--spacing-40)',
                        backgroundColor: 'var(--background-secondary-subtle)',
                        border: 'var(--stroke-1) solid var(--border-secondary-main)',
                        color: 'var(--text-secondary-hard)',
                        px: 'var(--spacing-16)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        textTransform: 'none',
                        borderRadius: 'var(--border-radius-pill)',
                        '&:hover': { backgroundColor: 'var(--background-secondary-soft)' },
                        '&.Mui-disabled': { color: 'var(--text-secondary-hard)', opacity: 0.6 },
                      }}
                    >
                      {aiParsing === 'cv' ? 'Analyzing CV…' : aiCvFileName ? `CV: ${aiCvFileName}` : 'Upload CV'}
                    </Button>
                  </Box>
                </Box>
                <Typography
                  className="font-style-9"
                  data-testid="assign-candidate__ai-disclaimer"
                  sx={{ mt: 'var(--spacing-8)', color: 'var(--text-primary-soft)' }}
                >
                  AI-generated content is reviewed to ensure alignment with iQor communication standards and values, including professionalism, inclusivity, compliance, and protection of sensitive information.
                </Typography>
                {aiError && (
                  <Alert severity="error" sx={{ mt: 'var(--spacing-8)' }} onClose={() => setAiError('')} data-testid="assign-candidate__ai-error">
                    {aiError}
                  </Alert>
                )}
                {aiSummary && (
                  <Box sx={{
                    padding: 'var(--spacing-12) var(--spacing-14)',
                    mt: 'var(--spacing-8)',
                    background: 'var(--background-paper-main)',
                    border: 'var(--stroke-1) solid var(--border-success-soft)',
                    borderRadius: 'var(--border-radius-8)',
                    borderLeft: 'var(--stroke-3) solid var(--border-success-main)',
                  }} data-testid="assign-candidate__ai-summary">
                    <Typography className="font-style-6" sx={{ color: 'var(--text-success-hard)', mb: 'var(--spacing-4)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Profile Summary
                    </Typography>
                    <Typography className="font-style-7" sx={{ color: 'var(--text-primary-main)', lineHeight: 1.5 }}>
                      {aiSummary}
                    </Typography>
                  </Box>
                )}
              </Box>
            )}

            {showRequisitionPicker ? (
              /* Generic Add Candidate (from Talent Pipeline header): keep the form as simple as possible. */
              <>
                <Paper elevation={0} data-testid="assign-candidate__section-simple-personal" sx={{ padding: 0, boxShadow: 'none', backgroundColor: 'transparent' }}>
                  <Typography className="font-style-16" sx={sectionTitleSx}>
                    Personal Information
                  </Typography>
                  <Grid container spacing={3}>
                    <Grid size={{ xs: 12, sm: 6 }}>{renderTextField('First Name', formData.firstName, 'firstName', { required: true })}</Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>{renderTextField('Last Name', formData.lastName, 'lastName', { required: true })}</Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>{renderTextField('Email', formData.personalEmail, 'personalEmail', { required: true })}</Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>{renderTextField('Phone', formData.mobilePrimaryPhone, 'mobilePrimaryPhone', { placeholder: getPhoneFormat('mobilePrimaryPhone'), phone: true })}</Grid>
                  </Grid>
                </Paper>

                <Divider sx={{ borderColor: 'var(--border-neutral-soft)' }} />

                <Paper elevation={0} data-testid="assign-candidate__section-requisition-picker" sx={{ padding: 0, boxShadow: 'none', backgroundColor: 'transparent' }}>
                  <Typography className="font-style-16" sx={sectionTitleSx}>
                    Requisition & Assignment
                  </Typography>
                  <Grid container spacing={3}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      {(() => {
                        const reqOptions = reqSearchOptions.map((r) => ({
                          value: r.requisitionId,
                          label: `${r.requisitionId} · ${r.jobTitle || 'Untitled'}`,
                        }));
                        const errorMsg = fieldErrors.jobReqId;
                        return (
                          <Box data-testid="assign-candidate__field-job-req-id">
                            <FormFieldLabel text="Requisition" required />
                            <Autocomplete
                              options={reqOptions}
                              value={reqOptions.find((o) => o.value === formData.jobReqId) ?? null}
                              onChange={(_, newValue) => updateField('jobReqId', newValue?.value ?? '')}
                              isOptionEqualToValue={(option, value) => option.value === value.value}
                              fullWidth
                              sx={formAutocompleteSx}
                              slotProps={formAutocompleteSlotProps}
                              renderInput={(params) => (
                                <TextField
                                  {...params}
                                  placeholder="Search Requisition"
                                  error={!!errorMsg}
                                  inputProps={{ ...params.inputProps, 'data-testid': 'assign-candidate__input-job-req-id' }}
                                />
                              )}
                            />
                            {errorMsg && (
                              <Box data-testid="assign-candidate__error-job-req-id">
                                <FormFieldError message={errorMsg} />
                              </Box>
                            )}
                          </Box>
                        );
                      })()}
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>{renderReadOnlyField('Requisition Owner', requisition?.requisitionOwner || '', 'simple-requisition-owner')}</Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>{renderReadOnlyField('Job Title', requisition?.jobTitle || '', 'simple-job-title')}</Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>{renderReadOnlyField('Hiring Manager', requisition?.hiringManager || '', 'simple-hiring-manager')}</Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>{renderTextField('Target Hire Date', formData.hireDate || '', 'hireDate', { type: 'date', placeholder: 'MM/DD/YYYY' })}</Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>{renderReadOnlyField('Country', requisition?.country || '', 'simple-country')}</Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>{renderReadOnlyField('Work Location', requisition?.workLocation || requisition?.location || '', 'simple-work-location')}</Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>{renderReadOnlyField('Profit Center Client', requisition?.client || requisition?.profitCenter || '', 'simple-profit-center-client')}</Grid>
                  </Grid>
                </Paper>
              </>
            ) : isContingentWorker ? renderContingentSections() : (
            <>
              <Paper elevation={0} data-testid="assign-candidate__section-personal-data" sx={{ padding: 0, boxShadow: 'none', backgroundColor: 'transparent' }}>
                <Typography className="font-style-16" sx={{ ...sectionTitleSx, marginBottom: 'var(--spacing-24)' }}>
                  {useConfidentialApi ? 'Basic Information' : 'Personal Data Information'}
                </Typography>
                {useConfidentialApi ? (
                  <Grid container spacing={3}>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('First Name', formData.firstName, 'firstName', { required: true })}</Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Middle Name', formData.middleName, 'middleName')}</Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Last Name', formData.lastName, 'lastName', { required: true })}</Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderSelectField('Salutation', formData.salutation, 'salutation', SALUTATION_OPTIONS)}</Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Second Last Name', formData.secondLastName, 'secondLastName')}</Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderSelectField('Suffix', formData.suffix, 'suffix', SUFFIX_OPTIONS)}</Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderSelectField('Gender', formData.gender, 'gender', GENDER_OPTIONS, undefined, { required: true })}</Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderSelectField('Marital Status', formData.maritalStatus, 'maritalStatus', MARITAL_STATUS_OPTIONS, undefined, { required: true })}</Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Date of Birth', formData.dateOfBirth, 'dateOfBirth', { type: 'date', required: true, placeholder: 'MM/DD/YYYY' })}</Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderSelectField('Country of Birth', formData.countryOfBirth, 'countryOfBirth', countryOptions, undefined, { required: true })}</Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderSelectField('Nationality', formData.nationality, 'nationality', countryOptions, undefined, { required: true })}</Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Primary Language', formData.primaryLanguage, 'primaryLanguage')}</Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Secondary Language', formData.secondaryLanguage, 'secondaryLanguage')}</Grid>
                  </Grid>
                ) : (
                  <Grid container spacing={3}>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderSelectField('Salutation', formData.salutation, 'salutation', SALUTATION_OPTIONS)}</Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('First Name', formData.firstName, 'firstName', { required: true })}</Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Middle Name', formData.middleName, 'middleName')}</Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Last Name', formData.lastName, 'lastName', { required: true })}</Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Second Last Name', formData.secondLastName, 'secondLastName')}</Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderSelectField('Suffix', formData.suffix, 'suffix', SUFFIX_OPTIONS)}</Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderSelectField('Gender', formData.gender, 'gender', GENDER_OPTIONS, undefined, { required: true })}</Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderSelectField('Marital Status', formData.maritalStatus, 'maritalStatus', MARITAL_STATUS_OPTIONS, undefined, { required: true })}</Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Date of Birth', formData.dateOfBirth, 'dateOfBirth', { type: 'date', required: true })}</Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderSelectField('Country of Birth', formData.countryOfBirth, 'countryOfBirth', countryOptions, undefined, { required: true })}</Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderSelectField('Nationality', formData.nationality, 'nationality', countryOptions, undefined, { required: true })}</Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Primary Language', formData.primaryLanguage, 'primaryLanguage')}</Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Secondary Language', formData.secondaryLanguage, 'secondaryLanguage')}</Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Place of Birth (City/Town)', formData.placeOfBirth || '', 'placeOfBirth')}</Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderTextField("Mother's Maiden First Name", formData.motherMaidenFirst || '', 'motherMaidenFirst')}</Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderTextField("Mother's Maiden Middle Name", formData.motherMaidenMiddle || '', 'motherMaidenMiddle')}</Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>{renderTextField("Mother's Maiden Last Name", formData.motherMaidenLast || '', 'motherMaidenLast')}</Grid>
                  </Grid>
                )}
              </Paper>

              {countrySchema?.sections.additionalInfo ? (
                <>
                  <Divider sx={{ borderColor: "var(--border-neutral-soft)" }} />
                  <CandidateFieldSection
                    sectionKey="additionalInfo"
                    schema={countrySchema}
                    values={countryFields}
                    errors={countryFieldErrors}
                    onChange={updateCountryField}
                    titleOverride="Additional Information"
                    disabled={readOnly}
                  />
                </>
              ) : null}

              {countrySchema?.sections.nationalIds ? (
                <>
                  <Divider sx={{ borderColor: "var(--border-neutral-soft)" }} />
                  {isMultiNationalId ? (
                    <MultiNationalIdSection
                      entries={nationalIdEntries}
                      nationalIdTypes={countrySchema.nationalIdTypes}
                      onChange={(entries) => {
                        setNationalIdEntries(entries);
                        nationalIdEntriesRef.current = entries;
                        setNationalIdErrors(entries.map(() => ({})));
                      }}
                      errors={nationalIdErrors}
                      disabled={readOnly}
                    />
                  ) : (
                    <CandidateFieldSection
                      sectionKey="nationalIds"
                      schema={countrySchema}
                      values={countryFields}
                      errors={countryFieldErrors}
                      onChange={updateCountryField}
                      titleOverride="National IDs"
                      disabled={readOnly}
                    />
                  )}
                </>
              ) : null}

              {countrySchema?.sections.address ? (
                <>
                  <Divider sx={{ borderColor: "var(--border-neutral-soft)" }} />
                  <CandidateFieldSection
                    sectionKey="address"
                    schema={countrySchema}
                    values={countryFields}
                    errors={countryFieldErrors}
                    onChange={updateCountryField}
                    titleOverride="Address Information"
                    disabled={readOnly}
                  />
                </>
              ) : null}

              <Divider sx={{ borderColor: "var(--border-neutral-soft)" }} />

              <Paper elevation={0} data-testid="assign-candidate__section-contact" sx={{ padding: 0, boxShadow: 'none', backgroundColor: 'transparent' }}>
                <Typography className="font-style-16" sx={sectionTitleSx} data-testid="assign-candidate__section-title-contact">
                  Contact
                </Typography>
                <Grid container spacing={3}>
                  <Grid size={{ xs: 12, sm: 3 }} data-testid="assign-candidate__contact-mobile-primary-phone">
                    {renderTextField('Primary Mobile Phone', formData.mobilePrimaryPhone, 'mobilePrimaryPhone', { required: true, placeholder: getPhoneFormat('mobilePrimaryPhone'), phone: true })}
                  </Grid>
                  <Grid size={{ xs: 12, sm: 3 }} data-testid="assign-candidate__contact-secondary-phone">
                    {renderTextField('Secondary Phone', formData.secondaryPhone, 'secondaryPhone', { placeholder: getPhoneFormat('secondaryPhone'), phone: true })}
                  </Grid>
                  <Grid size={{ xs: 12, sm: 3 }} data-testid="assign-candidate__contact-personal-email">
                    {renderTextField('Personal Email Address', formData.personalEmail, 'personalEmail', { required: true })}
                  </Grid>
                </Grid>
              </Paper>

              <Divider sx={{ borderColor: "var(--border-neutral-soft)" }} />

              <Paper elevation={0} data-testid="assign-candidate__section-emergency-contact" sx={{ padding: 0, boxShadow: 'none', backgroundColor: 'transparent' }}>
                <Typography className="font-style-16" sx={sectionTitleSx}>
                  Emergency Contact
                </Typography>
                {[0, 1].map((idx) => {
                  const contact = formData.emergencyContacts[idx] ?? { name: '', relationship: '', phone: '', email: '' };
                  const n = idx + 1;
                  const phoneFormat = getPhoneFormat('emergencyContactPhone');
                  const { digitsMax } = getPhoneRule('emergencyContactPhone');
                  const nameErr = idx === 0 ? fieldErrors.emergencyContact0Name : undefined;
                  const relErr = idx === 0 ? fieldErrors.emergencyContact0Relationship : undefined;
                  const phoneErr = idx === 0 ? fieldErrors.emergencyContact0Phone : undefined;
                  const emailErr = idx === 0 ? fieldErrors.emergencyContact0Email : undefined;
                  return (
                    <Box key={idx} sx={{ mt: idx === 0 ? 0 : 'var(--spacing-12)' }}>
                      <Typography className="font-style-14" sx={{ color: 'var(--text-primary-soft)', mb: 'var(--spacing-8)' }}>
                        {`Emergency Contact ${n}`}
                      </Typography>
                      <Grid container spacing={3}>
                        <Grid size={{ xs: 12, sm: 3 }}>
                          <Box data-testid={`assign-candidate__field-emergency-contact-${n}-name`}>
                            <FormFieldLabel text="Contact Name" required={idx === 0} />
                            <TextField
                              fullWidth
                              value={contact.name}
                              onChange={(e) => updateEmergencyContact(idx, 'name', e.target.value)}
                              placeholder="Enter Contact Name"
                              sx={formFieldSx}
                              disabled={readOnly}
                              error={!!nameErr}
                              data-testid={`assign-candidate__input-emergency-contact-${n}-name`}
                            />
                            {nameErr && (
                              <Box data-testid={`assign-candidate__error-emergency-contact-${n}-name`}>
                                <FormFieldError message={nameErr} />
                              </Box>
                            )}
                          </Box>
                        </Grid>
                        <Grid size={{ xs: 12, sm: 3 }}>
                          <Box data-testid={`assign-candidate__field-emergency-contact-${n}-relationship`}>
                            <FormFieldLabel text="Relationship" required={idx === 0} />
                            <Select
                              fullWidth
                              value={contact.relationship}
                              displayEmpty
                              disabled={readOnly}
                              onChange={(e) => updateEmergencyContact(idx, 'relationship', e.target.value as string)}
                              sx={formSelectSx}
                              IconComponent={formSelectProps.IconComponent}
                              MenuProps={formSelectProps.MenuProps}
                              error={!!relErr}
                              data-testid={`assign-candidate__select-emergency-contact-${n}-relationship`}
                              renderValue={(selected) => {
                                const sel = (selected as string) ?? '';
                                if (!sel) return <span style={{ color: 'var(--text-primary-soft)' }}>Select Relationship</span>;
                                const match = RELATIONSHIP_OPTIONS.find((o) => o.value === sel);
                                return match ? match.label : sel;
                              }}
                            >
                              {RELATIONSHIP_OPTIONS.filter((o) => o.value !== '' && o.label !== '-- Select --').map((o) => (
                                <MenuItem key={o.value} value={o.value} data-testid={`assign-candidate__select-emergency-contact-${n}-relationship-option-${o.value}`}>{o.label}</MenuItem>
                              ))}
                            </Select>
                            {relErr && (
                              <Box data-testid={`assign-candidate__error-emergency-contact-${n}-relationship`}>
                                <FormFieldError message={relErr} />
                              </Box>
                            )}
                          </Box>
                        </Grid>
                        <Grid size={{ xs: 12, sm: 3 }}>
                          <Box data-testid={`assign-candidate__field-emergency-contact-${n}-phone`}>
                            <FormFieldLabel text="Phone" required={idx === 0} />
                            <TextField
                              fullWidth
                              value={formatPhoneDigits(contact.phone)}
                              onChange={(e) => {
                                const digits = e.target.value.replace(/\D/g, '');
                                updateEmergencyContact(idx, 'phone', typeof digitsMax === 'number' ? digits.slice(0, digitsMax) : digits);
                              }}
                              placeholder={phoneFormat}
                              sx={formFieldSx}
                              disabled={readOnly}
                              error={!!phoneErr}
                              data-testid={`assign-candidate__input-emergency-contact-${n}-phone`}
                            />
                            {phoneErr && (
                              <Box data-testid={`assign-candidate__error-emergency-contact-${n}-phone`}>
                                <FormFieldError message={phoneErr} />
                              </Box>
                            )}
                          </Box>
                        </Grid>
                        <Grid size={{ xs: 12, sm: 3 }}>
                          <Box data-testid={`assign-candidate__field-emergency-contact-${n}-email`}>
                            <FormFieldLabel text="Email" required={false} />
                            <TextField
                              fullWidth
                              value={contact.email}
                              onChange={(e) => updateEmergencyContact(idx, 'email', e.target.value)}
                              placeholder="Enter Email"
                              sx={formFieldSx}
                              disabled={readOnly}
                              error={!!emailErr}
                              data-testid={`assign-candidate__input-emergency-contact-${n}-email`}
                            />
                            {emailErr && (
                              <Box data-testid={`assign-candidate__error-emergency-contact-${n}-email`}>
                                <FormFieldError message={emailErr} />
                              </Box>
                            )}
                          </Box>
                        </Grid>
                      </Grid>
                    </Box>
                  );
                })}
              </Paper>

              <Divider sx={{ borderColor: "var(--border-neutral-soft)" }} />

              <Paper elevation={0} data-testid="assign-candidate__section-organization" sx={{ padding: 0, boxShadow: 'none', backgroundColor: 'transparent' }}>
                <Typography className="font-style-16" sx={sectionTitleSx}>
                  Organization Information
                </Typography>
                <Grid container spacing={3}>
                  <Grid size={{ xs: 12, sm: 3 }}>{renderReadOnlyField('Legal Entity', formData.legalEntity || requisition?.legalEntity || '', 'legal-entity')}</Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>{renderReadOnlyField('Work Location', formData.workLocation || requisition?.workLocation || '', 'work-location')}</Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>{renderReadOnlyField('Functional Area', formData.functionalArea || requisition?.functionalArea || '', 'functional-area')}</Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>{renderReadOnlyField('Functional SubArea', formData.functionalSubArea || requisition?.functionalSubArea || '', 'functional-sub-area')}</Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>{renderReadOnlyField('Vertical', formData.vertical || requisition?.vertical || '', 'vertical')}</Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>{renderReadOnlyField('Profit Center', formData.profitCenter || requisition?.profitCenter || '', 'profit-center')}</Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>{renderReadOnlyField('Cost Center', formData.costCenter || requisition?.costCenter || '', 'cost-center')}</Grid>
                </Grid>
              </Paper>

              <Divider sx={{ borderColor: "var(--border-neutral-soft)" }} />

              <Paper elevation={0} data-testid="assign-candidate__section-job" sx={{ padding: 0, boxShadow: 'none', backgroundColor: 'transparent' }}>
                <Typography className="font-style-16" sx={sectionTitleSx}>
                  Job Information
                </Typography>
                <Grid container spacing={3}>
                  <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Target Hire Date', formData.hireDate || '', 'hireDate', { type: 'date', required: true })}</Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Event', formData.event || '', 'event', { readOnly: true })}</Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Event Reason', formData.eventReason || '', 'eventReason', { readOnly: true })}</Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Job Title', formData.jobTitle || '', 'jobTitle', { readOnly: true })}</Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Local Job Title', formData.localJobTitle || '', 'localJobTitle')}</Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Standard Weekly Work Hours', formData.standardWeeklyHours || '', 'standardWeeklyHours', { type: 'number', readOnly: true })}</Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('iQor FTE', formData.iqorFte || '', 'iqorFte', { type: 'number', readOnly: true })}</Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>
                    <Box data-testid="assign-candidate__field-is-fulltime-employee">
                      <FormFieldLabel text="Is Fulltime Employee?" />
                      <RadioGroup row value={formData.isFulltimeEmployee ? 'true' : 'false'} onChange={(e) => updateField('isFulltimeEmployee', e.target.value === 'true')} data-testid="assign-candidate__radio-group-is-fulltime-employee">
                        <FormControlLabel value="true" disabled={readOnly} control={<Radio sx={formRadioSx} disabled={readOnly} data-testid="assign-candidate__radio-is-fulltime-employee-true" />} label="Yes" sx={formRadioLabelSx} />
                        <FormControlLabel value="false" disabled={readOnly} control={<Radio sx={formRadioSx} disabled={readOnly} data-testid="assign-candidate__radio-is-fulltime-employee-false" />} label="No" sx={formRadioLabelSx} />
                      </RadioGroup>
                    </Box>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Target End Date', formData.targetEndDate || '', 'targetEndDate', { type: 'date' })}</Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Probationary Period End Date', formData.probationEndDate || '', 'probationEndDate', { type: 'date' })}</Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Employee Class', formData.employeeClass || '', 'employeeClass', { readOnly: true })}</Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>{renderRadioField('Employee Notice Period', formData.employeeNoticePeriod || '', 'employeeNoticePeriod', [{ value: 'Yes', label: 'Yes' }, { value: 'No', label: 'No' }])}</Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>{renderRadioField('Work At Home / Work in Office', formData.workLocation2 || '', 'workLocation2', [{ value: 'WAH', label: 'WAH' }, { value: 'WIO', label: 'WIO' }])}</Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>{renderRadioField('Will Employee be Hybrid?', formData.isHybrid || '', 'isHybrid', [{ value: 'Yes', label: 'Yes' }, { value: 'No', label: 'No' }], { readOnly: formData.workLocation2 === 'WIO' })}</Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>{renderRadioField('Able to be onsite at iQor?', formData.ableOnsiteIqor || '', 'ableOnsiteIqor', [{ value: 'Yes', label: 'Yes' }, { value: 'No', label: 'No' }], { readOnly: formData.workLocation2 === 'WIO' })}</Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>{renderRadioField('BYOD', formData.byod || '', 'byod', [{ value: 'Yes', label: 'Yes' }, { value: 'No', label: 'No' }])}</Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>{renderBooleanRadioField('Is Email Needed?', !!formData.isEmailNeeded, 'isEmailNeeded')}</Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Competency Indicator', formData.competencyIndicator || '', 'competencyIndicator', { readOnly: true })}</Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>
                    <Box data-testid="assign-candidate__field-trainer">
                      <FormFieldLabel text="Trainer" />
                      <Autocomplete
                        freeSolo
                        disabled={readOnly}
                        options={trainerOptions}
                        value={formData.trainer ? formData.trainer : null}
                        onChange={(_, newValue) => updateField('trainer', (newValue ?? '') as string)}
                        onInputChange={(_, newInput, reason) => {
                          if (reason === 'input') updateField('trainer', newInput);
                          if (reason === 'clear') updateField('trainer', '');
                        }}
                        isOptionEqualToValue={(option, value) => option === value}
                        fullWidth
                        sx={formAutocompleteSx}
                        slotProps={formAutocompleteSlotProps}
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            placeholder="Enter Trainer"
                            inputProps={{ ...params.inputProps, 'data-testid': 'assign-candidate__input-trainer' }}
                          />
                        )}
                      />
                    </Box>
                  </Grid>
                </Grid>
              </Paper>

              <Paper elevation={0} data-testid="assign-candidate__section-employment-dates" sx={{ padding: 0, boxShadow: 'none', backgroundColor: 'transparent' }}>
                <Typography className="font-style-16" sx={sectionTitleSx}>
                  Employment Dates
                </Typography>
                <Grid container spacing={3}>
                  <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Original Hire Date', formData.originalHireDate || '', 'originalHireDate', { type: 'date', readOnly: true })}</Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>{renderTextField('Acquisition Date', formData.acquisitionDate || '', 'acquisitionDate', { type: 'date' })}</Grid>
                </Grid>
              </Paper>

              <Divider sx={{ borderColor: "var(--border-neutral-soft)" }} />

              <Paper elevation={0} data-testid="assign-candidate__section-compensation" sx={{ padding: 0, boxShadow: 'none', backgroundColor: 'transparent' }}>
                <Typography className="font-style-16" sx={sectionTitleSx}>
                  Compensation Information
                </Typography>
                <Grid container spacing={3}>
                </Grid>

                <Box sx={{ mt: 'var(--spacing-20)' }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-12)' }}>
                    <FormFieldLabel text="Recurring Pay" required />
                    <IqorSecondaryButton
                      size="small"
                      startIcon={<AddIcon />}
                      onClick={() => setRecurringPay(prev => [...prev, { id: `rp-${Date.now()}`, code: '', amount: '', frequency: '' }])}
                      disabled={readOnly}
                      sx={{ border: 'var(--stroke-1) solid var(--border-primary-soft)', backgroundColor: 'transparent', ...(readOnly ? { display: 'none' } : {}) }}
                      data-testid="assign-candidate__add-recurring-pay-button"
                    >
                      Add Recurring Pay
                    </IqorSecondaryButton>
                  </Box>
                  {recurringPayError && (
                    <Typography
                      className="font-style-10"
                      data-testid="assign-candidate__recurring-pay-error"
                      sx={{ color: 'var(--text-error-main)', mb: 'var(--spacing-8)' }}
                    >
                      {recurringPayError}
                    </Typography>
                  )}
                  {recurringPay.length === 0 ? (
                    <Box
                      data-testid="assign-candidate__recurring-pay-empty-state"
                      sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        textAlign: 'center',
                        gap: 'var(--spacing-8)',
                        padding: 'var(--spacing-40) var(--spacing-24)',
                        backgroundColor: 'var(--background-paper-subtle)',
                        borderRadius: 'var(--border-radius-12)',
                      }}
                    >
                      <Box
                        component="span"
                        sx={{
                          display: 'inline-block',
                          width: 'var(--spacing-48)',
                          height: 'var(--spacing-48)',
                          backgroundColor: 'var(--icon-primary-subtle)',
                          mask: `url("${ReceiptBorderFilledUrl}") no-repeat center`,
                          maskSize: 'contain',
                          WebkitMask: `url("${ReceiptBorderFilledUrl}") no-repeat center`,
                          WebkitMaskSize: 'contain',
                        }}
                      />
                      <Typography
                        className="font-style-11"
                        sx={{ color: 'var(--text-primary-soft)' }}
                        data-testid="assign-candidate__recurring-pay-empty-state-message"
                      >
                        No recurring pay items added.
                      </Typography>
                    </Box>
                  ) : (
                    <Box sx={payTableContainerSx}>
                      <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse' }}>
                        <Box component="thead" sx={payTheadSx}>
                          <Box component="tr">
                            <Box component="th" className="font-style-10" sx={{ ...payThSx, width: 'var(--spacing-40)' }}>#</Box>
                            <Box component="th" className="font-style-10" sx={payThSx}>Pay Component Code <Box component="span" sx={{ color: 'var(--text-error-main)' }}>*</Box></Box>
                            <Box component="th" className="font-style-10" sx={payThSx}>Amount <Box component="span" sx={{ color: 'var(--text-error-main)' }}>*</Box></Box>
                            <Box component="th" className="font-style-10" sx={payThSx}>Frequency <Box component="span" sx={{ color: 'var(--text-error-main)' }}>*</Box></Box>
                            <Box component="th" sx={{ ...payThSx, width: 'var(--spacing-48)' }}></Box>
                          </Box>
                        </Box>
                        <Box component="tbody">
                          {recurringPay.map((item, index) => {
                            const catalogItem = catalogByCode.get(item.code);
                            const currency = rowCurrency(item.code);
                            const symbol = getCurrencySymbol(currency);
                            const canRemove = catalogItem ? catalogItem.removable !== false : true;
                            return (
                            <Box component="tr" key={item.id} data-testid={`assign-candidate__recurring-pay-row-${item.id}`} sx={getPayRowBgSx(index)}>
                              <Box component="td" sx={{ ...payTdSx, color: 'var(--text-neutral-main)' }}>{index + 1}</Box>
                              <Box component="td" sx={payTdSx}>
                                <Select
                                  size="small"
                                  value={item.code}
                                  displayEmpty
                                  fullWidth
                                  disabled={readOnly}
                                  sx={{
                                    ...selectInTableSx,
                                    ...(recurringPayRowErrors[item.id]?.code ? { border: 'var(--stroke-1) solid var(--text-error-main)' } : {}),
                                  }}
                                  onChange={(e) => {
                                    const code = e.target.value as string;
                                    const c = catalogByCode.get(code);
                                    const freq = c?.frequencyName || c?.frequencyCode || '';
                                    setRecurringPay(prev => prev.map(r => r.id === item.id ? { ...r, code, frequency: freq } : r));
                                    if (code) {
                                      const cur = recurringPayRowErrors;
                                      if (cur[item.id]?.code || (freq && cur[item.id]?.frequency)) {
                                        const rowErr = { ...cur[item.id] };
                                        delete rowErr.code;
                                        if (freq) delete rowErr.frequency;
                                        const next = { ...cur };
                                        if (Object.keys(rowErr).length === 0) delete next[item.id];
                                        else next[item.id] = rowErr;
                                        setRecurringPayRowErrors(next);
                                        if (Object.keys(next).length === 0) setRecurringPayError('');
                                      } else if (Object.keys(cur).length === 0) {
                                        setRecurringPayError('');
                                      }
                                    }
                                  }}
                                  data-testid={`assign-candidate__recurring-pay-code-${item.id}`}
                                  renderValue={(selected) => {
                                    const sel = (selected as string) ?? '';
                                    if (!sel) return <span style={{ color: 'var(--text-primary-soft)' }}>Select pay component</span>;
                                    const c = catalogByCode.get(sel);
                                    return c ? `${c.name} (${c.code})` : sel;
                                  }}
                                >
                                  <MenuItem value="" disabled data-testid={`assign-candidate__recurring-pay-code-${item.id}-option-empty`}>Select pay component</MenuItem>
                                  {recurringCatalog.map((p) => (
                                    <MenuItem key={p.code} value={p.code} data-testid={`assign-candidate__recurring-pay-code-${item.id}-option-${p.code}`}>
                                      {p.name} ({p.code})
                                    </MenuItem>
                                  ))}
                                </Select>
                              </Box>
                              <Box component="td" sx={payTdSx}>
                                <TextField
                                  size="small"
                                  value={item.amount}
                                  onChange={(e) => {
                                    const v = e.target.value;
                                    if (v === '' || isMoneyInput(v)) {
                                      setRecurringPay(prev => prev.map(r => r.id === item.id ? { ...r, amount: v } : r));
                                      if (v) {
                                        const cur = recurringPayRowErrors;
                                        if (cur[item.id]?.amount) {
                                          const rowErr = { ...cur[item.id] };
                                          delete rowErr.amount;
                                          const next = { ...cur };
                                          if (Object.keys(rowErr).length === 0) delete next[item.id];
                                          else next[item.id] = rowErr;
                                          setRecurringPayRowErrors(next);
                                          if (Object.keys(next).length === 0) setRecurringPayError('');
                                        } else if (Object.keys(cur).length === 0) {
                                          setRecurringPayError('');
                                        }
                                      }
                                    }
                                  }}
                                  placeholder="0.00"
                                  variant="outlined"
                                  fullWidth
                                  sx={{
                                    ...inputInTableSx,
                                    ...(recurringPayRowErrors[item.id]?.amount ? {
                                      '& .MuiOutlinedInput-root': {
                                        ...inputInTableSx['& .MuiOutlinedInput-root'],
                                        border: 'var(--stroke-1) solid var(--text-error-main)',
                                      },
                                    } : {}),
                                  }}
                                  inputProps={{ inputMode: 'decimal', 'data-testid': `assign-candidate__recurring-pay-amount-${item.id}` }}
                                  InputProps={symbol ? { startAdornment: <InputAdornment position="start" data-testid={`assign-candidate__recurring-pay-currency-${item.id}`}>{symbol}</InputAdornment> } : undefined}
                                />
                              </Box>
                              <Box component="td" sx={payTdSx}>
                                <TextField
                                  size="small"
                                  value={item.frequency}
                                  variant="outlined"
                                  fullWidth
                                  sx={{
                                    ...inputInTableSx,
                                    ...(recurringPayRowErrors[item.id]?.frequency ? {
                                      '& .MuiOutlinedInput-root': {
                                        ...inputInTableSx['& .MuiOutlinedInput-root'],
                                        border: 'var(--stroke-1) solid var(--text-error-main)',
                                      },
                                    } : {}),
                                  }}
                                  InputProps={{ readOnly: true }}
                                  inputProps={{ 'data-testid': `assign-candidate__recurring-pay-frequency-${item.id}` }}
                                  placeholder="—"
                                />
                              </Box>
                              <Box component="td" sx={{ ...payTdSx, textAlign: 'center' }}>
                                {!readOnly && (
                                  canRemove ? (
                                    <IconButton size="small" onClick={() => setRecurringPay(prev => prev.filter(r => r.id !== item.id))} sx={deleteIconBtnSx} data-testid={`assign-candidate__recurring-pay-delete-${item.id}`}>
                                      <Box sx={deleteIconSx} />
                                    </IconButton>
                                  ) : (
                                    <Tooltip arrow title="This pay component is required and cannot be removed">
                                      <span>
                                        <IconButton size="small" disabled sx={{ ...deleteIconBtnSx, color: "var(--icon-disabled)" }} data-testid={`assign-candidate__recurring-pay-delete-${item.id}-disabled`}>
                                          <Box sx={{ ...deleteIconSx, backgroundColor: "var(--icon-disabled)" }} />
                                        </IconButton>
                                      </span>
                                    </Tooltip>
                                  )
                                )}
                              </Box>
                            </Box>
                            );
                          })}
                        </Box>
                      </Box>
                    </Box>
                  )}
                </Box>

                <Box sx={{ mt: 'var(--spacing-20)' }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-12)' }}>
                    <FormFieldLabel text="Non-Recurring Pay" />
                    <IqorSecondaryButton
                      size="small"
                      startIcon={<AddIcon />}
                      onClick={() => setNonRecurringPay(prev => [...prev, { id: `nrp-${Date.now()}`, code: '', amount: '', payoutDate: '' }])}
                      disabled={readOnly}
                      sx={{ border: 'var(--stroke-1) solid var(--border-primary-soft)', backgroundColor: 'transparent', ...(readOnly ? { display: 'none' } : {}) }}
                      data-testid="assign-candidate__add-non-recurring-pay-button"
                    >
                      Add Non-Recurring Pay
                    </IqorSecondaryButton>
                  </Box>
                  {nonRecurringPayError && (
                    <Typography
                      className="font-style-10"
                      data-testid="assign-candidate__non-recurring-pay-error"
                      sx={{ color: 'var(--text-error-main)', mb: 'var(--spacing-8)' }}
                    >
                      {nonRecurringPayError}
                    </Typography>
                  )}
                  {nonRecurringPay.length === 0 ? (
                    <Box
                      data-testid="assign-candidate__non-recurring-pay-empty-state"
                      sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        textAlign: 'center',
                        gap: 'var(--spacing-8)',
                        padding: 'var(--spacing-40) var(--spacing-24)',
                        backgroundColor: 'var(--background-paper-subtle)',
                        borderRadius: 'var(--border-radius-12)',
                      }}
                    >
                      <Box
                        component="span"
                        sx={{
                          display: 'inline-block',
                          width: 'var(--spacing-48)',
                          height: 'var(--spacing-48)',
                          backgroundColor: 'var(--icon-primary-subtle)',
                          mask: `url("${ReceiptBorderFilledUrl}") no-repeat center`,
                          maskSize: 'contain',
                          WebkitMask: `url("${ReceiptBorderFilledUrl}") no-repeat center`,
                          WebkitMaskSize: 'contain',
                        }}
                      />
                      <Typography
                        className="font-style-11"
                        sx={{ color: 'var(--text-primary-soft)' }}
                        data-testid="assign-candidate__non-recurring-pay-empty-state-message"
                      >
                        No non-recurring pay items added.
                      </Typography>
                    </Box>
                  ) : (
                    <Box sx={payTableContainerSx}>
                      <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse' }}>
                        <Box component="thead" sx={payTheadSx}>
                          <Box component="tr">
                            <Box component="th" className="font-style-10" sx={{ ...payThSx, width: 'var(--spacing-40)' }}>#</Box>
                            <Box component="th" className="font-style-10" sx={payThSx}>Pay Component Code <Box component="span" sx={{ color: 'var(--text-error-main)' }}>*</Box></Box>
                            <Box component="th" className="font-style-10" sx={payThSx}>Amount <Box component="span" sx={{ color: 'var(--text-error-main)' }}>*</Box></Box>
                            <Box component="th" className="font-style-10" sx={payThSx}>Payout Date <Box component="span" sx={{ color: 'var(--text-error-main)' }}>*</Box></Box>
                            <Box component="th" sx={{ ...payThSx, width: 'var(--spacing-48)' }}></Box>
                          </Box>
                        </Box>
                        <Box component="tbody">
                          {nonRecurringPay.map((item, index) => {
                            const catalogItem = catalogByCode.get(item.code);
                            const currency = rowCurrency(item.code);
                            const symbol = getCurrencySymbol(currency);
                            const canRemove = catalogItem ? catalogItem.removable !== false : true;
                            return (
                            <Box component="tr" key={item.id} data-testid={`assign-candidate__non-recurring-pay-row-${item.id}`} sx={getPayRowBgSx(index)}>
                              <Box component="td" sx={{ ...payTdSx, color: 'var(--text-neutral-main)' }}>{index + 1}</Box>
                              <Box component="td" sx={payTdSx}>
                                <Select
                                  size="small"
                                  value={item.code}
                                  displayEmpty
                                  fullWidth
                                  disabled={readOnly}
                                  sx={{
                                    ...selectInTableSx,
                                    ...(nonRecurringPayRowErrors[item.id]?.code ? { border: 'var(--stroke-1) solid var(--text-error-main)' } : {}),
                                  }}
                                  onChange={(e) => {
                                    const code = e.target.value as string;
                                    setNonRecurringPay(prev => prev.map(r => r.id === item.id ? { ...r, code } : r));
                                    if (code) {
                                      const cur = nonRecurringPayRowErrors;
                                      if (cur[item.id]?.code) {
                                        const rowErr = { ...cur[item.id] };
                                        delete rowErr.code;
                                        const next = { ...cur };
                                        if (Object.keys(rowErr).length === 0) delete next[item.id];
                                        else next[item.id] = rowErr;
                                        setNonRecurringPayRowErrors(next);
                                        if (Object.keys(next).length === 0) setNonRecurringPayError('');
                                      }
                                    }
                                  }}
                                  data-testid={`assign-candidate__non-recurring-pay-code-${item.id}`}
                                  renderValue={(selected) => {
                                    const sel = (selected as string) ?? '';
                                    if (!sel) return <span style={{ color: 'var(--text-primary-soft)' }}>Select pay component</span>;
                                    const c = catalogByCode.get(sel);
                                    return c ? `${c.name} (${c.code})` : sel;
                                  }}
                                >
                                  <MenuItem value="" disabled data-testid={`assign-candidate__non-recurring-pay-code-${item.id}-option-empty`}>Select pay component</MenuItem>
                                  {nonRecurringCatalog.map((p) => (
                                    <MenuItem key={p.code} value={p.code} data-testid={`assign-candidate__non-recurring-pay-code-${item.id}-option-${p.code}`}>
                                      {p.name} ({p.code})
                                    </MenuItem>
                                  ))}
                                </Select>
                              </Box>
                              <Box component="td" sx={payTdSx}>
                                <TextField
                                  size="small"
                                  value={item.amount}
                                  onChange={(e) => {
                                    const v = e.target.value;
                                    if (v === '' || isMoneyInput(v)) {
                                      setNonRecurringPay(prev => prev.map(r => r.id === item.id ? { ...r, amount: v } : r));
                                      if (v) {
                                        const cur = nonRecurringPayRowErrors;
                                        if (cur[item.id]?.amount) {
                                          const rowErr = { ...cur[item.id] };
                                          delete rowErr.amount;
                                          const next = { ...cur };
                                          if (Object.keys(rowErr).length === 0) delete next[item.id];
                                          else next[item.id] = rowErr;
                                          setNonRecurringPayRowErrors(next);
                                          if (Object.keys(next).length === 0) setNonRecurringPayError('');
                                        }
                                      }
                                    }
                                  }}
                                  placeholder="0.00"
                                  variant="outlined"
                                  fullWidth
                                  disabled={readOnly}
                                  sx={{
                                    ...inputInTableSx,
                                    ...(nonRecurringPayRowErrors[item.id]?.amount ? {
                                      '& .MuiOutlinedInput-root': {
                                        ...inputInTableSx['& .MuiOutlinedInput-root'],
                                        border: 'var(--stroke-1) solid var(--text-error-main)',
                                      },
                                    } : {}),
                                  }}
                                  inputProps={{ inputMode: 'decimal', 'data-testid': `assign-candidate__non-recurring-pay-amount-${item.id}` }}
                                  InputProps={symbol ? { startAdornment: <InputAdornment position="start" data-testid={`assign-candidate__non-recurring-pay-currency-${item.id}`}>{symbol}</InputAdornment> } : undefined}
                                />
                              </Box>
                              <Box component="td" sx={payTdSx}>
                                <SingleDatePicker
                                  variant="input"
                                  size="small"
                                  value={item.payoutDate}
                                  onChange={(v) => {
                                    setNonRecurringPay(prev => prev.map(r => r.id === item.id ? { ...r, payoutDate: v } : r));
                                    if (v) {
                                      const cur = nonRecurringPayRowErrors;
                                      if (cur[item.id]?.payoutDate) {
                                        const rowErr = { ...cur[item.id] };
                                        delete rowErr.payoutDate;
                                        const next = { ...cur };
                                        if (Object.keys(rowErr).length === 0) delete next[item.id];
                                        else next[item.id] = rowErr;
                                        setNonRecurringPayRowErrors(next);
                                        if (Object.keys(next).length === 0) setNonRecurringPayError('');
                                      }
                                    }
                                  }}
                                  disabled={readOnly}
                                  error={!!nonRecurringPayRowErrors[item.id]?.payoutDate}
                                />
                              </Box>
                              <Box component="td" sx={{ ...payTdSx, textAlign: 'center' }}>
                                {!readOnly && (
                                  canRemove ? (
                                    <IconButton size="small" onClick={() => {
                                      const next = nonRecurringPay.filter(r => r.id !== item.id);
                                      setNonRecurringPay(next);
                                      setNonRecurringPayRowErrors(prev => {
                                        const updated = { ...prev };
                                        delete updated[item.id];
                                        return updated;
                                      });
                                      if (next.length === 0 || Object.keys(nonRecurringPayRowErrors).filter(k => k !== item.id).length === 0) {
                                        setNonRecurringPayError('');
                                      }
                                    }} sx={deleteIconBtnSx} data-testid={`assign-candidate__non-recurring-pay-delete-${item.id}`}>
                                      <Box sx={deleteIconSx} />
                                    </IconButton>
                                  ) : (
                                    <Tooltip arrow title="This pay component is required and cannot be removed">
                                      <span>
                                        <IconButton size="small" disabled sx={{ ...deleteIconBtnSx, color: "var(--icon-disabled)" }} data-testid={`assign-candidate__non-recurring-pay-delete-${item.id}-disabled`}>
                                          <Box sx={{ ...deleteIconSx, backgroundColor: "var(--icon-disabled)" }} />
                                        </IconButton>
                                      </span>
                                    </Tooltip>
                                  )
                                )}
                              </Box>
                            </Box>
                            );
                          })}
                        </Box>
                      </Box>
                    </Box>
                  )}
                </Box>
              </Paper>

              <Divider sx={{ borderColor: "var(--border-neutral-soft)" }} />

              <Paper elevation={0} data-testid="assign-candidate__section-upload-attachments" sx={{ padding: 0, boxShadow: 'none', backgroundColor: 'transparent' }}>
                <Typography className="font-style-16" sx={sectionTitleSx}>
                  Upload Attachments
                </Typography>
                <>
                      {!readOnly && (
                      <Box
                        data-testid="assign-candidate__upload-dropzone"
                        onDragOver={(e) => { e.preventDefault(); setIsDocDragOver(true); }}
                        onDragLeave={() => setIsDocDragOver(false)}
                        onDrop={(e) => { e.preventDefault(); setIsDocDragOver(false); if (e.dataTransfer.files) handleDocFiles(e.dataTransfer.files); }}
                        onClick={() => {
                          const el = document.getElementById('assign-candidate-doc-upload-input') as HTMLInputElement | null;
                          el?.click();
                        }}
                        sx={{
                          border: 'var(--stroke-1) dashed var(--border-secondary-main)',
                          borderRadius: 'var(--border-radius-8)',
                          backgroundColor: isDocDragOver
                            ? 'var(--background-secondary-soft)'
                            : 'var(--background-secondary-subtle)',
                          padding: 'var(--spacing-24)',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          textAlign: 'center',
                          cursor: 'pointer',
                          transition: 'background-color 0.15s ease, border-color 0.15s ease',
                        }}
                      >
                        <input
                          id="assign-candidate-doc-upload-input"
                          data-testid="assign-candidate__upload-file-input"
                          type="file"
                          accept={DOC_ACCEPT_ATTR}
                          multiple
                          hidden
                          onChange={(e) => {
                            if (e.target.files) handleDocFiles(e.target.files);
                            e.target.value = '';
                          }}
                        />
                        <Box
                          component="span"
                          aria-hidden
                          sx={{
                            width: "var(--spacing-40)",
                            height: "var(--spacing-40)",
                            mb: 'var(--spacing-8)',
                            display: 'block',
                            backgroundColor: 'var(--icon-secondary-main)',
                            mask: `url("${UploadBorderFilledUrl}") no-repeat center`,
                            maskSize: 'contain',
                            WebkitMask: `url("${UploadBorderFilledUrl}") no-repeat center`,
                            WebkitMaskSize: 'contain',
                          }}
                        />
                        <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-12)' }}>
                          Drag & drop or click to upload
                        </Typography>
                        <Typography className="font-style-7" sx={{ color: 'var(--text-primary-soft)' }}>
                          PDF, DOC, DOCX, JPG, or PNG only. File size limit 20mb.
                        </Typography>
                      </Box>
                      )}
                      {docUploadError && (
                        <Typography data-testid="assign-candidate__upload-error" className="font-style-5" sx={{ mt: 'var(--spacing-8)', color: 'var(--text-error-main)' }}>
                          {docUploadError}
                        </Typography>
                      )}
                      {documents.length > 0 && (
                        <Box
                          data-testid="assign-candidate__documents-list"
                          sx={{
                            mt: 'var(--spacing-16)',
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: 'var(--spacing-12)',
                          }}
                        >
                          {documents.map((doc) => {
                            const fileName = doc.file?.name || doc.name || doc.filePath.split('/').pop() || '';
                            const ext = fileName.split('.').pop()?.toLowerCase() || '';
                            const isPdf = ext === 'pdf';
                            const fileIconUrl = isPdf ? PDFBorderFilledUrl : AttachFileFilledUrl;
                            return (
                              <Box
                                key={doc.id}
                                data-testid={`assign-candidate__document-item-${doc.id}`}
                                sx={{
                                  width: 'var(--spacing-160)',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  border: 'var(--stroke-1) solid var(--border-neutral-soft)',
                                  borderRadius: 'var(--border-radius-8)',
                                  overflow: 'hidden',
                                  backgroundColor: 'var(--background-paper-main)',
                                }}
                              >
                                <Box
                                  sx={{
                                    backgroundColor: 'var(--background-neutral-subtle)',
                                    height: 'var(--spacing-112)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                  }}
                                >
                                  <Box
                                    aria-hidden
                                    sx={{
                                      width: 'var(--spacing-48)',
                                      height: 'var(--spacing-48)',
                                      backgroundColor: isPdf ? 'var(--icon-neutral-main)' : 'var(--icon-primary-main)',
                                      mask: `url("${fileIconUrl}") no-repeat center`,
                                      maskSize: 'contain',
                                      WebkitMask: `url("${fileIconUrl}") no-repeat center`,
                                      WebkitMaskSize: 'contain',
                                    }}
                                  />
                                </Box>
                                <Box
                                  sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 'var(--spacing-8)',
                                    padding: 'var(--spacing-8) var(--spacing-10)',
                                    borderTop: 'var(--stroke-1) solid var(--border-neutral-soft)',
                                    backgroundColor: 'var(--background-paper-main)',
                                  }}
                                >
                                  <Box
                                    aria-hidden
                                    sx={{
                                      width: 'var(--spacing-16)',
                                      height: 'var(--spacing-16)',
                                      flexShrink: 0,
                                      backgroundColor: isPdf ? 'var(--icon-neutral-main)' : 'var(--icon-primary-main)',
                                      mask: `url("${fileIconUrl}") no-repeat center`,
                                      maskSize: 'contain',
                                      WebkitMask: `url("${fileIconUrl}") no-repeat center`,
                                      WebkitMaskSize: 'contain',
                                    }}
                                  />
                                  <Tooltip title={fileName} arrow placement="top">
                                    <Typography
                                      className="font-style-7"
                                      sx={{
                                        flex: 1,
                                        minWidth: 0,
                                        color: 'var(--text-primary-main)',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                      }}
                                    >
                                      {fileName}
                                    </Typography>
                                  </Tooltip>
                                  {!readOnly && (
                                    <IconButton
                                      size="small"
                                      onClick={() => setDocuments(prev => prev.filter(d => d.id !== doc.id))}
                                      sx={deleteIconBtnSx}
                                      data-testid={`assign-candidate__document-delete-${doc.id}`}
                                    >
                                      <Box sx={deleteIconSx} />
                                    </IconButton>
                                  )}
                                </Box>
                              </Box>
                            );
                          })}
                        </Box>
                      )}
                    </>
              </Paper>
            </>
            )}
            </Box>
        </Box>

        {!useEditLayout && (
          <Box
            sx={{
              padding: 'var(--spacing-16) 0',
              borderTop: 'var(--stroke-1) solid var(--border-neutral-soft)',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 'var(--spacing-8)',
              marginTop: 'var(--spacing-16)',
            }}
          >
            <IqorSecondaryButton data-testid="assign-candidate__footer-back-button" onClick={onCancel ?? onClose}>Cancel</IqorSecondaryButton>
            {editingCandidate && (
              /* canonical-button-exception: orange-themed cancel-edit affordance to differentiate
                 from generic Back; aligned to canonical tokens (pill border-radius-98, no
                 uppercase, no shadow). */
              <IqorSecondaryButton
                data-testid="assign-candidate__cancel-edit-button"
                onClick={() => { setEditingCandidate(null); resetForm(); }}
                sx={{
                  color: 'var(--text-extended-orange-hard)',
                  border: 'var(--stroke-1) solid var(--border-extended-orange-soft)',
                  '&:hover': { border: 'var(--stroke-1) solid var(--border-extended-orange-soft)', backgroundColor: 'var(--background-extended-orange-subtle)' },
                }}
              >
                Cancel Edit
              </IqorSecondaryButton>
            )}
            <IqorPrimaryButton data-testid="assign-candidate__submit-button" onClick={editingCandidate ? handleUpdateCandidate : handleSaveCandidate}>
              {editingCandidate ? 'Update Candidate' : 'Save & Assign Candidate'}
            </IqorPrimaryButton>
          </Box>
        )}
      </Box>

      <Snackbar data-testid="assign-candidate__save-success-snackbar" open={!!saveSuccess} autoHideDuration={3000} onClose={() => setSaveSuccess('')} anchorOrigin={{ vertical: 'top', horizontal: 'right' }}>
        <Alert data-testid="assign-candidate__save-success-alert" severity="success" sx={{ width: '100%' }}>{saveSuccess}</Alert>
      </Snackbar>

      <Snackbar data-testid="assign-candidate__save-error-snackbar" open={!!saveError} autoHideDuration={3000} onClose={() => setSaveError('')} anchorOrigin={{ vertical: 'top', horizontal: 'right' }}>
        <Alert data-testid="assign-candidate__save-error-alert" severity="error" sx={{ width: '100%' }}>{saveError}</Alert>
      </Snackbar>
    </>
  );
}
