import { useState, useEffect, useRef, useMemo, Fragment } from "react";
import {
  Box,
  Typography,
  TextField,
  InputAdornment,
  Paper,
  Checkbox,
  IconButton,
  Chip,
  MenuItem,
  Select,
  Menu,
  FormControlLabel,
  FormControl,
  InputLabel,
  Grid,
  Snackbar,
  Alert,
  Tooltip,
  Badge,
  Divider,
  Autocomplete,
  Tabs,
  Tab,
  CircularProgress,
  Collapse,
  TablePagination,
  Drawer,
} from "@mui/material";
import { IqorCheckbox } from "@/components/IqorCheckbox";
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import SingleDatePicker from '@/components/SingleDatePicker';
import CloudUploadOutlinedIcon from '@mui/icons-material/CloudUploadOutlined';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import OfferCalculatorModal from './OfferCalculatorModal';
import { DataTable, DataTableColumn } from "../../../components/DataTable";
import { useLookup } from "@/hooks/useLookup";
import {
  Candidate,
  CandidateStatus,
  SubStatus,
  DocumentStatus,
  SalaryData,
  AGENT_SUBSTATUS_MAP,
  EXEMPT_SUBSTATUS_MAP,
} from "../../../types/candidate";
import { CandidateStorage } from "../../../services/candidateStorage";
import { OfferLetterStorage } from "../../../services/offerLetterStorage";
import { candidateBriefService } from "../../../services/candidateBriefService";
import { VerbalOfferPreviewModal } from "./VerbalOfferPreviewModal";
import { CreateLegalOfferModal } from "./CreateLegalOfferModal";
import { CandidateDetailView } from "./CandidateDetailView";
import { CandidateDetailPanel, CandidateInfoBar } from "./CandidateDetailPanel";
import { CandidatePortal } from "./CandidatePortal";
import { CandidatePrehirePage } from "./CandidatePrehirePage";
import { OfferTemplate } from "../../../types/offerLetter";
import { RecruiterAssistant } from "../../../components/RecruiterAssistant";
import { RequisitionWidget } from "../../../components/RequisitionWidget";
import {
  RequisitionsFilterWidget,
  applyRequisitionsFilters,
  countActiveFilters,
  createDefaultFilters,
  type RequisitionsFilterValues,
} from "../../../components/RequisitionsFilterWidget";
import { IqorModal, IqorPrimaryButton, IqorSecondaryButton, IqorDangerButton } from '@/components/iqorDialog';
import { FormSelectIconComponent, formSelectProps } from '@/styles/shared';
import AddEmployeeFilledUrl from '@/assets/icons/AddEmployeeFilled.svg?url';
import AdminBorderFilledUrl from '@/assets/icons/AdminBorderFilled.svg?url';
import FilterListFilledUrl from '@/assets/icons/FilterListFilled.svg?url';
import ApprovalBorderFilledUrl from '@/assets/icons/ApprovalBorderFilled.svg?url';
import DeleteFilledUrl from '@/assets/icons/DeleteFilled.svg?url';
import DirectorySearchBorderFilledUrl from '@/assets/icons/DirectorySearchBorderFilled.svg?url';
import ListViewBorderFilledUrl from '@/assets/icons/ListViewBorderFilled.svg?url';
import DownloadBorderFilledUrl from '@/assets/icons/DownloadBorderFilled.svg?url';
import NewBorderFilledUrl from '@/assets/icons/NewBorderFilled.svg?url';
import SearchBorderFilledUrl from '@/assets/icons/SearchBorderFilled.svg?url';
import ChevronRightBorderFilledUrl from '@/assets/icons/ChevronRightBorderFilled.svg?url';
import ExpandVerticalBorderFilledUrl from '@/assets/icons/ExpandVerticalBorderFilled.svg?url';
import CollapseVerticalBorderFilledUrl from '@/assets/icons/CollapseVerticalBorderFilled.svg?url';
import OrgChartBorderFilledUrl from '@/assets/icons/OrgChartBorderFilled.svg?url';
import GenerateLetterBorderFilledUrl from '@/assets/icons/GenerateLetterBorderFilled.svg?url';
import ReportingBorderFilledUrl from '@/assets/icons/ReportingBorderFilled.svg?url';
import PerformanceBorderFilledUrl from '@/assets/icons/PerformanceBorderFilled.svg?url';
import CareerBorderFilledUrl from '@/assets/icons/CareerBorderFilled.svg?url';
import RequisitionExemptSalariedBorderFilledUrl from '@/assets/icons/RequisitionExemptSalariedBorderFilled.svg?url';
import RequisitionAgentHourlyBorderFilledUrl from '@/assets/icons/RequisitionAgentHourlyBorderFilled.svg?url';
import { exportCandidatesToCSV } from '@/utils/candidateExport';
import { SortOrder } from '../../../components/DataTable';
import { FloatingActionBar } from '@/components/FloatingActionBar';

/**
 * PreHire Validation Complete bucketing.
 *
 * The backend sets candidate.status to "PreHire Validation Completed" when
 * the PreHire validation step is finished (see server/lib/prehire.ts), but
 * "PreHire Validation Completed" is not a Talent Pipeline column status —
 * the columns are "PreHire Validation" and "Ready for Hire". Without this
 * helper such candidates would silently disappear from every pipeline column.
 *
 * Bucket the completed status under "Ready for Hire" everywhere we group,
 * count, or color candidates by pipeline column status. The underlying
 * candidate.status value is NOT mutated.
 */
const getPipelineBucketStatus = (
  candidate: { status?: string | null } | null | undefined,
): string => {
  if (!candidate) return '';
  if (candidate.status === 'PreHire Validation Completed') {
    return 'Ready for Hire';
  }
  // The terminal hired state is stored as either "New Hire" or the literal
  // "Hired". Both map to the single "New Hire" pipeline column (the stepper's
  // "Hired" card keys on status "New Hire"); without this a candidate whose
  // status is "Hired" silently drops out of the stepper sum, making the
  // per-requisition candidate badge exceed the summed stepper cards.
  if (candidate.status === 'Hired') {
    return 'New Hire';
  }
  return String(candidate.status || '');
};

interface StatusCard {
  label: string;
  icon: string;
  status: CandidateStatus;
  bgColor: string;
  textColor: string;
  isRequired: boolean;
  isDark?: boolean;
}

const statusCards: StatusCard[] = [
  {
    label: "Apply / Prescreening",
    icon: "AddEmployeeFilled",
    status: "Prescreening",
    bgColor: "var(--background-neutral-subtle)",
    textColor: "var(--text-primary-hard)",
    isRequired: true,
  },
  {
    label: "Preoffer Documents",
    icon: "DirectorySearchBorderFilled",
    status: "Preoffer Docs",
    bgColor: "var(--background-neutral-soft)",
    textColor: "var(--text-primary-hard)",
    isRequired: false,
  },
  {
    label: "Verbal Offer",
    icon: "OrgChartBorderFilled",
    status: "Verbal Offer",
    bgColor: "var(--background-neutral-subtle)",
    textColor: "var(--text-primary-hard)",
    isRequired: false,
  },
  {
    label: "Offer (Legal)",
    icon: "ApprovalBorderFilled",
    status: "Offer (Legal)",
    bgColor: "var(--background-neutral-soft)",
    textColor: "var(--text-primary-hard)",
    isRequired: true,
  },
  {
    label: "PreOnboarding",
    icon: "GenerateLetterBorderFilled",
    status: "PreOnboarding",
    bgColor: "var(--background-neutral-subtle)",
    textColor: "var(--text-primary-hard)",
    isRequired: true,
  },
  {
    label: "Background Check",
    icon: "AdminBorderFilled",
    status: "Background Check",
    bgColor: "var(--background-neutral-soft)",
    textColor: "var(--text-primary-hard)",
    isRequired: true,
  },
  {
    label: "Prehire Validation",
    icon: "ReportingBorderFilled",
    status: "PreHire Validation",
    bgColor: "var(--background-neutral-subtle)",
    textColor: "var(--text-primary-hard)",
    isRequired: true,
  },
  {
    label: "Ready for Hire",
    icon: "PerformanceBorderFilled",
    status: "Ready for Hire",
    bgColor: "var(--background-neutral-soft)",
    textColor: "var(--text-primary-hard)",
    isRequired: true,
  },
  {
    label: "Hired",
    icon: "CareerBorderFilled",
    status: "New Hire",
    bgColor: "var(--background-neutral-subtle)",
    textColor: "var(--text-primary-hard)",
    isRequired: true,
  },
  {
    label: "Rejected / Withdraw",
    icon: "DeleteFilled",
    status: "Rejected / Withdraw",
    bgColor: "var(--background-error-subtle)",
    textColor: "var(--background-error-main)",
    isRequired: true,
  },
];


const prescreeningActions = [
  "Update Interview Details",
  "Forward to Preoffer Documents",
  "Forward to Verbal Offer",
  "Forward to Offer (Legal)",
  "Disposition/Reject",
  "Email candidate",
  "Add Notes",
  "Forward to another Requisition",
];

const preofferDocsActions = [
  "Email Candidate",
  "Request Documents",
  "Forward to Verbal Offer",
  "Forward to Offer (Legal)",
  "Disposition/Reject",
  "Add Notes",
  "Forward to another Requisition",
];

const verbalOfferActions = [
  "Generate Verbal Offer (Salary Calculator)",
  "Rejected Offer",
  "Disposition/Reject",
  "Forward to Offer (Legal)",
  "Forward to another Requisition",
  "Email Candidate",
  "Add Notes",
];

const offerLegalActions = [
  "Create Legal Offer",
  "Add Notes",
  "Email Candidate",
  "Forward to PreOnboarding",
  "Disposition/Reject",
];

const preOnboardingActions = [
  "Send Pre-Onboarding Documents",
  "Review Document Status",
  "Email Candidate",
  "Forward to Background Check",
  "Add Notes",
];

const backgroundCheckActions = [
  "Updated Background check details",
  "Disposition/Reject",
  "Email Candidate",
  "Add Notes",
  "Forward to PreHire Validation",
];

const prehireValidationActions = [
  "Open Prehire",
  "Complete PreHire Validation Step",
  "Update Background Check Details",
  "Email Candidate",
  "Generate / Replace Existing Offer",
  "Disposition/Reject",
  "Candidate Document Review",
  "Add Notes",
];

const readyForHireActions = ["Open Prehire", "Review Prehire Validation", "Add Notes"];

const newHireActions = [
  "Generate Domain ID",
  "Send Welcome Letter",
  "Complete Onboarding",
  "Add Notes",
];

const rejectedWithdrawActions = [
  "Forward to requisitions",
  "Revive Candidate",
  "Add Notes",
];

const rejectionReasons = [
  "Unsatisfactory Interview / Poor Communication",
  "Does not meet scheduling requirements. Work/Shift",
  "Poor/Unstable Work History. Frequent job changes.",
  "Unable to commit to long term employment",
  "Doesn't meet screening assessment requirements",
  "Doesn't meet Age, Education, Experience requirements.",
  "Offer being made on alternative requisition",
  "Former employee - ineligible for rehire",
  "Preferred candidates available",
  "Does not meet minimum WAH qualification requirements.",
  "Failed to comply with the mandatory requirements",
];

const feedbackOptions = ["No feedback", "Brief feedback", "Detailed feedback"];

const priorityOptions = ["Low", "Normal", "High", "Urgent"];


interface RequisitionSummary {
  requisitionId: string;
  numberOfOpenings: string;
  fte?: string;
  requisitionCategory?: string;
  isConfidential?: boolean;
  jobTitle?: string;
  client?: string;
  location?: string;
  status?: string;
  candidates?: string;
  profitCenter?: string;
  hiringManager?: string;
  requisitionOwner?: string;
}

type PipelineMode = 'Agent/Hourly' | 'Exempt' | 'Confidential' | 'NotAssigned';

const exemptStatusCards: StatusCard[] = [
  {
    label: "Apply / Prescreening",
    icon: "AddEmployeeFilled",
    status: "Prescreening",
    bgColor: "var(--background-neutral-subtle)",
    textColor: "var(--text-primary-hard)",
    isRequired: true,
  },
  {
    label: "Recruiter Interview",
    icon: "DirectorySearchBorderFilled",
    status: "Recruiter Interview",
    bgColor: "var(--background-neutral-soft)",
    textColor: "var(--text-primary-hard)",
    isRequired: true,
  },
  {
    label: "Manager Interview",
    icon: "OrgChartBorderFilled",
    status: "Manager Interview",
    bgColor: "var(--background-neutral-subtle)",
    textColor: "var(--text-primary-hard)",
    isRequired: true,
  },
  {
    label: "Offer (Legal)",
    icon: "ApprovalBorderFilled",
    status: "Offer (Legal)",
    bgColor: "var(--background-neutral-soft)",
    textColor: "var(--text-primary-hard)",
    isRequired: true,
  },
  {
    label: "PreOnboarding",
    icon: "GenerateLetterBorderFilled",
    status: "PreOnboarding",
    bgColor: "var(--background-neutral-subtle)",
    textColor: "var(--text-primary-hard)",
    isRequired: true,
  },
  {
    label: "Background Check",
    icon: "AdminBorderFilled",
    status: "Background Check",
    bgColor: "var(--background-neutral-soft)",
    textColor: "var(--text-primary-hard)",
    isRequired: true,
  },
  {
    label: "Prehire Validation",
    icon: "ReportingBorderFilled",
    status: "PreHire Validation",
    bgColor: "var(--background-neutral-subtle)",
    textColor: "var(--text-primary-hard)",
    isRequired: true,
  },
  {
    label: "Ready for Hire",
    icon: "PerformanceBorderFilled",
    status: "Ready for Hire",
    bgColor: "var(--background-neutral-soft)",
    textColor: "var(--text-primary-hard)",
    isRequired: true,
  },
  {
    label: "Hired",
    icon: "CareerBorderFilled",
    status: "New Hire",
    bgColor: "var(--background-neutral-subtle)",
    textColor: "var(--text-primary-hard)",
    isRequired: true,
  },
  {
    label: "Rejected / Withdraw",
    icon: "DeleteFilled",
    status: "Rejected / Withdraw",
    bgColor: "var(--background-error-subtle)",
    textColor: "var(--background-error-main)",
    isRequired: true,
  },
];

const exemptPrescreeningActions = [
  "Schedule Recruiter Interview",
  "Disposition/Reject",
  "Email candidate",
  "Add Notes",
  "Forward to another Requisition",
];

const exemptRecruiterInterviewActions = [
  "Update Interview Details",
  "Forward to Manager Interview",
  "Disposition/Reject",
  "Email Candidate",
  "Add Notes",
  "Forward to another Requisition",
];

const exemptManagerInterviewActions = [
  "Update Interview Details",
  "Forward to Offer (Legal)",
  "Disposition/Reject",
  "Email Candidate",
  "Add Notes",
  "Forward to another Requisition",
];

const stageIconMap: Record<string, string> = {
  AddEmployeeFilled: AddEmployeeFilledUrl,
  DirectorySearchBorderFilled: DirectorySearchBorderFilledUrl,
  OrgChartBorderFilled: OrgChartBorderFilledUrl,
  ApprovalBorderFilled: ApprovalBorderFilledUrl,
  GenerateLetterBorderFilled: GenerateLetterBorderFilledUrl,
  AdminBorderFilled: AdminBorderFilledUrl,
  ReportingBorderFilled: ReportingBorderFilledUrl,
  PerformanceBorderFilled: PerformanceBorderFilledUrl,
  CareerBorderFilled: CareerBorderFilledUrl,
  DeleteFilled: DeleteFilledUrl,
};

const formatIqorDate = (raw?: string | null): string => {
  if (!raw) return '—';
  const d = new Date(raw);
  if (isNaN(d.getTime())) return '—';
  const month = d.toLocaleString('en-US', { month: 'long' });
  const day = d.getDate();
  const year = d.getFullYear();
  return `${month} ${day}, ${year}`;
};

// Maps each pipeline stage / candidate status to an extended-palette colour
// family. Status + substatus table chips use this so each stage is visually
// distinguishable, with the status chip filled (soft) and the substatus chip
// outlined (subtle) in the same family as a secondary differentiator.
const STAGE_EXTENDED_FAMILY: Record<string, string> = {
  'Profile Created': 'blue',
  'Prescreening': 'blue',
  'Preoffer Docs': 'teal',
  'Recruiter Interview': 'teal',
  'Verbal Offer': 'violet',
  'Manager Interview': 'violet',
  'Offer (Legal)': 'orange',
  'PreOnboarding': 'yellow',
  'Background Check': 'pink',
  'PreHire Validation': 'blue',
  'PreHire Validation Completed': 'green',
  'Ready for Hire': 'green',
  'New Hire': 'green',
  'Rejected / Withdraw': 'red',
};

const getStageExtendedFamily = (status?: string | null): string =>
  (status ? STAGE_EXTENDED_FAMILY[status] : undefined) || 'blue';

interface TalentPipelineProps {
  initialRequisitionId?: string | null;
  onInitialRequisitionConsumed?: () => void;
  onNavigateToRequisition?: (requisitionId: string) => void;
  onDetailPanelOpen?: (open: boolean) => void;
}

