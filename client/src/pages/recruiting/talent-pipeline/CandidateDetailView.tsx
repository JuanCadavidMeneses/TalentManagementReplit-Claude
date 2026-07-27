import React, { useState, useEffect, useCallback, useRef } from 'react';
import JSZip from 'jszip';
import {
  Box,
  Typography,
  Avatar,
  Chip,
  Stepper,
  Step,
  StepLabel,
  Select,
  MenuItem,
  IconButton,
  Paper,
  TextField,
  Checkbox,
  FormControlLabel,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tooltip,
  Snackbar,
  Alert,
} from '@mui/material';
import { IqorCheckbox } from '@/components/IqorCheckbox';
import { EditLayout } from '../../../components/layout/EditLayout';
import {
  IqorModal,
  IqorPrimaryButton,
  IqorSecondaryButton,
  IqorDangerButton,
  IqorOutlinedDangerButton,
  IqorSuccessButton,
} from '@/components/iqorDialog';
import SingleDatePicker from '@/components/SingleDatePicker';
import { TabContainer, type TabDescriptor } from '../../../components/TabContainer';
import type { Candidate, CandidateDocument } from '../../../types/candidate';
import { PRESCREENING_DOCUMENTS, ALL_DOCUMENTS } from '../../../types/candidate';
import html2pdf from 'html2pdf.js';
import DOMPurify from 'dompurify';
import { OfferLetterStorage } from '../../../services/offerLetterStorage';
import type { OfferTemplate, TokenValue } from '../../../types/offerLetter';
import { replaceTokens, processConditionalBlocks, stripTokenHighlighting } from '../../../utils/tokenEngine';
import AdminBorderFilledUrl from '@/assets/icons/AdminBorderFilled.svg?url';
import AttachFileBorderFilledUrl from '@/assets/icons/AttachFileBorderFilled.svg?url';
import CheckSmallBorderFilledUrl from '@/assets/icons/CheckSmallBorderFilled.svg?url';
import CloseBorderFilledUrl from '@/assets/icons/CloseBorderFilled.svg?url';
import DownloadBorderFilledUrl from '@/assets/icons/DownloadBorderFilled.svg?url';
import DownloadFilledUrl from '@/assets/icons/DownloadFilled.svg?url';
import EditBorderFilledUrl from '@/assets/icons/EditBorderFilled.svg?url';
import EmailBorderFilledUrl from '@/assets/icons/EmailBorderFilled.svg?url';
import GenerateLetterBorderFilledUrl from '@/assets/icons/GenerateLetterBorderFilled.svg?url';
import PreviewBorderFilledUrl from '@/assets/icons/PreviewBorderFilled.svg?url';
import ProgramPortalBorderFilledUrl from '@/assets/icons/ProgramPortalBorderFilled.svg?url';
import StarBorderFilledUrl from '@/assets/icons/StarBorderFilled.svg?url';
import UploadBorderFilledUrl from '@/assets/icons/UploadBorderFilled.svg?url';
import UploadFilledUrl from '@/assets/icons/UploadFilled.svg?url';
import UserSecurityBorderFilledUrl from '@/assets/icons/UserSecurityBorderFilled.svg?url';

interface RequisitionSummary {
  requisitionId: string;
  numberOfOpenings: string;
  fte?: string;
  jobTitle?: string;
  workLocation?: string;
  status?: string;
}

interface CandidateDetailViewProps {
  candidate: Candidate;
  onBack: () => void;
  onOpenPortal?: (candidateId: string) => void;
  onOpenPrehire?: (candidateId: string) => void;
  onGenerateVerbalOffer?: (candidateId: string) => void;
  onCreateLegalOffer?: (candidateId: string) => void;
  requisitions?: RequisitionSummary[];
  onRequisitionChange?: (candidateId: string, newReqId: string) => void;
  initialTab?: number;
  onTabChange?: (tab: number) => void;
  pipelineMode?: string;
  selectedCandidate?: any;
  fullCandidates?: Candidate[];
  pipelineContext?: any;
  onNavigateToCandidate?: (candidateId: string, tab?: number) => void;
}

interface OfferRecord {
  id: string;
  candidateId: string;
  offerType: string;
  jobTitle: string;
  salary?: string;
  templateId?: string;
  recruiter?: string;
  fileName: string;
  filePath?: string;
  status: string;
  sentDate?: Date;
  acceptedDate?: Date;
  rejectedDate?: Date;
  createdAt: Date;
  metadata?: any;
}

