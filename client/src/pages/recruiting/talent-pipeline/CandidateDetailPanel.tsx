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
  Paper,
  Divider,
} from '@mui/material';
import { IqorCheckbox } from '@/components/IqorCheckbox';
import { DataTable } from '@/components/DataTable';
import type { DataTableColumn } from '@/components/DataTable';
import { CandidateNavigationBar } from '@/components/CandidateNavigationBar';
import SingleDatePicker from '@/components/SingleDatePicker';
import { CandidatePrehirePage } from './CandidatePrehirePage';
import { EditLayout } from '../../../components/layout/EditLayout';
import type { Candidate } from '../../../types/candidate';
import { ALL_DOCUMENTS, AGENT_SUBSTATUS_MAP, EXEMPT_SUBSTATUS_MAP } from '../../../types/candidate';
import { useNotification } from '../../../context/NotificationContext';
import { IqorModal, IqorPrimaryButton, IqorSecondaryButton, IqorDangerButton, IqorOutlinedDangerButton } from '@/components/iqorDialog';
import AIBorderFilledUrl from '@/assets/icons/AIBorderFilled.svg?url';
import ArticleBorderFilledUrl from '@/assets/icons/ArticleBorderFilled.svg?url';
import AssessmentBorderFilledUrl from '@/assets/icons/AssessmentBorderFilled.svg?url';
import AttachFileBorderFilledUrl from '@/assets/icons/AttachFileBorderFilled.svg?url';
import CalendarBorderFilledUrl from '@/assets/icons/CalendarBorderFilled.svg?url';
import CancelBorderFilledUrl from '@/assets/icons/CancelBorderFilled.svg?url';
import CareerBorderFilledUrl from '@/assets/icons/CareerBorderFilled.svg?url';
import ChatBorderFilledUrl from '@/assets/icons/ChatBorderFilled.svg?url';
import CheckBorderFilledUrl from '@/assets/icons/CheckBorderFilled.svg?url';
import CheckCircleBorderFilledUrl from '@/assets/icons/CheckCircleBorderFilled.svg?url';
import CheckCircleFilledUrl from '@/assets/icons/CheckCircleFilled.svg?url';
import CloseBorderFilledUrl from '@/assets/icons/CloseBorderFilled.svg?url';
import CollapseWindowBorderFilledUrl from '@/assets/icons/CollapseWindowBorderFilled.svg?url';
import CopyBorderFilledUrl from '@/assets/icons/CopyBorderFilled.svg?url';
import CreditCardBorderFilledUrl from '@/assets/icons/CreditCardBorderFilled.svg?url';
import DeleteBorderFilledUrl from '@/assets/icons/DeleteBorderFilled.svg?url';
import DownloadBorderFilledUrl from '@/assets/icons/DownloadBorderFilled.svg?url';
import EditBorderFilledUrl from '@/assets/icons/EditBorderFilled.svg?url';
import EmailBorderFilledUrl from '@/assets/icons/EmailBorderFilled.svg?url';
import ExpandWindowBorderFilledUrl from '@/assets/icons/ExpandWindowBorderFilled.svg?url';
import FormBorderFilledUrl from '@/assets/icons/FormBorderFilled.svg?url';
import LinkBorderFilledUrl from '@/assets/icons/LinkBorderFilled.svg?url';
import LoaderBorderFilledUrl from '@/assets/icons/LoaderBorderFilled.svg?url';
import HistoryBorderFilledUrl from '@/assets/icons/HistoryBorderFilled.svg?url';
import LocationBorderFilledUrl from '@/assets/icons/LocationBorderFilled.svg?url';
import MicrophoneBorderFilledUrl from '@/assets/icons/MicrophoneBorderFilled.svg?url';
import RadioButtonBlankBorderFilledUrl from '@/assets/icons/RadioButtonBlankBorderFilled.svg?url';
import RadioButtonCheckedBorderFilledUrl from '@/assets/icons/RadioButtonCheckedBorderFilled.svg?url';
import RestrictedAccessBorderFilledUrl from '@/assets/icons/RestrictedAccessBorderFilled.svg?url';
import SendBorderFilledUrl from '@/assets/icons/SendBorderFilled.svg?url';
import StarBorderFilledUrl from '@/assets/icons/StarBorderFilled.svg?url';
import StarFilledUrl from '@/assets/icons/StarFilled.svg?url';
import TaskBorderFilledUrl from '@/assets/icons/TaskBorderFilled.svg?url';
import UploadBorderFilledUrl from '@/assets/icons/UploadBorderFilled.svg?url';
import UserBorderFilledUrl from '@/assets/icons/UserBorderFilled.svg?url';
import VideoBorderFilledUrl from '@/assets/icons/VideoBorderFilled.svg?url';
import ViewBorderFilledUrl from '@/assets/icons/ViewBorderFilled.svg?url';
import { FormSelectIconComponent, formSelectProps, FormFieldLabel, formFieldSx, formMultilineFieldSx } from '@/styles/shared';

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

const AGENT_PIPELINE = [
  { key: 'Prescreening', short: 'Apply' },
  { key: 'Preoffer Docs', short: 'Preoffer' },
  { key: 'Verbal Offer', short: 'Verbal' },
  { key: 'Offer (Legal)', short: 'Legal' },
  { key: 'PreOnboarding', short: 'PreOnboard' },
  { key: 'Background Check', short: 'BGC' },
  { key: 'PreHire Validation', short: 'PreHire' },
  { key: 'Ready for Hire', short: 'Ready' },
  { key: 'New Hire', short: 'Hired' },
];

// Salaried Exempt (interview flow).
const EXEMPT_PIPELINE = [
  { key: 'Prescreening', short: 'Apply' },
  { key: 'Recruiter Interview', short: 'Recruiter' },
  { key: 'Manager Interview', short: 'Manager' },
  { key: 'Offer (Legal)', short: 'Legal' },
  { key: 'PreOnboarding', short: 'PreOnboard' },
  { key: 'Background Check', short: 'BGC' },
  { key: 'PreHire Validation', short: 'PreHire' },
  { key: 'Ready for Hire', short: 'Ready' },
  { key: 'New Hire', short: 'Hire' },
];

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

const mockGeneralNotes = [
  { id: 'n3', type: 'Note', title: 'Reference check initiated', description: 'Contacted previous employer (Concentrix - Ops Manager) for verification. Awaiting response. Expected within 3 business days.', date: 'Mar 20, 2025', author: 'Sarah Chen', color: 'var(--text-extended-violet-main)', bgColor: 'var(--background-extended-violet-soft)' },
];

const mockNotes = [
  { id: 'n1', type: 'Note', title: 'Initial screening completed', description: 'Candidate passed initial phone screening. Strong communication skills, relevant BPO experience.', date: 'Mar 15, 2025', author: 'Sarah Chen', color: 'var(--text-extended-violet-main)', bgColor: 'var(--background-extended-violet-soft)' },
  { id: 'n2', type: 'Follow-up', title: 'Schedule in-person interview', description: 'Need to coordinate with hiring manager for next round availability.', date: 'Mar 18, 2025', author: 'Mike Johnson', color: 'var(--text-warning-main)', bgColor: 'var(--background-warning-soft)' },
  { id: 'n3', type: 'Note', title: 'Reference check initiated', description: 'Contacted previous employer for verification. Awaiting response.', date: 'Mar 20, 2025', author: 'Sarah Chen', color: 'var(--text-extended-violet-main)', bgColor: 'var(--background-extended-violet-soft)' },
];