export function TalentPipeline({ initialRequisitionId, onInitialRequisitionConsumed, onNavigateToRequisition, onDetailPanelOpen }: TalentPipelineProps = {}) {
  const [pipelineMode, setPipelineMode] = useState<PipelineMode | null>('Agent/Hourly');
  const [selectedRequisition, setSelectedRequisition] = useState<RequisitionSummary | null>(null);
  const [reqPanelOpen, setReqPanelOpen] = useState(true);
  const [showAllCandidates, setShowAllCandidates] = useState(true);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [filteredCandidates, setFilteredCandidates] = useState<Candidate[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<CandidateStatus | null>(
    null,
  );
  const [searchText, setSearchText] = useState("");
  const [filterRequisitionId, setFilterRequisitionId] = useState<string | null>(null);
  const [pendingReqSelect, setPendingReqSelect] = useState<string | null>(null);
  const jobApplicationsSourceRef = useRef(false);
  const [selectedGeo, setSelectedGeo] = useState("");
  const [countryOptions, setCountryOptions] = useState<string[]>([]);
  const [selectedCandidates, setSelectedCandidates] = useState<Set<string>>(
    new Set(),
  );
  const [requisitions, setRequisitions] = useState<RequisitionSummary[]>([]);
  const [offerLetterTemplates, setOfferLetterTemplates] = useState<
    OfferTemplate[]
  >([]);
  const [actionsAnchorEl, setActionsAnchorEl] = useState<null | HTMLElement>(
    null,
  );
  const [rowActionsAnchorEl, setRowActionsAnchorEl] =
    useState<null | HTMLElement>(null);
  const [selectedRowCandidate, setSelectedRowCandidate] =
    useState<Candidate | null>(null);
  const [advancedSearchOpen, setAdvancedSearchOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [finderActiveTab, setFinderActiveTab] = useState<'requisition' | 'candidate'>('requisition');
  const [widgetFilters, setWidgetFilters] = useState<RequisitionsFilterValues>(createDefaultFilters());
  const [draftFilters, setDraftFilters] = useState<RequisitionsFilterValues>(createDefaultFilters());
  const [filterName, setFilterName] = useState('');
  const [filterCandidateId, setFilterCandidateId] = useState('');
  const [filterEmail, setFilterEmail] = useState('');
  const [filterCandidateCountry, setFilterCandidateCountry] = useState('');
  const [filterProfileFromDate, setFilterProfileFromDate] = useState('');
  const [filterProfileToDate, setFilterProfileToDate] = useState('');
  const [filterReqId, setFilterReqId] = useState<string[]>([]);
  const [filterReqCountry, setFilterReqCountry] = useState('');
  const [filterReqFromDate, setFilterReqFromDate] = useState('');
  const [filterReqToDate, setFilterReqToDate] = useState('');
  const [filterReqOwner, setFilterReqOwner] = useState('');
  const [filterHiringManager, setFilterHiringManager] = useState('');
  const [filterJobTitle, setFilterJobTitle] = useState('');
  const [filterReqStatus, setFilterReqStatus] = useState('');
  const [filterApplicationId, setFilterApplicationId] = useState('');
  const [filterAppFromDate, setFilterAppFromDate] = useState('');
  const [filterAppToDate, setFilterAppToDate] = useState('');
  
  const [filterClient, setFilterClient] = useState<string[]>([]);
  const [filterWorkLocation, setFilterWorkLocation] = useState('');
  const [filterProfitCenter, setFilterProfitCenter] = useState('');
  const [filterFunctionalArea, setFilterFunctionalArea] = useState<string[]>([]);
  const [filterVertical, setFilterVertical] = useState<string[]>([]);
  const [filterHasNoApplication, setFilterHasNoApplication] = useState(false);
  const [foundationObjects, setFoundationObjects] = useState<Array<{id: string; objectType: string; code: string; name: string}>>([]);

  const [viewMode, setViewMode] = useState<"list" | "detail" | "portal" | "prehire">(
    "list",
  );
  const [selectedCandidateForDetail, setSelectedCandidateForDetail] =
    useState<Candidate | null>(null);
  const [detailActiveTab, setDetailActiveTab] = useState(0);
  const [detailMode, setDetailMode] = useState<'split' | 'fullscreen' | null>(null);

  const [dispositionModalOpen, setDispositionModalOpen] = useState(false);
  const [selectedRejectionReason, setSelectedRejectionReason] = useState(
    "Unsatisfactory Interview / Poor Communication",
  );
  const [selectedFeedback, setSelectedFeedback] = useState("No feedback");
  
  const [massRejectModalOpen, setMassRejectModalOpen] = useState(false);
  const [massRejectCategory, setMassRejectCategory] = useState("Not Qualified");
  const [massRejectReason, setMassRejectReason] = useState("");
  const [massRejectSendEmail, setMassRejectSendEmail] = useState(true);

  const [tableSortBy, setTableSortBy] = useState('');
  const [tableSortOrder, setTableSortOrder] = useState<SortOrder>('asc');
  const [tablePage, setTablePage] = useState(0);
  const [tableRowsPerPage, setTableRowsPerPage] = useState(25);

  const handleTableSort = (columnId: string, order: SortOrder) => {
    setTableSortBy(columnId);
    setTableSortOrder(order);
    setTablePage(0);
  };

  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailSubject, setEmailSubject] = useState("");
  const [emailMessage, setEmailMessage] = useState("");
  const [emailPriority, setEmailPriority] = useState("Normal");

  const [forwardRequisitionModalOpen, setForwardRequisitionModalOpen] =
    useState(false);
  const [forwardSelectedReq, setForwardSelectedReq] = useState("");
  const [forwardReason, setForwardReason] = useState("");

  const [salaryCalculatorOpen, setSalaryCalculatorOpen] = useState(false);
  const [hourlyRate, setHourlyRate] = useState("");
  const [workAtHome, setWorkAtHome] = useState(false);
  const [byod, setByod] = useState(false);
  const [marketSegment, setMarketSegment] = useState("");
  const [workLocation, setWorkLocation] = useState("");
  const [account, setAccount] = useState("");
  const [employeeClass, setEmployeeClass] = useState("");
  const [selectedTemplateId, setSelectedTemplateId] = useState("");

  const [verbalOfferPreviewOpen, setVerbalOfferPreviewOpen] = useState(false);
  const [pendingSalaryData, setPendingSalaryData] = useState<SalaryData | null>(
    null,
  );
  const [previewSource, setPreviewSource] = useState<
    "salary-calculator" | "legal-offer" | null
  >(null);

  const [createLegalOfferModalOpen, setCreateLegalOfferModalOpen] =
    useState(false);

  const [draggedCandidate, setDraggedCandidate] = useState<Candidate | null>(
    null,
  );
  const [dragOverStatus, setDragOverStatus] = useState<CandidateStatus | null>(
    null,
  );

  const [newCandidateOpen, setNewCandidateOpen] = useState(false);
  const [newCandidateLoading, setNewCandidateLoading] = useState(false);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({ open: false, message: '', severity: 'success' });
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [newCandidateForm, setNewCandidateForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    requisitionId: '',
    requisitionOwner: '',
    hiringManager: '',
    client: '',
    workLocation: '',
    targetHireDate: '',
    positionApplied: '',
    source: '',
    candidateType: 'External' as 'Internal' | 'External',
    geoRegion: '',
    cvSummary: '',
  });
  const [cvFileName, setCvFileName] = useState('');
  const [cvParsing, setCvParsing] = useState(false);
  const cvInputRef = useRef<HTMLInputElement>(null);

  const contentContainerRef = useRef<HTMLDivElement>(null);
  const [barInset, setBarInset] = useState<{ left: number; right: number }>({ left: 0, right: 0 });

  useEffect(() => {
    const update = () => {
      if (!contentContainerRef.current) return;
      const rect = contentContainerRef.current.getBoundingClientRect();
      setBarInset({ left: rect.left, right: window.innerWidth - rect.right });
    };
    update();
    const ro = new ResizeObserver(update);
    if (contentContainerRef.current) ro.observe(contentContainerRef.current);
    window.addEventListener('resize', update);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  const handleCvUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setCvFileName(file.name);
    setCvParsing(true);
    try {
      const formData = new FormData();
      formData.append('cv', file);
      const response = await fetch('/api/ai/parse-cv', { method: 'POST', body: formData });
      const data = await response.json();
      if (data.error) {
        setSnackbar({ open: true, message: data.error, severity: 'error' });
      } else {
        if (data.firstName) handleNewCandidateChange('firstName', data.firstName);
        if (data.lastName) handleNewCandidateChange('lastName', data.lastName);
        if (data.email) handleNewCandidateChange('email', data.email);
        if (data.phone) handleNewCandidateChange('phone', data.phone);
        if (data.positionApplied && !newCandidateForm.requisitionId) handleNewCandidateChange('positionApplied', data.positionApplied);
        if (data.summary) handleNewCandidateChange('cvSummary', data.summary);
        setSnackbar({ open: true, message: 'CV parsed successfully. Fields auto-filled.', severity: 'success' });
      }
    } catch {
      setSnackbar({ open: true, message: 'Failed to parse CV. Please try again.', severity: 'error' });
    } finally {
      setCvParsing(false);
      if (cvInputRef.current) cvInputRef.current.value = '';
    }
  };

  const handleNewCandidateChange = (field: string, value: string) => {
    setNewCandidateForm(prev => ({ ...prev, [field]: value }));
  };

  const handleNewCandidateSubmit = async () => {
    if (!newCandidateForm.firstName || !newCandidateForm.lastName || !newCandidateForm.email) {
      setSnackbar({ open: true, message: 'First Name, Last Name and Email are required.', severity: 'error' });
      return;
    }

    setNewCandidateLoading(true);
    try {
      const maxId = candidates.reduce((max, c) => {
        const num = parseInt(c.candidateId.replace('CAND-', ''), 10);
        return num > max ? num : max;
      }, 0);
      const nextId = `CAND-${String(maxId + 1).padStart(3, '0')}`;
      const now = new Date().toISOString();

      const newCandidate: Candidate = {
        id: crypto.randomUUID(),
        email: newCandidateForm.email,
        phone: newCandidateForm.phone || '',
        fullName: `${newCandidateForm.firstName} ${newCandidateForm.lastName}`.trim(),
        candidateId: nextId,
        requisitionId: newCandidateForm.requisitionId || 'REQ-PENDING',
        applicationId: `${Date.now()}`,
        applicationDate: now.split('T')[0],
        requisitionOwner: newCandidateForm.requisitionOwner || '',
        hiringManager: newCandidateForm.hiringManager || '',
        client: newCandidateForm.client || '',
        workLocation: newCandidateForm.workLocation || '',
        targetHireDate: newCandidateForm.targetHireDate || '',
        status: 'Prescreening',
        subStatus: 'Pending review',
        documentStatus: 'Pending (11)',
        createdAt: now,
        updatedAt: now,
        firstName: newCandidateForm.firstName,
        lastName: newCandidateForm.lastName,
        positionApplied: newCandidateForm.positionApplied || '',
        source: newCandidateForm.source || '',
        candidateType: newCandidateForm.candidateType,
        geoRegion: newCandidateForm.geoRegion || '',
      };

      await CandidateStorage.create(newCandidate);
      const updated = await CandidateStorage.getAll();
      setCandidates(updated);
      setNewCandidateOpen(false);
      setNewCandidateForm({
        firstName: '', lastName: '', email: '', phone: '',
        requisitionId: '', requisitionOwner: '', hiringManager: '',
        client: '', workLocation: '', targetHireDate: '',
        positionApplied: '', source: '', candidateType: 'External',
        geoRegion: '', cvSummary: '',
      });
      setCvFileName('');
      setSnackbar({ open: true, message: `Candidate ${nextId} created successfully.`, severity: 'success' });
    } catch (error) {
      console.error('Error creating candidate:', error);
      setSnackbar({ open: true, message: 'Failed to create candidate. Please try again.', severity: 'error' });
    } finally {
      setNewCandidateLoading(false);
    }
  };

  const handleGenerateVerbalOffer = () => {
    const now = new Date().toISOString();
    const hourly = parseFloat(hourlyRate);
    const dailyRate = hourly * 8;
    const monthlyRate = hourly * 8 * 22;
    const yearlyRate = hourly * 8 * 262;

    const salaryData: SalaryData = {
      hourlyRate: hourly,
      dailyRate,
      monthlyRate,
      yearlyRate,
      workLocation,
      account,
      employeeClass,
      marketSegment,
      workAtHome,
      byod,
      generatedAt: now,
    };

    setPendingSalaryData(salaryData);
    setPreviewSource("salary-calculator");
    setSalaryCalculatorOpen(false);
    setVerbalOfferPreviewOpen(true);
  };

  const handleSaveVerbalOffer = async (
    template: OfferTemplate | null,
    generateHtmlForCandidate: (candidate: Candidate) => string,
  ) => {
    if (!pendingSalaryData) return;

    try {
      const allCandidates = await CandidateStorage.getAll();
      const now = new Date().toISOString();

      for (const candidateId of Array.from(selectedCandidates)) {
        const candidate = allCandidates.find((c) => c.id === candidateId);
        if (candidate) {
          const generatedHtml = template
            ? generateHtmlForCandidate(candidate)
            : "";

          const offerType =
            template?.meta.subcategory === "Legal Offer" ? "Legal" : "Verbal";

          const updatedCandidate = {
            ...candidate,
            status: (offerType === "Legal" ? "Offer (Legal)" : "Verbal Offer") as CandidateStatus,
            subStatus: "Verbal offer pending" as SubStatus,
            documentStatus: "Completed" as DocumentStatus,
            salaryData: pendingSalaryData,
            verbalOfferData: template
              ? {
                  templateId: template.meta.id,
                  templateName: template.meta.name,
                  generatedHtml,
                  salaryData: pendingSalaryData,
                  generatedAt: now,
                }
              : undefined,
            updatedAt: now,
          };
          await CandidateStorage.update(candidateId, updatedCandidate);

          const salary = pendingSalaryData.monthlyRate
            ? `₱${pendingSalaryData.monthlyRate.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
            : pendingSalaryData.yearlyRate
              ? `₱${pendingSalaryData.yearlyRate.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
              : "N/A";

          try {
            const offerData = {
              id: `offer-${Date.now()}-${Math.random().toString(36).substring(7)}`,
              offerType,
              jobTitle:
                pendingSalaryData.jobTitle ||
                pendingSalaryData.account ||
                "Customer Service Representative",
              salary,
              templateId: template?.meta.id || "",
              recruiter: "Grace Garay",
              fileName: `${offerType}_Offer_${candidate.fullName.replace(/\s+/g, "_")}.pdf`,
              filePath: "",
              htmlContent: generatedHtml || "",
              status: "pending",
              sentDate: new Date().toISOString(),
              metadata: {
                salaryData: pendingSalaryData,
                templateName: template?.meta.name || "",
              },
            };

            await fetch(`/api/candidates/${candidateId}/offers`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(offerData),
            });
          } catch (error) {
            console.error("Error saving offer to database:", error);
          }
        }
      }

      await loadCandidates();

      const candidateCount = selectedCandidates.size;
      const firstCandidateId = Array.from(selectedCandidates)[0];
      setVerbalOfferPreviewOpen(false);
      setPendingSalaryData(null);
      setHourlyRate("");
      setWorkAtHome(false);
      setByod(false);
      setMarketSegment("");
      setWorkLocation("");
      setAccount("");
      setEmployeeClass("");
      setSelectedCandidates(new Set());

      setSnackbar({
        open: true,
        message: `Verbal offer saved for ${candidateCount} candidate${candidateCount === 1 ? '' : 's'}.`,
        severity: 'success',
      });

      if (firstCandidateId) {
        setTimeout(async () => {
          try {
            const updatedCandidate =
              await CandidateStorage.getById(firstCandidateId);
            if (updatedCandidate) {
              setSelectedCandidateForDetail(updatedCandidate);
              setViewMode("detail");
            }
          } catch (error) {
            console.error("Error loading updated candidate:", error);
          }
        }, 100);
      }
    } catch (error) {
      console.error("Error saving verbal offer:", error);
      setSnackbar({ open: true, message: 'Failed to save verbal offer. Please try again.', severity: 'error' });
    }
  };


  useEffect(() => {
    const initializeData = async () => {
      // Seeding is handled server-side at startup (see server/seed/seedCandidates.ts
      // and seedRequisitions.ts). The client just consumes the data via the API.
      await loadCandidates();
      await loadTemplates();
    };

    initializeData();

    const storedSource = sessionStorage.getItem('talentPipelineSource');
    const storedReqFilter = sessionStorage.getItem('talentPipelineFilter_requisitionId');
    if (storedSource === 'jobApplications') {
      sessionStorage.removeItem('talentPipelineSource');
      sessionStorage.removeItem('talentPipelineFilter_requisitionId');
      jobApplicationsSourceRef.current = true;
      setShowAllCandidates(true);
    } else if (storedReqFilter) {
      setPendingReqSelect(storedReqFilter);
      sessionStorage.removeItem('talentPipelineFilter_requisitionId');
    }

    fetch("/api/foundation-objects?type=country")
      .then(res => res.json())
      .then((data: Array<{ code: string; name: string }>) => {
        setCountryOptions(data.map(c => c.code));
      })
      .catch(err => console.error("Error loading countries:", err));

    fetch("/api/requisitions")
      .then(res => res.json())
      .then((data: RequisitionSummary[]) => {
        setRequisitions(data);
      })
      .catch(err => console.error("Error loading requisitions:", err));

    fetch("/api/foundation-objects")
      .then(res => res.json())
      .then((data: Array<{id: string; objectType: string; code: string; name: string}>) => {
        setFoundationObjects(data);
      })
      .catch(err => console.error("Error loading foundation objects:", err));
  }, []);

  useEffect(() => {
    if (initialRequisitionId) {
      const fromJobApplications =
        jobApplicationsSourceRef.current ||
        sessionStorage.getItem('talentPipelineSource') === 'jobApplications';
      if (fromJobApplications) {
        sessionStorage.removeItem('talentPipelineSource');
        sessionStorage.removeItem('talentPipelineFilter_requisitionId');
        jobApplicationsSourceRef.current = false;
        setShowAllCandidates(true);
        onInitialRequisitionConsumed?.();
        return;
      }
      setPendingReqSelect(initialRequisitionId);
      onInitialRequisitionConsumed?.();
    }
  }, [initialRequisitionId, onInitialRequisitionConsumed]);

  useEffect(() => {
    if (pendingReqSelect && requisitions.length > 0 && candidates.length > 0) {
      const matchingReq = requisitions.find(r => r.requisitionId === pendingReqSelect);
      if (matchingReq) {
        handleRequisitionSelect(matchingReq);
      }
      setPendingReqSelect(null);
    }
  }, [pendingReqSelect, requisitions, candidates]);

  useEffect(() => {
    applyFilters();
    setSelectedCandidates(new Set());
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidates, selectedStatus, searchText, selectedGeo, filterRequisitionId, showAllCandidates, selectedRequisition, pipelineMode, requisitions]);

  const loadCandidates = async () => {
    try {
      const response = await fetch("/api/candidates");
      if (response.ok) {
        const allCandidates = await response.json();
        setCandidates(allCandidates);
      }
    } catch (error) {
      console.error("Error loading candidates:", error);
    }
  };

  const loadTemplates = async () => {
    const templates = await OfferLetterStorage.getAll();
    setOfferLetterTemplates(templates);
  };

  const getCandidateCategory = (c: Candidate): PipelineMode => {
    const req = requisitions.find(r => r.requisitionId === c.requisitionId);
    if (req?.isConfidential) return 'Confidential';
    if (req?.requisitionCategory === 'Exempt') return 'Exempt';
    return 'Agent/Hourly';
  };

  // A candidate is "Not Assigned" when it is not tied to a real requisition —
  // either no requisitionId, the create-flow placeholder, or an id that does not
  // match any existing requisition.
  const isUnassignedCandidate = (c: Candidate, realReqIds: Set<string>): boolean =>
    !c.requisitionId || c.requisitionId === 'REQ-PENDING' || !realReqIds.has(c.requisitionId);

  // Exempt AND Confidential requisitions follow the interview flow
  // (Recruiter/Manager Interview stages) — Confidential candidates are seeded
  // with interview-stage statuses, so a selected Confidential req must use the
  // interview stepper or those candidates drop from the stepper sum. Agent/Hourly,
  // Contingent Worker and the All-Candidates view use the offer-docs flow
  // (Preoffer docs/Verbal offer stages).
  const usesInterviewFlow = pipelineMode === 'Exempt' || pipelineMode === 'Confidential';
  const activeStatusCards = usesInterviewFlow ? exemptStatusCards : statusCards;

  const handleRequisitionSelect = (req: RequisitionSummary | null) => {
    setSelectedRequisition(req);
    setSelectedStatus(null);
    // Don't close the Candidate Panel if it's already open — the user should
    // be able to browse/filter requisitions in the Finder without disrupting
    // the open panel. Only clear the candidate selection when no panel is open.
    if (!detailMode) {
      setDetailMode(null);
      setSelectedCandidateForDetail(null);
    }
    if (req) {
      if (req.isConfidential || req.requisitionCategory === 'Confidential') {
        setPipelineMode('Confidential');
      } else if (req.requisitionCategory === 'Exempt') {
        setPipelineMode('Exempt');
      } else {
        setPipelineMode('Agent/Hourly');
      }
      setFilterRequisitionId(req.requisitionId);
      setShowAllCandidates(false);
    } else {
      setPipelineMode(null);
      setFilterRequisitionId(null);
      setShowAllCandidates(true);
    }
  };

  // Clear only the Requisitions Finder selection (return to the typology view)
  // while KEEPING the active top typology card (pipelineMode). Used by both the
  // active-requisition pill's × and handleClearPipelineFilters so the two paths
  // never diverge — exactly one of Hourly/Agent, Salaried/Exempt, or Not
  // Assigned always defines the view.
  const handleClearRequisitionSelection = () => {
    setSelectedRequisition(null);
    setFilterRequisitionId(null);
    setFilterReqId([]);
    setShowAllCandidates(true);
  };

  // Clear all secondary Talent Pipeline filters (stepper card status, Country,
  // Work Location, Profit Center, and the Requisitions Finder selection) while
  // KEEPING the active top typology card (pipelineMode).
  const handleClearPipelineFilters = () => {
    setSelectedStatus(null);
    setFilterCandidateCountry('');
    setFilterWorkLocation('');
    setFilterProfitCenter('');
    handleClearRequisitionSelection();
  };

  // Typology cards (All / Hourly / Salaried) drive the lifecycle stepper and
  // filter the candidate list to that requisition typology. Selecting "All
  // Candidates" (mode null) returns to the full open-requisition list and hides
  // the stepper.
  const handleTypologyClick = (mode: PipelineMode | null) => {
    setSelectedRequisition(null);
    setFilterRequisitionId(null);
    setSelectedStatus(null);
    setShowAllCandidates(true);
    // Always apply the selected mode — clicking the already-selected card keeps
    // it active; exactly one typology card is always selected.
    setPipelineMode(mode);
    // Not Assigned mode is a distinct candidate pool (leads with no requisition),
    // so close the finder panel and clear the candidate-row table filters that
    // the Not Assigned table path still honors. Unassigned leads have empty
    // work location / client / profit center and a fixed geo, so leaving any of
    // these filters active would empty the table even though the card counts the
    // full pool — producing the "card says N but table is empty" mismatch.
    if (mode === 'NotAssigned') {
      setReqPanelOpen(false);
      setFilterProfitCenter('');
      setSearchText('');
      setSelectedGeo('');
      setFilterName('');
      setFilterCandidateId('');
      setFilterEmail('');
      setFilterCandidateCountry('');
      setFilterProfileFromDate('');
      setFilterProfileToDate('');
      setFilterReqId([]);
      setFilterJobTitle('');
      setFilterApplicationId('');
      setFilterAppFromDate('');
      setFilterAppToDate('');
      setFilterClient([]);
      setFilterWorkLocation('');
      setFilterFunctionalArea([]);
      setFilterVertical([]);
      setFilterHiringManager('');
      setFilterReqOwner('');
      setFilterHasNoApplication(false);
    }
  };

  const computeFiltered = (includeStatusFilter: boolean): Candidate[] => {
    if (!selectedRequisition && !showAllCandidates) {
      return [];
    }

    let filtered = [...candidates];

    if (selectedRequisition) {
      filtered = filtered.filter((c) => c.requisitionId === selectedRequisition.requisitionId);
    } else if (pipelineMode === 'NotAssigned') {
      // Not Assigned card — candidates not yet tied to a specific requisition.
      const realReqIds = new Set(requisitions.map((r) => r.requisitionId));
      filtered = filtered.filter((c) => isUnassignedCandidate(c, realReqIds));
    } else if (showAllCandidates) {
      const openReqIds = new Set(
        requisitions
          .filter((r) => r.status === 'Open')
          .map((r) => r.requisitionId),
      );
      filtered = filtered.filter((c) => openReqIds.has(c.requisitionId));
    }

    // Typology filter (Hourly vs Salaried) — driven by the typology cards when
    // no single requisition is drilled into. Salaried = Exempt + Confidential.
    // The Not Assigned card has its own (above) filter and is excluded here.
    if (!selectedRequisition && pipelineMode && pipelineMode !== 'NotAssigned') {
      filtered = filtered.filter((c) =>
        pipelineMode === 'Agent/Hourly'
          ? getCandidateCategory(c) === 'Agent/Hourly'
          : getCandidateCategory(c) !== 'Agent/Hourly',
      );
    }

    // Advanced Search (Requisitions filter widget) — narrows candidates by the
    // requisitions that match the applied requisition-level filters.
    // Skip in NotAssigned mode: unassigned leads have no requisitionId and are
    // never scoped by requisition-level filters.
    if (pipelineMode !== 'NotAssigned' && countActiveFilters(widgetFilters) > 0) {
      const matchedReqIds = new Set(
        applyRequisitionsFilters(requisitions as any[], widgetFilters).map(
          (r) => r.requisitionId,
        ),
      );
      filtered = filtered.filter((c) => matchedReqIds.has(c.requisitionId));
    }


    if (includeStatusFilter && selectedStatus) {
      filtered = filtered.filter((c) => getPipelineBucketStatus(c) === selectedStatus);
    }

    if (searchText) {
      const search = searchText.toLowerCase();
      filtered = filtered.filter(
        (c) =>
          c.fullName.toLowerCase().includes(search) ||
          c.email.toLowerCase().includes(search) ||
          c.candidateId.toLowerCase().includes(search) ||
          (c.requisitionId ?? '').toLowerCase().includes(search),
      );
    }

    if (selectedGeo) {
      filtered = filtered.filter((c) => c.workLocation.includes(selectedGeo));
    }

    if (filterName) {
      const names = filterName.toLowerCase().split(',').map(n => n.trim()).filter(Boolean);
      filtered = filtered.filter((c) => names.some(n => c.fullName.toLowerCase().includes(n)));
    }

    if (filterCandidateId) {
      const ids = filterCandidateId.split(',').map(i => i.trim()).filter(Boolean);
      filtered = filtered.filter((c) => ids.some(i => c.candidateId.toLowerCase().includes(i.toLowerCase())));
    }

    if (filterEmail) {
      filtered = filtered.filter((c) => c.email.toLowerCase().includes(filterEmail.toLowerCase()));
    }

    if (filterCandidateCountry) {
      filtered = filtered.filter((c) => (c.geoRegion || '').toUpperCase() === filterCandidateCountry.toUpperCase() || (c.countryOfResidence || '').toUpperCase() === filterCandidateCountry.toUpperCase());
    }

    if (filterProfileFromDate) {
      filtered = filtered.filter((c) => c.createdAt && new Date(c.createdAt) >= new Date(filterProfileFromDate));
    }

    if (filterProfileToDate) {
      filtered = filtered.filter((c) => c.createdAt && new Date(c.createdAt) <= new Date(filterProfileToDate + 'T23:59:59'));
    }

    if (filterReqId.length > 0) {
      filtered = filtered.filter((c) => filterReqId.includes(c.requisitionId));
    }

    if (filterJobTitle) {
      filtered = filtered.filter((c) => (c.positionApplied || c.currentJobTitle || '').toLowerCase().includes(filterJobTitle.toLowerCase()));
    }

    if (filterApplicationId) {
      filtered = filtered.filter((c) => c.applicationId.toLowerCase().includes(filterApplicationId.toLowerCase()));
    }

    if (filterAppFromDate) {
      filtered = filtered.filter((c) => c.applicationDate && new Date(c.applicationDate) >= new Date(filterAppFromDate));
    }

    if (filterAppToDate) {
      filtered = filtered.filter((c) => c.applicationDate && new Date(c.applicationDate) <= new Date(filterAppToDate + 'T23:59:59'));
    }

    if (filterClient.length > 0) {
      filtered = filtered.filter((c) => filterClient.includes(c.client));
    }

    if (filterWorkLocation) {
      filtered = filtered.filter((c) => c.workLocation === filterWorkLocation);
    }

    if (filterProfitCenter) {
      filtered = filtered.filter((c) => (c.profitCenter || '') === filterProfitCenter);
    }

    if (filterFunctionalArea.length > 0) {
      filtered = filtered.filter((c) => filterFunctionalArea.includes(c.functionalArea || ''));
    }

    if (filterVertical.length > 0) {
      filtered = filtered.filter((c) => filterVertical.includes((c as any).vertical || ''));
    }

    if (filterHiringManager) {
      filtered = filtered.filter((c) => c.hiringManager?.toLowerCase().includes(filterHiringManager.toLowerCase()));
    }

    if (filterReqOwner) {
      filtered = filtered.filter((c) => c.requisitionOwner?.toLowerCase().includes(filterReqOwner.toLowerCase()));
    }

    if (filterHasNoApplication) {
      filtered = filtered.filter((c) => !c.applicationId || c.applicationId === '');
    }

    return filtered;
  };

  const applyFilters = () => {
    setFilteredCandidates(computeFiltered(true));
  };

  // Stepper step-card counts must reflect the full filter context EXCEPT the
  // selectedStatus drill-down. Counting over `filteredCandidates` (which has the
  // selectedStatus filter applied) zeroed every other step card whenever one was
  // selected. statusCountBase recomputes the same filtered set but skips the
  // status filter, so each step card keeps its real count while a step is active.
  const statusCountBase = useMemo(
    () => computeFiltered(false),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filterName, filterCandidateId, filterEmail, filterCandidateCountry,
      filterProfileFromDate, filterProfileToDate, filterReqId, filterReqCountry,
      filterReqFromDate, filterReqToDate, filterReqOwner, filterHiringManager,
      filterJobTitle, filterReqStatus, filterApplicationId, filterAppFromDate,
      filterAppToDate, filterClient, filterWorkLocation, filterProfitCenter,
      filterFunctionalArea, filterVertical, filterHasNoApplication,
      selectedStatus, selectedGeo, searchText, filterRequisitionId, candidates,
      pipelineMode, requisitions, selectedRequisition, showAllCandidates, widgetFilters]);

  useEffect(() => {
    applyFilters();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterName, filterCandidateId, filterEmail, filterCandidateCountry,
    filterProfileFromDate, filterProfileToDate, filterReqId, filterReqCountry,
    filterReqFromDate, filterReqToDate, filterReqOwner, filterHiringManager,
    filterJobTitle, filterReqStatus, filterApplicationId, filterAppFromDate,
    filterAppToDate, filterClient, filterWorkLocation, filterProfitCenter,
    filterFunctionalArea, filterVertical, filterHasNoApplication,
    selectedStatus, selectedGeo, searchText, filterRequisitionId, candidates,
    pipelineMode, requisitions, selectedRequisition, showAllCandidates, widgetFilters]);

  const candidateFilterOptionsMemo = useMemo(() => {
    const locs = new Set<string>();
    const countries = new Set<string>();
    const cls = new Set<string>();
    const fas = new Set<string>();
    const pcs = new Set<string>();
    for (const c of candidates) {
      if (c.workLocation) locs.add(c.workLocation);
      if (c.geoRegion) countries.add(c.geoRegion.toUpperCase());
      if (c.countryOfResidence) countries.add(c.countryOfResidence.toUpperCase());
      if (c.client) cls.add(c.client);
      if (c.functionalArea) fas.add(c.functionalArea);
      if (c.profitCenter) pcs.add(c.profitCenter);
    }
    return {
      locations: Array.from(locs).sort(),
      countries: Array.from(countries).sort(),
      clients: Array.from(cls).sort(),
      functionalAreas: Array.from(fas).sort(),
      profitCenters: Array.from(pcs).sort(),
    };
  }, [candidates]);

  const { options: countryLookupOptions } = useLookup('country');
  const countryNameByCode = useMemo(() => {
    const m = new Map<string, string>();
    for (const o of countryLookupOptions) m.set(o.code.toUpperCase(), o.name);
    return m;
  }, [countryLookupOptions]);

  const candidateCountsByReqId = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of candidates) {
      if (c.requisitionId) {
        counts[c.requisitionId] = (counts[c.requisitionId] || 0) + 1;
      }
    }
    return counts;
  }, [candidates]);

  const tableFilterSelectSx = {
    minWidth: 'var(--spacing-160)',
    height: 'var(--spacing-40)',
    borderRadius: 'var(--border-radius-8)',
    backgroundColor: 'var(--background-paper-main)',
    '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--border-neutral-soft)' },
    '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--border-primary-soft)' },
    '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--border-primary-soft)' },
    '& .MuiSelect-select': {
      paddingLeft: 'var(--spacing-12)',
      paddingRight: 'var(--spacing-12)',
      paddingTop: 'var(--spacing-8)',
      paddingBottom: 'var(--spacing-8)',
      overflow: 'hidden',
      whiteSpace: 'nowrap',
      textOverflow: 'ellipsis',
      display: 'flex',
      alignItems: 'center',
    },
  };

  const tableFilterCountrySelectSx = {
    ...tableFilterSelectSx,
    borderRadius: 'var(--border-radius-pill)',
    '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--border-primary-soft)' },
    '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--border-primary-soft)' },
    '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--border-primary-soft)' },
    '& .MuiSvgIcon-root': { color: 'var(--icon-primary-main)' },
  };

  /* Mirror the Advanced Search (`RequisitionsFilterWidget`) dropdown-list
   * option styling so the Talent Pipeline filter selects open with identical
   * menus: 40px rows, spacing-8/12 padding, font-size-6 sizing. The styled
   * popover paper + iQor scrollbar come from `formSelectProps.MenuProps`
   * (spread on each Select), matching the reference's `selectMenuProps`. */
  const tableFilterMenuItemSx = {
    py: 'var(--spacing-8)',
    px: 'var(--spacing-12)',
    minHeight: 'var(--spacing-40)',
    fontFamily: 'var(--font-family)',
    fontSize: 'var(--font-size-6)',
    fontWeight: 'var(--font-weight-regular)',
    lineHeight: 'var(--line-height-default)',
  } as const;

  const clearAllFilters = () => {
    setFilterName('');
    setFilterCandidateId('');
    setFilterEmail('');
    setFilterCandidateCountry('');
    setFilterProfileFromDate('');
    setFilterProfileToDate('');
    setFilterReqId([]);
    setFilterReqCountry('');
    setFilterReqFromDate('');
    setFilterReqToDate('');
    setFilterReqOwner('');
    setFilterHiringManager('');
    setFilterJobTitle('');
    setFilterReqStatus('');
    setFilterApplicationId('');
    setFilterAppFromDate('');
    setFilterAppToDate('');
    setFilterClient([]);
    setFilterWorkLocation('');
    setFilterProfitCenter('');
    setFilterFunctionalArea([]);
    setFilterVertical([]);
    setFilterHasNoApplication(false);
    setSelectedGeo('');
    setFilterRequisitionId(null);
    setSelectedStatus(null);
    setSearchText('');
  };

  const activeFilterCount = [filterName, filterCandidateId, filterEmail, filterCandidateCountry,
    filterProfileFromDate, filterProfileToDate, filterReqCountry,
    filterReqFromDate, filterReqToDate, filterReqOwner, filterHiringManager,
    filterJobTitle, filterReqStatus, filterApplicationId, filterAppFromDate,
    filterAppToDate, filterWorkLocation].filter(Boolean).length
    + (filterClient.length > 0 ? 1 : 0)
    + (filterFunctionalArea.length > 0 ? 1 : 0) + (filterVertical.length > 0 ? 1 : 0)
    + (filterHasNoApplication ? 1 : 0);

  const activeReqFilterEarly = filterRequisitionId || (filterReqId.length > 0 ? filterReqId[0] : null);

  const requisitionFilteredCandidates = activeReqFilterEarly
    ? candidates.filter((c) => c.requisitionId === activeReqFilterEarly)
    : candidates;

  const getStatusCount = (status: CandidateStatus): number => {
    return statusCountBase.filter((c) => getPipelineBucketStatus(c) === status).length;
  };

  const [legalOfferCounts, setLegalOfferCounts] = useState<{
    sent: number;
    accepted: number;
  }>({ sent: 0, accepted: 0 });

  const loadLegalOfferCounts = async () => {
    try {
      const legalCandidates = candidates.filter(
        (c) => c.status === "Offer (Legal)",
      );
      let totalSent = 0;
      let totalAccepted = 0;

      for (const candidate of legalCandidates) {
        try {
          const response = await fetch(
            `/api/candidates/${candidate.id}/offers`,
          );
          if (response.ok) {
            const offers = await response.json();
            const legalOffers = offers.filter(
              (o: any) => o.offerType === "Legal",
            );
            totalSent += legalOffers.length;
            totalAccepted += legalOffers.filter(
              (o: any) => o.status === "accepted",
            ).length;
          }
        } catch (error) {
          console.error(
            `Error loading offers for candidate ${candidate.id}:`,
            error,
          );
        }
      }

      setLegalOfferCounts({ sent: totalSent, accepted: totalAccepted });
    } catch (error) {
      console.error("Error loading legal offer counts:", error);
    }
  };

  useEffect(() => {
    if (candidates.length > 0) {
      loadLegalOfferCounts();
    }
  }, [candidates]);

  const handleCardClick = (status: CandidateStatus) => {
    if (selectedStatus === status) {
      setSelectedStatus(null);
    } else {
      setSelectedStatus(status);
    }
  };

  // Drag-to-scroll for the horizontal lifecycle stepper. Pointer events let the
  // user grab and drag the stepper sideways (in addition to trackpad/touch),
  // which keeps the stepper usable on narrower viewports where it overflows.
  // `moved` is used to suppress the card click that would otherwise fire at the
  // end of a drag.
  const stepperScrollRef = useRef<HTMLDivElement | null>(null);
  const stepperDrag = useRef({ down: false, moved: false, startX: 0, startScroll: 0 });

  const handleStepperPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = stepperScrollRef.current;
    if (!el) return;
    stepperDrag.current = { down: true, moved: false, startX: e.clientX, startScroll: el.scrollLeft };
  };

  const handleStepperPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = stepperScrollRef.current;
    if (!el || !stepperDrag.current.down) return;
    const dx = e.clientX - stepperDrag.current.startX;
    if (Math.abs(dx) > 4) stepperDrag.current.moved = true;
    el.scrollLeft = stepperDrag.current.startScroll - dx;
  };

  const handleStepperPointerUp = () => {
    stepperDrag.current.down = false;
  };

  const handleSelectAll = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.checked) {
      const allIds = new Set(filteredCandidates.map((c) => c.id));
      setSelectedCandidates(allIds);
    } else {
      setSelectedCandidates(new Set());
    }
  };

  const handleSelectCandidate = (id: string) => {
    const newSelected = new Set(selectedCandidates);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedCandidates(newSelected);
  };

  const getStatusColor = (status: string): { bg: string; text: string } => {
    const card = activeStatusCards.find((c) => c.status === status);
    return card 
      ? { bg: card.bgColor, text: card.textColor } 
      : { bg: "var(--background-neutral-soft)", text: "var(--text-neutral-hard)" };
  };

  const getDocumentStatusColor = (status: string): { bg: string; text: string } => {
    if (status.includes("Required")) return { bg: "var(--background-error-soft)", text: "var(--text-error-hard)" };
    if (status.includes("Pending")) return { bg: "var(--background-warning-soft)", text: "var(--text-warning-hard)" };
    if (status.includes("Completed")) return { bg: "var(--background-success-soft)", text: "var(--text-success-hard)" };
    if (status.includes("New Offer")) return { bg: "var(--background-info-soft)", text: "var(--text-info-hard)" };
    if (status.includes("Received")) return { bg: "var(--background-error-soft)", text: "var(--text-error-hard)" };
    return { bg: "var(--background-neutral-soft)", text: "var(--text-neutral-hard)" };
  };

  const handleCopyToClipboard = async (
    event: React.MouseEvent<HTMLElement>,
    value: string,
    label: string,
    key?: string,
  ) => {
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(value);
      if (key) {
        setCopiedKey(key);
        setTimeout(() => setCopiedKey(prev => prev === key ? null : prev), 1500);
      } else {
        setSnackbar({ open: true, message: `${label} copied to clipboard.`, severity: 'success' });
      }
    } catch {
      setSnackbar({ open: true, message: `Failed to copy ${label.toLowerCase()}.`, severity: 'error' });
    }
  };

  const handleActionsClick = (event: React.MouseEvent<HTMLElement>) => {
    setActionsAnchorEl(event.currentTarget);
  };

  const handleActionsClose = () => {
    setActionsAnchorEl(null);
  };

  const handleRowActionsHover = (
    event: React.MouseEvent<HTMLElement>,
    candidate: Candidate,
  ) => {
    event.stopPropagation();
    setRowActionsAnchorEl(event.currentTarget);
    setSelectedRowCandidate(candidate);
  };

  const handleRowActionsClose = () => {
    setRowActionsAnchorEl(null);
    setSelectedRowCandidate(null);
  };

  const getActionsForCandidateStatus = (status: CandidateStatus): string[] => {
    if (usesInterviewFlow) {
      switch (status) {
        case "Prescreening":
          return exemptPrescreeningActions;
        case "Recruiter Interview":
          return exemptRecruiterInterviewActions;
        case "Manager Interview":
          return exemptManagerInterviewActions;
        case "Offer (Legal)":
          return offerLegalActions;
        case "PreOnboarding":
          return preOnboardingActions;
        case "Background Check":
          return backgroundCheckActions;
        case "PreHire Validation":
          return prehireValidationActions;
        case "Ready for Hire":
          return readyForHireActions;
        case "New Hire":
          return newHireActions;
        case "Rejected / Withdraw":
          return rejectedWithdrawActions;
        default:
          return [];
      }
    }
    switch (status) {
      case "Prescreening":
        return prescreeningActions;
      case "Preoffer Docs":
        return preofferDocsActions;
      case "Verbal Offer":
        return verbalOfferActions;
      case "Offer (Legal)":
        return offerLegalActions;
      case "PreOnboarding":
        return preOnboardingActions;
      case "Background Check":
        return backgroundCheckActions;
      case "PreHire Validation":
        return prehireValidationActions;
      case "Ready for Hire":
        return readyForHireActions;
      case "New Hire":
        return newHireActions;
      case "Rejected / Withdraw":
        return rejectedWithdrawActions;
      default:
        return [];
    }
  };

  const handleCandidateClick = (candidate: Candidate) => {
    setSelectedCandidateForDetail(candidate);
    if (!detailMode) {
      setDetailMode('split');
      setFiltersOpen(false);
      setReqPanelOpen(true);
    }
  };

  const handleCloseDetailPanel = () => {
    setDetailMode(null);
    setSelectedCandidateForDetail(null);
  };

  const handleToggleDetailMode = () => {
    setDetailMode(prev => prev === 'split' ? 'fullscreen' : 'split');
  };

  const handleBackToList = () => {
    setViewMode("list");
    setDetailMode(null);
    setSelectedCandidateForDetail(null);
  };

  useEffect(() => {
    onDetailPanelOpen?.(!!detailMode);
  }, [detailMode]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!detailMode || !selectedCandidateForDetail) return;
      if (e.key === 'Escape') {
        handleCloseDetailPanel();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const currentIdx = filteredCandidates.findIndex(c => c.id === selectedCandidateForDetail.id);
        if (currentIdx === -1) return;
        const nextIdx = e.key === 'ArrowDown'
          ? Math.min(currentIdx + 1, filteredCandidates.length - 1)
          : Math.max(currentIdx - 1, 0);
        if (nextIdx !== currentIdx) {
          setSelectedCandidateForDetail(filteredCandidates[nextIdx]);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [detailMode, selectedCandidateForDetail, filteredCandidates]);

  const handleOpenPortal = (candidateId: string) => {
    const candidate = candidates.find((c) => c.candidateId === candidateId);
    if (candidate) {
      setDetailMode(null);
      setSelectedCandidateForDetail(candidate);
      setViewMode("portal");
    }
  };

  const handleClosePortal = () => {
    setViewMode("list");
    setSelectedCandidateForDetail(null);
  };

  const handleOpenPrehire = (candidateId: string) => {
    const candidate = candidates.find((c) => c.candidateId === candidateId);
    if (candidate) {
      setDetailMode(null);
      setSelectedCandidateForDetail(candidate);
      setViewMode("prehire");
    }
  };

  const handleBackFromPrehire = () => {
    setViewMode("list");
    setDetailMode('fullscreen');
  };

  const handleActionSelect = (action: string) => {
    handleActionsClose();

    // If action comes from row menu and candidate is not selected, select it
    if (
      selectedRowCandidate &&
      !selectedCandidates.has(selectedRowCandidate.id)
    ) {
      setSelectedCandidates(new Set([selectedRowCandidate.id]));
    }

    if (action === "Open Prehire") {
      const candidateId = selectedRowCandidate?.candidateId || 
        Array.from(selectedCandidates).map(id => candidates.find(c => c.id === id)?.candidateId).filter(Boolean)[0];
      if (candidateId) {
        handleOpenPrehire(candidateId);
      }
      return;
    } else if (action === "Disposition/Reject") {
      setDispositionModalOpen(true);
    } else if (action === "Email candidate" || action === "Email Candidate") {
      setEmailModalOpen(true);
    } else if (action === "Forward to another Requisition") {
      setForwardRequisitionModalOpen(true);
    } else if (action === "Forward to Preoffer Documents") {
      handleForwardToStatus("Preoffer Docs", "Preoffer Docs", "Pending (2)");
    } else if (action === "Forward to Verbal Offer") {
      handleForwardToStatus("Verbal Offer", "New Offer", "Completed");
    } else if (action === "Schedule Recruiter Interview") {
      handleForwardToStatus("Recruiter Interview", "Interview scheduled", "N/A");
    } else if (action === "Forward to Manager Interview") {
      handleForwardToStatus("Manager Interview", "Interview scheduled", "N/A");
    } else if (action === "Forward to Offer (Legal)") {
      handleForwardToStatus(
        "Offer (Legal)",
        "Offer Sent for Approval",
        "Completed",
      );
    } else if (action === "Generate Verbal Offer (Salary Calculator)") {
      setSalaryCalculatorOpen(true);
    } else if (action === "Create Legal Offer") {
      setCreateLegalOfferModalOpen(true);
    } else if (action === "Forward to PreOnboarding") {
      handleForwardToStatus("PreOnboarding", "New Offer", "Pending (11)");
    } else if (action === "Forward to Background Check") {
      handleForwardToStatus(
        "Background Check",
        "Background Check",
        "Completed",
      );
    } else if (action === "Accepted Offer") {
      handleForwardToStatus(
        "Offer (Legal)",
        "Offer Sent for Approval",
        "Completed",
      );
    } else if (action === "Rejected Offer") {
      handleForwardToStatus("Rejected / Withdraw", "N/A", "N/A");
    }
  };

  const handleForwardToStatus = async (
    newStatus: CandidateStatus,
    newSubStatus: SubStatus,
    newDocStatus: DocumentStatus,
  ) => {
    try {
      const allCandidates = await CandidateStorage.getAll();
      const now = new Date().toISOString();

      for (const candidateId of selectedCandidates) {
        const candidate = allCandidates.find((c) => c.id === candidateId);
        if (candidate) {
          const updatedCandidate = {
            ...candidate,
            status: newStatus,
            subStatus: newSubStatus,
            documentStatus: newDocStatus,
            updatedAt: now,
          };
          await CandidateStorage.update(candidateId, updatedCandidate);
        }
      }

      await loadCandidates();
      setSelectedCandidates(new Set());
    } catch (error) {
      console.error("Error forwarding candidates to status:", error);
      setSnackbar({ open: true, message: 'Failed to update candidate status. Please try again.', severity: 'error' });
    }
  };

  const handleDragStart = (candidate: Candidate) => {
    setDraggedCandidate(candidate);
  };

  const handleDragEnd = () => {
    setDraggedCandidate(null);
    setDragOverStatus(null);
  };

  const handleDragOver = (e: React.DragEvent, status: CandidateStatus) => {
    e.preventDefault();
    setDragOverStatus(status);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setDragOverStatus(null);
    }
  };

  const handleDrop = async (status: CandidateStatus) => {
    if (!draggedCandidate) return;

    if (draggedCandidate.status === status) {
      setDraggedCandidate(null);
      setDragOverStatus(null);
      return;
    }

    try {
      const statusDefaultsMap: {
        [key in CandidateStatus]: {
          subStatus: SubStatus;
          documentStatus: DocumentStatus;
        };
      } = {
        Prescreening: {
          subStatus: "Pending review",
          documentStatus: "Pending (11)",
        },
        "Preoffer Docs": {
          subStatus: "Pending documents",
          documentStatus: "Pending (2)",
        },
        "Verbal Offer": { subStatus: "Verbal offer pending", documentStatus: "Completed" },
        "Recruiter Interview": { subStatus: "Interview scheduled", documentStatus: "Completed" },
        "Manager Interview": { subStatus: "Interview scheduled", documentStatus: "Completed" },
        "Offer (Legal)": {
          subStatus: "Offer pending",
          documentStatus: "Completed",
        },
        PreOnboarding: {
          subStatus: "Pending start",
          documentStatus: "Pending (11)",
        },
        "Background Check": {
          subStatus: "Pending submission",
          documentStatus: "Completed",
        },
        "PreHire Validation": {
          subStatus: "Pending validation",
          documentStatus: "Completed",
        },
        "Ready for Hire": {
          subStatus: "Cleared for hire",
          documentStatus: "Completed",
        },
        "New Hire": { subStatus: "Hired", documentStatus: "Completed" },
        "Rejected / Withdraw": {
          subStatus: "Candidate withdrew",
          documentStatus: "Completed",
        },
      };

      const defaults = statusDefaultsMap[status];
      const now = new Date().toISOString();

      const updatedCandidate = {
        ...draggedCandidate,
        status: status,
        subStatus: defaults.subStatus,
        documentStatus: defaults.documentStatus,
        updatedAt: now,
      };

      await CandidateStorage.update(draggedCandidate.id, updatedCandidate);
      await loadCandidates();
    } catch (error) {
      console.error(
        "Error updating candidate status via drag-and-drop:",
        error,
      );
      setSnackbar({ open: true, message: 'Failed to update candidate status. Please try again.', severity: 'error' });
    } finally {
      setDraggedCandidate(null);
      setDragOverStatus(null);
    }
  };

  const handleDispositionSubmit = async () => {
    try {
      const allCandidates = await CandidateStorage.getAll();
      const now = new Date().toISOString();

      for (const candidateId of selectedCandidates) {
        const candidate = allCandidates.find((c) => c.id === candidateId);
        if (candidate) {
          const updatedCandidate = {
            ...candidate,
            status: "Rejected / Withdraw" as CandidateStatus,
            subStatus: "Candidate withdrew" as SubStatus,
            documentStatus: "N/A" as DocumentStatus,
            updatedAt: now,
          };
          await CandidateStorage.update(candidateId, updatedCandidate);
        }
      }

      await loadCandidates();
      setSelectedCandidates(new Set());
      setDispositionModalOpen(false);
      setSelectedRejectionReason(
        "Unsatisfactory Interview / Poor Communication",
      );
      setSelectedFeedback("No feedback");
    } catch (error) {
      console.error("Error rejecting candidates:", error);
      setSnackbar({ open: true, message: 'Failed to reject candidates. Please try again.', severity: 'error' });
    }
  };

  const handleMassRejectSubmit = async () => {
    try {
      const candidateIds = Array.from(selectedCandidates);
      const response = await fetch('/api/candidates/bulk-reject', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateIds,
          rejectionCategory: massRejectCategory,
          rejectionReason: massRejectReason || massRejectCategory,
          performedBy: 'System User',
        }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to bulk reject candidates');
      }
      
      await loadCandidates();
      setSelectedCandidates(new Set());
      setMassRejectModalOpen(false);
      setMassRejectCategory("Not Qualified");
      setMassRejectReason("");
      setMassRejectSendEmail(true);
    } catch (error) {
      console.error("Error mass rejecting candidates:", error);
      setSnackbar({ open: true, message: 'Failed to reject candidates. Please try again.', severity: 'error' });
    }
  };

  const handleEmailSubmit = () => {
    setEmailModalOpen(false);
    setEmailSubject("");
    setEmailMessage("");
    setEmailPriority("Normal");
  };

  const handleForwardRequisitionSubmit = async () => {
    try {
      const allCandidates = await CandidateStorage.getAll();
      const now = new Date().toISOString();

      for (const candidateId of selectedCandidates) {
        const candidate = allCandidates.find((c) => c.id === candidateId);
        if (candidate) {
          const updatedCandidate = {
            ...candidate,
            requisitionId: forwardSelectedReq,
            updatedAt: now,
          };
          await CandidateStorage.update(candidateId, updatedCandidate);
        }
      }

      await loadCandidates();
      setSelectedCandidates(new Set());
      setForwardRequisitionModalOpen(false);
      setSelectedRequisition(null as any);
      setForwardReason("");
    } catch (error) {
      console.error("Error forwarding candidates to requisition:", error);
      setSnackbar({ open: true, message: 'Failed to forward candidates. Please try again.', severity: 'error' });
    }
  };

  const handleClearSelection = () => {
    setSelectedCandidates(new Set());
  };

  const getActionsForSelectedStatus = (): string[] => {
    if (selectedStatus) {
      return getActionsForCandidateStatus(selectedStatus);
    }
    if (selectedCandidates.size > 0) {
      const selectedCandidatesList = Array.from(selectedCandidates)
        .map(id => candidates.find(c => c.id === id))
        .filter(Boolean);
      if (selectedCandidatesList.length === 0) return [];
      const statuses = new Set(selectedCandidatesList.map(c => getPipelineBucketStatus(c!) as CandidateStatus));
      if (statuses.size === 1) {
        return getActionsForCandidateStatus(Array.from(statuses)[0]);
      }
      return ["Email candidate", "Disposition/Reject"];
    }
    return [];
  };

  if (viewMode === "portal" && selectedCandidateForDetail) {
    return (
      <CandidatePortal
        candidate={selectedCandidateForDetail}
        onClose={handleClosePortal}
      />
    );
  }

  if (viewMode === "prehire" && selectedCandidateForDetail) {
    return (
      <CandidatePrehirePage
        candidate={selectedCandidateForDetail}
        onBack={handleBackFromPrehire}
      />
    );
  }

  const handleGenerateVerbalOfferFromDetail = (candidateId: string) => {
    setSelectedCandidates(new Set([candidateId]));
    setSalaryCalculatorOpen(true);
  };

  const handleCreateLegalOfferFromDetail = (candidateId: string) => {
    setSelectedCandidates(new Set([candidateId]));
    setCreateLegalOfferModalOpen(true);
  };

  const handleSendEmailFromDetail = (_candidateId: string) => {
    // placeholder — opens email compose overlay
  };

  const handleAddNoteFromDetail = (_candidateId: string) => {
    // placeholder — opens add note overlay
  };

  const handleInitiateBGCFromDetail = (_candidateId: string) => {
    // placeholder — opens BGC creation overlay
  };

  const handleRejectFromDetail = (_candidateId: string) => {
    // placeholder — opens reject confirmation overlay
  };

  const columns: DataTableColumn<Candidate>[] = [
    {
      id: "fullName",
      label: "Candidate",
      render: (candidate) => {
        return (
        <Box data-testid={`talent-pipeline__candidate-cell-${candidate.candidateId}`} sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-12)', minWidth: 'var(--spacing-176)' }}>
          {candidate.priority === 'High' && (
            <Tooltip title="High priority" placement="top">
              <Box sx={{
                width: 'var(--spacing-8)',
                height: 'var(--spacing-8)',
                borderRadius: 'var(--border-radius-pill)',
                background: 'var(--background-error-main)',
                flexShrink: 0,
              }} />
            </Tooltip>
          )}
          <Box sx={{ minWidth: 0 }}>
            <Typography data-testid={`talent-pipeline__candidate-name-${candidate.candidateId}`} className="font-style-9"
              sx={{
                color: "var(--text-primary-main)",
                cursor: "pointer",
                lineHeight: 1.3,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                "&:hover": { color: "var(--text-secondary-main)", textDecoration: "underline" },
              }}
              onClick={(e) => { e.stopPropagation(); handleCandidateClick(candidate); }}
            >
              {candidate.fullName}
            </Typography>
            <Typography className="font-style-9" sx={{ color: 'var(--text-disabled)', lineHeight: 1.2 }}>
              {candidate.candidateId}
            </Typography>
          </Box>
          {candidateBriefService.getBrief(candidate.candidateId) && (
            <Tooltip title="AI-style summary generated from profile + activity" placement="top">
              <Box sx={{
                width: 'var(--spacing-8)',
                height: 'var(--spacing-8)',
                borderRadius: 'var(--border-radius-pill)',
                background: 'var(--background-success-main)',
                flexShrink: 0,
              }} />
            </Tooltip>
          )}
        </Box>
        );
      },
    },
    {
      id: "email",
      label: "Contact",
      render: (candidate) => (
        <Box
          data-testid={`talent-pipeline__contact-cell-${candidate.candidateId}`}
          onClick={(e) => {
            e.stopPropagation();
            handleCandidateClick(candidate);
          }}
          sx={{
            cursor: 'pointer',
            '&:hover .contact-copy-btn': { opacity: 1 },
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
            <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)', lineHeight: 1.2 }}>
              {candidate.email}
            </Typography>
            {candidate.email && (
              <Tooltip title={copiedKey === `${candidate.candidateId}-email` ? 'Copied!' : 'Copy email'}>
                <IconButton
                  data-testid={`talent-pipeline__contact-copy-email-${candidate.candidateId}`}
                  size="small"
                  className="contact-copy-btn"
                  onClick={(e) => handleCopyToClipboard(e, candidate.email, 'Email', `${candidate.candidateId}-email`)}
                  sx={{
                    padding: 'var(--spacing-2)',
                    opacity: 0,
                    transition: 'opacity 0.15s',
                    color: copiedKey === `${candidate.candidateId}-email` ? 'var(--icon-success-main)' : 'var(--icon-neutral-main)',
                    '&:hover': { color: copiedKey === `${candidate.candidateId}-email` ? 'var(--icon-success-main)' : 'var(--icon-primary-main)', backgroundColor: 'var(--action-primary-hovered)' },
                  }}
                >
                  {copiedKey === `${candidate.candidateId}-email`
                    ? <CheckIcon sx={{ fontSize: 'var(--spacing-12)' }} />
                    : <ContentCopyIcon sx={{ fontSize: 'var(--spacing-12)' }} />}
                </IconButton>
              </Tooltip>
            )}
          </Box>
          {candidate.phone && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
              <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)', lineHeight: 1.2 }}>
                {candidate.phone?.replace(/^\+/, '')}
              </Typography>
              <Tooltip title={copiedKey === `${candidate.candidateId}-phone` ? 'Copied!' : 'Copy phone number'}>
                <IconButton
                  data-testid={`talent-pipeline__contact-copy-phone-${candidate.candidateId}`}
                  size="small"
                  className="contact-copy-btn"
                  onClick={(e) => handleCopyToClipboard(e, candidate.phone, 'Phone number', `${candidate.candidateId}-phone`)}
                  sx={{
                    padding: 'var(--spacing-2)',
                    opacity: 0,
                    transition: 'opacity 0.15s',
                    color: copiedKey === `${candidate.candidateId}-phone` ? 'var(--icon-success-main)' : 'var(--icon-neutral-main)',
                    '&:hover': { color: copiedKey === `${candidate.candidateId}-phone` ? 'var(--icon-success-main)' : 'var(--icon-primary-main)', backgroundColor: 'var(--action-primary-hovered)' },
                  }}
                >
                  {copiedKey === `${candidate.candidateId}-phone`
                    ? <CheckIcon sx={{ fontSize: 'var(--spacing-12)' }} />
                    : <ContentCopyIcon sx={{ fontSize: 'var(--spacing-12)' }} />}
                </IconButton>
              </Tooltip>
            </Box>
          )}
        </Box>
      ),
    },
    {
      id: "status",
      label: "Status",
      render: (candidate) => {
        const bucketed = getPipelineBucketStatus(candidate);
        const sc = activeStatusCards.find(c => c.status === bucketed);
        const fam = getStageExtendedFamily(bucketed);
        return (
          <Box
            data-testid={`talent-pipeline__status-chip-${candidate.candidateId}`}
            className="font-style-9"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: 'var(--spacing-24)',
              px: 'var(--spacing-12)',
              borderRadius: 'var(--border-radius-pill)',
              backgroundColor: `var(--background-extended-${fam}-soft)`,
              color: `var(--text-extended-${fam}-hard)`,
              whiteSpace: 'nowrap',
            }}
          >
            {sc?.label ?? bucketed}
          </Box>
        );
      },
    },
    {
      id: "subStatus",
      label: "Substatus",
      render: (candidate) => {
        const bucketed = getPipelineBucketStatus(candidate);
        const fam = getStageExtendedFamily(bucketed);
        return (
          <Box
            data-testid={`talent-pipeline__substatus-chip-${candidate.candidateId}`}
            className="font-style-9"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: 'var(--spacing-24)',
              px: 'var(--spacing-12)',
              borderRadius: 'var(--border-radius-pill)',
              backgroundColor: `var(--background-extended-${fam}-subtle)`,
              color: `var(--text-extended-${fam}-main)`,
              border: `var(--stroke-1) solid var(--border-extended-${fam}-soft)`,
              whiteSpace: 'nowrap',
            }}
          >
            {candidate.subStatus || '—'}
          </Box>
        );
      },
    },
    {
      id: "requisitionId",
      label: "Requisition ID",
      render: (candidate) => (
        <Tooltip title="View Requisition Details">
          <Box
            data-testid={`talent-pipeline__req-id-pill-${candidate.candidateId}`}
            role="button"
            onClick={(e) => {
              e.stopPropagation();
              if (onNavigateToRequisition) {
                onNavigateToRequisition(candidate.requisitionId);
              } else {
                const req = requisitions.find(r => r.requisitionId === candidate.requisitionId);
                if (req) handleRequisitionSelect(req);
                setReqPanelOpen(true);
                setFinderActiveTab('requisition');
              }
            }}
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 'var(--spacing-4)',
              px: 'var(--spacing-8)',
              py: 'var(--spacing-2)',
              borderRadius: 'var(--border-radius-pill)',
              border: 'var(--stroke-1) solid var(--border-secondary-soft)',
              backgroundColor: 'var(--background-secondary-subtle)',
              color: 'var(--text-secondary-main)',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              '&:hover': {
                backgroundColor: 'var(--background-secondary-soft)',
                borderColor: 'var(--border-secondary-main)',
              },
            }}
          >
            <Typography className="font-style-9" component="span" sx={{ color: 'inherit' }}>
              {candidate.requisitionId}
            </Typography>
            <Box
              component="span"
              sx={{
                display: 'inline-block',
                width: 'var(--spacing-12)',
                height: 'var(--spacing-12)',
                minWidth: 'var(--spacing-12)',
                flexShrink: 0,
                backgroundColor: 'currentColor',
                mask: `url("${ChevronRightBorderFilledUrl}") no-repeat center`,
                maskSize: 'contain',
                WebkitMask: `url("${ChevronRightBorderFilledUrl}") no-repeat center`,
                WebkitMaskSize: 'contain',
              }}
            />
          </Box>
        </Tooltip>
      ),
    },
    {
      id: "applicationId",
      label: "Application ID",
      render: (candidate) => (
        <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)' }}>
          {candidate.applicationId}
        </Typography>
      ),
    },
    {
      id: "applicationDate",
      label: "Application Date",
      render: (candidate) => (
        <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)' }}>
          {formatIqorDate(candidate.applicationDate)}
        </Typography>
      ),
    },
    {
      id: "client",
      label: "Profit Center",
      render: (candidate) => (
        <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)' }}>
          {candidate.profitCenter}
        </Typography>
      ),
    },
    {
      id: "workLocation",
      label: "Work Location",
      render: (candidate) => (
        <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)' }}>
          {candidate.workLocation}
        </Typography>
      ),
    },
    {
      id: "hiringManager",
      label: "Hiring Manager",
      render: (candidate) => (
        <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)' }}>
          {candidate.hiringManager}
        </Typography>
      ),
    },
    {
      id: "requisitionOwner",
      label: "Requisition Owner",
      render: (candidate) => (
        <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)' }}>
          {candidate.requisitionOwner}
        </Typography>
      ),
    },
    {
      id: "documentStatus",
      label: "Documents",
      render: (candidate) => {
        const docColor = getDocumentStatusColor(candidate.documentStatus);
        const progressMap: Record<string, number> = {
          'Complete': 100, 'Completed': 100, 'Submitted': 80, 'Pending': 40, 'Pending (11)': 30, 'Missing': 10, 'N/A': 0, 'Partially Complete': 60,
        };
        const progress = progressMap[candidate.documentStatus] ?? 50;
        const barColor = progress === 100 ? 'var(--background-success-main)' : progress >= 60 ? 'var(--background-secondary-main)' : progress >= 30 ? 'var(--icon-extended-orange-soft)' : 'var(--icon-error-soft)';
        return (
          <Box sx={{ minWidth: 'var(--spacing-112)' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 'var(--spacing-4)', alignItems: 'center' }}>
              <Typography className="font-style-9" sx={{ color: docColor.text }}>
                {candidate.documentStatus}
              </Typography>
              <Typography className="font-style-9" sx={{ color: 'var(--text-disabled)', background: 'var(--background-neutral-subtle)', borderRadius: 'var(--border-radius-4)', px: 'var(--spacing-4)', py: 'var(--spacing-2)' }}>
                {progress}%
              </Typography>
            </Box>
            <Box sx={{
              height: 'var(--spacing-8)',
              borderRadius: 'var(--border-radius-4)',
              background: 'var(--background-neutral-soft)',
              overflow: 'hidden',
            }}>
              <Box sx={{
                height: '100%',
                width: `${progress}%`,
                borderRadius: 'var(--border-radius-4)',
                background: barColor,
                transition: 'width .3s ease',
              }} />
            </Box>
          </Box>
        );
      },
    },
    {
      id: "daysInStage",
      label: "Days",
      render: (candidate) => {
        const days = Math.floor((Date.now() - new Date(candidate.updatedAt || candidate.createdAt).getTime()) / 86400000);
        const urgency = days > 14 ? 'var(--background-error-main)' : days > 7 ? 'var(--background-extended-orange-main)' : 'var(--text-disabled)';
        return (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
            {days > 7 && <Box sx={{ width: 'var(--spacing-8)', height: 'var(--spacing-8)', borderRadius: 'var(--border-radius-pill)', background: urgency, flexShrink: 0 }} />}
            <Typography className="font-style-9" sx={{ color: urgency }}>
              {days} {days === 1 ? 'Day' : 'Days'}
            </Typography>
          </Box>
        );
      },
    },
    {
      id: "targetHireDate",
      label: "Target Hire Date",
      render: (candidate) => (
        <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)' }}>
          {formatIqorDate(candidate.targetHireDate)}
        </Typography>
      ),
    },
  ];

  const activeReqFilter = activeReqFilterEarly;

  const displayColumns = columns;

  const pipelineStats = (() => {
    const totalFTE = requisitions.reduce((sum, r) => {
      const val = parseFloat(r.fte || r.numberOfOpenings || '0');
      return sum + (isNaN(val) ? 0 : val);
    }, 0);
    const totalCandidates = filteredCandidates.length;
    const totalHired = filteredCandidates.filter(c => c.status === 'New Hire').length;
    const totalRejectedWithdrew = filteredCandidates.filter(c => c.status === 'Rejected / Withdraw').length;
    return { totalFTE, totalCandidates, totalHired, totalRejectedWithdrew };
  })();

  const sortedCandidates = useMemo(() => {
    if (!tableSortBy) return filteredCandidates;
    return [...filteredCandidates].sort((a, b) => {
      const aVal = String((a as any)[tableSortBy] ?? '');
      const bVal = String((b as any)[tableSortBy] ?? '');
      const cmp = aVal.localeCompare(bVal);
      return tableSortOrder === 'asc' ? cmp : -cmp;
    });
  }, [filteredCandidates, tableSortBy, tableSortOrder]);

  useEffect(() => {
    setTablePage(0);
  }, [filteredCandidates]);

  const pagedCandidates = useMemo(() => {
    const start = tablePage * tableRowsPerPage;
    return sortedCandidates.slice(start, start + tableRowsPerPage);
  }, [sortedCandidates, tablePage, tableRowsPerPage]);

  // Candidate counts per typology, scoped to the open-requisition pool (same
  // base set the page shows by default), used on the typology cards.
  const typologyCounts = useMemo(() => {
    const openReqIds = new Set(
      requisitions.filter((r) => r.status === 'Open').map((r) => r.requisitionId),
    );
    const realReqIds = new Set(requisitions.map((r) => r.requisitionId));
    const base = candidates.filter((c) => openReqIds.has(c.requisitionId));
    let hourly = 0;
    let salaried = 0;
    for (const c of base) {
      if (getCandidateCategory(c) === 'Agent/Hourly') hourly += 1;
      else salaried += 1;
    }
    const notAssigned = candidates.filter((c) => isUnassignedCandidate(c, realReqIds)).length;
    return { all: hourly + salaried, hourly, salaried, notAssigned };
  }, [candidates, requisitions]);

  // Typology cards (Requisitions summary-card style). Selecting one filters the
  // candidate list and reveals the lifecycle stepper below.
  const typologyCards: Array<{
    key: string;
    mode: PipelineMode | null;
    label: string;
    count: number;
    icon: string;
    unselected: { bg: string; iconBg: string; iconColor: string; text: string };
    selected: { bg: string; iconBg: string; iconColor: string; text: string };
  }> = [
    {
      key: 'hourly',
      mode: 'Agent/Hourly',
      label: 'Hourly / Agent Candidates',
      count: typologyCounts.hourly,
      icon: RequisitionAgentHourlyBorderFilledUrl,
      unselected: { bg: 'var(--background-paper-soft)', iconBg: 'var(--background-paper-main)', iconColor: 'var(--icon-primary-main)', text: 'var(--text-primary-main)' },
      selected: { bg: 'var(--background-extended-teal-main)', iconBg: 'var(--background-paper-main)', iconColor: 'var(--icon-extended-teal-hard)', text: 'var(--text-softer)' },
    },
    {
      key: 'salaried',
      mode: 'Exempt',
      label: 'Salaried / Exempt Candidates',
      count: typologyCounts.salaried,
      icon: RequisitionExemptSalariedBorderFilledUrl,
      unselected: { bg: 'var(--background-paper-soft)', iconBg: 'var(--background-paper-main)', iconColor: 'var(--icon-primary-main)', text: 'var(--text-primary-main)' },
      selected: { bg: 'var(--background-extended-yellow-main)', iconBg: 'var(--background-paper-main)', iconColor: 'var(--icon-extended-yellow-hard)', text: 'var(--text-softer)' },
    },
    {
      key: 'not-assigned',
      mode: 'NotAssigned',
      label: 'Not Assigned Candidates',
      count: typologyCounts.notAssigned,
      icon: DirectorySearchBorderFilledUrl,
      unselected: { bg: 'var(--background-paper-soft)', iconBg: 'var(--background-paper-main)', iconColor: 'var(--icon-primary-main)', text: 'var(--text-primary-main)' },
      selected: { bg: 'var(--background-extended-blue-main)', iconBg: 'var(--background-paper-main)', iconColor: 'var(--icon-extended-blue-hard)', text: 'var(--text-softer)' },
    },
  ];

  // Lifecycle stepper stages for the selected typology. Derived from
  // activeStatusCards (the single source of truth that already differs for
  // Exempt vs Agent/Hourly), with the terminal Rejected / Withdraw bucket
  // appended last (full name shown). All statuses align with getStatusCount.
  const lifecycleStages: Array<{ label: string; status: CandidateStatus; icon: string }> = [
    ...activeStatusCards
      .filter((card) => card.status !== 'Rejected / Withdraw')
      .map((card) => ({ label: card.label, status: card.status, icon: stageIconMap[card.icon] })),
    { label: 'Rejected / Withdraw', status: 'Rejected / Withdraw' as CandidateStatus, icon: stageIconMap['DeleteFilled'] },
  ];

  // Nav-bar data passed to CandidateDetailPanel — pre-shaped so the panel
  // doesn't need to know about TalentPipeline's internal structures.
  const panelTypologyOptions = typologyCards.map((c) => ({
    key: c.key,
    mode: c.mode ?? 'NotAssigned',
    label: c.label,
    count: c.count,
    iconUrl: c.icon,
    colors: {
      selectedBg: c.selected.bg,
      selectedIconBg: c.selected.iconBg,
      selectedIconColor: c.selected.iconColor,
      selectedText: c.selected.text,
      unselectedBg: c.unselected.bg,
    },
  }));

  const panelStageOptions = lifecycleStages.map((s) => ({
    label: s.label,
    status: s.status as string,
    count: getStatusCount(s.status),
  }));

  // Stepper accent — the extended color palette assigned to the active typology
  // (teal for Hourly/Agent, yellow for Salaried/Exempt). Resting steps carry the
  // typology color; the selected step pops in navy (primary).
  const stepperAccent =
    pipelineMode === 'Exempt' || pipelineMode === 'Confidential'
      ? {
          hard: 'var(--text-extended-yellow-hard)',
          textMain: 'var(--text-extended-yellow-main)',
          iconMain: 'var(--icon-extended-yellow-main)',
          circleBg: 'var(--background-extended-yellow-soft)',
          hardBg: 'var(--background-extended-yellow-hard)',
          hardIcon: 'var(--icon-extended-yellow-hard)',
        }
      : {
          hard: 'var(--text-extended-teal-hard)',
          textMain: 'var(--text-extended-teal-main)',
          iconMain: 'var(--icon-extended-teal-main)',
          circleBg: 'var(--background-extended-teal-soft)',
          hardBg: 'var(--background-extended-teal-hard)',
          hardIcon: 'var(--icon-extended-teal-hard)',
        };

  // Requisition Finder (list-only) — placed beside the candidate table / empty
  // state so its height matches the table. Filtering is driven by the page's
  // top cards (typology) and Table Filters (Country / Work Location / Profit Center).
  const finderNode = (
    <Collapse
      in={reqPanelOpen}
      orientation="vertical"
      timeout={300}
      mountOnEnter
      unmountOnExit
      data-testid="talent-pipeline__finder-collapse"
      sx={{
        flexShrink: 0,
        alignSelf: 'stretch',
        minHeight: 0,
        mr: reqPanelOpen ? 'var(--spacing-14)' : 0,
        '& .MuiCollapse-wrapper': { height: '100%' },
        '& .MuiCollapse-wrapperInner': { height: '100%' },
      }}
    >
      <Box
        data-testid="talent-pipeline__finder-section"
        sx={{
          flexShrink: 0,
          height: '100%',
          minHeight: 0,
          display: 'flex',
        }}
      >
        <RequisitionWidget
          listOnly
          onRequisitionClick={handleRequisitionSelect}
          onRequisitionIdClick={onNavigateToRequisition}
          selectedRequisitionId={selectedRequisition?.requisitionId ?? null}
          onClose={() => setReqPanelOpen(false)}
          externalTypology={pipelineMode === 'NotAssigned' ? null : pipelineMode}
          externalCountry={filterCandidateCountry}
          externalWorkLocation={filterWorkLocation}
          externalProfitCenter={filterProfitCenter}
          candidateCounts={candidateCountsByReqId}
        />
      </Box>
    </Collapse>
  );

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden' }}>
      {/* Full-width header: typology cards + lifecycle stepper */}
      <Box
        data-testid="talent-pipeline__full-width-header"
        sx={{ pb: 'var(--spacing-16)', display: 'flex', flexDirection: 'column', gap: 'var(--spacing-16)', flexShrink: 0 }}
      >
        {/* Header — Title + Count (left), actions (right) */}
        <Box data-testid="talent-pipeline__header" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--spacing-12)', flexWrap: 'wrap' }}>
          <Box data-testid="talent-pipeline__header-left" sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)', flexWrap: 'wrap' }}>
            <Typography className="font-style-16" sx={{ color: 'var(--text-primary-main)', lineHeight: 1.167 }}>
              Talent Pipeline
            </Typography>
            <Typography className="font-style-9" sx={{ color: 'var(--text-primary-soft)' }}>
              {filteredCandidates.length} {filteredCandidates.length === 1 ? 'Record' : 'Records'}
            </Typography>
            {Boolean(
              selectedStatus ||
              filterCandidateCountry ||
              filterWorkLocation ||
              filterProfitCenter ||
              selectedRequisition,
            ) && (
              <IqorSecondaryButton
                className="font-style-9"
                size="small"
                endIcon={<CloseIcon />}
                onClick={handleClearPipelineFilters}
                data-testid="talent-pipeline__clear-filters-button"
                sx={{
                  whiteSpace: 'nowrap',
                  backgroundColor: 'var(--background-secondary-soft)',
                  color: 'var(--text-secondary-hard)',
                  '& .MuiButton-endIcon': { color: 'var(--text-secondary-hard)' },
                  '&:hover': {
                    backgroundColor: 'var(--action-secondary-hovered)',
                    color: 'var(--text-secondary-hard)',
                  },
                }}
              >
                Clear Filters
              </IqorSecondaryButton>
            )}
          </Box>
          {/* Header actions (right): Export + Add Candidate */}
          <Box data-testid="talent-pipeline__action-bar" sx={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 'var(--spacing-12)' }}>
            <IqorPrimaryButton data-testid="talent-pipeline__export-button"
              startIcon={<Box component="span" sx={{ display: 'inline-block', width: 'var(--spacing-20)', height: 'var(--spacing-20)', minWidth: 'var(--spacing-18)', minHeight: 'var(--spacing-18)', flexShrink: 0, backgroundColor: 'currentColor', mask: `url("${DownloadBorderFilledUrl}") no-repeat center`, maskSize: 'contain', WebkitMask: `url("${DownloadBorderFilledUrl}") no-repeat center`, WebkitMaskSize: 'contain' }} />}
              onClick={() => exportCandidatesToCSV(filteredCandidates)}
              sx={{ whiteSpace: 'nowrap', backgroundColor: 'transparent', color: 'var(--text-primary-main)', border: 'var(--stroke-1) solid var(--background-primary-main)', '&:hover': { backgroundColor: 'var(--action-primary-hovered-surface)' } }}
            >
              Export
            </IqorPrimaryButton>
            <IqorPrimaryButton data-testid="talent-pipeline__new-candidate-button"
              onClick={() => setNewCandidateOpen(true)}
              startIcon={<Box component="span" sx={{ display: 'inline-block', width: 'var(--spacing-20)', height: 'var(--spacing-20)', minWidth: 'var(--spacing-18)', minHeight: 'var(--spacing-18)', flexShrink: 0, backgroundColor: 'currentColor', mask: `url("${NewBorderFilledUrl}") no-repeat center`, maskSize: 'contain', WebkitMask: `url("${NewBorderFilledUrl}") no-repeat center`, WebkitMaskSize: 'contain' }} />}
              sx={{ whiteSpace: 'nowrap', backgroundColor: 'var(--background-primary-main)', color: 'var(--text-softer)', border: 'var(--stroke-1) solid var(--background-primary-main)', '&:hover': { backgroundColor: 'var(--action-primary-hovered-surface)', color: 'var(--text-primary-main)', borderColor: 'var(--action-primary-hovered-surface)', '& .MuiButton-startIcon > span': { backgroundColor: 'var(--icon-primary-main)' } } }}
            >
              Add Candidate
            </IqorPrimaryButton>
          </Box>
        </Box>
        {/* Typology Cards Row */}
        <Box
          data-testid="talent-pipeline__typology-cards-row"
          sx={{ display: 'flex', gap: 'var(--spacing-16)', flexWrap: 'wrap' }}
        >
          {typologyCards.map((card) => {
            const isSelected = pipelineMode === card.mode;
            const tokens = isSelected ? card.selected : card.unselected;
            return (
              <Box
                key={card.key}
                data-testid={`talent-pipeline__typology-card-${card.key}`}
                onClick={() => handleTypologyClick(card.mode)}
                sx={{
                  flex: '1 1 var(--spacing-240)',
                  minWidth: 'var(--spacing-240)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 'var(--spacing-12)',
                  px: 'var(--spacing-16)',
                  py: 'var(--spacing-12)',
                  backgroundColor: tokens.bg,
                  borderRadius: 'var(--border-radius-12)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease-in-out',
                  '&:hover': { opacity: 0.85 },
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-12)' }}>
                  <Box sx={{ width: 'var(--spacing-40)', height: 'var(--spacing-40)', borderRadius: 'var(--border-radius-pill)', backgroundColor: tokens.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Box component="span" sx={{ display: 'inline-block', width: 'var(--spacing-20)', height: 'var(--spacing-20)', minWidth: 'var(--spacing-20)', minHeight: 'var(--spacing-20)', flexShrink: 0, backgroundColor: tokens.iconColor, mask: `url("${card.icon}") no-repeat center`, maskSize: 'contain', WebkitMask: `url("${card.icon}") no-repeat center`, WebkitMaskSize: 'contain' }} />
                  </Box>
                  <Box className="font-style-14" sx={{ color: tokens.text, lineHeight: 1.3 }}>{card.label}</Box>
                </Box>
                <Box className="font-style-16" sx={{ color: tokens.text, flexShrink: 0 }}>{card.count}</Box>
              </Box>
            );
          })}
        </Box>
        {/* Lifecycle Stepper */}
        {pipelineMode && pipelineMode !== 'NotAssigned' && (
          <Box
            data-testid="talent-pipeline__lifecycle-stepper"
            role="group"
            aria-label="Recruitment journey stages"
            ref={stepperScrollRef}
            onPointerDown={handleStepperPointerDown}
            onPointerMove={handleStepperPointerMove}
            onPointerUp={handleStepperPointerUp}
            onPointerLeave={handleStepperPointerUp}
            sx={{
              display: 'flex',
              alignItems: 'stretch',
              gap: 'var(--spacing-8)',
              overflowX: 'auto',
              cursor: 'grab',
              userSelect: 'none',
              touchAction: 'pan-x',
              '&:active': { cursor: 'grabbing' },
              px: 'var(--spacing-8)',
              py: 'var(--spacing-8)',
              mx: 'calc(-1 * var(--spacing-8))',
              my: 'calc(-1 * var(--spacing-8))',
              '&::-webkit-scrollbar': { display: 'none' },
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
            }}
          >
            {lifecycleStages.map((stage, idx) => {
              const count = getStatusCount(stage.status);
              const isSelected = selectedStatus === stage.status;
              const isRejected = stage.status === 'Rejected / Withdraw';
              const accentTextHard = isRejected ? 'var(--text-extended-red-hard)' : stepperAccent.hard;
              const cardBg = isSelected
                ? (isRejected ? 'var(--background-extended-red-subtle)' : stepperAccent.hardBg)
                : 'var(--background-paper-main)';
              const iconColor = isSelected
                ? (isRejected ? 'var(--icon-extended-red-hard)' : stepperAccent.hardIcon)
                : (isRejected ? 'var(--icon-extended-red-hard)' : stepperAccent.iconMain);
              const numberColor = isSelected
                ? (isRejected ? 'var(--text-extended-red-hard)' : 'var(--text-softer)')
                : (isRejected ? 'var(--text-extended-red-hard)' : stepperAccent.textMain);
              const labelColor = isSelected && !isRejected ? 'var(--text-softer)' : (isRejected ? 'var(--text-extended-red-hard)' : accentTextHard);
              const iconCircleBg = isSelected
                ? (isRejected ? 'var(--background-extended-red-soft)' : 'var(--background-paper-main)')
                : (isRejected ? 'var(--background-extended-red-soft)' : stepperAccent.circleBg);
              const isDropTarget = draggedCandidate !== null && dragOverStatus === stage.status;
              const isDimmedByDrag = draggedCandidate !== null && dragOverStatus !== stage.status;
              return (
                <Fragment key={stage.status}>
                  <Box
                    role="button"
                    tabIndex={0}
                    aria-pressed={isSelected}
                    aria-dropeffect={draggedCandidate ? 'move' : 'none'}
                    aria-label={`${stage.label}: ${count} ${count === 1 ? 'candidate' : 'candidates'}`}
                    data-testid={`talent-pipeline__lifecycle-step-${stage.status.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`}
                    onClick={() => { if (stepperDrag.current.moved) return; handleCardClick(stage.status); }}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleCardClick(stage.status); } }}
                    onDragOver={(e) => handleDragOver(e, stage.status)}
                    onDrop={() => handleDrop(stage.status)}
                    onDragLeave={handleDragLeave}
                    sx={{
                      position: 'relative',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 'var(--spacing-4)',
                      cursor: draggedCandidate ? 'copy' : 'pointer',
                      flex: '1 1 0',
                      minWidth: 'var(--spacing-112)',
                      px: 'var(--spacing-8)',
                      py: 'var(--spacing-16)',
                      borderRadius: 'var(--border-radius-12)',
                      backgroundColor: isDropTarget ? 'var(--background-primary-subtle)' : cardBg,
                      boxShadow: isSelected ? 'var(--shadow-3)' : 'var(--shadow-1)',
                      transition: 'transform 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease, opacity 0.15s ease, outline 0.1s ease',
                      outline: isDropTarget ? '2px dashed var(--border-primary-main)' : 'none',
                      outlineOffset: '-2px',
                      opacity: isDimmedByDrag ? 0.45 : 1,
                      transform: isDropTarget ? 'translateY(calc(-1 * var(--spacing-4))) scale(1.02)' : undefined,
                      '&:hover': draggedCandidate ? {} : { transform: 'translateY(calc(-1 * var(--spacing-4)))', boxShadow: 'var(--shadow-3)' },
                      '&:focus-visible': { boxShadow: '0 0 0 var(--stroke-2) var(--border-primary-soft)' },
                    }}
                  >
                    <Box className="font-style-9" sx={{ color: labelColor, textAlign: 'center', lineHeight: 1.2 }}>{stage.label}</Box>
                    <Box className="font-style-18" component="span" sx={{ color: numberColor }}>{count}</Box>
                  </Box>
                </Fragment>
              );
            })}
          </Box>
        )}
      </Box>
    <Box ref={contentContainerRef} data-testid="talent-pipeline__root" sx={{ display: 'flex', gap: 0, flex: 1, minHeight: 0, overflow: 'hidden' }}>

      {/* Content Area — narrows when split so the detail panel can take the right side */}
      <Box data-testid="talent-pipeline__content-region" sx={{
        flex: detailMode === 'split' ? '0 0 auto' : 1,
        width: detailMode === 'split' ? 'min(45%, 560px)' : '100%',
        minWidth: detailMode === 'split' ? '320px' : 0,
        transition: 'width 0.25s ease',
        height: '100%',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--spacing-12)',
        overflowX: 'hidden',
        mt: 0,
        mb: 0,
        pt: 0,
        pb: 0,
      }}>

      {(!selectedRequisition && !showAllCandidates) ? (
        <Box sx={{ display: 'flex', flex: 1, minHeight: 0 }}>
        {finderNode}
        <Box data-testid="talent-pipeline__empty-state" sx={{
          background: 'var(--background-paper-main)',
          border: 'var(--stroke-1) solid var(--border-neutral-soft)',
          borderRadius: 'var(--border-radius-12)',
          padding: 'var(--spacing-80) var(--spacing-40)',
          textAlign: 'center',
          boxShadow: 'var(--shadow-1)',
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <Box
            component="span"
            sx={{
              display: 'inline-block',
              width: "var(--spacing-48)",
              height: "var(--spacing-48)",
              minWidth: "var(--spacing-48)",
              minHeight: "var(--spacing-48)",
              flexShrink: 0,
              backgroundColor: 'var(--action-disabled)',
              mask: `url("${ListViewBorderFilledUrl}") no-repeat center`,
              maskSize: 'contain',
              WebkitMask: `url("${ListViewBorderFilledUrl}") no-repeat center`,
              WebkitMaskSize: 'contain',
            }}
          />
          <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)', mt: 'var(--spacing-16)' }}>
            Select a Requisition
          </Typography>
          <Typography className="font-style-9" sx={{ color: 'var(--text-disabled)', mt: 'var(--spacing-8)', maxWidth: "var(--spacing-448)"}}>
            Choose an open requisition to view its candidates and pipeline stages.
          </Typography>
        </Box>
        </Box>
      ) : (
      <>


      {/* Actions Menu */}
      <Menu
        data-testid="talent-pipeline__bulk-actions-menu"
        anchorEl={actionsAnchorEl}
        open={Boolean(actionsAnchorEl)}
        onClose={handleActionsClose}
        sx={{
          "& .MuiPaper-root": {
            border: "var(--stroke-1) solid var(--border-neutral-subtle)",
            borderRadius: 'var(--border-radius-12)',
            boxShadow: "var(--shadow-4)",
            minWidth: 'var(--spacing-176)',
            mt: 'var(--spacing-4)',
            py: 'var(--spacing-4)',
          },
        }}
      >
        {getActionsForSelectedStatus().map((action) => (
          <MenuItem data-testid={`talent-pipeline__bulk-action-item-${action.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`} className="font-style-10"
            key={action}
            onClick={() => handleActionSelect(action)}
            sx={{
              color: "var(--text-primary-main)",
              py: 'var(--spacing-8)',
              px: 'var(--spacing-16)',
              transition: 'all .12s',
              "&:hover": {
                backgroundColor: "var(--background-info-subtle)",
                color: 'var(--text-secondary-hard)',
              },
            }}
          >
            {action}
          </MenuItem>
        ))}
      </Menu>

      {/* Row Actions Menu */}
      <Menu
        data-testid="talent-pipeline__row-actions-menu"
        anchorEl={rowActionsAnchorEl}
        open={Boolean(rowActionsAnchorEl)}
        onClose={handleRowActionsClose}
        MenuListProps={{
          onMouseLeave: handleRowActionsClose,
        }}
        sx={{
          "& .MuiPaper-root": {
            border: "var(--stroke-1) solid var(--border-neutral-subtle)",
            borderRadius: 'var(--border-radius-12)',
            boxShadow: "var(--shadow-4)",
            minWidth: 'var(--spacing-176)',
            mt: 'var(--spacing-4)',
            py: 'var(--spacing-4)',
          },
        }}
      >
        {selectedRowCandidate &&
          getActionsForCandidateStatus(getPipelineBucketStatus(selectedRowCandidate) as CandidateStatus).map(
            (action) => (
              <MenuItem data-testid={`talent-pipeline__row-action-item-${action.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`} className="font-style-10"
                key={action}
                onClick={() => {
                  handleActionSelect(action);
                  handleRowActionsClose();
                }}
                sx={{
                  color: "var(--text-primary-main)",
                  py: 'var(--spacing-8)',
                  px: 'var(--spacing-16)',
                  transition: 'all .12s',
                  "&:hover": {
                    backgroundColor: "var(--background-info-subtle)",
                    color: 'var(--text-secondary-hard)',
                  },
                }}
              >
                {action}
              </MenuItem>
            ),
          )}
      </Menu>


      {/* Table Filters Bar */}
      <Box
        data-testid="talent-pipeline__table-filters"
        sx={{
          display: detailMode === 'split' ? 'none' : 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 'var(--spacing-12)',
          flexWrap: 'wrap',
          mb: 'var(--spacing-12)',
          flexShrink: 0,
        }}
      >
        {/* Left: Requisitions Finder toggle + Search bar */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)', flex: '1 1 var(--spacing-288)', minWidth: 'var(--spacing-240)', maxWidth: 'var(--spacing-448)' }}>
        {pipelineMode !== 'NotAssigned' && (
        <Tooltip title={reqPanelOpen ? 'Hide Requisitions Finder' : 'Show Requisitions Finder'}>
          <IqorPrimaryButton
            data-testid="talent-pipeline__finder-toggle-button"
            onClick={() => setReqPanelOpen((prev) => !prev)}
            startIcon={
              <Box
                component="span"
                sx={{
                  display: 'inline-block',
                  width: 'var(--spacing-20)',
                  height: 'var(--spacing-20)',
                  minWidth: 'var(--spacing-18)',
                  minHeight: 'var(--spacing-18)',
                  flexShrink: 0,
                  backgroundColor: 'currentColor',
                  mask: `url("${reqPanelOpen ? CollapseVerticalBorderFilledUrl : ExpandVerticalBorderFilledUrl}") no-repeat center`,
                  maskSize: 'contain',
                  WebkitMask: `url("${reqPanelOpen ? CollapseVerticalBorderFilledUrl : ExpandVerticalBorderFilledUrl}") no-repeat center`,
                  WebkitMaskSize: 'contain',
                }}
              />
            }
            sx={{
              flexShrink: 0,
              whiteSpace: 'nowrap',
              backgroundColor: 'transparent',
              color: 'var(--text-primary-main)',
              border: 'var(--stroke-1) solid var(--background-primary-main)',
              '&:hover': { backgroundColor: 'var(--action-primary-hovered-surface)' },
            }}
          >
            {reqPanelOpen ? 'Hide Requisitions' : 'View Requisitions'}
          </IqorPrimaryButton>
        </Tooltip>
        )}
        <TextField
          size="small"
          placeholder="Search candidates..."
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          data-testid="talent-pipeline__table-filters-search"
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Box
                    component="span"
                    sx={{
                      display: 'inline-block',
                      width: 'var(--spacing-20)',
                      height: 'var(--spacing-20)',
                      minWidth: 'var(--spacing-20)',
                      minHeight: 'var(--spacing-20)',
                      flexShrink: 0,
                      backgroundColor: 'var(--icon-neutral-main)',
                      mask: `url("${SearchBorderFilledUrl}") no-repeat center`,
                      maskSize: 'contain',
                      WebkitMask: `url("${SearchBorderFilledUrl}") no-repeat center`,
                      WebkitMaskSize: 'contain',
                    }}
                  />
                </InputAdornment>
              ),
              className: 'font-style-9',
            },
          }}
          sx={{
            flex: 1,
            minWidth: 0,
            '& .MuiOutlinedInput-root': {
              borderRadius: 'var(--border-radius-pill)',
              height: 'var(--spacing-40)',
              backgroundColor: 'transparent',
              border: 'var(--stroke-1) solid var(--border-primary-soft)',
              color: 'var(--text-primary-soft)',
              paddingLeft: 'var(--spacing-12)',
              paddingTop: 'var(--spacing-8)',
              paddingBottom: 'var(--spacing-8)',
              overflow: 'hidden',
              '& fieldset': { border: 'none', borderRadius: 'var(--border-radius-pill)' },
              '&:hover': {
                backgroundColor: 'var(--action-primary-hovered-surface)',
                '& .MuiInputBase-input': { color: 'var(--text-primary-main)' },
              },
              '&.Mui-focused': { borderColor: 'var(--border-primary-soft)' },
              '& .MuiInputBase-input': {
                padding: 0,
                color: 'var(--text-primary-soft)',
                '&::placeholder': { color: 'var(--text-primary-soft)', opacity: 1 },
              },
            },
          }}
        />
        </Box>

        {/* Right: Filters button + Drawer */}
        <Box sx={{ display: 'flex', gap: 'var(--spacing-8)', flexWrap: 'wrap', alignItems: 'center' }}>
          <Tooltip title="Advanced Search" arrow>
            <Badge
              badgeContent={countActiveFilters(widgetFilters) > 0 ? countActiveFilters(widgetFilters) : 0}
              invisible={countActiveFilters(widgetFilters) === 0}
              data-testid="talent-pipeline__filter-active-badge"
              anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
              sx={{
                '& .MuiBadge-badge': {
                  backgroundColor: 'var(--background-primary-main)',
                  color: 'var(--text-softer)',
                },
              }}
            >
              <IqorSecondaryButton
                className="font-style-9"
                size="small"
                onClick={() => {
                  setDraftFilters({ ...widgetFilters });
                  setFiltersOpen(true);
                }}
                aria-label="Advanced Search"
                data-testid="talent-pipeline__open-filters-button"
                startIcon={
                  <Box
                    component="span"
                    sx={{
                      display: 'inline-block',
                      width: 'var(--spacing-16)',
                      height: 'var(--spacing-16)',
                      backgroundColor: 'var(--icon-primary-main)',
                      mask: `url("${FilterListFilledUrl}") no-repeat center`,
                      maskSize: 'contain',
                      WebkitMask: `url("${FilterListFilledUrl}") no-repeat center`,
                      WebkitMaskSize: 'contain',
                    }}
                  />
                }
                sx={{
                  whiteSpace: 'nowrap',
                  height: 'var(--spacing-40)',
                  py: 'var(--spacing-8)',
                  px: 'var(--spacing-16)',
                  backgroundColor: filtersOpen ? 'var(--action-primary-hovered-surface)' : 'var(--background-primary-soft)',
                  color: 'var(--text-primary-main)',
                  '&:hover': {
                    backgroundColor: 'var(--action-primary-hovered-surface)',
                    color: 'var(--text-primary-main)',
                  },
                }}
              >
                Filters
              </IqorSecondaryButton>
            </Badge>
          </Tooltip>
          <Drawer
            anchor="right"
            open={filtersOpen}
            onClose={() => setFiltersOpen(false)}
            data-testid="talent-pipeline__filters-drawer"
            slotProps={{
              paper: {
                sx: {
                  width: { xs: '100vw', sm: 'var(--spacing-512)' },
                  maxWidth: '100vw',
                  padding: 'var(--spacing-24)',
                  boxShadow: 'var(--shadow-2)',
                  display: 'flex',
                  flexDirection: 'column',
                  borderTopLeftRadius: 'var(--border-radius-16)',
                  borderBottomLeftRadius: 'var(--border-radius-16)',
                },
              },
            }}
          >
            <RequisitionsFilterWidget
              filters={draftFilters}
              onFilterChange={(newFilters) => setDraftFilters(newFilters)}
              onApply={() => {
                setWidgetFilters(draftFilters);
                setFiltersOpen(false);
              }}
              onClear={() => {
                setDraftFilters(createDefaultFilters());
                setWidgetFilters(createDefaultFilters());
              }}
              onClose={() => setFiltersOpen(false)}
              requisitions={requisitions as any[]}
              foundationObjects={foundationObjects}
            />
          </Drawer>
        </Box>
      </Box>

      {/* Candidates Table + Requisition Finder + Detail Panel (all in one flex row) */}
      <Box sx={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
      {pipelineMode !== 'NotAssigned' && finderNode}
      <Box
        data-testid="talent-pipeline__table-region"
        sx={{ flex: 1, minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column' }}
      >
        <DataTable
          columns={displayColumns}
          data={pagedCandidates}
          selectable={true}
          selectedRows={Array.from(selectedCandidates)}
          onSelectRow={handleSelectCandidate}
          onSelectAll={(selected) => {
            if (selected) {
              const allIds = new Set(filteredCandidates.map((c) => c.id));
              setSelectedCandidates(allIds);
            } else {
              setSelectedCandidates(new Set());
            }
          }}
          getRowId={(candidate) => candidate.id}
          onRowClick={(candidate) => handleCandidateClick(candidate)}
          getRowSx={(candidate) => ({
            ...(detailMode && selectedCandidateForDetail?.id === candidate.id
              ? { background: 'var(--background-neutral-soft) !important', borderLeft: 'var(--stroke-4) solid var(--background-primary-hard)', '&:hover': { background: 'var(--action-disabled) !important' } }
              : {}),
            ...(draggedCandidate?.id === candidate.id
              ? { opacity: 0.4, cursor: 'grabbing' }
              : draggedCandidate !== null
              ? { cursor: 'grab' }
              : {}),
          })}
          draggable={true}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          testId="talent-pipeline-table"
          sortable={true}
          sortBy={tableSortBy}
          sortOrder={tableSortOrder}
          onSort={handleTableSort}
          stickyHeader={true}
          containerSx={{
            flex: 1,
            minHeight: 0,
            height: '100%',
            overflowY: 'auto',
            '&::-webkit-scrollbar': {
              width: 'var(--spacing-4)',
              backgroundColor: 'transparent',
            },
            '&::-webkit-scrollbar-track': {
              backgroundColor: 'transparent',
              border: 'none',
            },
            '&::-webkit-scrollbar-thumb': {
              backgroundColor: 'var(--background-primary-soft)',
              borderRadius: 'var(--border-radius-4)',
              border: 'none',
            },
            scrollbarWidth: 'thin',
            scrollbarColor: 'var(--background-primary-soft) transparent',
          }}
          emptyContent={
            <Box
              data-testid="talent-pipeline__no-candidates-empty"
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 'var(--spacing-8)',
                py: 'var(--spacing-24)',
              }}
            >
              <Box
                component="span"
                sx={{
                  display: 'inline-block',
                  width: 'var(--spacing-48)',
                  height: 'var(--spacing-48)',
                  backgroundColor: 'var(--icon-primary-subtle)',
                  mask: `url("${DirectorySearchBorderFilledUrl}") no-repeat center`,
                  maskSize: 'contain',
                  WebkitMask: `url("${DirectorySearchBorderFilledUrl}") no-repeat center`,
                  WebkitMaskSize: 'contain',
                }}
              />
              <Typography
                className="font-style-11"
                sx={{ color: 'var(--text-primary-soft)', textAlign: 'center' }}
              >
                {selectedStatus
                  ? 'No candidates found'
                  : 'No candidates found'}
              </Typography>
            </Box>
          }
        />

        {filteredCandidates.length > 0 && (
          <TablePagination
            component="div"
            count={sortedCandidates.length}
            page={tablePage}
            onPageChange={(_, newPage) => setTablePage(newPage)}
            rowsPerPage={tableRowsPerPage}
            onRowsPerPageChange={(e) => {
              setTableRowsPerPage(parseInt(e.target.value, 10));
              setTablePage(0);
            }}
            rowsPerPageOptions={[10, 25, 50, 100]}
            data-testid="talent-pipeline__table-pagination"
            sx={{
              flexShrink: 0,
              borderTop: 'var(--stroke-1) solid var(--border-primary-subtle)',
              backgroundColor: 'var(--background-paper-main)',
              borderRadius: '0 0 var(--border-radius-12) var(--border-radius-12)',
              color: 'var(--text-primary-soft)',
              '& .MuiTablePagination-toolbar': {
                minHeight: 'var(--spacing-48)',
                paddingLeft: 'var(--spacing-8)',
                paddingRight: 'var(--spacing-8)',
              },
              '& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows': {
                fontSize: 'inherit',
                color: 'var(--text-primary-soft)',
                margin: 0,
              },
              '& .MuiTablePagination-select': {
                color: 'var(--text-primary-main)',
              },
              '& .MuiTablePagination-actions button': {
                color: 'var(--icon-primary-main)',
                '&.Mui-disabled': { color: 'var(--action-disabled)' },
              },
            }}
          />
        )}
      </Box>

      </Box>

      <FloatingActionBar
        selectedCount={selectedCandidates.size}
        selectionBreakdown={[{ type: 'Candidates', count: selectedCandidates.size }]}
        actions={[
          ...(getActionsForSelectedStatus().length > 0
            ? [
                {
                  label: 'Actions',
                  icon: (
                    <Box
                      component="span"
                      sx={{
                        display: 'inline-block',
                        width: 'var(--spacing-18)',
                        height: 'var(--spacing-18)',
                        backgroundColor: 'currentColor',
                        mask: `url("${ApprovalBorderFilledUrl}") no-repeat center`,
                        maskSize: 'contain',
                        WebkitMask: `url("${ApprovalBorderFilledUrl}") no-repeat center`,
                        WebkitMaskSize: 'contain',
                        flexShrink: 0,
                      }}
                    />
                  ),
                  onClick: handleActionsClick,
                  color: 'primary' as const,
                  ariaLabel: `Bulk actions for ${selectedCandidates.size} selected candidates`,
                },
              ]
            : []),
          {
            label: 'Mass Reject',
            icon: (
              <Box
                component="span"
                sx={{
                  display: 'inline-block',
                  width: 'var(--spacing-18)',
                  height: 'var(--spacing-18)',
                  backgroundColor: 'currentColor',
                  mask: `url("${DeleteFilledUrl}") no-repeat center`,
                  maskSize: 'contain',
                  WebkitMask: `url("${DeleteFilledUrl}") no-repeat center`,
                  WebkitMaskSize: 'contain',
                  flexShrink: 0,
                }}
              />
            ),
            onClick: () => setMassRejectModalOpen(true),
            color: 'error' as const,
            ariaLabel: `Mass reject ${selectedCandidates.size} selected candidates`,
          },
          {
            label: 'Clear',
            onClick: handleClearSelection,
            color: 'secondary' as const,
            ariaLabel: 'Clear selection',
          },
        ]}
      />

      </>
      )}

      </Box>{/* closes talent-pipeline__content-region */}

      {/* Detail Panel — full-height right column (split) or fullscreen overlay */}
      {detailMode && selectedCandidateForDetail && (
        <>
          {/* Split: flex sibling of content-region → fills remaining root height */}
          {detailMode === 'split' && (
            <Box
              data-testid="talent-pipeline__detail-panel-region"
              sx={{
                flex: 1,
                minWidth: 0,
                height: '100%',
                overflow: 'hidden',
                background: 'var(--background-paper-main)',
                borderLeft: 'var(--stroke-1) solid var(--border-neutral-soft)',
                borderRadius: 'var(--border-radius-16)',
                boxShadow: 'var(--shadow-3)',
                mr: 'var(--spacing-8)',
                ml: 'var(--spacing-8)',
              }}
            >
              <CandidateDetailPanel
                candidate={selectedCandidateForDetail}
                onClose={handleCloseDetailPanel}
                detailMode={detailMode}
                onToggleMode={handleToggleDetailMode}
                onSetDetailMode={(mode) => setDetailMode(mode)}
                pipelineMode={pipelineMode && pipelineMode !== 'NotAssigned' ? pipelineMode : 'Agent/Hourly'}
                onGenerateVerbalOffer={handleGenerateVerbalOfferFromDetail}
                onCreateLegalOffer={handleCreateLegalOfferFromDetail}
                onOpenPortal={handleOpenPortal}
                onOpenPrehire={handleOpenPrehire}
                onSendEmail={handleSendEmailFromDetail}
                onAddNote={handleAddNoteFromDetail}
                onInitiateBGC={handleInitiateBGCFromDetail}
                onReject={handleRejectFromDetail}
                onCandidateSelect={(c) => setSelectedCandidateForDetail(c)}
                candidateCounts={candidateCountsByReqId}
                typologyOptions={panelTypologyOptions}
                stageOptions={pipelineMode && pipelineMode !== 'NotAssigned' ? panelStageOptions : []}
                selectedStageStatus={selectedStatus}
                onPipelineModeChange={(mode) => handleTypologyClick(mode as PipelineMode)}
                onStageChange={(status) => setSelectedStatus(status as CandidateStatus | null)}
              />
            </Box>
          )}
          {/* Fullscreen overlay */}
          {detailMode === 'fullscreen' && (
            <Box
              data-testid="talent-pipeline__detail-panel-region"
              sx={{
                position: 'fixed',
                top: 0,
                bottom: 0,
                right: 0,
                left: 0,
                zIndex: 1300,
                background: 'var(--background-paper-main)',
              }}
            >
              <CandidateDetailPanel
                candidate={selectedCandidateForDetail}
                onClose={handleCloseDetailPanel}
                detailMode={detailMode}
                onToggleMode={handleToggleDetailMode}
                onSetDetailMode={(mode) => setDetailMode(mode)}
                pipelineMode={pipelineMode && pipelineMode !== 'NotAssigned' ? pipelineMode : 'Agent/Hourly'}
                onGenerateVerbalOffer={handleGenerateVerbalOfferFromDetail}
                onCreateLegalOffer={handleCreateLegalOfferFromDetail}
                onOpenPortal={handleOpenPortal}
                onOpenPrehire={handleOpenPrehire}
                onSendEmail={handleSendEmailFromDetail}
                onAddNote={handleAddNoteFromDetail}
                onInitiateBGC={handleInitiateBGCFromDetail}
                onReject={handleRejectFromDetail}
                onCandidateSelect={(c) => setSelectedCandidateForDetail(c)}
                candidateCounts={candidateCountsByReqId}
                typologyOptions={panelTypologyOptions}
                stageOptions={pipelineMode && pipelineMode !== 'NotAssigned' ? panelStageOptions : []}
                selectedStageStatus={selectedStatus}
                onPipelineModeChange={(mode) => handleTypologyClick(mode as PipelineMode)}
                onStageChange={(status) => setSelectedStatus(status as CandidateStatus | null)}
              />
            </Box>
          )}
        </>
      )}

      {/* Disposition/Reject Modal */}
      <IqorModal
        testId="talent-pipeline__disposition-modal"
        open={dispositionModalOpen}
        onClose={() => setDispositionModalOpen(false)}
        title="Prescreen Rejection Reasons by Candidates"
        actions={
          <>
            <IqorSecondaryButton data-testid="talent-pipeline__disposition-cancel-button" onClick={() => setDispositionModalOpen(false)}>
              Cancel
            </IqorSecondaryButton>
            <IqorDangerButton data-testid="talent-pipeline__disposition-submit-button" onClick={handleDispositionSubmit}>
              Submit Rejection
            </IqorDangerButton>
          </>
        }
      >
        <Box>
          <Box sx={{ marginBottom: "var(--spacing-4)" }}>
            <Typography className="font-style-10"
              sx={{
                color: "var(--text-primary-main)",
                marginBottom: "var(--spacing-2)",
              }}
            >
              Rejection Reason
            </Typography>
            <Select data-testid="talent-pipeline__rejection-reason-select" className="font-style-9"
              fullWidth
              value={selectedRejectionReason}
              onChange={(e) => setSelectedRejectionReason(e.target.value)}
            >
              {rejectionReasons.map((reason) => (
                <MenuItem data-testid={`talent-pipeline__rejection-reason-option-${reason.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`} className="font-style-9"
                  key={reason}
                  value={reason}
                >
                  {reason}
                </MenuItem>
              ))}
            </Select>
          </Box>

          <Box>
            <Typography className="font-style-10"
              sx={{
                color: "var(--text-primary-main)",
                marginBottom: "var(--spacing-2)",
              }}
            >
              Feedback to Candidate
            </Typography>
            <Select data-testid="talent-pipeline__feedback-select" className="font-style-9"
              fullWidth
              value={selectedFeedback}
              onChange={(e) => setSelectedFeedback(e.target.value)}
            >
              {feedbackOptions.map((option) => (
                <MenuItem data-testid={`talent-pipeline__feedback-option-${option.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`} className="font-style-9"
                  key={option}
                  value={option}
                >
                  {option}
                </MenuItem>
              ))}
            </Select>
          </Box>
        </Box>
      </IqorModal>

      {/* Mass Reject Modal */}
      <IqorModal
        testId="talent-pipeline__mass-reject-modal"
        open={massRejectModalOpen}
        onClose={() => setMassRejectModalOpen(false)}
        title={`Mass Reject - ${selectedCandidates.size} Candidates`}
        actions={
          <>
            <IqorSecondaryButton data-testid="talent-pipeline__mass-reject-cancel-button" onClick={() => setMassRejectModalOpen(false)}>
              Cancel
            </IqorSecondaryButton>
            <IqorDangerButton data-testid="talent-pipeline__mass-reject-confirm-button" onClick={handleMassRejectSubmit}>
              Confirm Mass Rejection
            </IqorDangerButton>
          </>
        }
      >
          <Box sx={{ 
            backgroundColor: "var(--background-error-subtle)", 
            padding: "var(--spacing-4)", 
            borderRadius: "var(--border-radius-8)",
            marginBottom: "var(--spacing-4)",
            border: "var(--stroke-1) solid var(--border-error-soft)"
          }}>
            <Typography className="font-style-10" sx={{ color: "var(--text-error-hard)"}}>
              Warning: This action will reject {selectedCandidates.size} candidate{selectedCandidates.size !== 1 ? "s" : ""} and cannot be undone.
            </Typography>
          </Box>

          <Box sx={{ marginBottom: "var(--spacing-4)" }}>
            <Typography className="font-style-10"
              sx={{
                color: "var(--text-primary-main)",
                marginBottom: "var(--spacing-2)",
              }}
            >
              Rejection Category *
            </Typography>
            <Select data-testid="talent-pipeline__mass-reject-category-select" className="font-style-9"
              fullWidth
              value={massRejectCategory}
              onChange={(e) => setMassRejectCategory(e.target.value)}
            >
              <MenuItem data-testid="talent-pipeline__mass-reject-category-not-qualified" value="Not Qualified">Not Qualified</MenuItem>
              <MenuItem data-testid="talent-pipeline__mass-reject-category-position-filled" value="Position Filled">Position Filled</MenuItem>
              <MenuItem data-testid="talent-pipeline__mass-reject-category-candidate-withdrew" value="Candidate Withdrew">Candidate Withdrew</MenuItem>
              <MenuItem data-testid="talent-pipeline__mass-reject-category-failed-bgc" value="Failed Background Check">Failed Background Check</MenuItem>
              <MenuItem data-testid="talent-pipeline__mass-reject-category-no-show" value="No Show">No Show</MenuItem>
              <MenuItem data-testid="talent-pipeline__mass-reject-category-compensation" value="Compensation">Compensation Mismatch</MenuItem>
              <MenuItem data-testid="talent-pipeline__mass-reject-category-better-opportunity" value="Better Opportunity">Better Opportunity</MenuItem>
              <MenuItem data-testid="talent-pipeline__mass-reject-category-other" value="Other">Other</MenuItem>
            </Select>
          </Box>

          <Box sx={{ marginBottom: "var(--spacing-4)" }}>
            <Typography className="font-style-10"
              sx={{
                color: "var(--text-primary-main)",
                marginBottom: "var(--spacing-2)",
              }}
            >
              Additional Notes
            </Typography>
            <TextField data-testid="talent-pipeline__mass-reject-notes-input" className="font-style-9"
              fullWidth
              multiline
              rows={3}
              value={massRejectReason}
              onChange={(e) => setMassRejectReason(e.target.value)}
              placeholder="Enter reason for rejection (optional)..."
            />
          </Box>

          <FormControlLabel
            data-testid="talent-pipeline__mass-reject-send-email-control"
            control={
              <IqorCheckbox
                data-testid="talent-pipeline__mass-reject-send-email-checkbox"
                checked={massRejectSendEmail}
                onChange={(e) => setMassRejectSendEmail(e.target.checked)}
              />
            }
            label="Send rejection notification email to candidates"
            sx={{ 
              "& .MuiFormControlLabel-label": { 
                color: "var(--text-primary-main)"
              }
            }}
          />
      </IqorModal>

      {/* Email Candidate Modal */}
      <IqorModal
        testId="talent-pipeline__email-modal"
        open={emailModalOpen}
        onClose={() => setEmailModalOpen(false)}
        maxWidth="md"
        title={`Email candidate - ${selectedCandidates.size} candidate${selectedCandidates.size !== 1 ? "s" : ""}`}
        actions={
          <>
            <IqorSecondaryButton data-testid="talent-pipeline__email-cancel-button" onClick={() => setEmailModalOpen(false)}>
              Cancel
            </IqorSecondaryButton>
            <IqorPrimaryButton data-testid="talent-pipeline__email-send-button" onClick={handleEmailSubmit}>
              Send Email
            </IqorPrimaryButton>
          </>
        }
      >
        <Box>
          <Box sx={{ marginBottom: "var(--spacing-4)" }}>
            <Typography className="font-style-10"
              sx={{
                color: "var(--text-primary-main)",
                marginBottom: "var(--spacing-2)",
              }}
            >
              Subject
            </Typography>
            <TextField data-testid="talent-pipeline__email-subject-input" className="font-style-9"
              fullWidth
              placeholder="Enter email subject"
              value={emailSubject}
              onChange={(e) => setEmailSubject(e.target.value)}
            />
          </Box>

          <Box sx={{ marginBottom: "var(--spacing-4)" }}>
            <Typography className="font-style-10"
              sx={{
                color: "var(--text-primary-main)",
                marginBottom: "var(--spacing-2)",
              }}
            >
              Message
            </Typography>
            <TextField data-testid="talent-pipeline__email-message-input" className="font-style-9"
              fullWidth
              multiline
              rows={8}
              placeholder="Enter email message"
              value={emailMessage}
              onChange={(e) => setEmailMessage(e.target.value)}
            />
          </Box>

          <Box>
            <Typography className="font-style-10"
              sx={{
                color: "var(--text-primary-main)",
                marginBottom: "var(--spacing-2)",
              }}
            >
              Priority
            </Typography>
            <Select data-testid="talent-pipeline__email-priority-select" className="font-style-9"
              fullWidth
              value={emailPriority}
              onChange={(e) => setEmailPriority(e.target.value)}
            >
              {priorityOptions.map((option) => (
                <MenuItem data-testid={`talent-pipeline__email-priority-option-${option.toLowerCase()}`} className="font-style-9"
                  key={option}
                  value={option}
                >
                  {option}
                </MenuItem>
              ))}
            </Select>
          </Box>
        </Box>
      </IqorModal>

      {/* Forward to another Requisition Modal */}
      <IqorModal
        testId="talent-pipeline__forward-requisition-modal"
        open={forwardRequisitionModalOpen}
        onClose={() => setForwardRequisitionModalOpen(false)}
        title={`Forward to another Requisition - ${selectedCandidates.size} candidate${selectedCandidates.size !== 1 ? "s" : ""}`}
        actions={
          <>
            <IqorSecondaryButton data-testid="talent-pipeline__forward-cancel-button" onClick={() => setForwardRequisitionModalOpen(false)}>
              Cancel
            </IqorSecondaryButton>
            {/* canonical-button-exception: dark grey-900 "Execute Action" CTA — neutral dark accent doesn't map to a canonical primary blue */}
            <IqorPrimaryButton
              data-testid="talent-pipeline__forward-execute-button"
              onClick={handleForwardRequisitionSubmit}
              sx={{
                backgroundColor: "var(--background-neutral-hard)",
                "&:hover": {
                  backgroundColor: "var(--background-neutral-hard)",
                  boxShadow: "none",
                },
              }}
            >
              Execute Action
            </IqorPrimaryButton>
          </>
        }
      >
        <Box>
          <Box
            sx={{
              backgroundColor: "var(--background-info-subtle)",
              border: "var(--stroke-1) solid var(--border-secondary-soft)",
              borderLeft: "var(--stroke-4) solid var(--border-secondary-main)",
              padding: "var(--spacing-4)",
              marginBottom: "var(--spacing-4)",
              borderRadius: "var(--border-radius-8)",
            }}
          >
            <Box
              sx={{
                display: "flex",
                gap: "var(--spacing-2)",
                alignItems: "flex-start",
              }}
            >
              <Box
                component="span"
                sx={{
                  display: 'inline-block',
                  width: "var(--spacing-16)",
                  height: "var(--spacing-16)",
                  minWidth: "var(--spacing-16)",
                  minHeight: "var(--spacing-16)",
                  flexShrink: 0,
                  backgroundColor: 'var(--background-secondary-main)',
                  mask: `url("${AdminBorderFilledUrl}") no-repeat center`,
                  maskSize: 'contain',
                  WebkitMask: `url("${AdminBorderFilledUrl}") no-repeat center`,
                  WebkitMaskSize: 'contain',
                }}
              />
              <Box>
                <Typography className="font-style-10"
                  sx={{
                    color: "var(--text-secondary-hard)",
                    marginBottom: "var(--spacing-2)",
                  }}
                >
                  Forward Candidate to Different Requisition
                </Typography>
                <Typography className="font-style-7"
                  sx={{
                    color: "var(--text-secondary-hard)",
                  }}
                >
                  This will move {selectedCandidates.size} candidate
                  {selectedCandidates.size !== 1 ? "s" : ""} to a different
                  requisition, allowing them to be considered for an alternative
                  position.
                </Typography>
              </Box>
            </Box>
          </Box>

          <Box sx={{ marginBottom: "var(--spacing-4)" }}>
            <Typography className="font-style-10"
              sx={{
                color: "var(--text-primary-main)",
                marginBottom: "var(--spacing-2)",
              }}
            >
              Select Target Requisition *
            </Typography>
            <Select data-testid="talent-pipeline__forward-target-select" className="font-style-9"
              fullWidth
              value={forwardSelectedReq}
              onChange={(e) => setForwardSelectedReq(e.target.value)}
              displayEmpty
            >
              <MenuItem data-testid="talent-pipeline__forward-target-option-placeholder" className="font-style-9"
                value=""
                disabled
                sx={{
                  color: "var(--text-neutral-main)",
                }}
              >
                Choose a requisition to forward to
              </MenuItem>
              {requisitions.map((r) => (
                <MenuItem data-testid={`talent-pipeline__forward-target-option-${r.requisitionId}`} className="font-style-9"
                  key={r.requisitionId}
                  value={r.requisitionId}
                >
                  {r.requisitionId}{r.jobTitle ? ` — ${r.jobTitle}` : ''}
                </MenuItem>
              ))}
            </Select>
          </Box>

          <Box>
            <Typography className="font-style-10"
              sx={{
                color: "var(--text-primary-main)",
                marginBottom: "var(--spacing-2)",
              }}
            >
              Reason for Forward (Optional)
            </Typography>
            <TextField data-testid="talent-pipeline__forward-reason-input" className="font-style-9"
              fullWidth
              multiline
              rows={4}
              placeholder="Add any relevant comments about why this candidate is being forwarded to this requisition"
              value={forwardReason}
              onChange={(e) => setForwardReason(e.target.value)}
            />
          </Box>
        </Box>
      </IqorModal>

      {/* Offer Calculator Modal (4-step wizard) */}
      <OfferCalculatorModal
        open={salaryCalculatorOpen}
        onClose={() => setSalaryCalculatorOpen(false)}
        candidates={Array.from(selectedCandidates)
          .map((id) => candidates.find((c) => c.id === id))
          .filter((c): c is Candidate => c !== undefined)}
        selectedCandidateForCalc={
          selectedCandidates.size === 1
            ? candidates.find((c) => c.id === Array.from(selectedCandidates)[0])
            : null
        }
        onGenerateVerbalOffer={(data) => {
          setHourlyRate(data.hourlyRate);
          setWorkAtHome(data.workAtHome);
          setByod(data.byod);
          setMarketSegment(data.marketSegment);
          setWorkLocation(data.workLocation);
          setAccount(data.account);
          setEmployeeClass(data.employeeClass);
          setSelectedTemplateId(data.selectedTemplateId);
          handleGenerateVerbalOffer();
        }}
      />

      {/* Verbal Offer Preview Modal */}
      {verbalOfferPreviewOpen && pendingSalaryData && (
        <VerbalOfferPreviewModal
          open={verbalOfferPreviewOpen}
          onClose={() => {
            setVerbalOfferPreviewOpen(false);
            setPendingSalaryData(null);
            setPreviewSource(null);
          }}
          candidates={Array.from(selectedCandidates)
            .map((id) => candidates.find((c) => c.id === id))
            .filter((c): c is Candidate => c !== undefined)}
          salaryData={pendingSalaryData}
          templateId={selectedTemplateId}
          onSave={handleSaveVerbalOffer}
          offerType={previewSource === "legal-offer" ? "Legal" : "Verbal"}
          onGoBack={
            previewSource === "salary-calculator"
              ? () => {
                  setVerbalOfferPreviewOpen(false);
                  setSalaryCalculatorOpen(true);
                }
              : previewSource === "legal-offer"
                ? () => {
                    setVerbalOfferPreviewOpen(false);
                    setCreateLegalOfferModalOpen(true);
                  }
                : undefined
          }
        />
      )}

      {/* Create Legal Offer Modal */}
      <CreateLegalOfferModal
        open={createLegalOfferModalOpen}
        onClose={() => setCreateLegalOfferModalOpen(false)}
        selectedCandidates={Array.from(selectedCandidates)
          .map((id) => candidates.find((c) => c.id === id))
          .filter((c): c is Candidate => c !== undefined)}
        onGenerate={(salaryData, templateId) => {
          setPendingSalaryData(salaryData);
          setSelectedTemplateId(templateId);
          setPreviewSource("legal-offer");
          setCreateLegalOfferModalOpen(false);
          setVerbalOfferPreviewOpen(true);
        }}
      />

      {/* New Candidate Dialog */}
      <IqorModal
        testId="talent-pipeline__new-candidate-modal"
        open={newCandidateOpen}
        onClose={() => setNewCandidateOpen(false)}
        maxWidth="md"
        title="New Candidate"
        actions={
          <>
            <IqorSecondaryButton data-testid="talent-pipeline__new-candidate-cancel-button" onClick={() => setNewCandidateOpen(false)}>
              Cancel
            </IqorSecondaryButton>
            <IqorPrimaryButton
              data-testid="talent-pipeline__new-candidate-submit-button"
              onClick={handleNewCandidateSubmit}
              disabled={newCandidateLoading}
            >
              {newCandidateLoading ? "Creating..." : "Create Candidate"}
            </IqorPrimaryButton>
          </>
        }
      >
        <Box>
          <Typography className="font-style-7"
            sx={{
              color: "var(--text-neutral-main)",
              marginBottom: "var(--spacing-4)",
            }}
          >
            Fill in the candidate details below. Fields marked with * are required.
          </Typography>

          <Typography className="font-style-10"
            sx={{
              color: "var(--text-primary-main)",
              backgroundColor: "var(--background-neutral-soft)",
              padding: "var(--spacing-2) var(--spacing-4)",
              marginBottom: "var(--spacing-4)",
              borderRadius: "var(--border-radius-1)",
            }}
          >
            Personal Information
          </Typography>

          <Box sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--spacing-12)',
            padding: 'var(--spacing-12) var(--spacing-16)',
            marginBottom: 'var(--spacing-4)',
            background: 'linear-gradient(135deg, var(--background-extended-blue-subtle) 0%, var(--background-extended-red-subtle) 100%)',
            border: 'var(--stroke-1) dashed var(--border-extended-blue-soft)',
            borderRadius: 'var(--border-radius-8)',
          }}>
            <input
              data-testid="talent-pipeline__cv-file-input"
              ref={cvInputRef}
              type="file"
              accept=".pdf,.txt,.doc,.docx"
              style={{ display: 'none' }}
              onChange={handleCvUpload}
            />
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)', background: 'linear-gradient(135deg, var(--background-extended-blue-main) 0%, var(--background-extended-red-main) 100%)', borderRadius: 'var(--border-radius-pill)', px: 'var(--spacing-8)', py: 'var(--spacing-4)', flexShrink: 0 }}>
              <AutoAwesomeIcon className="font-style-7" sx={{ color: 'var(--text-softer)' }} />
              <Typography className="font-style-6" sx={{ color: 'var(--text-softer)', letterSpacing: '0.5px', textTransform: 'uppercase' }}>AI</Typography>
            </Box>
            {/* canonical-button-exception: AI accent "Upload CV" inside an AI-themed blue→red gradient panel; uses AI override outside the canonical neutral palette */}
            <IqorSecondaryButton data-testid="talent-pipeline__upload-cv-button" className="font-style-8"
              variant="outlined"
              size="small"
              onClick={() => cvInputRef.current?.click()}
              disabled={cvParsing}
              startIcon={cvParsing ? <CircularProgress data-testid="talent-pipeline__cv-parsing-spinner" size={14} /> : <CloudUploadOutlinedIcon />}
              sx={{
                borderColor: 'var(--text-extended-violet-soft)',
                color: 'var(--text-extended-violet-hard)',
                px: "var(--spacing-16)",
                '&:hover': { borderColor: 'var(--icon-extended-violet-soft)', background: 'var(--background-extended-violet-soft)' },
              }}
            >
              {cvParsing ? 'Parsing CV...' : 'Upload CV'}
            </IqorSecondaryButton>
            <Box sx={{ flex: 1 }}>
              <Typography className="font-style-6" sx={{ color: 'var(--text-neutral-main)', lineHeight: 1.4 }}>
                {cvFileName
                  ? <>Uploaded: <strong>{cvFileName}</strong></>
                  : 'Upload a CV/Resume to auto-fill Personal Information using AI'}
              </Typography>
              <Typography className="font-style-5" sx={{ color: 'var(--text-disabled)', lineHeight: 1.3, mt: 'var(--spacing-2)' }}>
                Supported formats: PDF, TXT, DOC, DOCX
              </Typography>
            </Box>
          </Box>

          {newCandidateForm.cvSummary && (
            <Box sx={{
              padding: 'var(--spacing-12) var(--spacing-14)',
              marginBottom: 'var(--spacing-4)',
              background: 'var(--background-paper-main)',
              border: 'var(--stroke-1) solid var(--border-success-soft)',
              borderRadius: 'var(--border-radius-8)',
              borderLeft: 'var(--stroke-3) solid var(--border-success-main)',
            }}>
              <Typography className="font-style-6" sx={{ color: 'var(--text-success-hard)', mb: 'var(--spacing-4)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                CV Summary
              </Typography>
              <Typography className="font-style-7" sx={{ color: 'var(--text-primary-main)', lineHeight: 1.5 }}>
                {newCandidateForm.cvSummary}
              </Typography>
            </Box>
          )}

          <Grid container spacing={3} sx={{ marginBottom: "var(--spacing-4)" }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                data-testid="talent-pipeline__new-candidate-first-name-input"
                label="First Name *"
                fullWidth
                size="small"
                value={newCandidateForm.firstName}
                onChange={(e) => handleNewCandidateChange('firstName', e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                data-testid="talent-pipeline__new-candidate-last-name-input"
                label="Last Name *"
                fullWidth
                size="small"
                value={newCandidateForm.lastName}
                onChange={(e) => handleNewCandidateChange('lastName', e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                data-testid="talent-pipeline__new-candidate-email-input"
                label="Email *"
                fullWidth
                size="small"
                type="email"
                value={newCandidateForm.email}
                onChange={(e) => handleNewCandidateChange('email', e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                data-testid="talent-pipeline__new-candidate-phone-input"
                label="Phone"
                fullWidth
                size="small"
                value={newCandidateForm.phone}
                onChange={(e) => handleNewCandidateChange('phone', e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                data-testid="talent-pipeline__new-candidate-position-input"
                label="Position Applied"
                fullWidth
                size="small"
                value={newCandidateForm.positionApplied}
                onChange={(e) => handleNewCandidateChange('positionApplied', e.target.value)}
                disabled={!!newCandidateForm.requisitionId}
              />
            </Grid>
          </Grid>

          <Typography className="font-style-10"
            sx={{
              color: "var(--text-primary-main)",
              backgroundColor: "var(--background-neutral-soft)",
              padding: "var(--spacing-2) var(--spacing-4)",
              marginBottom: "var(--spacing-4)",
              borderRadius: "var(--border-radius-1)",
            }}
          >
            Requisition & Assignment
          </Typography>

          <Grid container spacing={3} sx={{ marginBottom: "var(--spacing-4)" }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Autocomplete
                data-testid="talent-pipeline__new-candidate-requisition-autocomplete"
                size="small"
                options={requisitions}
                value={requisitions.find(r => r.requisitionId === newCandidateForm.requisitionId) || null}
                onChange={(_, val) => {
                  handleNewCandidateChange('requisitionId', val?.requisitionId || '');
                  if (val) {
                    handleNewCandidateChange('client', val.client || '');
                    handleNewCandidateChange('positionApplied', val.jobTitle || '');
                    handleNewCandidateChange('workLocation', val.location || '');
                    handleNewCandidateChange('requisitionOwner', val.requisitionOwner || '');
                    handleNewCandidateChange('hiringManager', val.hiringManager || '');
                    const loc = (val.location || '').toLowerCase();
                    const countryFromLoc = loc.includes('san antonio') || loc.includes('texas') || loc.includes('tx') || loc.includes('usa') || loc.includes('united states') ? 'USA'
                      : loc.includes('manila') || loc.includes('cebu') || loc.includes('davao') || loc.includes('philippines') || loc.includes('phl') || loc.includes('makati') || loc.includes('pasig') || loc.includes('quezon') || loc.includes('iloilo') ? 'PHL'
                      : loc.includes('mexico') || loc.includes('mex') || loc.includes('guadalajara') || loc.includes('monterrey') ? 'MEX'
                      : loc.includes('canada') || loc.includes('can') || loc.includes('toronto') || loc.includes('vancouver') || loc.includes('montreal') ? 'CAN'
                      : loc.includes('trinidad') || loc.includes('tto') || loc.includes('port of spain') ? 'TTO'
                      : loc.includes('hong kong') || loc.includes('hkg') ? 'HKG'
                      : loc.includes('india') || loc.includes('ind') || loc.includes('mumbai') || loc.includes('hyderabad') || loc.includes('bangalore') ? 'IND'
                      : loc.includes('poland') || loc.includes('pol') || loc.includes('warsaw') ? 'POL'
                      : '';
                    handleNewCandidateChange('geoRegion', countryFromLoc);
                  } else {
                    handleNewCandidateChange('client', '');
                    handleNewCandidateChange('positionApplied', '');
                    handleNewCandidateChange('workLocation', '');
                    handleNewCandidateChange('requisitionOwner', '');
                    handleNewCandidateChange('hiringManager', '');
                    handleNewCandidateChange('geoRegion', '');
                  }
                }}
                getOptionLabel={(option) => `${option.requisitionId} - ${option.jobTitle || 'Untitled'}`}
                isOptionEqualToValue={(option, value) => option.requisitionId === value.requisitionId}
                renderOption={(props, option) => (
                  <Box component="li" {...props} key={option.requisitionId} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start !important', gap: 'var(--spacing-2)', py: 'var(--spacing-8) !important' }}>
                    <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)', lineHeight: 1.3 }}>
                      {option.jobTitle || 'Untitled'}
                    </Typography>
                    <Typography className="font-style-5" sx={{ color: 'var(--text-disabled)', lineHeight: 1.2 }}>
                      {option.requisitionId} · {option.client || 'N/A'} · {option.location || ''} · {option.numberOfOpenings || option.fte || '0'} openings
                    </Typography>
                  </Box>
                )}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Requisition *"
                    placeholder="Search requisitions"
                  />
                )}
                slotProps={{
                  popper: { style: { zIndex: 1500 } },
                  listbox: {
                    sx: {
                      scrollbarWidth: 'thin',
                      scrollbarColor: 'var(--background-primary-soft) transparent',
                      '&::-webkit-scrollbar': { width: 'var(--spacing-4)', backgroundColor: 'transparent' },
                      '&::-webkit-scrollbar-track': { backgroundColor: 'transparent', border: 'none' },
                      '&::-webkit-scrollbar-thumb': { backgroundColor: 'var(--background-primary-soft)', borderRadius: 'var(--border-radius-4)', border: 'none' },
                    },
                  },
                }}
                fullWidth
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                data-testid="talent-pipeline__new-candidate-client-input"
                label="Profit Center Client"
                fullWidth
                size="small"
                value={newCandidateForm.client}
                onChange={(e) => handleNewCandidateChange('client', e.target.value)}
                disabled={!!newCandidateForm.requisitionId}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                data-testid="talent-pipeline__new-candidate-requisition-owner-input"
                label="Requisition Owner"
                fullWidth
                size="small"
                value={newCandidateForm.requisitionOwner}
                onChange={(e) => handleNewCandidateChange('requisitionOwner', e.target.value)}
                disabled={!!newCandidateForm.requisitionId}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                data-testid="talent-pipeline__new-candidate-hiring-manager-input"
                label="Hiring Manager"
                fullWidth
                size="small"
                value={newCandidateForm.hiringManager}
                onChange={(e) => handleNewCandidateChange('hiringManager', e.target.value)}
                disabled={!!newCandidateForm.requisitionId}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                data-testid="talent-pipeline__new-candidate-work-location-input"
                label="Work Location"
                fullWidth
                size="small"
                value={newCandidateForm.workLocation}
                onChange={(e) => handleNewCandidateChange('workLocation', e.target.value)}
                placeholder="e.g. Davao, PHL"
                disabled={!!newCandidateForm.requisitionId}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Box data-testid="talent-pipeline__new-candidate-target-hire-date-region">
                <Typography className="font-style-9" sx={{ mb: 'var(--spacing-2)', color: 'var(--text-primary-main)' }}>Target Hire Date</Typography>
                <SingleDatePicker
                  variant="input"
                  size="small"
                  value={newCandidateForm.targetHireDate}
                  onChange={(v) => handleNewCandidateChange('targetHireDate', v)}
                />
              </Box>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl data-testid="talent-pipeline__new-candidate-source-control" fullWidth size="small">
                <InputLabel>Source</InputLabel>
                <Select
                  data-testid="talent-pipeline__new-candidate-source-select"
                  value={newCandidateForm.source}
                  label="Source"
                  onChange={(e) => handleNewCandidateChange('source', e.target.value)}
                  MenuProps={{ style: { zIndex: 1500 }, disablePortal: false }}
                >
                  <MenuItem data-testid="talent-pipeline__new-candidate-source-option-referral" value="Referral">Referral</MenuItem>
                  <MenuItem data-testid="talent-pipeline__new-candidate-source-option-job-board" value="Job Board">Job Board</MenuItem>
                  <MenuItem data-testid="talent-pipeline__new-candidate-source-option-career-site" value="Career Site">Career Site</MenuItem>
                  <MenuItem data-testid="talent-pipeline__new-candidate-source-option-social-media" value="Social Media">Social Media</MenuItem>
                  <MenuItem data-testid="talent-pipeline__new-candidate-source-option-agency" value="Agency">Agency</MenuItem>
                  <MenuItem data-testid="talent-pipeline__new-candidate-source-option-walk-in" value="Walk-in">Walk-in</MenuItem>
                  <MenuItem data-testid="talent-pipeline__new-candidate-source-option-internal-transfer" value="Internal Transfer">Internal Transfer</MenuItem>
                  <MenuItem data-testid="talent-pipeline__new-candidate-source-option-other" value="Other">Other</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl data-testid="talent-pipeline__new-candidate-country-control" fullWidth size="small">
                <InputLabel>Country</InputLabel>
                <Select
                  data-testid="talent-pipeline__new-candidate-country-select"
                  value={newCandidateForm.geoRegion}
                  label="Country"
                  onChange={(e) => handleNewCandidateChange('geoRegion', e.target.value)}
                  MenuProps={{ style: { zIndex: 1500 }, disablePortal: false }}
                >
                  <MenuItem data-testid="talent-pipeline__new-candidate-country-option-usa" value="USA">United States (USA)</MenuItem>
                  <MenuItem data-testid="talent-pipeline__new-candidate-country-option-phl" value="PHL">Philippines (PHL)</MenuItem>
                  <MenuItem data-testid="talent-pipeline__new-candidate-country-option-mex" value="MEX">Mexico (MEX)</MenuItem>
                  <MenuItem data-testid="talent-pipeline__new-candidate-country-option-can" value="CAN">Canada (CAN)</MenuItem>
                  <MenuItem data-testid="talent-pipeline__new-candidate-country-option-tto" value="TTO">Trinidad & Tobago (TTO)</MenuItem>
                  <MenuItem data-testid="talent-pipeline__new-candidate-country-option-hkg" value="HKG">Hong Kong (HKG)</MenuItem>
                  <MenuItem data-testid="talent-pipeline__new-candidate-country-option-ind" value="IND">India (IND)</MenuItem>
                  <MenuItem data-testid="talent-pipeline__new-candidate-country-option-pol" value="POL">Poland (POL)</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </Box>
      </IqorModal>

      {/* Snackbar */}
      <Snackbar
        data-testid="talent-pipeline__snackbar"
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        sx={{ zIndex: 2000 }}
      >
        <Alert
          data-testid="talent-pipeline__snackbar-alert"
          onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>

      <RecruiterAssistant
        candidates={candidates.map((c) => ({
          candidateId: c.candidateId,
          name: c.fullName,
          status: c.status,
          subStatus: c.subStatus,
          documents: [],
          country: c.geoRegion || '',
          position: c.positionApplied || '',
          recruiter: c.requisitionOwner || '',
          startDate: c.targetHireDate,
          offerStatus: (() => {
            const POST_OFFER_STAGES = ['PreOnboarding', 'Background Check', 'PreHire Validation', 'PreHire Validation Completed', 'Ready for Hire', 'New Hire'];
            if (POST_OFFER_STAGES.includes(c.status)) return 'Signed';
            if (c.verbalOfferData) return 'Signed';
            if (c.salaryData) return 'Pending';
            if (c.status === 'Verbal Offer' || c.status === 'Offer (Legal)') return 'Pending';
            return undefined;
          })(),
          backgroundCheckStatus: (() => {
            const BG_CLEARED_STAGES = ['PreHire Validation', 'PreHire Validation Completed', 'Ready for Hire', 'New Hire'];
            if (BG_CLEARED_STAGES.includes(c.status)) return 'Cleared';
            if (c.status === 'Background Check') return 'In Progress';
            return undefined;
          })(),
          complianceFlags: c.documentStatus?.includes('Pending') ? ['Missing mandatory documents'] : [],
        }))}
        selectedCandidate={selectedCandidateForDetail ? {
          candidateId: selectedCandidateForDetail.candidateId,
          name: selectedCandidateForDetail.fullName,
          status: selectedCandidateForDetail.status,
          subStatus: selectedCandidateForDetail.subStatus,
          documents: [],
          country: selectedCandidateForDetail.geoRegion || '',
          position: selectedCandidateForDetail.positionApplied || '',
          recruiter: selectedCandidateForDetail.requisitionOwner || '',
        } : null}
        fullCandidates={candidates}
        pipelineContext={selectedRequisition ? {
          pipelineType: pipelineMode || 'Agent/Hourly',
          requisitionName: selectedRequisition.jobTitle || 'Customer Service Agent',
          candidateCount: filteredCandidates.length,
          selectedCandidateName: selectedCandidateForDetail?.fullName || undefined,
          stages: (usesInterviewFlow ? exemptStatusCards : statusCards).map(sc => ({
            name: sc.label,
            count: filteredCandidates.filter(c => getPipelineBucketStatus(c) === sc.status).length,
          })),
        } : null}
        onNavigateToCandidate={(candidateId: string, tab?: number) => {
          const candidate = candidates.find((c) => c.candidateId === candidateId);
          if (candidate) {
            if (tab !== undefined) setDetailActiveTab(tab);
            setSelectedCandidateForDetail(candidate);
            if (!detailMode) setDetailMode('fullscreen');
          }
        }}
      />
    </Box>
    </Box>
  );
}