export function CandidateDetailView({ candidate, onBack, onOpenPortal, onOpenPrehire, onGenerateVerbalOffer, onCreateLegalOffer, requisitions = [], onRequisitionChange, initialTab = 0, onTabChange, pipelineMode = 'Agent/Hourly' }: CandidateDetailViewProps) {
  const PREHIRE_VALIDATION_STATES = [
    'PreHire Validation',
    'Ready for Hire',
    'New Hire',
    'Rejected / Withdraw'
  ];
  
  const showPrehireButton = PREHIRE_VALIDATION_STATES.includes(candidate.status);
  
  const maxTabIndex = 5;
  
  const validatedInitialTab = initialTab > maxTabIndex ? 0 : initialTab;
  
  const [selectedTab, setSelectedTab] = useState(validatedInitialTab);
  
  // Track previous initialTab value to detect real prop changes
  const prevInitialTabRef = useRef(initialTab);
  
  // Sync with initialTab when it changes (but preserve current selection if still valid)
  useEffect(() => {
    const initialTabChanged = prevInitialTabRef.current !== initialTab;
    
    setSelectedTab(prev => {
      // If initialTab prop actually changed, use the new value (if valid)
      if (initialTabChanged) {
        prevInitialTabRef.current = initialTab;
        return initialTab > maxTabIndex ? 0 : initialTab;
      }
      // Otherwise preserve current selection if it's still valid, or reset to 0 if invalid
      return prev > maxTabIndex ? 0 : prev;
    });
  }, [initialTab, maxTabIndex]);
  
  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    // Only allow tab change if the tab index is valid
    if (newValue <= maxTabIndex) {
      setSelectedTab(newValue);
      if (onTabChange) {
        onTabChange(newValue);
      }
    }
  };
  const [selectedApplication, setSelectedApplication] = useState(candidate.applicationId);
  const [loadedOffers, setLoadedOffers] = useState<OfferRecord[]>([]);
  const [loadingOffers, setLoadingOffers] = useState(false);
  
  const [profilePhoto, setProfilePhoto] = useState<string | null>(candidate.profilePhoto || null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('photo', file);
    try {
      const res = await fetch(`/api/candidates/${candidate.candidateId}/profile-photo`, {
        method: 'POST',
        body: formData,
      });
      if (res.ok) {
        const data = await res.json();
        setProfilePhoto(data.profilePhoto);
        setSnackbar({ open: true, message: 'Profile photo uploaded successfully.', severity: 'success' });
      } else {
        throw new Error('Upload failed');
      }
    } catch (err) {
      console.error('Failed to upload photo:', err);
      setSnackbar({ open: true, message: 'Failed to upload profile photo. Please try again.', severity: 'error' });
    }
    if (photoInputRef.current) photoInputRef.current.value = '';
  };
  
  // Notes & Communication states
  const [addNoteModalOpen, setAddNoteModalOpen] = useState(false);
  const [sendEmailModalOpen, setSendEmailModalOpen] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [emailTemplate, setEmailTemplate] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailMessage, setEmailMessage] = useState('');
  const [requestDocumentUpload, setRequestDocumentUpload] = useState(false);
  
  // Background Check states
  const [createBGCModalOpen, setCreateBGCModalOpen] = useState(false);
  const [bgcDocuments, setBgcDocuments] = useState<Array<{
    documentType: string;
    orderId: string;
    vendorName: string;
    requestDate: string;
    completionDate: string;
    result: string;
    comment: string;
  }>>([]);

  // Document Verification states
  const [verificationModalOpen, setVerificationModalOpen] = useState(false);
  const [selectedDocForVerification, setSelectedDocForVerification] = useState<any>(null);
  const [verificationStatus, setVerificationStatus] = useState('');
  const [verificationNotes, setVerificationNotes] = useState('');
  const [documentVerifications, setDocumentVerifications] = useState<{[key: string]: string}>({});

  // AI Document Verification states
  const [aiVerificationResults, setAiVerificationResults] = useState<{[key: string]: {
    status: 'pending' | 'analyzing' | 'validated' | 'rejected';
    confidence: number;
    findings: string[];
    analyzedAt?: string;
  }}>({});
  const [aiVerifyingAll, setAiVerifyingAll] = useState(false);
  const [aiVerifyingDoc, setAiVerifyingDoc] = useState<string | null>(null);

  // Interview Details Modal states
  const [addInterviewDetailsModalOpen, setAddInterviewDetailsModalOpen] = useState(false);
  const [interviewCategory, setInterviewCategory] = useState('Interview');
  const [primaryInterviewer, setPrimaryInterviewer] = useState('');
  const [meetingLink, setMeetingLink] = useState('');
  const [sendCopyTo, setSendCopyTo] = useState('');
  const [overallRating, setOverallRating] = useState(0);
  const [recommendation, setRecommendation] = useState('');

  // Upload Documents states
  const [uploadDocumentsModalOpen, setUploadDocumentsModalOpen] = useState(false);
  const [selectedDocumentTypes, setSelectedDocumentTypes] = useState<string[]>([]);
  const [customDocumentName, setCustomDocumentName] = useState('');
  const [additionalDocuments, setAdditionalDocuments] = useState<string[]>([]);
  
  // Offer Preview Modal States
  const [offerPreviewModalOpen, setOfferPreviewModalOpen] = useState(false);
  const [selectedOfferForPreview, setSelectedOfferForPreview] = useState<OfferRecord | null>(null);
  const [previewHtml, setPreviewHtml] = useState('');
  
  const [timelineEvents, setTimelineEvents] = useState<any[]>([]);
  const [loadingTimeline, setLoadingTimeline] = useState(false);
  
  const [editInfoMode, setEditInfoMode] = useState(false);
  const [editInfoLoading, setEditInfoLoading] = useState(false);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({ open: false, message: '', severity: 'success' });
  const [editedInfo, setEditedInfo] = useState({
    email: candidate.email || '',
    phone: candidate.phone || '',
    preferredName: candidate.preferredName || '',
    dateOfBirth: candidate.dateOfBirth || '',
    nationalId: candidate.nationalId || '',
    workLocation: candidate.workLocation || '',
  });
  
  const isRehire = candidate.hireType === 'Rehire';
  const isNewHire = candidate.hireType === 'New Hire' || !candidate.hireType;
  
  const handleSaveEditedInfo = async () => {
    setEditInfoLoading(true);
    try {
      const updatePayload: Record<string, any> = {
        phone: editedInfo.phone,
        preferredName: editedInfo.preferredName,
        dateOfBirth: editedInfo.dateOfBirth,
        nationalId: editedInfo.nationalId,
        workLocation: editedInfo.workLocation,
      };
      
      if (isNewHire) {
        updatePayload.email = editedInfo.email;
      }
      
      const response = await fetch(`/api/candidates/${candidate.candidateId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatePayload),
      });
      
      if (!response.ok) throw new Error('Failed to update candidate info');
      
      await fetch(`/api/candidates/${candidate.id}/timeline`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventType: 'field_edit',
          fieldName: 'personal_info',
          fromValue: '',
          toValue: 'Updated via Candidate Detail View',
          performedBy: 'Recruiter',
          performedByRole: 'Recruiter',
          notes: 'Personal information edited from candidate detail view',
        }),
      });
      
      setEditInfoMode(false);
      setSnackbar({ open: true, message: 'Candidate information saved successfully.', severity: 'success' });
      setTimeout(() => window.location.reload(), 800);
    } catch (error) {
      console.error('Error saving candidate info:', error);
      setSnackbar({ open: true, message: 'Failed to save candidate information. Please try again.', severity: 'error' });
    } finally {
      setEditInfoLoading(false);
    }
  };

  const fetchTimeline = useCallback(async () => {
    setLoadingTimeline(true);
    try {
      const response = await fetch(`/api/candidates/${candidate.id}/timeline`);
      if (response.ok) {
        const data = await response.json();
        setTimelineEvents(data);
      }
    } catch (error) {
      console.error('Error fetching timeline:', error);
    } finally {
      setLoadingTimeline(false);
    }
  }, [candidate.id]);

  useEffect(() => {
    fetchTimeline();
  }, [fetchTimeline]);

  useEffect(() => {
    const positionName = candidate.positionApplied || candidate.currentJobTitle || 'Position';
    const templates: Record<string, { subject: string; message: string }> = {
      interview_invitation: {
        subject: `Interview Invitation - ${positionName}`,
        message: `Dear ${candidate.fullName},\n\nWe are pleased to invite you for an interview for the ${positionName} role at our company.\n\nPlease let us know your availability for the upcoming week.\n\nBest regards,\nHR Team`,
      },
      offer_letter: {
        subject: `Offer Letter - ${positionName}`,
        message: `Dear ${candidate.fullName},\n\nWe are excited to extend an offer for the ${positionName} role.\n\nPlease find attached your offer letter with details about compensation and benefits.\n\nBest regards,\nHR Team`,
      },
      document_request: {
        subject: `Document Request - ${candidate.candidateId}`,
        message: `Dear ${candidate.fullName},\n\nWe kindly request that you submit the following documents to complete your application process:\n\n- Government ID\n- Proof of Address\n- Educational Certificates\n\nPlease upload these documents through your candidate portal.\n\nBest regards,\nHR Team`,
      },
      rejection: {
        subject: `Application Status Update - ${positionName}`,
        message: `Dear ${candidate.fullName},\n\nThank you for your interest in the ${positionName} role and for taking the time to go through our application process.\n\nAfter careful consideration, we regret to inform you that we will not be moving forward with your application at this time. This decision was not easy, as we had many qualified candidates.\n\nWe encourage you to apply for future opportunities that match your skills and experience.\n\nWe wish you the best in your career endeavors.\n\nBest regards,\nHR Team`,
      },
      withdrawal: {
        subject: `Withdrawal Confirmation - ${candidate.candidateId}`,
        message: `Dear ${candidate.fullName},\n\nWe have received and processed your request to withdraw your application for the ${positionName} role.\n\nWe understand that circumstances change, and we respect your decision. Your application has been closed in our system.\n\nShould you wish to reapply in the future, please don't hesitate to reach out.\n\nWe wish you the best in your future endeavors.\n\nBest regards,\nHR Team`,
      },
      status_update: {
        subject: `Application Status Update - ${positionName}`,
        message: `Dear ${candidate.fullName},\n\nWe wanted to provide you with an update on your application for the ${positionName} role.\n\nYour application is currently in the "${candidate.status}" stage of our hiring process.\n\nWe appreciate your patience and will keep you informed of any further developments.\n\nBest regards,\nHR Team`,
      },
    };

    if (emailTemplate && templates[emailTemplate]) {
      setEmailSubject(templates[emailTemplate].subject);
      setEmailMessage(templates[emailTemplate].message);
    }
  }, [emailTemplate, candidate]);

  const pipelineSteps = [
    { label: 'Prescreening', number: 1 },
    { label: 'PreOffer\nDocuments', number: 2 },
    { label: 'Verbal\nOffer/ Offer\nSummary', number: 3 },
    { label: 'Offer\n(Legal)', number: 4 },
    { label: 'Pre\nOnboarding', number: 5 },
    { label: 'Background\nCheck', number: 6 },
    { label: 'PreHire\nValidation', number: 7 },
    { label: 'Ready for\nHire', number: 8 },
    { label: 'New Hire', number: 9 },
  ];

  const getActiveStep = (status: string): number => {
    const statusMap: { [key: string]: number } = {
      'Prescreening': 0,
      'Preoffer Docs': 1,
      'Verbal Offer': 2,
      'Offer (Legal)': 3,
      'PreOnboarding': 4,
      'Background Check': 5,
      'PreHire Validation': 6,
      'Ready for Hire': 7,
      'New Hire': 8,
    };
    return statusMap[status] || 0;
  };

  const activeStep = getActiveStep(candidate.status);

  const getInitials = (name: string): string => {
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };
  
  const getDocumentsForCandidate = (): CandidateDocument[] => {
    // For Prescreening and Preoffer Docs: show only 2 documents
    if (candidate.status === 'Prescreening' || candidate.status === 'Preoffer Docs') {
      return PRESCREENING_DOCUMENTS.map((doc, index) => ({
        id: `doc-${index}`,
        name: doc.name,
        mandatory: doc.mandatory,
        status: 'Uploaded' as const,
        fileName: `${doc.name.substring(0, 20)}.pdf`,
        uploadedDate: '4/1/2024',
      }));
    }

    // For Verbal Offer and Legal Offer: show all 13, but the 11 additional ones are Pending
    if (candidate.status === 'Verbal Offer' || candidate.status === 'Offer (Legal)') {
      return ALL_DOCUMENTS.map((doc, index) => ({
        id: `doc-${index}`,
        name: doc.name,
        mandatory: doc.mandatory,
        status: index < 2 ? ('Uploaded' as const) : ('Pending' as const),
        fileName: index < 2 ? `${doc.name.substring(0, 20)}.pdf` : undefined,
        uploadedDate: index < 2 ? '4/1/2024' : undefined,
      }));
    }

    // For all other statuses: show all 13 documents as uploaded
    return ALL_DOCUMENTS.map((doc, index) => ({
      id: `doc-${index}`,
      name: doc.name,
      mandatory: doc.mandatory,
      status: 'Uploaded' as const,
      fileName: `${doc.name.substring(0, 20)}.pdf`,
      uploadedDate: '4/1/2024',
    }));
  };

  const handleAddNote = () => {
    setNoteText('');
    setAddNoteModalOpen(false);
  };

  const handleSendEmail = () => {
    setEmailTemplate('');
    setEmailSubject('');
    setEmailMessage('');
    setRequestDocumentUpload(false);
    setSendEmailModalOpen(false);
  };

  const handleAddBGCDocument = () => {
    setBgcDocuments([...bgcDocuments, {
      documentType: '',
      orderId: '',
      vendorName: '',
      requestDate: '',
      completionDate: '',
      result: '',
      comment: '',
    }]);
  };

  const handleRemoveBGCDocument = (index: number) => {
    setBgcDocuments(bgcDocuments.filter((_, i) => i !== index));
  };

  const handleSaveBGCRecord = () => {
    setBgcDocuments([]);
    setCreateBGCModalOpen(false);
  };

  const handleOpenVerificationModal = (doc: any) => {
    setSelectedDocForVerification(doc);
    setVerificationStatus(doc.status);
    setVerificationNotes('');
    setVerificationModalOpen(true);
  };

  const handleSaveVerification = () => {
    if (selectedDocForVerification) {
      setDocumentVerifications({
        ...documentVerifications,
        [selectedDocForVerification.fileName]: verificationStatus,
      });
    }
    setVerificationModalOpen(false);
    setSelectedDocForVerification(null);
    setVerificationStatus('');
    setVerificationNotes('');
  };

  const simulateAiAnalysis = (doc: CandidateDocument): Promise<{
    status: 'validated' | 'rejected';
    confidence: number;
    findings: string[];
  }> => {
    return new Promise((resolve) => {
      const delay = 1200 + Math.random() * 1800;
      setTimeout(() => {
        const docRules: Record<string, { validRate: number; checks: string[] }> = {
          'Government ID': { validRate: 0.95, checks: ['Photo present', 'Name matches application', 'ID not expired', 'Hologram/security features visible'] },
          'SSS ID / UMID': { validRate: 0.92, checks: ['SSS number format valid', 'Name matches', 'Photo matches profile'] },
          'TIN ID': { validRate: 0.90, checks: ['TIN format verified (XXX-XXX-XXX-XXX)', 'Name matches application'] },
          'NBI Clearance': { validRate: 0.88, checks: ['Clearance date within 6 months', 'No derogatory records', 'QR code verified'] },
          'Birth Certificate': { validRate: 0.93, checks: ['PSA authenticated', 'Name matches', 'Date of birth consistent'] },
          'Diploma / TOR': { validRate: 0.85, checks: ['School seal present', 'Graduation date verified', 'Degree matches application'] },
          'Resume / CV': { validRate: 0.97, checks: ['Contact info present', 'Work history listed', 'Format readable'] },
          'Pre-employment Medical': { validRate: 0.90, checks: ['Medical facility certified', 'Results within 3 months', 'All tests complete'] },
          'Drug Test Results': { validRate: 0.91, checks: ['Accredited lab', 'Results negative', 'Date within 30 days'] },
          'Police Clearance': { validRate: 0.89, checks: ['Issuing authority verified', 'No criminal record', 'Valid date range'] },
          'Barangay Clearance': { validRate: 0.94, checks: ['Barangay seal present', 'Resident info matches', 'Date valid'] },
          'Marriage Certificate': { validRate: 0.92, checks: ['PSA authenticated', 'Names match records'] },
          'Dependents Birth Certificate': { validRate: 0.91, checks: ['PSA authenticated', 'Parent name matches employee'] },
        };
        const rule = docRules[doc.name] || { validRate: 0.90, checks: ['Document readable', 'Format acceptable', 'Content verified'] };
        const isValid = Math.random() < rule.validRate;
        const confidence = isValid
          ? 85 + Math.random() * 14
          : 30 + Math.random() * 35;
        const findings = isValid
          ? [...rule.checks.map(c => `✓ ${c}`)]
          : [
              ...rule.checks.slice(0, Math.ceil(rule.checks.length * 0.6)).map(c => `✓ ${c}`),
              `✗ ${rule.checks[rule.checks.length - 1]} — needs review`,
            ];
        resolve({
          status: isValid ? 'validated' : 'rejected',
          confidence: Math.round(confidence * 10) / 10,
          findings,
        });
      }, delay);
    });
  };

  const handleAiVerifySingle = async (doc: CandidateDocument) => {
    if (doc.status !== 'Uploaded') return;
    const docKey = doc.id;
    setAiVerifyingDoc(docKey);
    setAiVerificationResults(prev => ({
      ...prev,
      [docKey]: { status: 'analyzing', confidence: 0, findings: [] },
    }));
    const result = await simulateAiAnalysis(doc);
    const now = new Date();
    setAiVerificationResults(prev => ({
      ...prev,
      [docKey]: {
        ...result,
        analyzedAt: `${now.toLocaleDateString()} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      },
    }));
    if (result.status === 'validated') {
      setDocumentVerifications(prev => ({
        ...prev,
        [doc.fileName || doc.id]: 'Validated',
      }));
    }
    setAiVerifyingDoc(null);
  };

  const handleDownloadAllDocuments = useCallback(async () => {
    const documents = getDocumentsForCandidate();
    const uploadedDocs = documents.filter(d => d.fileName && d.status !== 'Pending');
    if (uploadedDocs.length === 0) return;
    try {
      const zip = new JSZip();
      uploadedDocs.forEach(doc => {
        const content = `Document: ${doc.name}\nFile: ${doc.fileName}\nStatus: ${doc.status}\nUploaded: ${doc.uploadedDate || 'N/A'}\nCandidate: ${candidate.fullName} (${candidate.candidateId})`;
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
    } catch (err) {
      console.error('Failed to generate ZIP:', err);
    }
  }, [candidate]);

  const handleAiVerifyAll = async () => {
    const documents = getDocumentsForCandidate();
    const uploadedDocs = documents.filter(d => d.status === 'Uploaded' && !aiVerificationResults[d.id]?.analyzedAt);
    if (uploadedDocs.length === 0) return;
    setAiVerifyingAll(true);
    for (const doc of uploadedDocs) {
      const docKey = doc.id;
      setAiVerifyingDoc(docKey);
      setAiVerificationResults(prev => ({
        ...prev,
        [docKey]: { status: 'analyzing', confidence: 0, findings: [] },
      }));
      const result = await simulateAiAnalysis(doc);
      const now = new Date();
      setAiVerificationResults(prev => ({
        ...prev,
        [docKey]: {
          ...result,
          analyzedAt: `${now.toLocaleDateString()} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
        },
      }));
      if (result.status === 'validated') {
        setDocumentVerifications(prev => ({
          ...prev,
          [doc.fileName || doc.id]: 'Validated',
        }));
      }
    }
    setAiVerifyingDoc(null);
    setAiVerifyingAll(false);
  };

  const handleVerificationChange = (fileName: string, newStatus: string) => {
    setDocumentVerifications({
      ...documentVerifications,
      [fileName]: newStatus,
    });
  };

  const getVerificationStatus = (fileName: string, defaultStatus: string) => {
    return documentVerifications[fileName] || defaultStatus;
  };

  const handleAddCustomDocument = () => {
    const trimmed = customDocumentName.trim();
    if (trimmed && !additionalDocuments.includes(trimmed) && !ALL_DOCUMENTS.some(d => d.name === trimmed)) {
      setAdditionalDocuments(prev => [...prev, trimmed]);
      setSelectedDocumentTypes(prev => [...prev, trimmed]);
      setCustomDocumentName('');
    }
  };

  const handleRemoveCustomDocument = (docName: string) => {
    setAdditionalDocuments(prev => prev.filter(d => d !== docName));
    setSelectedDocumentTypes(prev => prev.filter(d => d !== docName));
  };

  const handleUploadDocument = () => {
    setSelectedDocumentTypes([]);
    setAdditionalDocuments([]);
    setCustomDocumentName('');
    setUploadDocumentsModalOpen(false);
  };

  // Generate HTML for offer preview using tokenEngine
  const generateOfferHtml = async (offer: OfferRecord): Promise<string> => {
    try {
      if (!offer.templateId) {
        return `<div style="padding: var(--spacing-20);"><h2>${offer.offerType} Offer</h2><p>Job Title: ${offer.jobTitle}</p><p>Salary: ${offer.salary}</p></div>`;
      }

      const template = await OfferLetterStorage.getById(offer.templateId);
      if (!template || !template.html) {
        return `<div style="padding: var(--spacing-20);"><h2>${offer.offerType} Offer</h2><p>Job Title: ${offer.jobTitle}</p><p>Salary: ${offer.salary}</p></div>`;
      }

      // Prepare token values using the tokenEngine
      const nameParts = candidate.fullName.split(' ');
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || '';
      
      const today = new Date();
      const formattedToday = today.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' });
      
      // Build comprehensive token values object using real candidate/offer data
      const tokenValues: TokenValue = {
        CANDIDATE_FIRST_NAME: firstName,
        CANDIDATE_LAST_NAME: lastName,
        CANDIDATE_FULL_NAME: candidate.fullName,
        JOB_TITLE: offer.jobTitle,
        SALARY: offer.salary || '',
        ANNUAL_SALARY: offer.salary || '',
        TODAY: formattedToday,
        OFFER_DATE: offer.sentDate ? new Date(offer.sentDate).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' }) : formattedToday,
        START_DATE: offer.metadata?.startDate || candidate.targetHireDate || '',
        RECRUITER_NAME: offer.recruiter || candidate.requisitionOwner || '',
        COMPANY_NAME: candidate.client || '',
        WORK_LOCATION: candidate.workLocation || '',
        REPORTS_TO: candidate.hiringManager || '',
        CANDIDATE_EMAIL: candidate.email || '',
        CANDIDATE_PHONE: candidate.phone || '',
        POSITION: candidate.positionApplied || offer.jobTitle || '',
        DEPARTMENT: candidate.functionalArea || '',
        GEO_REGION: candidate.geoRegion || '',
      };

      // Strip editor highlighting from tokens, then replace with real values
      let html = replaceTokens(stripTokenHighlighting(template.html), tokenValues, template.tokens, 'en-US');
      
      // Process conditional blocks
      html = processConditionalBlocks(html, tokenValues);

      return DOMPurify.sanitize(html);
    } catch (error) {
      console.error('Error generating offer HTML:', error);
      return `<div style="padding: var(--spacing-20);"><h2>${offer.offerType} Offer</h2><p>Job Title: ${offer.jobTitle}</p><p>Salary: ${offer.salary}</p></div>`;
    }
  };

  // Handle View button click
  const handleViewOffer = async (offer: OfferRecord) => {
    setSelectedOfferForPreview(offer);
    const html = await generateOfferHtml(offer);
    setPreviewHtml(html);
    setOfferPreviewModalOpen(true);
  };

  // Handle Download button click
  const handleDownloadOffer = async (offer: OfferRecord) => {
    const html = await generateOfferHtml(offer); // Already sanitized
    const element = document.createElement('div');
    element.innerHTML = html;
    
    // Clean up signature image styling - remove blue backgrounds and borders, prevent page break
    const signatureImageDivs = element.querySelectorAll('[data-component-type="signatureImage"]');
    signatureImageDivs.forEach((div: Element) => {
      const htmlDiv = div as HTMLElement;
      htmlDiv.style.background = 'transparent';
      htmlDiv.style.backgroundColor = 'transparent';
      htmlDiv.style.border = 'none';
      htmlDiv.style.padding = '0';
      htmlDiv.style.borderRadius = '0';
      htmlDiv.style.pageBreakInside = 'avoid';
      htmlDiv.style.breakInside = 'avoid';
    });
    
    const allImages = element.querySelectorAll('img');
    allImages.forEach((img: Element) => {
      const htmlImg = img as HTMLElement;
      htmlImg.style.pageBreakInside = 'avoid';
      htmlImg.style.breakInside = 'avoid';
    });
    
    const opt = {
      margin: 0.5,
      filename: offer.fileName || `${offer.offerType}_Offer_${candidate.fullName.replace(/\s+/g, '_')}.pdf`,
      image: { type: 'jpeg' as const, quality: 0.98 },
      html2canvas: { scale: 2 },
      jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' as const },
      pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
    };

    html2pdf().set(opt).from(element).save();
  };

  const loadOffersFromDB = useCallback(async () => {
    setLoadingOffers(true);
    try {
      const response = await fetch(`/api/candidates/${candidate.id}/offers`);
      if (response.ok) {
        const offers = await response.json();
        setLoadedOffers(offers);
      }
    } catch (error) {
      console.error('Error loading offers:', error);
    } finally {
      setLoadingOffers(false);
    }
  }, [candidate.id]);

  useEffect(() => {
    loadOffersFromDB();
  }, [loadOffersFromDB]);

  useEffect(() => {
    if (selectedTab === 3) {
      loadOffersFromDB();
    }
  }, [selectedTab, loadOffersFromDB]);

  // Mock data for notes and communications
  const notes = [
    {
      date: 'October 23, 2025',
      note: 'Strong technical background, excellent communication skills during screening',
      addedBy: 'Dutt Bhawani',
      role: 'Talent Acquisition',
    },
    {
      date: 'October 23, 2025',
      note: 'Technical assessment: 85/100, high cultural fit potential',
      addedBy: 'Dutt Bhawani',
      role: 'Talent Acquisition',
    },
    {
      date: 'October 23, 2025',
      note: 'Need to verify education credentials and check references',
      addedBy: 'Dutt Bhawani',
      role: 'Talent Acquisition',
    },
  ];

  const communications = [
    {
      date: 'December 31, 2023',
      communication: 'Candidate considered for Agent role - Proposed changes for agent position',
      addedBy: 'Sarah Martinez',
      role: 'Talent Acquisition',
      category: 'System',
    },
    {
      date: 'January 1, 2024',
      communication: 'Document requirements sent - Upload requirements list delivered',
      addedBy: 'Dutt Bhawani',
      role: 'Talent Acquisition',
      category: 'System',
    },
    {
      date: 'January 4, 2024',
      communication: 'Verbal offer sent - Compensation package delivered',
      addedBy: 'Sarah Martinez',
      role: 'Talent Acquisition',
      category: 'Offer',
    },
    {
      date: 'January 9, 2024',
      communication: 'Offer accepted by candidate - Verbal acceptance confirmed',
      addedBy: 'Hanna Smith',
      role: 'Candidate Response',
      category: 'Candidate',
    },
  ];

  // Mock data for offers
  const offers = loadedOffers.map(offer => ({
    type: offer.offerType,
    jobTitle: offer.jobTitle,
    salary: offer.salary || 'N/A',
    status: `${offer.status}${offer.acceptedDate ? ` (${new Date(offer.acceptedDate).toLocaleDateString()} - Recruiter: ${offer.recruiter || 'Grace Garay'})` : offer.rejectedDate ? ` (${new Date(offer.rejectedDate).toLocaleDateString()} - Recruiter: ${offer.recruiter || 'Grace Garay'})` : ''}`,
    statusType: offer.acceptedDate ? 'accepted' : offer.rejectedDate ? 'rejected' : 'pending',
    fullOffer: offer, // Keep reference to full offer data
  }));

  // Mock data for background check activities
  const bgcActivities = [
    {
      orderId: 'BGC-2024-203',
      docs: '3 docs',
      vendor: 'Checkr',
      vendorType: 'Background Check',
      result: 'Pass',
      date: 'Apr 19, 2024',
      addedBy: 'Dutt Bhawani',
    },
    {
      orderId: 'BGC-2024-204',
      docs: '2 docs',
      vendor: 'First Advantage',
      vendorType: 'Background Check',
      result: 'Pass',
      date: 'Apr 24, 2024',
      addedBy: 'Dutt Bhawani',
    },
  ];

  // Render functions for each tab
  const renderCandidateSummaryTab = () => {
    return (
      <>
        <Box sx={{ display: 'flex', gap: 'var(--spacing-8)' }}>
          {/* Candidate Summary */}
          <Box
            sx={{
              flex: 1,
              background: 'var(--background-paper-main)',
              border: 'var(--stroke-1) solid var(--border-neutral-soft)',
              borderRadius: 'var(--border-radius-10)',
              padding: 'var(--spacing-14) var(--spacing-16)',
            }}
          >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 'var(--spacing-8)' }}>
              <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)'}}>
                Personal Information
              </Typography>
              {!editInfoMode ? (
                <Tooltip title="Edit candidate information">
                  <IconButton
                    data-testid="candidate-detail-view__edit-info-button"
                    onClick={() => setEditInfoMode(true)}
                    sx={{
                      color: 'var(--text-neutral-main)',
                      '&:hover': { color: 'var(--text-primary-main)', backgroundColor: 'var(--background-primary-subtle)' },
                    }}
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
                        backgroundColor: 'currentColor',
                        mask: `url("${EditBorderFilledUrl}") no-repeat center`,
                        maskSize: 'contain',
                        WebkitMask: `url("${EditBorderFilledUrl}") no-repeat center`,
                        WebkitMaskSize: 'contain',
                      }}
                    />
                  </IconButton>
                </Tooltip>
              ) : (
                <Box sx={{ display: 'flex', gap: 'var(--spacing-2)' }}>
                  <IqorSecondaryButton
                    size="small"
                    onClick={() => {
                      setEditInfoMode(false);
                      setEditedInfo({
                        email: candidate.email || '',
                        phone: candidate.phone || '',
                        preferredName: candidate.preferredName || '',
                        dateOfBirth: candidate.dateOfBirth || '',
                        nationalId: candidate.nationalId || '',
                        workLocation: candidate.workLocation || '',
                      });
                    }}
                  >
                    Cancel
                  </IqorSecondaryButton>
                  <IqorPrimaryButton
                    size="small"
                    data-testid="candidate-detail-view__edit-info-save-button"
                    onClick={handleSaveEditedInfo}
                    disabled={editInfoLoading}
                  >
                    {editInfoLoading ? 'Saving...' : 'Save'}
                  </IqorPrimaryButton>
                </Box>
              )}
            </Box>

            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--spacing-24)' }}>
              <Box>
                <Typography className="font-style-6"
                  sx={{
                    display: 'block', color: 'var(--text-disabled)',
                    textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 'var(--spacing-2)',
                  }}
                >
                  Full Name
                </Typography>
                <Typography className="font-style-8"
                  sx={{ color: 'var(--text-primary-main)',
                  }}
                >
                  {candidate.fullName}
                </Typography>
              </Box>

              <Box>
                <Typography className="font-style-6"
                  sx={{
                    display: 'block', color: 'var(--text-disabled)',
                    textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 'var(--spacing-2)',
                  }}
                >
                  Email Address
                </Typography>
                {editInfoMode ? (
                  <TextField
                    size="small"
                    fullWidth
                    data-testid="candidate-detail-view__email-input"
                    value={editedInfo.email}
                    onChange={(e) => setEditedInfo(prev => ({ ...prev, email: e.target.value }))}
                    disabled={!isNewHire}
                    helperText={!isNewHire ? "Email can only be edited for new hires." : ""}
                  />
                ) : (
                  <Typography className="font-style-7"
                    sx={{
                      color: 'var(--text-primary-main)',
                    }}
                  >
                    {candidate.email}
                  </Typography>
                )}
              </Box>

              <Box>
                <Typography className="font-style-6"
                  sx={{
                    display: 'block', color: 'var(--text-disabled)',
                    textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 'var(--spacing-2)',
                  }}
                >
                  Phone Number
                </Typography>
                {editInfoMode ? (
                  <TextField
                    size="small"
                    fullWidth
                    data-testid="candidate-detail-view__phone-input"
                    value={editedInfo.phone}
                    onChange={(e) => setEditedInfo(prev => ({ ...prev, phone: e.target.value }))}
                  />
                ) : (
                  <Typography className="font-style-7"
                    sx={{
                      color: 'var(--text-primary-main)',
                    }}
                  >
                    {candidate.phone || '+63 XXX XXX XXXX'}
                  </Typography>
                )}
              </Box>

              <Box>
                <Typography className="font-style-6"
                  sx={{
                    display: 'block', color: 'var(--text-disabled)',
                    textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 'var(--spacing-2)',
                  }}
                >
                  Work Location
                </Typography>
                {editInfoMode ? (
                  <TextField
                    size="small"
                    fullWidth
                    data-testid="candidate-detail-view__work-location-input"
                    value={editedInfo.workLocation}
                    onChange={(e) => setEditedInfo(prev => ({ ...prev, workLocation: e.target.value }))}
                  />
                ) : (
                  <Typography className="font-style-7"
                    sx={{
                      color: 'var(--text-primary-main)',
                    }}
                  >
                    {candidate.workLocation || 'Santa Rosa'}
                  </Typography>
                )}
              </Box>

              <Box>
                <Typography className="font-style-6"
                  sx={{
                    display: 'block', color: 'var(--text-disabled)',
                    textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 'var(--spacing-2)',
                  }}
                >
                  Preferred Name
                </Typography>
                {editInfoMode ? (
                  <TextField
                    size="small"
                    fullWidth
                    data-testid="candidate-detail-view__preferred-name-input"
                    value={editedInfo.preferredName}
                    onChange={(e) => setEditedInfo(prev => ({ ...prev, preferredName: e.target.value }))}
                    placeholder="Name the candidate prefers to be called"
                  />
                ) : (
                  <Typography className="font-style-7"
                    sx={{
                      color: 'var(--text-primary-main)',
                    }}
                  >
                    {candidate.preferredName || ''}
                  </Typography>
                )}
              </Box>

              <Box>
                <Typography className="font-style-6"
                  sx={{
                    display: 'block', color: 'var(--text-disabled)',
                    textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 'var(--spacing-2)',
                  }}
                >
                  Date of Birth
                </Typography>
                {editInfoMode ? (
                  <SingleDatePicker
                    variant="input"
                    size="small"
                    data-testid="candidate-detail-view__date-of-birth-input"
                    value={editedInfo.dateOfBirth}
                    onChange={(v) => setEditedInfo(prev => ({ ...prev, dateOfBirth: v }))}
                  />
                ) : (
                  <Typography className="font-style-7"
                    sx={{
                      color: 'var(--text-primary-main)',
                    }}
                  >
                    {candidate.dateOfBirth || ''}
                  </Typography>
                )}
              </Box>

              <Box>
                <Typography className="font-style-6"
                  sx={{
                    display: 'block', color: 'var(--text-disabled)',
                    textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 'var(--spacing-2)',
                  }}
                >
                  National ID
                </Typography>
                {editInfoMode ? (
                  <TextField
                    size="small"
                    fullWidth
                    data-testid="candidate-detail-view__national-id-input"
                    value={editedInfo.nationalId}
                    onChange={(e) => setEditedInfo(prev => ({ ...prev, nationalId: e.target.value }))}
                  />
                ) : (
                  <Typography className="font-style-7"
                    sx={{
                      color: 'var(--text-primary-main)',
                    }}
                  >
                    {candidate.nationalId || ''}
                  </Typography>
                )}
              </Box>

              <Box>
                <Typography className="font-style-6"
                  sx={{
                    display: 'block', color: 'var(--text-disabled)',
                    textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 'var(--spacing-2)',
                  }}
                >
                  Current Job Title
                </Typography>
                <Typography className="font-style-8"
                  sx={{ color: 'var(--text-primary-main)',
                  }}
                >
                  {candidate.currentJobTitle || ''}
                </Typography>
              </Box>

              <Box>
                <Typography className="font-style-6"
                  sx={{
                    display: 'block', color: 'var(--text-disabled)',
                    textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 'var(--spacing-2)',
                  }}
                >
                  Current Company
                </Typography>
                <Typography className="font-style-8"
                  sx={{ color: 'var(--text-primary-main)',
                  }}
                >
                  {candidate.currentCompany || ''}
                </Typography>
              </Box>

              <Box>
                <Typography className="font-style-6"
                  sx={{
                    display: 'block', color: 'var(--text-disabled)',
                    textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 'var(--spacing-2)',
                  }}
                >
                  Years of Experience
                </Typography>
                <Typography className="font-style-8"
                  sx={{ color: 'var(--text-primary-main)',
                  }}
                >
                  {candidate.yearsOfExperience || ''}
                </Typography>
              </Box>

              <Box>
                <Typography className="font-style-6"
                  sx={{
                    display: 'block', color: 'var(--text-disabled)',
                    textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 'var(--spacing-2)',
                  }}
                >
                  Current Salary
                </Typography>
                <Typography className="font-style-8"
                  sx={{ color: 'var(--text-primary-main)',
                  }}
                >
                  {candidate.currentSalary || ''}
                </Typography>
              </Box>

              <Box>
                <Typography className="font-style-6"
                  sx={{
                    display: 'block', color: 'var(--text-disabled)',
                    textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 'var(--spacing-2)',
                  }}
                >
                  Expected Salary
                </Typography>
                <Typography className="font-style-8"
                  sx={{ color: 'var(--text-primary-main)',
                  }}
                >
                  {candidate.expectedSalary || ''}
                </Typography>
              </Box>

              <Box>
                <Typography className="font-style-6"
                  sx={{
                    display: 'block', color: 'var(--text-disabled)',
                    textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 'var(--spacing-2)',
                  }}
                >
                  Notice Period
                </Typography>
                <Typography className="font-style-8"
                  sx={{ color: 'var(--text-primary-main)',
                  }}
                >
                  {candidate.noticePeriod || ''}
                </Typography>
              </Box>
            </Box>
          </Box>

          {/* Sidebar */}
          <Box sx={{ width: 'var(--spacing-288)', minWidth: 'var(--spacing-288)', display: 'flex', flexDirection: 'column', gap: 'var(--spacing-8)' }}>
            <Box
              sx={{
                background: 'var(--background-paper-main)',
                border: 'var(--stroke-1) solid var(--border-neutral-soft)',
                borderRadius: 'var(--border-radius-10)',
                padding: 'var(--spacing-12) var(--spacing-14)',
              }}
            >
              <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-8)' }}>
                Skills
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-4)' }}>
                {candidate.skills?.map((skill, index) => (
                  <Box className="font-style-6"
                    key={index}
                    sx={{
                      padding: 'var(--spacing-2) var(--spacing-8)',
                      background: 'var(--background-info-subtle)',
                      border: 'var(--stroke-1) solid var(--border-info-soft)',
                      borderRadius: 'var(--border-radius-pill)',
                      color: 'var(--text-secondary-main)',
                    }}
                  >
                    {skill}
                  </Box>
                ))}
              </Box>
            </Box>

            <Box
              sx={{
                background: 'var(--background-paper-main)',
                border: 'var(--stroke-1) solid var(--border-neutral-soft)',
                borderRadius: 'var(--border-radius-10)',
                padding: 'var(--spacing-12) var(--spacing-14)',
              }}
            >
              <Typography className="font-style-8"
                sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-8)',
                }}
              >
                Attachments
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-4)' }}>
                {[
                  { name: 'Resume_Candidate.pdf', size: '2.4 MB', date: 'Oct 15, 2025' },
                  { name: 'Cover_Letter.pdf', size: '1.2 MB', date: 'Oct 15, 2025' },
                ].map((file, index) => (
                  <Box
                    key={index}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      padding: 'var(--spacing-4)',
                      backgroundColor: 'var(--background-neutral-subtle)',
                      borderRadius: 'var(--border-radius-8)',
                      cursor: 'pointer',
                      '&:hover': {
                        backgroundColor: 'var(--background-neutral-soft)',
                      },
                    }}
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
                        backgroundColor: 'var(--background-secondary-main)',
                        mask: `url("${AttachFileBorderFilledUrl}") no-repeat center`,
                        maskSize: 'contain',
                        WebkitMask: `url("${AttachFileBorderFilledUrl}") no-repeat center`,
                        WebkitMaskSize: 'contain',
                      }}
                    />
                    <Box sx={{ marginLeft: 'var(--spacing-2)', flex: 1 }}>
                      <Typography className="font-style-8"
                        sx={{
                          color: 'var(--text-primary-main)',
                        }}
                      >
                        {file.name}
                      </Typography>
                      <Typography className="font-style-7"
                        sx={{
                          color: 'var(--text-neutral-main)',
                        }}
                      >
                        {file.size} • {file.date}
                      </Typography>
                    </Box>
                    <Box
                      component="span"
                      sx={{
                        display: 'inline-block',
                        width: "var(--spacing-18)",
                        height: "var(--spacing-18)",
                        minWidth: "var(--spacing-18)",
                        minHeight: "var(--spacing-18)",
                        flexShrink: 0,
                        backgroundColor: 'var(--text-neutral-main)',
                        mask: `url("${DownloadBorderFilledUrl}") no-repeat center`,
                        maskSize: 'contain',
                        WebkitMask: `url("${DownloadBorderFilledUrl}") no-repeat center`,
                        WebkitMaskSize: 'contain',
                      }}
                    />
                  </Box>
                ))}
              </Box>
            </Box>
          </Box>
        </Box>

        {/* Job Details */}
        <Box
          sx={{
            background: 'var(--background-paper-main)',
            border: 'var(--stroke-1) solid var(--border-neutral-soft)',
            borderRadius: 'var(--border-radius-10)',
            padding: 'var(--spacing-14) var(--spacing-16)',
            mt: 'var(--spacing-8)',
          }}
        >
          <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-8)' }}>
            Job Details
          </Typography>

          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--spacing-24)' }}>
            <Box>
              <Typography className="font-style-6" sx={{ display: 'block', color: 'var(--text-disabled)', textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 'var(--spacing-2)'}}>
                Job Opening
              </Typography>
              <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)'}}>
                {candidate.jobOpening}
              </Typography>
            </Box>

            <Box>
              <Typography className="font-style-6" sx={{ display: 'block', color: 'var(--text-disabled)', textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 'var(--spacing-2)'}}>
                Department
              </Typography>
              <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)'}}>
                {candidate.department}
              </Typography>
            </Box>

            <Box>
              <Typography className="font-style-6" sx={{ display: 'block', color: 'var(--text-disabled)', textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 'var(--spacing-2)'}}>
                Priority
              </Typography>
              <Chip className="font-style-8"
                label={candidate.priority}
                sx={{
                  backgroundColor:
                    candidate.priority === 'High' ? 'var(--background-error-subtle)' : candidate.priority === 'Medium' ? 'var(--background-warning-subtle)' : 'var(--background-success-subtle)',
                  color:
                    candidate.priority === 'High' ? 'var(--text-error-hard)' : candidate.priority === 'Medium' ? 'var(--text-warning-hard)' : 'var(--text-success-hard)', height: 'var(--spacing-20)', borderRadius: 'var(--border-radius-pill)',
                  '& .MuiChip-label': { padding: '0 var(--spacing-8)' },
                }}
              />
            </Box>

            <Box>
              <Typography className="font-style-6" sx={{ display: 'block', color: 'var(--text-disabled)', textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 'var(--spacing-2)'}}>
                Source
              </Typography>
              <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)'}}>
                {candidate.source}
              </Typography>
            </Box>

            <Box>
              <Typography className="font-style-6" sx={{ display: 'block', color: 'var(--text-disabled)', textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 'var(--spacing-2)'}}>
                Recruiter
              </Typography>
              <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)'}}>
                {candidate.recruiter}
              </Typography>
            </Box>

            <Box>
              <Typography className="font-style-6" sx={{ display: 'block', color: 'var(--text-disabled)', textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 'var(--spacing-2)'}}>
                Application Date
              </Typography>
              <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)'}}>
                {candidate.appliedDate}
              </Typography>
            </Box>
          </Box>
        </Box>

      {pipelineMode === 'Exempt' && (
        <Box sx={{ background: 'var(--background-paper-main)', border: 'var(--stroke-1) solid var(--background-neutral-soft)', borderRadius: 'var(--border-radius-10)', padding: 'var(--spacing-14) var(--spacing-16)', mt: 'var(--spacing-8)' }}>
          <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-12)' }}>
            Interview Details
          </Typography>
          <Box sx={{ display: 'flex', gap: 'var(--spacing-16)' }}>
            <Box sx={{ flex: 1, background: 'var(--background-neutral-subtle)', borderRadius: 'var(--border-radius-8)', padding: 'var(--spacing-12)', border: 'var(--stroke-1) solid var(--background-neutral-soft)' }}>
              <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-8)' }}>Interview 1</Typography>
              {candidate.interviewData?.interview1 ? (
                <>
                  <Box sx={{ display: 'flex', gap: 'var(--spacing-4)', mb: 'var(--spacing-4)' }}>
                    <Typography className="font-style-7" sx={{ color: 'var(--text-disabled)', minWidth: 'var(--spacing-80)' }}>Interviewer:</Typography>
                    <Typography className="font-style-8" sx={{ color: 'var(--text-neutral-hard)' }}>{candidate.interviewData.interview1.interviewerName}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', gap: 'var(--spacing-4)', mb: 'var(--spacing-4)' }}>
                    <Typography className="font-style-7" sx={{ color: 'var(--text-disabled)', minWidth: 'var(--spacing-80)' }}>Date:</Typography>
                    <Typography className="font-style-8" sx={{ color: 'var(--text-neutral-hard)' }}>{candidate.interviewData.interview1.date}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', gap: 'var(--spacing-4)' }}>
                    <Typography className="font-style-7" sx={{ color: 'var(--text-disabled)', minWidth: 'var(--spacing-80)' }}>Feedback:</Typography>
                    <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-hard)' }}>{candidate.interviewData.interview1.feedback}</Typography>
                  </Box>
                </>
              ) : (
                <Typography className="font-style-7" sx={{ color: 'var(--text-disabled)', fontStyle: 'italic' }}>Not yet scheduled</Typography>
              )}
            </Box>
            <Box sx={{ flex: 1, background: 'var(--background-neutral-subtle)', borderRadius: 'var(--border-radius-8)', padding: 'var(--spacing-12)', border: 'var(--stroke-1) solid var(--background-neutral-soft)' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)', mb: 'var(--spacing-8)' }}>
                <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)' }}>Interview 2</Typography>
                <Chip className="font-style-8" label="Optional" size="small" sx={{ height: 'var(--spacing-24)', borderRadius: 'var(--border-radius-pill)', background: 'var(--background-neutral-soft)', color: 'var(--text-neutral-main)' }} />
              </Box>
              {candidate.interviewData?.interview2 ? (
                <>
                  <Box sx={{ display: 'flex', gap: 'var(--spacing-4)', mb: 'var(--spacing-4)' }}>
                    <Typography className="font-style-7" sx={{ color: 'var(--text-disabled)', minWidth: 'var(--spacing-80)' }}>Interviewer:</Typography>
                    <Typography className="font-style-8" sx={{ color: 'var(--text-neutral-hard)' }}>{candidate.interviewData.interview2.interviewerName}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', gap: 'var(--spacing-4)', mb: 'var(--spacing-4)' }}>
                    <Typography className="font-style-7" sx={{ color: 'var(--text-disabled)', minWidth: 'var(--spacing-80)' }}>Date:</Typography>
                    <Typography className="font-style-8" sx={{ color: 'var(--text-neutral-hard)' }}>{candidate.interviewData.interview2.date}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', gap: 'var(--spacing-4)' }}>
                    <Typography className="font-style-7" sx={{ color: 'var(--text-disabled)', minWidth: 'var(--spacing-80)' }}>Feedback:</Typography>
                    <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-hard)' }}>{candidate.interviewData.interview2.feedback}</Typography>
                  </Box>
                </>
              ) : (
                <Typography className="font-style-7" sx={{ color: 'var(--text-disabled)', fontStyle: 'italic' }}>Not yet scheduled</Typography>
              )}
            </Box>
          </Box>
        </Box>
      )}

      </>
    );
  };

  const renderNotesTab = () => {
    return (
      <Box sx={{ display: 'flex', gap: 'var(--spacing-8)' }}>
        {/* Notes & Comments */}
        <Box
          sx={{
            flex: 1,
            background: 'var(--background-paper-main)',
            border: 'var(--stroke-1) solid var(--border-neutral-soft)',
            borderRadius: 'var(--border-radius-12)',
            padding: 'var(--spacing-16)',
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--spacing-4)' }}>
            <Box>
              <Typography className="font-style-10"
                sx={{
                  color: 'var(--text-primary-main)',
                  marginBottom: 'var(--spacing-2)',
                }}
              >
                Notes & Comments
              </Typography>
              <Typography className="font-style-7"
                sx={{
                  color: 'var(--text-neutral-main)',
                }}
              >
                Short notes and comments about {candidate.fullName}
              </Typography>
            </Box>
            {/* canonical-button-exception: blue accent for Notes section header CTA */}
            <IqorSecondaryButton
              startIcon={<Box
                component="span"
                sx={{
                  display: 'inline-block',
                  width: "var(--spacing-16)",
                  height: "var(--spacing-16)",
                  minWidth: "var(--spacing-16)",
                  minHeight: "var(--spacing-16)",
                  flexShrink: 0,
                  backgroundColor: 'currentColor',
                  mask: `url("${AdminBorderFilledUrl}") no-repeat center`,
                  maskSize: 'contain',
                  WebkitMask: `url("${AdminBorderFilledUrl}") no-repeat center`,
                  WebkitMaskSize: 'contain',
                }}
              />}
              data-testid="candidate-detail-view__add-note-button"
              onClick={() => setAddNoteModalOpen(true)}
              sx={{
                color: 'var(--text-secondary-main)',
                border: 'var(--stroke-1) solid var(--text-secondary-main)',
                '&:hover': {
                  backgroundColor: 'var(--background-info-subtle)',
                },
              }}
            >
              Add Note
            </IqorSecondaryButton>
          </Box>

          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: 'var(--background-neutral-subtle)' }}>
                <TableCell className="font-style-10" sx={{ color: 'var(--text-primary-main)', padding: 'var(--spacing-12)' }}>
                  Date
                </TableCell>
                <TableCell className="font-style-10" sx={{ color: 'var(--text-primary-main)', padding: 'var(--spacing-12)' }}>
                  Note
                </TableCell>
                <TableCell className="font-style-10" sx={{ color: 'var(--text-primary-main)', padding: 'var(--spacing-12)' }}>
                  Added By
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {notes.map((note, index) => (
                <TableRow key={index} hover>
                  <TableCell className="font-style-7" sx={{ color: 'var(--text-primary-main)', whiteSpace: 'nowrap', padding: 'var(--spacing-12)' }}>
                    {note.date}
                  </TableCell>
                  <TableCell className="font-style-7" sx={{ color: 'var(--text-primary-main)', padding: 'var(--spacing-12)' }}>
                    {note.note}
                  </TableCell>
                  <TableCell className="font-style-7" sx={{ whiteSpace: 'nowrap', padding: 'var(--spacing-12)' }}>
                    <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)' }}>
                      {note.addedBy}
                    </Typography>
                    <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>
                      {note.role}
                    </Typography>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>

        {/* Communication History */}
        <Box
          sx={{
            flex: 1,
            background: 'var(--background-paper-main)',
            border: 'var(--stroke-1) solid var(--border-neutral-soft)',
            borderRadius: 'var(--border-radius-12)',
            padding: 'var(--spacing-16)',
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--spacing-4)' }}>
            <Box>
              <Typography className="font-style-10"
                sx={{
                  color: 'var(--text-primary-main)',
                  marginBottom: 'var(--spacing-2)',
                }}
              >
                Communication History
              </Typography>
              <Typography className="font-style-7"
                sx={{
                  color: 'var(--text-neutral-main)',
                }}
              >
                Complete timeline of all communications with {candidate.fullName}
              </Typography>
            </Box>
            {/* canonical-button-exception: blue accent for Communication section header CTA */}
            <IqorPrimaryButton
              startIcon={<Box
                component="span"
                sx={{
                  display: 'inline-block',
                  width: "var(--spacing-16)",
                  height: "var(--spacing-16)",
                  minWidth: "var(--spacing-16)",
                  minHeight: "var(--spacing-16)",
                  flexShrink: 0,
                  backgroundColor: 'var(--background-paper-main)',
                  mask: `url("${EmailBorderFilledUrl}") no-repeat center`,
                  maskSize: 'contain',
                  WebkitMask: `url("${EmailBorderFilledUrl}") no-repeat center`,
                  WebkitMaskSize: 'contain',
                }}
              />}
              data-testid="candidate-detail-view__send-email-button"
              onClick={() => setSendEmailModalOpen(true)}
              sx={{
                backgroundColor: 'var(--background-secondary-main)',
                '&:hover': {
                  backgroundColor: 'var(--background-secondary-hard)',
                },
              }}
            >
              Send Email
            </IqorPrimaryButton>
          </Box>

          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: 'var(--background-neutral-subtle)' }}>
                <TableCell className="font-style-10" sx={{ color: 'var(--text-primary-main)', padding: 'var(--spacing-12)' }}>
                  Date
                </TableCell>
                <TableCell className="font-style-10" sx={{ color: 'var(--text-primary-main)', padding: 'var(--spacing-12)' }}>
                  Communication
                </TableCell>
                <TableCell className="font-style-10" sx={{ color: 'var(--text-primary-main)', padding: 'var(--spacing-12)' }}>
                  Added By
                </TableCell>
                <TableCell className="font-style-10" sx={{ color: 'var(--text-primary-main)', padding: 'var(--spacing-12)' }}>
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {communications.map((comm, index) => (
                <TableRow key={index} hover>
                  <TableCell className="font-style-7" sx={{ color: 'var(--text-primary-main)', whiteSpace: 'nowrap', padding: 'var(--spacing-12)' }}>
                    {comm.date}
                  </TableCell>
                  <TableCell className="font-style-7" sx={{ padding: 'var(--spacing-12)' }}>
                    <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)' }}>
                      {comm.communication.split(' - ')[0]}
                    </Typography>
                    <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>
                      {comm.communication.split(' - ')[1]}
                    </Typography>
                    <Chip className="font-style-5"
                      label={comm.category}
                      sx={{
                        marginTop: 'var(--spacing-2)',
                        backgroundColor: comm.category === 'System' ? 'var(--background-neutral-soft)' : 
                                        comm.category === 'Offer' ? 'var(--background-info-soft)' : 
                                        'var(--background-success-soft)',
                        color: comm.category === 'System' ? 'var(--text-neutral-hard)' : 
                              comm.category === 'Offer' ? 'var(--text-secondary-hard)' : 
                              'var(--text-success-hard)',
                        height: 'var(--spacing-4)',
                      }}
                    />
                  </TableCell>
                  <TableCell className="font-style-7" sx={{ whiteSpace: 'nowrap', padding: 'var(--spacing-12)' }}>
                    <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)' }}>
                      {comm.addedBy}
                    </Typography>
                    <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>
                      {comm.role}
                    </Typography>
                  </TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap', padding: 'var(--spacing-12)' }}>
                    {/* canonical-button-exception: blue accent for inline Email Preview row action */}
                    <IqorSecondaryButton
                      startIcon={<Box
                        component="span"
                        sx={{
                          display: 'inline-block',
                          width: "var(--spacing-16)",
                          height: "var(--spacing-16)",
                          minWidth: "var(--spacing-16)",
                          minHeight: "var(--spacing-16)",
                          flexShrink: 0,
                          backgroundColor: 'var(--background-secondary-main)',
                          mask: `url("${EmailBorderFilledUrl}") no-repeat center`,
                          maskSize: 'contain',
                          WebkitMask: `url("${EmailBorderFilledUrl}") no-repeat center`,
                          WebkitMaskSize: 'contain',
                        }}
                      />}
                      sx={{
                        color: 'var(--text-secondary-main)',
                        border: 'var(--stroke-1) solid var(--text-secondary-main)',
                        minWidth: 'auto',
                        '&:hover': {
                          backgroundColor: 'var(--background-info-subtle)',
                        },
                      }}
                    >
                      Email Preview
                    </IqorSecondaryButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      </Box>
    );
  };

  const renderDocumentsTab = () => {
    const documents = getDocumentsForCandidate();
    const aiValidatedCount = documents.filter(d => aiVerificationResults[d.id]?.status === 'validated').length;
    const aiRejectedCount = documents.filter(d => aiVerificationResults[d.id]?.status === 'rejected').length;
    const aiAnalyzingCount = documents.filter(d => aiVerificationResults[d.id]?.status === 'analyzing').length;
    const uploadedCount = documents.filter(d => d.status === 'Uploaded' && !aiVerificationResults[d.id]?.analyzedAt).length;
    const verifiedCount = documents.filter(d => (documentVerifications[d.fileName || d.id] || '') === 'Verified').length;
    const totalCount = documents.length;
    const pendingAiCount = documents.filter(d => d.status === 'Uploaded' && !aiVerificationResults[d.id]?.analyzedAt).length;

    const docStats = [
      { label: 'Uploaded',       count: uploadedCount,    dot: 'var(--background-secondary-main)',        bg: 'var(--background-info-subtle)',             border: 'var(--border-secondary-soft)' },
      { label: 'Validated (AI)', count: aiValidatedCount, dot: 'var(--background-warning-main)',          bg: 'var(--background-warning-subtle)',          border: 'var(--border-warning-soft)'   },
      { label: 'Rejected',       count: aiRejectedCount,  dot: 'var(--background-error-main)',            bg: 'var(--background-error-soft)',              border: 'var(--border-error-soft)'     },
      { label: 'Verified',       count: verifiedCount,    dot: 'var(--background-extended-violet-main)',  bg: 'var(--background-extended-violet-subtle)',  border: 'var(--background-extended-violet-soft)' },
    ];
    const donutSize = 120;
    const donutR = 46;
    const donutCx = donutSize / 2;
    const donutCy = donutSize / 2;
    const circumference = 2 * Math.PI * donutR;
    const verifiedPct  = totalCount > 0 ? verifiedCount    / totalCount : 0;
    const validatedPct = totalCount > 0 ? aiValidatedCount / totalCount : 0;
    const rejectedPct  = totalCount > 0 ? aiRejectedCount  / totalCount : 0;
    const uploadedPct  = totalCount > 0 ? Math.max(0, totalCount - verifiedCount - aiValidatedCount - aiRejectedCount) / totalCount : 1;
    const segments: { pct: number; color: string }[] = [
      { pct: uploadedPct,  color: 'var(--background-secondary-main)'       },
      { pct: validatedPct, color: 'var(--background-warning-main)'          },
      { pct: rejectedPct,  color: 'var(--background-error-main)'            },
      { pct: verifiedPct,  color: 'var(--background-extended-violet-main)'  },
    ];
    let offset = 0;

    return (
      <Box>
        {/* Chart + Legend Row */}
        <Box
          data-testid="candidate-detail-view__doc-stats"
          sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-12)', marginBottom: 'var(--spacing-8)', padding: 'var(--spacing-12)', backgroundColor: 'var(--background-paper-main)', borderRadius: 'var(--border-radius-10)', border: 'var(--stroke-1) solid var(--border-neutral-soft)' }}
        >
          {/* Donut chart */}
          <Box sx={{ flexShrink: 0, position: 'relative', width: donutSize, height: donutSize }}>
            <svg width={donutSize} height={donutSize} style={{ transform: 'rotate(-90deg)' }}>
              {totalCount === 0 ? (
                <circle cx={donutCx} cy={donutCy} r={donutR} fill="none" stroke="var(--border-neutral-soft)" strokeWidth={14} />
              ) : (
                segments.map((seg, i) => {
                  if (seg.pct <= 0) return null;
                  const dash = seg.pct * circumference;
                  const el = (
                    <circle
                      key={i}
                      cx={donutCx}
                      cy={donutCy}
                      r={donutR}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={14}
                      strokeDasharray={`${dash} ${circumference - dash}`}
                      strokeDashoffset={-offset * circumference}
                      strokeLinecap="butt"
                    />
                  );
                  offset += seg.pct;
                  return el;
                })
              )}
            </svg>
            <Box sx={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <Typography className="font-style-14" sx={{ color: 'var(--text-primary-main)', lineHeight: 1 }}>{totalCount}</Typography>
              <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)', fontSize: '10px' }}>Total</Typography>
            </Box>
          </Box>

          {/* Legend — 2 columns */}
          <Box sx={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-4)' }}>
            {docStats.map((s) => (
              <Box
                key={s.label}
                data-testid={`candidate-detail-view__doc-stat-${s.label.toLowerCase().replace(/[^a-z]/g, '-')}`}
                sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)', padding: 'var(--spacing-8) var(--spacing-10)', backgroundColor: s.bg, border: `var(--stroke-1) solid ${s.border}`, borderRadius: 'var(--border-radius-8)' }}
              >
                <Box sx={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: s.dot, flexShrink: 0 }} />
                <Typography className="font-style-7" sx={{ color: 'var(--text-primary-main)', flex: 1 }}>{s.label}</Typography>
                <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)', fontWeight: 600 }}>{s.count}</Typography>
              </Box>
            ))}
          </Box>
        </Box>

        {/* Document List Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-4)' }}>
          <Box>
            <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)', marginBottom: 'var(--spacing-2)' }}>Document List</Typography>
            <Box className="font-style-7" sx={{ display: 'flex', gap: 'var(--spacing-4)', color: 'var(--text-neutral-main)', flexWrap: 'wrap' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                <Box sx={{ width: 'var(--spacing-2)', height: 'var(--spacing-2)', backgroundColor: 'var(--background-secondary-main)', borderRadius: 'var(--border-radius-pill)' }} />
                <Typography className="font-style-7">Uploaded</Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                <Box sx={{ width: 'var(--spacing-2)', height: 'var(--spacing-2)', backgroundColor: 'var(--background-success-main)', borderRadius: 'var(--border-radius-pill)' }} />
                <Typography className="font-style-7">AI Validated</Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                <Box sx={{ width: 'var(--spacing-2)', height: 'var(--spacing-2)', backgroundColor: 'var(--background-error-main)', borderRadius: 'var(--border-radius-pill)' }} />
                <Typography className="font-style-7">AI Rejected</Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                <Box sx={{ width: 'var(--spacing-2)', height: 'var(--spacing-2)', backgroundColor: 'var(--background-extended-violet-main)', borderRadius: 'var(--border-radius-pill)' }} />
                <Typography className="font-style-7">Verified (Manual by NEO Team)</Typography>
              </Box>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', gap: 'var(--spacing-2)' }}>
            <IqorSecondaryButton
              startIcon={<Box
                component="span"
                sx={{
                  display: 'inline-block',
                  width: "var(--spacing-16)",
                  height: "var(--spacing-16)",
                  minWidth: "var(--spacing-16)",
                  minHeight: "var(--spacing-16)",
                  flexShrink: 0,
                  backgroundColor: 'var(--background-primary-main)',
                  mask: `url("${DownloadBorderFilledUrl}") no-repeat center`,
                  maskSize: 'contain',
                  WebkitMask: `url("${DownloadBorderFilledUrl}") no-repeat center`,
                  WebkitMaskSize: 'contain',
                }}
              />}
              data-testid="candidate-detail-view__download-all-button"
              onClick={handleDownloadAllDocuments}
              sx={{
                border: 'var(--stroke-1) solid var(--border-primary-main)',
                color: 'var(--text-primary-main)',
                '&:hover': {
                  borderColor: 'var(--text-primary-hard)',
                  backgroundColor: 'var(--background-primary-subtle)',
                },
              }}
            >
              Download All (ZIP)
            </IqorSecondaryButton>
            {/* canonical-button-exception: violet AI gradient for AI Verify All CTA */}
            <IqorPrimaryButton
              data-testid="candidate-detail-view__ai-verify-all-button"
              onClick={handleAiVerifyAll}
              disabled={aiVerifyingAll || pendingAiCount === 0}
              startIcon={
                aiVerifyingAll ? (
                  <Box sx={{ width: 'var(--spacing-16)', height: 'var(--spacing-16)', border: 'var(--stroke-2) solid rgba(from var(--text-softer) r g b / 0.3)', borderTopColor: 'var(--background-paper-main)', borderRadius: 'var(--border-radius-pill)', animation: 'spin 0.8s linear infinite', '@keyframes spin': { to: { transform: 'rotate(360deg)' } } }} />
                ) : (
                  <Box
                    component="span"
                    sx={{
                      display: 'inline-block',
                      width: "var(--spacing-16)",
                      height: "var(--spacing-16)",
                      minWidth: "var(--spacing-16)",
                      minHeight: "var(--spacing-16)",
                      flexShrink: 0,
                      backgroundColor: 'var(--background-paper-main)',
                      mask: `url("${StarBorderFilledUrl}") no-repeat center`,
                      maskSize: 'contain',
                      WebkitMask: `url("${StarBorderFilledUrl}") no-repeat center`,
                      WebkitMaskSize: 'contain',
                    }}
                  />
                )
              }
              sx={{
                background: 'linear-gradient(135deg, var(--background-extended-blue-main) 0%, var(--background-extended-red-main) 100%)',
                '&:hover': {
                  background: 'linear-gradient(135deg, var(--background-extended-blue-hard) 0%, var(--background-extended-red-hard) 100%)',
                },
                '&:disabled': {
                  background: 'var(--action-disabled)',
                  color: 'var(--text-neutral-main)',
                },
              }}
            >
              {aiVerifyingAll ? 'AI Analyzing...' : `AI Verify All (${pendingAiCount})`}
            </IqorPrimaryButton>
            <IqorPrimaryButton
              startIcon={<Box
                component="span"
                sx={{
                  display: 'inline-block',
                  width: "var(--spacing-16)",
                  height: "var(--spacing-16)",
                  minWidth: "var(--spacing-16)",
                  minHeight: "var(--spacing-16)",
                  flexShrink: 0,
                  backgroundColor: 'var(--background-paper-main)',
                  mask: `url("${UploadBorderFilledUrl}") no-repeat center`,
                  maskSize: 'contain',
                  WebkitMask: `url("${UploadBorderFilledUrl}") no-repeat center`,
                  WebkitMaskSize: 'contain',
                }}
              />}
              data-testid="candidate-detail-view__upload-documents-button"
              onClick={() => setUploadDocumentsModalOpen(true)}
            >
              Upload Documents
            </IqorPrimaryButton>
          </Box>
        </Box>

        {/* Document List Cards */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-2)' }}>
          {documents.map((doc) => {
            const aiResult = aiVerificationResults[doc.id];
            const isAnalyzing = aiResult?.status === 'analyzing';
            const isAiValidated = aiResult?.status === 'validated';
            const isAiRejected = aiResult?.status === 'rejected';
            const borderColor = isAnalyzing
              ? 'var(--text-warning-soft)'
              : isAiValidated
                ? 'var(--background-success-main)'
                : isAiRejected
                  ? 'var(--icon-error-soft)'
                  : 'var(--border-neutral-soft)';
            return (
              <Box
                key={doc.id}
                sx={{
                  padding: 'var(--spacing-4)',
                  borderRadius: 'var(--border-radius-8)',
                  border: `var(--stroke-1) solid ${borderColor}`,
                  backgroundColor: isAnalyzing
                    ? 'var(--background-warning-subtle)'
                    : isAiValidated
                      ? 'var(--background-success-subtle)'
                      : isAiRejected
                        ? 'var(--background-error-subtle)'
                        : 'var(--background-paper-main)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 'var(--spacing-2)',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    boxShadow: 'var(--shadow-1)',
                  },
                }}
              >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
                <Box
                  component="span"
                  sx={{
                    display: 'inline-block',
                    width: "var(--spacing-20)",
                    height: "var(--spacing-20)",
                    minWidth: "var(--spacing-20)",
                    minHeight: "var(--spacing-20)",
                    flexShrink: 0,
                    backgroundColor: 'var(--text-neutral-main)',
                    mask: `url("${AttachFileBorderFilledUrl}") no-repeat center`,
                    maskSize: 'contain',
                    WebkitMask: `url("${AttachFileBorderFilledUrl}") no-repeat center`,
                    WebkitMaskSize: 'contain',
                  }}
                />

                <Box sx={{ flex: 1, minWidth: '0' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                    <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {doc.name}
                    </Typography>
                    <Chip className="font-style-8"
                      label={doc.mandatory ? 'Mandatory' : 'Optional'}
                      sx={{
                        backgroundColor: doc.mandatory ? 'var(--background-error-soft)' : 'var(--background-neutral-soft)',
                        color: doc.mandatory ? 'var(--text-error-hard)' : 'var(--text-neutral-hard)',
                        height: 'var(--spacing-24)',
                        borderRadius: 'var(--border-radius-pill)',
                      }}
                    />
                  </Box>
                  <Typography className="font-style-5" sx={{ color: 'var(--text-neutral-main)' }}>
                    {doc.fileName ? `File: ${doc.fileName} • Uploaded: ${doc.uploadedDate}` : 'No file uploaded yet'}
                  </Typography>
                </Box>

                {isAnalyzing ? (
                  <Chip className="font-style-8"
                    label="AI Analyzing..."
                    sx={{
                      background: 'linear-gradient(135deg, var(--background-extended-blue-main), var(--background-extended-red-main))',
                      color: 'var(--text-softer)',
                      height: 'var(--spacing-28)',
                      animation: 'pulse 1.5s infinite',
                      '@keyframes pulse': { '0%, 100%': { opacity: 1 }, '50%': { opacity: 0.7 } },
                    }}
                  />
                ) : isAiValidated ? (
                  <Chip className="font-style-8"
                    label={`AI Validated (${aiResult.confidence}%)`}
                    sx={{
                      backgroundColor: 'var(--background-success-main)',
                      color: 'var(--text-softer)',
                      height: 'var(--spacing-28)',
                    }}
                  />
                ) : isAiRejected ? (
                  <Chip className="font-style-8"
                    label={`AI Rejected (${aiResult.confidence}%)`}
                    sx={{
                      backgroundColor: 'var(--background-error-main)',
                      color: 'var(--text-softer)',
                      height: 'var(--spacing-28)',
                    }}
                  />
                ) : (
                  <Chip className="font-style-8"
                    label={doc.status}
                    icon={<Box
                      component="span"
                      sx={{
                        display: 'inline-block',
                        width: "var(--spacing-14)",
                        height: "var(--spacing-14)",
                        minWidth: "var(--spacing-14)",
                        minHeight: "var(--spacing-14)",
                        flexShrink: 0,
                        backgroundColor: 'currentColor',
                        mask: `url("${UploadBorderFilledUrl}") no-repeat center`,
                        maskSize: 'contain',
                        WebkitMask: `url("${UploadBorderFilledUrl}") no-repeat center`,
                        WebkitMaskSize: 'contain',
                      }}
                    />}
                    sx={{
                      backgroundColor: doc.status === 'Uploaded'
                        ? 'var(--text-secondary-hard)'
                        : doc.status === 'Approved'
                          ? 'var(--text-success-hard)'
                          : doc.status === 'Rejected'
                            ? 'var(--text-error-hard)'
                            : 'var(--background-neutral-hard)',
                      color: 'var(--text-softer)',
                      height: 'var(--spacing-28)',
                      '& .MuiChip-icon': {
                        marginLeft: 'var(--spacing-2)',
                        marginRight: 'calc(-1 * var(--spacing-4))',
                      },
                    }}
                  />
                )}

                <Box sx={{ display: 'flex', gap: 'var(--spacing-2)' }}>
                  {doc.status === 'Uploaded' && !aiResult?.analyzedAt && (
                    <IconButton
                      size="small"
                      data-testid={`candidate-detail-view__document-ai-verify-button-${doc.id}`}
                      onClick={() => handleAiVerifySingle(doc)}
                      disabled={isAnalyzing || aiVerifyingAll}
                      title="AI Verify"
                      sx={{
                        width: 'var(--spacing-28)',
                        height: 'var(--spacing-28)',
                        background: 'linear-gradient(135deg, var(--background-extended-blue-main), var(--background-extended-red-main))',
                        color: 'var(--text-softer)',
                        '&:hover': {
                          background: 'linear-gradient(135deg, var(--background-extended-blue-hard), var(--background-extended-red-hard))',
                        },
                        '&:disabled': {
                          background: 'var(--text-neutral-soft)',
                          color: 'var(--text-neutral-main)',
                        },
                      }}
                    >
                      <Box
                        component="span"
                        sx={{
                          display: 'inline-block',
                          width: "var(--spacing-14)",
                          height: "var(--spacing-14)",
                          minWidth: "var(--spacing-14)",
                          minHeight: "var(--spacing-14)",
                          flexShrink: 0,
                          backgroundColor: 'currentColor',
                          mask: `url("${StarBorderFilledUrl}") no-repeat center`,
                          maskSize: 'contain',
                          WebkitMask: `url("${StarBorderFilledUrl}") no-repeat center`,
                          WebkitMaskSize: 'contain',
                        }}
                      />
                    </IconButton>
                  )}
                  <IconButton
                    size="small"
                    onClick={() => {}}
                    sx={{
                      width: 'var(--spacing-28)',
                      height: 'var(--spacing-28)',
                      color: 'var(--text-primary-main)',
                      '&:hover': { backgroundColor: 'var(--background-neutral-soft)' },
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
                        backgroundColor: 'currentColor',
                        mask: `url("${PreviewBorderFilledUrl}") no-repeat center`,
                        maskSize: 'contain',
                        WebkitMask: `url("${PreviewBorderFilledUrl}") no-repeat center`,
                        WebkitMaskSize: 'contain',
                      }}
                    />
                  </IconButton>
                  <IconButton
                    size="small"
                    data-testid={`candidate-detail-view__document-verify-button-${doc.id}`}
                    onClick={() => handleOpenVerificationModal(doc)}
                    sx={{
                      width: 'var(--spacing-28)',
                      height: 'var(--spacing-28)',
                      color: 'var(--text-primary-main)',
                      '&:hover': { backgroundColor: 'var(--background-neutral-soft)' },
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
                        backgroundColor: 'currentColor',
                        mask: `url("${UserSecurityBorderFilledUrl}") no-repeat center`,
                        maskSize: 'contain',
                        WebkitMask: `url("${UserSecurityBorderFilledUrl}") no-repeat center`,
                        WebkitMaskSize: 'contain',
                      }}
                    />
                  </IconButton>
                  <IconButton
                    size="small"
                    onClick={() => {}}
                    sx={{
                      width: 'var(--spacing-28)',
                      height: 'var(--spacing-28)',
                      color: 'var(--text-primary-main)',
                      '&:hover': { backgroundColor: 'var(--background-neutral-soft)' },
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
                        backgroundColor: 'currentColor',
                        mask: `url("${DownloadBorderFilledUrl}") no-repeat center`,
                        maskSize: 'contain',
                        WebkitMask: `url("${DownloadBorderFilledUrl}") no-repeat center`,
                        WebkitMaskSize: 'contain',
                      }}
                    />
                  </IconButton>
                </Box>
              </Box>

              {aiResult?.analyzedAt && (
                <Box sx={{
                  marginLeft: 'var(--spacing-32)',
                  padding: 'var(--spacing-2) var(--spacing-4)',
                  backgroundColor: isAiValidated ? 'var(--background-success-subtle)' : 'var(--background-error-subtle)',
                  borderRadius: 'var(--border-radius-4)',
                  border: `var(--stroke-1) solid ${isAiValidated ? 'var(--border-success-soft)' : 'var(--border-error-soft)'}`,
                }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)', marginBottom: 'var(--spacing-2)' }}>
                    <Typography className="font-style-6" sx={{ color: isAiValidated ? 'var(--text-success-hard)' : 'var(--text-error-hard)' }}>
                      AI Analysis Results
                    </Typography>
                    <Typography className="font-style-5" sx={{ color: 'var(--text-neutral-main)' }}>
                      {aiResult.analyzedAt}
                    </Typography>
                    <Typography className="font-style-6" sx={{ color: isAiValidated ? 'var(--text-success-hard)' : 'var(--text-error-hard)', marginLeft: 'auto' }}>
                      Confidence: {aiResult.confidence}%
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-2) var(--spacing-12)' }}>
                    {aiResult.findings.map((finding, idx) => (
                      <Typography className="font-style-5" key={idx} sx={{ color: finding.startsWith('✓') ? 'var(--text-success-hard)' : 'var(--text-error-hard)', lineHeight: 1.6 }}>
                        {finding}
                      </Typography>
                    ))}
                  </Box>
                </Box>
              )}
            </Box>
            );
          })}
        </Box>
      </Box>
    );
  };

  const renderOffersTab = () => {
    return (
      <Box sx={{ display: 'flex', gap: 'var(--spacing-8)' }}>
        {/* Verbal Offers & Legal Offers */}
        <Box
          sx={{
            flex: 1,
            background: 'var(--background-paper-main)',
            border: 'var(--stroke-1) solid var(--border-neutral-soft)',
            borderRadius: 'var(--border-radius-12)',
            padding: 'var(--spacing-16)',
          }}
        >
          <Typography className="font-style-10"
            sx={{
              color: 'var(--text-primary-main)',
              marginBottom: 'var(--spacing-2)',
            }}
          >
            Verbal Offers & Legal Offers
          </Typography>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-8)' }}>
            <Typography className="font-style-7"
              sx={{
                color: 'var(--text-neutral-main)',
              }}
            >
              Manage offers for {candidate.fullName}
            </Typography>
            {candidate.status === 'Verbal Offer' && (
              <IqorPrimaryButton
                data-testid="candidate-detail-view__generate-verbal-offer-button"
                onClick={() => onGenerateVerbalOffer?.(candidate.id)}
                startIcon={<Box
                  component="span"
                  sx={{
                    display: 'inline-block',
                    width: "var(--spacing-16)",
                    height: "var(--spacing-16)",
                    minWidth: "var(--spacing-16)",
                    minHeight: "var(--spacing-16)",
                    flexShrink: 0,
                    backgroundColor: 'var(--background-paper-main)',
                    mask: `url("${AdminBorderFilledUrl}") no-repeat center`,
                    maskSize: 'contain',
                    WebkitMask: `url("${AdminBorderFilledUrl}") no-repeat center`,
                    WebkitMaskSize: 'contain',
                  }}
                />}
              >
                Generate Verbal Offer
              </IqorPrimaryButton>
            )}
            {candidate.status === 'Offer (Legal)' && (
              /* canonical-button-exception: orange accent denotes Legal Offer stage in pipeline */
              <IqorPrimaryButton
                data-testid="candidate-detail-view__create-legal-offer-button"
                onClick={() => onCreateLegalOffer?.(candidate.id)}
                startIcon={<Box
                  component="span"
                  sx={{
                    display: 'inline-block',
                    width: "var(--spacing-16)",
                    height: "var(--spacing-16)",
                    minWidth: "var(--spacing-16)",
                    minHeight: "var(--spacing-16)",
                    flexShrink: 0,
                    backgroundColor: 'var(--background-paper-main)',
                    mask: `url("${GenerateLetterBorderFilledUrl}") no-repeat center`,
                    maskSize: 'contain',
                    WebkitMask: `url("${GenerateLetterBorderFilledUrl}") no-repeat center`,
                    WebkitMaskSize: 'contain',
                  }}
                />}
                sx={{
                  backgroundColor: 'var(--text-extended-orange-main)',
                  '&:hover': {
                    backgroundColor: 'var(--text-extended-orange-hard)',
                  },
                }}
              >
                Create Legal Offer
              </IqorPrimaryButton>
            )}
          </Box>

          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: 'var(--background-neutral-subtle)' }}>
                <TableCell className="font-style-10" sx={{ color: 'var(--text-primary-main)' }}>
                  TYPE
                </TableCell>
                <TableCell className="font-style-10" sx={{ color: 'var(--text-primary-main)' }}>
                  JOB TITLE
                </TableCell>
                <TableCell className="font-style-10" sx={{ color: 'var(--text-primary-main)' }}>
                  STATUS
                </TableCell>
                <TableCell className="font-style-10" sx={{ color: 'var(--text-primary-main)' }}>
                  ACTIONS
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {offers.map((offer, index) => (
                <TableRow key={index} hover>
                  <TableCell className="font-style-7">
                    <Chip className="font-style-8"
                      label={offer.type}
                      sx={{
                        backgroundColor: offer.type === 'Legal' ? 'var(--background-extended-violet-soft)' : 'var(--background-success-soft)',
                        color: offer.type === 'Legal' ? 'var(--text-extended-violet-hard)' : 'var(--text-success-hard)',
                        height: 'var(--spacing-8)',
                      }}
                    />
                  </TableCell>
                  <TableCell className="font-style-7">
                    <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)' }}>
                      {offer.jobTitle}
                    </Typography>
                    <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>
                      {offer.salary}
                    </Typography>
                  </TableCell>
                  <TableCell className="font-style-7">
                    <Typography className="font-style-7"
                      sx={{
                        color: offer.statusType === 'accepted' ? 'var(--text-success-hard)' : 'var(--text-error-hard)',
                      }}
                    >
                      {offer.status}
                    </Typography>
                  </TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>
                    <Box sx={{ display: 'flex', gap: 'var(--spacing-2)' }}>
                      <IqorSecondaryButton
                        data-testid={`candidate-detail-view__offer-view-button-${index}`}
                        onClick={() => handleViewOffer(offer.fullOffer)}
                        startIcon={<Box
                          component="span"
                          sx={{
                            display: 'inline-block',
                            width: "var(--spacing-14)",
                            height: "var(--spacing-14)",
                            minWidth: "var(--spacing-14)",
                            minHeight: "var(--spacing-14)",
                            flexShrink: 0,
                            backgroundColor: 'var(--background-neutral-hard)',
                            mask: `url("${PreviewBorderFilledUrl}") no-repeat center`,
                            maskSize: 'contain',
                            WebkitMask: `url("${PreviewBorderFilledUrl}") no-repeat center`,
                            WebkitMaskSize: 'contain',
                          }}
                        />}
                        sx={{
                          border: 'var(--stroke-1) solid var(--border-disabled)',
                          minWidth: 'auto',
                          '&:hover': {
                            backgroundColor: 'var(--background-neutral-subtle)',
                          },
                        }}
                      >
                        View
                      </IqorSecondaryButton>
                      {/* canonical-button-exception: blue accent for inline Download row action */}
                      <IqorPrimaryButton
                        data-testid={`candidate-detail-view__offer-download-button-${index}`}
                        onClick={() => handleDownloadOffer(offer.fullOffer)}
                        startIcon={<Box
                          component="span"
                          sx={{
                            display: 'inline-block',
                            width: "var(--spacing-14)",
                            height: "var(--spacing-14)",
                            minWidth: "var(--spacing-14)",
                            minHeight: "var(--spacing-14)",
                            flexShrink: 0,
                            backgroundColor: 'var(--background-paper-main)',
                            mask: `url("${DownloadBorderFilledUrl}") no-repeat center`,
                            maskSize: 'contain',
                            WebkitMask: `url("${DownloadBorderFilledUrl}") no-repeat center`,
                            WebkitMaskSize: 'contain',
                          }}
                        />}
                        sx={{
                          backgroundColor: 'var(--background-secondary-main)',
                          minWidth: 'auto',
                          '&:hover': {
                            backgroundColor: 'var(--background-secondary-hard)',
                          },
                        }}
                      >
                        Download
                      </IqorPrimaryButton>
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>

        {/* Background Check */}
        <Box
          sx={{
            flex: 1,
            background: 'var(--background-paper-main)',
            border: 'var(--stroke-1) solid var(--border-neutral-soft)',
            borderRadius: 'var(--border-radius-12)',
            padding: 'var(--spacing-16)',
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--spacing-8)' }}>
            <Box>
              <Typography className="font-style-10"
                sx={{
                  color: 'var(--text-primary-main)',
                  marginBottom: 'var(--spacing-2)',
                }}
              >
                Background Check
              </Typography>
              <Typography className="font-style-7"
                sx={{
                  color: 'var(--text-neutral-main)',
                }}
              >
                Background verification history
              </Typography>
            </Box>
            {/* canonical-button-exception: blue accent for Background Check section CTA */}
            <IqorPrimaryButton
              startIcon={<Box
                  component="span"
                  sx={{
                    display: 'inline-block',
                    width: "var(--spacing-16)",
                    height: "var(--spacing-16)",
                    minWidth: "var(--spacing-16)",
                    minHeight: "var(--spacing-16)",
                    flexShrink: 0,
                    backgroundColor: 'var(--background-paper-main)',
                    mask: `url("${AdminBorderFilledUrl}") no-repeat center`,
                    maskSize: 'contain',
                    WebkitMask: `url("${AdminBorderFilledUrl}") no-repeat center`,
                    WebkitMaskSize: 'contain',
                  }}
                />}
              data-testid="candidate-detail-view__create-bgc-button"
              onClick={() => setCreateBGCModalOpen(true)}
              sx={{
                backgroundColor: 'var(--background-secondary-main)',
                '&:hover': {
                  backgroundColor: 'var(--background-secondary-hard)',
                },
              }}
            >
              Create BGC Record
            </IqorPrimaryButton>
          </Box>

          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: 'var(--background-neutral-subtle)' }}>
                <TableCell className="font-style-10" sx={{ color: 'var(--text-primary-main)' }}>
                  BGC Order ID
                </TableCell>
                <TableCell className="font-style-10" sx={{ color: 'var(--text-primary-main)' }}>
                  Vendor
                </TableCell>
                <TableCell className="font-style-10" sx={{ color: 'var(--text-primary-main)' }}>
                  Result
                </TableCell>
                <TableCell className="font-style-10" sx={{ color: 'var(--text-primary-main)' }}>
                  Date
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {bgcActivities.map((bgc, index) => (
                <TableRow key={index} hover>
                  <TableCell className="font-style-7">
                    <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)' }}>
                      {bgc.orderId}
                    </Typography>
                    <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>
                      {bgc.docs}
                    </Typography>
                  </TableCell>
                  <TableCell className="font-style-7">
                    <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)' }}>
                      {bgc.vendor}
                    </Typography>
                    <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>
                      {bgc.vendorType}
                    </Typography>
                  </TableCell>
                  <TableCell className="font-style-7">
                    <Chip className="font-style-8"
                      label={bgc.result}
                      sx={{
                        backgroundColor: 'var(--background-success-soft)',
                        color: 'var(--text-success-hard)',
                        height: 'var(--spacing-8)',
                      }}
                    />
                  </TableCell>
                  <TableCell className="font-style-7" sx={{ whiteSpace: 'nowrap' }}>
                    <Typography className="font-style-7" sx={{ color: 'var(--text-primary-main)' }}>
                      {bgc.date}
                    </Typography>
                    <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>
                      {bgc.addedBy}
                    </Typography>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      </Box>
    );
  };

  const renderAuditTrailTab = () => {
    const getEventTypeConfig = (type: string) => {
      switch (type) {
        case 'stage_change': case 'status_change':
          return { dotColor: 'var(--text-success-hard)', label: 'Status change', bgColor: 'var(--background-success-soft)', textColor: 'var(--text-success-hard)' };
        case 'field_edit':
          return { dotColor: 'var(--background-secondary-hard)', label: 'Field Updated', bgColor: 'var(--background-info-soft)', textColor: 'var(--background-secondary-hard)' };
        case 'note_added':
          return { dotColor: 'var(--background-success-main)', label: 'Note added', bgColor: 'var(--background-success-soft)', textColor: 'var(--text-success-hard)' };
        case 'document_uploaded':
          return { dotColor: 'var(--text-extended-orange-main)', label: 'Document Upload', bgColor: 'var(--background-extended-orange-soft)', textColor: 'var(--text-extended-orange-hard)' };
        case 'email_sent':
          return { dotColor: 'var(--background-extended-teal-main)', label: 'Email sent', bgColor: 'var(--background-extended-teal-soft)', textColor: 'var(--text-extended-teal-hard)' };
        case 'offer_created': case 'offer_sent':
          return { dotColor: 'var(--background-extended-pink-hard)', label: 'Offer Sent', bgColor: 'var(--background-extended-pink-soft)', textColor: 'var(--text-extended-pink-hard)' };
        case 'offer_accepted':
          return { dotColor: 'var(--text-success-hard)', label: 'Offer Accepted', bgColor: 'var(--background-success-soft)', textColor: 'var(--text-success-hard)' };
        case 'rejection':
          return { dotColor: 'var(--text-error-main)', label: 'Rejected', bgColor: 'var(--background-error-soft)', textColor: 'var(--text-error-hard)' };
        case 'ai_action':
          return { dotColor: 'var(--background-warning-main)', label: 'AI action', bgColor: 'var(--background-warning-subtle)', textColor: 'var(--background-extended-orange-main)' };
        case 'bgc_update':
          return { dotColor: 'var(--background-secondary-hard)', label: 'Background Check Update', bgColor: 'var(--background-info-soft)', textColor: 'var(--background-secondary-hard)' };
        case 'application':
          return { dotColor: 'var(--text-extended-violet-main)', label: 'Application', bgColor: 'var(--background-extended-violet-soft)', textColor: 'var(--text-extended-violet-hard)' };
        default:
          return { dotColor: 'var(--border-primary-soft)', label: 'Activity', bgColor: 'var(--background-neutral-soft)', textColor: 'var(--text-neutral-hard)' };
      }
    };

    const fallbackEvents = [
      { id: 'fb-1', eventType: 'status_change', title: 'Status changed to Preoffer Docs', description: 'Candidate moved from Prescreening to Preoffer Docs stage.', createdAt: '2025-03-22T14:30:00Z', performedBy: 'Sarah Chen', performedByRole: 'Recruiter' },
      { id: 'fb-2', eventType: 'document_uploaded', title: 'Government Valid ID uploaded', description: 'Document uploaded and pending verification', createdAt: '2025-03-18T11:15:00Z', performedBy: candidate.fullName, performedByRole: 'Candidate' },
      { id: 'fb-3', eventType: 'email_sent', title: 'Interview invitation email sent', description: 'Formal interview invitation sent with schedule details', createdAt: '2025-03-16T09:00:00Z', performedBy: 'System', performedByRole: 'Automated' },
      { id: 'fb-4', eventType: 'note_added', title: 'Initial screening note added', description: 'Recruiter added screening assessment notes', createdAt: '2025-03-15T10:30:00Z', performedBy: 'Sarah Chen', performedByRole: 'Recruiter' },
      { id: 'fb-5', eventType: 'ai_action', title: 'Ava AI — Fit score calculated', description: `AI analysis complete. Score: 91/100. Recommended to advance.`, createdAt: '2025-03-15T08:12:00Z', performedBy: 'Ava AI', performedByRole: '' },
      { id: 'fb-6', eventType: 'application', title: 'Application received', description: 'New candidate application submitted for Agent position', createdAt: '2025-03-10T08:00:00Z', performedBy: 'System', performedByRole: 'Automated' },
    ];

    const displayEvents = timelineEvents.length > 0
      ? timelineEvents.map(e => ({
          id: e.id,
          eventType: e.eventType,
          title: e.eventType === 'stage_change'
            ? `Stage changed from "${e.fromStage}" to "${e.toStage}"`
            : e.eventType === 'field_edit'
            ? `Field "${e.fieldName}" updated`
            : e.notes || 'Activity recorded',
          description: e.notes && e.eventType !== 'stage_change' ? e.notes : '',
          createdAt: e.createdAt,
          performedBy: e.performedBy || 'System',
          performedByRole: e.performedByRole || 'Automated',
        }))
      : fallbackEvents;

    const renderTimelineItem = (event: any, index: number, isLast: boolean) => {
      const config = getEventTypeConfig(event.eventType);
      const eventDate = new Date(event.createdAt);
      const isAva = event.eventType === 'ai_action' || event.performedBy === 'Ava AI';

      return (
        <Box key={event.id || index} sx={{ display: 'flex', gap: '0', position: 'relative' }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 'var(--spacing-40)', flexShrink: 0, pt: 'var(--spacing-20)' }}>
            <Box sx={{ width: 'var(--spacing-12)', height: 'var(--spacing-12)', borderRadius: 'var(--border-radius-pill)', backgroundColor: config.dotColor, flexShrink: 0, zIndex: 1 }} />
            {!isLast && (
              <Box sx={{ width: 'var(--spacing-2)', flex: 1, backgroundColor: 'var(--background-neutral-soft)', mt: 'var(--spacing-4)' }} />
            )}
          </Box>
          <Box
            sx={{
              flex: 1,
              backgroundColor: isAva ? 'var(--background-warning-subtle)' : 'var(--background-paper-main)',
              border: 'var(--stroke-1) solid',
              borderColor: isAva ? 'var(--icon-warning-subtle)' : 'var(--border-neutral-soft)',
              borderRadius: 'var(--border-radius-4)',
              padding: 'var(--spacing-4) var(--spacing-4)',
              mb: 'var(--spacing-4)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
            }}
          >
            <Box sx={{ flex: 1, minWidth: '0' }}>
              <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-2)' }}>
                {event.title}
              </Typography>
              {event.description && (
                <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-2)' }}>
                  {event.description}
                </Typography>
              )}
              <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>
                {eventDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} · {eventDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 'var(--spacing-2)', flexShrink: 0, ml: 'var(--spacing-4)' }}>
              <Chip className="font-style-8"
                label={config.label}
                size="small"
                sx={{
                  backgroundColor: config.bgColor,
                  color: config.textColor,
                  height: 'var(--spacing-8)',
                  borderRadius: 'var(--border-radius-4)',
                }}
              />
              <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)', whiteSpace: 'nowrap' }}>
                {isAva ? (
                  <Box component="span" sx={{ color: 'var(--text-extended-orange-main)' }}>
                    {'< Ava AI'}
                  </Box>
                ) : (
                  event.performedBy
                )}
              </Typography>
            </Box>
          </Box>
        </Box>
      );
    };

    return (
      <Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--spacing-8)' }}>
          <Box>
            <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)', marginBottom: 'var(--spacing-2)' }}>
              Audit Trail
            </Typography>
            <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>
              Complete activity log for this candidate
            </Typography>
          </Box>
          <IqorSecondaryButton
            startIcon={<Box
              component="span"
              sx={{
                display: 'inline-block',
                width: "var(--spacing-16)",
                height: "var(--spacing-16)",
                minWidth: "var(--spacing-16)",
                minHeight: "var(--spacing-16)",
                flexShrink: 0,
                backgroundColor: 'currentColor',
                mask: `url("${DownloadFilledUrl}") no-repeat center`,
                maskSize: 'contain',
                WebkitMask: `url("${DownloadFilledUrl}") no-repeat center`,
                WebkitMaskSize: 'contain',
              }}
            />}
            sx={{
              border: 'var(--stroke-1) solid var(--border-disabled)',
              borderRadius: 'var(--border-radius-4)',
            }}
          >
            Export Log
          </IqorSecondaryButton>
        </Box>

        {loadingTimeline ? (
          <Box sx={{ textAlign: 'center', padding: 'var(--spacing-8)' }}>
            <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)'}}>Loading audit trail...</Typography>
          </Box>
        ) : (
          <Box sx={{ pl: 'var(--spacing-2)' }}>
            {displayEvents.map((event, index) =>
              renderTimelineItem(event, index, index === displayEvents.length - 1)
            )}
          </Box>
        )}
      </Box>
    );
  };

  // Build tabs array
  const tabs: TabDescriptor[] = [
    { key: 0, label: 'Candidate Summary', content: renderCandidateSummaryTab() },
    { key: 1, label: 'Notes / Communication', content: renderNotesTab() },
    { key: 2, label: 'Documents', content: renderDocumentsTab() },
    { key: 3, label: 'Offers / Background Check', content: renderOffersTab() },
    { key: 4, label: 'Audit Trail', content: renderAuditTrailTab() },
  ];


  const progressStages = pipelineMode === 'Exempt' ? [
    { label: 'Apply/Prescr.', status: 'Prescreening' },
    { label: 'Interview', status: 'Preoffer Docs' },
    { label: 'Legal', status: 'Offer (Legal)' },
    { label: 'PreOnboard', status: 'PreOnboarding' },
    { label: 'BGC', status: 'Background Check' },
    { label: 'PreHire', status: 'PreHire Validation' },
    { label: 'Ready', status: 'Ready for Hire' },
    { label: 'New Hire', status: 'New Hire' },
  ] : [
    { label: 'Prescr.', status: 'Prescreening' },
    { label: 'Preoffer', status: 'Preoffer Docs' },
    { label: 'Verbal', status: 'Verbal Offer' },
    { label: 'Legal', status: 'Offer (Legal)' },
    { label: 'PreOnboard', status: 'PreOnboarding' },
    { label: 'BGC', status: 'Background Check' },
    { label: 'PreHire', status: 'PreHire Validation' },
    { label: 'Ready', status: 'Ready for Hire' },
    { label: 'New Hire', status: 'New Hire' },
  ];
  const currentStageIndex = progressStages.findIndex(s => s.status === candidate.status);

  const tabLabels = ['Summary', 'Notes / Comms', 'Documents', 'Offers / BGC', 'Audit Trail'];

  const candidateHeaderContent = (
    <Box sx={{ background: 'var(--background-paper-main)' }}>
      <Box sx={{ display: 'flex', gap: '0', padding: 'var(--spacing-14) var(--spacing-24) 0 var(--spacing-14)' }}>
          {/* Profile Photo */}
          <Box sx={{
            width: 'var(--spacing-96)', minWidth: 'var(--spacing-96)', display: 'flex', flexDirection: 'column', alignItems: 'center', alignSelf: 'flex-start', pt: 'var(--spacing-2)',
          }}>
            <input
              type="file"
              data-testid="candidate-detail-view__photo-input"
              ref={photoInputRef}
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handlePhotoUpload}
            />
            <Box sx={{
              width: 'var(--spacing-80)', height: 'var(--spacing-80)', borderRadius: 'var(--border-radius-12)', display: 'flex', alignItems: 'center', justifyContent: 'center',
              position: 'relative', flexShrink: 0,
              background: profilePhoto ? 'transparent' : 'var(--background-neutral-soft)',
              border: 'var(--stroke-2) solid var(--border-neutral-soft)', boxShadow: 'var(--shadow-1)',
              aspectRatio: '1 / 1', overflow: 'hidden',
            }}>
              {profilePhoto && (
                <img src={profilePhoto} alt={candidate.fullName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              )}
              <Box
                data-testid="candidate-detail-view__photo-upload-button"
                onClick={() => photoInputRef.current?.click()}
                sx={{
                  position: 'absolute', bottom: -4, right: -4, width: 'var(--spacing-24)', height: 'var(--spacing-24)', borderRadius: 'var(--border-radius-pill)',
                  background: 'var(--background-paper-main)', border: 'var(--stroke-2) solid var(--background-neutral-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', transition: 'all .15s', zIndex: 1,
                  '&:hover': { background: 'var(--background-neutral-subtle)', borderColor: 'var(--background-secondary-main)' },
                }}
              >
                <Box
                  component="span"
                  sx={{
                    display: 'inline-block',
                    width: "var(--spacing-12)",
                    height: "var(--spacing-12)",
                    minWidth: "var(--spacing-12)",
                    minHeight: "var(--spacing-12)",
                    flexShrink: 0,
                    backgroundColor: 'var(--text-disabled)',
                    mask: `url("${AttachFileBorderFilledUrl}") no-repeat center`,
                    maskSize: 'contain',
                    WebkitMask: `url("${AttachFileBorderFilledUrl}") no-repeat center`,
                    WebkitMaskSize: 'contain',
                  }}
                />
              </Box>
            </Box>
          </Box>

          {/* Name, Tags & Actions */}
          <Box sx={{ flex: 1, minWidth: '0' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 'var(--spacing-4)' }}>
              <Box>
                <Typography className="font-style-14" sx={{ color: 'var(--text-primary-main)', lineHeight: 1.3}}>
                  {candidate.fullName}
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-4)', alignItems: 'center', mt: 'var(--spacing-2)' }}>
                  {[
                    candidate.candidateId,
                    candidate.status,
                    candidate.requisitionId,
                    candidate.geoRegion || 'PHL',
                  ].filter(Boolean).map((tag, i) => (
                    <Box className="font-style-6" key={i} sx={{ display: 'inline-flex', alignItems: 'center', padding: 'var(--spacing-2) var(--spacing-8)', borderRadius: 'var(--border-radius-4)', background: 'var(--background-neutral-soft)', color: 'var(--text-neutral-main)', letterSpacing: '.02em' }}>
                      {tag}
                    </Box>
                  ))}
                </Box>
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)', flexShrink: 0 }}>
                {showPrehireButton && onOpenPrehire && (
                  <IqorSecondaryButton data-testid="candidate-detail-view__prehire-review-button" onClick={() => onOpenPrehire(candidate.candidateId)} sx={{
                    padding: 'var(--spacing-4) var(--spacing-12)', minHeight: '0',
                  }}>
                    Prehire Review
                  </IqorSecondaryButton>
                )}
                <Tooltip title="Open Candidate Portal" placement="left">
                  <IconButton data-testid="candidate-detail-view__open-portal-button" onClick={() => {
                    sessionStorage.setItem(`candidate-${candidate.candidateId}`, JSON.stringify(candidate));
                    window.open(`${window.location.origin}?portal=true&candidateId=${candidate.candidateId}`, '_blank');
                  }} sx={{ color: 'var(--text-disabled)', '&:hover': { color: 'var(--text-primary-main)', background: 'var(--background-neutral-soft)' } }}>
                    <Box
                      component="span"
                      sx={{
                        display: 'inline-block',
                        width: "var(--spacing-18)",
                        height: "var(--spacing-18)",
                        minWidth: "var(--spacing-18)",
                        minHeight: "var(--spacing-18)",
                        flexShrink: 0,
                        backgroundColor: 'currentColor',
                        mask: `url("${ProgramPortalBorderFilledUrl}") no-repeat center`,
                        maskSize: 'contain',
                        WebkitMask: `url("${ProgramPortalBorderFilledUrl}") no-repeat center`,
                        WebkitMaskSize: 'contain',
                      }}
                    />
                  </IconButton>
                </Tooltip>
                <Box data-testid="candidate-detail-view__close-button" onClick={onBack} sx={{
                  width: 'var(--spacing-28)', height: 'var(--spacing-28)', borderRadius: 'var(--border-radius-8)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: 'var(--background-neutral-soft)', color: 'var(--text-disabled)', cursor: 'pointer', flexShrink: 0,
                  '&:hover': { background: 'var(--background-neutral-soft)', color: 'var(--text-primary-main)' },
                }}>
                  <Box
                    component="span"
                    sx={{
                      display: 'inline-block',
                      width: "var(--spacing-14)",
                      height: "var(--spacing-14)",
                      minWidth: "var(--spacing-14)",
                      minHeight: "var(--spacing-14)",
                      flexShrink: 0,
                      backgroundColor: 'currentColor',
                      mask: `url("${CloseBorderFilledUrl}") no-repeat center`,
                      maskSize: 'contain',
                      WebkitMask: `url("${CloseBorderFilledUrl}") no-repeat center`,
                      WebkitMaskSize: 'contain',
                    }}
                  />
                </Box>
              </Box>
            </Box>

            {/* SECTION B — Pipeline Progress Bar */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: '0', pb: 'var(--spacing-12)', pt: 'var(--spacing-4)' }}>
              {progressStages.map((stage, idx) => {
                const isCompleted = currentStageIndex >= 0 && idx < currentStageIndex;
                const isActive = idx === currentStageIndex;
                return (
                  <React.Fragment key={stage.status}>
                    {idx > 0 && (
                      <Box sx={{ flex: 1, height: 'var(--spacing-2)', background: isCompleted ? 'var(--background-success-main)' : 'var(--background-neutral-soft)', minWidth: 'var(--spacing-8)', mx: 'calc(-1 * var(--spacing-2))' }} />
                    )}
                    <Tooltip title={stage.status} placement="top" arrow>
                      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: '0', flex: '0 0 auto', px: 'var(--spacing-4)', cursor: 'default' }}>
                        <Box className="font-style-8" sx={{
                          width: 'var(--spacing-28)', height: 'var(--spacing-28)', borderRadius: 'var(--border-radius-pill)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all .15s',
                          ...(isCompleted ? { background: 'var(--background-success-main)', color: 'var(--text-softer)' } :
                              isActive ? { background: 'var(--background-primary-main)', color: 'var(--text-softer)', boxShadow: 'var(--shadow-2)' } :
                              { background: 'var(--background-neutral-soft)', color: 'var(--text-disabled)', border: 'var(--stroke-2) solid var(--background-neutral-soft)' }),
                        }}>
                          {isCompleted ? '✓' : idx + 1}
                        </Box>
                        <Typography className="font-style-5" sx={{ textAlign: 'center', lineHeight: 1.2, whiteSpace: 'nowrap', mt: 'var(--spacing-4)', letterSpacing: '.01em',
                          ...(isActive ? { color: 'var(--text-primary-main)' } : isCompleted ? { color: 'var(--text-success-main)' } : { color: 'var(--text-disabled)' }),
                        }}>
                          {stage.label}
                        </Typography>
                      </Box>
                    </Tooltip>
                  </React.Fragment>
                );
              })}
            </Box>
          </Box>
        </Box>
      </Box>
  );

  const applicationSelectorContent = (
    <Box sx={{
      background: 'var(--background-paper-main)',
      borderBottom: 'var(--stroke-1) solid var(--border-neutral-soft)',
      padding: 'var(--spacing-8) var(--spacing-20)',
    }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 'var(--spacing-8)' }}>
          <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)'}}>
            All Applications ({1})
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
            <Typography className="font-style-6" sx={{ color: 'var(--text-secondary-main)', textTransform: 'uppercase', letterSpacing: '.05em' }}>
              Select Application
            </Typography>
            <Select className="font-style-8"
              data-testid="candidate-detail-view__application-select"
              size="small"
              value={candidate.requisitionId}
              onChange={(e) => {
                if (onRequisitionChange) {
                  onRequisitionChange(candidate.candidateId, e.target.value);
                }
              }}
              sx={{ minWidth: 'var(--spacing-240)', height: 'var(--spacing-28)',
                '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--background-info-soft)', borderRadius: 'var(--border-radius-8)' },
                '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--text-secondary-soft)' },
                '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--background-secondary-main)' },
              }}
            >
              {requisitions.filter(r => !r.requisitionId.startsWith('CONF-')).map(req => (
                <MenuItem className="font-style-7" data-testid={`candidate-detail-view__application-option-${req.requisitionId}`} key={req.requisitionId} value={req.requisitionId}>
                  {req.requisitionId} – {req.jobTitle || 'Open Position'}
                </MenuItem>
              ))}
              {requisitions.length === 0 && (
                <MenuItem className="font-style-7" value={candidate.requisitionId}>
                  {candidate.requisitionId} – {candidate.positionApplied || candidate.jobOpening || 'Position'}
                </MenuItem>
              )}
            </Select>
          </Box>
        </Box>

        <Box sx={{ border: 'var(--stroke-1) solid var(--border-neutral-soft)', borderRadius: 'var(--border-radius-8)', overflow: 'hidden' }}>
          <Box sx={{
            display: 'grid',
            gridTemplateColumns: '1.2fr 1.2fr 1.2fr 1.2fr 1fr 0.7fr 0.6fr',
            background: 'var(--background-neutral-subtle)',
            borderBottom: 'var(--stroke-1) solid var(--border-neutral-soft)',
            padding: 'var(--spacing-4) var(--spacing-14)',
          }}>
            {['REQUISITION ID', 'JOB TITLE', 'APPLICATION ID', 'APPLICATION DATE', 'WORK LOCATION', 'DOCUMENT STATUS', 'ACTIONS'].map(h => (
              <Typography className="font-style-6" key={h} sx={{ color: 'var(--text-disabled)', textTransform: 'uppercase', letterSpacing: '.04em' }}>
                {h}
              </Typography>
            ))}
          </Box>
          <Box sx={{
            display: 'grid',
            gridTemplateColumns: '1.2fr 1.2fr 1.2fr 1.2fr 1fr 0.7fr 0.6fr',
            padding: 'var(--spacing-8) var(--spacing-14)',
            alignItems: 'center',
          }}>
            <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)' }}>
              {candidate.requisitionId}
            </Typography>
            <Typography className="font-style-7" sx={{ color: 'var(--text-primary-main)' }}>
              {candidate.positionApplied || candidate.jobOpening || ''}
            </Typography>
            <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>
              {candidate.applicationId || candidate.candidateId}
            </Typography>
            <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>
              {candidate.applicationDate || candidate.appliedDate || ''}
            </Typography>
            <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>
              {candidate.workLocation || ''}
            </Typography>
            <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)' }}>
              {(candidate as any).documentsSubmitted || 0}/{(candidate as any).documentsRequired || 0}
            </Typography>
            <IqorOutlinedDangerButton className="font-style-5"
              data-testid="candidate-detail-view__withdraw-button"
              size="small"
              sx={{ height: 'var(--spacing-24)', minWidth: '0', px: 'var(--spacing-8)',
              }}
            >
              Withdraw
            </IqorOutlinedDangerButton>
          </Box>
        </Box>
      </Box>
  );

  return (
    <>
    <EditLayout
      title=""
      customHeader={candidateHeaderContent}
      subHeader={applicationSelectorContent}
      tabs={tabLabels.map((label, idx) => ({ label, index: idx }))}
      activeTab={selectedTab}
      onTabChange={(idx) => handleTabChange({} as any, idx)}
    >
      <Box sx={{ flex: 1, padding: 'var(--spacing-16)', background: 'var(--background-neutral-subtle)', overflowY: 'auto' }}>
        {tabs[selectedTab]?.content}
      </Box>

      {/* Add Note Modal */}
      <IqorModal
        data-testid="candidate-detail-view__add-note-modal"
        open={addNoteModalOpen}
        onClose={() => setAddNoteModalOpen(false)}
        title="Add New Note"
        actions={
          <>
            <IqorSecondaryButton data-testid="candidate-detail-view__add-note-cancel-button" onClick={() => setAddNoteModalOpen(false)}>
              Cancel
            </IqorSecondaryButton>
            <IqorPrimaryButton data-testid="candidate-detail-view__add-note-submit-button" onClick={handleAddNote} disabled={!noteText.trim()}>
              Add Note
            </IqorPrimaryButton>
          </>
        }
      >
        <Box>
          <Typography className="font-style-8"
            sx={{
              color: 'var(--text-primary-main)',
              marginBottom: 'var(--spacing-2)',
            }}
          >
            Note
          </Typography>
          <TextField className="font-style-7"
            fullWidth
            multiline
            rows={6}
            data-testid="candidate-detail-view__add-note-textarea"
            placeholder="Enter note here..."
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 'var(--border-radius-8)',
              },
            }}
          />
        </Box>
      </IqorModal>

      {/* Send Email Modal */}
      <IqorModal
        data-testid="candidate-detail-view__send-email-modal"
        open={sendEmailModalOpen}
        onClose={() => setSendEmailModalOpen(false)}
        maxWidth="md"
        title={`Send Email to ${candidate.fullName}`}
        actions={
          <>
            <IqorSecondaryButton data-testid="candidate-detail-view__send-email-cancel-button" onClick={() => setSendEmailModalOpen(false)}>
              Cancel
            </IqorSecondaryButton>
            {/* canonical-button-exception: blue accent for Send Email primary CTA */}
            <IqorPrimaryButton
              data-testid="candidate-detail-view__send-email-submit-button"
              onClick={handleSendEmail}
              disabled={!emailSubject.trim() || !emailMessage.trim()}
              sx={{
                backgroundColor: !emailSubject.trim() || !emailMessage.trim() ? 'var(--action-disabled)' : 'var(--background-secondary-main)',
                '&:hover': {
                  backgroundColor: !emailSubject.trim() || !emailMessage.trim() ? 'var(--action-disabled)' : 'var(--background-secondary-hard)',
                },
              }}
            >
              Send Email
            </IqorPrimaryButton>
          </>
        }
      >
        <Box>
          <Typography className="font-style-7"
            sx={{
              color: 'var(--text-neutral-main)',
              marginBottom: 'var(--spacing-8)',
            }}
          >
            Compose and send an email to the candidate
          </Typography>

          {/* Template */}
          <Box sx={{ marginBottom: 'var(--spacing-4)' }}>
            <Typography className="font-style-8"
              sx={{
                color: 'var(--text-primary-main)',
                marginBottom: 'var(--spacing-2)',
              }}
            >
              Template
            </Typography>
            <Select className="font-style-7"
              fullWidth
              data-testid="candidate-detail-view__email-template-select"
              value={emailTemplate}
              onChange={(e) => setEmailTemplate(e.target.value)}
              displayEmpty
              sx={{
                borderRadius: 'var(--border-radius-8)',
              }}
            >
              <MenuItem className="font-style-7" value="" sx={{ color: 'var(--text-neutral-main)' }}>
                Choose a template
              </MenuItem>
              <MenuItem className="font-style-7" value="interview_invitation">
                Interview Invitation
              </MenuItem>
              <MenuItem className="font-style-7" value="offer_letter">
                Offer Letter
              </MenuItem>
              <MenuItem className="font-style-7" value="document_request">
                Document Request
              </MenuItem>
              <MenuItem className="font-style-7" value="rejection">
                Rejection Notice
              </MenuItem>
              <MenuItem className="font-style-7" value="withdrawal">
                Withdrawal Confirmation
              </MenuItem>
              <MenuItem className="font-style-7" value="status_update">
                Application Status Update
              </MenuItem>
            </Select>
          </Box>

          {/* Subject */}
          <Box sx={{ marginBottom: 'var(--spacing-4)' }}>
            <Typography className="font-style-8"
              sx={{
                color: 'var(--text-primary-main)',
                marginBottom: 'var(--spacing-2)',
              }}
            >
              Subject
            </Typography>
            <TextField className="font-style-7"
              fullWidth
              placeholder="Email subject"
              data-testid="candidate-detail-view__email-subject-input"
              value={emailSubject}
              onChange={(e) => setEmailSubject(e.target.value)}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 'var(--border-radius-8)',
                },
              }}
            />
          </Box>

          {/* Message */}
          <Box sx={{ marginBottom: 'var(--spacing-4)' }}>
            <Typography className="font-style-8"
              sx={{
                color: 'var(--text-primary-main)',
                marginBottom: 'var(--spacing-2)',
              }}
            >
              Message
            </Typography>
            <TextField className="font-style-7"
              fullWidth
              multiline
              rows={10}
              placeholder="Email content"
              data-testid="candidate-detail-view__email-message-input"
              value={emailMessage}
              onChange={(e) => setEmailMessage(e.target.value)}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 'var(--border-radius-8)',
                },
              }}
            />
          </Box>

          {/* Request Document Upload */}
          <Box sx={{ marginBottom: 'var(--spacing-4)' }}>
            <FormControlLabel
              control={
                <IqorCheckbox
                  data-testid="candidate-detail-view__request-document-upload-checkbox"
                  checked={requestDocumentUpload}
                  onChange={(e) => setRequestDocumentUpload(e.target.checked)}
                  sx={{
                    color: 'var(--text-disabled)',
                    '&.Mui-checked': {
                      color: 'var(--text-secondary-main)',
                    },
                  }}
                />
              }
              label={
                <Typography className="font-style-7" sx={{ color: 'var(--text-primary-main)' }}>
                  Request document upload from candidate
                </Typography>
              }
            />
          </Box>

          {/* Attachments */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography className="font-style-8"
              sx={{
                color: 'var(--text-primary-main)',
              }}
            >
              Attachments (Optional)
            </Typography>
            <IqorSecondaryButton
              startIcon={<Box
                component="span"
                sx={{
                  display: 'inline-block',
                  width: "var(--spacing-16)",
                  height: "var(--spacing-16)",
                  minWidth: "var(--spacing-16)",
                  minHeight: "var(--spacing-16)",
                  flexShrink: 0,
                  backgroundColor: 'var(--background-neutral-hard)',
                  mask: `url("${AdminBorderFilledUrl}") no-repeat center`,
                  maskSize: 'contain',
                  WebkitMask: `url("${AdminBorderFilledUrl}") no-repeat center`,
                  WebkitMaskSize: 'contain',
                }}
              />}
              sx={{
                border: 'var(--stroke-1) solid var(--border-disabled)',
              }}
            >
              Attach Files
            </IqorSecondaryButton>
          </Box>
        </Box>
      </IqorModal>

      {/* Create Background Check Record Modal */}
      <IqorModal
        data-testid="candidate-detail-view__create-bgc-modal"
        open={createBGCModalOpen}
        onClose={() => setCreateBGCModalOpen(false)}
        maxWidth="lg"
        PaperProps={{ sx: { maxWidth: '50rem' } }}
        title="Create Background Check Record"
        actions={
          <>
            <IqorDangerButton data-testid="candidate-detail-view__create-bgc-cancel-button" onClick={() => setCreateBGCModalOpen(false)}>
              Cancel
            </IqorDangerButton>
            <IqorSuccessButton
              data-testid="candidate-detail-view__create-bgc-save-button"
              onClick={handleSaveBGCRecord}
              disabled={bgcDocuments.length === 0}
            >
              Save
            </IqorSuccessButton>
          </>
        }
      >
        <Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-4)' }}>
            <Typography className="font-style-8"
              sx={{
                color: 'var(--text-primary-main)',
              }}
            >
              Background Check Documents
            </Typography>
            {/* canonical-button-exception: blue accent for BGC Add Document CTA */}
            <IqorPrimaryButton
              data-testid="candidate-detail-view__add-bgc-document-button"
              onClick={handleAddBGCDocument}
              sx={{
                backgroundColor: 'var(--background-secondary-main)',
                '&:hover': {
                  backgroundColor: 'var(--background-secondary-hard)',
                },
              }}
            >
              Add Document
            </IqorPrimaryButton>
          </Box>

          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: 'var(--background-neutral-subtle)' }}>
                <TableCell className="font-style-10" sx={{ color: 'var(--text-primary-main)', width: '15%' }}>
                  Document Type
                </TableCell>
                <TableCell className="font-style-10" sx={{ color: 'var(--text-primary-main)', width: '12%' }}>
                  BGC Order ID
                </TableCell>
                <TableCell className="font-style-10" sx={{ color: 'var(--text-primary-main)', width: '12%' }}>
                  Vendor Name
                </TableCell>
                <TableCell className="font-style-10" sx={{ color: 'var(--text-primary-main)', width: '12%' }}>
                  BGC Request Date
                </TableCell>
                <TableCell className="font-style-10" sx={{ color: 'var(--text-primary-main)', width: '13%' }}>
                  BGC Completion Date
                </TableCell>
                <TableCell className="font-style-10" sx={{ color: 'var(--text-primary-main)', width: '10%' }}>
                  BGC Result
                </TableCell>
                <TableCell className="font-style-10" sx={{ color: 'var(--text-primary-main)', width: '10%' }}>
                  Attachment
                </TableCell>
                <TableCell className="font-style-10" sx={{ color: 'var(--text-primary-main)', width: '13%' }}>
                  Comment
                </TableCell>
                <TableCell className="font-style-10" sx={{ color: 'var(--text-primary-main)', width: '5%' }}>
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {bgcDocuments.map((doc, index) => (
                <TableRow key={index}>
                  <TableCell>
                    <Select className="font-style-7"
                      fullWidth
                      displayEmpty
                      value={doc.documentType}
                      onChange={(e) => {
                        const updated = [...bgcDocuments];
                        updated[index].documentType = e.target.value;
                        setBgcDocuments(updated);
                      }}
                      sx={{
                        '& .MuiOutlinedInput-notchedOutline': {
                          borderColor: 'var(--border-disabled)',
                        },
                        borderRadius: 'var(--border-radius-8)',
                      }}
                    >
                      <MenuItem value="" disabled>
                        <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>
                          Select...
                        </Typography>
                      </MenuItem>
                      <MenuItem value="Criminal BGC">Criminal BGC</MenuItem>
                      <MenuItem value="Medical BGC">Medical BGC</MenuItem>
                      <MenuItem value="Educational BGC">Educational BGC</MenuItem>
                      <MenuItem value="Employment BGC">Employment BGC</MenuItem>
                      <MenuItem value="Reference Check">Reference Check</MenuItem>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <TextField className="font-style-7"
                      fullWidth
                      placeholder="BGC-2024-xxx"
                      value={doc.orderId}
                      onChange={(e) => {
                        const updated = [...bgcDocuments];
                        updated[index].orderId = e.target.value;
                        setBgcDocuments(updated);
                      }}
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          borderRadius: 'var(--border-radius-8)',
                        },
                      }}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField className="font-style-7"
                      fullWidth
                      placeholder="Vendor name"
                      value={doc.vendorName}
                      onChange={(e) => {
                        const updated = [...bgcDocuments];
                        updated[index].vendorName = e.target.value;
                        setBgcDocuments(updated);
                      }}
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          borderRadius: 'var(--border-radius-8)',
                        },
                      }}
                    />
                  </TableCell>
                  <TableCell>
                    <SingleDatePicker
                      variant="input"
                      size="small"
                      value={doc.requestDate}
                      onChange={(v) => {
                        const updated = [...bgcDocuments];
                        updated[index].requestDate = v;
                        setBgcDocuments(updated);
                      }}
                    />
                  </TableCell>
                  <TableCell>
                    <SingleDatePicker
                      variant="input"
                      size="small"
                      value={doc.completionDate}
                      onChange={(v) => {
                        const updated = [...bgcDocuments];
                        updated[index].completionDate = v;
                        setBgcDocuments(updated);
                      }}
                    />
                  </TableCell>
                  <TableCell>
                    <Select className="font-style-7"
                      fullWidth
                      displayEmpty
                      value={doc.result}
                      onChange={(e) => {
                        const updated = [...bgcDocuments];
                        updated[index].result = e.target.value;
                        setBgcDocuments(updated);
                      }}
                      sx={{
                        '& .MuiOutlinedInput-notchedOutline': {
                          borderColor: 'var(--border-disabled)',
                        },
                        borderRadius: 'var(--border-radius-8)',
                      }}
                    >
                      <MenuItem value="" disabled>
                        <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>
                          Result
                        </Typography>
                      </MenuItem>
                      <MenuItem value="Pass">Pass</MenuItem>
                      <MenuItem value="Fail">Fail</MenuItem>
                      <MenuItem value="Pending">Pending</MenuItem>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <IqorSecondaryButton
                      startIcon={<Box
                        component="span"
                        sx={{
                          display: 'inline-block',
                          width: "var(--spacing-14)",
                          height: "var(--spacing-14)",
                          minWidth: "var(--spacing-14)",
                          minHeight: "var(--spacing-14)",
                          flexShrink: 0,
                          backgroundColor: 'var(--background-neutral-hard)',
                          mask: `url("${AdminBorderFilledUrl}") no-repeat center`,
                          maskSize: 'contain',
                          WebkitMask: `url("${AdminBorderFilledUrl}") no-repeat center`,
                          WebkitMaskSize: 'contain',
                        }}
                      />}
                      sx={{
                        border: 'var(--stroke-1) solid var(--border-disabled)',
                        padding: 'var(--spacing-2) var(--spacing-2)',
                      }}
                    >
                      Attach
                    </IqorSecondaryButton>
                  </TableCell>
                  <TableCell>
                    <TextField className="font-style-7"
                      fullWidth
                      placeholder="Add comment..."
                      value={doc.comment}
                      onChange={(e) => {
                        const updated = [...bgcDocuments];
                        updated[index].comment = e.target.value;
                        setBgcDocuments(updated);
                      }}
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          borderRadius: 'var(--border-radius-8)',
                        },
                      }}
                    />
                  </TableCell>
                  <TableCell>
                    <IconButton
                      data-testid={`candidate-detail-view__remove-bgc-document-button-${index}`}
                      onClick={() => handleRemoveBGCDocument(index)}
                      sx={{
                        color: 'var(--text-error-main)',
                        '&:hover': {
                          backgroundColor: 'var(--background-error-soft)',
                        },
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
                          backgroundColor: 'var(--background-error-main)',
                          mask: `url("${CloseBorderFilledUrl}") no-repeat center`,
                          maskSize: 'contain',
                          WebkitMask: `url("${CloseBorderFilledUrl}") no-repeat center`,
                          WebkitMaskSize: 'contain',
                        }}
                      />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      </IqorModal>

      {/* Document Verification Modal */}
      <IqorModal
        data-testid="candidate-detail-view__verification-modal"
        open={verificationModalOpen}
        onClose={() => setVerificationModalOpen(false)}
        title="Document Verification"
        iconUrl={UserSecurityBorderFilledUrl}
        actions={
          <>
            <IqorSecondaryButton data-testid="candidate-detail-view__verification-cancel-button" onClick={() => setVerificationModalOpen(false)}>
              Cancel
            </IqorSecondaryButton>
            {/* canonical-button-exception: iQor AI blue→red gradient accent for Save Verification (AI-driven document verification) */}
            <IqorPrimaryButton
              data-testid="candidate-detail-view__verification-save-button"
              onClick={handleSaveVerification}
              sx={{
                background: 'linear-gradient(135deg, var(--background-extended-blue-main) 0%, var(--background-extended-red-main) 100%)',
                '&:hover': {
                  background: 'linear-gradient(135deg, var(--background-extended-blue-hard) 0%, var(--background-extended-red-hard) 100%)',
                },
              }}
            >
              Save Verification
            </IqorPrimaryButton>
          </>
        }
      >
        <Box>
          {selectedDocForVerification && (
            <>
              <Typography className="font-style-10"
                sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-8)',
                }}
              >
                {selectedDocForVerification.name}
              </Typography>

              <Typography className="font-style-7"
                sx={{
                  color: 'var(--text-neutral-main)',
                  marginBottom: 'var(--spacing-2)',
                }}
              >
                File: {selectedDocForVerification.fileName}
              </Typography>

              <Typography className="font-style-7"
                sx={{
                  color: 'var(--text-neutral-main)',
                  marginBottom: 'var(--spacing-8)',
                }}
              >
                Uploaded: {selectedDocForVerification.uploadedDate}
              </Typography>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-4)' }}>
                <Typography className="font-style-8"
                  sx={{
                    color: 'var(--text-primary-main)',
                  }}
                >
                  Current Status:
                </Typography>
                <Chip className="font-style-8"
                  label={selectedDocForVerification.status}
                  icon={<Box
                    component="span"
                    sx={{
                      display: 'inline-block',
                      width: "var(--spacing-14)",
                      height: "var(--spacing-14)",
                      minWidth: "var(--spacing-14)",
                      minHeight: "var(--spacing-14)",
                      flexShrink: 0,
                      backgroundColor: 'var(--background-secondary-main)',
                      mask: `url("${UploadFilledUrl}") no-repeat center`,
                      maskSize: 'contain',
                      WebkitMask: `url("${UploadFilledUrl}") no-repeat center`,
                      WebkitMaskSize: 'contain',
                    }}
                  />}
                  sx={{
                    backgroundColor: 'var(--background-info-soft)',
                    color: 'var(--text-secondary-hard)',
                    height: 'var(--spacing-8)',
                  }}
                />
              </Box>

              <Typography className="font-style-8"
                sx={{
                  color: 'var(--text-primary-main)',
                  marginBottom: 'var(--spacing-2)',
                }}
              >
                Verification Status
              </Typography>

              <Select className="font-style-7"
                fullWidth
                value={verificationStatus}
                onChange={(e) => setVerificationStatus(e.target.value)}
                sx={{
                  marginBottom: 'var(--spacing-4)',
                  '& .MuiOutlinedInput-notchedOutline': {
                    borderColor: 'var(--border-disabled)',
                  },
                  borderRadius: 'var(--border-radius-8)',
                }}
              >
                <MenuItem value="Uploaded">
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                    <Box
                      component="span"
                      sx={{
                        display: 'inline-block',
                        width: "var(--spacing-16)",
                        height: "var(--spacing-16)",
                        minWidth: "var(--spacing-16)",
                        minHeight: "var(--spacing-16)",
                        flexShrink: 0,
                        backgroundColor: 'var(--background-neutral-hard)',
                        mask: `url("${CheckSmallBorderFilledUrl}") no-repeat center`,
                        maskSize: 'contain',
                        WebkitMask: `url("${CheckSmallBorderFilledUrl}") no-repeat center`,
                        WebkitMaskSize: 'contain',
                      }}
                    />
                    <Typography className="font-style-7">Uploaded</Typography>
                  </Box>
                </MenuItem>
                <MenuItem value="Validated">
                  <Typography className="font-style-7">
                    Validated (AI bot will validate)
                  </Typography>
                </MenuItem>
                <MenuItem value="Verified">
                  <Typography className="font-style-7">Verified</Typography>
                </MenuItem>
              </Select>

              <Typography className="font-style-8"
                sx={{
                  color: 'var(--text-primary-main)',
                  marginBottom: 'var(--spacing-2)',
                }}
              >
                Verification Notes
              </Typography>

              <TextField
                fullWidth
                multiline
                rows={4}
                placeholder="Add notes about the verification process, reasons for failure, etc."
                value={verificationNotes}
                onChange={(e) => setVerificationNotes(e.target.value)}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    '& fieldset': {
                      borderColor: 'var(--border-disabled)',
                    },
                  },
                }}
              />
            </>
          )}
        </Box>
      </IqorModal>

      {/* Upload Documents Modal */}
      <IqorModal
        open={uploadDocumentsModalOpen}
        onClose={() => { setUploadDocumentsModalOpen(false); setCustomDocumentName(''); setAdditionalDocuments([]); }}
        maxWidth="md"
        PaperProps={{ sx: { maxWidth: '50rem' } }}
        title="Upload Documents"
        subtitle={`Candidate: ${candidate.fullName}`}
        actions={
          <>
            <IqorSecondaryButton onClick={() => setUploadDocumentsModalOpen(false)}>
              Cancel
            </IqorSecondaryButton>
            <IqorPrimaryButton
              onClick={handleUploadDocument}
              disabled={selectedDocumentTypes.length === 0}
            >
              Upload ({selectedDocumentTypes.length})
            </IqorPrimaryButton>
          </>
        }
      >
        <Box>
          <Typography className="font-style-8"
            sx={{
              color: 'var(--text-primary-main)',
              marginBottom: 'var(--spacing-2)',
            }}
          >
            Select Document Types * (You can select multiple)
          </Typography>

          <Select className="font-style-7"
            fullWidth
            multiple
            value={selectedDocumentTypes}
            onChange={(e) => setSelectedDocumentTypes(typeof e.target.value === 'string' ? e.target.value.split(',') : e.target.value)}
            displayEmpty
            renderValue={(selected) => {
              if (selected.length === 0) {
                return <Typography sx={{ color: 'var(--text-neutral-main)' }}>Choose the documents you want to upload</Typography>;
              }
              return (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-2)' }}>
                  {selected.map((value) => (
                    <Chip className="font-style-7"
                      key={value}
                      label={value}
                      size="small"
                      sx={{
                        backgroundColor: 'var(--background-primary-soft)',
                        color: 'var(--text-primary-hard)',
                        maxWidth: '100%',
                      }}
                    />
                  ))}
                </Box>
              );
            }}
            sx={{
              marginBottom: 'var(--spacing-8)',
              '& .MuiOutlinedInput-notchedOutline': {
                borderColor: 'var(--border-disabled)',
              },
              borderRadius: 'var(--border-radius-8)',
            }}
          >
            {ALL_DOCUMENTS.map((doc, index) => (
              <MenuItem className="font-style-7" key={index} value={doc.name}>
                <IqorCheckbox
                  checked={selectedDocumentTypes.indexOf(doc.name) > -1}
                  sx={{
                    color: 'var(--text-disabled)',
                    '&.Mui-checked': {
                      color: 'var(--text-primary-main)',
                    },
                  }}
                />
                <Typography className="font-style-7">{doc.name}</Typography>
              </MenuItem>
            ))}
          </Select>

          <Box
            sx={{
              marginBottom: 'var(--spacing-8)',
              padding: 'var(--spacing-4)',
              backgroundColor: 'var(--background-neutral-subtle)',
              borderRadius: 'var(--border-radius-8)',
              border: 'var(--stroke-1) solid var(--border-neutral-soft)',
            }}
          >
            <Typography className="font-style-8"
              sx={{
                color: 'var(--text-primary-main)',
                marginBottom: 'var(--spacing-4)',
              }}
            >
              Add Additional Documents
            </Typography>
            <Typography className="font-style-7"
              sx={{
                color: 'var(--text-neutral-main)',
                marginBottom: 'var(--spacing-4)',
              }}
            >
              If the document you need is not in the list above, add it here:
            </Typography>
            <Box sx={{ display: 'flex', gap: 'var(--spacing-2)', alignItems: 'center' }}>
              <TextField
                size="small"
                placeholder="Enter document name..."
                value={customDocumentName}
                onChange={(e) => setCustomDocumentName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomDocument();
                  }
                }}
                sx={{
                  flex: 1,
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 'var(--border-radius-8)',
                    '& .MuiOutlinedInput-notchedOutline': {
                      borderColor: 'var(--border-disabled)',
                    },
                  },
                }}
              />
              <IqorSecondaryButton
                onClick={handleAddCustomDocument}
                disabled={!customDocumentName.trim()}
                sx={{
                  border: 'var(--stroke-1) solid var(--border-primary-main)',
                  color: 'var(--text-primary-main)',
                  whiteSpace: 'nowrap',
                  '&:hover': {
                    backgroundColor: 'var(--background-primary-subtle)',
                    borderColor: 'var(--text-primary-hard)',
                  },
                  '&:disabled': {
                    borderColor: 'var(--border-disabled)',
                    color: 'var(--text-disabled)',
                  },
                }}
              >
                + Add
              </IqorSecondaryButton>
            </Box>
            {additionalDocuments.length > 0 && (
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-2)', marginTop: 'var(--spacing-4)' }}>
                {additionalDocuments.map((doc) => (
                  <Chip className="font-style-7"
                    key={doc}
                    label={doc}
                    onDelete={() => handleRemoveCustomDocument(doc)}
                    sx={{
                      backgroundColor: 'var(--background-success-soft)',
                      color: 'var(--text-success-hard)',
                      '& .MuiChip-deleteIcon': {
                        color: 'var(--text-success-main)',
                        '&:hover': { color: 'var(--text-error-main)' },
                      },
                    }}
                  />
                ))}
              </Box>
            )}
          </Box>

          <Typography className="font-style-8"
            sx={{
              color: 'var(--text-primary-main)',
              marginBottom: 'var(--spacing-4)',
            }}
          >
            Required Documents Checklist
          </Typography>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 'var(--spacing-4)',
              maxHeight: 'var(--spacing-384)',
              overflowY: 'auto',
              paddingRight: 'var(--spacing-2)',
            }}
          >
            {ALL_DOCUMENTS.map((doc, index) => (
              <FormControlLabel
                key={index}
                control={
                  <IqorCheckbox
                    disabled
                    sx={{
                      color: 'var(--text-neutral-soft)',
                      '&.Mui-disabled': {
                        color: 'var(--text-neutral-soft)',
                      },
                    }}
                  />
                }
                label={
                  <Typography className="font-style-7"
                    sx={{
                      color: 'var(--text-neutral-main)',
                    }}
                  >
                    {doc.name}
                  </Typography>
                }
                sx={{
                  margin: 0,
                  alignItems: 'flex-start',
                }}
              />
            ))}
          </Box>
        </Box>
      </IqorModal>

      {/* Offer Preview Modal */}
      <IqorModal
        open={offerPreviewModalOpen}
        onClose={() => setOfferPreviewModalOpen(false)}
        maxWidth="md"
        PaperProps={{ sx: { maxHeight: '90vh' } }}
        title={`${selectedOfferForPreview?.offerType ?? ''} Offer Preview - ${candidate.fullName}`}
        iconUrl={PreviewBorderFilledUrl}
        actions={
          <>
            <IqorSecondaryButton onClick={() => setOfferPreviewModalOpen(false)}>
              Close
            </IqorSecondaryButton>
            {/* canonical-button-exception: blue accent for Download PDF primary CTA */}
            <IqorPrimaryButton
              onClick={() => selectedOfferForPreview && handleDownloadOffer(selectedOfferForPreview)}
              startIcon={<Box
                component="span"
                sx={{
                  display: 'inline-block',
                  width: "var(--spacing-16)",
                  height: "var(--spacing-16)",
                  minWidth: "var(--spacing-16)",
                  minHeight: "var(--spacing-16)",
                  flexShrink: 0,
                  backgroundColor: 'var(--background-paper-main)',
                  mask: `url("${DownloadBorderFilledUrl}") no-repeat center`,
                  maskSize: 'contain',
                  WebkitMask: `url("${DownloadBorderFilledUrl}") no-repeat center`,
                  WebkitMaskSize: 'contain',
                }}
              />}
              sx={{
                backgroundColor: 'var(--background-secondary-main)',
                '&:hover': {
                  backgroundColor: 'var(--background-secondary-hard)',
                },
              }}
            >
              Download PDF
            </IqorPrimaryButton>
          </>
        }
      >
        <Box
          sx={{
            border: 'var(--stroke-1) solid var(--border-neutral-soft)',
            borderRadius: 'var(--border-radius-8)',
            padding: 'var(--spacing-8)',
            backgroundColor: 'var(--background-paper-main)',
            minHeight: 'var(--spacing-384)',
          }}
          dangerouslySetInnerHTML={{ __html: previewHtml }}
        />
      </IqorModal>

      {/* Add Interview Details Modal */}
      <IqorModal
        open={addInterviewDetailsModalOpen}
        onClose={() => setAddInterviewDetailsModalOpen(false)}
        title={`Add Details - ${candidate.fullName}`}
        iconUrl={AdminBorderFilledUrl}
        actions={
          <>
            <IqorSecondaryButton
              onClick={() => {
                setAddInterviewDetailsModalOpen(false);
                setInterviewCategory('Interview');
                setPrimaryInterviewer('');
                setMeetingLink('');
                setSendCopyTo('');
                setOverallRating(0);
                setRecommendation('');
              }}
            >
              Cancel
            </IqorSecondaryButton>
            {/* canonical-button-exception: blue accent for Save Details primary CTA */}
            <IqorPrimaryButton
              onClick={() => {
                setAddInterviewDetailsModalOpen(false);
                setInterviewCategory('Interview');
                setPrimaryInterviewer('');
                setMeetingLink('');
                setSendCopyTo('');
                setOverallRating(0);
                setRecommendation('');
              }}
              startIcon={<Box
                component="span"
                sx={{
                  display: 'inline-block',
                  width: "var(--spacing-16)",
                  height: "var(--spacing-16)",
                  minWidth: "var(--spacing-16)",
                  minHeight: "var(--spacing-16)",
                  flexShrink: 0,
                  backgroundColor: 'var(--background-paper-main)',
                  mask: `url("${AdminBorderFilledUrl}") no-repeat center`,
                  maskSize: 'contain',
                  WebkitMask: `url("${AdminBorderFilledUrl}") no-repeat center`,
                  WebkitMaskSize: 'contain',
                }}
              />}
              sx={{
                backgroundColor: 'var(--background-secondary-main)',
                '&:hover': {
                  backgroundColor: 'var(--background-secondary-hard)',
                },
              }}
            >
              Save Details
            </IqorPrimaryButton>
          </>
        }
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-4)' }}>
            {/* Category Dropdown */}
            <Box>
              <Typography className="font-style-8"
                sx={{
                  color: 'var(--text-primary-main)',
                  marginBottom: 'var(--spacing-2)',
                }}
              >
                Category
              </Typography>
              <Select className="font-style-7"
                value={interviewCategory}
                onChange={(e) => setInterviewCategory(e.target.value)}
                fullWidth
                sx={{
                  borderRadius: 'var(--border-radius-8)',
                  '& .MuiOutlinedInput-notchedOutline': {
                    borderColor: 'var(--border-disabled)',
                  },
                }}
              >
                <MenuItem className="font-style-7" value="Prescreening">Prescreening</MenuItem>
                <MenuItem className="font-style-7" value="Interview">Interview</MenuItem>
                <MenuItem className="font-style-7" value="Evaluation">Evaluation</MenuItem>
                <MenuItem className="font-style-7" value="Strengths">Strengths</MenuItem>
                <MenuItem className="font-style-7" value="Notes">Notes</MenuItem>
                <MenuItem className="font-style-7" value="Date">Date</MenuItem>
              </Select>
            </Box>

            {/* Conditional Fields based on Category */}
            
            {/* Interview Fields */}
            {interviewCategory === 'Interview' && (
              <>
                <Box>
                  <Typography className="font-style-8"
                    sx={{
                      color: 'var(--text-primary-main)',
                      marginBottom: 'var(--spacing-2)',
                    }}
                  >
                    Primary Interviewer
                  </Typography>
                  <TextField
                    value={primaryInterviewer}
                    onChange={(e) => setPrimaryInterviewer(e.target.value)}
                    placeholder="Enter interviewer name"
                    fullWidth
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: 'var(--border-radius-8)',
                      },
                    }}
                  />
                </Box>

                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-4)' }}>
                  <Box>
                    <Typography className="font-style-8"
                      sx={{
                        color: 'var(--text-primary-main)',
                        marginBottom: 'var(--spacing-2)',
                      }}
                    >
                      Interview Date
                    </Typography>
                    <SingleDatePicker
                      variant="input"
                      size="small"
                      value=""
                      onChange={() => {}}
                    />
                  </Box>
                  <Box>
                    <Typography className="font-style-8"
                      sx={{
                        color: 'var(--text-primary-main)',
                        marginBottom: 'var(--spacing-2)',
                      }}
                    >
                      Interview Time
                    </Typography>
                    <TextField
                      type="time"
                      fullWidth
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          borderRadius: 'var(--border-radius-8)',
                        },
                      }}
                    />
                  </Box>
                </Box>

                <Box
                  sx={{
                    backgroundColor: 'var(--background-info-subtle)',
                    borderRadius: 'var(--border-radius-8)',
                    padding: 'var(--spacing-4)',
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)', marginBottom: 'var(--spacing-4)' }}>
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
                    <Typography className="font-style-8"
                      sx={{
                        color: 'var(--text-secondary-hard)',
                      }}
                    >
                      Microsoft Teams Meeting
                    </Typography>
                  </Box>

                  <Box sx={{ marginBottom: 'var(--spacing-4)' }}>
                    <Typography className="font-style-8"
                      sx={{
                        color: 'var(--text-primary-main)',
                        marginBottom: 'var(--spacing-2)',
                      }}
                    >
                      Meeting Link (Auto-generated)
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 'var(--spacing-2)' }}>
                      <TextField
                        value={meetingLink}
                        onChange={(e) => setMeetingLink(e.target.value)}
                        placeholder="teams.microsoft.com/l/meet..."
                        fullWidth
                        sx={{
                          '& .MuiOutlinedInput-root': {
                            borderRadius: 'var(--border-radius-8)',
                            backgroundColor: 'var(--background-paper-main)',
                          },
                        }}
                      />
                      <IqorSecondaryButton
                        onClick={() => setMeetingLink(`teams.microsoft.com/l/meet-${Date.now()}`)}
                        sx={{
                          border: 'var(--stroke-1) solid var(--border-disabled)',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        Generate Link
                      </IqorSecondaryButton>
                    </Box>
                  </Box>

                  <Box>
                    <Typography className="font-style-8"
                      sx={{
                        color: 'var(--text-primary-main)',
                        marginBottom: 'var(--spacing-2)',
                      }}
                    >
                      Send Copy To
                    </Typography>
                    <TextField
                      value={sendCopyTo}
                      onChange={(e) => setSendCopyTo(e.target.value)}
                      placeholder="Enter email addresses (comma separated)"
                      fullWidth
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          borderRadius: 'var(--border-radius-8)',
                          backgroundColor: 'var(--background-paper-main)',
                        },
                      }}
                    />
                  </Box>
                </Box>
              </>
            )}

            {/* Evaluation Fields */}
            {interviewCategory === 'Evaluation' && (
              <>
                <Box>
                  <Typography className="font-style-8"
                    sx={{
                      color: 'var(--text-primary-main)',
                      marginBottom: 'var(--spacing-2)',
                    }}
                  >
                    Overall Rating
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 'var(--spacing-2)' }}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Typography className="font-style-5"
                        key={star}
                        onClick={() => setOverallRating(star)}
                        sx={{
                          color: star <= overallRating ? 'var(--text-warning-main)' : 'var(--text-neutral-soft)',
                          cursor: 'pointer',
                          transition: 'color 0.2s',
                          '&:hover': {
                            color: 'var(--text-warning-main)',
                          },
                        }}
                      >
                        ★
                      </Typography>
                    ))}
                  </Box>
                </Box>

                <Box>
                  <Typography className="font-style-8"
                    sx={{
                      color: 'var(--text-primary-main)',
                      marginBottom: 'var(--spacing-2)',
                    }}
                  >
                    Recommendation
                  </Typography>
                  <Select className="font-style-7"
                    value={recommendation}
                    onChange={(e) => setRecommendation(e.target.value)}
                    displayEmpty
                    fullWidth
                    sx={{
                      borderRadius: 'var(--border-radius-8)',
                      '& .MuiOutlinedInput-notchedOutline': {
                        borderColor: 'var(--border-disabled)',
                      },
                    }}
                  >
                    <MenuItem className="font-style-7" value="" disabled sx={{ color: 'var(--text-neutral-main)' }}>Select recommendation</MenuItem>
                    <MenuItem className="font-style-7" value="Highly Recommended">Highly Recommended</MenuItem>
                    <MenuItem className="font-style-7" value="Recommended">Recommended</MenuItem>
                    <MenuItem className="font-style-7" value="Not Recommended">Not Recommended</MenuItem>
                  </Select>
                </Box>

                <Box>
                  <Typography className="font-style-8"
                    sx={{
                      color: 'var(--text-primary-main)',
                      marginBottom: 'var(--spacing-2)',
                    }}
                  >
                    Evaluation Notes
                  </Typography>
                  <TextField
                    multiline
                    rows={6}
                    placeholder="Enter detailed evaluation feedback..."
                    fullWidth
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: 'var(--border-radius-8)',
                      },
                    }}
                  />
                </Box>
              </>
            )}

            {/* Notes Fields */}
            {interviewCategory === 'Notes' && (
              <Box>
                <Typography className="font-style-8"
                  sx={{
                    color: 'var(--text-primary-main)',
                    marginBottom: 'var(--spacing-2)',
                  }}
                >
                  Notes
                </Typography>
                <TextField
                  multiline
                  rows={8}
                  placeholder="Enter notes here..."
                  fullWidth
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: 'var(--border-radius-8)',
                    },
                  }}
                />
              </Box>
            )}

            {/* Strengths Fields */}
            {interviewCategory === 'Strengths' && (
              <Box>
                <Typography className="font-style-8"
                  sx={{
                    color: 'var(--text-primary-main)',
                    marginBottom: 'var(--spacing-2)',
                  }}
                >
                  Candidate Strengths
                </Typography>
                <TextField
                  multiline
                  rows={8}
                  placeholder="List candidate strengths (one per line)..."
                  fullWidth
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: 'var(--border-radius-8)',
                    },
                  }}
                />
              </Box>
            )}

            {/* Prescreening Fields */}
            {interviewCategory === 'Prescreening' && (
              <>
                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-4)' }}>
                  <Box>
                    <Typography className="font-style-8"
                      sx={{
                        color: 'var(--text-primary-main)',
                        marginBottom: 'var(--spacing-2)',
                      }}
                    >
                      Deadline Date
                    </Typography>
                    <SingleDatePicker
                      variant="input"
                      size="small"
                      value=""
                      onChange={() => {}}
                    />
                  </Box>
                  <Box>
                    <Typography className="font-style-8"
                      sx={{
                        color: 'var(--text-primary-main)',
                        marginBottom: 'var(--spacing-2)',
                      }}
                    >
                      Deadline Time
                    </Typography>
                    <TextField
                      type="time"
                      fullWidth
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          borderRadius: 'var(--border-radius-8)',
                        },
                      }}
                    />
                  </Box>
                </Box>

                <Box>
                  <Typography className="font-style-8"
                    sx={{
                      color: 'var(--text-primary-main)',
                      marginBottom: 'var(--spacing-2)',
                    }}
                  >
                    Contact Phone
                  </Typography>
                  <TextField
                    placeholder="+1 (555) 123-4567"
                    fullWidth
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: 'var(--border-radius-8)',
                      },
                    }}
                  />
                </Box>

                <Box>
                  <Typography className="font-style-8"
                    sx={{
                      color: 'var(--text-primary-main)',
                      marginBottom: 'var(--spacing-2)',
                    }}
                  >
                    Next Steps
                  </Typography>
                  <TextField
                    multiline
                    rows={4}
                    placeholder="Enter next steps or notes..."
                    fullWidth
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: 'var(--border-radius-8)',
                      },
                    }}
                  />
                </Box>
              </>
            )}

            {/* Date Fields */}
            {interviewCategory === 'Date' && (
              <Box>
                <Typography className="font-style-8"
                  sx={{
                    color: 'var(--text-primary-main)',
                    marginBottom: 'var(--spacing-2)',
                  }}
                >
                  Follow-up Date
                </Typography>
                <SingleDatePicker
                  variant="input"
                  size="small"
                  value=""
                  onChange={() => {}}
                />
                <Box sx={{ marginTop: 'var(--spacing-4)' }}>
                  <Typography className="font-style-8"
                    sx={{
                      color: 'var(--text-primary-main)',
                      marginBottom: 'var(--spacing-2)',
                    }}
                  >
                    Notes
                  </Typography>
                  <TextField
                    multiline
                    rows={4}
                    placeholder="Enter notes for this follow-up..."
                    fullWidth
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: 'var(--border-radius-8)',
                      },
                    }}
                  />
                </Box>
              </Box>
            )}
          </Box>
      </IqorModal>
    </EditLayout>
    <Snackbar
      data-testid="candidate-detail-view__snackbar"
      open={snackbar.open}
      autoHideDuration={4000}
      onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
      anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      sx={{ zIndex: 2000 }}
    >
      <Alert
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
        data-testid="candidate-detail-view__alert"
        severity={snackbar.severity}
        sx={{ width: '100%' }}
      >
        {snackbar.message}
      </Alert>
    </Snackbar>
    </>
  );
}