const mockComms = [
  { id: 'c1', type: 'Email', title: 'Interview Invitation Sent', description: 'Formal interview invitation sent with date, time, and location details.', date: 'Mar 16, 2025', author: 'System', color: 'var(--text-secondary-main)', bgColor: 'var(--background-info-subtle)' },
  { id: 'c2', type: 'System', title: 'Status Update Notification', description: 'Automated notification sent for status change to Preoffer Docs.', date: 'Mar 19, 2025', author: 'System', color: 'var(--text-neutral-main)', bgColor: 'var(--background-neutral-soft)' },
  { id: 'c3', type: 'Reply', title: 'Screening Confirmation', description: 'Candidate confirmed attendance for initial phone screening.', date: 'Mar 14, 2025', author: 'Grace Lopez', color: 'var(--text-success-main)', bgColor: 'var(--background-success-soft)' },
  { id: 'c4', type: 'Email', title: 'Application Received', description: 'Auto-acknowledgment email sent to candidate upon application submission.', date: 'Jan 13, 2025', author: 'System', color: 'var(--text-secondary-main)', bgColor: 'var(--background-info-subtle)' },
];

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
}: CandidateDetailPanelProps) {
  const { addLocalNotification } = useNotification();
  const [activeTab, setActiveTab] = useState(0);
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
  const handleDownloadAllDocuments = useCallback(async () => {
    const uploadedDocs = mockDocuments.filter(d => d.fileName && d.status !== 'Pending');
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
  }, [candidate]);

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
  const [assessmentRows, setAssessmentRows] = useState<Array<{ id: string; assessment: string; source: string; score: string; result: string }>>([
    { id: 'a1', assessment: 'Talkscore', source: 'AI/Automated', score: 'B2 — 8.0 / 10', result: 'Passed' },
    { id: 'a2', assessment: 'N/A', source: 'AI/Automated', score: '45 WPM — Pass', result: 'Passed' },
    { id: 'a3', assessment: 'N/A', source: 'Phone', score: '4 / 5', result: 'Passed' },
  ]);
  const interviewReviewDefault = {
    hiringManager: 'Michael Chen',
    format: 'In-Person',
    date: '03/22/2025',
    recruiter: 'Mike Johnson · HR Ops',
    notes: '',
  };
  const [interviewReview, setInterviewReview] = useState(interviewReviewDefault);
  const [interviewReviewDraft, setInterviewReviewDraft] = useState(interviewReviewDefault);
  const [editingInterviewReview, setEditingInterviewReview] = useState(false);

  useEffect(() => {
    setAssessmentRows([
      { id: 'a1', assessment: 'Talkscore', source: 'AI/Automated', score: 'B2 — 8.0 / 10', result: 'Passed' },
      { id: 'a2', assessment: 'N/A', source: 'AI/Automated', score: '45 WPM — Pass', result: 'Passed' },
      { id: 'a3', assessment: 'N/A', source: 'Phone', score: '4 / 5', result: 'Passed' },
    ]);
    setInterviewReview(interviewReviewDefault);
    setInterviewReviewDraft(interviewReviewDefault);
    setEditingInterviewReview(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidate.id]);

  const usesInterviewFlow = pipelineMode === 'Exempt' || pipelineMode === 'Confidential';
  const pipeline = usesInterviewFlow ? EXEMPT_PIPELINE : AGENT_PIPELINE;

  // Bucket terminal/alias statuses onto their pipeline key before locating the
  // current stage. The pipeline keys use "New Hire" and "PreHire Validation",
  // but candidates can be stored with the terminal literals "Hired" and
  // "PreHire Validation Completed"; without this alias the stepper's
  // findIndex returns -1 and shows no active stage for those candidates.
  const rawStatus = String(candidate.status ?? '');
  const pipelineStageKey =
    rawStatus === 'Hired'
      ? 'New Hire'
      : rawStatus === 'PreHire Validation Completed'
        ? 'Ready for Hire'
        : rawStatus;
  const currentStageIdx = pipeline.findIndex(s => s.key === pipelineStageKey);

  const isPrehireValidation = candidate.status === 'PreHire Validation';

  const interviewItemsForNotes = mockInterviewNotes.filter(i => i.stage !== 'Recruiter Interview');
  const notesTimelineCount = interviewItemsForNotes.reduce(
    (acc, i) => acc + 1 + (i.avaSummary ? 1 : 0) + (i.avaBriefing ? 1 : 0),
    0,
  ) + mockGeneralNotes.length;
  const notesCommsTotal = notesTimelineCount;

  const tabs = [
    { label: 'Summary', count: 0 },
    { label: 'Interview/Assessments', count: mockInterviewNotes.filter(i => i.stage !== 'Recruiter Interview').length },
    { label: 'Notes / Comms', count: notesCommsTotal },
    { label: 'Documents', count: mockDocuments.filter(d => d.status !== 'Pending').length },
    { label: 'Offers / BGC', count: mockOffers.length },
    { label: 'Audit Trail', count: mockAudit.length },
    ...(isPrehireValidation ? [{ label: 'PreHire Validation', count: 0 }] : []),
  ];

  const docStats = {
    uploaded: mockDocuments.filter(d => d.status === 'Uploaded').length,
    validated: mockDocuments.filter(d => d.status === 'Validated').length,
    rejected: mockDocuments.filter(d => d.status === 'Rejected').length,
    verified: mockDocuments.filter(d => d.status === 'Verified').length,
    pending: mockDocuments.filter(d => d.status === 'Pending').length,
    total: mockDocuments.length,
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

  const headerStyle = { bg: 'var(--background-primary-soft)', text: 'var(--text-primary-hard)', btn: 'var(--icon-primary-main)', btnHoverBg: 'var(--action-primary-hovered)', stepActive: 'var(--background-primary-main)', stepActiveText: 'var(--text-softer)', stepPending: 'var(--background-primary-subtle)', stepPendingText: 'var(--text-primary-main)', connectorDone: 'var(--background-primary-main)', connector: 'var(--border-primary-soft)' };

  const isCandidateRejected = rawStatus.toLowerCase().includes('reject') || rawStatus.toLowerCase().includes('withdraw');

  const renderPipelineProgress = () => (
    <Box sx={{
      display: 'flex',
      alignItems: 'center',
      gap: '0',
      px: 'var(--spacing-16)',
      pb: 'var(--spacing-16)',
      pt: 'var(--spacing-8)',
      overflowX: 'auto',
      '&::-webkit-scrollbar': { display: 'none' },
      scrollbarWidth: 'none',
    }}>
      {pipeline.map((stage, idx) => {
        const isDone = !isCandidateRejected && idx < currentStageIdx;
        const isActive = !isCandidateRejected && idx === currentStageIdx;

        const checkboxColor = isCandidateRejected
          ? headerStyle.stepPendingText
          : isDone
          ? headerStyle.stepActive
          : isActive
          ? headerStyle.text
          : headerStyle.stepPendingText;

        return (
          <React.Fragment key={stage.key}>
            {idx > 0 && (
              <Box sx={{
                flex: '1 1 auto',
                height: 'var(--spacing-2)',
                minWidth: 'var(--spacing-8)',
                background: isDone ? headerStyle.connectorDone : headerStyle.connector,
                mx: 'calc(-1 * var(--spacing-20))',
                zIndex: 0,
                alignSelf: 'flex-start',
                mt: 'calc(var(--spacing-20) - 1px)',
              }} />
            )}
            <Box
              data-testid={`candidate-detail-panel__progress-step-${stage.key.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`}
              sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 'var(--spacing-56)', flexShrink: 0, position: 'relative', zIndex: 1 }}
            >
              {isCandidateRejected ? (
                <Box sx={{
                  width: 'var(--spacing-40)',
                  height: 'var(--spacing-40)',
                  borderRadius: 'var(--border-radius-pill)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: headerStyle.stepPending,
                }}>
                  <Box component="span" sx={iconMask(CancelBorderFilledUrl, 'var(--spacing-20)', headerStyle.stepPendingText)} />
                </Box>
              ) : (
                <IqorCheckbox
                  checked={isDone}
                  disabled
                  sx={{
                    padding: 0,
                    color: checkboxColor,
                    '&.Mui-disabled': { opacity: 1, color: checkboxColor },
                  }}
                />
              )}
              <Typography className={isActive ? 'font-style-6' : 'font-style-5'} sx={{
                mt: 'var(--spacing-4)',
                textAlign: 'center',
                whiteSpace: 'nowrap',
                color: (isDone || isActive) ? headerStyle.text : headerStyle.stepPendingText,
              }}>
                {stage.short}
              </Typography>
            </Box>
          </React.Fragment>
        );
      })}
    </Box>
  );

  const candidateNameParts = (candidate.fullName || '').trim().split(/\s+/).filter(Boolean);
  const derivedFirstName = candidate.firstName || candidateNameParts[0] || '';
  const derivedLastName = candidate.lastName || (candidateNameParts.length > 1 ? candidateNameParts.slice(1).join(' ') : '');

  const applicationStatusRows: Array<{ key: string; label: string; icon: string; badge: string; tone: 'success' | 'warning' | 'info'; detail: string }> = [
    { key: 'documents', label: 'Documents', icon: ArticleBorderFilledUrl, badge: 'Action Needed', tone: 'warning', detail: '3/8 verified · 2 pending · 1 rejected' },
    { key: 'background-check', label: 'Background Check', icon: CheckCircleBorderFilledUrl, badge: 'Passed', tone: 'success', detail: 'BGC-2025-0142 · Sterling · Mar 25, 2025' },
    { key: 'verbal-offer', label: 'Verbal Offer', icon: CreditCardBorderFilledUrl, badge: 'Pending', tone: 'warning', detail: '₱23,500/mo · sent Mar 15, 2025' },
    { key: 'legal-offer', label: 'Legal Offer', icon: CreditCardBorderFilledUrl, badge: 'Accepted', tone: 'success', detail: '₱25,000/mo · sent Mar 20, 2025 · accepted Mar 22, 2025' },
  ];

  const renderSummaryTab = () => (
    <Box sx={{ p: 'var(--spacing-16)', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ pb: 'var(--spacing-16)' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 'var(--spacing-14)' }}>
          <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)'}}>Personal Information</Typography>
          {editingPersonalInfo ? (
            <Box sx={{ display: 'flex', gap: 'var(--spacing-4)' }}>
              <IqorSecondaryButton data-testid="candidate-detail-panel__secondary-btn-1" className="font-style-8" size="small"
                onClick={() => { setEditingPersonalInfo(false); setEditedFields({}); }}
                sx={{ height: 'var(--spacing-28)', border: 'var(--stroke-1) solid var(--border-neutral-soft)', color: 'var(--text-primary-main)', '&:hover': { borderColor: 'var(--background-primary-soft)', background: 'var(--background-neutral-subtle)' } }}>
                Cancel
              </IqorSecondaryButton>
              <IqorPrimaryButton data-testid="candidate-detail-panel__primary-btn-1" className="font-style-8" size="small"
                onClick={() => { setEditingPersonalInfo(false); setEditedFields({}); setSnackbar({ open: true, message: 'Personal information updated', severity: 'success' }); }}
                sx={{ height: 'var(--spacing-28)' }}>
                Save
              </IqorPrimaryButton>
            </Box>
          ) : (
            <IqorPrimaryButton data-testid="candidate-detail-panel__primary-btn-2" className="font-style-8" size="small" startIcon={<Box component="span" sx={iconMask(EditBorderFilledUrl, 'var(--spacing-16)')} />}
              onClick={() => setEditingPersonalInfo(true)}
              sx={{ height: 'var(--spacing-28)', px: 'var(--spacing-14)' }}>
              Edit
            </IqorPrimaryButton>
          )}
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 'var(--spacing-24)' }}>
          {[
            { label: 'First Name', key: 'firstName', value: derivedFirstName },
            { label: 'Last Name', key: 'lastName', value: derivedLastName },
            { label: 'Email Address', key: 'email', value: candidate.email, isLink: true },
            { label: 'Mobile / Personal Phone Number', key: 'phone', value: candidate.phone },
          ].map(f => (
            <Box key={f.label}>
              <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-2)'}}>{f.label}</Typography>
              {editingPersonalInfo ? (
                <TextField data-testid={`candidate-detail-panel__personal-${f.key}-input`} size="small" fullWidth
                  value={editedFields[f.key] !== undefined ? editedFields[f.key] : (f.value || '')}
                  onChange={(e) => setEditedFields({ ...editedFields, [f.key]: e.target.value })}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: 'var(--border-radius-8)' }, '& .MuiOutlinedInput-input': { padding: 'var(--spacing-4) var(--spacing-8)' } }} />
              ) : (f.key === 'email' || f.key === 'phone') && f.value ? (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
                  <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.value}</Typography>
                  <Tooltip data-testid={`candidate-detail-panel__copy-${f.key}-tooltip`} title={`Copy ${f.key === 'email' ? 'email' : 'phone'}`}>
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

      <Divider sx={{ borderColor: 'var(--border-neutral-soft)' }} />

      <Box sx={{ pt: 'var(--spacing-16)' }}>
        <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-14)'}}>Application Information</Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 'var(--spacing-24)' }}>
          {[
            { label: 'Application ID', value: candidate.applicationId },
            { label: 'Candidate ID', value: candidate.candidateId },
            { label: 'Applied Date', value: candidate.appliedDate || candidate.applicationDate },
            { label: 'Location', value: candidate.workLocation || candidate.location },
            { label: 'Job Title', value: candidate.currentJobTitle || candidate.positionApplied || candidate.jobTitle },
            { label: 'Source', value: candidate.source },
            { label: 'Years of Experience', value: candidate.yearsOfExperience },
          ].map(f => (
            <Box key={f.label}>
              <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-2)'}}>{f.label}</Typography>
              <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)'}}>{f.value || ''}</Typography>
            </Box>
          ))}
        </Box>
        <Box
          data-testid="candidate-detail-panel__application-status-rows"
          sx={{ mt: 'var(--spacing-16)', pt: 'var(--spacing-16)', borderTop: 'var(--stroke-1) dashed var(--border-neutral-soft)', display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 'var(--spacing-16)' }}
        >
          {applicationStatusRows.map((row) => (
            <Box key={row.key} data-testid={`candidate-detail-panel__status-row-${row.key}`}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)', mb: 'var(--spacing-2)', flexWrap: 'wrap' }}>
                <Box component="span" sx={iconMask(row.icon, 'var(--spacing-14)', 'var(--icon-neutral-main)')} />
                <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)'}}>{row.label}</Typography>
                <Chip data-testid={`candidate-detail-panel__status-${row.key}-badge`} className="font-style-8" label={row.badge} size="small"
                  sx={{
                    height: 'var(--spacing-24)', borderRadius: 'var(--border-radius-pill)', ml: 'var(--spacing-4)',
                    backgroundColor: row.tone === 'success' ? 'var(--background-success-subtle)' : row.tone === 'warning' ? 'var(--background-warning-subtle)' : 'var(--background-info-subtle)',
                    color: row.tone === 'success' ? 'var(--text-success-main)' : row.tone === 'warning' ? 'var(--text-warning-main)' : 'var(--text-secondary-main)',
                  }}
                />
              </Box>
              <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)', pl: 'var(--spacing-20)'}}>{row.detail}</Typography>
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );

  const renderTimelineItem = (item: { id: string; type: string; title: string; description: string; date: string; author: string; color: string; bgColor: string }, showLine: boolean) => (
    <Box key={item.id} sx={{ display: 'flex', gap: 'var(--spacing-8)', position: 'relative' }}>
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Box sx={{ width: 'var(--spacing-8)', height: 'var(--spacing-8)', borderRadius: 'var(--border-radius-pill)', background: item.color, flexShrink: 0, mt: 'var(--spacing-4)' }} />
        {showLine && <Box sx={{ width: 'var(--spacing-2)', flex: 1, background: 'var(--background-neutral-soft)', mt: 'var(--spacing-4)' }} />}
      </Box>
      <Box sx={{ flex: 1, pb: 'var(--spacing-14)' }}>
        <Box sx={{ background: 'var(--background-paper-main)', borderRadius: 'var(--border-radius-8)', border: 'var(--stroke-1) solid var(--background-neutral-soft)', p: 'var(--spacing-12)' }}>
          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--spacing-8)' }}>
            <Box sx={{ flex: '1 1 0', minWidth: 0 }}>
              <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-4)' }}>{item.title}</Typography>
              {item.description && (
                <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-4)' }}>{item.description}</Typography>
              )}
              <Typography className="font-style-7" sx={{ color: 'var(--text-disabled)', mt: 'var(--spacing-4)' }}>
                {item.date} · {item.author}
              </Typography>
            </Box>
            <Chip data-testid="candidate-detail-panel__chip-3" className="font-style-8" label={item.type} size="small" sx={{ height: 'var(--spacing-24)',
              background: item.bgColor, color: item.color,
              borderRadius: 'var(--border-radius-pill)',
              flexShrink: 0, whiteSpace: 'nowrap',
            }} />
          </Box>
        </Box>
      </Box>
    </Box>
  );

  const getTimelineIcon = (iconType: string, color: string) => {
    switch (iconType) {
      case 'mic': return <Box component="span" sx={iconMask(MicrophoneBorderFilledUrl, 'var(--spacing-14)', color)} />;
      case 'assignment': return <Box component="span" sx={iconMask(TaskBorderFilledUrl, 'var(--spacing-14)', color)} />;
      case 'ava': return <Box component="span" sx={aiIconMask(AIBorderFilledUrl, 'var(--spacing-14)')} />;
      case 'event': return <Box component="span" sx={iconMask(CalendarBorderFilledUrl, 'var(--spacing-14)', color)} />;
      case 'note': return <Box component="span" sx={iconMask(FormBorderFilledUrl, 'var(--spacing-14)', color)} />;
      default: return <Box component="span" sx={iconMask(FormBorderFilledUrl, 'var(--spacing-14)', color)} />;
    }
  };

  const getSkillIcon = (iconType: string) => {
    switch (iconType) {
      case 'star': return <Box component="span" sx={{ ...iconMask(StarFilledUrl, 'var(--spacing-14)', 'var(--icon-warning-main)'), mr: 'var(--spacing-2)' }} />;
      case 'check': return <Box component="span" sx={{ ...iconMask(CheckCircleFilledUrl, 'var(--spacing-14)', 'var(--icon-success-main)'), mr: 'var(--spacing-2)' }} />;
      default: return <Box component="span" sx={{ ...iconMask(CheckCircleFilledUrl, 'var(--spacing-14)', 'var(--icon-success-main)'), mr: 'var(--spacing-2)' }} />;
    }
  };

  const interviewStageLabel = usesInterviewFlow ? 'Manager Interview' : 'Verbal Offer';

  const interviewCompetencies = [
    { name: 'Communication', score: 90 },
    { name: 'BPO Knowledge', score: 85 },
    { name: 'Language Proficiency', score: 92 },
    { name: 'Customer Orientation', score: 80 },
    { name: 'Problem Solving', score: 75 },
    { name: 'Cultural Fit', score: 88 },
  ];

  const knockoutQuestions = [
    { q: 'Willing to work shifting hours?', a: 'Yes — open to any shift' },
    { q: 'Willing to work on-site?', a: 'Yes — commute is manageable' },
    { q: 'Background check consent?', a: 'Confirmed' },
    { q: 'Active criminal record?', a: 'None declared' },
  ];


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

  const getCompBarColor = (score: number) => score >= 85 ? 'var(--background-success-main)' : score >= 70 ? 'var(--action-warning-selected)' : 'var(--background-error-main)';

  const renderInterviewTab = () => {
    const startEditReview = () => { setInterviewReviewDraft(interviewReview); setEditingInterviewReview(true); };
    const cancelEditReview = () => { setEditingInterviewReview(false); };
    const saveReview = () => { setInterviewReview(interviewReviewDraft); setEditingInterviewReview(false); setSnackbar({ open: true, message: 'Interview review saved', severity: 'success' }); };
    const reviewFields: Array<{ key: 'hiringManager' | 'format' | 'date' | 'recruiter'; label: string; testId: string }> = [
      { key: 'hiringManager', label: 'Hiring Manager', testId: 'hiring-manager' },
      { key: 'format', label: 'Format', testId: 'format' },
      { key: 'date', label: 'Date', testId: 'date' },
      { key: 'recruiter', label: 'Recruiter', testId: 'recruiter' },
    ];
    return (
    <Box sx={{ p: 'var(--spacing-16)', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ pb: 'var(--spacing-16)' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)', mb: 'var(--spacing-14)' }}>
          <Box sx={{ flex: 1 }} />
          <IqorPrimaryButton data-testid="candidate-detail-panel__add-assessment-button" className="font-style-8" size="small"
            onClick={() => setAssessmentRows(prev => [...prev, { id: `a${Date.now()}`, assessment: 'N/A', source: 'AI/Automated', score: '', result: 'Pending' }])}
            sx={{ height: 'var(--spacing-32)', px: 'var(--spacing-14)' }}>
            Add Assessment
          </IqorPrimaryButton>
        </Box>
        <DataTable
          testId="candidate-detail-panel__assessment-table"
          data={assessmentRows}
          getRowId={(row) => row.id}
          getRowTestId={(_, idx) => `candidate-detail-panel__assessment-row-${idx}`}
          columns={[
            {
              id: 'assessment',
              label: 'Assessment',
              render: (row, idx) => (
                <FormControl size="small">
                  <Select
                    data-testid={`candidate-detail-panel__assessment-select-${idx}`}
                    value={row.assessment}
                    onChange={(e) => setAssessmentRows(prev => prev.map(r => r.id === row.id ? { ...r, assessment: e.target.value as string } : r))}
                    MenuProps={panelSelectMenuProps}
                    IconComponent={FormSelectIconComponent}
                    sx={{ minWidth: 'var(--spacing-160)' }}
                  >
                    {['Talkscore', 'Typing Test', 'Versant', 'Recruiter Interview', 'N/A'].map((opt, optIdx) => (
                      <MenuItem data-testid={`candidate-detail-panel__assessment-option-${idx}-${optIdx}`} key={opt} value={opt}>{opt}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              ),
            } as DataTableColumn,
            {
              id: 'source',
              label: 'Source',
              render: (row) => (
                <Typography className="font-style-7" sx={{ color: 'var(--text-primary-main)' }}>{row.source}</Typography>
              ),
            } as DataTableColumn,
            {
              id: 'score',
              label: 'Score / Result',
              render: (row) => (
                <Typography className="font-style-7" sx={{ color: 'var(--text-primary-main)' }}>{row.score || '—'}</Typography>
              ),
            } as DataTableColumn,
            {
              id: 'result',
              label: 'Result',
              render: (row, idx) => (
                <Chip
                  data-testid={`candidate-detail-panel__assessment-result-${idx}`}
                  className="font-style-8"
                  label={row.result}
                  size="small"
                  sx={{
                    height: 'var(--spacing-24)',
                    background: row.result === 'Passed' ? 'var(--background-success-subtle)' : 'var(--background-warning-subtle)',
                    color: row.result === 'Passed' ? 'var(--text-success-hard)' : 'var(--text-extended-orange-main)',
                    borderRadius: 'var(--border-radius-pill)',
                  }}
                />
              ),
            } as DataTableColumn,
          ]}
        />
      </Box>

      <Divider sx={{ borderColor: 'var(--border-neutral-soft)' }} />

      <Box sx={{ pt: 'var(--spacing-16)' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)', mb: 'var(--spacing-12)' }}>
          <Box sx={{ flex: 1 }}>
            <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)' }}>Hiring Manager Interview / Review</Typography>
            <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>{interviewReview.date} · 2:00 PM · {interviewReview.format}</Typography>
          </Box>
          <Chip data-testid="candidate-detail-panel__review-status-chip" className="font-style-8" label="Passed" size="small" sx={{
            height: 'var(--spacing-24)',
            borderRadius: 'var(--border-radius-pill)',
            background: 'var(--background-success-subtle)', color: 'var(--text-success-hard)',
          }} />
          {editingInterviewReview ? (
            <Box sx={{ display: 'flex', gap: 'var(--spacing-4)' }}>
              <IconButton data-testid="candidate-detail-panel__review-save-button" size="small" onClick={saveReview} sx={{ p: 'var(--spacing-4)' }}>
                <Box component="span" sx={iconMask(CheckBorderFilledUrl, 'var(--spacing-16)', 'var(--icon-success-main)')} />
              </IconButton>
              <IconButton data-testid="candidate-detail-panel__review-cancel-button" size="small" onClick={cancelEditReview} sx={{ p: 'var(--spacing-4)' }}>
                <Box component="span" sx={iconMask(CloseBorderFilledUrl, 'var(--spacing-16)', 'var(--icon-neutral-main)')} />
              </IconButton>
            </Box>
          ) : (
            <IconButton data-testid="candidate-detail-panel__review-edit-button" size="small" onClick={startEditReview} sx={{ p: 'var(--spacing-4)' }}>
              <Box component="span" sx={iconMask(EditBorderFilledUrl, 'var(--spacing-16)', 'var(--icon-neutral-main)')} />
            </IconButton>
          )}
        </Box>

        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-12)', mb: 'var(--spacing-12)' }}>
          {reviewFields.map((f) => (
            <Box key={f.key}>
              <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-2)' }}>{f.label}</Typography>
              {editingInterviewReview ? (
                f.key === 'format' ? (
                  <FormControl size="small" fullWidth>
                    <Select data-testid={`candidate-detail-panel__review-${f.testId}-select`}
                      value={interviewReviewDraft[f.key]}
                      onChange={(e) => setInterviewReviewDraft(prev => ({ ...prev, [f.key]: e.target.value as string }))}
                      MenuProps={panelSelectMenuProps} IconComponent={FormSelectIconComponent}
                    >
                      {['Phone', 'In-Person', 'Walk-In', 'AI/Automated'].map((opt) => (
                        <MenuItem data-testid={`candidate-detail-panel__review-format-option-${opt}`} key={opt} value={opt}>{opt}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                ) : (
                  <TextField data-testid={`candidate-detail-panel__review-${f.testId}-input`} size="small" fullWidth
                    value={interviewReviewDraft[f.key]}
                    onChange={(e) => setInterviewReviewDraft(prev => ({ ...prev, [f.key]: e.target.value }))}
                  />
                )
              ) : (
                <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)' }}>{interviewReview[f.key]}</Typography>
              )}
            </Box>
          ))}
        </Box>

        <Box>
          <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-4)' }}>Notes</Typography>
          {editingInterviewReview ? (
            <TextField data-testid="candidate-detail-panel__review-notes-input" size="small" fullWidth multiline rows={3}
              placeholder="Add notes..."
              value={interviewReviewDraft.notes}
              onChange={(e) => setInterviewReviewDraft(prev => ({ ...prev, notes: e.target.value }))}
            />
          ) : (
            <Typography data-testid="candidate-detail-panel__review-notes" className="font-style-7" sx={{ color: interviewReview.notes ? 'var(--text-primary-main)' : 'var(--text-disabled)' }}>
              {interviewReview.notes || 'No notes added yet.'}
            </Typography>
          )}
        </Box>
      </Box>
    </Box>
    );
  };

  const renderNotesTab = () => {
    const noteTimelineItems: Array<{
      id: string;
      iconType: string;
      iconBg: string;
      iconColor: string;
      iconBorder?: string;
      title: string;
      content: string;
      date: string;
      author: string;
      tag: string;
      tagColor: string;
      tagBg: string;
      isAva?: boolean;
      isSmallDot?: boolean;
      extraContent?: React.ReactNode;
    }> = [];

    const filteredInterviewNotes = mockInterviewNotes.filter(i => i.stage !== 'Recruiter Interview');
    filteredInterviewNotes.forEach(interview => {
      noteTimelineItems.push({
        id: `${interview.id}-header`,
        iconType: interview.stage === 'Recruiter Interview' ? 'mic' : 'assignment',
        iconBg: 'var(--background-warning-soft)',
        iconColor: 'var(--text-extended-orange-hard)',
        title: interview.stage,
        content: interview.status === 'Passed' && interview.assessment ? interview.assessment : interview.scheduledInfo || '',
        date: `${interview.date} · ${interview.time}`,
        author: interview.author,
        tag: interview.status,
        tagColor: interview.status === 'Passed' ? 'var(--text-extended-teal-main)' : 'var(--text-warning-main)',
        tagBg: interview.status === 'Passed' ? 'var(--background-extended-teal-soft)' : 'var(--background-warning-soft)',
        extraContent: interview.status === 'Passed' && interview.rating > 0 ? (
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: '0', mt: 'var(--spacing-8)', mb: 'var(--spacing-8)' }}>
              {[1, 2, 3, 4, 5].map(s => (
                s <= interview.rating
                  ? <Box key={s} component="span" sx={iconMask(StarFilledUrl, 'var(--spacing-16)', 'var(--icon-warning-main)')} />
                  : <Box key={s} component="span" sx={iconMask(StarBorderFilledUrl, 'var(--spacing-16)', 'var(--border-neutral-soft)')} />
              ))}
              <Typography className="font-style-8" sx={{ color: 'var(--text-neutral-main)', ml: 'var(--spacing-4)' }}>{interview.rating}/5</Typography>
            </Box>
            {interview.skills.length > 0 && (
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-4)' }}>
                {interview.skills.map(skill => (
                  <Box key={skill.label} sx={{ background: 'var(--background-paper-subtle)', borderRadius: 'var(--border-radius-8)', border: 'var(--stroke-1) solid var(--background-neutral-soft)', p: 'var(--spacing-8) var(--spacing-12)' }}>
                    <Typography className="font-style-5" sx={{ color: 'var(--text-disabled)' }}>{skill.label}</Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', mt: 'var(--spacing-2)' }}>
                      {getSkillIcon(skill.iconType)}
                      <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)' }}>{skill.value}</Typography>
                    </Box>
                  </Box>
                ))}
              </Box>
            )}
          </Box>
        ) : undefined,
      });

      if (interview.avaSummary) {
        noteTimelineItems.push({
          id: `${interview.id}-ava-summary`,
          iconType: 'ava',
          iconBg: 'linear-gradient(135deg, var(--background-extended-blue-subtle) 0%, var(--background-extended-red-subtle) 100%)',
          iconColor: 'var(--icon-extended-blue-main)',
          iconBorder: 'var(--stroke-2) solid var(--border-extended-blue-soft)',
          title: interview.avaSummary.title,
          content: interview.avaSummary.content,
          date: interview.avaSummary.date,
          author: 'Auto-generated by Ava',
          tag: 'AI Summary',
          tagColor: 'var(--text-extended-blue-main)',
          tagBg: 'linear-gradient(135deg, var(--background-extended-blue-subtle) 0%, var(--background-extended-red-subtle) 100%)',
          isAva: true,
        });
      }

      if (interview.avaBriefing) {
        noteTimelineItems.push({
          id: `${interview.id}-ava-briefing`,
          iconType: 'ava',
          iconBg: 'linear-gradient(135deg, var(--background-extended-blue-subtle) 0%, var(--background-extended-red-subtle) 100%)',
          iconColor: 'var(--icon-extended-blue-main)',
          iconBorder: 'var(--stroke-2) solid var(--border-extended-blue-soft)',
          title: interview.avaBriefing.title,
          content: interview.avaBriefing.content,
          date: interview.avaBriefing.date,
          author: 'Auto-generated by Ava',
          tag: 'AI Briefing',
          tagColor: 'var(--text-extended-blue-main)',
          tagBg: 'linear-gradient(135deg, var(--background-extended-blue-subtle) 0%, var(--background-extended-red-subtle) 100%)',
          isAva: true,
        });
      }
    });

    mockGeneralNotes.forEach(note => {
      noteTimelineItems.push({
        id: note.id,
        iconType: 'note',
        iconBg: note.color,
        iconColor: 'var(--background-paper-main)',
        title: note.title,
        content: note.description,
        date: note.date,
        author: note.author,
        tag: note.type,
        tagColor: note.color,
        tagBg: note.bgColor,
        isSmallDot: true,
      });
    });

    const commTimelineItems: typeof noteTimelineItems = mockComms.map(comm => ({
      id: `comm-${comm.id}`,
      iconType: 'note',
      iconBg: comm.color,
      iconColor: 'var(--background-paper-main)',
      title: comm.title,
      content: comm.description,
      date: comm.date,
      author: comm.author,
      tag: comm.type,
      tagColor: comm.color,
      tagBg: comm.bgColor,
      isSmallDot: true,
    }));

    const mergedItems = noteTimelineItems;

    const getDateKey = (d: string) => (d.split('·')[0] || d).trim();
    const parseDateForSort = (d: string) => {
      const t = Date.parse(getDateKey(d));
      return Number.isNaN(t) ? 0 : t;
    };
    const sortedItems = [...mergedItems].sort((a, b) => parseDateForSort(b.date) - parseDateForSort(a.date));

    return (
      <Box sx={{ p: 'var(--spacing-16)', display: 'flex', flexDirection: 'column', gap: 'var(--spacing-16)' }}>
        {/* Top buttons row */}
        <Box sx={{ display: 'flex', gap: 'var(--spacing-8)', justifyContent: 'flex-end' }}>
          <IqorPrimaryButton data-testid="candidate-detail-panel__primary-btn-5" size="small" startIcon={<Box component="span" sx={iconMask(FormBorderFilledUrl, 'var(--spacing-16)')} />}
            onClick={() => setNoteDialogOpen(true)}
            sx={{ height: 'var(--spacing-28)', px: 'var(--spacing-14)' }}>
            + Add Note
          </IqorPrimaryButton>
          <IqorPrimaryButton data-testid="candidate-detail-panel__primary-btn-6" size="small" startIcon={<Box component="span" sx={iconMask(EmailBorderFilledUrl, 'var(--spacing-16)')} />}
            onClick={() => setEmailDialogOpen(true)}
            sx={{ height: 'var(--spacing-28)', px: 'var(--spacing-14)' }}>
            Send
          </IqorPrimaryButton>
        </Box>

        {/* Notes section */}
        <Box>
          <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-12)' }}>
            Notes
          </Typography>
          {sortedItems.length === 0 && (
            <Typography className="font-style-7" sx={{ color: 'var(--text-disabled)', fontStyle: 'italic', py: 'var(--spacing-16)' }}>
              No entries to display.
            </Typography>
          )}
          {sortedItems.map((item) => {
            return (
              <Box key={item.id} sx={{ pb: 'var(--spacing-10)' }}>
                  <Box sx={{
                    background: item.isAva ? 'linear-gradient(135deg, var(--background-extended-blue-subtle) 0%, var(--background-extended-red-subtle) 100%)' : 'var(--background-paper-main)',
                    borderRadius: 'var(--border-radius-8)',
                    border: item.isAva ? 'var(--stroke-1) solid var(--border-extended-blue-soft)' : 'var(--stroke-1) solid var(--border-neutral-soft)',
                    borderLeft: item.isAva ? 'var(--stroke-3) solid var(--border-extended-blue-main)' : 'var(--stroke-1) solid var(--border-neutral-soft)',
                    p: 'var(--spacing-10) var(--spacing-12)',
                  }}>
                    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--spacing-8)' }}>
                      {/* Text column */}
                      <Box sx={{ flex: '1 1 0', minWidth: 0 }}>
                        <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-4)' }}>
                          {item.title}
                        </Typography>
                        {item.content && (
                          <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-4)' }}>
                            {item.content}
                          </Typography>
                        )}
                        {item.extraContent}
                        <Typography className="font-style-7" sx={{ color: 'var(--text-disabled)', mt: 'var(--spacing-4)' }}>
                          {item.date} · {item.author}
                          {item.isAva ? ' · Ava AI' : ''}
                        </Typography>
                      </Box>
                      {/* Chip column */}
                      <Chip data-testid="candidate-detail-panel__chip-8" label={item.tag} size="small"
                        className="font-style-8"
                        sx={{
                          height: 'var(--spacing-24)',
                          background: item.tagBg, color: item.tagColor,
                          borderRadius: 'var(--border-radius-pill)',
                          flexShrink: 0,
                          whiteSpace: 'nowrap',
                        }}
                      />
                    </Box>
                  </Box>
              </Box>
            );
          })}
        </Box>

        {/* Communication History section */}
        <Box>
          <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-12)' }}>
            Communication History
          </Typography>
          {commTimelineItems.length === 0 && (
            <Typography className="font-style-7" sx={{ color: 'var(--text-disabled)', fontStyle: 'italic', py: 'var(--spacing-16)' }}>
              No communication entries.
            </Typography>
          )}
          <Box sx={{ display: 'flex', flexDirection: 'column' }}>
            {commTimelineItems.map((item, idx) => {
              const showLine = idx !== commTimelineItems.length - 1;
              return (
                <Box key={item.id} sx={{ display: 'flex', gap: 'var(--spacing-8)', position: 'relative' }}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <Box sx={{
                      width: 'var(--spacing-12)', height: 'var(--spacing-12)', borderRadius: 'var(--border-radius-pill)',
                      background: item.iconBg, flexShrink: 0, mt: 'var(--spacing-12)',
                    }} />
                    {showLine && (
                      <Box sx={{ width: 'var(--spacing-2)', flex: 1, background: 'var(--background-neutral-soft)', mt: 'var(--spacing-4)' }} />
                    )}
                  </Box>
                  <Box sx={{ flex: 1, pb: 'var(--spacing-10)' }}>
                    <Box sx={{
                      background: 'var(--background-paper-main)', borderRadius: 'var(--border-radius-8)',
                      border: 'var(--stroke-1) solid var(--border-neutral-soft)',
                      p: 'var(--spacing-10) var(--spacing-12)',
                    }}>
                      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--spacing-8)' }}>
                        <Box sx={{ flex: '1 1 0', minWidth: 0 }}>
                          <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-4)' }}>
                            {item.title}
                          </Typography>
                          {item.content && (
                            <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-4)' }}>
                              {item.content}
                            </Typography>
                          )}
                          <Typography className="font-style-7" sx={{ color: 'var(--text-disabled)', mt: 'var(--spacing-4)' }}>
                            {item.date} · {item.author}
                          </Typography>
                        </Box>
                        <Chip data-testid="candidate-detail-panel__chip-9" label={item.tag} size="small" className="font-style-8" sx={{
                          height: 'var(--spacing-24)',
                          background: item.tagBg, color: item.tagColor,
                          borderRadius: 'var(--border-radius-pill)',
                          flexShrink: 0, whiteSpace: 'nowrap',
                        }} />
                      </Box>
                    </Box>
                  </Box>
                </Box>
              );
            })}
          </Box>
        </Box>
      </Box>
    );
  };

  const renderDocumentsTab = () => (
    <Box sx={{ p: 'var(--spacing-16)', display: 'flex', flexDirection: 'column', gap: 'var(--spacing-14)' }}>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
        <Box sx={{ display: 'flex', gap: 'var(--spacing-8)' }}>
          <IqorSecondaryButton data-testid="candidate-detail-panel__secondary-btn-7" size="small" startIcon={<Box
            component="span"
            sx={{
              display: 'inline-block',
              width: "var(--spacing-14)",
              height: "var(--spacing-14)",
              minWidth: "var(--spacing-14)",
              minHeight: "var(--spacing-14)",
              flexShrink: 0,
              backgroundColor: 'currentColor',
              mask: `url("${DownloadBorderFilledUrl}") no-repeat center`,
              maskSize: 'contain',
              WebkitMask: `url("${DownloadBorderFilledUrl}") no-repeat center`,
              WebkitMaskSize: 'contain',
            }}
          />}
            onClick={handleDownloadAllDocuments}
            sx={{ height: 'var(--spacing-28)', px: 'var(--spacing-14)', border: 'var(--stroke-1) solid var(--background-primary-main)', color: 'var(--text-primary-main)', '&:hover': { borderColor: 'var(--background-primary-main)', background: 'var(--background-neutral-subtle)' } }}>
            Download All (ZIP)
          </IqorSecondaryButton>
          <IqorPrimaryButton data-testid="candidate-detail-panel__primary-btn-7" size="small" startIcon={<Box component="span" sx={iconMask(UploadBorderFilledUrl, 'var(--spacing-16)')} />}
            onClick={() => setUploadDocsDialogOpen(true)}
            sx={{ height: 'var(--spacing-28)', px: 'var(--spacing-14)' }}>
            Upload Documents
          </IqorPrimaryButton>
        </Box>
      </Box>

      {(() => {
        const r = 52;
        const circ = 2 * Math.PI * r;
        const total = Math.max(docStats.total, 1);
        const pct = Math.round((docStats.total - docStats.pending) / total * 100);
        const segs = [
          { count: docStats.uploaded,  stroke: 'var(--background-secondary-main)',       label: 'Uploaded',      textColor: 'var(--text-secondary-main)',       bg: 'var(--background-info-subtle)'              },
          { count: docStats.validated, stroke: 'var(--background-warning-main)',          label: 'Validated (AI)',textColor: 'var(--text-warning-main)',          bg: 'var(--background-warning-soft)'             },
          { count: docStats.rejected,  stroke: 'var(--background-error-main)',            label: 'Rejected',      textColor: 'var(--text-error-main)',            bg: 'var(--background-error-subtle)'             },
          { count: docStats.verified,  stroke: 'var(--background-extended-violet-main)', label: 'Verified',      textColor: 'var(--text-extended-violet-main)',  bg: 'var(--background-extended-violet-soft)'     },
        ];
        let cumLen = 0;
        return (
          <Box sx={{ display: 'flex', gap: 'var(--spacing-16)', alignItems: 'center' }}>
            {/* Donut chart — bigger */}
            <Box sx={{ flexShrink: 0, position: 'relative', width: 'var(--spacing-160)', height: 'var(--spacing-160)' }}>
              <svg viewBox="0 0 120 120" width="160" height="160" style={{ display: 'block' }}>
                <circle cx="60" cy="60" r={r} fill="none" strokeWidth="14"
                  style={{ stroke: 'var(--background-neutral-soft)' }} />
                {segs.map((seg, i) => {
                  const dashLen = (seg.count / total) * circ;
                  const dashOffset = circ / 4 - cumLen;
                  cumLen += dashLen;
                  if (seg.count === 0) return null;
                  return (
                    <circle key={i} cx="60" cy="60" r={r} fill="none" strokeWidth="14"
                      strokeDasharray={`${dashLen} ${circ - dashLen}`}
                      strokeDashoffset={dashOffset}
                      style={{ stroke: seg.stroke }} />
                  );
                })}
              </svg>
              <Box sx={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <Typography className="font-style-14" sx={{ color: 'var(--text-primary-main)', lineHeight: 1 }}>{pct}%</Typography>
                <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)', mt: 'var(--spacing-2)' }}>Complete</Typography>
              </Box>
            </Box>
            {/* Stat cards — 2 columns */}
            <Box sx={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-8)' }}>
              {segs.map(stat => (
                <Box key={stat.label} sx={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  px: 'var(--spacing-12)', py: 'var(--spacing-10)',
                  borderRadius: 'var(--border-radius-8)', background: stat.bg,
                  gap: 'var(--spacing-8)',
                }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)', minWidth: 0 }}>
                    <Box sx={{ width: 'var(--spacing-10)', height: 'var(--spacing-10)', borderRadius: 'var(--border-radius-pill)', background: stat.stroke, flexShrink: 0 }} />
                    <Typography className="font-style-8" sx={{ color: stat.textColor, lineHeight: 1.3 }}>{stat.label}</Typography>
                  </Box>
                  <Typography className="font-style-10" sx={{ color: stat.textColor, flexShrink: 0 }}>{stat.count}</Typography>
                </Box>
              ))}
            </Box>
          </Box>
        );
      })()}

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-8)' }}>
          {mockDocuments.map(doc => {
            const sc = docStatusColor[doc.status] || { bg: 'var(--background-neutral-soft)', text: 'var(--text-neutral-main)' };
            return (
              <Box key={doc.id} sx={{
                background: 'var(--background-paper-main)', borderRadius: 'var(--border-radius-8)', border: 'var(--stroke-1) solid var(--background-neutral-soft)',
                p: 'var(--spacing-12)', display: 'flex', alignItems: 'center', gap: 'var(--spacing-12)',
              }}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)', mb: 'var(--spacing-4)' }}>
                    <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)' }}>{doc.name}</Typography>
                    {doc.mandatory && (
                      <Typography component="span" className="font-style-14" sx={{ color: 'var(--text-error-main)' }}>*</Typography>
                    )}
                  </Box>
                  {doc.fileName && (
                    <Typography className="font-style-8" sx={{ color: 'var(--text-neutral-main)' }}>
                      File: {doc.fileName} · Uploaded: {doc.uploadedDate}
                    </Typography>
                  )}
                </Box>
                <Box sx={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 'var(--spacing-4)', flexShrink: 0 }}>
                  {doc.status === 'Pending' ? (
                    <IqorSecondaryButton data-testid="candidate-detail-panel__secondary-btn-8" size="small"
                      sx={{ height: 'var(--spacing-24)', px: 'var(--spacing-8)', border: 'var(--stroke-1) solid var(--text-warning-main)', color: 'var(--text-warning-main)', '&:hover': { background: 'var(--background-warning-soft)', borderColor: 'var(--text-warning-main)' } }}>
                      Remind
                    </IqorSecondaryButton>
                  ) : (
                    <>
                      <Box
                        data-testid="candidate-detail-panel__status-badge"
                        title={doc.status}
                        sx={{
                          width: 'var(--spacing-12)',
                          height: 'var(--spacing-12)',
                          borderRadius: 'var(--border-radius-pill)',
                          background: sc.dot,
                          flexShrink: 0,
                        }}
                      />
                      <Box sx={{ display: 'flex', gap: 0 }}>
                        <IconButton data-testid="candidate-detail-panel__icon-button-2" size="small" sx={{ p: 'var(--spacing-4)', '&:hover': { backgroundColor: 'var(--action-primary-hovered)' } }}><Box component="span" sx={iconMask(ViewBorderFilledUrl, 'var(--spacing-20)', 'var(--icon-disabled)')} /></IconButton>
                        <IconButton data-testid="candidate-detail-panel__icon-button-3" size="small" sx={{ p: 'var(--spacing-4)', '&:hover': { backgroundColor: 'var(--action-primary-hovered)' } }}><Box component="span" sx={iconMask(CheckCircleBorderFilledUrl, 'var(--spacing-20)', 'var(--icon-success-main)')} /></IconButton>
                        <IconButton data-testid="candidate-detail-panel__icon-button-4" size="small" sx={{ p: 'var(--spacing-4)', '&:hover': { backgroundColor: 'var(--action-primary-hovered)' } }}><Box component="span" sx={iconMask(CancelBorderFilledUrl, 'var(--spacing-20)', 'var(--icon-error-main)')} /></IconButton>
                      </Box>
                    </>
                  )}
                </Box>
              </Box>
            );
          })}
        </Box>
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
          {pipelineStageKey === 'Offer (Legal)' && (
            <IqorPrimaryButton data-testid="candidate-detail-panel__primary-btn-8" size="small"
              onClick={() => onCreateLegalOffer?.(candidate.id)}
              sx={{ height: 'var(--spacing-28)', px: 'var(--spacing-14)' }}>
              Create Offer
            </IqorPrimaryButton>
          )}
          {pipelineStageKey === 'Verbal Offer' && (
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
      <Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 'var(--spacing-14)' }}>
          <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)' }}>Background Check</Typography>
          <IqorPrimaryButton data-testid="candidate-detail-panel__primary-btn-10" size="small"
            onClick={() => setBgcDialogOpen(true)}
            sx={{ borderRadius: 'var(--border-radius-8)', height: 'var(--spacing-28)', px: 'var(--spacing-14)' }}>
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
    </Box>
  );


  const renderPrehireTab = () => (
    <CandidatePrehirePage candidate={candidate} onBack={() => {}} embedded />
  );

  const renderAuditTab = () => {
    const auditItems = mockAudit.map(item => ({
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
    renderAuditTab,
    ...(isPrehireValidation ? [renderPrehireTab] : []),
  ];

  const candidateInfoBand = (
    <Box sx={{ background: headerStyle.bg, borderRadius: 'var(--border-radius-10)', overflow: 'hidden' }}>
      {/* Simple candidate identity header */}
      <Box
        data-testid="candidate-detail-panel__info-header"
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
              className="font-style-14"
              data-testid="candidate-detail-panel__header-name"
              sx={{ color: headerStyle.text, fontWeight: 700, lineHeight: 1.3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
            >
              {candidate.fullName}
            </Typography>
            {rawStatus && (
              <Box
                data-testid="candidate-detail-panel__status-chip"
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
                data-testid="candidate-detail-panel__header-email"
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
                data-testid="candidate-detail-panel__header-phone"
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
          data-testid="candidate-detail-panel__header-close"
          sx={{
            flexShrink: 0,
            color: headerStyle.btn,
            '&:hover': { backgroundColor: headerStyle.btnHoverBg },
          }}
        >
          <Box component="span" sx={iconMask(CloseBorderFilledUrl, 'var(--spacing-20)', headerStyle.btn)} />
        </IconButton>
      </Box>
      {renderPipelineProgress()}
    </Box>
  );

  const editLayoutTabs = tabs.map((tab, idx) => ({
    label: (
      <span>{tab.label}</span>
    ),
    index: idx,
  }));

  return (
    <EditLayout
      title="Candidate Details"
      onBack={onClose}
      subHeader={hideInfoBand ? undefined : candidateInfoBand}
      tabs={editLayoutTabs}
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
        <Box>
          <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-2)' }}>
            Select Document Types * (You can select multiple)
          </Typography>
          <Select data-testid="candidate-detail-panel__select-2" fullWidth multiple value={selectedDocumentTypes}
            onChange={(e) => setSelectedDocumentTypes(typeof e.target.value === 'string' ? e.target.value.split(',') : e.target.value as string[])}
            displayEmpty
            MenuProps={panelSelectMenuProps} IconComponent={FormSelectIconComponent}
            renderValue={(selected) => {
              if ((selected as string[]).length === 0) {
                return <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>Choose the documents you want to upload</Typography>;
              }
              return (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-2)' }}>
                  {(selected as string[]).map((value) => (
                    <Chip data-testid="candidate-detail-panel__chip-15" key={value} label={value} size="small" className="font-style-8" sx={{ height: 'var(--spacing-24)', backgroundColor: 'var(--background-primary-soft)', color: 'var(--text-primary-hard)', maxWidth: '100%', borderRadius: 'var(--border-radius-pill)' }} />
                  ))}
                </Box>
              );
            }}
            className="font-style-7"
            sx={{ mb: 'var(--spacing-8)', '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--border-neutral-soft)' }, borderRadius: 'var(--border-radius-8)' }}>
            {ALL_DOCUMENTS.map((doc, index) => (
              <MenuItem data-testid="candidate-detail-panel__menu-item-7" key={index} value={doc.name}>
                <IqorCheckbox data-testid="candidate-detail-panel__checkbox-1" checked={selectedDocumentTypes.indexOf(doc.name) > -1} sx={{ color: 'var(--text-disabled)', '&.Mui-checked': { color: 'var(--text-primary-main)' } }} />
                <Typography className="font-style-7">{doc.name}</Typography>
              </MenuItem>
            ))}
          </Select>

          <Box sx={{ mb: 'var(--spacing-8)', p: 'var(--spacing-4)', backgroundColor: 'var(--background-neutral-subtle)', borderRadius: 'var(--border-radius-8)', border: 'var(--stroke-1) solid var(--background-neutral-soft)' }}>
            <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-4)' }}>Add Additional Documents</Typography>
            <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-4)' }}>If the document you need is not in the list above, add it here:</Typography>
            <Box sx={{ display: 'flex', gap: 'var(--spacing-2)', alignItems: 'center' }}>
              <TextField data-testid="candidate-detail-panel__text-field-5" size="small" placeholder="Enter document name..." value={customDocumentName}
                onChange={(e) => setCustomDocumentName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddCustomDocument(); } }}
                sx={{ flex: 1, '& .MuiOutlinedInput-root': { borderRadius: 'var(--border-radius-8)', '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--border-neutral-soft)' } } }} />
              <IqorSecondaryButton data-testid="candidate-detail-panel__secondary-btn-13" onClick={handleAddCustomDocument} disabled={!customDocumentName.trim()}
                sx={{ padding: 'var(--spacing-2) var(--spacing-4)', borderRadius: 'var(--border-radius-8)', border: 'var(--stroke-1) solid var(--text-primary-main)', color: 'var(--text-primary-main)', whiteSpace: 'nowrap', '&:hover': { backgroundColor: 'var(--background-primary-subtle)', borderColor: 'var(--text-primary-hard)' }, '&:disabled': { borderColor: 'var(--text-neutral-soft)', color: 'var(--text-disabled)' } }}>
                + Add
              </IqorSecondaryButton>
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

          <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-4)' }}>Required Documents Checklist</Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-4)', maxHeight: 'var(--spacing-384)', overflowY: 'auto', pr: 'var(--spacing-2)' }}>
            {ALL_DOCUMENTS.map((doc, index) => (
              <FormControlLabel data-testid="candidate-detail-panel__form-control-label-1" key={index} control={<IqorCheckbox data-testid="candidate-detail-panel__checkbox-2" disabled sx={{ color: 'var(--text-neutral-soft)', '&.Mui-disabled': { color: 'var(--text-neutral-soft)' } }} />}
                label={<Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>{doc.name}</Typography>}
                sx={{ margin: 0, alignItems: 'flex-start' }} />
            ))}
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
            {/* canonical-button-exception: BGC actions use blue accent to distinguish from candidate stage actions. */}
            <IqorPrimaryButton data-testid="candidate-detail-panel__primary-btn-15" onClick={handleAddBGCDocument}
              sx={{ color: 'var(--text-softer)', backgroundColor: 'var(--background-secondary-main)', borderRadius: 'var(--border-radius-8)', padding: 'var(--spacing-2) var(--spacing-4)', '&:hover': { backgroundColor: 'var(--background-secondary-hard)' } }}>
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
                  <Tooltip data-testid="candidate-detail-panel__tooltip-4" title={teamsLinkCopied ? 'Copied!' : 'Copy link'}>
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
              {pipeline.map(stage => (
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
}

export function CandidateInfoBar({ candidate, pipelineMode, onClose }: CandidateInfoBarProps) {
  const usesInterviewFlow = pipelineMode === 'Exempt' || pipelineMode === 'Confidential';
  const pipeline = usesInterviewFlow ? EXEMPT_PIPELINE : AGENT_PIPELINE;

  const rawStatus = String(candidate.status ?? '');
  const pipelineStageKey =
    rawStatus === 'Hired'
      ? 'New Hire'
      : rawStatus === 'PreHire Validation Completed'
        ? 'Ready for Hire'
        : rawStatus;
  const currentStageIdx = pipeline.findIndex(s => s.key === pipelineStageKey);
  const isCandidateRejected =
    rawStatus.toLowerCase().includes('reject') || rawStatus.toLowerCase().includes('withdraw');

  const headerStyle = { bg: 'var(--background-primary-soft)', text: 'var(--text-primary-hard)', btn: 'var(--icon-primary-main)', btnHoverBg: 'var(--action-primary-hovered)', stepActive: 'var(--background-primary-main)', stepActiveText: 'var(--text-softer)', stepPending: 'var(--background-primary-subtle)', stepPendingText: 'var(--text-primary-main)', connectorDone: 'var(--background-primary-main)', connector: 'var(--border-primary-soft)' };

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
              className="font-style-14"
              data-testid="candidate-info-bar__name"
              sx={{ color: headerStyle.text, fontWeight: 700, lineHeight: 1.3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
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
      {/* Checkbox progress strip */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: '0',
          px: 'var(--spacing-16)',
          pb: 'var(--spacing-16)',
          pt: 'var(--spacing-8)',
          overflowX: 'auto',
          '&::-webkit-scrollbar': { display: 'none' },
          scrollbarWidth: 'none',
        }}
      >
        {pipeline.map((stage, idx) => {
          const isDone = !isCandidateRejected && idx < currentStageIdx;
          const isActive = !isCandidateRejected && idx === currentStageIdx;
          const checkboxColor = isCandidateRejected
            ? headerStyle.stepPendingText
            : isDone
            ? headerStyle.stepActive
            : isActive
            ? headerStyle.text
            : headerStyle.stepPendingText;

          return (
            <React.Fragment key={stage.key}>
              {idx > 0 && (
                <Box
                  sx={{
                    flex: '1 1 auto',
                    height: 'var(--spacing-2)',
                    minWidth: 'var(--spacing-8)',
                    background: isDone ? headerStyle.connectorDone : headerStyle.connector,
                    mx: 'calc(-1 * var(--spacing-20))',
                    zIndex: 0,
                    alignSelf: 'flex-start',
                    mt: 'calc(var(--spacing-20) - 1px)',
                  }}
                />
              )}
              <Box
                data-testid={`candidate-info-bar__progress-step-${stage.key.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`}
                sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 'var(--spacing-56)', flexShrink: 0, position: 'relative', zIndex: 1 }}
              >
                {isCandidateRejected ? (
                  <Box
                    sx={{
                      width: 'var(--spacing-40)',
                      height: 'var(--spacing-40)',
                      borderRadius: 'var(--border-radius-pill)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: headerStyle.stepPending,
                    }}
                  >
                    <Box component="span" sx={iconMask(CancelBorderFilledUrl, 'var(--spacing-20)', headerStyle.stepPendingText)} />
                  </Box>
                ) : (
                  <IqorCheckbox
                    checked={isDone}
                    disabled
                    sx={{
                      padding: 0,
                      color: checkboxColor,
                      '&.Mui-disabled': { opacity: 1, color: checkboxColor },
                    }}
                  />
                )}
                <Typography
                  className={isActive ? 'font-style-6' : 'font-style-5'}
                  sx={{
                    mt: 'var(--spacing-4)',
                    textAlign: 'center',
                    whiteSpace: 'nowrap',
                    color: (isDone || isActive) ? headerStyle.text : headerStyle.stepPendingText,
                  }}
                >
                  {stage.short}
                </Typography>
              </Box>
            </React.Fragment>
          );
        })}
      </Box>
    </Box>
  );
}
