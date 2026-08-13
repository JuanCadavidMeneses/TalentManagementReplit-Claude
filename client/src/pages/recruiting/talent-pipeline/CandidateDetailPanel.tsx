import React, { useState, useEffect, useCallback } from 'react';
import JSZip from 'jszip';
import {
  Box,
  Typography,
  IconButton,
  Chip,
  Tooltip,
  Badge,
  TextField,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Snackbar,
  Alert,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  Checkbox,
  FormControlLabel,
  Radio,
  RadioGroup,
  Paper,
  Divider,
  Popover,
} from '@mui/material';
import { IqorCheckbox } from '@/components/IqorCheckbox';
import { DataTable } from '@/components/DataTable';
import type { DataTableColumn } from '@/components/DataTable';
import { CandidateNavigationBar } from '@/components/CandidateNavigationBar';
import SingleDatePicker from '@/components/SingleDatePicker';
import { CandidatePrehirePage } from './CandidatePrehirePage';
import { EditLayout } from '../../../components/layout/EditLayout';
import type { Candidate } from '../../../types/candidate';
import { ALL_DOCUMENTS } from '../../../types/candidate';
import { useNotification } from '../../../context/NotificationContext';
import { CandidateStorage as CandidateApiStorage, type CandidateApplication } from '../../../services/candidateStorage';
import { IqorModal, IqorPrimaryButton, IqorSecondaryButton, IqorDangerButton } from '@/components/iqorDialog';
import AIBorderFilledUrl from '@/assets/icons/AIBorderFilled.svg?url';
import ArticleBorderFilledUrl from '@/assets/icons/ArticleBorderFilled.svg?url';
import AttachFileBorderFilledUrl from '@/assets/icons/AttachFileBorderFilled.svg?url';
import CalendarBorderFilledUrl from '@/assets/icons/CalendarBorderFilled.svg?url';
import CancelBorderFilledUrl from '@/assets/icons/CancelBorderFilled.svg?url';
import CheckBorderFilledUrl from '@/assets/icons/CheckBorderFilled.svg?url';
import CheckCircleBorderFilledUrl from '@/assets/icons/CheckCircleBorderFilled.svg?url';
import CheckCircleFilledUrl from '@/assets/icons/CheckCircleFilled.svg?url';
import ErrorFilledUrl from '@/assets/icons/ErrorFilled.svg?url';
import NotesBorderFilledUrl from '@/assets/icons/ChatBorderFilled.svg?url';
import ClockInBorderFilledUrl from '@/assets/icons/ClockInBorderFilled.svg?url';
import CloseBorderFilledUrl from '@/assets/icons/CloseBorderFilled.svg?url';
import CopyBorderFilledUrl from '@/assets/icons/CopyBorderFilled.svg?url';
import { formatTableDate } from '@/utils/dateFormat';
import CreditCardBorderFilledUrl from '@/assets/icons/CreditCardBorderFilled.svg?url';
import DeleteBorderFilledUrl from '@/assets/icons/DeleteBorderFilled.svg?url';
import DownloadBorderFilledUrl from '@/assets/icons/DownloadBorderFilled.svg?url';
import EditBorderFilledUrl from '@/assets/icons/EditBorderFilled.svg?url';
import FormBorderFilledUrl from '@/assets/icons/FormBorderFilled.svg?url';
import LinkBorderFilledUrl from '@/assets/icons/LinkBorderFilled.svg?url';
import LocationBorderFilledUrl from '@/assets/icons/LocationBorderFilled.svg?url';
import MicrophoneBorderFilledUrl from '@/assets/icons/MicrophoneBorderFilled.svg?url';
import RadioButtonBlankBorderFilledUrl from '@/assets/icons/RadioButtonBlankBorderFilled.svg?url';
import RadioButtonCheckedBorderFilledUrl from '@/assets/icons/RadioButtonCheckedBorderFilled.svg?url';
import SendBorderFilledUrl from '@/assets/icons/SendBorderFilled.svg?url';
import StarBorderFilledUrl from '@/assets/icons/StarBorderFilled.svg?url';
import StarFilledUrl from '@/assets/icons/StarFilled.svg?url';
import TaskBorderFilledUrl from '@/assets/icons/TaskBorderFilled.svg?url';
import UploadBorderFilledUrl from '@/assets/icons/UploadBorderFilled.svg?url';
import VideoBorderFilledUrl from '@/assets/icons/VideoBorderFilled.svg?url';
import ViewBorderFilledUrl from '@/assets/icons/ViewBorderFilled.svg?url';
import NewSmallBorderFilledUrl from '@/assets/icons/NewSmallBorderFilled.svg?url';
import ExpandMoreBorderFilledUrl from '@/assets/icons/ExpandMoreBorderFilled.svg?url';
import ExpandWindowBorderFilledUrl from '@/assets/icons/ExpandWindowBorderFilled.svg?url';
import RefreshBorderFilledUrl from '@/assets/icons/RefreshBorderFilled.svg?url';
import BackgroundBorderFilledUrl from '@/assets/icons/BackgroundBorderFilled.svg?url';
import { FormSelectIconComponent, formSelectProps, selectDropdownPaperSx, FormFieldLabel, formFieldSx, formMultilineFieldSx } from '@/styles/shared';
import { DocViewerFullScreen, AttachmentFile } from '@/components/DocViewerFullScreen';
import { CandidateDocumentsAI, type DocSummaryRow } from './CandidateDocumentsAI';

interface CandidateDetailPanelProps {
  candidate: Candidate;
  onClose: () => void;
  detailMode: 'split' | 'fullscreen';
  onToggleMode: () => void;
  onSetDetailMode?: (mode: 'split' | 'fullscreen') => void;
  pipelineMode: string;
  onGenerateVerbalOffer?: (candidateId: string) => void;
  onCreateLegalOffer?: (candidateId: string) => void;
  onOpenPortal?: (candidateId: string) => void;
  onOpenPrehire?: (candidateId: string) => void;
  onSendEmail?: (candidateId: string) => void;
  onAddNote?: (candidateId: string) => void;
  onInitiateBGC?: (candidateId: string) => void;
  onReject?: (candidateId: string) => void;
  onCandidateSelect?: (candidate: Candidate) => void;
  candidateCounts?: Record<string, number>;
  typologyOptions?: import('@/components/CandidateNavigationBar').TypeOption[];
  stageOptions?: import('@/components/CandidateNavigationBar').StageOption[];
  selectedStageStatus?: string | null;
  onPipelineModeChange?: (mode: string) => void;
  onStageChange?: (status: string | null) => void;
  hideInfoBand?: boolean;
  requisitions?: Array<{
    requisitionId: string;
    status?: string;
    jobTitle?: string;
    location?: string;
    workLocation?: string;
    jobPostingCountry?: string;
  }>;
}

// Agent/Hourly (offer-docs flow). `key` must equal the candidate's stored
// CandidateStatus; `short` is the display label in the stepper.
/* Mirror the Advanced Search (`RequisitionsFilterWidget`) dropdown-list
 * style: the iQor chevron + the rounded, padded popover paper with iQor
 * scrollbar come from `formSelectProps` / `formSelectProps.MenuProps`.
 * `zIndex: 1500` is preserved so Selects rendered inside the panel's MUI
 * dialogs still open above the modal. */
const panelSelectMenuProps = {
  ...formSelectProps.MenuProps,
  disablePortal: false,
  style: { zIndex: 1500 },
};

// Agent/Hourly: collapsed 6-step milestone view
interface MilestoneStep { key: string; short: string; statuses?: string[] }

const AGENT_MILESTONE_PIPELINE: MilestoneStep[] = [
  { key: 'prescreen',      short: 'Prescreen',      statuses: ['Prescreening'] },
  { key: 'offer',          short: 'Offer',          statuses: ['Verbal Offer', 'Offer (Legal)'] },
  { key: 'documents',      short: 'Documents',      statuses: ['Preoffer Docs', 'PreOnboarding'] },
  { key: 'prehire-checks', short: 'Prehire Checks', statuses: ['Background Check'] },
  { key: 'prehire',        short: 'Prehire',        statuses: ['PreHire Validation', 'PreHire Validation Completed'] },
  { key: 'ready-hired',    short: 'Ready / Hired',  statuses: ['Ready for Hire', 'New Hire', 'Hired'] },
];


// Status → extended-color family (mirrors the Talent Pipeline table/card chips).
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

// Maps candidate status → milestone index in AGENT_MILESTONE_PIPELINE.
// Exempt/Confidential stages collapse into the same 6 milestones as Agent/Hourly.
const STATUS_TO_MILESTONE_IDX: Record<string, number> = {
  Prescreening: 0,
  'Recruiter Interview': 1, 'Manager Interview': 1, 'Verbal Offer': 1, 'Offer (Legal)': 1,
  'Preoffer Docs': 2, PreOnboarding: 2,
  'Background Check': 3,
  'PreHire Validation': 4, 'PreHire Validation Completed': 4,
  'Ready for Hire': 5, 'New Hire': 5, Hired: 5,
};

type StepColorKey = 'success' | 'warning' | 'error' | 'active' | 'pending';

function getStepColor(
  stepKey: string,
  stepIdx: number,
  currentMilestoneIdx: number,
  candidate: import('../../../types/candidate').Candidate,
  docs: Array<{ status: string; mandatory: boolean; fileName: string }>,
  offers: Array<{ type: string; status: string }>,
  bgcRecords: Array<{ result: string }>,
): StepColorKey {
  if (currentMilestoneIdx < 0 || stepIdx > currentMilestoneIdx) return 'pending';
  const isCurrentStep = stepIdx === currentMilestoneIdx;
  const rawStatus = String(candidate.status ?? '');
  switch (stepKey) {
    case 'prescreen':
      return candidate.requisitionId ? 'success' : (isCurrentStep ? 'active' : 'warning');
    case 'offer': {
      const legal = offers.find(o => o.type === 'LEGAL');
      if (!legal) return isCurrentStep ? 'active' : 'warning';
      if (legal.status === 'Accepted') return 'success';
      if (legal.status === 'Rejected' || legal.status === 'Declined') return 'error';
      return 'warning';
    }
    case 'documents': {
      const mandatory = docs.filter(d => d.mandatory);
      const allDone = mandatory.length > 0 && mandatory.every(d => d.status === 'Verified' || d.status === 'Validated');
      const anyUploaded = docs.some(d => d.fileName && d.status !== 'Pending');
      if (allDone) return 'success';
      if (anyUploaded) return 'warning';
      return isCurrentStep ? 'active' : 'warning';
    }
    case 'prehire-checks':
      return bgcRecords.some(r => r.result === 'Pass') ? 'success' : (isCurrentStep ? 'active' : 'warning');
    case 'prehire': {
      const done = ['PreHire Validation Completed', 'Ready for Hire', 'New Hire', 'Hired'];
      return done.includes(rawStatus) ? 'success' : (isCurrentStep ? 'active' : 'warning');
    }
    case 'ready-hired':
      return (rawStatus === 'New Hire' || rawStatus === 'Hired') ? 'success' : 'warning';
    default:
      return isCurrentStep ? 'active' : 'success';
  }
}

type InterviewAvaItem = { title: string; content: string; date: string };
type MockInterviewNote = {
  id: string;
  stage: string;
  status: 'Passed' | 'Pending';
  date: string;
  time: string;
  author: string;
  assessment: string;
  rating: number;
  skills: { label: string; iconType: string; value: string }[];
  scheduledInfo?: string;
  avaSummary?: InterviewAvaItem;
  avaBriefing?: InterviewAvaItem;
};

const mockInterviewNotes: MockInterviewNote[] = [
  {
    id: 'int1',
    stage: 'Recruiter Interview',
    status: 'Passed',
    date: 'Mar 15, 2025',
    time: '10:30 AM',
    author: 'Sarah Chen',
    assessment: 'Candidate passed initial phone screening. Strong communication skills, relevant BPO experience. Confident English speaker with bilingual ability confirmed.',
    rating: 4,
    skills: [
      { label: 'Communication', iconType: 'star', value: 'Excellent' },
      { label: 'BPO Experience', iconType: 'check', value: 'Confirmed' },
      { label: 'Language', iconType: 'check', value: 'Bilingual' },
      { label: 'Availability', iconType: 'check', value: 'Immediate' },
    ],
    avaSummary: {
      title: 'Ava AI — Interview Summary',
      content: 'Auto-generated summary: Candidate demonstrated above-average verbal fluency and active listening. Salary expectation (₱23K) is 8% above the ₱21K band — recommend flagging before offer generation. Recommended to advance to Manager Interview.',
      date: 'Mar 15, 2025',
    },
  },
  {
    id: 'int2',
    stage: 'Manager Interview',
    status: 'Pending',
    date: 'Mar 22, 2025',
    time: '2:00 PM',
    author: 'Mike Johnson',
    assessment: '',
    rating: 0,
    skills: [],
    scheduledInfo: 'In-person interview with Michael Chen (Hiring Manager) scheduled for Mar 22, 2025 at 2:00 PM. Location: BGC Taguig Office, Room 3.',
    avaBriefing: {
      title: 'Ava AI — Pre-Interview Briefing',
      content: 'Suggested interview focus areas based on role requirements: (1) Technical troubleshooting scenarios for AT&T products, (2) Customer escalation handling, (3) Schedule flexibility for shifting hours. Candidate\'s Concentrix experience is directly relevant.',
      date: 'Mar 19, 2025',
    },
  },
];

type GeneralNote = { id: string; text: string; date: string; time: string; author: string };

const mockGeneralNotes: GeneralNote[] = [
  { id: 'n1', text: 'This one is a rockstar — super sharp on the phone.', date: 'Mar 20, 2025', time: '3:45 PM', author: 'sarah.chen' },
  { id: 'n2', text: 'Called previous employer for reference, waiting to hear back.', date: 'Mar 18, 2025', time: '11:20 AM', author: 'mike.johnson' },
  { id: 'n3', text: 'Prefers night shift, ok with weekends.', date: 'Mar 15, 2025', time: '2:10 PM', author: 'sarah.chen' },
];


export interface CommEntry {
  id: string;
  title: string;
  mandatory: boolean;
  source: string;        // Email, System, SMS, Phone Call, In Person...
  status: 'Success' | 'Pending' | 'Disabled' | 'Failed';
  sentDate: string;      // 'Mar 16, 2025'
  sentTime: string;      // '9:00 AM'
  sentBy: string;        // display name or 'System'
  domainId: string;      // e.g. 'system', 'sarah.chen'
  description?: string;
  canResend: boolean;
}

const mockComms: CommEntry[] = [
  { id: 'c4', title: 'Application Received', mandatory: true, source: 'Email', status: 'Success', sentDate: 'Jan 13, 2025', sentTime: '8:02 AM', sentBy: 'System', domainId: 'system', description: 'Auto-acknowledgment email sent to candidate upon application submission.', canResend: true },
  { id: 'c3', title: 'Screening Confirmation', mandatory: false, source: 'Reply', status: 'Success', sentDate: 'Mar 14, 2025', sentTime: '10:15 AM', sentBy: 'Grace Lopez', domainId: 'grace.lopez', description: 'Candidate confirmed attendance for initial phone screening.', canResend: false },
  { id: 'c1', title: 'Interview Invitation Sent', mandatory: true, source: 'Email', status: 'Success', sentDate: 'Mar 16, 2025', sentTime: '9:00 AM', sentBy: 'System', domainId: 'system', description: 'Formal interview invitation sent with date, time, and location details.', canResend: true },
  { id: 'c2', title: 'Status Update Notification', mandatory: false, source: 'System', status: 'Disabled', sentDate: 'Mar 19, 2025', sentTime: '2:30 PM', sentBy: 'System', domainId: 'system', description: 'Automated notification sent for status change to Preoffer Docs.', canResend: false },
];

const COMM_STATUS_STYLE: Record<CommEntry['status'], { dot: string; text: string }> = {
  Success: { dot: 'var(--background-extended-green-main)', text: 'var(--text-success-main)' },
  Pending: { dot: 'var(--background-warning-main)', text: 'var(--text-warning-main)' },
  Disabled: { dot: 'var(--background-neutral-soft)', text: 'var(--text-disabled)' },
  Failed: { dot: 'var(--background-error-main)', text: 'var(--text-error-main)' },
};

const mockDocuments = [
  { id: 'd1', name: 'Government Valid ID', mandatory: true, status: 'Verified', fileName: 'valid_id.pdf', uploadedDate: 'Mar 10, 2025' },
  { id: 'd2', name: 'Previous Payslip / COE', mandatory: true, status: 'Validated', fileName: 'payslip_2024.pdf', uploadedDate: 'Mar 11, 2025' },
  { id: 'd3', name: 'SSS Number Document', mandatory: true, status: 'Uploaded', fileName: 'sss_doc.pdf', uploadedDate: 'Mar 12, 2025' },
  { id: 'd4', name: 'TIN Document', mandatory: true, status: 'Rejected', fileName: 'tin_blurry.jpg', uploadedDate: 'Mar 12, 2025' },
  { id: 'd5', name: 'NBI Clearance', mandatory: true, status: 'Pending', fileName: '', uploadedDate: '' },
  { id: 'd6', name: 'Birth Certificate', mandatory: true, status: 'Uploaded', fileName: 'birth_cert.pdf', uploadedDate: 'Mar 14, 2025' },
  { id: 'd7', name: 'Marriage Contract', mandatory: false, status: 'Pending', fileName: '', uploadedDate: '' },
  { id: 'd8', name: 'School Record (Diploma/TOR)', mandatory: true, status: 'Verified', fileName: 'diploma.pdf', uploadedDate: 'Mar 10, 2025' },
];

const mockOffers = [
  { id: 'o1', type: 'LEGAL', status: 'Accepted', salary: '₱25,000/mo', jobTitle: 'Customer Service Agent', recruiter: 'Sarah Chen', sentDate: 'Mar 20, 2025', acceptedDate: 'Mar 22, 2025' },
  { id: 'o2', type: 'VERBAL', status: 'Pending', salary: '₱23,500/mo', jobTitle: 'Customer Service Agent', recruiter: 'Mike Johnson', sentDate: 'Mar 15, 2025', acceptedDate: '' },
];

const mockBGC = [
  { id: 'bgc1', bgcId: 'BGC-2025-0142', result: 'Pass', docCount: 3, vendor: 'Sterling', date: 'Mar 25, 2025', author: 'HR Ops' },
];

const mockAudit = [
  { id: 'a1', type: 'Status Change', title: 'Status changed to Preoffer Docs', description: 'Candidate moved from Prescreening to Preoffer Docs stage', author: 'Sarah Chen', date: 'Mar 20, 2025 · 2:30 PM', color: 'var(--text-extended-teal-main)', bgColor: 'var(--background-extended-teal-soft)', isAva: false },
  { id: 'a2', type: 'Document Upload', title: 'Government Valid ID uploaded', description: 'Document uploaded and pending verification', author: 'Candidate', date: 'Mar 18, 2025 · 11:15 AM', color: 'var(--text-extended-orange-main)', bgColor: 'var(--background-extended-orange-soft)', isAva: false },
  { id: 'a3', type: 'Email Sent', title: 'Interview invitation email sent', description: 'Formal interview invitation sent with schedule details', author: 'System', date: 'Mar 16, 2025 · 9:00 AM', color: 'var(--text-secondary-main)', bgColor: 'var(--background-info-subtle)', isAva: false },
  { id: 'a4', type: 'Note Added', title: 'Initial screening note added', description: 'Recruiter added screening assessment notes', author: 'Sarah Chen', date: 'Mar 15, 2025 · 10:45 AM', color: 'var(--text-extended-violet-main)', bgColor: 'var(--background-extended-violet-soft)', isAva: false },
  { id: 'a5', type: 'AI Action', title: 'Ava AI — Fit score calculated', description: 'AI analysis complete. Score: 91/100. Recommended to advance.', author: 'Ava AI', date: 'Mar 15, 2025 · 9:12 AM', color: 'var(--text-extended-blue-main)', bgColor: 'var(--background-extended-blue-subtle)', isAva: true },
  { id: 'a6', type: 'Application', title: 'Application received', description: 'New candidate application submitted for Agent position', author: 'System', date: 'Mar 10, 2025 · 8:00 AM', color: 'var(--text-neutral-main)', bgColor: 'var(--background-neutral-soft)', isAva: false },
];

// Design rule: the candidate identity header is always the plain neutral
// paper-subtle surface, never status-driven. Status colors (success/warning/error) are reserved for the
// status/substatus chips, pending indicators, and alerts inside/around the header.
const HEADER_STYLE = {
  bg: 'var(--background-paper-subtle)',
  text: 'var(--text-primary-main)',
  btn: 'var(--icon-neutral-main)',
  btnHoverBg: 'var(--action-primary-hovered)',
  stepActive: 'var(--background-extended-teal-main)',
  stepActiveText: 'var(--text-softer)',
  stepPending: 'var(--background-extended-teal-subtle)',
  stepPendingText: 'var(--text-extended-teal-hard)',
  connectorDone: 'var(--background-extended-teal-main)',
  connector: 'var(--border-extended-teal-soft)',
} as const;

function iconMask(url: string, size: string = 'var(--spacing-16)', color: string = 'currentColor'): React.CSSProperties & Record<string, unknown> {
  return {
    display: 'inline-block',
    width: size,
    height: size,
    minWidth: size,
    minHeight: size,
    flexShrink: 0,
    backgroundColor: color,
    mask: `url("${url}") no-repeat center / contain`,
    WebkitMask: `url("${url}") no-repeat center / contain`,
  };
}

