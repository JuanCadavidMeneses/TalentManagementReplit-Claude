import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Typography,
  TextField,
  InputAdornment,
  IconButton,
  Tooltip,
  Menu,
  MenuItem,
  Chip,
  Divider,
  Snackbar,
  Alert,
  TablePagination,
  CircularProgress,
  Popover,
  Drawer,
  Badge,
} from '@mui/material';
import { IqorModal, IqorPrimaryButton, IqorSecondaryButton, IqorDangerButton, IqorSuccessButton } from '@/components/iqorDialog';
import FilterListFilledUrl from '@/assets/icons/FilterListFilled.svg?url';
import ChevronRightBorderFilledUrl from '@/assets/icons/ChevronRightBorderFilled.svg?url';
import { DataTable, DataTableColumn } from '../../../components/DataTable';
import { RequisitionsFilterWidget, applyRequisitionsFilters, countActiveFilters, createDefaultFilters } from '../../../components/RequisitionsFilterWidget';
import type { RequisitionsFilterValues } from '../../../components/RequisitionsFilterWidget';
import { RequisitionDetailView } from './RequisitionDetail';
import { buildShareApplyLink, isJobPostingExpired } from './requisitionConstants';
import { ApprovalsDetailModal } from './ApprovalsDetailModal';
import { CURRENT_USER, getCurrentUserFullName, isCurrentUserApprover, currentUserCanDecide } from '@/lib/currentUser';
import { CloseRequisitionModal } from './CloseRequisitionModal';
import { AssignCandidateView } from './AssignCandidate';
import { JobDetailsModal } from './JobDetailsModal';
import NewRequisitionPage from './NewRequisitionPage';

import { EditLayout } from '../../../components/layout/EditLayout';
import { RequisitionTypologyHeader } from '../../../components/layout/RequisitionTypologyHeader';
import type { RequisitionTypology } from '../../../components/layout/RequisitionTypologyHeader';
import { JobPostingList } from './JobPostingList';
import { formFieldSx, FormFieldLabel } from '@/styles/shared';
import AddEmployeeBorderFilledUrl from '@/assets/icons/AddEmployeeBorderFilled.svg?url';
import NewBorderFilledUrl from '@/assets/icons/NewBorderFilled.svg?url';
import AdminBorderFilledUrl from '@/assets/icons/AdminBorderFilled.svg?url';
import RequisitionConfidentialBorderFilledUrl from '@/assets/icons/RequisitionConfidentialBorderFilled.svg?url';
import DirectReportsBorderFilledUrl from '@/assets/icons/DirectReportsBorderFilled.svg?url';
import RequisitionContingentBorderFilledUrl from '@/assets/icons/RequisitionContingentBorderFilled.svg?url';
import RequisitionExemptSalariedBorderFilledUrl from '@/assets/icons/RequisitionExemptSalariedBorderFilled.svg?url';
import RequisitionAgentHourlyBorderFilledUrl from '@/assets/icons/RequisitionAgentHourlyBorderFilled.svg?url';
import AnnouncementsBorderFilledUrl from '@/assets/icons/AnnouncementsBorderFilled.svg?url';
import ApprovalBorderFilledUrl from '@/assets/icons/ApprovalBorderFilled.svg?url';
import CancelBorderFilledUrl from '@/assets/icons/CancelBorderFilled.svg?url';
import CloseRequisitionBorderFilledUrl from '@/assets/icons/CloseRequisitionBorderFilled.svg?url';
import CancelBoxBorderFilledUrl from '@/assets/icons/CancelBoxBorderfilled.svg?url';
import CancelRequisitionBorderFilledUrl from '@/assets/icons/CancelRequisitionBorderFilled.svg?url';
import CopyBorderFilledUrl from '@/assets/icons/CopyBorderFilled.svg?url';
import CheckBorderFilledUrl from '@/assets/icons/CheckBorderFilled.svg?url';
import CheckCircleBorderFilledUrl from '@/assets/icons/CheckCircleBorderFilled.svg?url';
import CheckCircleFilledUrl from '@/assets/icons/CheckCircleFilled.svg?url';
import CloseBorderFilledUrl from '@/assets/icons/CloseBorderFilled.svg?url';
import PreviewBorderFilledUrl from '@/assets/icons/PreviewBorderFilled.svg?url';
import JobPostingBorderFilledUrl from '@/assets/icons/JobPostingBorderFilled.svg?url';
import EditBorderFilledUrl from '@/assets/icons/EditBorderFilled.svg?url';
import EmailBorderFilledUrl from '@/assets/icons/EmailBorderFilled.svg?url';
import LinkBorderFilledUrl from '@/assets/icons/LinkBorderFilled.svg?url';
import LockBorderFilledUrl from '@/assets/icons/LockBorderFilled.svg?url';
import RecruitingBorderFilledUrl from '@/assets/icons/RecruitingBorderFilled.svg?url';
import JobRequestionBorderFilledUrl from '@/assets/icons/JobRequestionBorderFilled.svg?url';
import SearchBorderFilledUrl from '@/assets/icons/SearchBorderFilled.svg?url';
import DownloadBorderFilledUrl from '@/assets/icons/DownloadBorderFilled.svg?url';
import JobDescriptionsLibraryUrl from '@/assets/icons/JobDescriptionsLibrary.svg?url';
import { JobLibraryDialog } from './JobLibraryDialog';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import CloseIcon from '@mui/icons-material/Close';
import AddIcon from '@mui/icons-material/Add';
import DirectorySearchBorderFilledUrl from '@/assets/icons/DirectorySearchBorderFilled.svg?url';
import { exportRequisitionsToCSV } from '@/utils/requisitionExport';
import SwapHorizontalBorderFilledUrl from '@/assets/icons/SwapHorizontalBorderFilled.svg?url';
import WarningBorderFilledUrl from '@/assets/icons/WarningBorderFilled.svg?url';

const iconMap: Record<string, string> = {
  AddEmployeeBorderFilled: AddEmployeeBorderFilledUrl,
  AdminBorderFilled: AdminBorderFilledUrl,
  RequisitionConfidentialBorderFilled: RequisitionConfidentialBorderFilledUrl,
  RequisitionContingentBorderFilled: RequisitionContingentBorderFilledUrl,
  RequisitionExemptSalariedBorderFilled: RequisitionExemptSalariedBorderFilledUrl,
  RequisitionAgentHourlyBorderFilled: RequisitionAgentHourlyBorderFilledUrl,
  AnnouncementsBorderFilled: AnnouncementsBorderFilledUrl,
  ApprovalBorderFilled: ApprovalBorderFilledUrl,
  CancelBorderFilled: CancelBorderFilledUrl,
  CheckBorderFilled: CheckBorderFilledUrl,
  CheckCircleBorderFilled: CheckCircleBorderFilledUrl,
  CheckCircleFilled: CheckCircleFilledUrl,
  CloseBorderFilled: CloseBorderFilledUrl,
  PreviewBorderFilled: PreviewBorderFilledUrl,
  EditBorderFilled: EditBorderFilledUrl,
  EmailBorderFilled: EmailBorderFilledUrl,
  LinkBorderFilled: LinkBorderFilledUrl,
  LockBorderFilled: LockBorderFilledUrl,
  RecruitingBorderFilled: RecruitingBorderFilledUrl,
  JobRequestionBorderFilled: JobRequestionBorderFilledUrl,
  DirectReportsBorderFilled: DirectReportsBorderFilledUrl,
  SearchBorderFilled: SearchBorderFilledUrl,
  DownloadBorderFilled: DownloadBorderFilledUrl,
  SettingsBorderFilled: "",
  SwapHorizontalBorderFilled: SwapHorizontalBorderFilledUrl,
  WarningBorderFilled: WarningBorderFilledUrl,
};


const statusBadge: Record<string, { bg: string; text: string }> = {
  Cancelled: { bg: 'var(--background-neutral-soft)', text: 'var(--text-neutral-main)' },
  Closed: { bg: 'var(--background-extended-blue-soft)', text: 'var(--text-extended-blue-hard)' },
  Rejected: { bg: 'var(--background-extended-red-soft)', text: 'var(--text-extended-red-hard)' },
  Open: { bg: 'var(--background-extended-green-soft)', text: 'var(--text-extended-green-hard)' },
  'Pending Approval': { bg: 'var(--background-extended-yellow-soft)', text: 'var(--text-extended-yellow-hard)' },
};

const defaultStatusBadge = { bg: 'var(--background-neutral-soft)', text: 'var(--text-neutral-main)' };

const stripWorkModePrefix = (location: string): string => {
  const stripped = location.replace(/^\s*(Onsite|Hybrid|WAH)\s*([-–—]\s*|\s+)/i, '').trim();
  return stripped || location;
};

const CLIENT_ACRONYMS = new Set(['AT&T', 'DTV', 'ESP', 'TV', 'US', 'UK']);
const formatClientName = (raw: string | null | undefined): string => {
  if (!raw) return '—';
  return raw
    .trim()
    .split(/\s+/)
    .map((word) =>
      word
        .split('-')
        .map((part) => {
          const upper = part.toUpperCase();
          if (CLIENT_ACRONYMS.has(upper)) return upper;
          if (!part) return part;
          return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
        })
        .join('-'),
    )
    .join(' ');
};

interface Requisition {
  id: string;
  requisitionId: string;
  client: string;
  jobTitle: string;
  hiringManager: string;
  requisitionOwner: string;
  location: string;
  numberOfOpenings: string;
  candidates: string;
  hired: string;
  posting: string;
  postingStatus: string;
  status: string;
  createdAt: string;
  
  positionType?: string;
  requisitionType?: string;
  employeeClass?: string;
  laborCategory?: string;
  legalEntity?: string;
  vertical?: string;
  profitCenter?: string;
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
  minimumSalary?: string;
  midPointSalary?: string;
  maximumSalary?: string;
  
  workLocation?: string;
  hiringManagerTeam?: string;
  recruitingTeam?: string;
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
  
  comments?: any[];
  approvals?: any[];
  jobPostingHeader?: string;
  jobPostingDescription?: string;
  jobPostingContent?: string;
  requisitionCategory?: string;
  isConfidential?: boolean;
  confidentialLevel?: string;
  confidentialLink?: string;
  confidentialLinkId?: string;
  priority?: string;
  notes?: string;
  description?: string;
  slaTarget?: string;
  fte?: string;
  rejectedWithdrew?: string;
  jobPostingLinkId?: string;
  jobPostingIsRemote?: boolean;
  hasBothPostingTypes?: boolean;
  postingStatusLabels?: string[];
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
  department?: string;
  targetStartDate?: string;
  salaryRangeMin?: string;
  salaryRangeMax?: string;
}

interface FoundationObject {
  id: string | number;
  objectType: string;
  code: string;
  name: string;
  parentCode?: string | null;
  metadata?: Record<string, unknown> | null;
}

/**
 * Resolve the client name for a requisition by looking up the
 * profit_center foundation object's metadata.clientName / clientCode.
 * Falls back to req.client when the profit center can't be resolved.
 */
function resolveRequisitionClient(
  req: { profitCenter?: string | null; client?: string | null },
  foundationObjects: FoundationObject[],
): { code: string; name: string } {
  const pcCode = (req.profitCenter || '').trim();
  if (pcCode) {
    const pc = foundationObjects.find(
      (f) => f.objectType === 'profit_center' && f.code === pcCode,
    );
    const meta = (pc?.metadata ?? {}) as Record<string, unknown>;
    const clientCode = typeof meta.clientCode === 'string' ? meta.clientCode : '';
    const clientName = typeof meta.clientName === 'string' ? meta.clientName : '';
    if (clientName || clientCode) {
      return { code: clientCode, name: clientName || clientCode };
    }
  }
  const fallback = String(req.client ?? '');
  return { code: fallback, name: fallback };
}

interface RequisitionsProps {
  onNavigateToTalentPipeline?: (requisitionId: string) => void;
  refreshTrigger?: number;
  initialRequisitionId?: string | null;
  onInitialRequisitionConsumed?: () => void;
}

type TypeFilter = 'none' | 'agent' | 'exempt' | 'contingent' | 'confidential';