function aiIconMask(url: string, size: string = 'var(--spacing-16)'): React.CSSProperties & Record<string, unknown> {
  return {
    display: 'inline-block',
    width: size,
    height: size,
    minWidth: size,
    minHeight: size,
    flexShrink: 0,
    background: 'linear-gradient(135deg, var(--icon-extended-blue-main) 0%, var(--icon-extended-red-main) 100%)',
    mask: `url("${url}") no-repeat center / contain`,
    WebkitMask: `url("${url}") no-repeat center / contain`,
  };
}

export function CandidateDetailPanel({
  candidate,
  onClose,
  detailMode,
  onToggleMode,
  onSetDetailMode,
  pipelineMode,
  onGenerateVerbalOffer,
  onCreateLegalOffer,
  onOpenPortal,
  onOpenPrehire,
  onSendEmail,
  onAddNote,
  onInitiateBGC,
  onReject,
  onCandidateSelect,
  candidateCounts,
  typologyOptions,
  stageOptions,
  selectedStageStatus,
  onPipelineModeChange,
  onStageChange,
  hideInfoBand = false,
  requisitions = [],
}: CandidateDetailPanelProps) {
  const { addLocalNotification } = useNotification();
  const [activeTab, setActiveTab] = useState(0);

  // All applications belonging to the same person (matched by email server-side).
  const [applications, setApplications] = useState<CandidateApplication[]>([]);
  const [appsAnchorEl, setAppsAnchorEl] = useState<HTMLElement | null>(null);
  const [notesAnchorEl, setNotesAnchorEl] = useState<HTMLElement | null>(null);
  const [comms, setComms] = useState<CommEntry[]>(mockComms);
  const [addCommOpen, setAddCommOpen] = useState(false);
  const [commDraft, setCommDraft] = useState({ title: '', source: 'Phone Call', date: '', time: '', notes: '' });
  useEffect(() => {
    let cancelled = false;
    setApplications([]);
    CandidateApiStorage.getApplications(candidate.id || candidate.candidateId)
      .then((apps) => { if (!cancelled) setApplications(apps); })
      .catch(() => { if (!cancelled) setApplications([]); });
    return () => { cancelled = true; };
  }, [candidate.id, candidate.candidateId]);

  const handleOpenOtherApplication = async (app: CandidateApplication) => {
    setAppsAnchorEl(null);
    try {
      const full = await CandidateApiStorage.getById(app.id);
      if (full && onCandidateSelect) onCandidateSelect(full);
    } catch (err) {
      console.error('Failed to open application', err);
    }
  };
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [noteDialogOpen, setNoteDialogOpen] = useState(false);
  const [uploadDocsDialogOpen, setUploadDocsDialogOpen] = useState(false);
  const [bgcDialogOpen, setBgcDialogOpen] = useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'info' }>({ open: false, message: '', severity: 'success' });

  const handleCopyValue = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setSnackbar({ open: true, message: `${label} copied to clipboard`, severity: 'success' });
    } catch {
      setSnackbar({ open: true, message: `Failed to copy ${label.toLowerCase()}`, severity: 'info' });
    }
  };

  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [emailTemplate, setEmailTemplate] = useState('');
  const [noteText, setNoteText] = useState('');
  const [generalNotes, setGeneralNotes] = useState<GeneralNote[]>(mockGeneralNotes);
  const [bgcVendor, setBgcVendor] = useState('Sterling');
  const [bgcPackage, setBgcPackage] = useState('Standard');
  const [bgcDocuments, setBgcDocuments] = useState<Array<{
    id: string;
    documentType: string;
    orderId: string;
    vendorName: string;
    requestDate: string;
    completionDate: string;
    result: string;
    comment: string;
    attachmentName: string;
  }>>([]);
  const [selectedDocumentTypes, setSelectedDocumentTypes] = useState<string[]>([]);
  const [customDocumentName, setCustomDocumentName] = useState('');
  const [additionalDocuments, setAdditionalDocuments] = useState<string[]>([]);
  const [rejectReason, setRejectReason] = useState('');
  const [documents, setDocuments] = useState<DocSummaryRow[]>([]);
  const [previewDoc, setPreviewDoc] = useState<AttachmentFile | null>(null);
  const handleDownloadAllDocuments = useCallback(async () => {
    const uploadedDocs = documents.filter(d => d.fileName && d.status !== 'Pending');
    if (uploadedDocs.length === 0) {
      setSnackbar({ open: true, message: 'No uploaded documents to download', severity: 'info' });
      return;
    }
    try {
      const zip = new JSZip();
      uploadedDocs.forEach(doc => {
        const content = `Document: ${doc.name}\nFile: ${doc.fileName}\nStatus: ${doc.status}\nUploaded: ${doc.uploadedDate}\nCandidate: ${candidate.fullName} (${candidate.candidateId})`;
        zip.file(doc.fileName || `${doc.name}.txt`, content);
      });
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${candidate.candidateId}_documents.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setSnackbar({ open: true, message: `Downloaded ${uploadedDocs.length} documents as ZIP`, severity: 'success' });
    } catch {
      setSnackbar({ open: true, message: 'Failed to generate ZIP file', severity: 'info' });
    }
  }, [candidate, documents]);

  const [editingPersonalInfo, setEditingPersonalInfo] = useState(false);
  const [editedFields, setEditedFields] = useState<Record<string, string>>({});
  const [stageDialogOpen, setStageDialogOpen] = useState(false);
  const [selectedNewStage, setSelectedNewStage] = useState('');
  const [interviewDialogOpen, setInterviewDialogOpen] = useState(false);
  const [interviewDate, setInterviewDate] = useState('');
  const [interviewTime, setInterviewTime] = useState('');
  const [interviewType, setInterviewType] = useState('Phone Screen');
  const [interviewInterviewer, setInterviewInterviewer] = useState('');
  const [interviewNotes, setInterviewNotes] = useState('');
  const [teamsEnabled, setTeamsEnabled] = useState(false);
  const [teamsMeetingLink, setTeamsMeetingLink] = useState('');
  const [teamsLinkCopied, setTeamsLinkCopied] = useState(false);
  const [schedulingDialogOpen, setSchedulingDialogOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(0);
  const [resultDialogOpen, setResultDialogOpen] = useState(false);
  const [resultDecision, setResultDecision] = useState('Passed — Advance to Offer');
  const [resultDuration, setResultDuration] = useState('60 minutes');
  const [resultNotes, setResultNotes] = useState('Strong technical background. Demonstrated solid understanding of client product ecosystem. Communication skills above expectations. Recommend advancing to offer stage.');
  const [resultRecommendation, setResultRecommendation] = useState('Strongly Recommend — Advance immediately');
  const [resultSalaryAlignment, setResultSalaryAlignment] = useState('Candidate accepts offered salary');
  const [competencyRatings, setCompetencyRatings] = useState<Record<string, number>>({
    'Technical Knowledge': 4, 'Customer Handling': 4, 'Problem Solving': 4,
    'Communication': 4, 'Leadership Potential': 4, 'Cultural Fit': 4,
  });
  type AssessmentSubScore = { label: string; value: string; note: string; tone: 'success' | 'warning' | 'info' };
  type AssessmentCardInfo = {
    id: string;
    type: string;
    mandatory: boolean;
    status: 'Completed' | 'Pending';
    source: string;
    date?: string;
    score?: string;
    result?: 'Passed' | 'Failed' | 'Pending';
    subScores?: AssessmentSubScore[];
    summary?: string;
    hasRecording?: boolean;
    notes?: string;
    url?: string;
    attachments?: string[];
    interviewer?: string;
    participants?: string;
    recruiter?: string;
  };
  const defaultAssessmentCards: AssessmentCardInfo[] = [
    {
      id: 'as1', type: 'Talkscore', mandatory: true, status: 'Completed', source: 'AI/Automated',
      date: 'Mar 18, 2025', score: 'B2 — 8.0 / 10', result: 'Passed', hasRecording: true,
      subScores: [
        { label: 'Fluency', value: '8.4', note: 'Strong', tone: 'success' },
        { label: 'Grammar', value: '6.9', note: 'Can improve', tone: 'warning' },
        { label: 'Pronunciation', value: '7.8', note: 'Above average', tone: 'info' },
      ],
      summary: 'Candidate communicates clearly with natural pacing. Minor grammar slips under time pressure; vocabulary range fits customer-facing roles.',
    },
    {
      id: 'as2', type: 'Typing Test', mandatory: true, status: 'Completed', source: 'AI/Automated',
      date: 'Mar 18, 2025', score: '45 WPM · 97% accuracy', result: 'Passed',
    },
    {
      id: 'as3', type: 'Versant', mandatory: false, status: 'Completed', source: 'AI/Automated',
      date: 'Mar 19, 2025', score: '60 / 80 — CEFR B2', result: 'Passed', hasRecording: true,
      subScores: [
        { label: 'Sentence Mastery', value: '64', note: 'Strong', tone: 'success' },
        { label: 'Vocabulary', value: '66', note: 'Strong', tone: 'success' },
        { label: 'Fluency', value: '58', note: 'Above average', tone: 'info' },
        { label: 'Pronunciation', value: '52', note: 'Can improve', tone: 'warning' },
        { label: 'Intelligibility', value: '4', note: 'Good', tone: 'success' },
      ],
      summary: 'Candidate easily handles a wide variety of discourse and speaking styles, and can contribute to a native-paced discussion. Speech is generally fluent, smooth and clear; candidate controls appropriate language structure when speaking about complex material. Listeners may require a little effort at times to understand some of the candidate\u2019s speech.',
    },
    {
      id: 'as4', type: 'Hiring Manager Interview', mandatory: true, status: 'Pending', source: 'In Person — On Site',
      date: 'Mar 22, 2025 2:00 PM', interviewer: 'Michael Chen', recruiter: 'Mike Johnson · HR Ops',
    },
  ];
  const [assessmentCards, setAssessmentCards] = useState<AssessmentCardInfo[]>(defaultAssessmentCards);
  const [viewAssessment, setViewAssessment] = useState<AssessmentCardInfo | null>(null);
  const [assessmentFormOpen, setAssessmentFormOpen] = useState(false);
  const [assessmentEditingId, setAssessmentEditingId] = useState<string | null>(null);
  type AssessmentDraft = {
    type: string; title: string; source: string; mandatory: boolean;
    score: string; status: 'Pending' | 'Completed'; result: 'Passed' | 'Failed' | 'Pending';
    notes: string; url: string; attachments: string[];
    interviewer: string; participants: string; interviewDate: string; recruiter: string;
  };
  const emptyAssessmentDraft: AssessmentDraft = {
    type: 'Talkscore', title: '', source: 'AI/Automated — Digital Platform', mandatory: false,
    score: '', status: 'Pending', result: 'Pending', notes: '', url: '', attachments: [],
    interviewer: '', participants: '', interviewDate: '', recruiter: '',
  };
  const [assessmentDraft, setAssessmentDraft] = useState<AssessmentDraft>(emptyAssessmentDraft);
  const assessmentSourceOptions = [
    'AI/Automated — Digital Platform',
    'Digital English Assessment',
    'Virtual Meeting (video call)',
    'Phone',
    'In Person — On Site',
    'In Person — Academy / Institute',
    'In Person — Medical Center / Clinic',
    'Individual Interview',
    'Collective / Group Interview',
    'Third-Party Provider',
    'Other',
  ];
  useEffect(() => {
    setAssessmentCards(defaultAssessmentCards);
    setViewAssessment(null);
    setAssessmentFormOpen(false);
    setAssessmentEditingId(null);
    setDocuments([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidate.id]);

  const usesInterviewFlow = pipelineMode === 'Exempt' || pipelineMode === 'Confidential';

  const rawStatus = String(candidate.status ?? '');
  // All pipeline modes share the same 6-step milestone index.
  const currentStageIdx = STATUS_TO_MILESTONE_IDX[rawStatus] ?? -1;

  const isPrehireValidation = candidate.status === 'PreHire Validation';

  const notesCommsTotal = generalNotes.length;

  // Per-tab status derived from mandatory information completeness:
  // 'complete' (all mandatory info present), 'pending' (mandatory info missing),
  // 'error' (something needs correction), 'neutral' (informational tab, nothing required).
  type TabStatus = 'complete' | 'pending' | 'error' | 'neutral';

  // Mandatory Summary fields — missing ones surface as a red pending count on the tab.
  const summaryNameParts = (candidate.fullName || '').trim().split(/\s+/).filter(Boolean);
  const summaryLinkedReq = requisitions.find(r => r.requisitionId === candidate.requisitionId);
  const summarySubStatus = applications.find(a => a.isCurrent)?.subStatus || candidate.subStatus || '';
  // Only user-provided fields count as mandatory/pending — system-generated
  // values (IDs, dates, states, requisition data) can never be "missing".
  const summaryMandatoryValues: unknown[] = [
    candidate.firstName || summaryNameParts[0],                                    // First Name
    candidate.lastName || (summaryNameParts.length > 1 ? summaryNameParts.slice(1).join(' ') : ''), // Last Name
    candidate.email,                                                               // Email Address
  ];
  const summaryMissingCount = summaryMandatoryValues.filter(v => !v).length;
  const docsRejected = documents.some(d => d.status === 'Rejected');
  const docsPending = documents.some(d => d.status === 'Pending');

  const tabs: { label: string; count: number; status: TabStatus }[] = [
    { label: 'Summary', count: summaryMissingCount, status: summaryMissingCount > 0 ? 'pending' : 'complete' },
    {
      label: 'Assessments',
      count: assessmentCards.filter(a => a.mandatory && a.status !== 'Completed').length,
      status: assessmentCards.some(a => a.status === 'Completed' && a.result === 'Failed')
        ? 'error'
        : assessmentCards.some(a => a.mandatory && a.status !== 'Completed') ? 'pending' : 'complete',
    },
    {
      label: 'Communications',
      count: notesCommsTotal,
      status: comms.some(c => c.status === 'Failed')
        ? 'error'
        : comms.some(c => c.status === 'Pending') ? 'pending' : 'complete',
    },
    {
      label: 'Documents',
      count: documents.filter(d => d.status !== 'Pending').length,
      status: docsRejected ? 'error' : docsPending ? 'pending' : documents.length > 0 ? 'complete' : 'pending',
    },
    { label: 'Offers', count: mockOffers.length, status: mockOffers.length > 0 ? 'complete' : 'neutral' },
    { label: 'Background Check', count: mockBGC.length, status: mockBGC.length > 0 ? 'complete' : 'neutral' },
    { label: 'Audit', count: mockAudit.filter(a => !a.isAva).length, status: 'complete' },
    ...(isPrehireValidation ? [{ label: 'Validation', count: 0, status: 'pending' as TabStatus }] : []),
  ];

  const docStats = {
    uploaded: documents.filter(d => d.status === 'Uploaded').length,
    validated: documents.filter(d => d.status === 'Validated').length,
    rejected: documents.filter(d => d.status === 'Rejected').length,
    verified: documents.filter(d => d.status === 'Verified').length,
    pending: documents.filter(d => d.status === 'Pending').length,
    total: documents.length,
  };

  const updateDocStatus = (id: string, newStatus: string) =>
    setDocuments(prev => prev.map(d => d.id === id ? { ...d, status: newStatus } : d));

  type DocAction = { icon: string; color: string; tooltip: string; nextStatus: string };
  const docActionConfig: Record<string, DocAction[]> = {
    Uploaded: [
      { icon: CheckCircleBorderFilledUrl, color: 'var(--icon-success-main)', tooltip: 'Verify', nextStatus: 'Verified' },
      { icon: CancelBorderFilledUrl,      color: 'var(--icon-error-main)',   tooltip: 'Reject',  nextStatus: 'Rejected' },
    ],
    Validated: [
      { icon: CheckCircleBorderFilledUrl, color: 'var(--icon-success-main)', tooltip: 'Confirm (Verify)', nextStatus: 'Verified' },
      { icon: CancelBorderFilledUrl,      color: 'var(--icon-error-main)',   tooltip: 'Reject',           nextStatus: 'Rejected' },
    ],
    Verified: [
      { icon: RefreshBorderFilledUrl, color: 'var(--icon-warning-main)', tooltip: 'Revert to Uploaded', nextStatus: 'Uploaded' },
    ],
    Rejected: [
      { icon: RefreshBorderFilledUrl, color: 'var(--icon-warning-main)',  tooltip: 'Restore to Uploaded',    nextStatus: 'Uploaded' },
      { icon: SendBorderFilledUrl,    color: 'var(--icon-primary-main)',  tooltip: 'Request Re-upload',       nextStatus: 'Pending'  },
    ],
  };

  const docStatusColor: Record<string, { bg: string; text: string; dot: string }> = {
    Uploaded: { bg: 'var(--background-info-subtle)', text: 'var(--text-secondary-main)', dot: 'var(--background-secondary-main)' },
    Validated: { bg: 'var(--background-warning-soft)', text: 'var(--text-warning-main)', dot: 'var(--background-warning-main)' },
    Rejected: { bg: 'var(--background-error-subtle)', text: 'var(--text-error-main)', dot: 'var(--background-error-main)' },
    Verified: { bg: 'var(--background-extended-violet-soft)', text: 'var(--text-extended-violet-main)', dot: 'var(--background-extended-violet-main)' },
    Pending: { bg: 'var(--background-warning-soft)', text: 'var(--text-warning-main)', dot: 'var(--background-warning-main)' },
  };

  const handleAddBGCDocument = () => {
    setBgcDocuments([...bgcDocuments, {
      id: String(Date.now()),
      documentType: '',
      orderId: '',
      vendorName: '',
      requestDate: '',
      completionDate: '',
      result: '',
      comment: '',
      attachmentName: '',
    }]);
    setSnackbar({ open: true, message: 'BGC document added', severity: 'success' });
  };

  const handleRemoveBGCDocument = (index: number) => {
    setBgcDocuments(prev => prev.filter((_, i) => i !== index));
    setSnackbar({ open: true, message: 'BGC document removed', severity: 'success' });
  };

  const handleSaveBGCRecord = () => {
    setBgcDocuments([]);
    setBgcDialogOpen(false);
    setSnackbar({ open: true, message: 'BGC records saved successfully', severity: 'success' });
  };

  const handleAddCustomDocument = () => {
    const trimmed = customDocumentName.trim();
    if (trimmed && !additionalDocuments.includes(trimmed) && !ALL_DOCUMENTS.some(d => d.name === trimmed)) {
      setAdditionalDocuments([...additionalDocuments, trimmed]);
      setCustomDocumentName('');
      setSnackbar({ open: true, message: `Document "${trimmed}" added`, severity: 'success' });
    }
  };

  const handleRemoveCustomDocument = (doc: string) => {
    setAdditionalDocuments(additionalDocuments.filter(d => d !== doc));
    setSnackbar({ open: true, message: `Document "${doc}" removed`, severity: 'success' });
  };

  const handleUploadDocument = () => {
    setSelectedDocumentTypes([]);
    setCustomDocumentName('');
    setAdditionalDocuments([]);
    setUploadDocsDialogOpen(false);
    setSnackbar({ open: true, message: `${selectedDocumentTypes.length} document(s) uploaded successfully`, severity: 'success' });
  };

  // Plain header; status colors only on chips/alerts (see HEADER_STYLE).
  const headerStyle = HEADER_STYLE;

  const candidateNameParts = (candidate.fullName || '').trim().split(/\s+/).filter(Boolean);
  const derivedFirstName = candidate.firstName || candidateNameParts[0] || '';
  const derivedLastName = candidate.lastName || (candidateNameParts.length > 1 ? candidateNameParts.slice(1).join(' ') : '');


  // Shared label renderer — red leading asterisk for mandatory fields.
  const summaryFieldLabel = (label: string, required?: boolean) => (
    <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-2)' }}>
      {required && <Box component="span" sx={{ color: 'var(--text-error-main)', mr: 'var(--spacing-2)' }}>*</Box>}
      {label}
    </Typography>
  );

  // Employee-profile-style section card: light header bar + fields grid.
  const summarySectionCardSx = {
    border: 'var(--stroke-1) solid var(--border-neutral-soft)',
    borderRadius: 'var(--border-radius-12)',
    overflow: 'hidden',
  } as const;
  const summarySectionHeaderSx = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    px: 'var(--spacing-16)',
    py: 'var(--spacing-8)',
    minHeight: 'var(--spacing-44)',
    backgroundColor: 'var(--background-neutral-subtle)',
  } as const;
  const summarySectionBodySx = {
    p: 'var(--spacing-16)',
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: 'var(--spacing-16) var(--spacing-24)',
  } as const;

  const renderSummaryTab = () => (
    <Box sx={{ p: 'var(--spacing-16)', display: 'flex', flexDirection: 'column', gap: 'var(--spacing-16)' }}>
      <Box data-testid="candidate-detail-panel__summary-personal-card" sx={summarySectionCardSx}>
        <Box sx={summarySectionHeaderSx}>
          <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)'}}>Personal Information</Typography>
          {editingPersonalInfo ? (
            <Box sx={{ display: 'flex', gap: 'var(--spacing-4)' }}>
              <Tooltip arrow title="Cancel">
                <IconButton data-testid="candidate-detail-panel__secondary-btn-1" size="small"
                  onClick={() => { setEditingPersonalInfo(false); setEditedFields({}); }}
                  sx={{ p: 'var(--spacing-6)', '&:hover': { background: 'var(--action-primary-hovered)' } }}>
                  <Box component="span" sx={iconMask(CancelBorderFilledUrl, 'var(--spacing-20)', 'var(--icon-error-main)')} />
                </IconButton>
              </Tooltip>
              <Tooltip arrow title="Save">
                <IconButton data-testid="candidate-detail-panel__primary-btn-1" size="small"
                  onClick={() => { setEditingPersonalInfo(false); setEditedFields({}); setSnackbar({ open: true, message: 'Personal information updated', severity: 'success' }); }}
                  sx={{ p: 'var(--spacing-6)', '&:hover': { background: 'var(--action-primary-hovered)' } }}>
                  <Box component="span" sx={iconMask(CheckCircleBorderFilledUrl, 'var(--spacing-20)', 'var(--icon-success-main)')} />
                </IconButton>
              </Tooltip>
            </Box>
          ) : (
            <Tooltip arrow title="Edit">
              <IconButton data-testid="candidate-detail-panel__primary-btn-2" size="small"
                onClick={() => setEditingPersonalInfo(true)}
                sx={{ p: 'var(--spacing-6)', color: 'var(--icon-neutral-main)', '&:hover': { background: 'var(--action-primary-hovered)' } }}>
                <Box component="span" sx={iconMask(EditBorderFilledUrl, 'var(--spacing-18)', 'var(--icon-neutral-main)')} />
              </IconButton>
            </Tooltip>
          )}
        </Box>
        <Box sx={summarySectionBodySx}>
          {[
            { label: 'First Name', key: 'firstName', value: derivedFirstName, required: true },
            { label: 'Last Name', key: 'lastName', value: derivedLastName, required: true },
            { label: 'Email Address', key: 'email', value: candidate.email, isLink: true, required: true },
            { label: 'Phone Number', key: 'phone', value: candidate.phone, required: false },
          ].map(f => (
            <Box key={f.label}>
              {summaryFieldLabel(f.label, f.required)}
              {editingPersonalInfo ? (
                <TextField data-testid={`candidate-detail-panel__personal-${f.key}-input`} size="small" fullWidth
                  value={editedFields[f.key] !== undefined ? editedFields[f.key] : (f.value || '')}
                  onChange={(e) => setEditedFields({ ...editedFields, [f.key]: e.target.value })}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: 'var(--border-radius-8)',
                      '& fieldset': { borderColor: 'var(--border-primary-soft)' },
                      '&:hover fieldset': { borderColor: 'var(--border-primary-soft)' },
                      '&.Mui-focused fieldset': { borderColor: 'var(--border-primary-soft)', borderWidth: 'var(--stroke-1)' },
                    },
                    '& .MuiOutlinedInput-input': {
                      padding: 'var(--spacing-8) var(--spacing-12)',
                      color: 'var(--text-primary-main)',
                    },
                  }} />
              ) : (f.key === 'email' || f.key === 'phone') && f.value ? (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
                  <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.value}</Typography>
                  <Tooltip arrow data-testid={`candidate-detail-panel__copy-${f.key}-tooltip`} title={`Copy ${f.key === 'email' ? 'email' : 'phone'}`}>
                    <IconButton data-testid={`candidate-detail-panel__copy-${f.key}-button`} size="small"
                      onClick={() => handleCopyValue(f.value as string, f.key === 'email' ? 'Email' : 'Phone')}
                      sx={{ p: 'var(--spacing-2)', color: 'var(--icon-neutral-main)', '&:hover': { background: 'var(--action-primary-hovered)' } }}>
                      <Box component="span" sx={iconMask(CopyBorderFilledUrl, 'var(--spacing-14)')} />
                    </IconButton>
                  </Tooltip>
                </Box>
              ) : (
                <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)'}}>{f.value || ''}</Typography>
              )}
            </Box>
          ))}
        </Box>
      </Box>

      <Box data-testid="candidate-detail-panel__summary-application-card" sx={summarySectionCardSx}>
        <Box sx={summarySectionHeaderSx}>
          <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)'}}>Application Information</Typography>
        </Box>
        <Box sx={summarySectionBodySx}>
          {[
            { label: 'Candidate ID', value: candidate.candidateId, required: false },
            { label: 'Application ID', value: candidate.applicationId, required: false },
            { label: 'Applied Date', value: formatTableDate(candidate.appliedDate || candidate.applicationDate, ''), required: false },
            { label: 'Application State', value: candidate.status, required: false },
            { label: 'Application Substatus', value: summarySubStatus, required: false },
            { label: 'Source', value: candidate.source, required: false },
          ].map(f => (
            <Box key={f.label}>
              {summaryFieldLabel(f.label, f.required)}
              <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)'}}>{f.value || ''}</Typography>
            </Box>
          ))}
        </Box>
      </Box>

      <Box data-testid="candidate-detail-panel__summary-requisition-card" sx={summarySectionCardSx}>
        <Box sx={summarySectionHeaderSx}>
          <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)'}}>Requisition Information</Typography>
        </Box>
        <Box sx={summarySectionBodySx}>
          {/* Read-only: sourced from the requisition record the candidate applied to. */}
          {[
            { label: 'Requisition ID', value: summaryLinkedReq?.requisitionId || candidate.requisitionId, required: false },
            { label: 'Job Title', value: summaryLinkedReq?.jobTitle, required: false },
            { label: 'Country', value: summaryLinkedReq?.jobPostingCountry, required: false },
            { label: 'Work Location', value: summaryLinkedReq?.workLocation || summaryLinkedReq?.location, required: false },
          ].map(f => (
            <Box key={f.label}>
              {summaryFieldLabel(f.label, f.required)}
              <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)'}}>{f.value || ''}</Typography>
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );


  const getSkillIcon = (iconType: string) => {
    switch (iconType) {
      case 'star': return <Box component="span" sx={{ ...iconMask(StarFilledUrl, 'var(--spacing-14)', 'var(--icon-warning-main)'), mr: 'var(--spacing-2)' }} />;
      case 'check': return <Box component="span" sx={{ ...iconMask(CheckCircleFilledUrl, 'var(--spacing-14)', 'var(--icon-success-main)'), mr: 'var(--spacing-2)' }} />;
      default: return <Box component="span" sx={{ ...iconMask(CheckCircleFilledUrl, 'var(--spacing-14)', 'var(--icon-success-main)'), mr: 'var(--spacing-2)' }} />;
    }
  };


  const schedulingSlots = [
    { day: 'Mon, Mar 24, 2025', time: '10:00 AM - 11:00 AM', loc: 'BGC Taguig, Room 3' },
    { day: 'Tue, Mar 25, 2025', time: '2:00 PM - 3:00 PM', loc: 'BGC Taguig, Room 1' },
    { day: 'Wed, Mar 26, 2025', time: '9:00 AM - 10:00 AM', loc: 'Virtual, MS Teams' },
  ];

  const handleConfirmSlot = () => {
    setSchedulingDialogOpen(false);
    const slotLabel = schedulingSlots[selectedSlot];
    setSnackbar({ open: true, message: `Interview scheduled for ${candidate.fullName} on ${slotLabel.day} at ${slotLabel.time}. Calendar invites sent.`, severity: 'success' });
  };

  const handleSubmitResult = () => {
    setResultDialogOpen(false);
    setSnackbar({ open: true, message: `Manager interview result submitted for ${candidate.fullName}. Decision: ${resultDecision}. Fit score updated.`, severity: 'success' });
  };

  const renderInterviewTab = () => {
    return (
    <Box sx={{ p: 'var(--spacing-16)', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ pb: 'var(--spacing-16)' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)', mb: 'var(--spacing-14)' }}>
          <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)' }}>Assessments</Typography>
          {(() => {
            const pendingCount = assessmentCards.filter(c => c.status !== 'Completed').length;
            const errorCount = assessmentCards.filter(c => c.status === 'Completed' && c.result === 'Failed').length;
            return (
              <>
                {pendingCount > 0 && (
                  <Chip data-testid="candidate-detail-panel__assessments-pending-chip" size="small" className="font-style-8"
                    label={`${pendingCount} Pending${pendingCount === 1 ? '' : 's'}`}
                    sx={{ height: 'var(--spacing-24)', borderRadius: 'var(--border-radius-pill)', backgroundColor: 'var(--background-warning-subtle)', color: 'var(--text-extended-yellow-main)', border: 'var(--stroke-1) solid var(--background-warning-main)' }} />
                )}
                {errorCount > 0 && (
                  <Chip data-testid="candidate-detail-panel__assessments-error-chip" size="small" className="font-style-8"
                    label={`${errorCount} Error${errorCount === 1 ? '' : 's'}`}
                    sx={{ height: 'var(--spacing-24)', borderRadius: 'var(--border-radius-pill)', backgroundColor: 'var(--background-error-subtle)', color: 'var(--text-error-main)', border: 'var(--stroke-1) solid var(--background-error-main)' }} />
                )}
              </>
            );
          })()}
          <Box sx={{ flex: 1 }} />
          <IqorPrimaryButton data-testid="candidate-detail-panel__add-assessment-button" className="font-style-8" size="small"
            onClick={() => {
              setAssessmentEditingId(null);
              setAssessmentDraft(emptyAssessmentDraft);
              setAssessmentFormOpen(true);
            }}
            sx={{ height: 'var(--spacing-32)', px: 'var(--spacing-14)' }}>
            Add Assessment
          </IqorPrimaryButton>
        </Box>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-12)' }}>
          {[...assessmentCards].sort((a, b) => {
            const rank = (c: AssessmentCardInfo) =>
              c.status !== 'Completed' ? 0 : c.result !== 'Passed' ? 1 : 2;
            return rank(a) - rank(b);
          }).map((card, idx) => {
            const isCompleted = card.status === 'Completed';
            const resultColors = card.result === 'Passed'
              ? { bg: 'var(--background-success-subtle)', text: 'var(--text-success-hard)' }
              : card.result === 'Failed'
              ? { bg: 'var(--background-error-subtle)', text: 'var(--text-error-main)' }
              : { bg: 'var(--background-warning-subtle)', text: 'var(--text-extended-yellow-main)' };
            const toneColor: Record<string, string> = {
              success: 'var(--text-success-main)',
              warning: 'var(--text-extended-orange-main)',
              info: 'var(--text-secondary-main)',
            };
            return (
              <Box
                key={card.id}
                data-testid={`candidate-detail-panel__assessment-card-${idx}`}
                sx={summarySectionCardSx}
              >
                {/* Header bar: title + actions */}
                <Box sx={summarySectionHeaderSx}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)' }}>
                    <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)' }}>
                      {card.mandatory && <Box component="span" sx={{ color: 'var(--text-error-main)', mr: 'var(--spacing-2)' }}>*</Box>}
                      {card.type}
                    </Typography>
                    {!card.mandatory && (
                      <Box component="span" className="font-style-8" sx={{
                        px: 'var(--spacing-8)', py: 'var(--spacing-2)', borderRadius: 'var(--border-radius-pill)',
                        backgroundColor: 'var(--background-neutral-soft)', color: 'var(--text-soft)',
                        lineHeight: 'var(--spacing-20)', whiteSpace: 'nowrap',
                      }}>
                        Optional
                      </Box>
                    )}
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
                  {isCompleted && (
                    <Tooltip arrow title="View all details">
                      <IconButton data-testid={`candidate-detail-panel__assessment-view-${idx}`} size="small"
                        onClick={() => setViewAssessment(card)}
                        sx={{ p: 'var(--spacing-4)', '&:hover': { background: 'var(--action-primary-hovered)' } }}>
                        <Box component="span" sx={iconMask(ViewBorderFilledUrl, 'var(--spacing-16)', 'var(--icon-primary-main)')} />
                      </IconButton>
                    </Tooltip>
                  )}
                  <Tooltip arrow title="Edit">
                    <IconButton data-testid={`candidate-detail-panel__assessment-edit-${idx}`} size="small"
                      onClick={() => {
                        setAssessmentEditingId(card.id);
                        const knownTypes = ['Talkscore', 'Typing Test', 'Versant', 'Recruiter Interview', 'Hiring Manager Interview', 'Medical Test'];
                        setAssessmentDraft({
                          type: knownTypes.includes(card.type) ? card.type : 'Other',
                          title: knownTypes.includes(card.type) ? '' : card.type,
                          source: card.source, mandatory: card.mandatory,
                          score: card.score || '', status: card.status, result: card.result || 'Pending',
                          notes: card.notes || '', url: card.url || '', attachments: card.attachments || [],
                          interviewer: card.interviewer || '', participants: card.participants || '',
                          interviewDate: card.date || '', recruiter: card.recruiter || '',
                        });
                        setAssessmentFormOpen(true);
                      }}
                      sx={{ p: 'var(--spacing-4)', '&:hover': { background: 'var(--action-primary-hovered)' } }}>
                      <Box component="span" sx={iconMask(EditBorderFilledUrl, 'var(--spacing-16)', 'var(--icon-neutral-main)')} />
                    </IconButton>
                  </Tooltip>
                  {!card.mandatory && (
                    <Tooltip arrow title="Delete">
                      <IconButton data-testid={`candidate-detail-panel__assessment-delete-${idx}`} size="small"
                        onClick={() => {
                          setAssessmentCards(prev => prev.filter(c => c.id !== card.id));
                          setSnackbar({ open: true, message: `${card.type} assessment removed`, severity: 'success' });
                        }}
                        sx={{ p: 'var(--spacing-4)', '&:hover': { background: 'var(--action-primary-hovered)' } }}>
                        <Box component="span" sx={iconMask(DeleteBorderFilledUrl, 'var(--spacing-16)', 'var(--icon-error-main)')} />
                      </IconButton>
                    </Tooltip>
                  )}
                  </Box>
                </Box>

                {/* Body */}
                <Box sx={{ p: 'var(--spacing-16)', display: 'flex', flexDirection: 'column', gap: 'var(--spacing-14)' }}>
                  <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 'var(--spacing-16) var(--spacing-24)' }}>
                    <Box>
                      <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-2)' }}>Assessment State</Typography>
                      <Typography className="font-style-10" sx={{ color: isCompleted ? 'var(--text-success-hard)' : 'var(--text-extended-yellow-main)' }}>{card.status}</Typography>
                    </Box>
                    <Box>
                      <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-2)' }}>Result</Typography>
                      <Typography className="font-style-10" sx={{ color: resultColors.text }}>{card.result || 'Pending'}</Typography>
                    </Box>
                    <Box>
                      <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-2)' }}>Score</Typography>
                      <Typography className="font-style-10" sx={{ color: card.score ? 'var(--text-primary-main)' : 'var(--text-disabled)' }}>{card.score || '—'}</Typography>
                    </Box>
                    <Box>
                      <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-2)' }}>Source</Typography>
                      <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)' }}>
                        {card.source}{card.date ? ` · ${card.date}` : ''}
                      </Typography>
                    </Box>
                    {card.interviewer && (
                      <Box>
                        <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-2)' }}>Interviewer</Typography>
                        <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)' }}>{card.interviewer}</Typography>
                      </Box>
                    )}
                    {card.recruiter && (
                      <Box>
                        <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-2)' }}>Recruiter</Typography>
                        <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)' }}>{card.recruiter}</Typography>
                      </Box>
                    )}
                    {card.participants && (
                      <Box>
                        <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-2)' }}>Participants</Typography>
                        <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)' }}>{card.participants}</Typography>
                      </Box>
                    )}
                  </Box>

                  {/* AI summary */}
                  {card.summary && (
                    <Box sx={{
                      background: 'linear-gradient(135deg, var(--background-extended-blue-subtle) 0%, var(--background-extended-red-subtle) 100%)',
                      borderRadius: 'var(--border-radius-10)',
                      p: 'var(--spacing-12) var(--spacing-14)',
                    }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-6)', mb: 'var(--spacing-4)' }}>
                        <Box component="span" sx={iconMask(AIBorderFilledUrl, 'var(--spacing-16)', 'var(--icon-extended-blue-main)')} />
                        <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)' }}>AI Summary</Typography>
                      </Box>
                      <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)' }}>{card.summary}</Typography>
                    </Box>
                  )}

                  {/* Notes */}
                  {card.notes && (
                    <Box>
                      <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-2)' }}>Notes</Typography>
                      <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)', whiteSpace: 'pre-wrap' }}>{card.notes}</Typography>
                    </Box>
                  )}

                  {/* Pending hint */}
                  {!isCompleted && (
                    <Typography className="font-style-9" sx={{ color: 'var(--text-disabled)', fontStyle: 'italic' }}>
                      Not completed yet — results will appear here once the assessment is done.
                    </Typography>
                  )}
                </Box>
              </Box>
            );
          })}
        </Box>
      </Box>

      {/* Add / Edit assessment dialog */}
      <IqorModal
        data-testid="candidate-detail-panel__assessment-form-modal"
        open={assessmentFormOpen}
        onClose={() => setAssessmentFormOpen(false)}
        title={assessmentEditingId ? 'Edit Assessment' : 'Add Assessment'}
        maxWidth="xs"
        actions={
          <>
            <IqorSecondaryButton data-testid="candidate-detail-panel__assessment-form-cancel" onClick={() => setAssessmentFormOpen(false)}>Cancel</IqorSecondaryButton>
            <IqorPrimaryButton
              data-testid="candidate-detail-panel__assessment-form-save"
              disabled={assessmentDraft.type === 'Other' && !assessmentDraft.title.trim()}
              onClick={() => {
                const resolvedType = assessmentDraft.type === 'Other' ? assessmentDraft.title.trim() : assessmentDraft.type;
                const patch = {
                  type: resolvedType,
                  source: assessmentDraft.source,
                  mandatory: assessmentDraft.mandatory,
                  score: assessmentDraft.score || undefined,
                  result: assessmentDraft.result,
                  status: assessmentDraft.status,
                  notes: assessmentDraft.notes || undefined,
                  url: assessmentDraft.url || undefined,
                  attachments: assessmentDraft.attachments.length ? assessmentDraft.attachments : undefined,
                  interviewer: assessmentDraft.interviewer || undefined,
                  participants: assessmentDraft.participants || undefined,
                  recruiter: assessmentDraft.recruiter || undefined,
                  date: assessmentDraft.interviewDate || undefined,
                };
                if (assessmentEditingId) {
                  setAssessmentCards(prev => prev.map(c => c.id === assessmentEditingId ? { ...c, ...patch } : c));
                  setSnackbar({ open: true, message: 'Assessment updated', severity: 'success' });
                } else {
                  setAssessmentCards(prev => [...prev, { id: `as${Date.now()}`, ...patch }]);
                  setSnackbar({ open: true, message: 'Assessment added', severity: 'success' });
                }
                setAssessmentFormOpen(false);
              }}
            >
              {assessmentEditingId ? 'Save' : 'Add'}
            </IqorPrimaryButton>
          </>
        }
      >
        {(() => {
          const fieldInputSx = {
            '& .MuiOutlinedInput-root': {
              borderRadius: 'var(--border-radius-8)',
              '& fieldset': { borderColor: 'var(--border-primary-soft)' },
              '&:hover fieldset': { borderColor: 'var(--border-primary-soft)' },
              '&.Mui-focused fieldset': { borderColor: 'var(--border-primary-soft)', borderWidth: 'var(--stroke-1)' },
            },
            '& .MuiOutlinedInput-input': { padding: 'var(--spacing-8) var(--spacing-12)', color: 'var(--text-primary-main)' },
            '& .MuiSelect-select': { padding: 'var(--spacing-8) var(--spacing-12)', color: 'var(--text-primary-main)' },
          };
          const fieldLabel = (label: string, required?: boolean) => (
            <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-4)' }}>
              {required && <Box component="span" sx={{ color: 'var(--text-error-main)', mr: 'var(--spacing-2)' }}>*</Box>}
              {label}
            </Typography>
          );
          return (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-14)', pt: 'var(--spacing-4)' }}>
              <Box>
                {fieldLabel('Assessment Type', true)}
                <FormControl size="small" fullWidth sx={fieldInputSx}>
                  <Select data-testid="candidate-detail-panel__assessment-form-type" value={assessmentDraft.type}
                    onChange={(e) => setAssessmentDraft(prev => ({ ...prev, type: e.target.value as string }))}
                    MenuProps={panelSelectMenuProps} IconComponent={FormSelectIconComponent}>
                    {['Talkscore', 'Typing Test', 'Versant', 'Recruiter Interview', 'Hiring Manager Interview', 'Medical Test', 'Other'].map(opt => (
                      <MenuItem key={opt} value={opt}>{opt}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>
              {assessmentDraft.type === 'Other' && (
                <Box>
                  {fieldLabel('Title', true)}
                  <TextField data-testid="candidate-detail-panel__assessment-form-title" size="small" fullWidth
                    placeholder="e.g. Group Dynamics Session" value={assessmentDraft.title} sx={fieldInputSx}
                    onChange={(e) => setAssessmentDraft(prev => ({ ...prev, title: e.target.value }))} />
                </Box>
              )}
              <Box>
                {fieldLabel('Source', true)}
                <FormControl size="small" fullWidth sx={fieldInputSx}>
                  <Select data-testid="candidate-detail-panel__assessment-form-source" value={assessmentDraft.source}
                    onChange={(e) => setAssessmentDraft(prev => ({ ...prev, source: e.target.value as string }))}
                    MenuProps={panelSelectMenuProps} IconComponent={FormSelectIconComponent}>
                    {assessmentSourceOptions.map(opt => (
                      <MenuItem key={opt} value={opt}>{opt}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>
              {assessmentDraft.type.includes('Interview') && (
                <>
                  <Box>
                    {fieldLabel('Interviewer (executes the interview)', true)}
                    <TextField data-testid="candidate-detail-panel__assessment-form-interviewer" size="small" fullWidth
                      placeholder="e.g. Michael Chen" value={assessmentDraft.interviewer} sx={fieldInputSx}
                      onChange={(e) => setAssessmentDraft(prev => ({ ...prev, interviewer: e.target.value }))} />
                  </Box>
                  <Box>
                    {fieldLabel('Recruiter')}
                    <TextField data-testid="candidate-detail-panel__assessment-form-recruiter" size="small" fullWidth
                      placeholder="e.g. Mike Johnson · HR Ops" value={assessmentDraft.recruiter} sx={fieldInputSx}
                      onChange={(e) => setAssessmentDraft(prev => ({ ...prev, recruiter: e.target.value }))} />
                  </Box>
                  <Box>
                    {fieldLabel('Participants')}
                    <TextField data-testid="candidate-detail-panel__assessment-form-participants" size="small" fullWidth
                      placeholder="e.g. Ana Torres · Team Lead, Juan Pérez · Ops Manager" value={assessmentDraft.participants} sx={fieldInputSx}
                      onChange={(e) => setAssessmentDraft(prev => ({ ...prev, participants: e.target.value }))} />
                  </Box>
                  <Box>
                    {fieldLabel('Interview Date')}
                    <TextField data-testid="candidate-detail-panel__assessment-form-date" size="small" fullWidth
                      placeholder="MM/DD/YYYY" value={assessmentDraft.interviewDate} sx={fieldInputSx}
                      onChange={(e) => setAssessmentDraft(prev => ({ ...prev, interviewDate: e.target.value }))} />
                  </Box>
                </>
              )}
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-12)' }}>
                <Box>
                  {fieldLabel('Status')}
                  <FormControl size="small" fullWidth sx={fieldInputSx}>
                    <Select data-testid="candidate-detail-panel__assessment-form-status" value={assessmentDraft.status}
                      onChange={(e) => setAssessmentDraft(prev => ({ ...prev, status: e.target.value as 'Pending' | 'Completed' }))}
                      MenuProps={panelSelectMenuProps} IconComponent={FormSelectIconComponent}>
                      {['Pending', 'Completed'].map(opt => (
                        <MenuItem key={opt} value={opt}>{opt}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Box>
                <Box>
                  {fieldLabel('Result')}
                  <FormControl size="small" fullWidth sx={fieldInputSx}>
                    <Select data-testid="candidate-detail-panel__assessment-form-result" value={assessmentDraft.result}
                      onChange={(e) => setAssessmentDraft(prev => ({ ...prev, result: e.target.value as 'Passed' | 'Failed' | 'Pending' }))}
                      MenuProps={panelSelectMenuProps} IconComponent={FormSelectIconComponent}>
                      {['Pending', 'Passed', 'Failed'].map(opt => (
                        <MenuItem key={opt} value={opt}>{opt}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Box>
              </Box>
              <Box>
                {fieldLabel('Score')}
                <TextField data-testid="candidate-detail-panel__assessment-form-score" size="small" fullWidth
                  placeholder="e.g. B2 — 8.0 / 10" value={assessmentDraft.score} sx={fieldInputSx}
                  onChange={(e) => setAssessmentDraft(prev => ({ ...prev, score: e.target.value }))} />
              </Box>
              <Box>
                {fieldLabel('Notes')}
                <TextField data-testid="candidate-detail-panel__assessment-form-notes" size="small" fullWidth multiline rows={3}
                  placeholder="Add notes about this assessment..." value={assessmentDraft.notes} sx={fieldInputSx}
                  onChange={(e) => setAssessmentDraft(prev => ({ ...prev, notes: e.target.value }))} />
              </Box>
              <Box>
                {fieldLabel('URL')}
                <TextField data-testid="candidate-detail-panel__assessment-form-url" size="small" fullWidth
                  placeholder="https://..." value={assessmentDraft.url} sx={fieldInputSx}
                  InputProps={{
                    startAdornment: (
                      <Box component="span" sx={{ ...iconMask(LinkBorderFilledUrl, 'var(--spacing-16)', 'var(--icon-neutral-main)'), mr: 'var(--spacing-8)', flexShrink: 0 }} />
                    ),
                  }}
                  onChange={(e) => setAssessmentDraft(prev => ({ ...prev, url: e.target.value }))} />
              </Box>
              <Box>
                {fieldLabel('Attachments')}
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-10)' }}>
                  {assessmentDraft.attachments.map((name, aIdx) => (
                    <Box key={`${name}-${aIdx}`} sx={{
                      display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)',
                      border: 'var(--stroke-1) solid var(--border-neutral-soft)', borderRadius: 'var(--border-radius-8)',
                      p: 'var(--spacing-6) var(--spacing-10)',
                    }}>
                      <Box component="span" sx={iconMask(AttachFileBorderFilledUrl, 'var(--spacing-16)', 'var(--icon-neutral-main)')} />
                      <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</Typography>
                      <IconButton data-testid={`candidate-detail-panel__assessment-form-attachment-remove-${aIdx}`} size="small"
                        onClick={() => setAssessmentDraft(prev => ({ ...prev, attachments: prev.attachments.filter((_, i) => i !== aIdx) }))}
                        sx={{ p: 'var(--spacing-2)', '&:hover': { background: 'var(--action-primary-hovered)' } }}>
                        <Box component="span" sx={iconMask(CancelBorderFilledUrl, 'var(--spacing-14)', 'var(--icon-error-main)')} />
                      </IconButton>
                    </Box>
                  ))}
                  <IqorSecondaryButton data-testid="candidate-detail-panel__assessment-form-attach" component="label" size="small"
                    startIcon={<Box component="span" sx={iconMask(AttachFileBorderFilledUrl, 'var(--spacing-16)')} />}
                    sx={{ height: 'var(--spacing-28)', px: 'var(--spacing-12)', alignSelf: 'flex-start', border: 'var(--stroke-1) solid var(--border-primary-main)' }}>
                    Add Attachment
                    <input type="file" hidden multiple
                      onChange={(e) => {
                        const names = Array.from(e.target.files || []).map(f => f.name);
                        if (names.length) setAssessmentDraft(prev => ({ ...prev, attachments: [...prev.attachments, ...names] }));
                        e.target.value = '';
                      }} />
                  </IqorSecondaryButton>
                </Box>
              </Box>
              <Box>
                {fieldLabel('Mandatory Assessment')}
                <RadioGroup row value={assessmentDraft.mandatory ? 'yes' : 'no'}
                  onChange={(e) => setAssessmentDraft(prev => ({ ...prev, mandatory: e.target.value === 'yes' }))}
                  sx={{ gap: 'var(--spacing-16)' }}>
                  <FormControlLabel value="yes" control={<Radio data-testid="candidate-detail-panel__assessment-form-mandatory-yes" size="small" />}
                    label={<Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)' }}>Yes</Typography>} />
                  <FormControlLabel value="no" control={<Radio data-testid="candidate-detail-panel__assessment-form-mandatory-no" size="small" />}
                    label={<Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)' }}>No</Typography>} />
                </RadioGroup>
              </Box>
            </Box>
          );
        })()}
      </IqorModal>

      {/* View all details dialog */}
      <IqorModal
        data-testid="candidate-detail-panel__assessment-details-modal"
        open={Boolean(viewAssessment)}
        onClose={() => setViewAssessment(null)}
        title={viewAssessment ? `${viewAssessment.type} — Details` : ''}
        maxWidth="sm"
        actions={<IqorSecondaryButton data-testid="candidate-detail-panel__assessment-details-close" onClick={() => setViewAssessment(null)}>Close</IqorSecondaryButton>}
      >
        {viewAssessment && (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-14)' }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-12)' }}>
              {[
                { label: 'Source', value: viewAssessment.source },
                { label: 'Date', value: viewAssessment.date || '—' },
                { label: 'Score', value: viewAssessment.score || '—' },
                { label: 'Result', value: viewAssessment.result || 'Pending' },
              ].map(f => (
                <Box key={f.label}>
                  <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-2)' }}>{f.label}</Typography>
                  <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)' }}>{f.value}</Typography>
                </Box>
              ))}
            </Box>
            {viewAssessment.subScores && viewAssessment.subScores.length > 0 && (
              <Box>
                <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-6)' }}>Section Scores</Typography>
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 'var(--spacing-8)' }}>
                  {viewAssessment.subScores.map(s => (
                    <Box key={s.label} sx={{ border: 'var(--stroke-1) solid var(--border-neutral-soft)', borderRadius: 'var(--border-radius-10)', p: 'var(--spacing-10) var(--spacing-12)' }}>
                      <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>{s.label}</Typography>
                      <Typography className="font-style-13" sx={{ color: 'var(--text-primary-main)' }}>{s.value}</Typography>
                      <Typography className="font-style-7" sx={{ color: s.tone === 'success' ? 'var(--text-success-main)' : s.tone === 'warning' ? 'var(--text-extended-orange-main)' : 'var(--text-secondary-main)' }}>{s.note}</Typography>
                    </Box>
                  ))}
                </Box>
              </Box>
            )}
            {viewAssessment.summary && (
              <Box sx={{ backgroundColor: 'var(--background-neutral-subtle)', borderRadius: 'var(--border-radius-10)', p: 'var(--spacing-10) var(--spacing-12)' }}>
                <Typography className="font-style-8" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-2)' }}>AI Summary</Typography>
                <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)' }}>{viewAssessment.summary}</Typography>
              </Box>
            )}
            {viewAssessment.hasRecording && (
              <Box sx={{ border: 'var(--stroke-1) solid var(--border-neutral-soft)', borderRadius: 'var(--border-radius-10)', p: 'var(--spacing-10) var(--spacing-12)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)' }}>Assessment Recording</Typography>
                <IqorSecondaryButton data-testid="candidate-detail-panel__assessment-details-recording" size="small"
                  onClick={() => setSnackbar({ open: true, message: 'Recording playback coming soon', severity: 'success' })}
                  sx={{ height: 'var(--spacing-28)', px: 'var(--spacing-12)', border: 'var(--stroke-1) solid var(--border-primary-main)' }}>
                  Play
                </IqorSecondaryButton>
              </Box>
            )}
            {viewAssessment.url && (
              <Box>
                <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-2)' }}>URL</Typography>
                <Typography
                  data-testid="candidate-detail-panel__assessment-details-url"
                  component="a"
                  href={/^https?:\/\//i.test(viewAssessment.url) ? viewAssessment.url : `https://${viewAssessment.url}`}
                  target="_blank" rel="noopener noreferrer"
                  className="font-style-10"
                  sx={{ color: 'var(--text-secondary-main)', wordBreak: 'break-all', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>
                  {viewAssessment.url}
                </Typography>
              </Box>
            )}
            {(viewAssessment.attachments?.length ?? 0) > 0 && (
              <Box>
                <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-6)' }}>Attachments</Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-8)' }}>
                  {(viewAssessment.attachments ?? []).map((name, aIdx) => (
                    <Box key={`${name}-${aIdx}`}
                      data-testid={`candidate-detail-panel__assessment-details-attachment-${aIdx}`}
                      onClick={() => setSnackbar({ open: true, message: `Opening ${name} — preview coming soon`, severity: 'success' })}
                      sx={{
                        display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)', cursor: 'pointer',
                        border: 'var(--stroke-1) solid var(--border-neutral-soft)', borderRadius: 'var(--border-radius-8)',
                        p: 'var(--spacing-8) var(--spacing-10)',
                        '&:hover': { backgroundColor: 'var(--background-primary-subtle)', borderColor: 'var(--border-primary-main)' },
                      }}>
                      <Box component="span" sx={iconMask(AttachFileBorderFilledUrl, 'var(--spacing-16)', 'var(--icon-neutral-main)')} />
                      <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</Typography>
                      <Box component="span" sx={iconMask(ViewBorderFilledUrl, 'var(--spacing-16)', 'var(--icon-primary-main)')} />
                    </Box>
                  ))}
                </Box>
              </Box>
            )}
            {viewAssessment.notes && (
              <Box>
                <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-2)' }}>Notes</Typography>
                <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)', whiteSpace: 'pre-wrap' }}>{viewAssessment.notes}</Typography>
              </Box>
            )}
          </Box>
        )}
      </IqorModal>
    </Box>
    );
  };

  const renderNotesTab = () => {
    const parseCommDate = (c: CommEntry) => {
      const t = Date.parse(`${c.sentDate} ${c.sentTime}`);
      return Number.isNaN(t) ? Date.parse(c.sentDate) || 0 : t;
    };
    // Chronological: oldest first
    const sortedComms = [...comms].sort((a, b) => parseCommDate(a) - parseCommDate(b));

    const fieldInputSx = {
      '& .MuiOutlinedInput-root': { borderRadius: 'var(--border-radius-8)' },
    } as const;
    const fieldLabel = (label: string, required?: boolean) => (
      <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-4)' }}>
        {required && <Box component="span" sx={{ color: 'var(--text-error-main)', mr: 'var(--spacing-2)' }}>*</Box>}
        {label}
      </Typography>
    );

    const commField = (label: string, value: React.ReactNode) => (
      <Box>
        <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-2)' }}>{label}</Typography>
        <Typography component="div" className="font-style-10" sx={{ color: 'var(--text-primary-main)' }}>{value}</Typography>
      </Box>
    );

    return (
      <Box sx={{ p: 'var(--spacing-16)', display: 'flex', flexDirection: 'column', gap: 'var(--spacing-16)' }}>
        {/* Communication History section */}
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 'var(--spacing-12)' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)' }}>
              <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)' }}>Communications Tracker</Typography>
              {(() => {
                const pendingCount = comms.filter(c => c.status === 'Pending').length;
                const errorCount = comms.filter(c => c.status === 'Failed').length;
                return (
                  <>
                    {pendingCount > 0 && (
                      <Chip data-testid="candidate-detail-panel__comms-pending-chip" size="small" className="font-style-8"
                        label={`${pendingCount} Pending${pendingCount === 1 ? '' : 's'}`}
                        sx={{ height: 'var(--spacing-24)', borderRadius: 'var(--border-radius-pill)', backgroundColor: 'var(--background-warning-subtle)', color: 'var(--text-extended-yellow-main)', border: 'var(--stroke-1) solid var(--background-warning-main)' }} />
                    )}
                    {errorCount > 0 && (
                      <Chip data-testid="candidate-detail-panel__comms-error-chip" size="small" className="font-style-8"
                        label={`${errorCount} Error${errorCount === 1 ? '' : 's'}`}
                        sx={{ height: 'var(--spacing-24)', borderRadius: 'var(--border-radius-pill)', backgroundColor: 'var(--background-error-subtle)', color: 'var(--text-error-main)', border: 'var(--stroke-1) solid var(--background-error-main)' }} />
                    )}
                  </>
                );
              })()}
            </Box>
            <Box sx={{ display: 'flex', gap: 'var(--spacing-8)' }}>
              <IqorSecondaryButton data-testid="candidate-detail-panel__comm-add-btn" size="small"
                startIcon={<Box component="span" sx={iconMask(FormBorderFilledUrl, 'var(--spacing-16)')} />}
                onClick={() => { setCommDraft({ title: '', source: 'Phone Call', date: '', time: '', notes: '' }); setAddCommOpen(true); }}
                sx={{ height: 'var(--spacing-28)', px: 'var(--spacing-14)', border: 'var(--stroke-1) solid var(--border-primary-main)' }}>
                Add
              </IqorSecondaryButton>
              <IqorPrimaryButton data-testid="candidate-detail-panel__primary-btn-6" size="small" startIcon={<Box component="span" sx={iconMask(SendBorderFilledUrl, 'var(--spacing-16)')} />}
                onClick={() => setEmailDialogOpen(true)}
                sx={{ height: 'var(--spacing-28)', px: 'var(--spacing-14)' }}>
                Send
              </IqorPrimaryButton>
            </Box>
          </Box>
          {sortedComms.length === 0 && (
            <Typography className="font-style-7" sx={{ color: 'var(--text-disabled)', fontStyle: 'italic', py: 'var(--spacing-16)' }}>
              No communication entries.
            </Typography>
          )}
          <Box sx={{ display: 'flex', flexDirection: 'column' }}>
            {sortedComms.map((item, idx) => {
              const showLine = idx !== sortedComms.length - 1;
              const statusStyle = COMM_STATUS_STYLE[item.status];
              return (
                <Box key={item.id} sx={{ display: 'flex', gap: 'var(--spacing-8)', position: 'relative' }}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <Box sx={{
                      width: 'var(--spacing-12)', height: 'var(--spacing-12)', borderRadius: 'var(--border-radius-pill)',
                      background: statusStyle.dot, flexShrink: 0, mt: 'var(--spacing-16)',
                    }} />
                    {showLine && (
                      <Box sx={{ width: 'var(--spacing-2)', flex: 1, background: 'var(--background-neutral-soft)', mt: 'var(--spacing-4)' }} />
                    )}
                  </Box>
                  <Box sx={{ flex: 1, pb: 'var(--spacing-12)' }}>
                    <Box data-testid={`candidate-detail-panel__comm-card-${item.id}`} sx={{ ...summarySectionCardSx, background: 'var(--background-paper-main)' }}>
                      <Box sx={summarySectionHeaderSx}>
                        <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)' }}>
                          {item.mandatory && <Box component="span" sx={{ color: 'var(--text-error-main)', mr: 'var(--spacing-2)' }}>*</Box>}
                          {item.title}
                        </Typography>
                        {item.canResend && (
                          <IqorSecondaryButton data-testid={`candidate-detail-panel__comm-resend-${item.id}`} size="small"
                            startIcon={<Box component="span" sx={iconMask(SendBorderFilledUrl, 'var(--spacing-16)')} />}
                            onClick={() => setSnackbar({ open: true, message: `"${item.title}" resent to candidate`, severity: 'success' })}
                            sx={{ height: 'var(--spacing-28)', px: 'var(--spacing-14)', border: 'var(--stroke-1) solid var(--border-primary-main)' }}>
                            Resend
                          </IqorSecondaryButton>
                        )}
                      </Box>
                      <Box sx={{ p: 'var(--spacing-16)', display: 'flex', flexDirection: 'column', gap: 'var(--spacing-12)' }}>
                        {item.description && (
                          <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)' }}>
                            {item.description}
                          </Typography>
                        )}
                        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 'var(--spacing-12) var(--spacing-24)' }}>
                          {commField('Source', item.source)}
                          {commField('Status', (
                            <Box component="span" sx={{ color: statusStyle.text, fontWeight: 600 }}>{item.status}</Box>
                          ))}
                          {commField('Sent Date', `${item.sentDate} · ${item.sentTime}`)}
                          {commField('Sent By', `${item.sentBy} · ${item.domainId}`)}
                        </Box>
                      </Box>
                    </Box>
                  </Box>
                </Box>
              );
            })}
          </Box>
        </Box>

        {/* Add external communication dialog */}
        <IqorModal
          open={addCommOpen}
          onClose={() => setAddCommOpen(false)}
          title="Add Communication"
          maxWidth="sm"
          actions={(
            <>
              <IqorSecondaryButton data-testid="candidate-detail-panel__comm-add-cancel" size="small" onClick={() => setAddCommOpen(false)}
                sx={{ height: 'var(--spacing-28)', px: 'var(--spacing-14)', border: 'var(--stroke-1) solid var(--border-primary-main)' }}>
                Cancel
              </IqorSecondaryButton>
              <IqorPrimaryButton data-testid="candidate-detail-panel__comm-add-save" size="small"
                disabled={!commDraft.title.trim()}
                onClick={() => {
                  setComms(prev => [...prev, {
                    id: `c-${Date.now()}`,
                    title: commDraft.title.trim(),
                    mandatory: false,
                    source: commDraft.source,
                    status: 'Success',
                    sentDate: commDraft.date.trim() || formatTableDate(new Date().toISOString(), ''),
                    sentTime: commDraft.time.trim() || new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
                    sentBy: 'Sarah Chen',
                    domainId: 'sarah.chen',
                    description: commDraft.notes.trim() || undefined,
                    canResend: false,
                  }]);
                  setAddCommOpen(false);
                  setSnackbar({ open: true, message: 'Communication registered', severity: 'success' });
                }}
                sx={{ height: 'var(--spacing-28)', px: 'var(--spacing-14)' }}>
                Save
              </IqorPrimaryButton>
            </>
          )}
        >
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-12)', pt: 'var(--spacing-4)' }}>
            <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)' }}>
              Register a communication that happened outside the system (call, in-person conversation, etc.).
            </Typography>
            <Box>
              {fieldLabel('Title', true)}
              <TextField data-testid="candidate-detail-panel__comm-add-title" size="small" fullWidth
                placeholder="e.g. Phone call — schedule confirmation" value={commDraft.title} sx={fieldInputSx}
                onChange={(e) => setCommDraft(prev => ({ ...prev, title: e.target.value }))} />
            </Box>
            <Box>
              {fieldLabel('Source')}
              <FormControl size="small" fullWidth sx={fieldInputSx}>
                <Select data-testid="candidate-detail-panel__comm-add-source" value={commDraft.source}
                  onChange={(e) => setCommDraft(prev => ({ ...prev, source: e.target.value }))}
                  MenuProps={panelSelectMenuProps} IconComponent={FormSelectIconComponent}>
                  {['Phone Call', 'SMS', 'In Person', 'Video Call', 'Other'].map(opt => (
                    <MenuItem key={opt} value={opt}>{opt}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-12)' }}>
              <Box>
                {fieldLabel('Date')}
                <TextField data-testid="candidate-detail-panel__comm-add-date" size="small" fullWidth
                  placeholder="e.g. Mar 21, 2025" value={commDraft.date} sx={fieldInputSx}
                  onChange={(e) => setCommDraft(prev => ({ ...prev, date: e.target.value }))} />
              </Box>
              <Box>
                {fieldLabel('Time')}
                <TextField data-testid="candidate-detail-panel__comm-add-time" size="small" fullWidth
                  placeholder="e.g. 3:45 PM" value={commDraft.time} sx={fieldInputSx}
                  onChange={(e) => setCommDraft(prev => ({ ...prev, time: e.target.value }))} />
              </Box>
            </Box>
            <Box>
              {fieldLabel('Notes')}
              <TextField data-testid="candidate-detail-panel__comm-add-notes" size="small" fullWidth multiline minRows={3}
                placeholder="What was discussed?" value={commDraft.notes} sx={fieldInputSx}
                onChange={(e) => setCommDraft(prev => ({ ...prev, notes: e.target.value }))} />
            </Box>
          </Box>
        </IqorModal>
      </Box>
    );
  };

  const renderDocumentsTab = () => (
    <Box sx={{ position: 'relative', p: 'var(--spacing-16)' }}>
      {previewDoc && (
        <DocViewerFullScreen
          attachment={previewDoc}
          onClose={() => setPreviewDoc(null)}
        />
      )}
      <CandidateDocumentsAI candidate={candidate} variant="panel" onDocsChange={setDocuments} />
    </Box>
  );

  const bgcColumns: DataTableColumn<typeof mockBGC[0]>[] = [
    {
      id: 'bgcId',
      label: 'BGC Order ID',
      render: (row) => (
        <Box>
          <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)' }}>{row.bgcId}</Typography>
          <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>{row.docCount} docs</Typography>
        </Box>
      ),
    },
    {
      id: 'vendor',
      label: 'Vendor',
      render: (row) => (
        <Box>
          <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)' }}>{row.vendor}</Typography>
          <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>Background Check</Typography>
        </Box>
      ),
    },
    {
      id: 'result',
      label: 'Result',
      render: (row) => (
        <Chip
          data-testid="candidate-detail-panel__chip-13"
          label={row.result}
          size="small"
          className="font-style-8"
          sx={{
            height: 'var(--spacing-24)',
            borderRadius: 'var(--border-radius-pill)',
            backgroundColor: row.result === 'Pass' ? 'var(--background-success-soft)' : 'var(--background-error-soft)',
            color: row.result === 'Pass' ? 'var(--text-success-hard)' : 'var(--text-error-hard)',
          }}
        />
      ),
    },
    {
      id: 'date',
      label: 'Date',
      render: (row) => (
        <Box sx={{ whiteSpace: 'nowrap' }}>
          <Typography className="font-style-7" sx={{ color: 'var(--text-primary-main)' }}>{row.date}</Typography>
          <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>{row.author}</Typography>
        </Box>
      ),
    },
  ];

  const bgcDocTypeOptions = ['Criminal BGC', 'Medical BGC', 'Educational BGC', 'Employment BGC', 'Reference Check'];
  const bgcResultOptions = ['Pass', 'Fail', 'Pending'];

  const bgcEditColumns: DataTableColumn<typeof bgcDocuments[0]>[] = [
    {
      id: 'documentType',
      label: 'Document Type',
      width: '170px',
      render: (row, rowIndex) => (
        <Select
          data-testid={`candidate-detail-panel__bgcedit-doctype-${rowIndex}`}
          fullWidth displayEmpty
          value={row.documentType}
          onChange={(e) => { const v = e.target.value; setBgcDocuments(prev => prev.map((d, i) => i === rowIndex ? { ...d, documentType: v } : d)); }}
          MenuProps={panelSelectMenuProps} IconComponent={FormSelectIconComponent}
          inputProps={{ className: 'font-style-9' }}
          renderValue={(v) => v ? <span>{v as string}</span> : <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)' }}>Select type…</Typography>}
          sx={{ borderRadius: 'var(--border-radius-8)' }}
        >
          {bgcDocTypeOptions.map((opt) => (
            <MenuItem key={opt} value={opt}><Typography className="font-style-9">{opt}</Typography></MenuItem>
          ))}
        </Select>
      ),
    },
    {
      id: 'orderId',
      label: 'BGC Order ID',
      width: '140px',
      render: (row, rowIndex) => (
        <TextField
          data-testid={`candidate-detail-panel__bgcedit-orderid-${rowIndex}`}
          fullWidth placeholder="BGC-2024-xxx"
          value={row.orderId}
          onChange={(e) => { const v = e.target.value; setBgcDocuments(prev => prev.map((d, i) => i === rowIndex ? { ...d, orderId: v } : d)); }}
          inputProps={{ className: 'font-style-9' }}
          sx={{ '& .MuiOutlinedInput-root': { borderRadius: 'var(--border-radius-8)' } }}
        />
      ),
    },
    {
      id: 'vendorName',
      label: 'Vendor Name',
      width: '140px',
      render: (row, rowIndex) => (
        <TextField
          data-testid={`candidate-detail-panel__bgcedit-vendor-${rowIndex}`}
          fullWidth placeholder="Vendor name"
          value={row.vendorName}
          onChange={(e) => { const v = e.target.value; setBgcDocuments(prev => prev.map((d, i) => i === rowIndex ? { ...d, vendorName: v } : d)); }}
          inputProps={{ className: 'font-style-9' }}
          sx={{ '& .MuiOutlinedInput-root': { borderRadius: 'var(--border-radius-8)' } }}
        />
      ),
    },
    {
      id: 'requestDate',
      label: 'Request Date',
      width: '160px',
      render: (row, rowIndex) => (
        <SingleDatePicker
          data-testid={`candidate-detail-panel__bgcedit-reqdate-${rowIndex}`}
          variant="input"
          value={row.requestDate}
          onChange={(v) => setBgcDocuments(prev => prev.map((d, i) => i === rowIndex ? { ...d, requestDate: v } : d))}
          popoverZIndex={1500}
        />
      ),
    },
    {
      id: 'completionDate',
      label: 'Completion Date',
      width: '160px',
      render: (row, rowIndex) => (
        <SingleDatePicker
          data-testid={`candidate-detail-panel__bgcedit-compdate-${rowIndex}`}
          variant="input"
          value={row.completionDate}
          onChange={(v) => setBgcDocuments(prev => prev.map((d, i) => i === rowIndex ? { ...d, completionDate: v } : d))}
          popoverZIndex={1500}
        />
      ),
    },
    {
      id: 'result',
      label: 'Result',
      width: '120px',
      render: (row, rowIndex) => (
        <Select
          data-testid={`candidate-detail-panel__bgcedit-result-${rowIndex}`}
          fullWidth displayEmpty
          value={row.result}
          onChange={(e) => { const v = e.target.value; setBgcDocuments(prev => prev.map((d, i) => i === rowIndex ? { ...d, result: v } : d)); }}
          MenuProps={panelSelectMenuProps} IconComponent={FormSelectIconComponent}
          inputProps={{ className: 'font-style-9' }}
          renderValue={(v) => v ? <span>{v as string}</span> : <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)' }}>Result…</Typography>}
          sx={{ borderRadius: 'var(--border-radius-8)' }}
        >
          {bgcResultOptions.map((opt) => (
            <MenuItem key={opt} value={opt}><Typography className="font-style-9">{opt}</Typography></MenuItem>
          ))}
        </Select>
      ),
    },
    {
      id: 'attachmentName',
      label: 'Attachment',
      width: '140px',
      render: (row) => (
        row.attachmentName ? (
          <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={row.attachmentName}>
            {row.attachmentName}
          </Typography>
        ) : null
      ),
    },
    {
      id: 'comment',
      label: 'Comment',
      width: '160px',
      render: (row, rowIndex) => (
        <TextField
          data-testid={`candidate-detail-panel__bgcedit-comment-${rowIndex}`}
          fullWidth placeholder="Add comment…"
          value={row.comment}
          onChange={(e) => { const v = e.target.value; setBgcDocuments(prev => prev.map((d, i) => i === rowIndex ? { ...d, comment: v } : d)); }}
          inputProps={{ className: 'font-style-9' }}
          sx={{ '& .MuiOutlinedInput-root': { borderRadius: 'var(--border-radius-8)' } }}
        />
      ),
    },
    {
      id: 'actions',
      label: '',
      width: '100px',
      align: 'center',
      render: (_row, rowIndex) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)', justifyContent: 'center' }}>
          <Box component="label" data-testid={`candidate-detail-panel__bgcedit-attach-${rowIndex}`}
            title="Attach file"
            sx={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
              width: 'var(--spacing-32)', height: 'var(--spacing-32)', borderRadius: 'var(--border-radius-8)',
              '&:hover': { backgroundColor: 'var(--action-primary-hovered)' } }}>
            <Box component="span" sx={iconMask(AttachFileBorderFilledUrl, 'var(--spacing-16)', 'var(--icon-neutral-main)')} />
            <input type="file" hidden onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) { const name = file.name; setBgcDocuments(prev => prev.map((d, i) => i === rowIndex ? { ...d, attachmentName: name } : d)); }
            }} />
          </Box>
          <IconButton
            data-testid={`candidate-detail-panel__bgcedit-delete-${rowIndex}`}
            size="small"
            onClick={() => handleRemoveBGCDocument(rowIndex)}
            sx={{ '&:hover': { backgroundColor: 'var(--background-error-soft)' } }}
          >
            <Box component="span" sx={iconMask(DeleteBorderFilledUrl, 'var(--spacing-16)', 'var(--text-error-main)')} />
          </IconButton>
        </Box>
      ),
    },
  ];

  const renderOffersTab = () => (
    <Box sx={{ p: 'var(--spacing-16)', display: 'flex', flexDirection: 'column', gap: 'var(--spacing-20)' }}>
      <Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 'var(--spacing-14)' }}>
          <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)' }}>Verbal & Legal Offers</Typography>
          {rawStatus === 'Offer (Legal)' && (
            <IqorPrimaryButton data-testid="candidate-detail-panel__primary-btn-8" size="small"
              onClick={() => onCreateLegalOffer?.(candidate.id)}
              sx={{ height: 'var(--spacing-28)', px: 'var(--spacing-14)' }}>
              Create Offer
            </IqorPrimaryButton>
          )}
          {rawStatus === 'Verbal Offer' && (
            <IqorPrimaryButton data-testid="candidate-detail-panel__create-verbal-offer-btn" size="small"
              onClick={() => onGenerateVerbalOffer?.(candidate.id)}
              sx={{ height: 'var(--spacing-28)', px: 'var(--spacing-14)' }}>
              Create Verbal Offer
            </IqorPrimaryButton>
          )}
        </Box>
        {mockOffers.map(offer => (
          <Box key={offer.id} sx={{
            background: 'var(--background-paper-main)', borderRadius: 'var(--border-radius-10)', border: 'var(--stroke-1) solid var(--background-neutral-soft)',
            p: 'var(--spacing-14)', mb: 'var(--spacing-8)',
          }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 'var(--spacing-8)' }}>
              <Chip data-testid="candidate-detail-panel__chip-12" label={offer.type} size="small" className="font-style-8" sx={{
                height: 'var(--spacing-24)',
                background: offer.type === 'LEGAL' ? 'var(--background-extended-teal-soft)' : 'var(--background-extended-violet-soft)',
                color: offer.type === 'LEGAL' ? 'var(--text-extended-teal-main)' : 'var(--text-extended-violet-main)',
                borderRadius: 'var(--border-radius-pill)',
              }} />
              <Typography className="font-style-7" sx={{ color: 'var(--text-disabled)' }}>{offer.status}</Typography>
            </Box>
            <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-8)' }}>{offer.salary}</Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 'var(--spacing-8)', mb: 'var(--spacing-12)' }}>
              {[
                { label: 'Job title', value: offer.jobTitle },
                { label: offer.status === 'Accepted' ? 'Accepted' : 'Status', value: offer.acceptedDate || offer.status },
                { label: 'Recruiter', value: offer.recruiter },
                { label: 'Sent', value: offer.sentDate },
              ].map(f => (
                <Box key={f.label}>
                  <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>{f.label}</Typography>
                  <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)' }}>{f.value}</Typography>
                </Box>
              ))}
            </Box>
            <Box sx={{ display: 'flex', gap: 'var(--spacing-8)' }}>
              <IqorSecondaryButton data-testid="candidate-detail-panel__secondary-btn-9" size="small"
                sx={{ height: 'var(--spacing-28)', px: 'var(--spacing-14)', border: 'var(--stroke-1) solid var(--border-neutral-soft)', color: 'var(--text-primary-main)', '&:hover': { borderColor: 'var(--border-primary-soft)', background: 'var(--background-neutral-subtle)' } }}>
                View
              </IqorSecondaryButton>
              <IqorPrimaryButton data-testid="candidate-detail-panel__primary-btn-9" size="small" startIcon={<Box component="span" sx={iconMask(DownloadBorderFilledUrl, 'var(--spacing-16)')} />}
                sx={{ height: 'var(--spacing-28)', px: 'var(--spacing-14)' }}>
                Download
              </IqorPrimaryButton>
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );

  const renderBackgroundCheckTab = () => (
    <Box sx={{ p: 'var(--spacing-16)' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 'var(--spacing-14)' }}>
        <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)' }}>Background Check</Typography>
        <IqorPrimaryButton data-testid="candidate-detail-panel__primary-btn-10" size="small"
          startIcon={<Box component="span" sx={iconMask(BackgroundBorderFilledUrl, 'var(--spacing-16)')} />}
          onClick={() => setBgcDialogOpen(true)}
          sx={{ height: 'var(--spacing-28)', px: 'var(--spacing-14)' }}>
          Create BGC Record
        </IqorPrimaryButton>
      </Box>
      <DataTable
        data-testid="candidate-detail-panel__bgc-table"
        columns={bgcColumns}
        data={mockBGC}
        getRowId={(row) => row.id}
      />
    </Box>
  );


  const renderPrehireTab = () => (
    <CandidatePrehirePage candidate={candidate} onBack={() => {}} embedded />
  );

  const renderAuditTab = () => {
    // Ava-generated entries are hidden from the audit timeline.
    const auditItems = mockAudit.filter(item => !item.isAva).map(item => ({
      id: `audit-${item.id}`,
      dotColor: item.color,
      title: item.title,
      tag: item.type,
      tagColor: item.isAva ? 'var(--text-extended-blue-main)' : item.color,
      tagBg: item.isAva ? 'linear-gradient(135deg, var(--background-extended-blue-subtle) 0%, var(--background-extended-red-subtle) 100%)' : item.bgColor,
      author: item.author,
      date: item.date,
      isAva: item.isAva,
    }));

    return (
      <Box data-testid="candidate-detail-panel__audit-tab" sx={{ p: 'var(--spacing-16)' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 'var(--spacing-12)', gap: 'var(--spacing-8)', flexWrap: 'wrap' }}>
          <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)' }}>
            Audit Trail
          </Typography>
          <Typography className="font-style-7" sx={{ color: 'var(--text-disabled)' }}>
            {auditItems.length} {auditItems.length === 1 ? 'entry' : 'entries'}
          </Typography>
        </Box>
        <Box>
          {auditItems.length === 0 && (
            <Typography className="font-style-7" sx={{ color: 'var(--text-disabled)', fontStyle: 'italic', py: 'var(--spacing-16)' }}>
              No audit entries to display.
            </Typography>
          )}
          {auditItems.map((item, idx) => {
            const showLine = idx !== auditItems.length - 1;
            return (
              <Box key={item.id} data-testid={`candidate-detail-panel__audit-item-${idx}`} sx={{ display: 'flex', gap: 'var(--spacing-10)', position: 'relative' }}>
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <Box sx={{
                    width: 'var(--spacing-12)',
                    height: 'var(--spacing-12)',
                    borderRadius: 'var(--border-radius-pill)',
                    background: item.dotColor,
                    flexShrink: 0,
                    mt: 'var(--spacing-4)',
                  }} />
                  {showLine && (
                    <Box sx={{ width: 'var(--spacing-2)', flex: 1, background: 'var(--background-neutral-soft)', mt: 'var(--spacing-4)' }} />
                  )}
                </Box>
                <Box sx={{ flex: 1, pb: showLine ? 'var(--spacing-16)' : '0' }}>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 'var(--spacing-8)', mb: 'var(--spacing-2)' }}>
                    <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)', flex: '1 1 0', minWidth: 0 }}>
                      {item.title}
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 'var(--spacing-4)', flexShrink: 0 }}>
                      <Chip data-testid={`candidate-detail-panel__audit-chip-${idx}`} label={item.tag} size="small" className="font-style-8" sx={{
                        height: 'var(--spacing-24)',
                        background: item.tagBg, color: item.tagColor,
                        borderRadius: 'var(--border-radius-pill)',
                        whiteSpace: 'nowrap',
                      }} />
                      {item.isAva && (
                        <Chip data-testid={`candidate-detail-panel__audit-ava-chip-${idx}`} label="Ava AI" size="small"
                          icon={<Box component="span" sx={aiIconMask(AIBorderFilledUrl, 'var(--spacing-14)')} />}
                          className="font-style-8" sx={{
                            height: 'var(--spacing-24)',
                            background: 'linear-gradient(135deg, var(--background-extended-blue-subtle) 0%, var(--background-extended-red-subtle) 100%)',
                            color: 'var(--text-extended-blue-main)',
                            borderRadius: 'var(--border-radius-pill)',
                            whiteSpace: 'nowrap',
                          }} />
                      )}
                    </Box>
                  </Box>
                  <Typography className="font-style-7" sx={{ color: 'var(--text-disabled)' }}>
                    {item.author} · {item.date}
                  </Typography>
                </Box>
              </Box>
            );
          })}
        </Box>
      </Box>
    );
  };

  const tabRenderers = [
    renderSummaryTab,
    renderInterviewTab,
    renderNotesTab,
    renderDocumentsTab,
    renderOffersTab,
    renderBackgroundCheckTab,
    renderAuditTab,
    ...(isPrehireValidation ? [renderPrehireTab] : []),
  ];

  // Profile-card header actions — derived from the candidate's current
  // state/substate (same derivations already used inside the panel tabs).
  // Standardized with the floating selection bar: stage-specific action(s)
  // first, then Send Email and Reject — the same set a single checked
  // candidate gets in the bottom action bar.
  const headerActions: Array<{ key: string; label: string; onClick: () => void; kind?: 'primary' | 'secondary' | 'error' }> = [
    ...(rawStatus === 'Verbal Offer'
      ? [{ key: 'create-verbal-offer', label: 'Create Verbal Offer', onClick: () => onGenerateVerbalOffer?.(candidate.id) }]
      : []),
    ...(rawStatus === 'Offer (Legal)'
      ? [{ key: 'create-offer', label: 'Create Offer', onClick: () => onCreateLegalOffer?.(candidate.id) }]
      : []),
    ...(rawStatus === 'Background Check'
      // Open the panel's own BGC dialog: the parent-provided onInitiateBGC
      // callback is a no-op in TalentPipeline, so it must not take precedence.
      ? [{ key: 'initiate-bgc', label: 'Initiate BGC', onClick: () => setBgcDialogOpen(true) }]
      : []),
    ...((rawStatus === 'PreHire Validation' || rawStatus === 'Ready for Hire')
      // handleOpenPrehire in TalentPipeline looks candidates up by candidateId.
      ? [{ key: 'open-prehire', label: 'Open Prehire', onClick: () => onOpenPrehire?.(candidate.candidateId || candidate.id) }]
      : []),
    { key: 'send-email', label: 'Send Email', kind: 'secondary' as const, onClick: () => setEmailDialogOpen(true) },
    { key: 'reject', label: 'Reject', kind: 'error' as const, onClick: () => setRejectDialogOpen(true) },
  ];

  const currentApplication = applications.find(a => a.isCurrent);
  const headerSubState = currentApplication?.subStatus || candidate.subStatus || '';

  const candidateInfoBand = (
    <Box sx={{ background: headerStyle.bg, borderRadius: 'var(--border-radius-10)', overflow: 'hidden' }}>
      {/* Profile-card header: identity line, labeled field grid, divider + actions */}
      <Box
        data-testid="candidate-detail-panel__info-header"
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--spacing-12)',
          px: 'var(--spacing-16)',
          pt: 'var(--spacing-12)',
          pb: 'var(--spacing-12)',
        }}
      >
        {/* Line 1 — identity (left) + expand/close (right) */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--spacing-12)' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)', flexWrap: 'wrap', minWidth: 0 }}>
            <Typography
              className="font-style-12"
              data-testid="candidate-detail-panel__header-name"
              sx={{ color: 'var(--text-primary-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
            >
              {candidate.fullName}
            </Typography>
            {applications.length > 0 && (
              <Box
                data-testid="candidate-detail-panel__multi-application-badge"
                onClick={(e) => setAppsAnchorEl(e.currentTarget)}
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 'var(--spacing-2)',
                  px: 'var(--spacing-8)',
                  py: 'var(--spacing-2)',
                  borderRadius: 'var(--border-radius-pill)',
                  backgroundColor: 'var(--background-primary-subtle)',
                  border: 'var(--stroke-1) solid var(--background-primary-soft)',
                  flexShrink: 0,
                  cursor: 'pointer',
                  transition: 'all .15s',
                  '&:hover': { backgroundColor: 'var(--background-primary-soft)' },
                }}
              >
                <Typography className="font-style-7" sx={{ color: 'var(--text-primary-main)', fontWeight: 600, whiteSpace: 'nowrap' }}>
                  {applications.length} {applications.length === 1 ? 'Application' : 'Applications'}
                </Typography>
                <Box component="span" sx={iconMask(ExpandMoreBorderFilledUrl, 'var(--spacing-14)', 'var(--icon-primary-main)')} />
              </Box>
            )}
            <Popover
              data-testid="candidate-detail-panel__applications-popover"
              open={Boolean(appsAnchorEl)}
              anchorEl={appsAnchorEl}
              onClose={() => setAppsAnchorEl(null)}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
              transformOrigin={{ vertical: 'top', horizontal: 'left' }}
              sx={{ zIndex: 1500 }}
              slotProps={{
                paper: {
                  sx: {
                    ...selectDropdownPaperSx,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--spacing-4)',
                  },
                },
              }}
            >
              <Box sx={{ padding: 'var(--spacing-4) var(--spacing-8)' }}>
                <Typography className="font-style-6" sx={{ color: 'var(--text-disabled)', textTransform: 'uppercase', letterSpacing: '.04em' }}>
                  All Applications
                </Typography>
              </Box>
              {applications.map((app) => (
                <Box
                  key={app.id}
                  data-testid={`candidate-detail-panel__applications-popover-row-${app.requisitionId}`}
                  onClick={app.isCurrent ? undefined : () => handleOpenOtherApplication(app)}
                  sx={{
                    display: 'flex', flexDirection: 'column', gap: 'var(--spacing-2)',
                    padding: 'var(--spacing-8) var(--spacing-12)', minWidth: 'var(--spacing-256)',
                    borderRadius: 'var(--border-radius-8)',
                    flexShrink: 0,
                    cursor: app.isCurrent ? 'default' : 'pointer',
                    backgroundColor: app.isCurrent ? 'var(--action-primary-selected)' : 'transparent',
                    '&:hover': { background: app.isCurrent ? 'var(--action-primary-selected)' : 'var(--action-primary-hovered)' },
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
                    <Typography className="font-style-8" sx={{ color: app.isCurrent ? 'var(--text-softer)' : 'var(--text-primary-main)' }}>
                      {app.requisitionId}
                    </Typography>
                    <Tooltip arrow title="Copy Requisition ID">
                      <IconButton
                        size="small"
                        data-testid={`candidate-detail-panel__applications-popover-copy-req-${app.requisitionId}`}
                        onClick={(e) => { e.stopPropagation(); handleCopyValue(app.requisitionId, 'Requisition ID'); }}
                        sx={{ p: 'var(--spacing-2)', color: app.isCurrent ? 'var(--icon-softer)' : 'var(--icon-neutral-main)', '&:hover': { background: app.isCurrent ? 'var(--action-primary-selected-hovered)' : 'var(--action-primary-hovered)' } }}
                      >
                        <Box component="span" sx={iconMask(CopyBorderFilledUrl, 'var(--spacing-12)')} />
                      </IconButton>
                    </Tooltip>
                    <Typography className="font-style-8" sx={{ color: app.isCurrent ? 'var(--text-softer)' : 'var(--text-neutral-main)' }}>·</Typography>
                    <Typography className="font-style-8" sx={{ color: app.isCurrent ? 'var(--text-softer)' : 'var(--text-primary-main)' }}>
                      {app.positionApplied || 'Open Position'}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
                    <Typography className="font-style-6" sx={{ color: app.isCurrent ? 'var(--text-softer)' : 'var(--text-neutral-main)' }}>
                      {app.applicationId}
                    </Typography>
                    <Tooltip arrow title="Copy Application ID">
                      <IconButton
                        size="small"
                        data-testid={`candidate-detail-panel__applications-popover-copy-app-${app.requisitionId}`}
                        onClick={(e) => { e.stopPropagation(); handleCopyValue(app.applicationId, 'Application ID'); }}
                        sx={{ p: 'var(--spacing-2)', color: app.isCurrent ? 'var(--icon-softer)' : 'var(--icon-neutral-main)', '&:hover': { background: app.isCurrent ? 'var(--action-primary-selected-hovered)' : 'var(--action-primary-hovered)' } }}
                      >
                        <Box component="span" sx={iconMask(CopyBorderFilledUrl, 'var(--spacing-12)')} />
                      </IconButton>
                    </Tooltip>
                    {app.applicationDate && (
                      <Typography className="font-style-6" sx={{ color: app.isCurrent ? 'var(--text-softer)' : 'var(--text-neutral-main)' }}>
                        · {formatTableDate(app.applicationDate)}
                      </Typography>
                    )}
                  </Box>
                  <Typography className="font-style-6" sx={{ color: app.isCurrent ? 'var(--text-softer)' : 'var(--text-neutral-main)' }}>
                    {app.status}{app.subStatus ? ` · ${app.subStatus}` : ''}
                  </Typography>
                </Box>
              ))}
            </Popover>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)', flexShrink: 0 }}>
            <Tooltip arrow title={detailMode === 'fullscreen' ? 'Exit full screen' : 'Expand to full screen'}>
              <IconButton
                size="small"
                onClick={onToggleMode}
                data-testid="candidate-detail-panel__header-expand"
                sx={{ color: headerStyle.btn, '&:hover': { backgroundColor: headerStyle.btnHoverBg } }}
              >
                <Box component="span" sx={iconMask(ExpandWindowBorderFilledUrl, 'var(--spacing-18)', headerStyle.btn)} />
              </IconButton>
            </Tooltip>
            <IconButton
              size="small"
              onClick={onClose}
              data-testid="candidate-detail-panel__header-close"
              sx={{ color: headerStyle.btn, '&:hover': { backgroundColor: headerStyle.btnHoverBg } }}
            >
              <Box component="span" sx={iconMask(CloseBorderFilledUrl, 'var(--spacing-20)', headerStyle.btn)} />
            </IconButton>
          </Box>
        </Box>

        {/* Line 2 — labeled field grid */}
        <Box
          data-testid="candidate-detail-panel__header-fields"
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
            gap: 'var(--spacing-16)',
          }}
        >
          <Box>
            <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-2)' }}>State</Typography>
            {rawStatus ? (
              <Box component="span" className="font-style-8" data-testid="candidate-detail-panel__header-state" sx={{
                display: 'inline-flex', alignItems: 'center',
                px: 'var(--spacing-8)', py: 'var(--spacing-2)',
                borderRadius: 'var(--border-radius-pill)',
                backgroundColor: `var(--background-extended-${getStageExtendedFamily(rawStatus)}-soft)`,
                color: `var(--text-extended-${getStageExtendedFamily(rawStatus)}-hard)`,
                whiteSpace: 'nowrap', lineHeight: 'var(--spacing-20)',
              }}>
                {rawStatus}
              </Box>
            ) : (
              <Typography className="font-style-10" data-testid="candidate-detail-panel__header-state" sx={{ color: 'var(--text-primary-main)' }}>—</Typography>
            )}
          </Box>
          <Box>
            <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-2)' }}>Substatus</Typography>
            {headerSubState ? (
              <Box component="span" className="font-style-8" data-testid="candidate-detail-panel__header-substate" sx={{
                display: 'inline-flex', alignItems: 'center',
                px: 'var(--spacing-8)', py: 'var(--spacing-2)',
                borderRadius: 'var(--border-radius-pill)',
                backgroundColor: `var(--background-extended-${getStageExtendedFamily(rawStatus)}-subtle)`,
                color: `var(--text-extended-${getStageExtendedFamily(rawStatus)}-main)`,
                border: `var(--stroke-1) solid var(--border-extended-${getStageExtendedFamily(rawStatus)}-soft)`,
                whiteSpace: 'nowrap', lineHeight: 'var(--spacing-20)',
              }}>
                {headerSubState}
              </Box>
            ) : (
              <Typography className="font-style-10" data-testid="candidate-detail-panel__header-substate" sx={{ color: 'var(--text-primary-main)' }}>—</Typography>
            )}
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-2)' }}>Email Address</Typography>
            {candidate.email ? (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)', minWidth: 0 }}>
                <Typography
                  className="font-style-10"
                  data-testid="candidate-detail-panel__header-email"
                  sx={{ color: 'var(--text-primary-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                >
                  {candidate.email}
                </Typography>
                <IconButton
                  size="small"
                  data-testid="candidate-detail-panel__header-email-copy"
                  onClick={() => handleCopyValue(candidate.email as string, 'Email')}
                  sx={{ p: 'var(--spacing-2)', color: 'var(--icon-primary-main)', flexShrink: 0 }}
                >
                  <Box component="span" sx={iconMask(CopyBorderFilledUrl, 'var(--spacing-14)')} />
                </IconButton>
              </Box>
            ) : (
              <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)' }}>—</Typography>
            )}
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-2)' }}>Phone Number</Typography>
            {candidate.phone ? (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)', minWidth: 0 }}>
                <Typography
                  className="font-style-10"
                  data-testid="candidate-detail-panel__header-phone"
                  sx={{ color: 'var(--text-primary-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                >
                  {candidate.phone?.replace(/^\+/, '')}
                </Typography>
                <IconButton
                  size="small"
                  data-testid="candidate-detail-panel__header-phone-copy"
                  onClick={() => handleCopyValue((candidate.phone || '').replace(/^\+/, ''), 'Phone')}
                  sx={{ p: 'var(--spacing-2)', color: 'var(--icon-primary-main)', flexShrink: 0 }}
                >
                  <Box component="span" sx={iconMask(CopyBorderFilledUrl, 'var(--spacing-14)')} />
                </IconButton>
              </Box>
            ) : (
              <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)' }}>—</Typography>
            )}
          </Box>
        </Box>

        {/* Divider + contextual actions */}
        {headerActions.length > 0 && (
          <>
            <Divider sx={{ borderColor: 'var(--border-neutral-soft)' }} />
            <Box
              data-testid="candidate-detail-panel__header-actions"
              sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)', flexWrap: 'wrap' }}
            >
              {notesCommsTotal > 0 && (
                <Box
                  data-testid="candidate-detail-panel__header-notes-badge"
                  onClick={(e) => setNotesAnchorEl(e.currentTarget)}
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 'var(--spacing-6)',
                    px: 'var(--spacing-10)',
                    height: 'var(--spacing-28)',
                    borderRadius: 'var(--border-radius-pill)',
                    backgroundColor: 'var(--background-primary-subtle)',
                    border: 'var(--stroke-1) solid var(--border-primary-main)',
                    cursor: 'pointer',
                    transition: 'all .15s',
                    '&:hover': { backgroundColor: 'var(--background-primary-soft)' },
                  }}
                >
                  <Box component="span" sx={iconMask(NotesBorderFilledUrl, 'var(--spacing-14)', 'var(--icon-primary-main)')} />
                  <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)', fontWeight: 600, whiteSpace: 'nowrap' }}>
                    {notesCommsTotal} {notesCommsTotal === 1 ? 'Note' : 'Notes'}
                  </Typography>
                </Box>
              )}
              <Popover
                data-testid="candidate-detail-panel__notes-popover"
                open={Boolean(notesAnchorEl)}
                anchorEl={notesAnchorEl}
                onClose={() => setNotesAnchorEl(null)}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
                transformOrigin={{ vertical: 'top', horizontal: 'left' }}
                sx={{ zIndex: 1500 }}
                slotProps={{
                  paper: {
                    sx: {
                      width: 360,
                      maxHeight: 420,
                      p: 'var(--spacing-12)',
                      borderRadius: 'var(--border-radius-10)',
                      border: 'var(--stroke-1) solid var(--border-neutral-soft)',
                      boxShadow: 'var(--elevation-3, 0 8px 24px rgba(0,0,0,0.12))',
                    },
                  },
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 'var(--spacing-10)' }}>
                  <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)' }}>Notes</Typography>
                  <IqorPrimaryButton data-testid="candidate-detail-panel__notes-popover-add" size="small"
                    startIcon={<Box component="span" sx={iconMask(FormBorderFilledUrl, 'var(--spacing-16)')} />}
                    onClick={() => { setNotesAnchorEl(null); setNoteDialogOpen(true); }}
                    sx={{ height: 'var(--spacing-28)', px: 'var(--spacing-14)' }}>
                    Add Note
                  </IqorPrimaryButton>
                </Box>
                {generalNotes.length === 0 && (
                  <Typography className="font-style-7" sx={{ color: 'var(--text-disabled)', fontStyle: 'italic', py: 'var(--spacing-8)' }}>
                    No notes to display.
                  </Typography>
                )}
                {[...generalNotes].sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0)).map((note) => (
                  <Box key={note.id} sx={{ pb: 'var(--spacing-8)' }}>
                    <Box sx={{
                      background: 'var(--background-paper-main)',
                      borderRadius: 'var(--border-radius-8)',
                      border: 'var(--stroke-1) solid var(--border-neutral-soft)',
                      p: 'var(--spacing-10) var(--spacing-12)',
                    }}>
                      <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-4)', whiteSpace: 'pre-wrap' }}>
                        {note.text}
                      </Typography>
                      <Typography className="font-style-7" sx={{ color: 'var(--text-disabled)', mt: 'var(--spacing-4)' }}>
                        {note.date} · {note.time} · {note.author}
                      </Typography>
                    </Box>
                  </Box>
                ))}
              </Popover>
              <Box sx={{ flex: 1 }} />
              {headerActions.map(action => (
                action.kind === 'secondary' ? (
                  <IqorSecondaryButton
                    key={action.key}
                    size="small"
                    data-testid={`candidate-detail-panel__header-action-${action.key}`}
                    onClick={action.onClick}
                    sx={{
                      height: 'var(--spacing-28)',
                      px: 'var(--spacing-14)',
                      border: 'var(--stroke-1) solid var(--border-primary-main)',
                    }}
                  >
                    {action.label}
                  </IqorSecondaryButton>
                ) : action.kind === 'error' ? (
                  <IqorDangerButton
                    key={action.key}
                    size="small"
                    data-testid={`candidate-detail-panel__header-action-${action.key}`}
                    onClick={action.onClick}
                    sx={{ height: 'var(--spacing-28)', px: 'var(--spacing-14)' }}
                  >
                    {action.label}
                  </IqorDangerButton>
                ) : (
                  <IqorSecondaryButton
                    key={action.key}
                    size="small"
                    data-testid={`candidate-detail-panel__header-action-${action.key}`}
                    onClick={action.onClick}
                    sx={{
                      height: 'var(--spacing-28)',
                      px: 'var(--spacing-14)',
                      border: 'var(--stroke-1) solid var(--border-primary-main)',
                    }}
                  >
                    {action.label}
                  </IqorSecondaryButton>
                )
              ))}
            </Box>
          </>
        )}
      </Box>
    </Box>
  );

  const TAB_STATUS_STYLE: Record<string, { bg: string; text: string }> = {
    complete: { bg: 'var(--background-success-soft)', text: 'var(--text-success-main)' },
    pending: { bg: 'var(--background-warning-soft)', text: 'var(--text-warning-main)' },
    error: { bg: 'var(--background-error-subtle)', text: 'var(--text-error-main)' },
    neutral: { bg: 'var(--background-neutral-soft)', text: 'var(--text-soft)' },
  };

  const TAB_STATUS_ICON: Record<string, { url: string; color: string } | null> = {
    complete: { url: CheckCircleFilledUrl, color: 'var(--icon-extended-green-main)' },
    pending: { url: ClockInBorderFilledUrl, color: 'var(--icon-warning-main)' },
    error: { url: ErrorFilledUrl, color: 'var(--icon-error-main)' },
    neutral: null,
  };

  const editLayoutTabs = tabs.map((tab, idx) => {
    const stStyle = TAB_STATUS_STYLE[tab.status];
    const stIcon = TAB_STATUS_ICON[tab.status];
    return {
      label: (
        <Box component="span" sx={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 0, py: 0 }}>
          <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', height: 'var(--spacing-18)' }}>
            {stIcon ? (
              <Box
                component="span"
                data-testid={`candidate-detail-panel__tab-status-icon-${idx}`}
                sx={iconMask(stIcon.url, 'var(--spacing-16)', stIcon.color)}
              />
            ) : tab.count > 0 ? (
              <Box
                component="span"
                className="font-style-8"
                data-testid={`candidate-detail-panel__tab-badge-${idx}`}
                sx={{
                  flexShrink: 0,
                  minWidth: 'var(--spacing-18)',
                  height: 'var(--spacing-18)',
                  px: 'var(--spacing-6)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 'var(--border-radius-pill)',
                  backgroundColor: stStyle.bg,
                  color: stStyle.text,
                  lineHeight: 1,
                }}
              >
                {tab.count}
              </Box>
            ) : null}
          </Box>
          <Box component="span">{tab.label}</Box>
        </Box>
      ),
      index: idx,
    };
  });

  return (
    <EditLayout
      title="Candidate Details"
      onBack={onClose}
      subHeader={hideInfoBand ? undefined : candidateInfoBand}
      tabs={editLayoutTabs}
      fitTabs
      activeTab={activeTab}
      onTabChange={(idx) => setActiveTab(idx)}
      hideHeader={true}
      compact={detailMode === 'split'}
      splitCardStyle
    >
      {tabRenderers[activeTab]?.()}

      <IqorModal data-testid="candidate-detail-panel__modal-1"
        open={emailDialogOpen}
        onClose={() => setEmailDialogOpen(false)}
        sx={{ zIndex: 1400 }}
        title="Send Email"
        actions={
          <>
            <IqorSecondaryButton data-testid="candidate-detail-panel__secondary-btn-10" onClick={() => setEmailDialogOpen(false)}>
              Cancel
            </IqorSecondaryButton>
            <IqorPrimaryButton data-testid="candidate-detail-panel__primary-btn-11"
              startIcon={<Box component="span" sx={iconMask(SendBorderFilledUrl, 'var(--spacing-16)')} />}
              onClick={() => {
                setEmailDialogOpen(false);
                setSnackbar({ open: true, message: `Email sent to ${candidate.fullName}`, severity: 'success' });
                addLocalNotification({
                  title: `Email Sent — ${candidate.fullName}`,
                  message: emailSubject || 'Email sent to candidate',
                  type: 'email_sent',
                });
                setEmailSubject(''); setEmailBody(''); setEmailTemplate('');
              }}
            >
              Send
            </IqorPrimaryButton>
          </>
        }
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-12)' }}>
          <Box sx={{ p: 'var(--spacing-12)', background: 'var(--background-info-subtle)', borderRadius: 'var(--border-radius-8)', border: 'var(--stroke-1) solid var(--background-info-soft)' }}>
            <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>To</Typography>
            <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)' }}>
              {candidate.fullName} ({candidate.email || `${candidate.candidateId.toLowerCase()}@email.com`})
            </Typography>
          </Box>
          <Box>
            <FormFieldLabel text="Email Template" />
            <TextField data-testid="candidate-detail-panel__text-field-email-template" select fullWidth
              value={emailTemplate} onChange={(e) => setEmailTemplate(e.target.value)}
              inputProps={{ className: 'font-style-9' }} sx={formFieldSx}
              SelectProps={{ MenuProps: panelSelectMenuProps, IconComponent: FormSelectIconComponent }}>
              <MenuItem data-testid="candidate-detail-panel__menu-item-1" value="">None (Custom)</MenuItem>
              <MenuItem data-testid="candidate-detail-panel__menu-item-2" value="interview_invite">Interview Invitation</MenuItem>
              <MenuItem data-testid="candidate-detail-panel__menu-item-3" value="offer_followup">Offer Follow-Up</MenuItem>
              <MenuItem data-testid="candidate-detail-panel__menu-item-4" value="doc_request">Document Request</MenuItem>
              <MenuItem data-testid="candidate-detail-panel__menu-item-5" value="onboarding_welcome">Onboarding Welcome</MenuItem>
              <MenuItem data-testid="candidate-detail-panel__menu-item-6" value="status_update">Status Update</MenuItem>
            </TextField>
          </Box>
          <Box>
            <FormFieldLabel text="Subject" />
            <TextField data-testid="candidate-detail-panel__text-field-2" fullWidth
              value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)}
              inputProps={{ className: 'font-style-9' }} sx={formFieldSx} />
          </Box>
          <Box>
            <FormFieldLabel text="Message" />
            <TextField data-testid="candidate-detail-panel__text-field-3" fullWidth multiline rows={6}
              value={emailBody} onChange={(e) => setEmailBody(e.target.value)}
              inputProps={{ className: 'font-style-9' }} sx={formMultilineFieldSx} />
          </Box>
        </Box>
      </IqorModal>

      <IqorModal data-testid="candidate-detail-panel__modal-2"
        open={noteDialogOpen}
        onClose={() => setNoteDialogOpen(false)}
        sx={{ zIndex: 1400 }}
        title="Add Note"
        actions={
          <>
            <IqorSecondaryButton data-testid="candidate-detail-panel__secondary-btn-11" onClick={() => setNoteDialogOpen(false)}>
              Cancel
            </IqorSecondaryButton>
            <IqorPrimaryButton data-testid="candidate-detail-panel__primary-btn-12"
              disabled={!noteText.trim()}
              onClick={() => {
                const now = new Date();
                setGeneralNotes(prev => [{
                  id: `n-${now.getTime()}`,
                  text: noteText.trim(),
                  date: now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                  time: now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
                  author: 'sarah.chen',
                }, ...prev]);
                setNoteDialogOpen(false);
                setSnackbar({ open: true, message: 'Note added successfully', severity: 'success' });
                addLocalNotification({
                  title: `Note Added — ${candidate.fullName}`,
                  message: `${noteText.substring(0, 80)}${noteText.length > 80 ? '...' : ''}`,
                  type: 'note_added',
                });
                setNoteText('');
              }}
            >
              Save Note
            </IqorPrimaryButton>
          </>
        }
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-12)' }}>
          <Box sx={{ p: 'var(--spacing-12)', background: 'var(--background-info-subtle)', borderRadius: 'var(--border-radius-8)', border: 'var(--stroke-1) solid var(--background-info-soft)' }}>
            <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>Candidate</Typography>
            <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)' }}>
              {candidate.fullName} · {candidate.candidateId}
            </Typography>
          </Box>
          <Box>
            <FormFieldLabel text="Note" />
            <TextField data-testid="candidate-detail-panel__text-field-4" fullWidth multiline rows={5}
              value={noteText} onChange={(e) => setNoteText(e.target.value)}
              placeholder="Enter note here..."
              inputProps={{ className: 'font-style-9' }} sx={formMultilineFieldSx} />
          </Box>
        </Box>
      </IqorModal>

      <IqorModal data-testid="candidate-detail-panel__modal-3" open={uploadDocsDialogOpen}
        onClose={() => { setUploadDocsDialogOpen(false); setCustomDocumentName(''); setAdditionalDocuments([]); setSelectedDocumentTypes([]); }}
        maxWidth="md" PaperProps={{ sx: { maxWidth: '50rem' } }} sx={{ zIndex: 1400 }}
        title="Upload Documents"
        subtitle={`Candidate: ${candidate.fullName}`}
        actions={
          <>
            <IqorSecondaryButton data-testid="candidate-detail-panel__secondary-btn-12" onClick={() => { setUploadDocsDialogOpen(false); setSelectedDocumentTypes([]); setCustomDocumentName(''); setAdditionalDocuments([]); }}>
              Cancel
            </IqorSecondaryButton>
            <IqorPrimaryButton data-testid="candidate-detail-panel__primary-btn-13" onClick={handleUploadDocument} disabled={selectedDocumentTypes.length === 0}>
              Upload ({selectedDocumentTypes.length})
            </IqorPrimaryButton>
          </>
        }
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-16)' }}>
          <Box>
          <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-6)' }}>
            Select Document Types * (You can select multiple)
          </Typography>
          <FormControl fullWidth>
            <Select data-testid="candidate-detail-panel__select-2" multiple value={selectedDocumentTypes}
              onChange={(e) => setSelectedDocumentTypes(typeof e.target.value === 'string' ? e.target.value.split(',') : e.target.value as string[])}
              displayEmpty
              MenuProps={panelSelectMenuProps} IconComponent={FormSelectIconComponent}
              renderValue={(selected) => {
                if ((selected as string[]).length === 0) {
                  return <span style={{ color: 'var(--text-primary-soft)', fontFamily: 'var(--font-family)', fontSize: 'var(--font-size-6)', fontWeight: 'var(--font-weight-regular)' }}>Select Documents to Upload</span>;
                }
                return (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-2)' }}>
                    {(selected as string[]).map((value) => (
                      <Chip data-testid="candidate-detail-panel__chip-15" key={value} label={value} size="small" className="font-style-8" sx={{ height: 'var(--spacing-24)', backgroundColor: 'var(--background-primary-soft)', color: 'var(--text-primary-hard)', maxWidth: '100%', borderRadius: 'var(--border-radius-pill)' }} />
                    ))}
                  </Box>
                );
              }}
              className="font-style-7">
              {ALL_DOCUMENTS.map((doc, index) => (
                <MenuItem data-testid="candidate-detail-panel__menu-item-7" key={index} value={doc.name}>
                  <IqorCheckbox data-testid="candidate-detail-panel__checkbox-1" checked={selectedDocumentTypes.indexOf(doc.name) > -1} sx={{ color: 'var(--text-disabled)', '&.Mui-checked': { color: 'var(--text-primary-main)' } }} />
                  <Typography className="font-style-7">{doc.name}</Typography>
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          </Box>

          <Box sx={{ p: 'var(--spacing-12)', backgroundColor: 'var(--background-neutral-subtle)', borderRadius: 'var(--border-radius-8)', border: 'var(--stroke-1) solid var(--background-neutral-soft)' }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-6)' }}>
              <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)' }}>Add Documents</Typography>
              <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>If the document you need is not in the list above, add it here:</Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 'var(--spacing-8)', alignItems: 'center', mt: 'var(--spacing-10)' }}>
              <TextField data-testid="candidate-detail-panel__text-field-5" size="small" placeholder="Enter Document Name" value={customDocumentName}
                onChange={(e) => setCustomDocumentName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddCustomDocument(); } }}
                sx={{ flex: 1, '& .MuiOutlinedInput-root': { borderRadius: 'var(--border-radius-8)', '& fieldset': { borderColor: 'var(--border-primary-soft)' }, '&:hover fieldset': { borderColor: 'var(--border-primary-soft)' }, '&.Mui-focused fieldset': { borderColor: 'var(--border-primary-soft)', borderWidth: 'var(--stroke-1)' } }, '& .MuiOutlinedInput-input': { padding: 'var(--spacing-8) var(--spacing-12)', color: 'var(--text-primary-main)' } }} />
              <IconButton data-testid="candidate-detail-panel__secondary-btn-13"
                onClick={handleAddCustomDocument} disabled={!customDocumentName.trim()}
                sx={{ width: 'var(--spacing-36)', height: 'var(--spacing-36)', minWidth: 'var(--spacing-36)', minHeight: 'var(--spacing-36)', p: 0, flexShrink: 0, borderRadius: 'var(--border-radius-12) !important', bgcolor: 'var(--background-primary-main)', '&:hover': { bgcolor: 'var(--background-primary-dark)' }, '&.Mui-disabled': { bgcolor: 'var(--background-primary-main)', opacity: 0.4 } }}>
                <Box component="span" sx={iconMask(NewSmallBorderFilledUrl, 'var(--spacing-20)', 'var(--icon-neutral-inverse)')} />
              </IconButton>
            </Box>
            {additionalDocuments.length > 0 && (
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-2)', mt: 'var(--spacing-4)' }}>
                {additionalDocuments.map((doc) => (
                  <Chip data-testid="candidate-detail-panel__chip-16" key={doc} label={doc} onDelete={() => handleRemoveCustomDocument(doc)}
                    className="font-style-8"
                    sx={{ height: 'var(--spacing-24)', backgroundColor: 'var(--background-success-soft)', color: 'var(--text-success-hard)', borderRadius: 'var(--border-radius-pill)', '& .MuiChip-deleteIcon': { color: 'var(--text-success-main)', '&:hover': { color: 'var(--text-error-main)' } } }} />
                ))}
              </Box>
            )}
          </Box>

        </Box>
      </IqorModal>

      <IqorModal data-testid="candidate-detail-panel__modal-4" open={bgcDialogOpen} onClose={() => setBgcDialogOpen(false)} maxWidth="lg" sx={{ zIndex: 1400 }}
        title="Create Background Check Record"
        actions={
          <>
            <IqorSecondaryButton data-testid="candidate-detail-panel__secondary-btn-14" onClick={() => { setBgcDialogOpen(false); setBgcDocuments([]); }}>
              Cancel
            </IqorSecondaryButton>
            <IqorPrimaryButton data-testid="candidate-detail-panel__primary-btn-14" disabled={bgcDocuments.length === 0} onClick={handleSaveBGCRecord}>
              Save BGC Record
            </IqorPrimaryButton>
          </>
        }
      >
        <Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 'var(--spacing-4)' }}>
            <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)' }}>Background Check Documents</Typography>
            <IqorPrimaryButton data-testid="candidate-detail-panel__primary-btn-15" size="small"
              startIcon={<Box component="span" sx={iconMask(NewSmallBorderFilledUrl, 'var(--spacing-16)')} />}
              onClick={handleAddBGCDocument}
              sx={{ height: 'var(--spacing-28)', px: 'var(--spacing-14)' }}>
              Add Document
            </IqorPrimaryButton>
          </Box>
          <DataTable
            data-testid="candidate-detail-panel__table-3"
            testId="candidate-detail-panel__bgc-edit-table"
            columns={bgcEditColumns}
            data={bgcDocuments}
            getRowId={(row) => row.id}
            getRowTestId={(_row, i) => `candidate-detail-panel__bgc-edit-row-${i}`}
            emptyMessage="Click 'Add Document' to create a new BGC record"
            stickyHeader
            bodyCellSx={{ verticalAlign: 'middle' }}
            headerCellSx={{ whiteSpace: 'nowrap' }}
            containerSx={{ maxHeight: '420px', overflowY: 'auto' }}
          />
        </Box>
      </IqorModal>

      <IqorModal data-testid="candidate-detail-panel__modal-5" open={rejectDialogOpen} onClose={() => setRejectDialogOpen(false)} maxWidth="xs" sx={{ zIndex: 1400 }}
        title="Reject Candidate"
        actions={
          <>
            <IqorSecondaryButton data-testid="candidate-detail-panel__secondary-btn-16" onClick={() => setRejectDialogOpen(false)}>
              Cancel
            </IqorSecondaryButton>
            <IqorDangerButton data-testid="candidate-detail-panel__danger-btn-1"
              disabled={!rejectReason}
              onClick={() => { setRejectDialogOpen(false); setRejectReason(''); setSnackbar({ open: true, message: `${candidate.fullName} has been rejected`, severity: 'info' }); }}
            >
              Confirm Rejection
            </IqorDangerButton>
          </>
        }
      >
        <Box>
          <Box sx={{ mb: 'var(--spacing-16)', p: 'var(--spacing-12) var(--spacing-12)', background: 'var(--background-error-subtle)', borderRadius: 'var(--border-radius-8)', border: 'var(--stroke-1) solid var(--background-error-soft)' }}>
            <Typography className="font-style-7" sx={{ color: 'var(--text-error-main)' }}>
              This will move <strong>{candidate.fullName}</strong> to Rejected status. This action can be reversed later.
            </Typography>
          </Box>
          <FormControl data-testid="candidate-detail-panel__form-control-2" fullWidth size="small" sx={{ mb: 'var(--spacing-16)' }}>
            <InputLabel className="font-style-7">Rejection Reason</InputLabel>
            <Select data-testid="candidate-detail-panel__select-5" value={rejectReason} label="Rejection Reason" onChange={(e) => setRejectReason(e.target.value as string)}
              MenuProps={panelSelectMenuProps} IconComponent={FormSelectIconComponent}
              className="font-style-7"
              sx={{ borderRadius: 'var(--border-radius-8)' }}>
              <MenuItem data-testid="candidate-detail-panel__menu-item-18" value="failed_interview">Failed Interview</MenuItem>
              <MenuItem data-testid="candidate-detail-panel__menu-item-19" value="failed_bgc">Failed Background Check</MenuItem>
              <MenuItem data-testid="candidate-detail-panel__menu-item-20" value="no_show">No Show</MenuItem>
              <MenuItem data-testid="candidate-detail-panel__menu-item-21" value="withdrew">Candidate Withdrew</MenuItem>
              <MenuItem data-testid="candidate-detail-panel__menu-item-22" value="overqualified">Overqualified</MenuItem>
              <MenuItem data-testid="candidate-detail-panel__menu-item-23" value="underqualified">Underqualified</MenuItem>
              <MenuItem data-testid="candidate-detail-panel__menu-item-24" value="position_filled">Position Filled</MenuItem>
              <MenuItem data-testid="candidate-detail-panel__menu-item-25" value="other">Other</MenuItem>
            </Select>
          </FormControl>
          <TextField data-testid="candidate-detail-panel__text-field-9" fullWidth multiline rows={3} label="Additional Comments (optional)" size="small"
            sx={{ '& .MuiInputBase-root': { borderRadius: 'var(--border-radius-8)' } }} />
        </Box>
      </IqorModal>

      <IqorModal data-testid="candidate-detail-panel__modal-6" open={interviewDialogOpen} onClose={() => setInterviewDialogOpen(false)} sx={{ zIndex: 1400 }}
        title="Schedule Interview"
        actions={
          <>
            <IqorSecondaryButton data-testid="candidate-detail-panel__secondary-btn-17" onClick={() => setInterviewDialogOpen(false)}>
              Cancel
            </IqorSecondaryButton>
            <IqorPrimaryButton data-testid="candidate-detail-panel__primary-btn-16"
              disabled={!interviewDate || !interviewTime || !interviewInterviewer}
              onClick={() => {
                const msg = teamsEnabled
                  ? `${interviewType} scheduled for ${candidate.fullName} on ${interviewDate} at ${interviewTime} (Teams meeting created)`
                  : `${interviewType} scheduled for ${candidate.fullName} on ${interviewDate} at ${interviewTime}`;
                setInterviewDialogOpen(false);
                setSnackbar({ open: true, message: msg, severity: 'success' });
                addLocalNotification({
                  title: `Interview Scheduled — ${candidate.fullName}`,
                  message: `${interviewType} on ${interviewDate} at ${interviewTime} with ${interviewInterviewer}`,
                  type: 'interview_scheduled',
                  linkUrl: teamsEnabled ? teamsMeetingLink : undefined,
                });
                setInterviewDate(''); setInterviewTime(''); setInterviewType('Phone Screen'); setInterviewInterviewer(''); setInterviewNotes('');
                setTeamsEnabled(false); setTeamsMeetingLink(''); setTeamsLinkCopied(false);
              }}
            >
              Schedule Interview
            </IqorPrimaryButton>
          </>
        }
      >
        <Box>
          <Box sx={{ mb: 'var(--spacing-16)', p: 'var(--spacing-12) var(--spacing-12)', background: 'var(--background-info-subtle)', borderRadius: 'var(--border-radius-8)', border: 'var(--stroke-1) solid var(--background-info-soft)' }}>
            <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>Candidate</Typography>
            <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)' }}>
              {candidate.fullName} · {candidate.candidateId}
            </Typography>
          </Box>
          <FormControl data-testid="candidate-detail-panel__form-control-3" fullWidth size="small" sx={{ mb: 'var(--spacing-16)' }}>
            <InputLabel className="font-style-7">Interview Type</InputLabel>
            <Select data-testid="candidate-detail-panel__select-6" value={interviewType} label="Interview Type" onChange={(e) => setInterviewType(e.target.value as string)}
              MenuProps={panelSelectMenuProps} IconComponent={FormSelectIconComponent}
              className="font-style-7"
              sx={{ borderRadius: 'var(--border-radius-8)' }}>
              <MenuItem data-testid="candidate-detail-panel__menu-item-26" value="Phone Screen">Phone Screen</MenuItem>
              <MenuItem data-testid="candidate-detail-panel__menu-item-27" value="Video Interview">Video Interview</MenuItem>
              <MenuItem data-testid="candidate-detail-panel__menu-item-28" value="In-Person Interview">In-Person Interview</MenuItem>
              <MenuItem data-testid="candidate-detail-panel__menu-item-29" value="Panel Interview">Panel Interview</MenuItem>
              <MenuItem data-testid="candidate-detail-panel__menu-item-30" value="Technical Assessment">Technical Assessment</MenuItem>
            </Select>
          </FormControl>
          <Box sx={{ display: 'flex', gap: 'var(--spacing-16)', mb: 'var(--spacing-16)' }}>
            <Box sx={{ flex: 1 }}>
              <Typography className="font-style-9" sx={{ mb: 'var(--spacing-2)', color: 'var(--text-primary-main)' }}>Date</Typography>
              <SingleDatePicker data-testid="candidate-detail-panel__date-picker-3" variant="input" size="small" value={interviewDate} onChange={setInterviewDate} />
            </Box>
            <TextField data-testid="candidate-detail-panel__text-field-10" fullWidth size="small" label="Time" type="time" value={interviewTime}
              onChange={(e) => setInterviewTime(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
              sx={{ '& .MuiInputBase-root': { borderRadius: 'var(--border-radius-8)' } }} />
          </Box>
          <TextField data-testid="candidate-detail-panel__text-field-11" fullWidth size="small" label="Interviewer" value={interviewInterviewer}
            onChange={(e) => setInterviewInterviewer(e.target.value)} placeholder="Enter interviewer name"
            sx={{ mb: 'var(--spacing-16)', '& .MuiInputBase-root': { borderRadius: 'var(--border-radius-8)' } }} />
          <Box sx={{
            mb: 'var(--spacing-16)', p: 'var(--spacing-14)', borderRadius: 'var(--border-radius-8)',
            border: teamsEnabled ? 'var(--stroke-1) solid var(--border-extended-violet-soft)' : 'var(--stroke-1) solid var(--border-neutral-soft)',
            background: teamsEnabled ? 'var(--background-extended-violet-subtle)' : 'var(--background-paper-subtle)',
            transition: 'all 0.2s ease',
          }}>
            <FormControlLabel data-testid="candidate-detail-panel__form-control-label-2"
              control={
                <IqorCheckbox data-testid="candidate-detail-panel__checkbox-3"
                  checked={teamsEnabled}
                  onChange={(e) => {
                    setTeamsEnabled(e.target.checked);
                    if (e.target.checked && !teamsMeetingLink) {
                      const meetingId = Math.random().toString(36).substring(2, 10);
                      setTeamsMeetingLink(`https://teams.microsoft.com/l/meetup-join/${meetingId}`);
                    }
                    if (!e.target.checked) {
                      setTeamsMeetingLink('');
                      setTeamsLinkCopied(false);
                    }
                  }}
                  size="small"
                  sx={{ color: 'var(--icon-extended-violet-soft)', '&.Mui-checked': { color: 'var(--text-extended-violet-main)' } }}
                />
              }
              label={
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
                  <Box component="span" sx={iconMask(VideoBorderFilledUrl, 'var(--spacing-16)', teamsEnabled ? 'var(--icon-extended-violet-main)' : 'var(--icon-disabled)')} />
                  <Typography className="font-style-8" sx={{ color: teamsEnabled ? 'var(--text-extended-violet-hard)' : 'var(--text-neutral-main)' }}>
                    Microsoft Teams Meeting
                  </Typography>
                </Box>
              }
              sx={{ m: '0' }}
            />
            {teamsEnabled && (
              <Box sx={{ mt: 'var(--spacing-12)', pl: 'var(--spacing-32)' }}>
                <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-8)' }}>
                  A Teams meeting link will be generated and included in the calendar invite.
                </Typography>
                <Box sx={{
                  display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)',
                  p: 'var(--spacing-8) var(--spacing-12)', borderRadius: 'var(--border-radius-8)',
                  background: 'var(--background-paper-main)', border: 'var(--stroke-1) solid var(--background-neutral-soft)',
                }}>
                  <Box component="span" sx={iconMask(LinkBorderFilledUrl, 'var(--spacing-16)', 'var(--icon-extended-violet-main)')} />
                  <Typography className="font-style-7" sx={{
                    color: 'var(--text-neutral-main)',
                    flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}>
                    {teamsMeetingLink}
                  </Typography>
                  <Tooltip arrow data-testid="candidate-detail-panel__tooltip-4" title={teamsLinkCopied ? 'Copied!' : 'Copy link'}>
                    <IconButton data-testid="candidate-detail-panel__icon-button-6" size="small" onClick={() => {
                      navigator.clipboard.writeText(teamsMeetingLink);
                      setTeamsLinkCopied(true);
                      setTimeout(() => setTeamsLinkCopied(false), 2000);
                    }}>
                      {teamsLinkCopied
                        ? <Box component="span" sx={iconMask(CheckBorderFilledUrl, 'var(--spacing-16)', 'var(--icon-success-main)')} />
                        : <Box component="span" sx={iconMask(CopyBorderFilledUrl, 'var(--spacing-16)', 'var(--icon-disabled)')} />
                      }
                    </IconButton>
                  </Tooltip>
                </Box>
                <Box sx={{ display: 'flex', gap: 'var(--spacing-8)', mt: 'var(--spacing-8)' }}>
                  <IqorSecondaryButton data-testid="candidate-detail-panel__secondary-btn-18" size="small" startIcon={<Box component="span" sx={iconMask(CalendarBorderFilledUrl, 'var(--spacing-16)')} />}
                    onClick={() => {
                      const startDate = interviewDate && interviewTime
                        ? new Date(`${interviewDate}T${interviewTime}`).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
                        : '';
                      const endDate = interviewDate && interviewTime
                        ? new Date(new Date(`${interviewDate}T${interviewTime}`).getTime() + 60 * 60 * 1000).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
                        : '';
                      const subject = encodeURIComponent(`${interviewType} — ${candidate.fullName}`);
                      const body = encodeURIComponent(`Interview with ${candidate.fullName} (${candidate.candidateId})\n\nTeams Link: ${teamsMeetingLink}\n\nInterviewer: ${interviewInterviewer}`);
                      const calUrl = `https://outlook.office.com/calendar/0/deeplink/compose?subject=${subject}&body=${body}&startdt=${startDate}&enddt=${endDate}&online=1`;
                      window.open(calUrl, '_blank');
                    }}
                    sx={{
                      borderRadius: 'var(--border-radius-8)', height: 'var(--spacing-28)', px: 'var(--spacing-12)',
                      border: 'var(--stroke-1) solid var(--border-disabled)', color: 'var(--border-primary-main)',
                      '&:hover': { borderColor: 'var(--background-primary-soft)', background: 'var(--background-neutral-subtle)' },
                    }}>
                    Add to Outlook
                  </IqorSecondaryButton>
                  <IqorSecondaryButton data-testid="candidate-detail-panel__secondary-btn-19" size="small" startIcon={<Box component="span" sx={iconMask(CalendarBorderFilledUrl, 'var(--spacing-16)')} />}
                    onClick={() => {
                      const startDate = interviewDate && interviewTime
                        ? new Date(`${interviewDate}T${interviewTime}`).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
                        : '';
                      const endDate = interviewDate && interviewTime
                        ? new Date(new Date(`${interviewDate}T${interviewTime}`).getTime() + 60 * 60 * 1000).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
                        : '';
                      const subject = encodeURIComponent(`${interviewType} — ${candidate.fullName}`);
                      const details = encodeURIComponent(`Interview with ${candidate.fullName} (${candidate.candidateId})\nTeams Link: ${teamsMeetingLink}\nInterviewer: ${interviewInterviewer}`);
                      const gcalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${subject}&dates=${startDate}/${endDate}&details=${details}`;
                      window.open(gcalUrl, '_blank');
                    }}
                    sx={{
                      borderRadius: 'var(--border-radius-8)', height: 'var(--spacing-28)', px: 'var(--spacing-12)',
                      border: 'var(--stroke-1) solid var(--border-disabled)', color: 'var(--border-primary-main)',
                      '&:hover': { borderColor: 'var(--background-primary-soft)', background: 'var(--background-neutral-subtle)' },
                    }}>
                    Add to Google
                  </IqorSecondaryButton>
                </Box>
              </Box>
            )}
          </Box>
          <TextField data-testid="candidate-detail-panel__text-field-12" fullWidth multiline rows={3} label="Notes (optional)" value={interviewNotes}
            onChange={(e) => setInterviewNotes(e.target.value)} placeholder="Add any notes for this interview..."
            sx={{ '& .MuiInputBase-root': { borderRadius: 'var(--border-radius-8)' } }} />
        </Box>
      </IqorModal>

      <IqorModal data-testid="candidate-detail-panel__modal-7" open={stageDialogOpen} onClose={() => setStageDialogOpen(false)} maxWidth="xs" sx={{ zIndex: 1400 }}
        title="Move Stage"
        actions={
          <>
            <IqorSecondaryButton data-testid="candidate-detail-panel__secondary-btn-20" onClick={() => setStageDialogOpen(false)}>
              Cancel
            </IqorSecondaryButton>
            <IqorPrimaryButton data-testid="candidate-detail-panel__primary-btn-17"
              disabled={selectedNewStage === candidate.status || !selectedNewStage}
              onClick={() => {
                setStageDialogOpen(false);
                setSnackbar({ open: true, message: `${candidate.fullName} moved to ${selectedNewStage}`, severity: 'success' });
                addLocalNotification({
                  title: `Stage Changed — ${candidate.fullName}`,
                  message: `Moved from ${candidate.status} to ${selectedNewStage}`,
                  type: 'stage_changed',
                });
                setSelectedNewStage('');
              }}
            >
              Move Stage
            </IqorPrimaryButton>
          </>
        }
      >
        <Box>
          <Box sx={{ mb: 'var(--spacing-16)', p: 'var(--spacing-12) var(--spacing-12)', background: 'var(--background-info-subtle)', borderRadius: 'var(--border-radius-8)', border: 'var(--stroke-1) solid var(--background-info-soft)' }}>
            <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>Current Stage</Typography>
            <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)' }}>
              {candidate.status}
            </Typography>
          </Box>
          <FormControl data-testid="candidate-detail-panel__form-control-4" fullWidth size="small">
            <InputLabel className="font-style-7">Move to Stage</InputLabel>
            <Select data-testid="candidate-detail-panel__select-7" value={selectedNewStage} label="Move to Stage" onChange={(e) => setSelectedNewStage(e.target.value as string)}
              MenuProps={panelSelectMenuProps} IconComponent={FormSelectIconComponent}
              className="font-style-7"
              sx={{ borderRadius: 'var(--border-radius-8)' }}>
              {AGENT_MILESTONE_PIPELINE.map(stage => (
                <MenuItem data-testid="candidate-detail-panel__menu-item-31" key={stage.key} value={stage.key} disabled={stage.key === candidate.status}>
                  {stage.key}
                  {stage.key === candidate.status && (
                    <Chip data-testid="candidate-detail-panel__chip-17" label="Current" size="small" className="font-style-8" sx={{ ml: 'var(--spacing-8)', height: 'var(--spacing-24)', borderRadius: 'var(--border-radius-pill)', background: 'var(--background-info-subtle)', color: 'var(--text-secondary-main)' }} />
                  )}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>
      </IqorModal>

      <IqorModal data-testid="candidate-detail-panel__modal-8" open={schedulingDialogOpen} onClose={() => setSchedulingDialogOpen(false)} sx={{ zIndex: 1400 }}
        title="Scheduling Agent"
        subtitle={`Powered by Ava AI · ${usesInterviewFlow && currentStageIdx >= 2 ? 'Manager Interview' : 'Recruiter Interview'}`}
        actions={
          <>
            <IqorSecondaryButton data-testid="candidate-detail-panel__secondary-btn-21" onClick={() => setSchedulingDialogOpen(false)}>
              Cancel
            </IqorSecondaryButton>
            <IqorPrimaryButton data-testid="candidate-detail-panel__primary-btn-18"
              onClick={handleConfirmSlot}
              startIcon={<Box component="span" sx={iconMask(CheckBorderFilledUrl, 'var(--spacing-16)')} />}
            >
              Confirm & Send Invites
            </IqorPrimaryButton>
          </>
        }
      >
        <Box>
          <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-4)' }}>
            Ava found {schedulingSlots.length} available slots
          </Typography>
          <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-12)' }}>
            Based on {usesInterviewFlow && currentStageIdx >= 2 ? 'Michael Chen (Hiring Manager)' : 'Sarah Chen (Recruiter)'} availability · {candidate.fullName}
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-4)', mb: 'var(--spacing-12)' }}>
            {schedulingSlots.map((slot, i) => (
              <Box key={i} data-testid={`candidate-detail-panel__slot-option-${i}`} onClick={() => setSelectedSlot(i)} sx={{
                display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)',
                p: 'var(--spacing-12) var(--spacing-12)', background: selectedSlot === i ? 'var(--background-info-subtle)' : 'var(--background-paper-subtle)',
                border: `var(--stroke-1) solid ${selectedSlot === i ? 'var(--border-secondary-main)' : 'var(--background-primary-subtle)'}`,
                borderRadius: 'var(--border-radius-8)', cursor: 'pointer', transition: 'all 0.15s',
                '&:hover': { borderColor: 'var(--background-secondary-main)', background: 'var(--background-info-subtle)' },
              }}>
                {selectedSlot === i
                  ? <Box component="span" sx={iconMask(RadioButtonCheckedBorderFilledUrl, 'var(--spacing-16)', 'var(--icon-secondary-main)')} />
                  : <Box component="span" sx={iconMask(RadioButtonBlankBorderFilledUrl, 'var(--spacing-16)', 'var(--border-neutral-soft)')} />
                }
                <Box sx={{ flex: 1 }}>
                  <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)' }}>{slot.day}</Typography>
                  <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>{slot.time}</Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
                  <Box component="span" sx={iconMask(LocationBorderFilledUrl, 'var(--spacing-16)', 'var(--icon-neutral-main)')} />
                  <Typography className="font-style-5" sx={{ color: 'var(--text-neutral-main)' }}>{slot.loc}</Typography>
                </Box>
              </Box>
            ))}
          </Box>
          <Box sx={{ background: 'var(--background-success-subtle)', border: 'var(--stroke-1) solid var(--border-success-soft)', borderRadius: 'var(--border-radius-8)', p: 'var(--spacing-8) var(--spacing-12)', mb: 'var(--spacing-12)' }}>
            <Typography className="font-style-7" sx={{ color: 'var(--background-extended-teal-hard)' }}>
              <Box component="span" sx={{ ...iconMask(CheckCircleFilledUrl, 'var(--spacing-14)', 'var(--icon-success-main)'), verticalAlign: 'text-bottom', mr: 'var(--spacing-4)' }} />
              Ava will automatically send calendar invites to <strong>{usesInterviewFlow && currentStageIdx >= 2 ? 'Michael Chen' : 'Sarah Chen'}</strong> and <strong>{candidate.fullName}</strong> upon confirmation.
            </Typography>
          </Box>
        </Box>
      </IqorModal>

      <IqorModal data-testid="candidate-detail-panel__modal-9" open={resultDialogOpen} onClose={() => setResultDialogOpen(false)} sx={{ zIndex: 1400 }}
        title="Manager Interview Result"
        subtitle="Michael Chen · Mar 22, 2025"
        actions={
          <>
            <IqorSecondaryButton data-testid="candidate-detail-panel__secondary-btn-22" onClick={() => setResultDialogOpen(false)}>
              Cancel
            </IqorSecondaryButton>
            <IqorPrimaryButton data-testid="candidate-detail-panel__primary-btn-19" onClick={handleSubmitResult}
              startIcon={<Box component="span" sx={iconMask(CheckBorderFilledUrl, 'var(--spacing-16)')} />}>
              Submit Result
            </IqorPrimaryButton>
          </>
        }
      >
        <Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-12)', mb: 'var(--spacing-16)' }}>
            <FormControl data-testid="candidate-detail-panel__form-control-5" fullWidth size="small">
              <InputLabel className="font-style-7">Overall Decision</InputLabel>
              <Select data-testid="candidate-detail-panel__select-8" value={resultDecision} label="Overall Decision" onChange={(e) => setResultDecision(e.target.value)}
                MenuProps={panelSelectMenuProps} IconComponent={FormSelectIconComponent}
                className="font-style-7"
                sx={{ borderRadius: 'var(--border-radius-8)' }}>
                <MenuItem data-testid="candidate-detail-panel__menu-item-32" value="Passed — Advance to Offer">Passed — Advance to Offer</MenuItem>
                <MenuItem data-testid="candidate-detail-panel__menu-item-33" value="Hold — Needs further review">Hold — Needs further review</MenuItem>
                <MenuItem data-testid="candidate-detail-panel__menu-item-34" value="Failed — Do not advance">Failed — Do not advance</MenuItem>
              </Select>
            </FormControl>
            <TextField data-testid="candidate-detail-panel__text-field-13" size="small" label="Interview Duration" value={resultDuration}
              onChange={(e) => setResultDuration(e.target.value)}
              sx={{ '& .MuiInputBase-root': { borderRadius: 'var(--border-radius-8)' } }}
            />
          </Box>

          <Typography className="font-style-8" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-8)' }}>
            Competency ratings
          </Typography>
          <Box sx={{ display: 'flex', gap: 'var(--spacing-4)', flexWrap: 'wrap', mb: 'var(--spacing-16)' }}>
            {Object.entries(competencyRatings).map(([comp, rating]) => (
              <Box key={comp} sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)', background: 'var(--background-paper-subtle)', borderRadius: 'var(--border-radius-8)', p: 'var(--spacing-4) var(--spacing-8)', flex: '1 1 45%', minWidth: 'var(--spacing-144)' }}>
                <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)', flex: 1 }}>{comp}</Typography>
                <Box sx={{ display: 'flex', gap: 'var(--spacing-2)' }}>
                  {[1,2,3,4,5].map(s => (
                    <Box key={s} data-testid={`candidate-detail-panel__competency-rating-${comp.toLowerCase().replace(/\s+/g, '-')}-${s}`} onClick={() => setCompetencyRatings(prev => ({ ...prev, [comp]: s }))}
                      sx={{ cursor: 'pointer', lineHeight: 1, transition: 'color 0.1s' }}>
                      <Box component="span" sx={iconMask(s <= rating ? StarFilledUrl : StarBorderFilledUrl, 'var(--spacing-16)', s <= rating ? 'var(--action-warning-selected)' : 'var(--border-neutral-soft)')} />
                    </Box>
                  ))}
                </Box>
              </Box>
            ))}
          </Box>

          <FormControl data-testid="candidate-detail-panel__form-control-6" fullWidth size="small" sx={{ mb: 'var(--spacing-16)' }}>
            <InputLabel className="font-style-7">Salary Alignment</InputLabel>
            <Select data-testid="candidate-detail-panel__select-9" value={resultSalaryAlignment} label="Salary Alignment" onChange={(e) => setResultSalaryAlignment(e.target.value)}
              MenuProps={panelSelectMenuProps} IconComponent={FormSelectIconComponent}
              className="font-style-7"
              sx={{ borderRadius: 'var(--border-radius-8)' }}>
              <MenuItem data-testid="candidate-detail-panel__menu-item-35" value="Candidate accepts offered salary">Candidate accepts offered salary</MenuItem>
              <MenuItem data-testid="candidate-detail-panel__menu-item-36" value="Candidate requests negotiation">Candidate requests negotiation</MenuItem>
              <MenuItem data-testid="candidate-detail-panel__menu-item-37" value="Salary not discussed yet">Salary not discussed yet</MenuItem>
            </Select>
          </FormControl>

          <TextField data-testid="candidate-detail-panel__text-field-14" fullWidth size="small" label="Manager Notes" multiline rows={3}
            value={resultNotes} onChange={(e) => setResultNotes(e.target.value)}
            sx={{ mb: 'var(--spacing-16)', '& .MuiInputBase-root': { borderRadius: 'var(--border-radius-8)' } }}
          />

          <FormControl data-testid="candidate-detail-panel__form-control-7" fullWidth size="small" sx={{ mb: 'var(--spacing-16)' }}>
            <InputLabel className="font-style-7">Hiring Manager Recommendation</InputLabel>
            <Select data-testid="candidate-detail-panel__select-10" value={resultRecommendation} label="Hiring Manager Recommendation" onChange={(e) => setResultRecommendation(e.target.value)}
              MenuProps={panelSelectMenuProps} IconComponent={FormSelectIconComponent}
              className="font-style-7"
              sx={{ borderRadius: 'var(--border-radius-8)' }}>
              <MenuItem data-testid="candidate-detail-panel__menu-item-38" value="Strongly Recommend — Advance immediately">Strongly Recommend — Advance immediately</MenuItem>
              <MenuItem data-testid="candidate-detail-panel__menu-item-39" value="Recommend — Advance to offer">Recommend — Advance to offer</MenuItem>
              <MenuItem data-testid="candidate-detail-panel__menu-item-40" value="Conditional — Address concerns first">Conditional — Address concerns first</MenuItem>
              <MenuItem data-testid="candidate-detail-panel__menu-item-41" value="Do not recommend">Do not recommend</MenuItem>
            </Select>
          </FormControl>

          <Box sx={{ background: 'linear-gradient(135deg, var(--background-extended-blue-subtle) 0%, var(--background-extended-red-subtle) 100%)', border: 'var(--stroke-1) solid var(--border-extended-blue-soft)', borderRadius: 'var(--border-radius-8)', p: 'var(--spacing-8) var(--spacing-12)' }}>
            <Typography className="font-style-7" sx={{ color: 'var(--text-extended-blue-hard)' }}>
              <Box component="span" sx={{ ...aiIconMask(AIBorderFilledUrl, 'var(--spacing-14)'), verticalAlign: 'text-bottom', mr: 'var(--spacing-2)' }} />
              <strong>Ava will auto-generate</strong> an executive summary and update the candidate's fit score upon submission.
            </Typography>
          </Box>
        </Box>
      </IqorModal>

      <Snackbar data-testid="candidate-detail-panel__snackbar-1" open={snackbar.open} autoHideDuration={3000} onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }} sx={{ zIndex: 1500 }}>
        <Alert data-testid="candidate-detail-panel__alert-1" className="font-style-7" onClose={() => setSnackbar(prev => ({ ...prev, open: false }))} severity={snackbar.severity}
          sx={{ borderRadius: 'var(--border-radius-8)' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </EditLayout>
  );
}

// ---------------------------------------------------------------------------
// Standalone info bar — rendered at full width in TalentPipeline split mode
// ---------------------------------------------------------------------------

interface CandidateInfoBarProps {
  candidate: Candidate;
  pipelineMode: string;
  onClose: () => void;
  documents?: Array<{ status: string; mandatory: boolean; fileName: string }>;
  offers?: Array<{ type: string; status: string }>;
  bgcRecords?: Array<{ result: string }>;
}

export function CandidateInfoBar({ candidate, pipelineMode, onClose, documents = [], offers = [], bgcRecords = [] }: CandidateInfoBarProps) {
  const usesInterviewFlow = pipelineMode === 'Exempt' || pipelineMode === 'Confidential';

  const rawStatus = String(candidate.status ?? '');
  // All pipeline modes share the same 6-step milestone index.
  const currentStageIdx = STATUS_TO_MILESTONE_IDX[rawStatus] ?? -1;
  const isCandidateRejected =
    rawStatus.toLowerCase().includes('reject') || rawStatus.toLowerCase().includes('withdraw');

  // Plain header; status colors only on chips/alerts (see HEADER_STYLE).
  const headerStyle = HEADER_STYLE;

  return (
    <Box
      data-testid="candidate-info-bar__root"
      sx={{
        background: headerStyle.bg,
        borderRadius: 'var(--border-radius-10)',
        overflow: 'hidden',
        mx: 'var(--spacing-8)',
        mt: 'var(--spacing-8)',
        flexShrink: 0,
      }}
    >
      {/* Identity row */}
      <Box
        data-testid="candidate-info-bar__header"
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 'var(--spacing-12)',
          px: 'var(--spacing-16)',
          pt: 'var(--spacing-12)',
          pb: 'var(--spacing-8)',
        }}
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-2)', minWidth: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)', flexWrap: 'wrap' }}>
            <Typography
              className="font-style-12"
              data-testid="candidate-info-bar__name"
              sx={{ color: 'var(--text-primary-main)', lineHeight: 1.3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
            >
              {candidate.fullName}
            </Typography>
            {rawStatus && (
              <Box
                data-testid="candidate-info-bar__status-chip"
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  px: 'var(--spacing-8)',
                  py: 'var(--spacing-2)',
                  borderRadius: 'var(--border-radius-pill)',
                  backgroundColor: headerStyle.stepActive,
                  flexShrink: 0,
                }}
              >
                <Typography
                  className="font-style-7"
                  sx={{ color: headerStyle.stepActiveText, fontWeight: 600, whiteSpace: 'nowrap' }}
                >
                  {rawStatus}
                </Typography>
              </Box>
            )}
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-12)', flexWrap: 'wrap' }}>
            {candidate.email && (
              <Typography
                className="font-style-9"
                data-testid="candidate-info-bar__email"
                component="a"
                href={`mailto:${candidate.email}`}
                sx={{ color: headerStyle.text, opacity: 0.85, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
              >
                {candidate.email}
              </Typography>
            )}
            {candidate.phone && (
              <Typography
                className="font-style-9"
                data-testid="candidate-info-bar__phone"
                component="a"
                href={`tel:${candidate.phone}`}
                sx={{ color: headerStyle.text, opacity: 0.85, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
              >
                {candidate.phone?.replace(/^\+/, '')}
              </Typography>
            )}
          </Box>
        </Box>
        <IconButton
          size="small"
          onClick={onClose}
          data-testid="candidate-info-bar__close"
          sx={{
            flexShrink: 0,
            color: headerStyle.btn,
            '&:hover': { backgroundColor: headerStyle.btnHoverBg },
          }}
        >
          <Box component="span" sx={iconMask(CloseBorderFilledUrl, 'var(--spacing-20)', headerStyle.btn)} />
        </IconButton>
      </Box>
      {/* Progress strip — unified 6-step view for all pipeline types */}
      {(() => {
        // Unified 6-step semantic milestone view
        const barStepColors = AGENT_MILESTONE_PIPELINE.map((step, idx) =>
          isCandidateRejected
            ? ('pending' as StepColorKey)
            : getStepColor(step.key, idx, currentStageIdx, candidate, documents, offers, bgcRecords)
        );
        const barConnectorColor: Record<StepColorKey, string> = {
          success: 'var(--background-success-main)', warning: 'var(--background-warning-main)',
          error: 'var(--background-error-main)', active: 'var(--background-extended-teal-main)', pending: 'var(--border-extended-teal-soft)',
        };
        const barCircleBg: Record<StepColorKey, string> = {
          success: 'transparent', warning: 'transparent',
          error: 'var(--background-error-subtle)', active: 'var(--background-extended-teal-subtle)', pending: 'var(--background-extended-teal-subtle)',
        };
        const barCircleBorder: Record<StepColorKey, string> = {
          success: 'var(--background-success-main)', warning: 'var(--background-warning-main)',
          error: 'var(--background-error-main)', active: 'var(--border-extended-teal-soft)', pending: 'var(--border-extended-teal-soft)',
        };
        const barIconColor: Record<StepColorKey, string> = {
          success: 'var(--icon-success-main)', warning: 'var(--icon-warning-main)', error: 'var(--icon-error-main)',
          active: 'var(--border-extended-teal-soft)', pending: 'var(--border-extended-teal-soft)',
        };
        const barLabelColor: Record<StepColorKey, string> = {
          success: 'var(--text-success-main)', warning: 'var(--text-warning-main)', error: 'var(--text-error-main)',
          active: 'var(--text-extended-teal-hard)', pending: 'var(--text-secondary)',
        };
        return (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '0', px: 'var(--spacing-16)', pb: 'var(--spacing-16)', pt: 'var(--spacing-8)', overflowX: 'auto', '&::-webkit-scrollbar': { display: 'none' }, scrollbarWidth: 'none' }}>
            {AGENT_MILESTONE_PIPELINE.map((stage, idx) => {
              const color = barStepColors[idx];
              const prevColor = idx > 0 ? barStepColors[idx - 1] : null;
              return (
                <React.Fragment key={stage.key}>
                  {idx > 0 && <Box sx={{ flex: '1 1 auto', height: 'var(--spacing-2)', minWidth: 'var(--spacing-8)', background: prevColor ? barConnectorColor[prevColor] : headerStyle.connector, mx: 'calc(-1 * var(--spacing-4))', zIndex: 0, alignSelf: 'flex-start', mt: 'calc(var(--spacing-16) - 1px)' }} />}
                  <Box data-testid={`candidate-info-bar__progress-step-${stage.key}`} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 'var(--spacing-56)', flexShrink: 0, position: 'relative', zIndex: 1 }}>
                    <Box sx={{ width: 'var(--spacing-32)', height: 'var(--spacing-32)', borderRadius: 'var(--border-radius-pill)', border: `var(--stroke-2) solid ${barCircleBorder[color]}`, background: barCircleBg[color], display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      {color === 'error' ? (
                        <Box component="span" sx={iconMask(CloseBorderFilledUrl, 'var(--spacing-16)', barIconColor[color])} />
                      ) : (color === 'success') ? (
                        <Box component="span" sx={iconMask(CheckBorderFilledUrl, 'var(--spacing-16)', barIconColor[color])} />
                      ) : (
                        <Box component="span" sx={iconMask(RadioButtonBlankBorderFilledUrl, 'var(--spacing-16)', barIconColor[color])} />
                      )}
                    </Box>
                    <Typography className="font-style-5" sx={{ mt: 'var(--spacing-4)', textAlign: 'center', whiteSpace: 'nowrap', color: barLabelColor[color], fontWeight: (color !== 'pending' && color !== 'active') ? 'var(--font-weight-semi-bold)' : undefined }}>
                      {stage.short}
                    </Typography>
                  </Box>
                </React.Fragment>
              );
            })}
          </Box>
        );
      })()}
    </Box>
  );
}