export default function Requisitions({ onNavigateToTalentPipeline, refreshTrigger, initialRequisitionId, onInitialRequisitionConsumed }: RequisitionsProps) {
  const [requisitions, setRequisitions] = useState<Requisition[]>([]);
  const [widgetFilters, setWidgetFilters] = useState<RequisitionsFilterValues>(createDefaultFilters());
  const [filterPanelAnchorEl, setFilterPanelAnchorEl] = useState<HTMLElement | null>(null);
  const filterPanelOpen = Boolean(filterPanelAnchorEl);
  const [openFilterActive, setOpenFilterActive] = useState(false);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('none');
  const [quickSearch, setQuickSearch] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [sortBy, setSortBy] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [selectedRequisition, setSelectedRequisition] = useState<Requisition | null>(null);
  const [actionsAnchor, setActionsAnchor] = useState<{element: HTMLElement; requisition: Requisition} | null>(null);
  const [actionsMenuOpen, setActionsMenuOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const submitRef = useRef<(() => void) | null>(null);
  const candidateSubmitRef = useRef<(() => void) | null>(null);
  const [candidateFooterSlot, setCandidateFooterSlot] = useState<React.ReactNode>(null);
  const [confCandidateFooterSlot, setConfCandidateFooterSlot] = useState<React.ReactNode>(null);
  const [approvalsModalOpen, setApprovalsModalOpen] = useState(false);
  const [jobPostingListOpen, setJobPostingListOpen] = useState(false);
  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [assignCandidateViewOpen, setAssignCandidateViewOpen] = useState(false);
  const [assignCandidateFromList, setAssignCandidateFromList] = useState(false);
  const [jobDetailsModalOpen, setJobDetailsModalOpen] = useState(false);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [openedFromReqId, setOpenedFromReqId] = useState(false);
  const [isCloning, setIsCloning] = useState(false);
  const [cloneSourceRequisitionId, setCloneSourceRequisitionId] = useState<string | null>(null);
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [shareLink, setShareLink] = useState('');
  const [shareCopied, setShareCopied] = useState(false);
  const [shareExpired, setShareExpired] = useState(false);
  const [candidateCounts, setCandidateCounts] = useState<Record<string, number>>({});
  const [hiredCounts, setHiredCounts] = useState<Record<string, number>>({});
  const [foundationObjects, setFoundationObjects] = useState<FoundationObject[]>([]);
  const [candidatesByReq, setCandidatesByReq] = useState<Record<string, any[]>>({});
  const [confCandidatesByReq, setConfCandidatesByReq] = useState<Record<string, any[]>>({});

  const [confCandidateCounts, setConfCandidateCounts] = useState<Record<string, number>>({});
  const [candidateCountsLoaded, setCandidateCountsLoaded] = useState(false);
  const [confCandidateCountsLoaded, setConfCandidateCountsLoaded] = useState(false);
  const [showNewReqPage, setShowNewReqPage] = useState(false);
  const [inlinePostingStatus, setInlinePostingStatus] = useState<string[]>([]);
  const [inlineFromDate, setInlineFromDate] = useState<string>('');
  const [inlineToDate, setInlineToDate] = useState<string>('');
  const [draftFilters, setDraftFilters] = useState<RequisitionsFilterValues>(createDefaultFilters());
  const [emptyApplyActive, setEmptyApplyActive] = useState(false);
  const [jobLibraryOpen, setJobLibraryOpen] = useState(false);
  const [createCategory, setCreateCategory] = useState<string | undefined>(undefined);
  const [createIsConfidential, setCreateIsConfidential] = useState(false);
  const [aiPrefillData, setAiPrefillData] = useState<any>(null);
  const [successToast, setSuccessToast] = useState('');
  const [errorToast, setErrorToast] = useState('');
  const [confCandidatesViewOpen, setConfCandidatesViewOpen] = useState(false);
  const [confCandidatesList, setConfCandidatesList] = useState<any[]>([]);
  const [confCandidatesLoading, setConfCandidatesLoading] = useState(false);
  const [confCandidatesSearch, setConfCandidatesSearch] = useState('');
  const [confCandidatesSortBy, setConfCandidatesSortBy] = useState<string>('name');
  const [confCandidatesSortOrder, setConfCandidatesSortOrder] = useState<'asc' | 'desc'>('asc');
  const [confCandidatesPage, setConfCandidatesPage] = useState(0);
  const [confCandidatesRowsPerPage, setConfCandidatesRowsPerPage] = useState(10);
  const [editingConfCandidate, setEditingConfCandidate] = useState<any | null>(null);
  const [candidatesViewMode, setCandidatesViewMode] = useState<'confidential' | 'contingent'>('confidential');
  const [approveModalOpen, setApproveModalOpen] = useState(false);
  const [approveComment, setApproveComment] = useState('');
  const [declineModalOpen, setDeclineModalOpen] = useState(false);
  const [declineReason, setDeclineReason] = useState('');
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [candidateScreenMode, setCandidateScreenMode] = useState<'create' | 'details-read' | 'details-edit'>('create');
  const [confCandidateScreenMode, setConfCandidateScreenMode] = useState<'create' | 'details-read' | 'details-edit'>('details-read');
  const [savedCandidate, setSavedCandidate] = useState<any | null>(null);
  const [discardDialog, setDiscardDialog] = useState<{ open: boolean; onConfirm: (() => void) | null }>({ open: false, onConfirm: null });
  const [assignCandidateDirty, setAssignCandidateDirty] = useState(false);
  const [confCandidateDirty, setConfCandidateDirty] = useState(false);

  const openDiscardDialog = (onConfirm: () => void) => {
    setDiscardDialog({ open: true, onConfirm });
  };
  const closeDiscardDialog = () => setDiscardDialog({ open: false, onConfirm: null });
  const confirmDiscardDialog = () => {
    const fn = discardDialog.onConfirm;
    closeDiscardDialog();
    if (fn) fn();
  };

  useEffect(() => {
    loadRequisitions();
    loadCandidateCounts();
    loadConfCandidateCounts();
    loadFoundationObjects();
  }, []);

  useEffect(() => {
    if (refreshTrigger && refreshTrigger > 0) {
      loadRequisitions();
      loadCandidateCounts();
      loadConfCandidateCounts();
    }
  }, [refreshTrigger]);

  useEffect(() => {
    if (!initialRequisitionId || requisitions.length === 0) return;
    const match = requisitions.find(r => r.requisitionId === initialRequisitionId);
    if (match) {
      setSelectedRequisition(match);
      setIsCreatingNew(false);
      setOpenedFromReqId(true);
      setDetailModalOpen(true);
      onInitialRequisitionConsumed?.();
    }
  }, [initialRequisitionId, requisitions]);

  const resolveRequisitionLocationText = (req: Requisition): string => {
    // Display ONLY the original requisition Work Location (resolved from the
    // work_location foundation object) + Country (resolved from the country
    // foundation object via the work_location's parentCode). Free-text
    // overrides on `req.location` are intentionally ignored.
    const code = (req.workLocation || '').trim();
    if (code) {
      const fo = foundationObjects.find(
        (f) => f.objectType === 'work_location' && f.code === code,
      );
      if (fo?.name) {
        const countryCode = (fo.parentCode || '').trim();
        if (countryCode) {
          const country = foundationObjects.find(
            (f) => f.objectType === 'country' && f.code === countryCode,
          );
          if (country?.name) return `${fo.name}, ${country.name}`;
        }
        return fo.name;
      }
    }
    if (req.location) return stripWorkModePrefix(req.location);
    return '';
  };

  const loadFoundationObjects = async () => {
    try {
      const response = await fetch('/api/foundation-objects');
      if (response.ok) {
        const data = await response.json();
        setFoundationObjects(data);
      }
    } catch (error) {
      console.error('Error loading foundation objects:', error);
    }
  };

  const loadRequisitions = async () => {
    try {
      const response = await fetch('/api/requisitions');
      if (response.ok) {
        const data = await response.json();
        setRequisitions(data);
      }
    } catch (error) {
      console.error('Error loading requisitions:', error);
    }
  };

  const loadCandidateCounts = async () => {
    try {
      const response = await fetch('/api/candidates');
      if (response.ok) {
        const candidates = await response.json();
        const counts: Record<string, number> = {};
        const hired: Record<string, number> = {};
        const byReq: Record<string, any[]> = {};
        candidates.forEach((c: any) => {
          if (c.requisitionId) {
            counts[c.requisitionId] = (counts[c.requisitionId] || 0) + 1;
            if (c.status === 'New Hire') {
              hired[c.requisitionId] = (hired[c.requisitionId] || 0) + 1;
            }
            (byReq[c.requisitionId] ||= []).push(c);
          }
        });
        setCandidateCounts(counts);
        setHiredCounts(hired);
        setCandidatesByReq(byReq);
      }
    } catch (error) {
      console.error('Error loading candidate counts:', error);
    } finally {
      setCandidateCountsLoaded(true);
    }
  };

  const loadConfCandidateCounts = async () => {
    try {
      const response = await fetch('/api/confidential-candidates');
      if (response.ok) {
        const candidates = await response.json();
        const counts: Record<string, number> = {};
        const byReq: Record<string, any[]> = {};
        candidates.forEach((c: any) => {
          if (c.requisitionId) {
            counts[c.requisitionId] = (counts[c.requisitionId] || 0) + 1;
            (byReq[c.requisitionId] ||= []).push(c);
          }
        });
        setConfCandidateCounts(counts);
        setConfCandidatesByReq(byReq);
      }
    } catch (error) {
      console.error('Error loading confidential candidate counts:', error);
    } finally {
      setConfCandidateCountsLoaded(true);
    }
  };

  const handleActionsClick = (event: React.MouseEvent<HTMLElement>, requisition: Requisition) => {
    event.stopPropagation();
    setActionsAnchor({ element: event.currentTarget, requisition });
    setActionsMenuOpen(true);
  };

  const handleActionsClose = () => {
    setActionsMenuOpen(false);
  };

  const fetchCandidatesForView = async (req: Requisition, mode: 'confidential' | 'contingent') => {
    if (mode === 'confidential') {
      const response = await fetch(`/api/confidential-candidates/by-requisition/${req.requisitionId}`);
      return response.ok ? await response.json() : [];
    }
    const response = await fetch(`/api/candidates?requisitionId=${encodeURIComponent(req.requisitionId)}`);
    return response.ok ? await response.json() : [];
  };

  const handleViewConfCandidates = async (reqArg?: Requisition) => {
    const target = reqArg ?? actionsAnchor?.requisition;
    if (target) {
      const req = target;
      const mode: 'confidential' | 'contingent' =
        getReqCategory(req) === 'Confidential' ? 'confidential' : 'contingent';
      setCandidatesViewMode(mode);
      setSelectedRequisition(req);
      setConfCandidatesViewOpen(true);
      setConfCandidatesLoading(true);
      try {
        const data = await fetchCandidatesForView(req, mode);
        setConfCandidatesList(data);
      } catch (error) {
        console.error('Error loading candidates:', error);
      } finally {
        setConfCandidatesLoading(false);
      }
    }
    handleActionsClose();
  };

  const handleViewConfCandidatesRefresh = async () => {
    if (selectedRequisition) {
      try {
        const data = await fetchCandidatesForView(selectedRequisition, candidatesViewMode);
        setConfCandidatesList(data);
      } catch (error) {
        console.error('Error refreshing candidates:', error);
      }
    }
  };


  const handleViewApprovals = () => {
    if (actionsAnchor) {
      setSelectedRequisition(actionsAnchor.requisition);
      setApprovalsModalOpen(true);
    }
    handleActionsClose();
  };

  const handleJobPosting = (reqArg?: Requisition) => {
    const target = reqArg ?? actionsAnchor?.requisition;
    if (target) {
      setSelectedRequisition(target);
      setJobPostingListOpen(true);
    }
    handleActionsClose();
  };

  const handleCloseRequisition = (reqArg?: Requisition) => {
    const target = reqArg ?? actionsAnchor?.requisition;
    if (target) {
      setSelectedRequisition(target);
      setCloseModalOpen(true);
    }
    handleActionsClose();
  };

  const handleAssignCandidate = (reqArg?: Requisition) => {
    const target = reqArg ?? actionsAnchor?.requisition;
    if (target) {
      setSelectedRequisition(target);
      setAssignCandidateFromList(false);
      setAssignCandidateViewOpen(true);
    }
    handleActionsClose();
  };

  const handleCreateJobDetails = () => {
    if (actionsAnchor) {
      setSelectedRequisition(actionsAnchor.requisition);
      setJobDetailsModalOpen(true);
    }
    handleActionsClose();
  };

  const handleApproveRequisition = (req?: Requisition) => {
    const target = req ?? actionsAnchor?.requisition;
    if (target) {
      setSelectedRequisition(target);
      setApproveComment('');
      setApprovalsModalOpen(true);
    }
    handleActionsClose();
  };

  const handleConfirmApprove = async () => {
    if (!selectedRequisition) return;
    try {
      const existingApprovals = Array.isArray(selectedRequisition.approvals)
        ? (selectedRequisition.approvals as any[])
        : [];
      const today = new Date().toISOString().split('T')[0];
      const isPending = (a: any) => {
        const s = String(a?.status || '').toLowerCase();
        const d = String(a?.decision || '').toLowerCase();
        return (s === '' || s === 'pending') && (d === '' || d === 'pending');
      };
      const currentUserIdx = existingApprovals.findIndex(
        (a: any) => isPending(a) && isCurrentUserApprover(a),
      );
      if (currentUserIdx === -1) {
        // The current user is not a pending approver on this requisition —
        // either they already acted or they were never an approver. Never
        // append a second decision (that produced duplicate approval rows).
        setErrorToast('You have already submitted your decision for this requisition.');
        setApproveModalOpen(false);
        setSelectedRequisition(null);
        setApproveComment('');
        return;
      }
      const updatedApprovals: any[] = existingApprovals.map((a: any, i: number) =>
        i === currentUserIdx
          ? {
              ...a,
              approverName: getCurrentUserFullName(),
              approverDomainId: CURRENT_USER.domainId,
              status: 'Approved',
              decision: 'Approved',
              date: today,
              comments: approveComment || '',
            }
          : a,
      );
      const allApproved = updatedApprovals.every(
        (a: any) =>
          String(a?.decision || '').toLowerCase() === 'approved' ||
          String(a?.status || '').toLowerCase() === 'approved',
      );
      const newStatus = allApproved ? 'Open' : 'Pending Approval';
      const response = await fetch(`/api/requisitions/${selectedRequisition.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...selectedRequisition, status: newStatus, approvals: updatedApprovals }),
      });
      if (response.ok) {
        await loadRequisitions();
        setSuccessToast('The Requisition has been approved successfully.');
      } else {
        setErrorToast('Failed to approve requisition');
      }
    } catch (error) {
      console.error('Error approving requisition:', error);
      setErrorToast('Failed to approve requisition');
    }
    setApproveModalOpen(false);
    setSelectedRequisition(null);
    setApproveComment('');
  };

  const handleCloneRequisition = async (req: Requisition) => {
    try {
      const res = await fetch('/api/requisitions');
      const allReqs: Requisition[] = res.ok ? await res.json() : [];
      const SEQ_FALLBACK_START = 56013;
      const pattern = /^\d{5}$/;
      let maxSeq: number | null = null;
      for (const r of allReqs) {
        const id = (r.requisitionId as string) || '';
        if (pattern.test(id)) {
          const seq = parseInt(id, 10);
          if (maxSeq === null || seq > maxSeq) maxSeq = seq;
        }
      }
      const nextRequisitionId = maxSeq === null ? String(SEQ_FALLBACK_START) : String(maxSeq + 1);

      const {
        id: _omitId,
        createdAt: _omitCreatedAt,
        approvals: _omitApprovals,
        confidentialLink: _omitConfLink,
        confidentialLinkId: _omitConfLinkId,
        jobPostingLinkId: _omitJobLinkId,
        ...rest
      }: Requisition & {
        confidentialLink?: string;
        confidentialLinkId?: string;
        jobPostingLinkId?: string;
      } = req;

      const cloneSeed = {
        ...rest,
        requisitionId: nextRequisitionId,
        status: 'Pending Approval',
        approvals: [],
        createdAt: new Date().toISOString().split('T')[0],
      } as unknown as Requisition;

      setSelectedRequisition(cloneSeed);
      setCreateCategory(req.requisitionCategory);
      setCreateIsConfidential(req.isConfidential === true);
      setIsCreatingNew(false);
      setOpenedFromReqId(false);
      setIsCloning(true);
      setCloneSourceRequisitionId(req.requisitionId || null);
      setAiPrefillData(null);
      setDetailModalOpen(true);
    } catch (error) {
      console.error('Error preparing clone requisition:', error);
      setErrorToast('Failed to prepare requisition for cloning');
    }
  };

  const handleSaveClonedRequisition = async (requisition: Partial<Requisition>) => {
    try {
      const {
        id: _omitId,
        confidentialLink: _omitConfLink,
        confidentialLinkId: _omitConfLinkId,
        jobPostingLinkId: _omitJobLinkId,
        ...rest
      } = requisition as Partial<Requisition> & {
        confidentialLink?: string | null;
        confidentialLinkId?: string | null;
        jobPostingLinkId?: string | null;
      };
      const payload = {
        ...rest,
        approvals: [],
        status: rest.status || 'Pending Approval',
      };
      const response = await fetch('/api/requisitions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (response.ok) {
        const created: Requisition = await response.json();
        await loadRequisitions();
        setSuccessToast(`Requisition cloned as ${created.requisitionId}`);
      } else {
        setErrorToast('Failed to clone requisition');
      }
      setDetailModalOpen(false);
      setSelectedRequisition(null);
      setIsCloning(false);
      setCloneSourceRequisitionId(null);
      setIsCreatingNew(false);
      setOpenedFromReqId(false);
      setAiPrefillData(null);
    } catch (error) {
      console.error('Error saving cloned requisition:', error);
      setErrorToast('Failed to clone requisition');
    }
  };

  const handleConfirmDecline = async () => {
    if (!selectedRequisition || !declineReason.trim()) return;
    try {
      const existingApprovals = Array.isArray(selectedRequisition.approvals)
        ? (selectedRequisition.approvals as any[])
        : [];
      const today = new Date().toISOString().split('T')[0];
      const isPending = (a: any) => {
        const s = String(a?.status || '').toLowerCase();
        const d = String(a?.decision || '').toLowerCase();
        return (s === '' || s === 'pending') && (d === '' || d === 'pending');
      };
      const currentUserIdx = existingApprovals.findIndex(
        (a: any) => isPending(a) && isCurrentUserApprover(a),
      );
      if (currentUserIdx === -1) {
        // The current user is not a pending approver — guard against a second
        // decision that would append a duplicate approval row.
        setErrorToast('You have already submitted your decision for this requisition.');
        setDeclineModalOpen(false);
        setSelectedRequisition(null);
        setDeclineReason('');
        return;
      }
      const updatedApprovals: any[] = existingApprovals.map((a: any, i: number) =>
        i === currentUserIdx
          ? {
              ...a,
              approverName: getCurrentUserFullName(),
              approverDomainId: CURRENT_USER.domainId,
              status: 'Rejected',
              decision: 'Rejected',
              date: today,
              comments: declineReason,
            }
          : a,
      );
      const response = await fetch(`/api/requisitions/${selectedRequisition.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...selectedRequisition, status: 'Rejected', approvals: updatedApprovals }),
      });
      if (response.ok) {
        await loadRequisitions();
        setSuccessToast('The Requisition has been rejected successfully.');
      } else {
        setErrorToast('Failed to reject requisition');
      }
    } catch (error) {
      console.error('Error declining requisition:', error);
      setErrorToast('Failed to reject requisition');
    }
    setDeclineModalOpen(false);
    setSelectedRequisition(null);
    setDeclineReason('');
  };

  const handleCancelRequisition = (reqArg?: Requisition) => {
    const target = reqArg ?? actionsAnchor?.requisition;
    if (target) {
      setSelectedRequisition(target);
      setCancelReason('');
      setCancelModalOpen(true);
    }
    handleActionsClose();
  };

  const handleConfirmCancel = async () => {
    if (!selectedRequisition || !cancelReason.trim()) return;
    try {
      const response = await fetch(`/api/requisitions/${selectedRequisition.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...selectedRequisition,
          status: 'Cancelled',
          approvals: [
            ...(selectedRequisition.approvals || []),
            {
              action: 'Cancelled',
              reason: cancelReason.trim(),
              timestamp: new Date().toISOString(),
            },
          ],
        }),
      });
      if (response.ok) {
        await loadRequisitions();
        setSuccessToast('Requisition cancelled');
      } else {
        setErrorToast('Failed to cancel requisition');
      }
    } catch (error) {
      console.error('Error cancelling requisition:', error);
      setErrorToast('Failed to cancel requisition');
    }
    setCancelModalOpen(false);
    setSelectedRequisition(null);
    setCancelReason('');
  };

  const AVAILABLE_APPROVERS = [
    { id: 'apr-1', name: 'Sarah Johnson', role: 'HR Manager', department: 'Human Resources' },
    { id: 'apr-2', name: 'Michael Chen', role: 'Department Head', department: 'Operations' },
    { id: 'apr-3', name: 'Nicole Rivera', role: 'VP Talent Acquisition', department: 'Human Resources' },
    { id: 'apr-4', name: 'David Park', role: 'Director of Operations', department: 'Operations' },
    { id: 'apr-5', name: 'Amanda Torres', role: 'Sr. HR Business Partner', department: 'Human Resources' },
    { id: 'apr-6', name: 'Robert Williams', role: 'Finance Director', department: 'Finance' },
  ];

  const handleSaveRequisition = async (requisition: Partial<Requisition>) => {
    try {
      if (isCreatingNew || !selectedRequisition) {
        const defaultApprovals = AVAILABLE_APPROVERS.slice(0, 3).map((a) => ({
          approverName: a.name,
          approverRole: a.role,
          decision: 'Pending',
          date: new Date().toISOString().split('T')[0],
          status: 'Pending',
        }));
        const response = await fetch('/api/requisitions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...requisition,
            id: crypto.randomUUID(),
            status: 'Pending Approval',
            createdAt: new Date().toISOString(),
            requisitionCategory: createCategory || requisition.requisitionCategory || 'Agent/Hourly',
            isConfidential: createIsConfidential,
            approvals: defaultApprovals,
          }),
        });
        if (response.ok) {
          const createdRequisition = await response.json();
          await loadRequisitions();
          setSuccessToast('Requisition created successfully');
          setDetailModalOpen(false);
          setOpenedFromReqId(false);
          setIsCreatingNew(false);
          setAiPrefillData(null);
          return;
        } else {
          setErrorToast('Failed to create requisition');
        }
      } else {
        const response = await fetch(`/api/requisitions/${selectedRequisition.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...requisition,
            status: requisition.status || 'Pending Approval',
          }),
        });
        if (response.ok) {
          await loadRequisitions();
          setSuccessToast('Requisition updated successfully');
        } else {
          setErrorToast('Failed to update requisition');
        }
      }
      setDetailModalOpen(false);
      setOpenedFromReqId(false);
      setAiPrefillData(null);
    } catch (error) {
      console.error('Error saving requisition:', error);
      setErrorToast('Failed to save requisition');
    }
  };

  const handleCreateJobPosting = (reqArg?: Requisition) => {
    const target = reqArg ?? actionsAnchor?.requisition;
    if (target) {
      setSelectedRequisition(target);
      setJobPostingListOpen(true);
    }
    handleActionsClose();
  };

  const handleShareRequisition = () => {
    if (actionsAnchor?.requisition) {
      setSelectedRequisition(actionsAnchor.requisition);
      const expired = isJobPostingExpired(actionsAnchor.requisition.jobPostingEndDate);
      setShareExpired(expired);
      // Only Externally Posted requisitions expose a public
      // apply link. Internally Posted jobs reach candidates through internal
      // channels and must not produce a /apply/<id> share URL. The gating
      // rule lives in buildShareApplyLink so it can be unit-tested in
      // isolation from this page component.
      setShareLink(
        buildShareApplyLink({
          origin: window.location.origin,
          postingStatus: actionsAnchor.requisition.postingStatus,
          jobPostingLinkId: actionsAnchor.requisition.jobPostingLinkId,
          jobPostingEndDate: actionsAnchor.requisition.jobPostingEndDate,
        }),
      );
      setShareDialogOpen(true);
      setShareCopied(false);
    }
    handleActionsClose();
  };

  const handleCopyShareLink = () => {
    navigator.clipboard.writeText(shareLink);
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 2000);
  };

  const handleShareViaEmail = () => {
    const subject = encodeURIComponent(`Job Opportunity: ${selectedRequisition?.jobTitle || ''}`);
    const body = encodeURIComponent(`Hi,\n\nI'd like to share this job opportunity with you:\n\n${selectedRequisition?.jobTitle || ''}\n\nApply here: ${shareLink}\n\nBest regards`);
    window.open(`mailto:?subject=${subject}&body=${body}`, '_self');
  };

  const handleSaveConfidentialRequisition = async (requisition: Partial<Requisition>) => {
    try {
      const response = await fetch('/api/requisitions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...requisition,
          status: requisition.status || 'Pending Approval',
          createdAt: requisition.createdAt || new Date().toISOString(),
        }),
      });
      if (response.ok) {
        await loadRequisitions();
        setSuccessToast('Requisition created successfully');
        setDetailModalOpen(false);
        setOpenedFromReqId(false);
        setIsCreatingNew(false);
        setAiPrefillData(null);
      } else {
        setErrorToast('Failed to create requisition');
      }
    } catch (error) {
      console.error('Error saving confidential requisition:', error);
      setErrorToast('Failed to create requisition');
    }
  };

  const getReqCategory = (req: Requisition): 'Agent/Hourly' | 'Exempt' | 'Contingent Worker' | 'Confidential' => {
    if (req.isConfidential === true || req.posting === 'Confidential') return 'Confidential';
    if (req.requisitionCategory === 'Contingent Worker') return 'Contingent Worker';
    if (req.requisitionCategory === 'Exempt') return 'Exempt';
    return 'Agent/Hourly';
  };

  const totalOpenCount = requisitions.filter(r => r.status === 'Open').length;
  const agentCount = requisitions.filter(r => getReqCategory(r) === 'Agent/Hourly').length;
  const exemptCount = requisitions.filter(r => getReqCategory(r) === 'Exempt').length;
  const contingentCount = requisitions.filter(r => getReqCategory(r) === 'Contingent Worker').length;
  const confCount = requisitions.filter(r => getReqCategory(r) === 'Confidential').length;

  const matchesInlineDateRange = (req: Requisition): boolean => {
    if (!inlineFromDate && !inlineToDate) return true;
    const reqDate = req.createdAt ? new Date(req.createdAt) : null;
    if (!reqDate) return false;
    if (inlineFromDate) {
      const from = new Date(inlineFromDate + 'T00:00:00');
      if (reqDate < from) return false;
    }
    if (inlineToDate) {
      const to = new Date(inlineToDate + 'T23:59:59');
      if (reqDate > to) return false;
    }
    return true;
  };

  const filteredRequisitions = applyRequisitionsFilters(
    requisitions.filter((req) => {
      const category = getReqCategory(req);

      if (openFilterActive && req.status !== 'Open') return false;
      if (typeFilter === 'agent' && category !== 'Agent/Hourly') return false;
      if (typeFilter === 'exempt' && category !== 'Exempt') return false;
      if (typeFilter === 'contingent' && category !== 'Contingent Worker') return false;
      if (typeFilter === 'confidential' && category !== 'Confidential') return false;

      if (quickSearch.trim()) {
        const q = quickSearch.trim().toLowerCase();
        const inc = (v: unknown) => String(v ?? '').toLowerCase().includes(q);
        const matchesReq =
          inc(req.requisitionId) ||
          inc(req.hiringManager) ||
          inc(req.requisitionOwner) ||
          inc(req.client) ||
          inc(resolveRequisitionClient(req, foundationObjects).name) ||
          inc(req.jobTitle) ||
          inc(req.profitCenter) ||
          inc(req.status) ||
          inc(req.postingStatus) ||
          inc(req.requisitionType) ||
          inc(req.vertical) ||
          resolveRequisitionLocationText(req).toLowerCase().includes(q);

        const reqCandList = candidatesByReq[req.requisitionId] || [];
        const confCandList = confCandidatesByReq[req.requisitionId] || [];
        const allCandList = [...reqCandList, ...confCandList];
        const matchesCandidate = allCandList.some((c: any) =>
          inc(c.fullName) ||
          inc(c.firstName) ||
          inc(c.lastName) ||
          inc(`${c.firstName || ''} ${c.lastName || ''}`.trim()) ||
          inc(c.email) ||
          inc(c.phone) ||
          inc(c.secondaryPhone) ||
          inc(c.candidateId) ||
          inc(c.status),
        );

        if (!matchesReq && !matchesCandidate) return false;
      }

      if (inlinePostingStatus.length > 0) {
        const labels = (req.postingStatusLabels && req.postingStatusLabels.length > 0)
          ? req.postingStatusLabels
          : ['Not Posted'];
        if (!inlinePostingStatus.some((s) => labels.includes(s))) return false;
      }
      if (!matchesInlineDateRange(req)) return false;

      if (emptyApplyActive) {
        const okStatus = req.status === 'Pending Approval' || req.status === 'Open';
        if (!okStatus) return false;
        const created = req.createdAt ? new Date(req.createdAt) : null;
        if (!created || Number.isNaN(created.getTime())) return false;
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        if (created < sevenDaysAgo) return false;
      }

      return true;
    }),
    widgetFilters,
    { resolveClient: (req) => resolveRequisitionClient(req, foundationObjects) },
  );

  const getSortValue = (req: Requisition, columnId: string): number | string => {
    switch (columnId) {
      case 'requisitionId': {
        const m = String(req.requisitionId || '').match(/(\d+)/);
        return m ? parseInt(m[1], 10) : String(req.requisitionId || '').toLowerCase();
      }
      case 'type':
        return getReqCategory(req).toLowerCase();
      case 'client':
        return formatClientName(resolveRequisitionClient(req, foundationObjects).name).toLowerCase();
      case 'jobTitle':
        return String(req.jobTitle || '').toLowerCase();
      case 'location':
        return resolveRequisitionLocationText(req).toLowerCase();
      case 'numberOfOpenings':
        return parseInt(String(req.numberOfOpenings ?? 0), 10) || 0;
      case 'candidates': {
        const isConf = getReqCategory(req) === 'Confidential';
        return isConf
          ? (confCandidateCounts[req.requisitionId] || 0)
          : (candidateCounts[req.requisitionId] || 0);
      }
      case 'hired':
        return hiredCounts[req.requisitionId] || 0;
      case 'status':
        return String(req.status || '').toLowerCase();
      case 'createdAt': {
        const t = req.createdAt ? new Date(req.createdAt).getTime() : 0;
        return Number.isNaN(t) ? 0 : t;
      }
      default: {
        const v = (req as unknown as Record<string, unknown>)[columnId];
        if (typeof v === 'number') return v;
        return String(v ?? '').toLowerCase();
      }
    }
  };

  const sortedRequisitions = sortBy
    ? [...filteredRequisitions].sort((a, b) => {
        const av = getSortValue(a, sortBy);
        const bv = getSortValue(b, sortBy);
        let cmp = 0;
        if (typeof av === 'number' && typeof bv === 'number') {
          cmp = av - bv;
        } else {
          cmp = String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: 'base' });
        }
        return sortOrder === 'asc' ? cmp : -cmp;
      })
    : filteredRequisitions;

  const handleSort = (columnId: string, order: 'asc' | 'desc') => {
    setSortBy(columnId);
    setSortOrder(order);
    setPage(0);
  };

  type RowAction = {
    key: string;
    label: string;
    iconUrl: string;
    iconColor: string;
    disabled: boolean;
    onSelect: (req: Requisition) => void;
  };

  const getRowActions = (req: Requisition): RowAction[] => {
    const actions: RowAction[] = [];
    if (req.isConfidential === true) {
      actions.push({
        key: 'assign-conf',
        label: 'Create Candidate',
        iconUrl: AddEmployeeBorderFilledUrl,
        iconColor: 'var(--icon-primary-main)',
        disabled: false,
        onSelect: (r) => { handleAssignCandidate(r); },
      });
      actions.push({
        key: 'view-candidates',
        label: 'View Candidates',
        iconUrl: DirectReportsBorderFilledUrl,
        iconColor: 'var(--icon-primary-main)',
        disabled: false,
        onSelect: (r) => { handleViewConfCandidates(r); },
      });
      actions.push({
        key: 'clone-conf',
        label: 'Clone Requisition',
        iconUrl: CopyBorderFilledUrl,
        iconColor: 'var(--icon-primary-main)',
        disabled: false,
        onSelect: (r) => { handleCloneRequisition(r); },
      });
      return actions;
    }

    const isPendingApproval = req.status === 'Pending Approval';
    const isOpen = req.status === 'Open';
    const isClosed = req.status === 'Closed';
    const isCancelled = req.status === 'Cancelled';
    const isContingentWorker = getReqCategory(req) === 'Contingent Worker';
    const hasPostingContent = ((req.jobPostingContent ?? '').toString().trim().length > 0);
    // Use the multi-chip `postingStatusLabels` array (derived live from
    // active job_postings rows on every list fetch) as the source of truth
    // for "is this requisition posted?". Falling back to the singular
    // `postingStatus` cache caused stale-flag bugs where the table chips
    // showed posted but actions/share remained disabled — see deep review.
    const liveLabels = (req.postingStatusLabels && req.postingStatusLabels.length > 0)
      ? req.postingStatusLabels
      : [];
    const isPosted = liveLabels.length > 0
      || req.postingStatus === 'Externally Posted'
      || req.postingStatus === 'Internally Posted';
    const showPostingItem = !isContingentWorker && (isCancelled ? (hasPostingContent || isPosted) : (!isClosed || hasPostingContent || isPosted));
    const showCancelClose = !isClosed && !isCancelled;
    const showReassign = !isCancelled;

    if (isOpen && isContingentWorker) {
      actions.push({
        key: 'create-candidate',
        label: 'Create Candidate',
        iconUrl: AddEmployeeBorderFilledUrl,
        iconColor: 'var(--icon-primary-main)',
        disabled: false,
        onSelect: (r) => { handleAssignCandidate(r); },
      });
    }

    const reqCandidateCount = candidateCounts[req.requisitionId] || 0;
    if (reqCandidateCount > 0 || isContingentWorker) {
      actions.push({
        key: 'view-candidates',
        label: 'View Candidates',
        iconUrl: DirectReportsBorderFilledUrl,
        iconColor: 'var(--icon-primary-main)',
        disabled: false,
        onSelect: (r) => {
          if (isContingentWorker) {
            handleViewConfCandidates(r);
          } else if (onNavigateToTalentPipeline) {
            onNavigateToTalentPipeline(r.requisitionId);
          }
        },
      });
    }

    if (showPostingItem) {
      actions.push({
        key: 'job-posting',
        label: 'View Job Postings',
        iconUrl: JobPostingBorderFilledUrl,
        iconColor: 'var(--icon-primary-main)',
        disabled: isPendingApproval,
        onSelect: (r) => {
          if (isPosted) {
            handleJobPosting(r);
          } else {
            handleCreateJobPosting(r);
          }
        },
      });
    }
    if (showCancelClose) {
      actions.push({
        key: 'close',
        label: 'Close Requisition',
        iconUrl: CloseRequisitionBorderFilledUrl,
        iconColor: 'var(--icon-primary-main)',
        disabled: isPendingApproval,
        onSelect: (r) => { handleCloseRequisition(r); },
      });
      actions.push({
        key: 'cancel',
        label: 'Cancel Requisition',
        iconUrl: CancelRequisitionBorderFilledUrl,
        iconColor: 'var(--icon-error-main)',
        disabled: isPendingApproval || req.status !== 'Open',
        onSelect: (r) => { handleCancelRequisition(r); },
      });
    }
    return actions.filter((a) => !a.disabled);
  };

  const renderPinnedAction = (req: Requisition, action: RowAction) => (
    <Tooltip title={action.label} arrow>
      <span>
        <IconButton
          size="small"
          disabled={action.disabled}
          onClick={(e) => { e.stopPropagation(); action.onSelect(req); }}
          sx={{ padding: 'var(--spacing-4)' }}
          data-testid={`requisitions__row-action-${action.key}-${req.requisitionId}`}
        >
          <Box
            component="span"
            sx={{
              display: 'inline-block',
              width: "var(--spacing-20)",
              height: "var(--spacing-20)",
              flexShrink: 0,
              backgroundColor: action.iconColor,
              opacity: action.disabled ? 0.4 : 1,
              mask: `url("${action.iconUrl}") no-repeat center`,
              maskSize: 'contain',
              WebkitMask: `url("${action.iconUrl}") no-repeat center`,
              WebkitMaskSize: 'contain',
            }}
          />
        </IconButton>
      </span>
    </Tooltip>
  );

  const actionsColumn: DataTableColumn<Requisition> = {
    id: 'actions',
    label: 'Actions',
    width: "var(--spacing-144)",
    sortable: false,
    align: 'left',
    sticky: 'right',
    render: (req) => req.isConfidential ? (
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-start', gap: 'var(--spacing-4)', height: '100%', minHeight: "var(--spacing-40)" }}>
        {getRowActions(req).map((action) => (
          <React.Fragment key={action.key}>{renderPinnedAction(req, action)}</React.Fragment>
        ))}
      </Box>
    ) : (req.status === 'Rejected' && !req.isConfidential) ? (
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-start', gap: 'var(--spacing-4)', height: '100%', minHeight: "var(--spacing-40)" }}>
        <Tooltip title="View Approval Details" arrow>
          <IconButton
            size="small"
            onClick={(e) => { e.stopPropagation(); handleApproveRequisition(req); }}
            sx={{ padding: 'var(--spacing-4)' }}
            data-testid={`requisitions__view-approvals-button-${req.requisitionId}`}
          >
            <Box
              component="span"
              sx={{
                display: 'inline-block',
                width: "var(--spacing-20)",
                height: "var(--spacing-20)",
                flexShrink: 0,
                backgroundColor: 'var(--icon-primary-main)',
                mask: `url("${ApprovalBorderFilledUrl}") no-repeat center`,
                maskSize: 'contain',
                WebkitMask: `url("${ApprovalBorderFilledUrl}") no-repeat center`,
                WebkitMaskSize: 'contain',
              }}
            />
          </IconButton>
        </Tooltip>
        <Tooltip title="Clone Requisition" arrow>
          <IconButton
            size="small"
            onClick={(e) => { e.stopPropagation(); handleCloneRequisition(req); }}
            sx={{ padding: 'var(--spacing-4)' }}
            data-testid={`requisitions__clone-button-${req.requisitionId}`}
          >
            <Box component="span" sx={{ display: 'inline-block', width: 'var(--spacing-20)', height: 'var(--spacing-20)', flexShrink: 0, backgroundColor: 'var(--icon-primary-main)', mask: `url("${CopyBorderFilledUrl}") no-repeat center`, maskSize: 'contain', WebkitMask: `url("${CopyBorderFilledUrl}") no-repeat center`, WebkitMaskSize: 'contain' }} />
          </IconButton>
        </Tooltip>
      </Box>
    ) : (req.status === 'Pending Approval' && !req.isConfidential) ? (
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-start', gap: 'var(--spacing-4)', height: '100%', minHeight: "var(--spacing-40)" }}>
        {currentUserCanDecide(req.approvals) && (
        <Tooltip title="Approve" arrow>
          <span>
          <IconButton
            size="small"
            onClick={(e) => { e.stopPropagation(); setSelectedRequisition(req); setApproveComment(''); setApproveModalOpen(true); }}
            sx={{
              padding: 'var(--spacing-4)',
              backgroundColor: 'transparent',
              '&:hover': { backgroundColor: 'var(--icon-success-subtle)' },
            }}
            data-testid={`requisitions__approve-action-${req.requisitionId}`}
          >
            <Box
              component="span"
              sx={{
                display: 'inline-block',
                width: "var(--spacing-20)",
                height: "var(--spacing-20)",
                flexShrink: 0,
                backgroundColor: 'var(--icon-success-main)',
                mask: `url("${CheckCircleBorderFilledUrl}") no-repeat center`,
                maskSize: 'contain',
                WebkitMask: `url("${CheckCircleBorderFilledUrl}") no-repeat center`,
                WebkitMaskSize: 'contain',
              }}
            />
          </IconButton>
          </span>
        </Tooltip>
        )}
        {currentUserCanDecide(req.approvals) && (
        <Tooltip title="Reject" arrow>
          <span>
          <IconButton
            size="small"
            onClick={(e) => { e.stopPropagation(); setSelectedRequisition(req); setDeclineReason(''); setDeclineModalOpen(true); }}
            sx={{
              padding: 'var(--spacing-4)',
              backgroundColor: 'transparent',
              '&:hover': { backgroundColor: 'var(--icon-error-subtle)' },
            }}
            data-testid={`requisitions__reject-action-${req.requisitionId}`}
          >
            <Box
              component="span"
              sx={{
                display: 'inline-block',
                width: "var(--spacing-20)",
                height: "var(--spacing-20)",
                flexShrink: 0,
                backgroundColor: 'var(--icon-error-main)',
                mask: `url("${CancelBorderFilledUrl}") no-repeat center`,
                maskSize: 'contain',
                WebkitMask: `url("${CancelBorderFilledUrl}") no-repeat center`,
                WebkitMaskSize: 'contain',
              }}
            />
          </IconButton>
          </span>
        </Tooltip>
        )}
        <Tooltip title="View Approval Details" arrow>
          <IconButton
            size="small"
            onClick={(e) => { e.stopPropagation(); handleApproveRequisition(req); }}
            sx={{ padding: 'var(--spacing-4)' }}
            data-testid={`requisitions__view-approvals-pending-button-${req.requisitionId}`}
          >
            <Box
              component="span"
              sx={{
                display: 'inline-block',
                width: "var(--spacing-20)",
                height: "var(--spacing-20)",
                flexShrink: 0,
                backgroundColor: 'var(--icon-primary-main)',
                mask: `url("${ApprovalBorderFilledUrl}") no-repeat center`,
                maskSize: 'contain',
                WebkitMask: `url("${ApprovalBorderFilledUrl}") no-repeat center`,
                WebkitMaskSize: 'contain',
              }}
            />
          </IconButton>
        </Tooltip>
      </Box>
    ) : req.status === 'Closed' ? (
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-start', gap: 'var(--spacing-4)', height: '100%', minHeight: "var(--spacing-40)" }}>
        <Tooltip title="View Approval Details" arrow>
          <IconButton
            size="small"
            onClick={(e) => { e.stopPropagation(); handleApproveRequisition(req); }}
            sx={{ padding: 'var(--spacing-4)' }}
            data-testid={`requisitions__view-approvals-closed-button-${req.requisitionId}`}
          >
            <Box
              component="span"
              sx={{
                display: 'inline-block',
                width: "var(--spacing-20)",
                height: "var(--spacing-20)",
                flexShrink: 0,
                backgroundColor: 'var(--icon-primary-main)',
                mask: `url("${ApprovalBorderFilledUrl}") no-repeat center`,
                maskSize: 'contain',
                WebkitMask: `url("${ApprovalBorderFilledUrl}") no-repeat center`,
                WebkitMaskSize: 'contain',
              }}
            />
          </IconButton>
        </Tooltip>
        <Tooltip title="Clone Requisition" arrow>
          <IconButton
            size="small"
            onClick={(e) => { e.stopPropagation(); handleCloneRequisition(req); }}
            sx={{ padding: 'var(--spacing-4)' }}
            data-testid={`requisitions__clone-closed-button-${req.requisitionId}`}
          >
            <Box component="span" sx={{ display: 'inline-block', width: 'var(--spacing-20)', height: 'var(--spacing-20)', flexShrink: 0, backgroundColor: 'var(--icon-primary-main)', mask: `url("${CopyBorderFilledUrl}") no-repeat center`, maskSize: 'contain', WebkitMask: `url("${CopyBorderFilledUrl}") no-repeat center`, WebkitMaskSize: 'contain' }} />
          </IconButton>
        </Tooltip>
      </Box>
    ) : (() => {
      const MAX_TOTAL = 4;
      const allRowActions = getRowActions(req);
      const jobPostingAction = allRowActions.find((a) => a.key === 'job-posting');
      const closeAction = allRowActions.find((a) => a.key === 'close');
      const cancelAction = allRowActions.find((a) => a.key === 'cancel');
      const otherOverflowActions = allRowActions.filter((a) =>
        a.key !== 'job-posting' &&
        a.key !== 'close' &&
        a.key !== 'cancel'
      );

      const pinnedCandidates: Array<{ key: string; node: React.ReactNode }> = [];
      pinnedCandidates.push({
        key: 'view-approvals',
        node: (
          <Tooltip key="view-approvals" title="View Approval Details" arrow>
            <IconButton
              size="small"
              onClick={(e) => { e.stopPropagation(); handleApproveRequisition(req); }}
              sx={{ padding: 'var(--spacing-4)' }}
              data-testid={`requisitions__view-approvals-active-button-${req.requisitionId}`}
            >
              <Box
                component="span"
                sx={{
                  display: 'inline-block',
                  width: "var(--spacing-20)",
                  height: "var(--spacing-20)",
                  flexShrink: 0,
                  backgroundColor: 'var(--icon-primary-main)',
                  mask: `url("${ApprovalBorderFilledUrl}") no-repeat center`,
                  maskSize: 'contain',
                  WebkitMask: `url("${ApprovalBorderFilledUrl}") no-repeat center`,
                  WebkitMaskSize: 'contain',
                }}
              />
            </IconButton>
          </Tooltip>
        ),
      });
      if (jobPostingAction) {
        pinnedCandidates.push({
          key: jobPostingAction.key,
          node: <React.Fragment key={jobPostingAction.key}>{renderPinnedAction(req, jobPostingAction)}</React.Fragment>,
        });
      }
      pinnedCandidates.push({
        key: 'clone',
        node: (
          <Tooltip key="clone" title="Clone Requisition" arrow>
            <IconButton
              size="small"
              onClick={(e) => { e.stopPropagation(); handleCloneRequisition(req); }}
              sx={{ padding: 'var(--spacing-4)' }}
              data-testid={`requisitions__clone-active-button-${req.requisitionId}`}
            >
              <Box component="span" sx={{ display: 'inline-block', width: 'var(--spacing-20)', height: 'var(--spacing-20)', flexShrink: 0, backgroundColor: 'var(--icon-primary-main)', mask: `url("${CopyBorderFilledUrl}") no-repeat center`, maskSize: 'contain', WebkitMask: `url("${CopyBorderFilledUrl}") no-repeat center`, WebkitMaskSize: 'contain' }} />
            </IconButton>
          </Tooltip>
        ),
      });
      if (closeAction) {
        pinnedCandidates.push({
          key: closeAction.key,
          node: <React.Fragment key={closeAction.key}>{renderPinnedAction(req, closeAction)}</React.Fragment>,
        });
      }
      if (cancelAction) {
        pinnedCandidates.push({
          key: cancelAction.key,
          node: <React.Fragment key={cancelAction.key}>{renderPinnedAction(req, cancelAction)}</React.Fragment>,
        });
      }

      const willHaveViewMore = otherOverflowActions.length > 0 || pinnedCandidates.length > MAX_TOTAL;
      const maxPinned = willHaveViewMore ? MAX_TOTAL - 1 : MAX_TOTAL;
      const visiblePinned = pinnedCandidates.slice(0, maxPinned);
      const overflowedPinnedKeys = new Set(pinnedCandidates.slice(maxPinned).map((p) => p.key));
      const overflowActions = [
        ...allRowActions.filter((a) => overflowedPinnedKeys.has(a.key)),
        ...otherOverflowActions,
      ];

      return (
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-start', gap: 'var(--spacing-4)', height: '100%', minHeight: "var(--spacing-40)" }}>
        {visiblePinned.map((p) => p.node)}
        {overflowActions.length > 0 ? (
          <Tooltip title="View More" arrow>
            <IconButton
              size="small"
              onClick={(e) => handleActionsClick(e, req)}
              sx={{ padding: 'var(--spacing-4)' }}
              data-testid={`requisitions__more-actions-button-${req.requisitionId}`}
            >
              <MoreVertIcon sx={{ width: 'var(--spacing-20)', height: 'var(--spacing-20)', color: 'var(--icon-primary-main)' }} />
            </IconButton>
          </Tooltip>
        ) : null}
      </Box>
      );
    })(),
  };

  const columns: DataTableColumn<Requisition>[] = [
    {
      id: 'requisitionId',
      label: 'Requisition ID',
      width: "var(--spacing-144)",
      render: (req) => {
        return (
          <Tooltip title="View Requisition Details" arrow>
            <Box className="font-style-8"
              role="button"
              tabIndex={0}
              aria-label={`Open requisition ${req.requisitionId}`}
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 'var(--spacing-4)',
                padding: 'var(--spacing-2) var(--spacing-8)',
                borderRadius: 'var(--border-radius-pill)',
                border: 'var(--stroke-1) solid var(--border-secondary-soft)',
                backgroundColor: 'var(--background-secondary-subtle)',
                color: 'var(--text-secondary-main)',
                lineHeight: 1.4,
                cursor: 'pointer',
                transition: 'background-color 0.15s ease, border-color 0.15s ease',
                '&:hover': {
                  backgroundColor: 'var(--background-secondary-soft)',
                  borderColor: 'var(--border-secondary-main)',
                },
              }}
              data-testid={`requisitions__open-requisition-${req.requisitionId}`}
              onClick={(e: React.MouseEvent) => {
                e.stopPropagation();
                setSelectedRequisition(req);
                setIsCreatingNew(false);
                setOpenedFromReqId(true);
                setDetailModalOpen(true);
              }}
              onKeyDown={(e: React.KeyboardEvent) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  setSelectedRequisition(req);
                  setIsCreatingNew(false);
                  setOpenedFromReqId(true);
                  setDetailModalOpen(true);
                }
              }}
            >
              <Box component="span">{req.requisitionId}</Box>
              <Box
                component="span"
                aria-hidden="true"
                sx={{
                  display: 'inline-block',
                  width: 'var(--spacing-14)',
                  height: 'var(--spacing-14)',
                  minWidth: 'var(--spacing-14)',
                  minHeight: 'var(--spacing-14)',
                  flexShrink: 0,
                  backgroundColor: 'var(--text-secondary-main)',
                  mask: `url("${ChevronRightBorderFilledUrl}") no-repeat center`,
                  maskSize: 'contain',
                  WebkitMask: `url("${ChevronRightBorderFilledUrl}") no-repeat center`,
                  WebkitMaskSize: 'contain',
                }}
              />
            </Box>
          </Tooltip>
        );
      },
    },
    {
      id: 'type',
      label: 'Type',
      width: "var(--spacing-144)",
      render: (req) => {
        const category = getReqCategory(req);
        const categoryChipColors: Record<ReturnType<typeof getReqCategory>, { bg: string; text: string }> = {
          'Agent/Hourly': { bg: 'var(--background-extended-teal-soft)', text: 'var(--text-extended-teal-hard)' },
          'Exempt': { bg: 'var(--background-extended-yellow-soft)', text: 'var(--text-extended-yellow-hard)' },
          'Contingent Worker': { bg: 'var(--background-extended-violet-soft)', text: 'var(--text-extended-violet-hard)' },
          'Confidential': { bg: 'var(--background-extended-orange-soft)', text: 'var(--text-extended-orange-hard)' },
        };
        const c = categoryChipColors[category];
        const categoryLabel =
          category === 'Exempt' ? 'Exempt/Salary' :
          category;
        return (
          <Chip className="font-style-8"
            label={categoryLabel}
            size="small"
            sx={{
              backgroundColor: c.bg,
              color: c.text,
              height: "var(--spacing-24)",
              borderRadius: 'var(--border-radius-pill)',
            }}
          />
        );
      },
    },
    {
      id: 'status',
      label: 'Status',
      width: "var(--spacing-88)",
      render: (req) => {
        const sb = statusBadge[req.status] || defaultStatusBadge;
        return (
          <Chip className="font-style-8"
            label={req.status}
            size="small"
            sx={{
              backgroundColor: sb.bg,
              color: sb.text,
              height: "var(--spacing-24)",
              borderRadius: 'var(--border-radius-pill)',
            }}
          />
        );
      },
    },
    {
      id: 'numberOfOpenings',
      label: 'Openings',
      width: "var(--spacing-88)",
    },
    {
      id: 'candidates',
      label: 'Candidates',
      width: "var(--spacing-72)",
      render: (req) => {
        const category = getReqCategory(req);
        const isConf = category === 'Confidential';
        const isContingent = category === 'Contingent Worker';
        const relevantLoaded = isConf ? confCandidateCountsLoaded : candidateCountsLoaded;
        if (!relevantLoaded) {
          return (
            <Box
              data-testid={`requisitions__candidates-count-loading-${req.requisitionId}`}
              sx={{
                display: 'inline-block',
                width: 'var(--spacing-32)',
                height: 'var(--spacing-12)',
                borderRadius: 'var(--border-radius-4)',
                backgroundColor: 'var(--background-neutral-subtle)',
              }}
            />
          );
        }
        const count = isConf
          ? (confCandidateCounts[req.requisitionId] || 0)
          : (candidateCounts[req.requisitionId] || 0);
        if (count === 0) return null;
        return (
          <Tooltip title="View Candidates Details" arrow>
            <Box className="font-style-8"
              data-testid={`requisitions__candidates-count-${req.requisitionId}`}
              onClick={(e) => {
                e.stopPropagation();
                if (isConf || isContingent) {
                  handleViewConfCandidates(req);
                } else if (onNavigateToTalentPipeline) {
                  onNavigateToTalentPipeline(req.requisitionId);
                }
              }}
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 'var(--spacing-4)',
                minWidth: "var(--spacing-32)",
                height: "var(--spacing-28)",
                px: 'var(--spacing-8)',
                borderRadius: 'var(--border-radius-pill)',
                backgroundColor: 'var(--background-info-subtle)',
                color: 'var(--text-primary-main)',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                '&:hover': {
                  backgroundColor: 'var(--background-info-soft)',
                },
              }}
            >
              <Box
                component="span"
                sx={{
                  display: 'inline-block',
                  width: "var(--spacing-14)",
                  height: "var(--spacing-14)",
                  flexShrink: 0,
                  backgroundColor: 'currentColor',
                  mask: `url("${DirectReportsBorderFilledUrl}") no-repeat center`,
                  maskSize: 'contain',
                  WebkitMask: `url("${DirectReportsBorderFilledUrl}") no-repeat center`,
                  WebkitMaskSize: 'contain',
                }}
              />
              {count}
            </Box>
          </Tooltip>
        );
      },
    },
    {
      id: 'hired',
      label: 'Hired',
      width: "var(--spacing-72)",
      render: (req) => {
        if (!candidateCountsLoaded) {
          return (
            <Box
              data-testid={`requisitions__hired-count-loading-${req.requisitionId}`}
              sx={{
                display: 'inline-block',
                width: 'var(--spacing-32)',
                height: 'var(--spacing-12)',
                borderRadius: 'var(--border-radius-4)',
                backgroundColor: 'var(--background-neutral-subtle)',
              }}
            />
          );
        }
        const count = hiredCounts[req.requisitionId] || 0;
        if (count === 0) return null;
        const isConf = getReqCategory(req) === 'Confidential';
        return (
          <Tooltip title="View Hired Candidates" arrow>
            <Box className="font-style-8"
              data-testid={`requisitions__hired-count-${req.requisitionId}`}
              onClick={(e) => {
                e.stopPropagation();
                const isContingent = getReqCategory(req) === 'Contingent Worker';
                if (isConf || isContingent) {
                  handleViewConfCandidates(req);
                } else if (onNavigateToTalentPipeline) {
                  onNavigateToTalentPipeline(req.requisitionId);
                }
              }}
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 'var(--spacing-4)',
                minWidth: "var(--spacing-32)",
                height: "var(--spacing-28)",
                px: 'var(--spacing-8)',
                borderRadius: 'var(--border-radius-pill)',
                backgroundColor: 'var(--background-success-subtle)',
                color: 'var(--text-success-hard)',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                '&:hover': {
                  backgroundColor: 'var(--background-success-soft)',
                },
              }}
            >
              <Box
                component="span"
                sx={{
                  display: 'inline-block',
                  width: "var(--spacing-14)",
                  height: "var(--spacing-14)",
                  flexShrink: 0,
                  backgroundColor: 'currentColor',
                  mask: `url("${CheckBorderFilledUrl}") no-repeat center`,
                  maskSize: 'contain',
                  WebkitMask: `url("${CheckBorderFilledUrl}") no-repeat center`,
                  WebkitMaskSize: 'contain',
                }}
              />
              {count}
            </Box>
          </Tooltip>
        );
      },
    },
    {
      id: 'postingStatus',
      label: 'Posting Status',
      width: "var(--spacing-144)",
      render: (req) => {
        const chipColors: Record<string, { bg: string; text: string }> = {
          'Not Posted': { bg: 'var(--background-neutral-subtle)', text: 'var(--text-neutral-main)' },
          'External': { bg: 'var(--background-success-subtle)', text: 'var(--text-success-main)' },
          'External - Remote': { bg: 'var(--background-success-subtle)', text: 'var(--text-success-main)' },
          'Internal': { bg: 'var(--background-info-subtle)', text: 'var(--text-info-main)' },
          'Internal - Remote': { bg: 'var(--background-info-subtle)', text: 'var(--text-info-main)' },
        };
        const labels = (req.postingStatusLabels && req.postingStatusLabels.length > 0)
          ? req.postingStatusLabels
          : ['Not Posted'];
        return (
          <Box
            sx={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-start', gap: 'var(--spacing-4)' }}
            data-testid={`requisitions__posting-status-cell-${req.id}`}
          >
            {labels.map((label) => {
              const c = chipColors[label] || chipColors['Not Posted'];
              const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
              return (
                <Chip
                  key={label}
                  className="font-style-8"
                  label={label}
                  size="small"
                  data-testid={`requisitions__posting-status-chip-${slug}-${req.id}`}
                  sx={{
                    backgroundColor: c.bg,
                    color: c.text,
                    height: "var(--spacing-24)",
                    borderRadius: 'var(--border-radius-pill)',
                  }}
                />
              );
            })}
          </Box>
        );
      },
    },
    {
      id: 'targetHireDate',
      label: 'Target Hire Date',
      width: "var(--spacing-128)",
      render: (req) => {
        const v = req.targetHireDate;
        if (!v) return '—';
        const d = new Date(v);
        if (Number.isNaN(d.getTime())) return v;
        return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' });
      },
    },
    {
      id: 'client',
      label: 'Profit Center Client',
      width: "var(--spacing-160)",
      render: (req) => formatClientName(resolveRequisitionClient(req, foundationObjects).name),
    },
    {
      id: 'jobTitle',
      label: 'Job Title',
      width: "var(--spacing-144)",
    },
    {
      id: 'location',
      label: 'Work Location',
      width: "var(--spacing-128)",
      render: (req) => resolveRequisitionLocationText(req) || '',
    },
    {
      id: 'hiringManager',
      label: 'Hiring Manager',
      width: "var(--spacing-144)",
      render: (req) => req.hiringManager || '',
    },
    {
      id: 'requisitionOwner',
      label: 'Requisition Owner',
      width: "var(--spacing-144)",
      render: (req) => req.requisitionOwner || '',
    },
    actionsColumn,
  ] as DataTableColumn<Requisition>[];

  if (confCandidatesViewOpen && selectedRequisition) {
    const handleCloseConfView = () => { setConfCandidatesViewOpen(false); setEditingConfCandidate(null); setSelectedRequisition(null); setConfCandidatesSearch(''); setConfCandidatesSortBy('name'); setConfCandidatesSortOrder('asc'); setConfCandidatesPage(0); setConfCandidatesRowsPerPage(10); };
    const handleCreateConfCandidate = () => { setConfCandidatesViewOpen(false); setCandidateScreenMode('create'); setAssignCandidateFromList(true); setAssignCandidateViewOpen(true); };

    const formatIqorDate = (raw?: string | null): string => {
      if (!raw) return '—';
      const d = new Date(raw);
      if (isNaN(d.getTime())) return '—';
      const month = d.toLocaleString('en-US', { month: 'long' });
      const day = d.getDate();
      const year = d.getFullYear();
      return `${month} ${day}, ${year}`;
    };

    const getDisplayStatus = (cand: any): 'Profile Created' | 'PreHire Validation Completed' | 'Hired' => {
      const s = String(cand?.status || '').trim();
      if (s === 'Hired') return 'Hired';
      if (s === 'PreHire Validation Completed' || cand?.preHireValidationCompleted === true) return 'PreHire Validation Completed';
      return 'Profile Created';
    };
    const getDisplaySubStatus = (status: ReturnType<typeof getDisplayStatus>): string => {
      if (status === 'Hired') return 'Hired';
      if (status === 'PreHire Validation Completed') return 'PreHire Validation Completed';
      return 'Pending PreHire Validation';
    };
    const candidateStatusChipColors: Record<ReturnType<typeof getDisplayStatus>, { bg: string; text: string }> = {
      'Profile Created': { bg: 'var(--background-info-subtle)', text: 'var(--text-info-main)' },
      'PreHire Validation Completed': { bg: 'var(--background-extended-blue-soft)', text: 'var(--text-extended-blue-hard)' },
      'Hired': { bg: 'var(--background-extended-green-soft)', text: 'var(--text-extended-green-hard)' },
    };
    const candidateSubStatusChipColors: Record<string, { bg: string; text: string }> = {
      'Pending PreHire Validation': { bg: 'var(--background-info-subtle)', text: 'var(--text-info-main)' },
      'PreHire Validation Completed': { bg: 'var(--background-extended-blue-soft)', text: 'var(--text-extended-blue-hard)' },
      'Hired': { bg: 'var(--background-extended-green-soft)', text: 'var(--text-extended-green-hard)' },
    };

    const reqWorkLocationCode = (selectedRequisition.workLocation || '').trim();
    const reqWorkLocationFo = reqWorkLocationCode
      ? foundationObjects.find((f) => f.objectType === 'work_location' && f.code === reqWorkLocationCode)
      : undefined;
    const reqWorkLocationName = reqWorkLocationFo?.name || (selectedRequisition.location ? stripWorkModePrefix(selectedRequisition.location) : '');
    const reqWorkLocationDisplay = reqWorkLocationName || '';

    const searchTerm = confCandidatesSearch.trim().toLowerCase();
    const filteredConfCandidates = searchTerm
      ? confCandidatesList.filter((c) => {
          const name = `${c.firstName ?? ''} ${c.lastName ?? ''}`.toLowerCase();
          const email = String(c.email ?? '').toLowerCase();
          const wl = reqWorkLocationDisplay.toLowerCase();
          return name.includes(searchTerm) || email.includes(searchTerm) || wl.includes(searchTerm);
        })
      : confCandidatesList;

    const sortedConfCandidates = [...filteredConfCandidates].sort((a, b) => {
      const dir = confCandidatesSortOrder === 'asc' ? 1 : -1;
      if (confCandidatesSortBy === 'name') {
        const an = `${a.firstName ?? ''} ${a.lastName ?? ''}`.trim().toLowerCase();
        const bn = `${b.firstName ?? ''} ${b.lastName ?? ''}`.trim().toLowerCase();
        return an.localeCompare(bn) * dir;
      }
      if (confCandidatesSortBy === 'email') {
        return String(a.email ?? '').toLowerCase().localeCompare(String(b.email ?? '').toLowerCase()) * dir;
      }
      if (confCandidatesSortBy === 'workLocation') {
        const aw = String(a.workLocation ?? reqWorkLocationDisplay).toLowerCase();
        const bw = String(b.workLocation ?? reqWorkLocationDisplay).toLowerCase();
        return aw.localeCompare(bw) * dir;
      }
      if (confCandidatesSortBy === 'expectedHireDate') {
        const at = a.targetHireDate ? new Date(a.targetHireDate).getTime() : 0;
        const bt = b.targetHireDate ? new Date(b.targetHireDate).getTime() : 0;
        return (at - bt) * dir;
      }
      if (confCandidatesSortBy === 'dateAdded') {
        const at = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const bt = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return (at - bt) * dir;
      }
      if (confCandidatesSortBy === 'candidateStatus') {
        return getDisplayStatus(a).localeCompare(getDisplayStatus(b)) * dir;
      }
      if (confCandidatesSortBy === 'candidateSubStatus') {
        return getDisplaySubStatus(getDisplayStatus(a)).localeCompare(getDisplaySubStatus(getDisplayStatus(b))) * dir;
      }
      return 0;
    });

    const hiredCount = confCandidatesList.filter((c) => getDisplayStatus(c) === 'Hired').length;

    const handleConfSort = (columnId: string, order: 'asc' | 'desc') => {
      if (confCandidatesSortBy === columnId && confCandidatesSortOrder === 'desc') {
        setConfCandidatesSortBy('');
        setConfCandidatesSortOrder('asc');
        return;
      }
      setConfCandidatesSortBy(columnId);
      setConfCandidatesSortOrder(order);
    };

    const pagedConfCandidates = sortedConfCandidates.slice(
      confCandidatesPage * confCandidatesRowsPerPage,
      confCandidatesPage * confCandidatesRowsPerPage + confCandidatesRowsPerPage,
    );

    const inEditingMode = !!editingConfCandidate;
    const listTitle = 'Candidates List';
    const headerTitle = inEditingMode ? 'Candidate Details' : listTitle;
    const isConfEditMode = inEditingMode && confCandidateScreenMode === 'details-edit';
    const isConfCreateMode = inEditingMode && !!editingConfCandidate?.__isNew;
    const closeConfCreateToList = () => {
      setEditingConfCandidate(null);
      setConfCandidateScreenMode('details-read');
      setConfCandidateDirty(false);
      handleViewConfCandidatesRefresh();
    };
    const handleCandidateEditCancel = () => {
      if (isConfCreateMode) {
        if (confCandidateDirty) openDiscardDialog(closeConfCreateToList);
        else closeConfCreateToList();
        return;
      }
      if (isConfEditMode) {
        if (confCandidateDirty) {
          openDiscardDialog(() => setConfCandidateScreenMode('details-read'));
        } else {
          setConfCandidateScreenMode('details-read');
        }
        return;
      }
      openDiscardDialog(() => {
        setEditingConfCandidate(null);
        setConfCandidateScreenMode('details-read');
        handleViewConfCandidatesRefresh();
      });
    };
    const goBackToConfCandidatesList = () => {
      setEditingConfCandidate(null);
      setConfCandidateScreenMode('details-read');
      handleViewConfCandidatesRefresh();
    };
    const handleConfBack = isConfCreateMode
      ? () => { if (confCandidateDirty) openDiscardDialog(closeConfCreateToList); else closeConfCreateToList(); }
      : inEditingMode
        ? goBackToConfCandidatesList
        : handleCloseConfView;
    return (
      <>
        <Box sx={{ position: 'fixed', inset: 0, zIndex: 1300, background: 'var(--background-paper-main)' }}>
        <EditLayout
          title={headerTitle}
          customHeader={
            <RequisitionTypologyHeader
              category={(selectedRequisition ? getReqCategory(selectedRequisition) : 'Agent/Hourly') as RequisitionTypology}
              title={headerTitle}
              subtitle={selectedRequisition
                ? `${selectedRequisition.requisitionId ?? '—'} · ${selectedRequisition.jobTitle || 'Untitled'}`
                : undefined}
              showChip={!inEditingMode}
              onClose={handleConfBack}
              closeDisabled={isConfEditMode}
              testIdPrefix="conf-candidates-view__header"
            />
          }
          onCancel={inEditingMode ? handleCandidateEditCancel : undefined}
          onSave={isConfEditMode ? () => candidateSubmitRef.current?.() : undefined}
          bottomBar={editingConfCandidate && confCandidateScreenMode === 'details-read' ? confCandidateFooterSlot : undefined}
          noContentPadding
        >
          {editingConfCandidate ? (
            <AssignCandidateView
              onClose={() => {
                setEditingConfCandidate(null);
                setConfCandidateScreenMode('details-read');
                handleViewConfCandidatesRefresh();
              }}
              requisition={selectedRequisition}
              editCandidateId={editingConfCandidate.id}
              useEditLayout
              onSubmitRef={candidateSubmitRef}
              useConfidentialApi={candidatesViewMode === 'confidential'}
              screenMode={confCandidateScreenMode}
              candidateStatus={editingConfCandidate.status}
              onRequestEdit={() => setConfCandidateScreenMode('details-edit')}
              onFooterSlotChange={setConfCandidateFooterSlot}
              onDirtyChange={setConfCandidateDirty}
              onPrehireComplete={async (updated) => {
                if (updated) setEditingConfCandidate((prev: any) => prev ? { ...prev, ...updated } : updated);
                setConfCandidateScreenMode('details-read');
                await loadConfCandidateCounts();
                await loadCandidateCounts();
              }}
              onCandidateAssigned={async (cand?: any) => {
                if (cand) setEditingConfCandidate((prev: any) => prev ? { ...prev, ...cand } : cand);
                setConfCandidateScreenMode('details-read');
                await handleViewConfCandidatesRefresh();
                await loadConfCandidateCounts();
                await loadCandidateCounts();
              }}
            />
          ) : (
            <Box data-testid="conf-candidates-view__body" sx={{ px: 'var(--spacing-40)', py: 'var(--spacing-24)' }}>
              <Box
                data-testid="conf-candidates-view__summary-cards"
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: 'var(--spacing-12)',
                  mb: 'var(--spacing-24)',
                }}
              >
                {(() => {
                  const palette = candidatesViewMode === 'confidential'
                    ? {
                        bg: 'var(--background-extended-orange-subtle)',
                        iconBg: 'var(--background-extended-orange-main)',
                        iconColor: 'var(--icon-softer)',
                        text: 'var(--text-extended-orange-main)',
                      }
                    : {
                        bg: 'var(--background-extended-violet-subtle)',
                        iconBg: 'var(--background-extended-violet-main)',
                        iconColor: 'var(--icon-softer)',
                        text: 'var(--text-extended-violet-main)',
                      };
                  const greenPalette = {
                    bg: 'var(--background-extended-green-subtle)',
                    iconBg: 'var(--background-extended-green-main)',
                    iconColor: 'var(--icon-softer)',
                    text: 'var(--text-extended-green-main)',
                  };
                  const bluePalette = {
                    bg: 'var(--background-extended-blue-subtle)',
                    iconBg: 'var(--background-extended-blue-main)',
                    iconColor: 'var(--icon-softer)',
                    text: 'var(--text-extended-blue-main)',
                  };
                  const countCards: {
                    testId: string;
                    label: string;
                    primary: string;
                    icon: string;
                    palette?: typeof palette;
                  }[] = [
                    {
                      testId: 'openings',
                      label: 'Number of Openings',
                      primary: String(selectedRequisition.numberOfOpenings ?? 0),
                      icon: 'JobRequestionBorderFilled',
                    },
                    {
                      testId: 'candidates',
                      label: 'Number of Candidates',
                      primary: String(confCandidatesList.length),
                      icon: 'DirectReportsBorderFilled',
                      palette: bluePalette,
                    },
                    {
                      testId: 'hired',
                      label: 'Number of Hired',
                      primary: String(hiredCount),
                      icon: 'CheckCircleBorderFilled',
                      palette: greenPalette,
                    },
                  ];
                  return (
                    <>
                      {countCards.map((card) => {
                        const cardPalette = card.palette ?? palette;
                        return (
                        <Box
                          key={card.testId}
                          data-testid={`conf-candidates-view__summary-card-${card.testId}`}
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 'var(--spacing-12)',
                            px: 'var(--spacing-16)',
                            py: 'var(--spacing-16)',
                            backgroundColor: cardPalette.bg,
                            borderRadius: 'var(--border-radius-12)',
                            minWidth: 0,
                          }}
                        >
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)', minWidth: 0 }}>
                            <Box
                              sx={{
                                width: 'var(--spacing-40)',
                                height: 'var(--spacing-40)',
                                borderRadius: 'var(--border-radius-pill)',
                                backgroundColor: cardPalette.iconBg,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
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
                                  backgroundColor: cardPalette.iconColor,
                                  mask: `url("${iconMap[card.icon]}") no-repeat center`,
                                  maskSize: 'contain',
                                  WebkitMask: `url("${iconMap[card.icon]}") no-repeat center`,
                                  WebkitMaskSize: 'contain',
                                }}
                              />
                            </Box>
                            <Box
                              className="font-style-12"
                              sx={{
                                color: cardPalette.text,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                              data-testid={`conf-candidates-view__summary-card-${card.testId}-label`}
                            >
                              {card.label}
                            </Box>
                          </Box>
                          <Box
                            className="font-style-16"
                            sx={{ color: cardPalette.text, flexShrink: 0 }}
                            data-testid={`conf-candidates-view__summary-card-${card.testId}-primary`}
                          >
                            {card.primary}
                          </Box>
                        </Box>
                        );
                      })}
                    </>
                  );
                })()}
              </Box>
              {confCandidatesLoading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', padding: 'var(--spacing-8)' }}>
                  <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)'}}>Loading candidates...</Typography>
                </Box>
              ) : (
                <>
                  <Box
                    data-testid="conf-candidates-view__toolbar"
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 'var(--spacing-12)',
                      marginBottom: 'var(--spacing-24)',
                      flexWrap: 'wrap',
                    }}
                  >
                    <TextField
                      size="small"
                      value={confCandidatesSearch}
                      onChange={(e) => { setConfCandidatesSearch(e.target.value); setConfCandidatesPage(0); }}
                      placeholder="Search Candidates"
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
                        flex: '1 1 var(--spacing-320)',
                        maxWidth: 'var(--spacing-480, 480px)',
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
                            '& .MuiInputAdornment-root .MuiSvgIcon-root': { color: 'var(--text-primary-main)' },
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
                      inputProps={{ 'data-testid': 'conf-candidates-view__search-input' }}
                    />
                    <IqorPrimaryButton
                      size="medium"
                      startIcon={<AddIcon />}
                      onClick={handleCreateConfCandidate}
                      data-testid="conf-candidates-view__toolbar-create-candidate-button"
                    >
                      Create Candidate
                    </IqorPrimaryButton>
                  </Box>
                  {confCandidatesList.length === 0 ? (
                    <Box
                      sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 'var(--spacing-8)', gap: 'var(--spacing-12)' }}
                      data-testid="conf-candidates-view__empty-state"
                    >
                      <Box
                        component="span"
                        sx={{
                          display: 'inline-block',
                          width: "var(--spacing-40)",
                          height: "var(--spacing-40)",
                          minWidth: "var(--spacing-40)",
                          minHeight: "var(--spacing-40)",
                          flexShrink: 0,
                          backgroundColor: 'var(--action-disabled)',
                          mask: `url("${RecruitingBorderFilledUrl}") no-repeat center`,
                          maskSize: 'contain',
                          WebkitMask: `url("${RecruitingBorderFilledUrl}") no-repeat center`,
                          WebkitMaskSize: 'contain',
                        }}
                      />
                      <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)'}}>No candidates assigned to this requisition yet.</Typography>
                      <IqorPrimaryButton
                        size="medium"
                        onClick={handleCreateConfCandidate}
                        data-testid="conf-candidates-view__empty-create-candidate-button"
                      >
                        Create Candidate
                      </IqorPrimaryButton>
                    </Box>
                  ) : (
                  <>
                  <DataTable<typeof confCandidatesList[number]>
                    testId="requisitions__conf-candidates-table"
                    containerSx={{ borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}
                    data={pagedConfCandidates}
                    getRowId={(c) => c.id}
                    getRowTestId={(c) => `requisitions__conf-candidate-row-${c.id}`}
                    sortable
                    sortBy={confCandidatesSortBy}
                    sortOrder={confCandidatesSortOrder}
                    onSort={handleConfSort}
                    columns={[
                      {
                        id: 'name',
                        label: 'Name',
                        sortable: true,
                        render: (cand) => `${cand.firstName ?? ''} ${cand.lastName ?? ''}`.trim() || '',
                      },
                      {
                        id: 'email',
                        label: 'Email',
                        sortable: true,
                        render: (cand) => {
                          if (!cand.email) return '—';
                          return (
                            <Box
                              component="span"
                              data-testid={`conf-candidates-view__email-cell-${cand.id}`}
                              sx={{ whiteSpace: 'nowrap' }}
                            >
                              {cand.email}
                            </Box>
                          );
                        },
                      },
                      {
                        id: 'workLocation',
                        label: 'Work Location',
                        sortable: true,
                        render: () => reqWorkLocationDisplay,
                      },
                      {
                        id: 'expectedHireDate',
                        label: 'Expected Hire Date',
                        sortable: true,
                        render: (cand) => formatIqorDate(cand.targetHireDate),
                      },
                      {
                        id: 'dateAdded',
                        label: 'Date Added',
                        sortable: true,
                        render: (cand) => formatIqorDate(cand.createdAt),
                      },
                      {
                        id: 'candidateStatus',
                        label: 'Candidate Status',
                        sortable: true,
                        render: (cand) => {
                          const status = getDisplayStatus(cand);
                          if (!status) return '—';
                          const c = candidateStatusChipColors[status];
                          return (
                            <Chip
                              className="font-style-8"
                              label={status}
                              size="small"
                              data-testid={`conf-candidates-view__candidate-status-chip-${cand.id}`}
                              sx={{
                                backgroundColor: c.bg,
                                color: c.text,
                                height: 'var(--spacing-24)',
                                borderRadius: 'var(--border-radius-pill)',
                              }}
                            />
                          );
                        },
                      },
                      {
                        id: 'candidateSubStatus',
                        label: 'Candidate Sub Status',
                        sortable: true,
                        render: (cand) => {
                          const subStatus = getDisplaySubStatus(getDisplayStatus(cand));
                          if (!subStatus) return '—';
                          const c = candidateSubStatusChipColors[subStatus] ?? { bg: 'var(--background-info-subtle)', text: 'var(--text-info-main)' };
                          return (
                            <Chip
                              className="font-style-8"
                              label={subStatus}
                              size="small"
                              data-testid={`conf-candidates-view__candidate-sub-status-chip-${cand.id}`}
                              sx={{
                                backgroundColor: c.bg,
                                color: c.text,
                                height: 'var(--spacing-24)',
                                borderRadius: 'var(--border-radius-pill)',
                              }}
                            />
                          );
                        },
                      },
                      {
                        id: 'actions',
                        label: 'Actions',
                        sortable: false,
                        align: 'left',
                        render: (cand) => (
                          <Tooltip title="View Profile">
                            <IconButton
                              size="small"
                              onClick={(e) => { e.stopPropagation(); setEditingConfCandidate({ ...cand }); }}
                              data-testid={`conf-candidates-view__view-profile-${cand.id}`}
                              sx={{ padding: 'var(--spacing-4)' }}
                            >
                              <Box
                                component="span"
                                sx={{
                                  display: 'inline-block',
                                  width: 'var(--spacing-20)',
                                  height: 'var(--spacing-20)',
                                  flexShrink: 0,
                                  backgroundColor: 'var(--icon-primary-main)',
                                  mask: `url("${PreviewBorderFilledUrl}") no-repeat center`,
                                  maskSize: 'contain',
                                  WebkitMask: `url("${PreviewBorderFilledUrl}") no-repeat center`,
                                  WebkitMaskSize: 'contain',
                                }}
                              />
                            </IconButton>
                          </Tooltip>
                        ),
                      },
                    ]}
                  />
                  <TablePagination
                    component="div"
                    className="font-style-9"
                    data-testid="conf-candidates-view__pagination"
                    count={sortedConfCandidates.length}
                    page={confCandidatesPage}
                    onPageChange={(_, newPage) => setConfCandidatesPage(newPage)}
                    rowsPerPage={confCandidatesRowsPerPage}
                    onRowsPerPageChange={(e) => { setConfCandidatesRowsPerPage(parseInt(e.target.value, 10)); setConfCandidatesPage(0); }}
                    rowsPerPageOptions={[5, 10, 25, 50]}
                    slotProps={{
                      toolbar: { className: 'font-style-9' },
                      selectLabel: { className: 'font-style-9' },
                      displayedRows: { className: 'font-style-9' },
                      select: { className: 'font-style-9' },
                      menuItem: { className: 'font-style-9' },
                    }}
                    sx={{
                      flexShrink: 0,
                      backgroundColor: 'var(--background-paper-main)',
                      border: 'var(--stroke-1) solid var(--border-primary-subtle)',
                      borderTop: 'none',
                      borderBottomLeftRadius: 'var(--border-radius-12)',
                      borderBottomRightRadius: 'var(--border-radius-12)',
                      '& .MuiTablePagination-toolbar': { minHeight: 'var(--spacing-44)' },
                      '& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows, & .MuiTablePagination-select, & .MuiTablePagination-actions, & .MuiInputBase-root, & .MuiTablePagination-menuItem': {
                        color: 'var(--text-neutral-main)',
                      },
                    }}
                  />
                  </>
                  )}
                </>
              )}
            </Box>
          )}
        </EditLayout>
        </Box>
        <IqorModal
          open={discardDialog.open}
          onClose={closeDiscardDialog}
          disableEscapeKeyDown
          title="Discard unsaved changes?"
          testId="assign-candidate__discard-dialog"
          hideCloseButton
          sx={{ zIndex: 1400 }}
          actions={
            <>
              <IqorSecondaryButton
                onClick={closeDiscardDialog}
                data-testid="assign-candidate__discard-dialog-no"
              >
                No
              </IqorSecondaryButton>
              <IqorPrimaryButton
                onClick={confirmDiscardDialog}
                data-testid="assign-candidate__discard-dialog-yes"
              >
                Yes
              </IqorPrimaryButton>
            </>
          }
        >
          <Box data-testid="assign-candidate__discard-dialog-body">
            <Typography className="font-style-11" sx={{ color: 'var(--text-primary-main)' }}>
              Any unsaved changes will be lost. Do you want to continue?
            </Typography>
          </Box>
        </IqorModal>
      </>
    );
  }

  if (jobPostingListOpen && selectedRequisition) {
    const handleCloseList = () => {
      setJobPostingListOpen(false);
      setSelectedRequisition(null);
    };
    return (
      <JobPostingList
        requisition={selectedRequisition}
        onClose={handleCloseList}
        onUpdated={() => { loadRequisitions(); }}
      />
    );
  }

  if (assignCandidateViewOpen && selectedRequisition) {
    const handleCloseAssign = () => {
      setAssignCandidateViewOpen(false);
      setSelectedRequisition(null);
      setCandidateScreenMode('create');
      setAssignCandidateDirty(false);
      setAssignCandidateFromList(false);
    };
    const isCreateMode = candidateScreenMode === 'create';
    const isDetailsReadMode = candidateScreenMode === 'details-read';
    const isDetailsEditMode = candidateScreenMode === 'details-edit';
    const headerTitle = isCreateMode ? 'Create Candidate' : 'Candidate Details';

    const goToCandidatesListForReq = () => {
      const req = selectedRequisition;
      setAssignCandidateViewOpen(false);
      setCandidateScreenMode('create');
      setAssignCandidateDirty(false);
      setAssignCandidateFromList(false);
      if (req) {
        // Reopen the same requisition's candidates list as a read-only return target.
        void handleViewConfCandidates(req);
      }
    };

    const handleBack = isCreateMode
      ? assignCandidateFromList
        ? () => { if (assignCandidateDirty) openDiscardDialog(goToCandidatesListForReq); else goToCandidatesListForReq(); }
        : () => { if (assignCandidateDirty) openDiscardDialog(handleCloseAssign); else handleCloseAssign(); }
      : isDetailsReadMode
        ? goToCandidatesListForReq
        : () => { if (assignCandidateDirty) openDiscardDialog(() => setCandidateScreenMode('details-read')); else setCandidateScreenMode('details-read'); };
    const handleCancel = isCreateMode
      ? () => { if (assignCandidateDirty) openDiscardDialog(handleCloseAssign); else handleCloseAssign(); }
      : isDetailsEditMode
        ? () => { if (assignCandidateDirty) openDiscardDialog(() => setCandidateScreenMode('details-read')); else setCandidateScreenMode('details-read'); }
        : undefined; // details-read: no Cancel
    const handleSave = isDetailsReadMode
      ? undefined
      : () => candidateSubmitRef.current?.();

    return (
      <>
        <Box sx={{ position: 'fixed', inset: 0, zIndex: 1300, background: 'var(--background-paper-main)' }}>
          <EditLayout
            title={headerTitle}
            customHeader={
              <RequisitionTypologyHeader
                category={(selectedRequisition ? getReqCategory(selectedRequisition) : 'Agent/Hourly') as RequisitionTypology}
                title={headerTitle}
                subtitle={!isCreateMode && selectedRequisition
                  ? `${selectedRequisition.requisitionId ?? '—'} · ${selectedRequisition.jobTitle || 'Untitled'}`
                  : undefined}
                showChip={isCreateMode}
                onClose={handleBack}
                testIdPrefix="assign-candidate-view__header"
              />
            }
            onCancel={handleCancel}
            onSave={handleSave}
            bottomBar={isDetailsReadMode ? candidateFooterSlot : undefined}
            noContentPadding
          >
            <AssignCandidateView
              onClose={handleCloseAssign}
              onCancel={handleCancel}
              requisition={selectedRequisition}
              useEditLayout
              onSubmitRef={candidateSubmitRef}
              useConfidentialApi={getReqCategory(selectedRequisition) === 'Confidential'}
              screenMode={candidateScreenMode}
              candidateStatus={savedCandidate?.status}
              onRequestEdit={() => setCandidateScreenMode('details-edit')}
              onFooterSlotChange={setCandidateFooterSlot}
              onDirtyChange={setAssignCandidateDirty}
              onPrehireComplete={async (updated) => {
                if (updated) setSavedCandidate(updated);
                setCandidateScreenMode('details-read');
                setAssignCandidateDirty(false);
                await loadRequisitions();
                await loadConfCandidateCounts();
                await loadCandidateCounts();
              }}
              onCandidateAssigned={async (cand?: any) => {
                if (cand) setSavedCandidate(cand);
                setCandidateScreenMode('details-read');
                setAssignCandidateDirty(false);
                await loadRequisitions();
                await loadConfCandidateCounts();
                await loadCandidateCounts();
              }}
            />
          </EditLayout>
        </Box>
        <IqorModal
          open={discardDialog.open}
          onClose={closeDiscardDialog}
          disableEscapeKeyDown
          title="Discard unsaved changes?"
          testId="assign-candidate__discard-dialog"
          hideCloseButton
          sx={{ zIndex: 1400 }}
          actions={
            <>
              <IqorSecondaryButton
                onClick={closeDiscardDialog}
                data-testid="assign-candidate__discard-dialog-no"
              >
                No
              </IqorSecondaryButton>
              <IqorPrimaryButton
                onClick={confirmDiscardDialog}
                data-testid="assign-candidate__discard-dialog-yes"
              >
                Yes
              </IqorPrimaryButton>
            </>
          }
        >
          <Box data-testid="assign-candidate__discard-dialog-body">
            <Typography className="font-style-11" sx={{ color: 'var(--text-primary-main)' }}>
              Any unsaved changes will be lost. Do you want to continue?
            </Typography>
          </Box>
        </IqorModal>
      </>
    );
  }

  if (detailModalOpen) {
    const editingReq = selectedRequisition;
    const isInCreateFlow = isCreatingNew || isCloning;
    const isConf = isInCreateFlow
      ? (createIsConfidential || editingReq?.isConfidential === true)
      : (editingReq?.isConfidential === true);
    const detailMode: 'create' | 'edit' | 'view' = isInCreateFlow
      ? 'create'
      : (openedFromReqId ? 'edit' : 'view');
    const categoryLabel = isConf ? 'Confidential' : (createCategory || 'Agent/Hourly');
    const editLayoutTitle = isCloning
      ? 'Clone Requisitions Details'
      : detailMode === 'create'
        ? (isConf ? 'Create Confidential Requisition' : `Create ${categoryLabel} Requisition`)
        : 'Requisitions Details';

    const handleClose = () => {
      setDetailModalOpen(false);
      setSelectedRequisition(null);
      setIsCreatingNew(false);
      setOpenedFromReqId(false);
      setIsCloning(false);
      setCloneSourceRequisitionId(null);
      setAiPrefillData(null);
    };

    const headerCategory: 'Agent/Hourly' | 'Exempt' | 'Contingent Worker' | 'Confidential' = isInCreateFlow
      ? (isConf
          ? 'Confidential'
          : (createCategory === 'Contingent Worker'
              ? 'Contingent Worker'
              : (createCategory === 'Exempt' || createCategory === 'Exempt/Salaried'
                  ? 'Exempt'
                  : 'Agent/Hourly')))
      : (editingReq ? getReqCategory(editingReq) : 'Agent/Hourly');

    const customHeaderNode = (
      <RequisitionTypologyHeader
        category={headerCategory as RequisitionTypology}
        title={editLayoutTitle}
        onClose={handleClose}
        testIdPrefix="requisition-detail__custom-header"
        extraChips={isCloning && cloneSourceRequisitionId ? (
          <Chip
            label={`Cloned from ${cloneSourceRequisitionId}`}
            size="small"
            data-testid="chip-clone-source-id"
            sx={{
              backgroundColor: 'var(--background-extended-violet-subtle)',
              color: 'var(--text-extended-violet-main)',
              height: 'var(--spacing-24)',
              borderRadius: 'var(--border-radius-pill)',
            }}
          />
        ) : undefined}
      />
    );

    const saveHandler = isCloning
      ? handleSaveClonedRequisition
      : (detailMode === 'create' && isConf ? handleSaveConfidentialRequisition : handleSaveRequisition);

    return (
      <Box sx={{
        position: 'fixed',
        inset: 0,
        zIndex: 1300,
        background: 'var(--background-paper-main)',
      }}>
        <EditLayout
          title={editLayoutTitle}
          customHeader={customHeaderNode}
          onCancel={isCloning ? undefined : handleClose}
          onSave={detailMode !== 'view' ? () => submitRef.current?.() : undefined}
          noContentPadding
        >
          <RequisitionDetailView
            onClose={handleClose}
            onSave={saveHandler}
            requisition={selectedRequisition}
            mode={detailMode}
            isConfidential={isConf}
            requisitionCategory={selectedRequisition?.requisitionCategory || createCategory}
            useEditLayout
            onSubmitRef={submitRef}
            aiPrefillData={aiPrefillData}
            hideIdAndStatus={false}
            isCloneMode={isCloning}
          />
        </EditLayout>
      </Box>
    );
  }

  if (showNewReqPage) {
    return (
      <Box sx={{ height: '100%', overflow: 'hidden' }}>
      <NewRequisitionPage
        onBack={() => setShowNewReqPage(false)}
        onSelectType={(type, aiData) => {
          setShowNewReqPage(false);
          setIsCreatingNew(true);
          setSelectedRequisition(null);
          setOpenedFromReqId(false);
          setCreateCategory(type === 'Confidential' ? undefined : type);
          setCreateIsConfidential(type === 'Confidential');
          setAiPrefillData(aiData || null);
          setDetailModalOpen(true);
        }}
      />
      </Box>
    );
  }

  const normalizedSearch = quickSearch.trim();
  const activeFilterCount = countActiveFilters(widgetFilters);
  const hasExternalFilters =
    normalizedSearch !== '' ||
    activeFilterCount > 0 ||
    emptyApplyActive ||
    inlinePostingStatus.length > 0 ||
    inlineFromDate !== '' ||
    inlineToDate !== '';

  const externallyFilteredRequisitions = applyRequisitionsFilters(
    requisitions.filter((req) => {
      if (normalizedSearch) {
        const q = normalizedSearch.toLowerCase();
        const matchesQuick =
          req.requisitionId?.toLowerCase().includes(q) ||
          req.hiringManager?.toLowerCase().includes(q) ||
          req.requisitionOwner?.toLowerCase().includes(q) ||
          req.client?.toLowerCase().includes(q) ||
          resolveRequisitionClient(req, foundationObjects).name.toLowerCase().includes(q) ||
          req.jobTitle?.toLowerCase().includes(q) ||
          resolveRequisitionLocationText(req).toLowerCase().includes(q);
        if (!matchesQuick) return false;
      }
      if (inlinePostingStatus.length > 0) {
        const labels = (req.postingStatusLabels && req.postingStatusLabels.length > 0)
          ? req.postingStatusLabels
          : ['Not Posted'];
        if (!inlinePostingStatus.some((s) => labels.includes(s))) return false;
      }
      if (!matchesInlineDateRange(req)) return false;
      if (emptyApplyActive) {
        const okStatus = req.status === 'Pending Approval' || req.status === 'Open';
        if (!okStatus) return false;
        const created = req.createdAt ? new Date(req.createdAt) : null;
        if (!created || Number.isNaN(created.getTime())) return false;
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        if (created < sevenDaysAgo) return false;
      }
      return true;
    }),
    widgetFilters,
    { resolveClient: (req) => resolveRequisitionClient(req, foundationObjects) },
  );

  const extFilteredAllCount = externallyFilteredRequisitions.filter(r => r.status === 'Open').length;
  const extFilteredAgentCount = externallyFilteredRequisitions.filter(r => getReqCategory(r) === 'Agent/Hourly').length;
  const extFilteredExemptCount = externallyFilteredRequisitions.filter(r => getReqCategory(r) === 'Exempt').length;
  const extFilteredContingentCount = externallyFilteredRequisitions.filter(r => getReqCategory(r) === 'Contingent Worker').length;
  const extFilteredConfCount = externallyFilteredRequisitions.filter(r => getReqCategory(r) === 'Confidential').length;

  const summaryCards: {
    label: string; count: number; filteredCount: number; icon: string; filterValue: 'all' | TypeFilter;
    unselected: { bg: string; iconBg: string; iconColor: string; text: string };
    selected: { bg: string; iconBg: string; iconColor: string; text: string };
  }[] = [
    {
      label: 'Total Open', count: totalOpenCount, filteredCount: extFilteredAllCount, icon: 'CheckCircleBorderFilled', filterValue: 'all',
      unselected: { bg: 'var(--background-extended-green-subtle)', iconBg: 'var(--background-extended-green-main)', iconColor: 'var(--icon-softer)', text: 'var(--text-extended-green-main)' },
      selected: { bg: 'var(--background-extended-green-main)', iconBg: 'var(--background-paper-main)', iconColor: 'var(--icon-extended-green-main)', text: 'var(--text-softer)' },
    },
    {
      label: 'Agent / Hourly', count: agentCount, filteredCount: extFilteredAgentCount, icon: 'RequisitionAgentHourlyBorderFilled', filterValue: 'agent',
      unselected: { bg: 'var(--background-extended-teal-subtle)', iconBg: 'var(--background-extended-teal-main)', iconColor: 'var(--icon-softer)', text: 'var(--text-extended-teal-main)' },
      selected: { bg: 'var(--background-extended-teal-main)', iconBg: 'var(--background-paper-main)', iconColor: 'var(--icon-extended-teal-main)', text: 'var(--text-softer)' },
    },
    {
      label: 'Exempt / Salaried', count: exemptCount, filteredCount: extFilteredExemptCount, icon: 'RequisitionExemptSalariedBorderFilled', filterValue: 'exempt',
      unselected: { bg: 'var(--background-extended-yellow-subtle)', iconBg: 'var(--background-extended-yellow-main)', iconColor: 'var(--icon-softer)', text: 'var(--text-extended-yellow-main)' },
      selected: { bg: 'var(--background-extended-yellow-main)', iconBg: 'var(--background-paper-main)', iconColor: 'var(--icon-extended-yellow-main)', text: 'var(--text-softer)' },
    },
    {
      label: 'Contingent Worker', count: contingentCount, filteredCount: extFilteredContingentCount, icon: 'RequisitionContingentBorderFilled', filterValue: 'contingent',
      unselected: { bg: 'var(--background-extended-violet-subtle)', iconBg: 'var(--background-extended-violet-main)', iconColor: 'var(--icon-softer)', text: 'var(--text-extended-violet-main)' },
      selected: { bg: 'var(--background-extended-violet-main)', iconBg: 'var(--background-paper-main)', iconColor: 'var(--icon-extended-violet-main)', text: 'var(--text-softer)' },
    },
    {
      label: 'Confidential', count: confCount, filteredCount: extFilteredConfCount, icon: 'RequisitionConfidentialBorderFilled', filterValue: 'confidential',
      unselected: { bg: 'var(--background-extended-orange-subtle)', iconBg: 'var(--background-extended-orange-main)', iconColor: 'var(--icon-softer)', text: 'var(--text-extended-orange-main)' },
      selected: { bg: 'var(--background-extended-orange-main)', iconBg: 'var(--background-paper-main)', iconColor: 'var(--icon-extended-orange-main)', text: 'var(--text-softer)' },
    },
  ];


  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', gap: 'var(--spacing-24)' }}>
      {/* Row 1: Header — page title + Export + New Requisition */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--spacing-12)', flexWrap: 'wrap' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)', flexWrap: 'wrap' }}>
          <Typography
            className="font-style-16"
            sx={{ color: 'var(--text-primary-main)', lineHeight: 1.167 }}
          >
            Requisitions Tracker
          </Typography>
          <Typography
            className="font-style-9"
            sx={{ color: 'var(--text-primary-soft)' }}
          >
            {filteredRequisitions.length} {filteredRequisitions.length === 1 ? 'Record' : 'Records'}
          </Typography>
          {hasExternalFilters && (
            <IqorSecondaryButton className="font-style-9"
              size="small"
              endIcon={<CloseIcon />}
              onClick={() => {
                setQuickSearch('');
                setWidgetFilters(createDefaultFilters());
                setDraftFilters(createDefaultFilters());
                setEmptyApplyActive(false);
                setInlinePostingStatus([]);
                setInlineFromDate('');
                setInlineToDate('');
                setOpenFilterActive(false);
                setTypeFilter('none');
                setPage(0);
              }}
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
              data-testid="requisitions__clear-filters-button"
            >
              Clear Filters
            </IqorSecondaryButton>
          )}
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-12)' }}>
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
            data-testid="requisitions__job-library-button"
          >
            Jobs Library
          </IqorPrimaryButton>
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
                mask: `url("${DownloadBorderFilledUrl}") no-repeat center`,
                maskSize: 'contain',
                WebkitMask: `url("${DownloadBorderFilledUrl}") no-repeat center`,
                WebkitMaskSize: 'contain',
              }}
            />}
            onClick={() => exportRequisitionsToCSV(sortedRequisitions)}
            sx={{
              whiteSpace: 'nowrap',
              backgroundColor: 'transparent',
              color: 'var(--text-primary-main)',
              border: 'var(--stroke-1) solid var(--background-primary-main)',
              '&:hover': { backgroundColor: 'var(--action-primary-hovered-surface)' },
            }}
            data-testid="requisitions__export-button"
          >
            Export
          </IqorPrimaryButton>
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
                mask: `url("${NewBorderFilledUrl}") no-repeat center`,
                maskSize: 'contain',
                WebkitMask: `url("${NewBorderFilledUrl}") no-repeat center`,
                WebkitMaskSize: 'contain',
              }}
            />}
            onClick={() => setShowNewReqPage(true)}
            data-testid="requisitions__new-requisition-button"
            sx={{
              whiteSpace: 'nowrap',
              backgroundColor: 'var(--background-primary-main)',
              color: 'var(--text-softer)',
              border: 'var(--stroke-1) solid var(--background-primary-main)',
              '&:hover': {
                backgroundColor: 'var(--action-primary-hovered-surface)',
                color: 'var(--text-primary-main)',
                borderColor: 'var(--action-primary-hovered-surface)',
                '& .MuiButton-startIcon > span': {
                  backgroundColor: 'var(--icon-primary-main)',
                },
              },
            }}
          >
            New Requisition
          </IqorPrimaryButton>
        </Box>
      </Box>

      {/* Row 2: Filter cards */}
      <Box sx={{ display: 'flex', gap: 'var(--spacing-16)', flexWrap: 'wrap' }}>
        {summaryCards.map((card) => {
          const isActive = card.filterValue === 'all' ? openFilterActive : typeFilter === card.filterValue;
          const tokens = isActive ? card.selected : card.unselected;
          return (
          <Box
            key={card.label}
            data-testid={`requisitions__summary-card-${card.filterValue}`}
            onClick={() => {
              if (card.filterValue === 'all') {
                setOpenFilterActive((prev) => !prev);
              } else {
                setTypeFilter((prev) => (prev === card.filterValue ? 'none' : card.filterValue) as TypeFilter);
              }
              setPage(0);
            }}
            sx={{
              flex: 1,
              minWidth: "var(--spacing-192)",
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 'var(--spacing-12)',
              px: 'var(--spacing-24)',
              py: 'var(--spacing-16)',
              backgroundColor: tokens.bg,
              borderRadius: 'var(--border-radius-12)',
              cursor: 'pointer',
              transition: 'all 0.2s ease-in-out',
              '&:hover': {
                opacity: 0.85,
              },
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)' }}>
              <Box
                sx={{
                  width: 'var(--spacing-40)',
                  height: 'var(--spacing-40)',
                  borderRadius: 'var(--border-radius-pill)',
                  backgroundColor: tokens.iconBg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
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
                    backgroundColor: tokens.iconColor,
                    mask: `url("${iconMap[card.icon]}") no-repeat center`,
                    maskSize: 'contain',
                    WebkitMask: `url("${iconMap[card.icon]}") no-repeat center`,
                    WebkitMaskSize: 'contain',
                  }}
                />
              </Box>
              <Box
                className="font-style-12"
                sx={{ color: tokens.text }}
              >
                {card.label}
              </Box>
            </Box>
            <Box
              className="font-style-16"
              sx={{ color: tokens.text, flexShrink: 0, display: 'flex', alignItems: 'baseline', gap: "var(--spacing-2)" }}
            >
              {hasExternalFilters ? card.filteredCount : card.count}
            </Box>
          </Box>
          );
        })}
      </Box>

      {/* Row 3: Filters — search left + filter pills right */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--spacing-12)', flexWrap: 'wrap' }}>
        <TextField
          size="small"
          placeholder="Search By Requisition Details"
          value={quickSearch}
          onChange={(e) => { setQuickSearch(e.target.value); setPage(0); }}
          data-testid="requisitions__search-input"
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Box
                    component="span"
                    sx={{
                      display: 'inline-block',
                      width: "var(--spacing-20)",
                      height: "var(--spacing-20)",
                      minWidth: "var(--spacing-20)",
                      minHeight: "var(--spacing-20)",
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
            width: "var(--spacing-320)",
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
                '& .MuiInputAdornment-root .MuiSvgIcon-root': { color: 'var(--text-primary-main)' },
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
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)', flexWrap: 'wrap' }}>
          <Tooltip title="Advanced Search" arrow>
            <Badge
              badgeContent={activeFilterCount > 0 ? activeFilterCount : 0}
              invisible={activeFilterCount === 0}
              data-testid="requisitions__filter-active-badge"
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
                onClick={(e) => {
                  if (filterPanelOpen) {
                    setFilterPanelAnchorEl(null);
                  } else {
                    setDraftFilters({ ...widgetFilters });
                    setFilterPanelAnchorEl(e.currentTarget as HTMLElement);
                  }
                }}
                aria-label="Advanced Search"
                data-testid="requisitions__open-filters-button"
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
                  backgroundColor: filterPanelOpen ? 'var(--action-primary-hovered-surface)' : 'var(--background-primary-soft)',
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
            open={filterPanelOpen}
            onClose={() => setFilterPanelAnchorEl(null)}
            data-testid="requisitions__filters-drawer"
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
                setEmptyApplyActive(countActiveFilters(draftFilters) === 0);
                setPage(0);
                setFilterPanelAnchorEl(null);
              }}
              onClear={() => {
                setDraftFilters(createDefaultFilters());
                setWidgetFilters(createDefaultFilters());
                setEmptyApplyActive(false);
                setPage(0);
              }}
              onClose={() => setFilterPanelAnchorEl(null)}
              requisitions={requisitions}
              foundationObjects={foundationObjects}
            />
          </Drawer>
        </Box>
      </Box>

      <Box sx={{ display: 'flex', gap: 0, minWidth: 0, flex: 1, minHeight: 0, overflow: 'hidden' }}>
        <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <Box sx={{ flex: '0 1 auto', minHeight: 0, maxHeight: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <DataTable
              columns={columns}
              data={sortedRequisitions.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)}
              sortable
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={handleSort}
              stickyHeader
              containerSx={{
                flex: '0 1 auto',
                minHeight: 0,
                maxHeight: '100%',
                overflowY: 'auto',
                overflowX: 'auto',
                borderBottomLeftRadius: 0,
                borderBottomRightRadius: 0,
              }}
              testId="requisitions-table"
              emptyContent={
                <Box
                  sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 'var(--spacing-8)',
                    py: 'var(--spacing-24)',
                  }}
                >
                  <Box
                    component="span"
                    sx={{
                      display: 'inline-block',
                      width: "var(--spacing-48)",
                      height: "var(--spacing-48)",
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
                    No requisitions found
                  </Typography>
                </Box>
              }
            />
          </Box>
          <TablePagination
            component="div"
            className="font-style-9"
            data-testid="requisitions__pagination"
            count={filteredRequisitions.length}
            page={page}
            onPageChange={(_, newPage) => setPage(newPage)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
            rowsPerPageOptions={[5, 10, 25, 50]}
            slotProps={{
              toolbar: { className: 'font-style-9' },
              selectLabel: { className: 'font-style-9' },
              displayedRows: { className: 'font-style-9' },
              select: { className: 'font-style-9' },
              menuItem: { className: 'font-style-9' },
            }}
            sx={{
              flexShrink: 0,
              backgroundColor: 'var(--background-paper-main)',
              border: 'var(--stroke-1) solid var(--border-primary-subtle)',
              borderTop: 'none',
              borderBottomLeftRadius: 'var(--border-radius-12)',
              borderBottomRightRadius: 'var(--border-radius-12)',
              '& .MuiTablePagination-toolbar': { minHeight: "var(--spacing-44)"},
              '& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows, & .MuiTablePagination-select, & .MuiTablePagination-actions, & .MuiInputBase-root, & .MuiTablePagination-menuItem': {
                color: 'var(--text-neutral-main)',
              },
            }}
          />
        </Box>
      </Box>

      <Menu
        anchorEl={actionsAnchor?.element}
        open={actionsMenuOpen && Boolean(actionsAnchor)}
        onClose={handleActionsClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        TransitionProps={{ onExited: () => setActionsAnchor(null) }}
        slotProps={{
          paper: {
            sx: {
              borderRadius: 'var(--border-radius-8)',
              boxShadow: 'var(--shadow-5)',
              minWidth: "var(--spacing-176)",
              padding: 'var(--spacing-4)',
              '& .MuiList-root': {
                padding: 0,
              },
              '& .MuiMenuItem-root': {
                gap: 'var(--spacing-8)',
                padding: 'var(--spacing-8) var(--spacing-12)',
                borderRadius: 'var(--border-radius-8)',
                color: 'var(--text-primary-main)',
                '&:hover': {
                  backgroundColor: 'var(--action-primary-hovered)',
                },
                '&.Mui-focusVisible': {
                  backgroundColor: 'var(--action-primary-hovered)',
                },
              },
            },
          },
        }}
      >
        {actionsAnchor?.requisition ? (() => {
          const menuReq = actionsAnchor.requisition;
          const MAX_TOTAL = 4;
          const allMenuRowActions = getRowActions(menuReq);
          const jobPostingAction = allMenuRowActions.find((a) => a.key === 'job-posting');
          const closeAction = allMenuRowActions.find((a) => a.key === 'close');
          const cancelAction = allMenuRowActions.find((a) => a.key === 'cancel');
          const otherOverflowCount = allMenuRowActions.filter((a) =>
            a.key !== 'job-posting' &&
            a.key !== 'close' &&
            a.key !== 'cancel'
          ).length;
          const pinnedKeys: string[] = ['view-approvals'];
          if (jobPostingAction) pinnedKeys.push(jobPostingAction.key);
          pinnedKeys.push('clone');
          if (closeAction) pinnedKeys.push(closeAction.key);
          if (cancelAction) pinnedKeys.push(cancelAction.key);
          const willHaveViewMore = otherOverflowCount > 0 || pinnedKeys.length > MAX_TOTAL;
          const maxPinned = willHaveViewMore ? MAX_TOTAL - 1 : MAX_TOTAL;
          const visiblePinnedKeys = new Set(pinnedKeys.slice(0, maxPinned));
          const overflowedPinnedKeys = new Set(pinnedKeys.slice(maxPinned));
          const menuActions = allMenuRowActions.filter((a) => {
            if (overflowedPinnedKeys.has(a.key)) return true;
            if (visiblePinnedKeys.has(a.key)) return false;
            return (
              a.key !== 'job-posting' &&
              a.key !== 'close' &&
              a.key !== 'cancel'
            );
          });
          const items: React.ReactNode[] = [];
          menuActions.forEach((action, idx) => {
            const prev = idx > 0 ? menuActions[idx - 1] : null;
            if (prev && prev.key !== 'reassign' && action.key === 'reassign') {
              items.push(<Divider key={`div-${action.key}`} sx={{ my: 'var(--spacing-4)' }} />);
            }
            items.push(
              <MenuItem
                key={action.key}
                onClick={() => action.onSelect(menuReq)}
                disabled={action.disabled}
                data-testid={`requisitions__action-menu-item-${action.key}-${menuReq.requisitionId}`}
              >
                <Box
                  component="span"
                  sx={{
                    display: 'inline-block',
                    width: "var(--spacing-20)",
                    height: "var(--spacing-20)",
                    minWidth: "var(--spacing-20)",
                    minHeight: "var(--spacing-20)",
                    flexShrink: 0,
                    backgroundColor: action.iconColor,
                    mask: `url("${action.iconUrl}") no-repeat center`,
                    maskSize: 'contain',
                    WebkitMask: `url("${action.iconUrl}") no-repeat center`,
                    WebkitMaskSize: 'contain',
                  }}
                />
                {action.label}
              </MenuItem>
            );
          });
          return items;
        })() : null}
      </Menu>

      <ApprovalsDetailModal
        open={approvalsModalOpen}
        onClose={() => {
          setApprovalsModalOpen(false);
        }}
        onExited={() => {
          setSelectedRequisition(null);
        }}
        requisition={selectedRequisition}
        onUpdated={loadRequisitions}
      />

      <IqorModal
        open={approveModalOpen}
        onClose={() => { setApproveModalOpen(false); setSelectedRequisition(null); setApproveComment(''); }}
        title="Approve Requisition?"
        subtitle={`${selectedRequisition?.requisitionId || ''} \u00B7 ${selectedRequisition?.jobTitle || ''}`}
        testId="requisitions__approve-modal"
        actions={
          <>
            <IqorSecondaryButton onClick={() => { setApproveModalOpen(false); setSelectedRequisition(null); setApproveComment(''); }} data-testid="requisitions__approve-cancel-button">
              Cancel
            </IqorSecondaryButton>
            <IqorSuccessButton onClick={handleConfirmApprove} data-testid="requisitions__approve-confirm-button">Approve</IqorSuccessButton>
          </>
        }
      >
        <Box>
          <Typography className="font-style-10" sx={{ color: 'var(--text-harder)', mb: 'var(--spacing-4)' }}>Add a comment (optional)</Typography>
          <TextField
            placeholder="Enter an optional comment..."
            multiline
            rows={3}
            value={approveComment}
            onChange={(e) => setApproveComment(e.target.value)}
            fullWidth
            sx={formFieldSx}
            data-testid="requisitions__approve-comment-input"
          />
        </Box>
      </IqorModal>

      <IqorModal
        open={declineModalOpen}
        onClose={() => { setDeclineModalOpen(false); setSelectedRequisition(null); setDeclineReason(''); }}
        title="Reject Requisition?"
        subtitle={`${selectedRequisition?.requisitionId || ''} \u00B7 ${selectedRequisition?.jobTitle || ''}`}
        testId="requisitions__decline-modal"
        actions={
          <>
            <IqorSecondaryButton onClick={() => { setDeclineModalOpen(false); setSelectedRequisition(null); setDeclineReason(''); }} data-testid="requisitions__decline-cancel-button">
              Cancel
            </IqorSecondaryButton>
            <IqorDangerButton onClick={handleConfirmDecline} disabled={!declineReason.trim()} data-testid="requisitions__decline-confirm-button">
              Reject
            </IqorDangerButton>
          </>
        }
      >
        <Box>
          <Typography className="font-style-10" sx={{ color: 'var(--text-harder)', mb: 'var(--spacing-4)' }}>Reason (required)</Typography>
          <TextField
            placeholder="Provide a reason for this decision..."
            multiline
            rows={3}
            value={declineReason}
            onChange={(e) => setDeclineReason(e.target.value)}
            fullWidth
            sx={formFieldSx}
            data-testid="requisitions__decline-reason-input"
          />
        </Box>
      </IqorModal>

      <IqorModal
        open={cancelModalOpen}
        onClose={() => { setCancelModalOpen(false); setSelectedRequisition(null); setCancelReason(''); }}
        title="Cancel Requisition"
        subtitle={`${selectedRequisition?.requisitionId || ''} \u00B7 ${selectedRequisition?.jobTitle || ''}`}
        testId="requisitions__cancel-modal"
        actions={
          <>
            <IqorSecondaryButton onClick={() => { setCancelModalOpen(false); setSelectedRequisition(null); setCancelReason(''); }} data-testid="requisitions__cancel-back-button">
              Back
            </IqorSecondaryButton>
            <IqorPrimaryButton onClick={handleConfirmCancel} disabled={!cancelReason.trim()} data-testid="requisitions__cancel-confirm-button">
              Cancel Requisition
            </IqorPrimaryButton>
          </>
        }
      >
        <Box>
          <FormFieldLabel text="Cancellation Reason" required />
          <TextField
            placeholder="Provide a reason for cancelling this requisition..."
            multiline
            rows={3}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            fullWidth
            sx={formFieldSx}
            data-testid="requisitions__cancel-reason-input"
          />
        </Box>
      </IqorModal>

      <IqorModal
        open={shareDialogOpen}
        onClose={() => {
          setShareDialogOpen(false);
          setSelectedRequisition(null);
          setShareExpired(false);
        }}
        title="Share Requisition"
        subtitle={`${selectedRequisition?.requisitionId || ''} \u00B7 ${selectedRequisition?.jobTitle || ''}`}
        testId="requisitions__share-modal"
        actions={
          <IqorSecondaryButton
            onClick={() => {
              setShareDialogOpen(false);
              setSelectedRequisition(null);
              setShareExpired(false);
            }}
            data-testid="requisitions__share-close-button"
          >
            Close
          </IqorSecondaryButton>
        }
      >
        <Box>
          {shareExpired ? (
            <Box sx={{ textAlign: 'center', py: 'var(--spacing-24)' }} data-testid="share-expired-message">
              <Box
                component="span"
                sx={{
                  display: 'inline-block',
                  width: "var(--spacing-48)",
                  height: "var(--spacing-48)",
                  minWidth: "var(--spacing-48)",
                  minHeight: "var(--spacing-48)",
                  flexShrink: 0,
                  backgroundColor: 'var(--icon-warning-main)',
                  mask: `url("${WarningBorderFilledUrl}") no-repeat center`,
                  maskSize: 'contain',
                  WebkitMask: `url("${WarningBorderFilledUrl}") no-repeat center`,
                  WebkitMaskSize: 'contain',
                }}
              />
              <Box className="font-style-12" sx={{ color: 'var(--text-primary-main)', mt: 'var(--spacing-8)', mb: 'var(--spacing-4)' }}>
                Job Posting Expired
              </Box>
              <Box className="font-style-9" sx={{ color: 'var(--text-neutral-main)' }}>
                This job posting has expired. The application link is no longer available.
              </Box>
            </Box>
          ) : shareLink ? (
            <>
              <Box className="font-style-12" sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-8)', mt: 'var(--spacing-4)' }}>
                Job Posting Link
              </Box>
              <Box sx={{ display: 'flex', gap: 'var(--spacing-8)', alignItems: 'center', mb: 'var(--spacing-16)' }}>
                <TextField
                  fullWidth
                  value={shareLink}
                  InputProps={{ readOnly: true }}
                  size="small"
                  sx={formFieldSx}
                  data-testid="requisitions__share-link-input"
                />
                {shareCopied ? (
                  <IqorSuccessButton
                    onClick={handleCopyShareLink}
                    sx={{ minWidth: "var(--spacing-96)", whiteSpace: 'nowrap' }}
                    data-testid="requisitions__share-copied-button"
                  >
                    Copied!
                  </IqorSuccessButton>
                ) : (
                  <IqorPrimaryButton
                    onClick={handleCopyShareLink}
                    sx={{
                      minWidth: "var(--spacing-96)",
                      whiteSpace: 'nowrap',
                      backgroundColor: 'var(--background-primary-main)',
                      '&:hover': { backgroundColor: 'var(--background-primary-main)' },
                    }}
                    data-testid="requisitions__share-copy-button"
                  >
                    Copy Link
                  </IqorPrimaryButton>
                )}
              </Box>

              <Divider sx={{ mb: 'var(--spacing-16)' }} />

              <Box className="font-style-12" sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-8)' }}>
                Share via
              </Box>
              <Box sx={{ display: 'flex', gap: 'var(--spacing-8)' }}>
                <IqorPrimaryButton
                  onClick={handleShareViaEmail}
                  data-testid="requisitions__share-email-button"
                  startIcon={<Box
                    component="span"
                    sx={{
                      display: 'inline-block',
                      width: "var(--spacing-20)",
                      height: "var(--spacing-20)",
                      minWidth: "var(--spacing-18)",
                      minHeight: "var(--spacing-18)",
                      flexShrink: 0,
                      backgroundColor: 'var(--text-softer)',
                      mask: `url("${EmailBorderFilledUrl}") no-repeat center`,
                      maskSize: 'contain',
                      WebkitMask: `url("${EmailBorderFilledUrl}") no-repeat center`,
                      WebkitMaskSize: 'contain',
                    }}
                  />}
                  sx={{ flex: 1 }}
                >
                  Email
                </IqorPrimaryButton>
              </Box>
            </>
          ) : (
            <Box sx={{ textAlign: 'center', py: 'var(--spacing-24)' }}>
              <Box
                component="span"
                sx={{
                  display: 'inline-block',
                  width: "var(--spacing-48)",
                  height: "var(--spacing-48)",
                  minWidth: "var(--spacing-48)",
                  minHeight: "var(--spacing-48)",
                  flexShrink: 0,
                  backgroundColor: 'var(--icon-warning-main)',
                  mask: `url("${WarningBorderFilledUrl}") no-repeat center`,
                  maskSize: 'contain',
                  WebkitMask: `url("${WarningBorderFilledUrl}") no-repeat center`,
                  WebkitMaskSize: 'contain',
                }}
              />
              <Box className="font-style-12" sx={{ color: 'var(--text-primary-main)', mt: 'var(--spacing-8)', mb: 'var(--spacing-4)' }}>
                No Shareable Link Available
              </Box>
              <Box className="font-style-9" sx={{ color: 'var(--text-neutral-main)' }}>
                You need to create and publish a Job Posting first before you can share this requisition.
              </Box>
            </Box>
          )}
        </Box>
      </IqorModal>


      <CloseRequisitionModal
        open={closeModalOpen}
        onClose={() => {
          setCloseModalOpen(false);
          setSelectedRequisition(null);
        }}
        onConfirm={async (reason, comments) => {
          if (!selectedRequisition) return;
          try {
            const response = await fetch(`/api/requisitions/${selectedRequisition.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                ...selectedRequisition,
                status: 'Closed',
                approvals: [
                  ...(selectedRequisition.approvals || []),
                  {
                    action: 'Closed',
                    reason,
                    comments,
                    timestamp: new Date().toISOString(),
                  },
                ],
              }),
            });
            if (response.ok) {
              await loadRequisitions();
              setSuccessToast('Requisition has been closed successfully.');
            } else {
              setErrorToast('Failed to close requisition');
            }
          } catch (error) {
            console.error('Error closing requisition:', error);
            setErrorToast('Failed to close requisition');
          }
          setCloseModalOpen(false);
          setSelectedRequisition(null);
        }}
        requisition={selectedRequisition}
      />

      <JobDetailsModal
        open={jobDetailsModalOpen}
        onClose={() => {
          setJobDetailsModalOpen(false);
          setSelectedRequisition(null);
        }}
        onSave={async () => {
          await loadRequisitions();
        }}
        requisition={selectedRequisition}
      />

      <IqorModal
        open={discardDialog.open}
        onClose={closeDiscardDialog}
        disableEscapeKeyDown
        title="Discard unsaved changes?"
        testId="assign-candidate__discard-dialog"
        hideCloseButton
        sx={{ zIndex: 1400 }}
        actions={
          <>
            <IqorSecondaryButton
              onClick={closeDiscardDialog}
              data-testid="assign-candidate__discard-dialog-no"
            >
              No
            </IqorSecondaryButton>
            <IqorPrimaryButton
              onClick={confirmDiscardDialog}
              data-testid="assign-candidate__discard-dialog-yes"
            >
              Yes
            </IqorPrimaryButton>
          </>
        }
      >
        <Box data-testid="assign-candidate__discard-dialog-body">
          <Typography className="font-style-11" sx={{ color: 'var(--text-primary-main)' }}>
            Any unsaved changes will be lost. Do you want to continue?
          </Typography>
        </Box>
      </IqorModal>

      <Snackbar
        open={!!successToast}
        autoHideDuration={4000}
        onClose={() => setSuccessToast('')}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        data-testid="requisitions__success-snackbar"
      >
        <Alert onClose={() => setSuccessToast('')} severity="success" sx={{ width: '100%' }} data-testid="requisitions__success-alert">
          {successToast}
        </Alert>
      </Snackbar>

      <Snackbar
        open={!!errorToast}
        autoHideDuration={4000}
        onClose={() => setErrorToast('')}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        data-testid="requisitions__error-snackbar"
      >
        <Alert onClose={() => setErrorToast('')} severity="error" sx={{ width: '100%' }} data-testid="requisitions__error-alert">
          {errorToast}
        </Alert>
      </Snackbar>
      <JobLibraryDialog open={jobLibraryOpen} onClose={() => setJobLibraryOpen(false)} />
    </Box>
  );
}
