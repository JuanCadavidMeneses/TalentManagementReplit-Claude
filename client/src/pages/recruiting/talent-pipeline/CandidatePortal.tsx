import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Box,
  Typography,
  Avatar,
  Chip,
  Paper,
  LinearProgress,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  DialogContent,
  DialogActions,
  TextField,
  Divider,
  Stack,
  Card,
  CardContent,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Tooltip,
  IconButton,
  Stepper,
  Step,
  StepLabel,
  Checkbox,
  Alert,
  FormControlLabel,
  Menu,
  Badge,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import { IqorModal, IqorModalHeader, IqorDialog, IqorPrimaryButton, IqorSecondaryButton, IqorDangerButton, IqorOutlinedDangerButton } from '@/components/iqorDialog';
import { SideNav, MenuItem as SideNavMenuItem } from '../../../components/layout/SideNav';
import { TopAppBar } from '../../../components/layout/TopAppBar';
import { MainContainer } from '../../../components/layout/MainContainer';
import type { Candidate, CandidateDocument } from '../../../types/candidate';
import { PRESCREENING_DOCUMENTS, ALL_DOCUMENTS } from '../../../types/candidate';
import { getDesignTokensCSS, PRINT_TYPOGRAPHY_CSS } from '../../../utils/printStyles';
import { formatTableDate } from '../../../utils/dateFormat';
import { PersonalInformation } from './PersonalInformation';
import { PreOnboarding } from './PreOnboarding';
import { ChangePassword } from './ChangePassword';
import { PortalAssistant, PortalAssistantHandle } from '../../../components/PortalAssistant';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import AiGradientIcon from '@/components/AiGradientIcon';
import CloudUploadOutlinedIcon from '@mui/icons-material/CloudUploadOutlined';
import InsertDriveFileOutlinedIcon from '@mui/icons-material/InsertDriveFileOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { SignaturePadComponent } from '../../employeeSignature/SignaturePadComponent';
import ArrowBackFilledUrl from '@/assets/icons/ArrowBackFilled.svg?url';
import ArrowForwardFilledUrl from '@/assets/icons/ArrowForwardFilled.svg?url';
import CalendarFilledUrl from '@/assets/icons/CalendarFilled.svg?url';
import CallFilledUrl from '@/assets/icons/CallFilled.svg?url';
import CheckBorderFilledUrl from '@/assets/icons/CheckBorderFilled.svg?url';
import CheckCircleBorderFilledUrl from '@/assets/icons/CheckCircleBorderFilled.svg?url';
import CheckCircleFilledUrl from '@/assets/icons/CheckCircleFilled.svg?url';
import DownloadBorderFilledUrl from '@/assets/icons/DownloadBorderFilled.svg?url';
import EmailFilledUrl from '@/assets/icons/EmailFilled.svg?url';
import FolderBorderFilledUrl from '@/assets/icons/FolderBorderFilled.svg?url';
import GenerateLetterFilledUrl from '@/assets/icons/GenerateLetterFilled.svg?url';
import InfoBorderFilledUrl from '@/assets/icons/InfoRoundedBorderFilled.svg?url';
import NotificationsFilledUrl from '@/assets/icons/NotificationsFilled.svg?url';
import PDFBorderFilledUrl from '@/assets/icons/PDFBorderFilled.svg?url';
import PreviewBorderFilledUrl from '@/assets/icons/PreviewBorderFilled.svg?url';
import SearchBorderFilledUrl from '@/assets/icons/SearchBorderFilled.svg?url';
import SettingsFilledUrl from '@/assets/icons/SettingsFilled.svg?url';
import SignOffBorderFilledUrl from '@/assets/icons/SignOffBorderFilled.svg?url';
import UploadBorderFilledUrl from '@/assets/icons/UploadBorderFilled.svg?url';
import UserFilledUrl from '@/assets/icons/UserFilled.svg?url';
import WarningBorderFilledUrl from '@/assets/icons/WarningBorderFilled.svg?url';

const iconMap: Record<string, string> = {
  ArrowBackFilled: ArrowBackFilledUrl,
  ArrowForwardFilled: ArrowForwardFilledUrl,
  CalendarFilled: CalendarFilledUrl,
  CallFilled: CallFilledUrl,
  CheckBorderFilled: CheckBorderFilledUrl,
  CheckCircleBorderFilled: CheckCircleBorderFilledUrl,
  CheckCircleFilled: CheckCircleFilledUrl,
  DownloadBorderFilled: DownloadBorderFilledUrl,
  EmailFilled: EmailFilledUrl,
  FolderBorderFilled: FolderBorderFilledUrl,
  GenerateLetterFilled: GenerateLetterFilledUrl,
  InfoBorderFilled: InfoBorderFilledUrl,
  NotificationsFilled: NotificationsFilledUrl,
  PDFBorderFilled: PDFBorderFilledUrl,
  PreviewBorderFilled: PreviewBorderFilledUrl,
  SearchBorderFilled: SearchBorderFilledUrl,
  SettingsFilled: SettingsFilledUrl,
  SignOffBorderFilled: SignOffBorderFilledUrl,
  UploadBorderFilled: UploadBorderFilledUrl,
  UserFilled: UserFilledUrl,
  WarningBorderFilled: WarningBorderFilledUrl,
};


interface CandidatePortalProps {
  candidate: Candidate;
  onClose: () => void;
}

interface Task {
  id: string;
  title: string;
  priority: 'Required' | 'Optional';
  completed: boolean;
}

interface PortalOffer {
  id: string;
  type: 'verbal' | 'legal';
  title: string;
  jobTitle: string;
  status: 'accepted' | 'pending' | 'sent';
  sentDate?: string;
  acceptedDate?: string;
  signatureData?: string;
  htmlContent?: string;
}

interface PortalDocument {
  id: string;
  name: string;
  fileName?: string;
  uploadedDate?: string;
  status: 'Uploaded' | 'Validated' | 'Rejected' | 'Verified' | 'Pending';
  mandatory: boolean;
}

interface PortalCommunication {
  id: string;
  subject: string;
  message: string;
  sentDate: string;
  type: string;
}

const getDefaultCommunications = (): PortalCommunication[] => [
  { id: 'comm-1', subject: 'Your application has been considered for Agent position', message: 'Dear Jerome,\n\nThank you for applying for the Agent position at iQor. We are pleased to inform you that your application has been received and is currently being reviewed by our recruitment team.\n\nWe appreciate your interest in joining iQor and will keep you updated on the status of your application.\n\nBest regards,\niQor Recruitment Team', sentDate: '02/21/2025', type: 'email' },
  { id: 'comm-2', subject: 'Document Request - Pre-screening Requirements', message: 'Dear Jerome,\n\nAs part of our pre-screening process, we kindly request you to submit the following documents:\n\n1. Valid Government ID\n2. Updated Resume/CV\n3. Proof of Address\n\nPlease upload these documents through your Candidate Portal at your earliest convenience.\n\nThank you,\niQor HR Team', sentDate: '02/25/2025', type: 'email' },
  { id: 'comm-3', subject: 'Application Status Update - Pre-selection Passed', message: 'Dear Jerome,\n\nCongratulations! We are happy to inform you that you have successfully passed the AI-assisted pre-selection stage for the Agent position.\n\nYour profile has been reviewed and meets the qualifications for the next step in our hiring process. Our team will reach out shortly regarding the next steps.\n\nBest regards,\niQor Talent Acquisition', sentDate: '03/05/2025', type: 'email' },
  { id: 'comm-4', subject: 'Verbal Offer Sent - Agent Position', message: 'Dear Jerome,\n\nWe are excited to extend a verbal offer for the Agent position at iQor. Please log in to your Candidate Portal to review the offer details.\n\nIf you have any questions or need clarification, please don\'t hesitate to reach out to your recruiter.\n\nWelcome aboard!\niQor Recruitment Team', sentDate: '03/12/2025', type: 'email' },
  { id: 'comm-5', subject: 'Offer Accepted - Welcome to iQor!', message: 'Dear Jerome,\n\nThank you for accepting the offer for the Agent position. We are thrilled to have you join the iQor family!\n\nYour pre-onboarding process will begin shortly. Please check your portal for any pending tasks or documents that need to be completed before your start date.\n\nBest regards,\niQor HR Team', sentDate: '03/15/2025', type: 'email' },
  { id: 'comm-6', subject: 'Pre-Onboarding Checklist Available', message: 'Dear Jerome,\n\nYour pre-onboarding checklist is now available in your Candidate Portal under the Pre-Onboarding section. Please complete all required items before your scheduled start date.\n\nItems include:\n- Personal Information Form\n- Tax Documents\n- Emergency Contacts\n- Equipment Preferences\n\nThank you,\niQor Onboarding Team', sentDate: '03/18/2025', type: 'email' },
];

const candidateMenuItemsBase: SideNavMenuItem[] = [
  { text: "Dashboard", iconName: "DashboardBorderFilled", id: "dashboard" },
  { text: "Pre-Onboarding", iconName: "FolderBorderFilled", id: "pre-onboarding" },
  { text: "Offers & Docs", iconName: "GenerateLetterFilled", id: "offers" },
  { text: "Documents", iconName: "FolderBorderFilled", id: "documents" },
  { text: "Communication", iconName: "EmailFilled", id: "communication" },
];

const PREONBOARDING_DOCUMENT_CONTENT: Record<string, string> = {
  'BIR_Certification_2316.pdf': `BIR 2316 UNDERTAKING

UNDERTAKING AND CERTIFICATION OF NON-SUBMISSION OF BIR FORM 2316

As part of my requirements as a new employee, I have been requested by iQor to submit BIR Form 2316 from my previous employer. This is to enable iQor to consolidate my income for this year and compute the correct income tax due for the year in compliance to BIR regulations. I have, however, failed to submit the said form due to the reason stated below.

As a consequence, iQor is unable to accurately report my annual earnings and withhold the corresponding tax due as they have no other information other than those which I have earned from working with them. I fully understand that the correctness of the income I earned for the year and the consequent income taxes due thereon depends on the availability and completeness of the information I will provide to iQor. In lieu of the BIR Form 2316, I am issuing this waiver exonerating and holding iQor free and harmless from any and all obligations arising from the limited information that iQor has with regard to my income. I undertake that whatever taxes due from me as a result of my failure to submit the above document will be borne by me and I will pay directly to the Bureau of Internal Revenue (BIR) upon filing of my Income Tax Return (ITR) for this year.

I am voluntarily issuing this waiver bearing in mind its implications and legal repercussions.

Reason for non-submission:
    ___ No previous employer for the current year
    ___ BIR Form No. 2316 is unavailable

Aya Test
5/22/2025

Be More with iQor
www.iQorPhilippines.com`,

  'New_Hire_Acknowledgement_PHL.pdf': `NEW HIRE ACKNOWLEDGMENT

DOCUMENT VALIDITY AND AUTHENTICITY

As a new employee, I undertake to submit the pre-employment documents required by the Company within the period agreed upon.

I hereby warrant that the information and/or copies of the pre-employment requirements and related documents I have submitted to the Company are authentic, and the data or information/facts contained therein are true and correct based on my own personal knowledge. I further undertake to allow the Company or any of its authorized representative/s to verify the authenticity and veracity of the information that I provided and any and all documents that I submitted. In addition, I hereby declare and assume full responsibility for any false or misleading facts contained in the submitted documents or provided information. Finally, I voluntarily acknowledge and understand that any form of falsity or misrepresentation may result in disciplinary action up to and including termination or other legal remedy available to the Company.

EMPLOYEE COMMUNICATIONS

I hereby certify that my personal email address, contact number, and residential address I indicated in the iQor Talent App (or any applicable system of the Company) is true, correct, and updated. I undertake and agree to update the same, or formally inform the Company or its authorized officers as soon as possible, through written notification, in case of any changes in my personal email address, contact number, or residential address.

I hereby consent and authorize the Company to send important updates and communication related to my employment with the Company including but not limited to the disciplinary action notices primarily through sending email to my personal email address. I consent to the Company sending text and/or email messages to me to inform me of work-related information and updates. I understand that it is my responsibility to check my personal email address from time to time and check for any updates or communication to be issued by the Company.

I voluntarily and unconditionally agree that I deemed to have accepted and received the updates and communication of the Company sent via my personal email address with or without my acknowledgment receipt reply email.

EMPLOYEE NON-DISCLOSURE AND CONFIDENTIALITY

During the course of my employment, there may be disclosed to me certain Company's trade secrets or confidential information, which consist of but not limited to, financial information, service information, marketing information, personnel information, client information (i.e. client system), personal data, technical information including methods, processes, formulae, compositions, systems techniques, inventions machines, computer programs and research projects, and other business information including customer lists, pricing data, sources of supply, production, or merchandising systems or plans.

I agree to: (1) hold all such confidential information in strictest confidence. I shall not in any manner discuss, communicate or transmit it to other persons, or make any unauthorized copy or use of such information in any capacity, position or business unrelated to that of the Company; (2) strictly comply with all applicable law and the policies, rules and regulations promulgated by the Company in respect of Confidential Information, data security and data privacy; (3) take all action that the Company deems necessary or appropriate to prevent the unauthorized use or disclosure of or to protect the interests of the Company in the Confidential Information.

That upon termination of my employment from the Company, I shall return or deliver to the Company, without need of demand, all documents and property of the Company, including but not necessarily limited to: drawings, blueprints, reports, manuals, correspondence, customer lists, computer programs, letters, notes, files or documents whether printed or hard copies, and all other materials and all copies thereof relating in any way to the Company's business, or in any way obtained by me during the course of employment.

I further agree that I shall not retain copies, notes or abstracts of the foregoing. I acknowledge that violations of this confidentiality agreement shall cause the Company immediate and irreparable harm and that the damages which the Company would suffer may be difficult or impossible to measure. Therefore, upon any actual or impending, direct or indirect, violation of this confidentiality agreement, the Company shall be entitled to the issuance of a restraining order, preliminary and permanent injunction, without bond, restraining or enjoining such violation, without prejudice to the resort of the Company to any other remedy that the Company is entitled to under the law.

This agreement shall be binding upon me and my personal representatives and successors in interest, and shall inure the benefit of the Company, its successors and assigns.

DATA PRIVACY NOTICE AND CONSENT FORM FOR EMPLOYEES

For the purpose of my employment and to enable the Company to provide me the benefits and privileges as an employee and perform such other functions necessary within the context of an employer-employee relationship, the Company will collect and process Personal Data relating to me and, if applicable, my relatives and character references. These Personal Data include information for identification and other personal circumstances, contact information, employment preferences, educational and employment background, personality attributes, skills, licenses, certifications, and other credentials, organizations and affiliations, and government-issued information and/or certifications or clearances particular to an individual. Collection of Personal Data shall be made thru various channels such as third-party background checks, and application forms, interviews, and online tests as well as assessments completed by me.

I provide my consent to the Company or its affiliates to:
1. Collect, use, and process my Personal Data, as provided under applicable laws, regulations, and Company policies, for its and its affiliates' and partners' hiring and employment purposes;
2. Make my Personal Data available to the Company's affiliates and partners for them to process the Personal Data for their own benefit, for the same purposes as indicated above.
3. Make my Personal Data available, and to permit the Company's affiliates and partners also to make my Personal Data available to third parties who provide products or services to such Company or its affiliates and partners for the same purposes as described above.

FRAUD POLICY

I understand that the Company upholds the principle of honesty, integrity, fairness, and transparency in the conduct of its business. I also understand that the Company strictly prohibits any form of fraudulent activities. In line with this, I undertake to read the entire Anti-Fraud Policy including its amendment, if any, and undertake not to commit any fraud against the Company, client, customers, co-employees, suppliers/vendors, or any stakeholders. Any act, attempt, or even allegation of fraudulent activity against me will be taken seriously and immediately dealt with and will warrant disciplinary action including termination from employment.

TELECOMMUTING OR WORK AT HOME (WAH) POLICY

I understand that Telecommuting or Work at Home arrangement is a privilege offered by the Company, subject to applicable laws and rules and regulations issued by Government Agencies. Thus, I undertake to read the entire Telecommuting or Work at Home (WAH) Policy including its amendment, if any, and agree to follow the Telecommuting Policies and other related rules and regulations set forth by the Company.

Be More with iQor
www.iQorPhilippines.com`
};

export function CandidatePortal({ candidate }: CandidatePortalProps) {
  const [selectedItem, setSelectedItem] = useState<string>("dashboard");
  const [sideNavCollapsed, setSideNavCollapsed] = useState(false);
  const [userMenuAnchor, setUserMenuAnchor] = useState<null | HTMLElement>(null);
  const [showPersonalInfo, setShowPersonalInfo] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [notificationsAnchor, setNotificationsAnchor] = useState<null | HTMLElement>(null);
  const [loading, setLoading] = useState(true);
  const [selectedApplication, setSelectedApplication] = useState(candidate.applicationId || '');
  
  const [tasks, setTasks] = useState<Task[]>([]);
  const [offers, setOffers] = useState<PortalOffer[]>([]);
  const [documents, setDocuments] = useState<PortalDocument[]>([]);
  const [communications, setCommunications] = useState<PortalCommunication[]>([]);
  const [viewEmailDialogOpen, setViewEmailDialogOpen] = useState(false);
  const [selectedEmail, setSelectedEmail] = useState<PortalCommunication | null>(null);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [selectedDocForUpload, setSelectedDocForUpload] = useState<PortalDocument | null>(null);
  const [uploadFiles, setUploadFiles] = useState<Array<{ file: File; assignedDoc: string; aiClassified: boolean; classifying: boolean }>>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const [acceptRejectDialogOpen, setAcceptRejectDialogOpen] = useState(false);
  const [selectedDocForAction, setSelectedDocForAction] = useState<any>(null);
  const [actionComments, setActionComments] = useState('');
  const [offerWorkflowStep, setOfferWorkflowStep] = useState(0);
  const [offerWorkflowOffer, setOfferWorkflowOffer] = useState<PortalOffer | null>(null);
  const [offerAcknowledged, setOfferAcknowledged] = useState(false);
  const [offerWorkflowCompleted, setOfferWorkflowCompleted] = useState(false);
  const [offerWorkflowSubmitting, setOfferWorkflowSubmitting] = useState(false);
  const [offerSignaturePadOpen, setOfferSignaturePadOpen] = useState(false);
  const [docWorkflowStep, setDocWorkflowStep] = useState(0);
  const [docWorkflowDoc, setDocWorkflowDoc] = useState<any>(null);
  const [docAcknowledged, setDocAcknowledged] = useState(false);
  const [signaturePadOpen, setSignaturePadOpen] = useState(false);
  const [docWorkflowCompleted, setDocWorkflowCompleted] = useState(false);
  const [docWorkflowSubmitting, setDocWorkflowSubmitting] = useState(false);
  const [highlightedDocId, setHighlightedDocId] = useState<string | null>(null);
  const [preonboardingDocs, setPreonboardingDocs] = useState<Array<{
    id: string;
    name: string;
    fileName: string;
    status: string;
    uploadedDate: string;
    signedDate: string;
    signatureData: string;
  }>>([]);
  const [withdrawDialogOpen, setWithdrawDialogOpen] = useState(false);
  const [withdrawAppId, setWithdrawAppId] = useState<string | null>(null);
  const [withdrawnApps, setWithdrawnApps] = useState<string[]>([]);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const avaRef = useRef<PortalAssistantHandle>(null);

  const openAvaWith = useCallback((msg: string) => {
    avaRef.current?.openWithMessage(msg);
  }, []);

  const handleAssistantNavigate = useCallback((section: string, highlightItemId?: string) => {
    setSelectedItem(section);
    setShowPersonalInfo(false);
    setShowChangePassword(false);
    if (highlightItemId) {
      setHighlightedDocId(highlightItemId);
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = setTimeout(() => setHighlightedDocId(null), 3000);
    }
  }, []);

  // Reset state when candidate changes to avoid showing data from previous employee
  useEffect(() => {
    setSelectedItem("dashboard");
    setViewEmailDialogOpen(false);
    setSelectedEmail(null);
    setUploadDialogOpen(false);
    setSelectedDocForUpload(null);
    setAcceptRejectDialogOpen(false);
    setSelectedDocForAction(null);
    setActionComments('');
    setShowPersonalInfo(false);
    setShowChangePassword(false);
    setSelectedApplication(candidate.applicationId || '');
  }, [candidate.candidateId]);

  useEffect(() => {
    setLoading(true);

    // Determine which documents to show based on candidate status
    const getDocumentsForStatus = (status: string): PortalDocument[] => {
      const allDocs = ALL_DOCUMENTS.map((doc, index) => ({
        id: `doc-${index + 1}`,
        ...doc,
        fileName: doc.name.substring(0, 20) + '.pdf',
        uploadedDate: '4/1/2024',
        status: 'Uploaded' as const,
      }));

      const prescreeningDocs = PRESCREENING_DOCUMENTS.map((doc, index) => ({
        id: `doc-${index + 1}`,
        ...doc,
        fileName: doc.name.substring(0, 20) + '.pdf',
        uploadedDate: '4/1/2024',
        status: 'Uploaded' as const,
      }));

      // For Prescreening and Preoffer Docs: show only 2 documents
      if (status === 'Prescreening' || status === 'Preoffer Docs') {
        return prescreeningDocs;
      }

      // For Verbal Offer and Legal Offer: show all 13, but the 11 additional ones are Pending
      if (status === 'Verbal Offer' || status === 'Offer (Legal)') {
        return allDocs.map((doc, index) => {
          // First 2 documents are uploaded, rest are pending
          if (index < 2) {
            return doc;
          }
          return {
            ...doc,
            status: 'Pending' as const,
            fileName: undefined,
            uploadedDate: undefined,
          };
        });
      }

      // For all other statuses: show all 13 documents as uploaded
      return allDocs;
    };

    const hardcodedDocuments = getDocumentsForStatus(candidate.status);

    setDocuments(hardcodedDocuments);

    const loadOffersAndComms = async () => {
      try {
        const offersRes = await fetch(`/api/candidates/${candidate.id}/offers`);
        if (offersRes.ok) {
          const dbOffers = await offersRes.json();
          const mappedOffers: PortalOffer[] = dbOffers.map((o: any) => ({
            id: o.id,
            type: (o.offerType || '').toLowerCase() === 'legal' ? 'legal' as const : 'verbal' as const,
            title: `${o.offerType || 'Verbal'} Offer - ${o.jobTitle || 'Agent'}`,
            jobTitle: o.jobTitle || 'Agent',
            status: (o.status === 'accepted' ? 'accepted' : o.status === 'sent' ? 'sent' : 'pending') as 'accepted' | 'pending' | 'sent',
            sentDate: o.sentDate ? new Date(o.sentDate).toLocaleDateString() : undefined,
            acceptedDate: o.acceptedDate ? new Date(o.acceptedDate).toLocaleDateString() : undefined,
            salary: o.salary || '',
            recruiter: o.recruiter || '',
            htmlContent: o.htmlContent || '',
            signatureData: o.signatureData || '',
          }));
          setOffers(mappedOffers);

          const generatedTasks: Task[] = [];
          const pendingVerbal = mappedOffers.find((o: PortalOffer) => o.type === 'verbal' && o.status === 'pending');
          if (pendingVerbal) {
            generatedTasks.push({ id: 'accept-verbal-offer', title: 'Accept Verbal Offer', priority: 'Required', completed: false });
          }
          const pendingLegal = mappedOffers.find((o: PortalOffer) => o.type === 'legal' && o.status === 'pending');
          if (pendingLegal) {
            generatedTasks.push({ id: 'sign-legal-offer', title: 'Sign Legal Offer', priority: 'Required', completed: false });
          }
          setTasks(generatedTasks);
        } else {
          setOffers([]);
          setTasks([]);
        }
      } catch (error) {
        console.error('Error loading offers:', error);
        setOffers([]);
        setTasks([]);
      }

      try {
        const commsRes = await fetch(`/api/candidates/${candidate.id}/communications`);
        if (commsRes.ok) {
          const dbComms = await commsRes.json();
          const mappedComms: PortalCommunication[] = dbComms.map((c: any) => ({
            id: c.id,
            subject: c.subject,
            message: c.message,
            sentDate: c.sentDate ? new Date(c.sentDate).toLocaleDateString() : '',
            type: c.type || 'email',
          }));
          setCommunications(mappedComms.length > 0 ? mappedComms : getDefaultCommunications());
        } else {
          setCommunications(getDefaultCommunications());
        }
      } catch (error) {
        console.error('Error loading communications:', error);
        setCommunications(getDefaultCommunications());
      }

      try {
        const preonboardRes = await fetch(`/api/candidates/${candidate.id}/preonboarding-documents`);
        if (preonboardRes.ok) {
          const dbPreonboard = await preonboardRes.json();
          const mappedPreonboard = dbPreonboard.map((d: any) => ({
            id: d.id,
            name: d.displayName || d.fileName,
            fileName: d.fileName,
            status: d.status || 'Pending Signature',
            uploadedDate: d.uploadedAt ? new Date(d.uploadedAt).toLocaleDateString() : '',
            signedDate: d.signedDate ? new Date(d.signedDate).toLocaleDateString() : '',
            signatureData: d.signatureData || '',
          }));
          setPreonboardingDocs(mappedPreonboard);
        }
      } catch (error) {
        console.error('Error loading preonboarding documents:', error);
      }

      setLoading(false);
    };

    loadOffersAndComms();
  }, [candidate.candidateId, candidate.id]);

  const handleItemClick = (id: string) => {
    setSelectedItem(id);
  };

  const handleUserMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setUserMenuAnchor(event.currentTarget);
  };

  const handleUserMenuClose = () => {
    setUserMenuAnchor(null);
  };

  const handleNotificationsOpen = (event: React.MouseEvent<HTMLElement>) => {
    setNotificationsAnchor(event.currentTarget);
  };

  const handleNotificationsClose = () => {
    setNotificationsAnchor(null);
  };

  const hasPreOnboardingNotification = candidate.status === 'PreOnboarding';

  const renderPortalHeader = () => (
    <Box
      data-testid="candidate-portal__portal-header"
      sx={{
        backgroundColor: 'var(--background-paper-main)',
        padding: { xs: 'var(--spacing-4) var(--spacing-4)', md: 'var(--spacing-4) var(--spacing-8)' },
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottom: 'var(--stroke-1) solid var(--border-neutral-soft)',
        boxShadow: 'var(--shadow-1)',
        minHeight: "var(--spacing-64)",
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
        <Typography className="font-style-10"
          sx={{
            color: 'var(--text-primary-main)',
            display: { xs: 'none', sm: 'block' },
          }}
        >
          Candidate Portal
        </Typography>
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 'var(--spacing-2)', md: 'var(--spacing-4)' } }}>
        <IconButton
          data-testid="candidate-portal__notifications-button"
          onClick={handleNotificationsOpen}
          sx={{
            color: 'var(--text-neutral-main)',
            position: 'relative',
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
              backgroundColor: 'currentColor',
              mask: `url("${NotificationsFilledUrl}") no-repeat center`,
              maskSize: 'contain',
              WebkitMask: `url("${NotificationsFilledUrl}") no-repeat center`,
              WebkitMaskSize: 'contain',
            }}
          />
          {hasPreOnboardingNotification && (
            <Box
              sx={{
                position: 'absolute',
                top: "var(--spacing-4)",
                right: "var(--spacing-4)",
                width: "var(--spacing-8)",
                height: "var(--spacing-8)",
                borderRadius: 'var(--border-radius-pill)',
                backgroundColor: 'var(--background-error-main)',
                border: 'var(--stroke-2) solid var(--background-paper-main)',
              }}
            />
          )}
        </IconButton>

        <Box
          data-testid="candidate-portal__user-menu-trigger"
          onClick={handleUserMenuOpen}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--spacing-2)',
            cursor: 'pointer',
            padding: 'var(--spacing-2) var(--spacing-2)',
            borderRadius: 'var(--border-radius-9)',
            transition: 'background-color 0.2s ease',
            '&:hover': {
              backgroundColor: 'var(--background-neutral-soft)',
            },
          }}
        >
          <Avatar className="font-style-8"
            sx={{
              width: "var(--spacing-32)",
              height: "var(--spacing-32)",
              backgroundColor: 'var(--background-primary-main)',
              color: 'var(--text-softer)',
            }}
          >
            {getInitials(candidate.fullName)}
          </Avatar>
          <Box sx={{ display: 'none' }}>
            <Typography className="font-style-8"
              sx={{
                color: 'var(--text-primary-main)',
                lineHeight: 1.3,
              }}
            >
              {candidate.fullName}
            </Typography>
            <Typography className="font-style-5"
              sx={{
                color: 'var(--text-neutral-main)',
                lineHeight: 1.3,
              }}
            >
              {candidate.email}
            </Typography>
          </Box>
        </Box>
      </Box>
    </Box>
  );

  const handleToggleCollapse = () => {
    setSideNavCollapsed(!sideNavCollapsed);
  };

  const handleStartOfferWorkflow = (offer: PortalOffer) => {
    setOfferWorkflowOffer(offer);
    setOfferWorkflowStep(0);
    setOfferAcknowledged(false);
    setOfferWorkflowCompleted(false);
    setOfferWorkflowSubmitting(false);
  };

  // NOTE: handlePreviewOffer / handlePreviewPreonboardingDoc render their HTML
  // into a fresh window via window.open(). That document does not inherit the
  // app's CSS variables from iqor_tokens_V1.5.css, so we inject the design tokens
  // (`getDesignTokensCSS()`) into the new window's <style> block. This lets
  // every typography/color rule stay on the design system instead of using
  // ad-hoc pixel values or raw hex literals.
  const handlePreviewOffer = (offer: PortalOffer) => {
    const newWindow = window.open('', '_blank');
    if (newWindow) {
      const offerTitle = `${offer.type === 'verbal' ? 'Verbal' : 'Legal'} Offer - ${offer.jobTitle}`;

      if (offer.htmlContent) {
        let displayHtml = offer.htmlContent;
        displayHtml = displayHtml.replace(/<div[^>]*style="[^"]*mso-element[^"]*"[^>]*>[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/gi, '');
        displayHtml = displayHtml.replace(/<div[^>]*style="[^"]*mso-element[^"]*"[^>]*>[\s\S]*?<\/div>\s*<\/div>/gi, '');
        displayHtml = displayHtml.replace(/<div[^>]*style="[^"]*mso-element[^"]*"[^>]*>[\s\S]*?<\/div>/gi, '');
        displayHtml = displayHtml.replace(/<!--\[if[^>]*>[\s\S]*?<!\[endif\]-->/gi, '');
        displayHtml = displayHtml.replace(/<!-- \[if[^>]*>[\s\S]*?<!\[endif\]-->/gi, '');
        if (offer.status === 'accepted' && offer.signatureData) {
          const sigBlock = `<div style="margin: 8px 0;">
            <img src="${offer.signatureData}" alt="Signature" style="max-width: 300px; max-height: 100px; display: block;" />
            <div style="font-size: var(--font-size-4); color: var(--text-neutral-soft); margin-top: 4px;">Signed by: ${candidate.fullName} on ${offer.acceptedDate || ''}</div>
          </div>`;
          displayHtml = displayHtml.replace(/<div[^>]*data-signature-placeholder="true"[^>]*>[\s\S]*?<\/div>/gi, sigBlock);
          displayHtml = displayHtml.replace(/<div[^>]*class="v4-component"[^>]*data-component-type="signature"[^>]*>[\s\S]*?<\/div>\s*<\/div>/gi, sigBlock);
          if (!displayHtml.includes(offer.signatureData)) {
            displayHtml = displayHtml.replace(/<div[^>]*data-component-type="signature"[^>]*>[\s\S]*?<\/div>\s*<\/div>/gi, sigBlock);
          }
          if (!displayHtml.includes(offer.signatureData)) {
            displayHtml = displayHtml.replace(/Candidate Signature/gi, sigBlock);
          }
        } else {
          displayHtml = displayHtml.replace(/<div[^>]*data-signature-placeholder="true"[^>]*>[\s\S]*?<\/div>/gi,
            '<div style="margin: 8px 0; padding: 15px; border-bottom: var(--stroke-1) solid var(--border-neutral-soft); min-height: 40px;"><span style="font-size: var(--font-size-4); color: var(--text-disabled); font-style: italic;">Signature pending</span></div>');
          displayHtml = displayHtml.replace(/<div[^>]*class="v4-component"[^>]*data-component-type="signature"[^>]*>[\s\S]*?<\/div>\s*<\/div>/gi,
            '<div style="margin: 8px 0; padding: 15px; border-bottom: var(--stroke-1) solid var(--border-neutral-soft); min-height: 40px;"><span style="font-size: var(--font-size-4); color: var(--text-disabled); font-style: italic;">Signature pending</span></div>');
        }
        newWindow.document.write(`
          <!DOCTYPE html>
          <html>
          <head>
            <title>${offerTitle}</title>
            <style>
              ${getDesignTokensCSS()}
              ${PRINT_TYPOGRAPHY_CSS}
              body { max-width: 800px; margin: 40px auto; padding: 20px; }
            </style>
          </head>
          <body>
            ${displayHtml}
          </body>
          </html>
        `);
        newWindow.document.close();
        return;
      }

      const signatureSection = offer.status === 'accepted'
        ? `<p style="margin-top: 24px;">If you are agree please sign here..</p>
           <div style="margin: 10px 0;">
             ${offer.signatureData
               ? `<img src="${offer.signatureData}" alt="Signature" style="max-width: 300px; max-height: 100px; display: block;" />`
               // 'Brush Script MT' is intentionally NOT a design-system font: it
               // is the decorative handwriting fallback rendered when the
               // candidate hasn't drawn a real signature. Keep the cursive
               // family literal here; size/color still use design tokens.
               : `<span style="font-family: 'Brush Script MT', cursive; font-size: var(--font-size-10); color: var(--text-primary-main); font-style: italic;">${candidate.fullName}</span>`
             }
             <div style="font-size: var(--font-size-4); color: var(--text-neutral-soft); margin-top: 4px;">Signed by: ${candidate.fullName} on ${offer.acceptedDate || ''}</div>
           </div>
           <p style="margin-top: 16px;">${candidate.fullName}</p>
           <p>${offer.acceptedDate || ''}</p>`
        : `<p style="margin-top: 24px;">If you are agree please sign here..</p>
           <div style="margin: 10px 0; padding: 20px; border-bottom: var(--stroke-1) solid var(--border-neutral-soft); min-height: 60px;">
             <span style="font-size: var(--font-size-4); color: var(--text-disabled); font-style: italic;">Signature pending</span>
           </div>`;

      newWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>${offerTitle}</title>
          <style>
            ${getDesignTokensCSS()}
            ${PRINT_TYPOGRAPHY_CSS}
            body { max-width: 800px; margin: 40px auto; padding: 20px; }
            .header { text-align: center; margin-bottom: 32px; padding-bottom: 20px; border-bottom: var(--stroke-2) solid var(--border-primary-main); }
            .header h3 { font-size: var(--font-size-4); font-weight: var(--font-weight-bold); color: var(--text-primary-main); letter-spacing: 2px; text-transform: uppercase; margin: 0 0 4px; }
            .header h1 { font-size: var(--font-size-9); font-weight: var(--font-weight-bold); color: var(--text-primary-main); margin: 0 0 4px; }
            .header p { font-size: var(--font-size-4); color: var(--text-neutral-main); margin: 0; }
            .details { padding: 20px; background: var(--background-paper-subtle); border: var(--stroke-1) solid var(--background-neutral-soft); border-radius: var(--border-radius-8); margin-bottom: 24px; }
            .details h4 { font-size: var(--font-size-5); font-weight: var(--font-weight-semi-bold); color: var(--text-primary-main); text-transform: uppercase; letter-spacing: 0.5px; margin: 0 0 12px; }
            .details-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
            .detail-label { font-size: var(--font-size-3); color: var(--text-disabled); text-transform: uppercase; letter-spacing: 0.5px; margin: 0; }
            .detail-value { font-size: var(--font-size-5); color: var(--text-neutral-main); font-weight: var(--font-weight-medium); margin: 2px 0 0; }
            .body-text { font-size: var(--font-size-5); line-height: var(--line-height-relaxed); margin-bottom: 16px; }
            .divider { border: none; border-top: var(--stroke-1) solid var(--border-neutral-soft); margin: 24px 0; }
            .auth-label { font-size: var(--font-size-5); font-weight: var(--font-weight-semi-bold); color: var(--text-primary-main); margin-bottom: 8px; }
            .auth-name { font-size: var(--font-size-5); color: var(--text-neutral-main); font-weight: var(--font-weight-medium); }
            .auth-role { font-size: var(--font-size-4); color: var(--text-disabled); }
            .footer { margin-top: 32px; padding-top: 16px; border-top: var(--stroke-1) solid var(--border-neutral-soft); text-align: center; font-size: var(--font-size-3); color: var(--text-disabled); letter-spacing: 0.5px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h3>iQor</h3>
            <h1>${offer.type === 'verbal' ? 'Verbal Offer Letter' : 'Legal Offer Letter'}</h1>
            <p>Confidential Document</p>
          </div>
          <p style="font-size: var(--font-size-4); color: var(--text-neutral-main); margin-bottom: 24px;">Date: ${offer.sentDate || new Date().toLocaleDateString()}</p>
          <p class="body-text"><strong>Dear ${candidate.fullName},</strong></p>
          <p class="body-text">We are pleased to extend this ${offer.type === 'verbal' ? 'verbal' : 'formal'} offer of employment for the position of <strong>${offer.jobTitle}</strong> at iQor. We are confident that your skills and experience will be a great addition to our team.</p>
          <div class="details">
            <h4>Offer Details</h4>
            <div class="details-grid">
              <div><p class="detail-label">Position</p><p class="detail-value">${offer.jobTitle}</p></div>
              <div><p class="detail-label">Offer Type</p><p class="detail-value">${offer.type === 'verbal' ? 'Verbal Offer' : 'Legal Offer'}</p></div>
              <div><p class="detail-label">Recruiter</p><p class="detail-value">${(offer as any).recruiter || 'Grace Garay'}</p></div>
              <div><p class="detail-label">Sent Date</p><p class="detail-value">${offer.sentDate || ''}</p></div>
              ${offer.status === 'accepted' && offer.acceptedDate ? `<div><p class="detail-label">Accepted Date</p><p class="detail-value" style="color:var(--text-success-main);">${offer.acceptedDate}</p></div>` : ''}
            </div>
          </div>
          <p class="body-text">This offer is contingent upon satisfactory completion of pre-employment requirements, including background checks and document verification. The terms and conditions outlined herein are subject to the company's standard employment policies.</p>
          <p class="body-text">We look forward to welcoming you to our team and are excited about the contributions you will make to iQor.</p>
          <hr class="divider" />
          <p class="auth-label">Authorized by:</p>
          <p class="auth-name">${(offer as any).recruiter || 'Grace Garay'}</p>
          <p class="auth-role">Recruiter</p>
          <hr class="divider" />
          <p class="auth-label">Candidate Acknowledgement:</p>
          ${signatureSection}
          <div class="footer">iQor &bull; Be More with iQor &bull; www.iqor.com</div>
        </body>
        </html>
      `);
      newWindow.document.close();
    }
  };

  const handlePreviewPreonboardingDoc = (doc: any) => {
    const newWindow = window.open('', '_blank');
    if (newWindow) {
      const content = PREONBOARDING_DOCUMENT_CONTENT[doc.fileName] || 'Document content not available';
      const signatureSection = doc.status === 'Signed' && doc.signatureData
        ? `<p style="margin-top: 24px;">If you are agree please sign here..</p>
           <div style="margin: 10px 0;">
             <img src="${doc.signatureData}" alt="Signature" style="max-width: 300px; max-height: 100px; display: block;" />
             <div style="font-size: var(--font-size-4); color: var(--text-neutral-soft); margin-top: 4px;">Signed by: ${candidate.fullName} on ${doc.signedDate}</div>
           </div>
           <p style="margin-top: 16px;">${candidate.fullName}</p>
           <p>${doc.signedDate}</p>`
        : doc.status !== 'Signed'
          ? `<p style="margin-top: 24px;">If you are agree please sign here..</p>
             <div style="margin: 10px 0; padding: 20px; border-bottom: var(--stroke-1) solid var(--border-neutral-soft); min-height: 60px;">
               <span style="font-size: var(--font-size-4); color: var(--text-disabled); font-style: italic;">Signature pending</span>
             </div>`
          : '';

      newWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>${doc.name}</title>
          <style>
            ${getDesignTokensCSS()}
            ${PRINT_TYPOGRAPHY_CSS}
            body { max-width: 800px; margin: 40px auto; padding: 20px; line-height: var(--line-height-relaxed); white-space: pre-wrap; }
            h1 { font-size: var(--font-size-8); font-weight: var(--font-weight-bold); color: var(--border-primary-main); border-bottom: var(--stroke-2) solid var(--border-primary-main); padding-bottom: 12px; margin-bottom: 24px; }
          </style>
        </head>
        <body>
          <h1>${doc.name}</h1>
          ${content}
          ${signatureSection}
        </body>
        </html>
      `);
      newWindow.document.close();
    }
  };

  const handleCompleteOfferSignature = async (signatureData: string, signerName: string) => {
    if (!offerWorkflowOffer) return;
    setOfferSignaturePadOpen(false);
    setOfferWorkflowSubmitting(true);

    try {
      const response = await fetch(`/api/candidates/${candidate.id}/offers/${offerWorkflowOffer.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'accepted', acceptedDate: new Date().toISOString(), signatureData }),
      });

      if (response.ok) {
        const now = new Date().toLocaleDateString();
        setOffers(offers.map(o => o.id === offerWorkflowOffer.id ? { ...o, status: 'accepted' as const, acceptedDate: now, signatureData } : o));
        if (offerWorkflowOffer.type === 'verbal') {
          setTasks(tasks.filter(t => t.id !== 'accept-verbal-offer'));
        } else {
          setTasks(tasks.filter(t => t.id !== 'sign-legal-offer'));
        }
      }
    } catch (error) {
      console.error('Error accepting offer:', error);
    }

    setOfferWorkflowSubmitting(false);
    setOfferWorkflowCompleted(true);
  };

  const handleViewEmail = (comm: PortalCommunication) => {
    setSelectedEmail(comm);
    setViewEmailDialogOpen(true);
  };

  const classifyDocument = (fileName: string): string => {
    const name = fileName.toLowerCase();
    const pendingDocs = documents.filter(d => d.status === 'Pending');
    
    const classificationRules: Array<{ patterns: string[]; docNames: string[] }> = [
      { patterns: ['payslip', 'pay slip', 'salary', 'compensation', 'coe', 'contract', 'employer'], docNames: ["Previous employer's Payslip/Contract/COE"] },
      { patterns: ['employment cert', 'certificate of employment', 'coe', 'cert.*employ'], docNames: ['Certificate of Employment from Previous Employer'] },
      { patterns: ['tin', 'tax id', 'tax identification', 'bir'], docNames: ['Tax Identification Number'] },
      { patterns: ['philhealth', 'phil health'], docNames: ['PhilHealth Number'] },
      { patterns: ['nbi', 'national bureau'], docNames: ['NBI Clearance'] },
      { patterns: ['valid id', 'government id', 'passport', 'drivers license', 'driver', 'license', 'national id', 'umid', 'postal'], docNames: ['1 (One) Valid ID'] },
      { patterns: ['sss', 'social security'], docNames: ['Social Security Number'] },
      { patterns: ['pagibig', 'pag-ibig', 'pag ibig', 'hdmf'], docNames: ['Pag-IBIG Number'] },
      { patterns: ['birth', 'psa', 'nso', 'certificate.*birth'], docNames: ['Birth Certificate'] },
      { patterns: ['barangay', 'brgy'], docNames: ['Barangay Clearance'] },
      { patterns: ['diploma', 'transcript', 'tor', 'school', 'college', 'university', 'graduate'], docNames: ['Diploma/TOR'] },
      { patterns: ['resume', 'cv', 'curriculum'], docNames: ['Updated Resume/CV'] },
      { patterns: ['medical', 'health', 'physical exam', 'drug test', 'lab result'], docNames: ['Medical Certificate'] },
    ];

    for (const rule of classificationRules) {
      for (const pattern of rule.patterns) {
        if (new RegExp(pattern, 'i').test(name)) {
          const match = pendingDocs.find(d => rule.docNames.some(dn => d.name.toLowerCase().includes(dn.toLowerCase())));
          if (match) return match.name;
        }
      }
    }
    return '';
  };

  const handleFilesSelected = (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    const newFiles = fileArray.map(file => ({
      file,
      assignedDoc: '',
      aiClassified: false,
      classifying: true,
    }));
    
    setUploadFiles(prev => [...prev, ...newFiles]);
    
    newFiles.forEach((entry, idx) => {
      setTimeout(() => {
        const classified = classifyDocument(entry.file.name);
        setUploadFiles(prev => prev.map((f, i) => {
          if (f.file === entry.file && f.classifying) {
            return { ...f, assignedDoc: classified, aiClassified: classified !== '', classifying: false };
          }
          return f;
        }));
      }, 500 + idx * 300);
    });
  };

  const handleUploadClick = (_doc?: PortalDocument) => {
    setUploadFiles([]);
    setUploadDialogOpen(true);
  };

  const handleUploadDocument = () => {
    const assigned = uploadFiles.filter(f => f.assignedDoc);
    setDocuments(prev => prev.map(d => {
      const match = assigned.find(f => f.assignedDoc === d.name);
      if (match) {
        return { ...d, status: 'Uploaded' as const, fileName: match.file.name, uploadedDate: new Date().toLocaleDateString() };
      }
      return d;
    }));
    setUploadDialogOpen(false);
    setUploadFiles([]);
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  const getStatusColor = (status: string) => {
    const statusMap: Record<string, { bg: string; text: string }> = {
      'Uploaded': { bg: 'var(--background-info-soft)', text: 'var(--text-info-hard)' },
      'Validated': { bg: 'var(--background-success-soft)', text: 'var(--text-success-hard)' },
      'Rejected': { bg: 'var(--background-error-soft)', text: 'var(--text-error-hard)' },
      'Verified': { bg: 'var(--background-extended-violet-soft)', text: 'var(--text-extended-violet-hard)' },
      'Pending': { bg: 'var(--background-neutral-soft)', text: 'var(--text-neutral-hard)' },
    };
    return statusMap[status] || { bg: 'var(--background-neutral-soft)', text: 'var(--text-neutral-hard)' };
  };

  const getCandidateStatusColor = (status: string) => {
    const statusColorMap: Record<string, { bg: string; text: string }> = {
      'Prescreening': { bg: 'var(--background-info-subtle)', text: 'var(--text-secondary-soft)' },
      'Preoffer Docs': { bg: 'var(--background-info-subtle)', text: 'var(--icon-secondary-soft)' },
      'Verbal Offer': { bg: 'var(--background-info-soft)', text: 'var(--background-secondary-main)' },
      'Offer (Legal)': { bg: 'var(--background-info-soft)', text: 'var(--background-secondary-main)' },
      'PreOnboarding': { bg: 'var(--border-secondary-soft)', text: 'var(--background-secondary-main)' },
      'Background Check': { bg: 'var(--border-secondary-soft)', text: 'var(--background-secondary-main)' },
      'PreHire Validation': { bg: 'var(--text-secondary-soft)', text: 'var(--background-secondary-hard)' },
      'Ready for Hire': { bg: 'var(--icon-secondary-soft)', text: 'var(--background-paper-main)' },
      'New Hire': { bg: 'var(--background-secondary-main)', text: 'var(--background-paper-main)' },
      'Rejected / Withdraw': { bg: 'var(--background-error-subtle)', text: 'var(--background-error-main)' },
    };
    return statusColorMap[status] || { bg: 'var(--background-info-soft)', text: 'var(--background-secondary-main)' };
  };

  const renderOfferContent = (offer: PortalOffer) => (
    <Paper elevation={0} sx={{
      maxWidth: "var(--spacing-512)",
      mx: 'auto',
      p: "var(--spacing-40)",
      backgroundColor: 'var(--background-paper-main)',
      border: 'var(--stroke-1) solid var(--border-neutral-soft)',
      borderRadius: 'var(--border-radius-8)',
    }}>
      <Box sx={{ textAlign: 'center', mb: "var(--spacing-32)", pb: "var(--spacing-24)", borderBottom: 'var(--stroke-2) solid var(--border-primary-main)' }}>
        <Typography className="font-style-6" sx={{ color: 'var(--text-primary-main)', letterSpacing: 2, textTransform: 'uppercase', mb: "var(--spacing-4)" }}>
          iQor
        </Typography>
        <Typography className="font-style-14" sx={{ color: 'var(--text-primary-main)', mb: "var(--spacing-4)" }}>
          {offer.type === 'verbal' ? 'Verbal Offer Letter' : 'Legal Offer Letter'}
        </Typography>
        <Typography className="font-style-5" sx={{ color: 'var(--text-neutral-main)' }}>
          Confidential Document
        </Typography>
      </Box>

      <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)', mb: "var(--spacing-24)"}}>
        Date: {offer.sentDate || new Date().toLocaleDateString()}
      </Typography>

      <Typography className="font-style-8" sx={{ color: 'var(--text-neutral-main)', mb: "var(--spacing-8)"}}>
        Dear {candidate.fullName},
      </Typography>

      <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)', lineHeight: 1.7, mb: "var(--spacing-16)"}}>
        We are pleased to extend this {offer.type === 'verbal' ? 'verbal' : 'formal'} offer of employment
        for the position of <strong>{offer.jobTitle}</strong> at iQor. We are confident that your skills
        and experience will be a great addition to our team.
      </Typography>

      <Paper elevation={0} sx={{ p: "var(--spacing-20)", mb: "var(--spacing-24)", backgroundColor: 'var(--background-paper-subtle)', border: 'var(--stroke-1) solid var(--background-neutral-soft)', borderRadius: 'var(--border-radius-8)' }}>
        <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)', mb: "var(--spacing-12)", textTransform: 'uppercase', letterSpacing: 0.5 }}>
          Offer Details
        </Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: "var(--spacing-8)" }}>
          <Box>
            <Typography className="font-style-5" sx={{ color: 'var(--text-disabled)', textTransform: 'uppercase', letterSpacing: 0.5 }}>Position</Typography>
            <Typography className="font-style-8" sx={{ color: 'var(--text-neutral-main)'}}>{offer.jobTitle}</Typography>
          </Box>
          <Box>
            <Typography className="font-style-5" sx={{ color: 'var(--text-disabled)', textTransform: 'uppercase', letterSpacing: 0.5 }}>Offer Type</Typography>
            <Typography className="font-style-8" sx={{ color: 'var(--text-neutral-main)'}}>{offer.type === 'verbal' ? 'Verbal Offer' : 'Legal Offer'}</Typography>
          </Box>
          {(offer as any).salary && (
            <Box>
              <Typography className="font-style-5" sx={{ color: 'var(--text-disabled)', textTransform: 'uppercase', letterSpacing: 0.5 }}>Compensation</Typography>
              <Typography className="font-style-8" sx={{ color: 'var(--text-neutral-main)'}}>{(offer as any).salary}</Typography>
            </Box>
          )}
          <Box>
            <Typography className="font-style-5" sx={{ color: 'var(--text-disabled)', textTransform: 'uppercase', letterSpacing: 0.5 }}>Recruiter</Typography>
            <Typography className="font-style-8" sx={{ color: 'var(--text-neutral-main)'}}>{(offer as any).recruiter || 'Grace Garay'}</Typography>
          </Box>
          <Box>
            <Typography className="font-style-5" sx={{ color: 'var(--text-disabled)', textTransform: 'uppercase', letterSpacing: 0.5 }}>Sent Date</Typography>
            <Typography className="font-style-8" sx={{ color: 'var(--text-neutral-main)'}}>{offer.sentDate || ''}</Typography>
          </Box>
          {offer.status === 'accepted' && offer.acceptedDate && (
            <Box>
              <Typography className="font-style-5" sx={{ color: 'var(--text-disabled)', textTransform: 'uppercase', letterSpacing: 0.5 }}>Accepted Date</Typography>
              <Typography className="font-style-8" sx={{ color: 'var(--text-success-main)'}}>{offer.acceptedDate}</Typography>
            </Box>
          )}
        </Box>
      </Paper>

      <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)', lineHeight: 1.7, mb: "var(--spacing-16)"}}>
        This offer is contingent upon satisfactory completion of pre-employment requirements, including
        background checks and document verification. The terms and conditions outlined herein are subject
        to the company's standard employment policies.
      </Typography>

      <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)', lineHeight: 1.7, mb: "var(--spacing-24)"}}>
        We look forward to welcoming you to our team and are excited about the contributions you will make
        to iQor.
      </Typography>

      <Divider sx={{ mb: "var(--spacing-24)"}} />

      <Box sx={{ mb: "var(--spacing-24)"}}>
        <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)', mb: "var(--spacing-12)" }}>
          Authorized by:
        </Typography>
        <Box>
          <Typography className="font-style-8" sx={{ color: 'var(--text-neutral-main)' }}>{(offer as any).recruiter || 'Grace Garay'}</Typography>
          <Typography className="font-style-5" sx={{ color: 'var(--text-disabled)' }}>Recruiter</Typography>
        </Box>
      </Box>

      {offer.status === 'accepted' && (
        <>
          <Divider sx={{ mb: "var(--spacing-24)"}} />
          <Box sx={{ mb: "var(--spacing-16)"}}>
            <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)', mb: "var(--spacing-12)" }}>
              Candidate Acknowledgement:
            </Typography>
            <Box sx={{
              p: "var(--spacing-16)",
              backgroundColor: 'var(--background-success-subtle)',
              border: 'var(--stroke-1) solid var(--border-success-soft)',
              borderRadius: 'var(--border-radius-8)',
            }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: "var(--spacing-2)", mb: "var(--spacing-8)"}}>
                <Box
                  component="span"
                  sx={{
                    display: 'inline-block',
                    width: "var(--spacing-16)",
                    height: "var(--spacing-16)",
                    minWidth: "var(--spacing-16)",
                    minHeight: "var(--spacing-16)",
                    flexShrink: 0,
                    backgroundColor: 'var(--background-success-main)',
                    mask: `url("${CheckCircleFilledUrl}") no-repeat center`,
                    maskSize: 'contain',
                    WebkitMask: `url("${CheckCircleFilledUrl}") no-repeat center`,
                    WebkitMaskSize: 'contain',
                  }}
                />
                <Typography className="font-style-8" sx={{ color: 'var(--text-success-main)' }}>
                  Signed & Accepted
                </Typography>
              </Box>
              <Box sx={{
                mt: "var(--spacing-8)",
                p: "var(--spacing-12)",
                backgroundColor: 'var(--background-paper-main)',
                border: 'var(--stroke-1) dashed var(--border-disabled)',
                borderRadius: 'var(--border-radius-4)',
                minHeight: "var(--spacing-48)",
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <Typography className="font-style-19" sx={{ color: 'var(--text-primary-main)', fontStyle: 'italic' }}>
                  {candidate.fullName}
                </Typography>
              </Box>
              <Typography className="font-style-5" sx={{ color: 'var(--text-neutral-main)', mt: "var(--spacing-8)"}}>
                Signed on: {offer.acceptedDate} | Name: {candidate.fullName}
              </Typography>
            </Box>
          </Box>
        </>
      )}

      <Box sx={{ mt: "var(--spacing-32)", pt: "var(--spacing-16)", borderTop: 'var(--stroke-1) solid var(--border-neutral-soft)', textAlign: 'center' }}>
        <Typography className="font-style-3" sx={{ color: 'var(--text-disabled)', letterSpacing: 0.5 }}>
          iQor &bull; Be More with iQor &bull; www.iqor.com
        </Typography>
      </Box>
    </Paper>
  );

  const APPLICATION_STAGES = [
    { id: 'submitted', label: 'Application\nSubmitted' },
    { id: 'in-review', label: 'Application\nin Review' },
    { id: 'ai-preselection', label: 'AI-assisted\nPre-selection' },
    { id: 'interview', label: 'Technical and\nBehavioral Interview' },
    { id: 'offer', label: 'Offer' },
  ];

  const getActiveStageIndex = (status: string): number => {
    const mapping: Record<string, number> = {
      'Prescreening': 1,
      'Preoffer Docs': 2,
      'Interview': 3,
      'Verbal Offer': 4,
      'Offer (Legal)': 4,
      'Offer Extended': 4,
      'PreOnboarding': 4,
      'Background Check': 4,
      'PreHire Validation': 4,
      'Ready for Hire': 4,
      'New Hire': 4,
    };
    return mapping[status] ?? 0;
  };

  const activeStageIndex = getActiveStageIndex(candidate.status);

  const generateTimelineMessages = () => {
    const msgs: Array<{ title: string; description: string; date: string; tag: string; tagColor: string }> = [];
    const baseDate = candidate.applicationDate ? new Date(candidate.applicationDate) : new Date('2025-01-13');

    msgs.push({
      title: 'Application Received',
      description: `Your application for ${candidate.requisitionId || '56001'} has been received and is under review. Ava will reach out to schedule the next steps.`,
      date: baseDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      tag: 'System',
      tagColor: 'var(--background-secondary-main)',
    });

    if (activeStageIndex >= 3) {
      const interviewDate = new Date(baseDate);
      interviewDate.setDate(interviewDate.getDate() + 52);
      msgs.push({
        title: 'Interview Invitation',
        description: `You have been invited to an interview for the position of ${candidate.positionApplied || 'Bilingual Customer Service Agent'} with ${candidate.client || 'Credit One'}.`,
        date: interviewDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        tag: 'Email',
        tagColor: 'var(--background-extended-violet-main)',
      });
    }

    if (activeStageIndex >= 4) {
      const passDate = new Date(baseDate);
      passDate.setDate(passDate.getDate() + 57);
      msgs.push({
        title: 'Congratulations - You\'ve Passed the Interview!',
        description: 'Your interview has been successfully completed. The hiring team has reviewed your performance and you are moving forward to the Offer stage.',
        date: passDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        tag: 'Update',
        tagColor: 'var(--background-success-main)',
      });

      const offerDate = new Date(baseDate);
      offerDate.setDate(offerDate.getDate() + 59);
      msgs.push({
        title: 'Verbal Offer Generated',
        description: 'Your verbal offer letter has been generated. Please review and sign at your earliest convenience.',
        date: offerDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        tag: 'Offer',
        tagColor: 'var(--background-extended-orange-main)',
      });
    }

    const hasSignedVerbal = offers.some(o => o.type === 'verbal' && o.status === 'accepted');
    if (hasSignedVerbal) {
      const signDate = new Date(baseDate);
      signDate.setDate(signDate.getDate() + 66);
      msgs.push({
        title: 'Verbal Offer Signed',
        description: 'Your verbal offer has been signed successfully. Next step: review the Legal Offer.',
        date: signDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        tag: 'Signed',
        tagColor: 'var(--background-success-main)',
      });
    }

    const hasLegalOffer = offers.some(o => o.type === 'legal');
    if (hasLegalOffer) {
      const legalDate = new Date(baseDate);
      legalDate.setDate(legalDate.getDate() + 66);
      msgs.push({
        title: 'Legal Offer Generated',
        description: `Your legal offer for ${candidate.positionApplied || 'Bilingual Customer Service Agent'} has been generated and is ready for review.`,
        date: legalDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        tag: 'Offer',
        tagColor: 'var(--background-extended-orange-main)',
      });
    }

    return msgs.reverse();
  };

  const pendingDocsCount = documents.filter(d => d.status === 'Pending').length;
  const uploadedDocsCount = documents.filter(d => d.status !== 'Pending').length;
  const pendingSignatures = offers.filter(o => o.status === 'pending' || o.status === 'sent').length + preonboardingDocs.filter(d => d.status !== 'Signed').length;

  const getAvaPersonalizedMessage = () => {
    const firstName = candidate.fullName?.split(' ')[0] || 'there';
    const stageName = APPLICATION_STAGES[Math.min(activeStageIndex, APPLICATION_STAGES.length - 1)]?.label.replace('\n', ' ') || 'Application';
    const pendingLegal = offers.find(o => o.type === 'legal' && (o.status === 'pending' || o.status === 'sent'));
    const pendingVerbal = offers.find(o => o.type === 'verbal' && (o.status === 'pending' || o.status === 'sent'));

    if (pendingLegal) {
      return `Hi ${firstName}! You've made it to the ${stageName} stage - that's a big deal! Your legal offer for ${candidate.positionApplied || 'Bilingual Customer Service Agent'} is ready for your signature. I also noticed ${pendingDocsCount} documents are still pending.\nWant me to walk you through what's needed?`;
    }
    if (pendingVerbal) {
      return `Hi ${firstName}! You've reached the ${stageName} stage. Your verbal offer for ${candidate.positionApplied || 'Bilingual Customer Service Agent'} is waiting for your review. Let me help you through the process!`;
    }
    if (pendingDocsCount > 0) {
      return `Hi ${firstName}! You're currently in the ${stageName} stage. You have ${pendingDocsCount} documents still pending upload. I can help guide you through each one to get you moving forward quickly.`;
    }
    return `Hi ${firstName}! Welcome to your portal. You're currently in the ${stageName} stage. I'm here to help with anything you need - documents, offers, or any questions about the process.`;
  };

  const getStageAlertConfig = () => {
    const status = candidate.status;
    const pendingLegal = offers.find(o => o.type === 'legal' && (o.status === 'pending' || o.status === 'sent'));
    const pendingVerbal = offers.find(o => o.type === 'verbal' && (o.status === 'pending' || o.status === 'sent'));

    if (pendingLegal) {
      return {
        icon: 'SignOffBorderFilled' as const,
        title: 'Action required - Legal Offer Pending Signature',
        message: `Your offer for ${candidate.positionApplied || 'Bilingual Customer Service Agent'} has been generated. Please review and sign to proceed.`,
        actionLabel: 'Review Offer',
        actionHandler: () => { setSelectedItem('offers'); },
      };
    }
    if (pendingVerbal) {
      return {
        icon: 'SignOffBorderFilled' as const,
        title: 'Action required - Verbal Offer Pending',
        message: `Your verbal offer for ${candidate.positionApplied || 'Bilingual Customer Service Agent'} is ready for review and acceptance.`,
        actionLabel: 'Review Offer',
        actionHandler: () => { setSelectedItem('offers'); },
      };
    }
    if (status === 'PreHire Validation' && pendingDocsCount > 0) {
      return {
        icon: 'InfoBorderFilled' as const,
        title: `Action required - ${pendingDocsCount} Documents Pending`,
        message: `You have ${pendingDocsCount} document(s) pending submission. Upload them to move forward with your onboarding.`,
        actionLabel: 'Upload Documents',
        actionHandler: () => { setSelectedItem('documents'); },
      };
    }
    if ((status as string) === 'Interview') {
      return {
        icon: 'CalendarFilled' as const,
        title: 'Interview Scheduled',
        message: 'Your interview is being scheduled. You will be notified once confirmed.',
        actionLabel: 'View Details',
        actionHandler: () => {},
      };
    }
    return null;
  };

  const renderHeader = () => (
    <Box data-testid="candidate-portal__welcome-header" sx={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
      <Paper
        data-testid="candidate-portal__welcome-banner"
        elevation={0}
        sx={{
          background: 'linear-gradient(135deg, var(--background-neutral-soft) 0%, var(--background-neutral-soft) 50%, var(--background-neutral-soft) 100%)',
          padding: { xs: 'var(--spacing-4)', md: 'var(--spacing-8) var(--spacing-8)' },
          borderRadius: 'var(--border-radius-12)',
          border: 'var(--stroke-1) solid var(--border-neutral-soft)',
          color: 'var(--text-primary-main)',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)', mb: 'var(--spacing-4)' }}>
          <Avatar className="font-style-16"
            sx={{
              width: "var(--spacing-56)",
              height: "var(--spacing-56)",
              backgroundColor: 'var(--background-primary-main)',
              color: 'var(--text-softer)',
              border: 'var(--stroke-2) solid var(--border-disabled)',
            }}
          >
            {getInitials(candidate.fullName)}
          </Avatar>

          <Box sx={{ flex: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Typography className="font-style-14" sx={{ color: 'var(--text-primary-main)' }}>
                Welcome back, {candidate.fullName?.split(' ')[0]}!
              </Typography>
              <Chip className="font-style-8"
                label={candidate.status}
                sx={{
                  backgroundColor: 'var(--background-primary-main)',
                  color: 'var(--text-softer)',
                  border: 'var(--stroke-1) solid var(--border-primary-main)',
                  height: "var(--spacing-24)",
                  borderRadius: 'var(--border-radius-pill)',
                }}
              />
            </Box>
            <Box sx={{ display: 'flex', gap: 'var(--spacing-4)', mt: 'var(--spacing-2)', alignItems: 'center', flexWrap: 'wrap' }}>
              <Typography className="font-style-5" sx={{ color: 'var(--text-neutral-main)', display: 'flex', alignItems: 'center', gap: "var(--spacing-4)" }}>
                <Box
                  component="span"
                  sx={{
                    display: 'inline-block',
                    width: "var(--spacing-12)",
                    height: "var(--spacing-12)",
                    minWidth: "var(--spacing-12)",
                    minHeight: "var(--spacing-12)",
                    flexShrink: 0,
                    backgroundColor: 'var(--text-neutral-main)',
                    mask: `url("${EmailFilledUrl}") no-repeat center`,
                    maskSize: 'contain',
                    WebkitMask: `url("${EmailFilledUrl}") no-repeat center`,
                    WebkitMaskSize: 'contain',
                  }}
                />
                {candidate.email}
              </Typography>
              <Typography className="font-style-5" sx={{ color: 'var(--text-neutral-main)', display: 'flex', alignItems: 'center', gap: "var(--spacing-4)" }}>
                <Box
                  component="span"
                  sx={{
                    display: 'inline-block',
                    width: "var(--spacing-12)",
                    height: "var(--spacing-12)",
                    minWidth: "var(--spacing-12)",
                    minHeight: "var(--spacing-12)",
                    flexShrink: 0,
                    backgroundColor: 'var(--text-neutral-main)',
                    mask: `url("${CallFilledUrl}") no-repeat center`,
                    maskSize: 'contain',
                    WebkitMask: `url("${CallFilledUrl}") no-repeat center`,
                    WebkitMaskSize: 'contain',
                  }}
                />
                {candidate.phone}
              </Typography>
              <Typography className="font-style-6" sx={{ color: 'var(--text-neutral-main)'}}>
                {candidate.candidateId}
              </Typography>
            </Box>
          </Box>
        </Box>

        <Box sx={{ mt: 'var(--spacing-4)' }}>
          <Typography className="font-style-6" sx={{ color: 'var(--text-neutral-main)', letterSpacing: '1.5px', textTransform: 'uppercase', mb: 'var(--spacing-4)' }}>
            TIMELINE
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', position: 'relative', px: "var(--spacing-8)"}}>
            <Box sx={{ position: 'absolute', top: "var(--spacing-16)", left: "var(--spacing-40)", right: "var(--spacing-40)", height: "var(--spacing-2)", background: 'var(--text-neutral-soft)', zIndex: 0 }} />
            <Box sx={{ position: 'absolute', top: "var(--spacing-16)", left: "var(--spacing-40)", height: "var(--spacing-2)", background: 'var(--background-success-main)', zIndex: 1, width: `${Math.min(((activeStageIndex) / (APPLICATION_STAGES.length - 1)) * 100, 100)}%`, transition: 'width 0.5s ease', maxWidth: 'calc(100% - 80px)' }} />

            <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', position: 'relative', zIndex: 2 }}>
              {APPLICATION_STAGES.map((stage, idx) => {
                const isCompleted = idx < activeStageIndex;
                const isCurrent = idx === activeStageIndex;
                const isFuture = idx > activeStageIndex;

                return (
                  <Box key={stage.id} data-testid={`candidate-portal__timeline-stage-${stage.id}`} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                    <Box sx={{
                      width: isCurrent ? 36 : 32,
                      height: isCurrent ? 36 : 32,
                      borderRadius: 'var(--border-radius-pill)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: isCompleted ? 'var(--background-success-main)' : isCurrent ? 'var(--background-paper-main)' : 'var(--action-disabled)',
                      border: isCurrent ? 'var(--stroke-3) solid var(--border-success-main)' : 'none',
                      boxShadow: isCurrent ? '0 0 var(--spacing-12) rgba(from var(--background-success-main) r g b / 0.4)' : 'none',
                      transition: 'all 0.3s ease',
                    }}>
                      {isCompleted ? (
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
                            mask: `url("${CheckBorderFilledUrl}") no-repeat center`,
                            maskSize: 'contain',
                            WebkitMask: `url("${CheckBorderFilledUrl}") no-repeat center`,
                            WebkitMaskSize: 'contain',
                          }}
                        />
                      ) : (
                        <Typography className="font-style-8" sx={{ color: isCurrent ? 'var(--text-primary-main)' : 'var(--text-softer)' }}>
                          {idx + 1}
                        </Typography>
                      )}
                    </Box>
                    <Typography className={isCurrent ? 'font-style-6' : 'font-style-5'} sx={{
                      color: isFuture ? 'var(--text-disabled)' : 'var(--text-primary-main)',
                      mt: 'var(--spacing-8)',
                      textAlign: 'center',
                      lineHeight: 1.2,
                      whiteSpace: 'pre-line',
                    }}>
                      {stage.label}
                    </Typography>
                  </Box>
                );
              })}
            </Box>
          </Box>
        </Box>
      </Paper>
    </Box>
  );

  const renderDashboard = () => {
    const stageAlert = getStageAlertConfig();
    const timelineMessages = generateTimelineMessages();
    const requiredTaskCount = tasks.filter(t => t.priority === 'Required' && !t.completed).length;

    const extraTasks: Array<{ id: string; title: string; status: 'Required' | 'Pending' | 'Done'; doneDate?: string }> = [
      ...tasks.filter(t => !t.completed).map(t => ({ id: t.id, title: t.title, status: 'Required' as const })),
      { id: 'preonboarding-form', title: 'Complete Pre-Onboarding Form', status: pendingDocsCount > 0 ? 'Pending' as const : 'Done' as const, doneDate: 'Mar 10, 2026' },
      { id: 'valid-id', title: 'Submit Valid ID', status: 'Done' as const, doneDate: 'Jan 14, 2025' },
      { id: 'payslip-coe', title: 'Submit Payslip/COE', status: 'Done' as const, doneDate: 'Jan 14, 2025' },
    ];

    const statCards = [
      { label: 'Documents Submitted', value: `${uploadedDocsCount}/${documents.length}`, subtitle: `${pendingDocsCount} pending upload`, icon: 'FolderBorderFilled' as const, color: 'var(--icon-secondary-main)', bgColor: 'var(--background-info-subtle)' },
      { label: 'Tasks Pending', value: `${requiredTaskCount + (pendingDocsCount > 0 ? 1 : 0)}`, subtitle: 'Action required', icon: 'WarningBorderFilled' as const, color: 'var(--background-extended-orange-main)', bgColor: 'var(--background-extended-orange-subtle)' },
      { label: 'Applications Active', value: '1', subtitle: candidate.requisitionId || '56001', icon: 'GenerateLetterFilled' as const, color: 'var(--icon-extended-violet-main)', bgColor: 'var(--background-extended-violet-subtle)' },
      { label: 'Pending Signatures', value: `${pendingSignatures}`, subtitle: 'Offers awaiting sign', icon: 'SignOffBorderFilled' as const, color: 'var(--icon-error-main)', bgColor: 'var(--background-error-subtle)' },
    ];

    const activeApplications = [
      { id: candidate.requisitionId || '56002', title: 'Agent', status: candidate.status, withdrawn: withdrawnApps.includes(candidate.requisitionId || '56002') },
    ];

    return (
    <Box data-testid="candidate-portal__dashboard" sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-4)' }}>
      {renderHeader()}

      <Paper data-testid="candidate-portal__applications-section" elevation={0} sx={{ borderRadius: 'var(--border-radius-12)', border: 'var(--stroke-1) solid var(--background-neutral-soft)', backgroundColor: 'var(--background-paper-main)', overflow: 'hidden' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 'var(--spacing-4)', py: 'var(--spacing-4)' }}>
          <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)' }}>
            My Applications
          </Typography>
          <Chip className="font-style-8" label={`${activeApplications.filter(a => !a.withdrawn).length} Active`} size="small" sx={{ height: "var(--spacing-24)", borderRadius: 'var(--border-radius-pill)', backgroundColor: 'var(--background-success-soft)', color: 'var(--text-success-hard)', letterSpacing: '0.5px' }} />
        </Box>
        <Table data-testid="candidate-portal__applications-table" size="small">
          <TableHead>
            <TableRow data-testid="candidate-portal__applications-header-row" sx={{ backgroundColor: 'var(--background-primary-main)' }}>
              <TableCell data-testid="candidate-portal__applications-th-requisition" className="font-style-10" sx={{ color: 'var(--text-softer)', padding: 'var(--spacing-12)' }}>Requisition</TableCell>
              <TableCell data-testid="candidate-portal__applications-th-position" className="font-style-10" sx={{ color: 'var(--text-softer)', padding: 'var(--spacing-12)' }}>Position</TableCell>
              <TableCell data-testid="candidate-portal__applications-th-status" className="font-style-10" sx={{ color: 'var(--text-softer)', padding: 'var(--spacing-12)' }}>Status</TableCell>
              <TableCell data-testid="candidate-portal__applications-th-action" className="font-style-10" sx={{ color: 'var(--text-softer)', padding: 'var(--spacing-12)', textAlign: 'right' }}>Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {activeApplications.map((app) => (
              <TableRow key={app.id} data-testid={`candidate-portal__applications-row-${app.id}`} sx={{ '&:last-child td': { borderBottom: 0 } }}>
                <TableCell className="font-style-8" sx={{ color: 'var(--text-primary-main)', padding: 'var(--spacing-12)' }}>{app.id}</TableCell>
                <TableCell className="font-style-7" sx={{ color: 'var(--text-primary-soft)', padding: 'var(--spacing-12)' }}>{app.title}</TableCell>
                <TableCell sx={{ padding: 'var(--spacing-12)' }}>
                  {app.withdrawn ? (
                    <Chip className="font-style-8" label="Withdrawn" size="small" sx={{ height: "var(--spacing-24)", borderRadius: 'var(--border-radius-pill)', backgroundColor: 'var(--background-neutral-soft)', color: 'var(--text-neutral-main)' }} />
                  ) : (
                    <Chip className="font-style-8" label={app.status} size="small" sx={{ height: "var(--spacing-24)", borderRadius: 'var(--border-radius-pill)', backgroundColor: 'var(--background-info-soft)', color: 'var(--text-secondary-hard)' }} />
                  )}
                </TableCell>
                <TableCell sx={{ textAlign: 'right', padding: 'var(--spacing-12)' }}>
                  {!app.withdrawn ? (
                    <IqorOutlinedDangerButton className="font-style-8"
                      data-testid={`candidate-portal__withdraw-button-${app.id}`}
                      size="small"
                      onClick={() => { setWithdrawAppId(app.id); setWithdrawDialogOpen(true); }}
                      sx={{ borderRadius: 'var(--border-radius-8)', px: "var(--spacing-16)", py: "var(--spacing-4)" }}
                    >
                      Withdraw
                    </IqorOutlinedDangerButton>
                  ) : (
                    <Typography className="font-style-7" sx={{ color: 'var(--text-disabled)', fontStyle: 'italic' }}>Withdrawn</Typography>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>

      {stageAlert && (
        <Paper data-testid="candidate-portal__stage-alert" elevation={0} sx={{
          padding: 'var(--spacing-4) var(--spacing-4)',
          borderRadius: 'var(--border-radius-8)',
          backgroundColor: 'var(--background-warning-subtle)',
          border: 'var(--stroke-1) solid var(--border-warning-subtle)',
          display: 'flex',
          alignItems: { xs: 'flex-start', md: 'center' },
          flexDirection: { xs: 'column', md: 'row' },
          gap: 'var(--spacing-4)',
        }}>
          <Box sx={{ width: "var(--spacing-40)", height: "var(--spacing-40)", borderRadius: 'var(--border-radius-10)', backgroundColor: 'var(--background-extended-orange-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Box
              component="span"
              sx={{
                display: 'inline-block',
                width: "var(--spacing-20)",
                height: "var(--spacing-20)",
                minWidth: "var(--spacing-20)",
                minHeight: "var(--spacing-20)",
                flexShrink: 0,
                backgroundColor: 'var(--icon-extended-orange-main)',
                mask: `url("${iconMap[stageAlert.icon]}") no-repeat center`,
                maskSize: 'contain',
                WebkitMask: `url("${iconMap[stageAlert.icon]}") no-repeat center`,
                WebkitMaskSize: 'contain',
              }}
            />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-2)' }}>
              {stageAlert.title}
            </Typography>
            <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)', lineHeight: 1.4 }}>
              {stageAlert.message}
            </Typography>
          </Box>
          {/* canonical-button-exception: stage-alert action requires navy-500/navy-400 accent rather than canonical primary hard token */}
          <IqorPrimaryButton className="font-style-8"
            data-testid="candidate-portal__stage-alert-action-button"
            size="small"
            onClick={stageAlert.actionHandler}
            sx={{
              backgroundColor: 'var(--background-primary-main)',
              color: 'var(--text-softer)',
              borderRadius: 'var(--border-radius-8)',
              px: "var(--spacing-20)",
              py: "var(--spacing-8)",
              whiteSpace: 'nowrap',
              '&:hover': { backgroundColor: 'var(--background-primary-main)', boxShadow: 'none' },
            }}
          >
            {stageAlert.actionLabel} <Box
              component="span"
              sx={{
                display: 'inline-block',
                width: "var(--spacing-14)",
                height: "var(--spacing-14)",
                minWidth: "var(--spacing-14)",
                minHeight: "var(--spacing-14)",
                flexShrink: 0,
                backgroundColor: 'var(--background-paper-main)',
                mask: `url("${ArrowForwardFilledUrl}") no-repeat center`,
                maskSize: 'contain',
                WebkitMask: `url("${ArrowForwardFilledUrl}") no-repeat center`,
                WebkitMaskSize: 'contain',
              }}
            />
          </IqorPrimaryButton>
        </Paper>
      )}

      <Paper data-testid="candidate-portal__ava-card" elevation={0} sx={{
        padding: 'var(--spacing-4)',
        borderRadius: 'var(--border-radius-12)',
        background: 'linear-gradient(135deg, var(--background-extended-blue-subtle) 0%, var(--background-extended-red-subtle) 100%)',
        border: 'var(--stroke-2) solid var(--border-extended-blue-soft)',
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)', mb: 'var(--spacing-4)' }}>
          <Box
            component="img"
            src="/ava-avatar.png"
            alt="Ava AI"
            sx={{ width: "var(--spacing-32)", height: "var(--spacing-32)", borderRadius: 'var(--border-radius-10)', objectFit: 'cover', flexShrink: 0 }}
          />
          <Box>
            <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)', lineHeight: 1.2 }}>
              iQor Ava - Your Recruiting Assistant
            </Typography>
            <Typography className="font-style-5" sx={{ color: 'var(--text-neutral-main)' }}>
              Personalized guidance based on your application status
            </Typography>
          </Box>
        </Box>
        <Typography className="font-style-7" sx={{ color: 'var(--text-primary-soft)', lineHeight: 1.6, mb: 'var(--spacing-4)', whiteSpace: 'pre-line' }}>
          {getAvaPersonalizedMessage()}
        </Typography>
        <Box sx={{ display: 'flex', gap: 'var(--spacing-2)', flexWrap: 'wrap' }}>
          {[
            { label: 'What docs do I need?', msg: 'What documents do I need to submit?' },
            { label: 'How do I sign the offer?', msg: 'How do I sign my offer letter?' },
            { label: 'What happens next?', msg: 'What are my next steps in the process?' },
            { label: 'My start date?', msg: 'When is my expected start date?' },
          ].map((chip) => (
            <Chip className="font-style-8"
              key={chip.label}
              data-testid={`candidate-portal__ava-chip-${chip.label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}`}
              label={chip.label}
              onClick={() => openAvaWith(chip.msg)}
              sx={{
                backgroundColor: 'var(--background-paper-main)',
                color: 'var(--text-extended-blue-main)',
                height: "var(--spacing-24)",
                borderRadius: 'var(--border-radius-pill)',
                border: 'var(--stroke-1) solid var(--border-extended-blue-soft)',
                cursor: 'pointer',
                '&:hover': { backgroundColor: 'var(--background-extended-blue-soft)' },
              }}
            />
          ))}
        </Box>
      </Paper>

      <Box data-testid="candidate-portal__stat-cards" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 'var(--spacing-4)' }}>
        {statCards.map((card) => (
          <Paper key={card.label} data-testid={`candidate-portal__stat-card-${card.label.toLowerCase().replace(/\s+/g, '-')}`} elevation={0} sx={{
            padding: 'var(--spacing-4)',
            borderRadius: 'var(--border-radius-8)',
            border: 'var(--stroke-1) solid var(--border-neutral-soft)',
            backgroundColor: 'var(--background-paper-main)',
          }}>
            <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 'var(--spacing-2)' }}>
              <Typography className="font-style-6" sx={{ color: 'var(--text-neutral-main)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                {card.label}
              </Typography>
              <Box sx={{ width: "var(--spacing-32)", height: "var(--spacing-32)", borderRadius: 'var(--border-radius-8)', backgroundColor: card.bgColor, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Box
                  component="span"
                  sx={{
                    display: 'inline-block',
                    width: "var(--spacing-16)",
                    height: "var(--spacing-16)",
                    minWidth: "var(--spacing-16)",
                    minHeight: "var(--spacing-16)",
                    flexShrink: 0,
                    backgroundColor: card.color,
                    mask: `url("${iconMap[card.icon]}") no-repeat center`,
                    maskSize: 'contain',
                    WebkitMask: `url("${iconMap[card.icon]}") no-repeat center`,
                    WebkitMaskSize: 'contain',
                  }}
                />
              </Box>
            </Box>
            <Typography className="font-style-18" sx={{ color: 'var(--text-primary-main)', lineHeight: 1 }}>
              {card.value}
            </Typography>
            <Typography className="font-style-5" sx={{ color: 'var(--text-disabled)', mt: 'var(--spacing-4)' }}>
              {card.subtitle}
            </Typography>
          </Paper>
        ))}
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 'var(--spacing-4)' }}>
        <Paper data-testid="candidate-portal__tasks-section" elevation={0} sx={{ padding: 'var(--spacing-4)', borderRadius: 'var(--border-radius-12)', border: 'var(--stroke-1) solid var(--background-neutral-soft)', backgroundColor: 'var(--background-paper-main)' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 'var(--spacing-4)' }}>
            <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)' }}>
              Tasks To Do
            </Typography>
            {requiredTaskCount > 0 && (
              <Chip className="font-style-8" label={`${requiredTaskCount} REQUIRED`} size="small" sx={{ height: "var(--spacing-24)", borderRadius: 'var(--border-radius-pill)', backgroundColor: 'var(--background-error-soft)', color: 'var(--text-error-hard)', letterSpacing: '0.5px' }} />
            )}
          </Box>
          <Stack spacing={0}>
            {extraTasks.map((task, idx) => (
              <Box key={task.id} data-testid={`candidate-portal__task-item-${task.id}`} sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--spacing-4)',
                py: 'var(--spacing-4)',
                borderTop: idx > 0 ? 'var(--stroke-1) solid var(--border-neutral-subtle)' : 'none',
              }}>
                {task.status === 'Done' ? (
                  <Box sx={{ width: "var(--spacing-20)", height: "var(--spacing-20)", borderRadius: 'var(--border-radius-pill)', backgroundColor: 'var(--background-success-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Box
                      component="span"
                      sx={{
                        display: 'inline-block',
                        width: "var(--spacing-12)",
                        height: "var(--spacing-12)",
                        minWidth: "var(--spacing-12)",
                        minHeight: "var(--spacing-12)",
                        flexShrink: 0,
                        backgroundColor: 'var(--background-success-main)',
                        mask: `url("${CheckBorderFilledUrl}") no-repeat center`,
                        maskSize: 'contain',
                        WebkitMask: `url("${CheckBorderFilledUrl}") no-repeat center`,
                        WebkitMaskSize: 'contain',
                      }}
                    />
                  </Box>
                ) : (
                  <Box sx={{ width: "var(--spacing-20)", height: "var(--spacing-20)", borderRadius: 'var(--border-radius-4)', border: 'var(--stroke-2) solid var(--border-disabled)', flexShrink: 0 }} />
                )}
                <Typography className={task.status === 'Required' ? 'font-style-8' : 'font-style-7'} sx={{ color: task.status === 'Done' ? 'var(--text-disabled)' : 'var(--text-primary-main)', flex: 1, textDecoration: task.status === 'Done' ? 'line-through' : 'none' }}>
                  {task.title}
                </Typography>
                {task.status === 'Required' && (
                  <Chip className="font-style-8" label="Required" size="small" sx={{ height: "var(--spacing-24)", borderRadius: 'var(--border-radius-pill)', backgroundColor: 'var(--background-error-soft)', color: 'var(--text-error-hard)' }} />
                )}
                {task.status === 'Pending' && (
                  <Chip className="font-style-8" label="Pending" size="small" sx={{ height: "var(--spacing-24)", borderRadius: 'var(--border-radius-pill)', backgroundColor: 'var(--background-warning-soft)', color: 'var(--text-warning-hard)' }} />
                )}
                {task.status === 'Done' && task.doneDate && (
                  <Typography className="font-style-5" sx={{ color: 'var(--text-disabled)', whiteSpace: 'nowrap' }}>
                    {task.doneDate}
                  </Typography>
                )}
              </Box>
            ))}
          </Stack>
        </Paper>

        <Paper data-testid="candidate-portal__messages-section" elevation={0} sx={{ padding: 'var(--spacing-4)', borderRadius: 'var(--border-radius-12)', border: 'var(--stroke-1) solid var(--background-neutral-soft)', backgroundColor: 'var(--background-paper-main)' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 'var(--spacing-4)' }}>
            <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)' }}>
              Recent Messages
            </Typography>
            {/* canonical-button-exception: text-only "view all" link uses blue-500 accent rather than neutral text token */}
            <IqorSecondaryButton className="font-style-8" data-testid="candidate-portal__messages-view-all-button" size="small" onClick={() => setSelectedItem('communication')} sx={{ color: 'var(--text-secondary-main)', px: 'var(--spacing-8)' }}>
              View all <Box
                component="span"
                sx={{
                  display: 'inline-block',
                  width: "var(--spacing-14)",
                  height: "var(--spacing-14)",
                  minWidth: "var(--spacing-14)",
                  minHeight: "var(--spacing-14)",
                  flexShrink: 0,
                  backgroundColor: 'var(--background-secondary-main)',
                  mask: `url("${ArrowForwardFilledUrl}") no-repeat center`,
                  maskSize: 'contain',
                  WebkitMask: `url("${ArrowForwardFilledUrl}") no-repeat center`,
                  WebkitMaskSize: 'contain',
                }}
              />
            </IqorSecondaryButton>
          </Box>
          <Stack spacing={0}>
            {timelineMessages.slice(0, 5).map((msg, idx) => (
              <Box key={idx} data-testid={`candidate-portal__message-item-${idx}`} sx={{
                display: 'flex',
                gap: 'var(--spacing-4)',
                py: 'var(--spacing-4)',
                borderTop: idx > 0 ? 'var(--stroke-1) solid var(--border-neutral-subtle)' : 'none',
              }}>
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', pt: 'var(--spacing-4)' }}>
                  <Box sx={{ width: "var(--spacing-10)", height: "var(--spacing-10)", borderRadius: 'var(--border-radius-pill)', backgroundColor: msg.tagColor, flexShrink: 0 }} />
                  {idx < timelineMessages.slice(0, 5).length - 1 && (
                    <Box sx={{ width: "var(--spacing-2)", flex: 1, backgroundColor: 'var(--background-neutral-soft)', mt: 'var(--spacing-4)' }} />
                  )}
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)', mb: 'var(--spacing-2)' }}>
                    <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)' }}>
                      {msg.title}
                    </Typography>
                    <Chip className="font-style-4" label={msg.tag} size="small" sx={{
                      height: "var(--spacing-18)",
                      backgroundColor: msg.tag === 'System' ? 'var(--background-info-subtle)' :
                        msg.tag === 'Email' ? 'var(--background-extended-violet-subtle)' :
                        msg.tag === 'Update' ? 'var(--background-success-subtle)' :
                        msg.tag === 'Offer' ? 'var(--background-extended-orange-subtle)' :
                        msg.tag === 'Signed' ? 'var(--background-success-subtle)' : 'var(--background-neutral-subtle)',
                      color: msg.tagColor,
                      borderRadius: 'var(--border-radius-4)',
                      '& .MuiChip-label': { px: 'var(--spacing-8)' },
                    }} />
                  </Box>
                  <Typography className="font-style-5" sx={{ color: 'var(--text-disabled)' }}>
                    {msg.date}
                  </Typography>
                </Box>
              </Box>
            ))}
          </Stack>
        </Paper>
      </Box>
    </Box>
  );
  };

  const renderOffers = () => {
    return (
      <Box data-testid="candidate-portal__offers-page" sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 'var(--spacing-4)', md: 'var(--spacing-4)' } }}>
        {renderHeader()}
        
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: { xs: 'var(--spacing-4)', md: 'var(--spacing-4)' } }}>
          <Paper data-testid="candidate-portal__offers-section" sx={{ padding: { xs: 'var(--spacing-4)', md: 'var(--spacing-4)' }, borderRadius: 'var(--border-radius-8)', border: 'var(--stroke-1) solid var(--background-neutral-soft)', backgroundColor: 'var(--background-paper-main)' }}>
            <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)', marginBottom: "var(--spacing-2)" }}>
              Verbal Offers & Legal Offers
            </Typography>
            <Typography className="font-style-5" sx={{ color: 'var(--text-neutral-main)', marginBottom: 'var(--spacing-4)' }}>
              Manage offers for {candidate.fullName}
            </Typography>

            <Table data-testid="candidate-portal__offers-table" size="small">
              <TableHead>
                <TableRow sx={{ backgroundColor: 'var(--background-primary-soft)' }}>
                  <TableCell className="font-style-10" sx={{ color: 'var(--border-primary-main)', padding: 'var(--spacing-12)', borderBottom: 'none' }}>Letter Name</TableCell>
                  <TableCell className="font-style-10" sx={{ color: 'var(--border-primary-main)', padding: 'var(--spacing-12)', borderBottom: 'none' }}>Generated</TableCell>
                  <TableCell className="font-style-10" sx={{ color: 'var(--border-primary-main)', padding: 'var(--spacing-12)', borderBottom: 'none' }}>Signed</TableCell>
                  <TableCell className="font-style-10" sx={{ color: 'var(--border-primary-main)', padding: 'var(--spacing-12)', borderBottom: 'none' }}>Status</TableCell>
                  <TableCell className="font-style-10" sx={{ color: 'var(--border-primary-main)', padding: 'var(--spacing-12)', borderBottom: 'none' }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {offers.length === 0 ? (
                  <TableRow data-testid="candidate-portal__offers-empty-row">
                    <TableCell colSpan={5} sx={{ textAlign: 'center', padding: 'var(--spacing-12)' }}>
                      <Typography className="font-style-7" sx={{ color: 'var(--text-disabled)' }}>
                        No offers available yet
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  offers.map((offer, idx) => (
                    <TableRow key={offer.id} data-testid={`candidate-portal__offers-row-${offer.id}`} sx={{ backgroundColor: idx % 2 === 0 ? 'var(--background-paper-subtle)' : 'var(--background-paper-main)' }}>
                      <TableCell sx={{ padding: 'var(--spacing-12)' }}>
                        <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)' }}>
                          {offer.type === 'verbal' ? 'Verbal' : 'Legal'} Offer - {offer.jobTitle}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ padding: 'var(--spacing-12)' }}>
                        <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)' }}>
                          {formatTableDate(offer.sentDate, '')}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ padding: 'var(--spacing-12)' }}>
                        <Typography className="font-style-9" sx={{ color: offer.status === 'accepted' ? 'var(--text-success-hard)' : 'var(--text-disabled)' }}>
                          {offer.status === 'accepted' && offer.acceptedDate ? formatTableDate(offer.acceptedDate) : '—'}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ padding: 'var(--spacing-12)' }}>
                        {offer.status === 'accepted' ? (
                          <Box className="font-style-8" sx={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: "var(--spacing-4)",
                            backgroundColor: 'var(--background-success-soft)',
                            color: 'var(--text-success-hard)',
                            px: 'var(--spacing-8)',
                            py: 'var(--spacing-2)',
                            borderRadius: 'var(--border-radius-4)',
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
                                backgroundColor: 'var(--background-success-hard)',
                                mask: `url("${CheckCircleFilledUrl}") no-repeat center`,
                                maskSize: 'contain',
                                WebkitMask: `url("${CheckCircleFilledUrl}") no-repeat center`,
                                WebkitMaskSize: 'contain',
                              }}
                            />
                            Signed
                          </Box>
                        ) : offer.status === 'sent' || offer.status === 'pending' ? (
                          <Box className="font-style-8" sx={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: "var(--spacing-4)",
                            backgroundColor: 'var(--background-warning-soft)',
                            color: 'var(--text-warning-hard)',
                            px: 'var(--spacing-8)',
                            py: 'var(--spacing-2)',
                            borderRadius: 'var(--border-radius-4)',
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
                                backgroundColor: 'var(--text-warning-hard)',
                                mask: `url("${WarningBorderFilledUrl}") no-repeat center`,
                                maskSize: 'contain',
                                WebkitMask: `url("${WarningBorderFilledUrl}") no-repeat center`,
                                WebkitMaskSize: 'contain',
                              }}
                            />
                            Pending Signature
                          </Box>
                        ) : (
                          <Box className="font-style-8" sx={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            backgroundColor: 'var(--background-extended-violet-soft)',
                            color: 'var(--text-extended-violet-hard)',
                            px: 'var(--spacing-8)',
                            py: 'var(--spacing-2)',
                            borderRadius: 'var(--border-radius-4)',
                          }}>
                            Completed
                          </Box>
                        )}
                      </TableCell>
                      <TableCell sx={{ padding: 'var(--spacing-12)' }}>
                        <Box sx={{ display: 'flex', gap: "var(--spacing-8)" }}>
                          {(offer.status === 'pending' || offer.status === 'sent') && (
                            <Tooltip arrow title="Sign & Accept">
                              <IconButton
                                data-testid={`candidate-portal__offer-sign-button-${offer.id}`}
                                size="small"
                                onClick={() => handleStartOfferWorkflow(offer)}
                                sx={{ color: 'var(--text-secondary-main)' }}
                              >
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
                                    mask: `url("${SignOffBorderFilledUrl}") no-repeat center`,
                                    maskSize: 'contain',
                                    WebkitMask: `url("${SignOffBorderFilledUrl}") no-repeat center`,
                                    WebkitMaskSize: 'contain',
                                  }}
                                />
                              </IconButton>
                            </Tooltip>
                          )}
                          {offer.status === 'accepted' && (
                            <Tooltip arrow title="Download PDF">
                              <IconButton
                                data-testid={`candidate-portal__offer-download-button-${offer.id}`}
                                size="small"
                                onClick={() => handlePreviewOffer(offer)}
                                sx={{ color: 'var(--text-error-main)' }}
                              >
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
                                    mask: `url("${PDFBorderFilledUrl}") no-repeat center`,
                                    maskSize: 'contain',
                                    WebkitMask: `url("${PDFBorderFilledUrl}") no-repeat center`,
                                    WebkitMaskSize: 'contain',
                                  }}
                                />
                              </IconButton>
                            </Tooltip>
                          )}
                          <Tooltip arrow title="Preview">
                            <IconButton
                              data-testid={`candidate-portal__offer-preview-button-${offer.id}`}
                              size="small"
                              onClick={() => handlePreviewOffer(offer)}
                              sx={{ color: 'var(--text-success-main)' }}
                            >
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
                                  mask: `url("${PreviewBorderFilledUrl}") no-repeat center`,
                                  maskSize: 'contain',
                                  WebkitMask: `url("${PreviewBorderFilledUrl}") no-repeat center`,
                                  WebkitMaskSize: 'contain',
                                }}
                              />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Paper>

          <Paper data-testid="candidate-portal__preonboarding-section" sx={{ padding: { xs: 'var(--spacing-4)', md: 'var(--spacing-4)' }, borderRadius: 'var(--border-radius-8)', border: 'var(--stroke-1) solid var(--background-neutral-soft)', backgroundColor: 'var(--background-paper-main)' }}>
            <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)', marginBottom: "var(--spacing-2)" }}>
              PreOnboarding Documents
            </Typography>
            <Typography className="font-style-5" sx={{ color: 'var(--text-neutral-main)', marginBottom: 'var(--spacing-4)' }}>
              Documents requiring acceptance
            </Typography>

            <Table data-testid="candidate-portal__preonboarding-table" size="small">
              <TableHead>
                <TableRow sx={{ backgroundColor: 'var(--background-primary-soft)' }}>
                  <TableCell className="font-style-10" sx={{ color: 'var(--border-primary-main)', padding: 'var(--spacing-12)', borderBottom: 'none' }}>Letter Name</TableCell>
                  <TableCell className="font-style-10" sx={{ color: 'var(--border-primary-main)', padding: 'var(--spacing-12)', borderBottom: 'none' }}>Generated</TableCell>
                  <TableCell className="font-style-10" sx={{ color: 'var(--border-primary-main)', padding: 'var(--spacing-12)', borderBottom: 'none' }}>Signed</TableCell>
                  <TableCell className="font-style-10" sx={{ color: 'var(--border-primary-main)', padding: 'var(--spacing-12)', borderBottom: 'none' }}>Status</TableCell>
                  <TableCell className="font-style-10" sx={{ color: 'var(--border-primary-main)', padding: 'var(--spacing-12)', borderBottom: 'none' }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {preonboardingDocs.length === 0 ? (
                  <TableRow data-testid="candidate-portal__preonboarding-empty-row">
                    <TableCell colSpan={5} sx={{ textAlign: 'center', padding: 'var(--spacing-12)' }}>
                      <Typography className="font-style-7" sx={{ color: 'var(--text-disabled)' }}>
                        No documents available yet
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  preonboardingDocs.map((doc, idx) => (
                    <TableRow key={doc.id} data-testid={`candidate-portal__preonboarding-row-${doc.id}`} sx={{ backgroundColor: idx % 2 === 0 ? 'var(--background-paper-subtle)' : 'var(--background-paper-main)' }}>
                      <TableCell sx={{ padding: 'var(--spacing-12)' }}>
                        <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)' }}>
                          {doc.name}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ padding: 'var(--spacing-12)' }}>
                        <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)' }}>
                          {formatTableDate(doc.uploadedDate, '')}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ padding: 'var(--spacing-12)' }}>
                        <Typography className="font-style-9" sx={{ color: doc.signedDate ? 'var(--text-neutral-main)' : 'var(--text-disabled)' }}>
                          {formatTableDate(doc.signedDate, '')}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ padding: 'var(--spacing-12)' }}>
                        {doc.status === 'Signed' ? (
                          <Box className="font-style-8" sx={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: "var(--spacing-4)",
                            backgroundColor: 'var(--background-success-soft)',
                            color: 'var(--text-success-hard)',
                            px: 'var(--spacing-8)',
                            py: 'var(--spacing-2)',
                            borderRadius: 'var(--border-radius-4)',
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
                                backgroundColor: 'var(--background-success-hard)',
                                mask: `url("${CheckCircleBorderFilledUrl}") no-repeat center`,
                                maskSize: 'contain',
                                WebkitMask: `url("${CheckCircleBorderFilledUrl}") no-repeat center`,
                                WebkitMaskSize: 'contain',
                              }}
                            />
                            Signed
                          </Box>
                        ) : (
                          <Box className="font-style-8" sx={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: "var(--spacing-4)",
                            backgroundColor: 'var(--background-warning-soft)',
                            color: 'var(--text-warning-hard)',
                            px: 'var(--spacing-8)',
                            py: 'var(--spacing-2)',
                            borderRadius: 'var(--border-radius-4)',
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
                                backgroundColor: 'var(--text-warning-hard)',
                                mask: `url("${WarningBorderFilledUrl}") no-repeat center`,
                                maskSize: 'contain',
                                WebkitMask: `url("${WarningBorderFilledUrl}") no-repeat center`,
                                WebkitMaskSize: 'contain',
                              }}
                            />
                            Pending Signature
                          </Box>
                        )}
                      </TableCell>
                      <TableCell sx={{ padding: 'var(--spacing-12)' }}>
                        <Box sx={{ display: 'flex', gap: "var(--spacing-8)" }}>
                          {doc.status !== 'Signed' && (
                            <Tooltip arrow title="Sign & Accept">
                              <IconButton
                                data-testid={`candidate-portal__preonboarding-sign-button-${doc.id}`}
                                size="small"
                                onClick={() => {
                                  setDocWorkflowDoc(doc);
                                  setDocWorkflowStep(0);
                                  setDocAcknowledged(false);
                                  setDocWorkflowCompleted(false);
                                  setDocWorkflowSubmitting(false);
                                }}
                                sx={{ color: 'var(--text-secondary-main)' }}
                              >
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
                                    mask: `url("${SignOffBorderFilledUrl}") no-repeat center`,
                                    maskSize: 'contain',
                                    WebkitMask: `url("${SignOffBorderFilledUrl}") no-repeat center`,
                                    WebkitMaskSize: 'contain',
                                  }}
                                />
                              </IconButton>
                            </Tooltip>
                          )}
                          <Tooltip arrow title="Preview">
                            <IconButton
                              data-testid={`candidate-portal__preonboarding-preview-button-${doc.id}`}
                              size="small"
                              onClick={() => handlePreviewPreonboardingDoc(doc)}
                              sx={{ color: 'var(--text-success-main)' }}
                            >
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
                                  mask: `url("${PreviewBorderFilledUrl}") no-repeat center`,
                                  maskSize: 'contain',
                                  WebkitMask: `url("${PreviewBorderFilledUrl}") no-repeat center`,
                                  WebkitMaskSize: 'contain',
                                }}
                              />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Paper>
        </Box>

        <Paper data-testid="candidate-portal__offers-ava-card" sx={{
          padding: 'var(--spacing-4)',
          borderRadius: 'var(--border-radius-8)',
          border: 'var(--stroke-1) solid var(--border-secondary-soft)',
          backgroundColor: 'var(--background-info-subtle)',
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--spacing-4)',
        }}>
          <Box component="img" src="/ava-avatar.png" alt="Ava AI" sx={{ width: "var(--spacing-24)", height: "var(--spacing-24)", borderRadius: 'var(--border-radius-pill)', objectFit: 'cover' }} />
          <Box sx={{ flex: 1 }}>
            <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)' }}>
              Questions about your offer?
            </Typography>
            <Typography className="font-style-5" sx={{ color: 'var(--text-neutral-main)' }}>
              Ava can help explain compensation details, benefits, or next steps after signing.
            </Typography>
          </Box>
          {/* canonical-button-exception: "Ask Ava" assistant CTA uses outlined blue accent (blue-400/700) tied to Ava brand, not the neutral secondary tokens */}
          <IqorSecondaryButton className="font-style-5"
            data-testid="candidate-portal__offers-ask-ava-button"
            size="small"
            onClick={() => openAvaWith('Can you explain my offer details?')}
            startIcon={<Box component="img" src="/ava-avatar.png" alt="" sx={{ width: "var(--spacing-14)", height: "var(--spacing-14)", borderRadius: 'var(--border-radius-pill)' }} />}
            sx={{
              border: 'var(--stroke-1) solid var(--border-secondary-soft)',
              color: 'var(--text-secondary-hard)',
              '&:hover': { borderColor: 'var(--background-secondary-main)', backgroundColor: 'rgba(from var(--background-info-main) r g b / 0.04)' },
            }}
          >
            Ask Ava
          </IqorSecondaryButton>
        </Paper>
      </Box>
    );
  };

  const renderDocuments = () => {
    const stats = {
      uploaded: documents.filter(d => d.status === 'Uploaded').length,
      validated: documents.filter(d => d.status === 'Validated').length,
      pending: documents.filter(d => d.status === 'Pending').length,
      total: documents.length,
    };

    return (
      <Box data-testid="candidate-portal__documents-page" sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 'var(--spacing-4)', md: 'var(--spacing-8)' } }}>
        {renderHeader()}
        
        {/* Document Statistics */}
        <Box data-testid="candidate-portal__documents-stats" sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }, gap: { xs: 'var(--spacing-4)', md: 'var(--spacing-4)' } }}>
          <Card data-testid="candidate-portal__documents-stat-uploaded" sx={{ borderRadius: 'var(--border-radius-12)', border: 'var(--stroke-2) solid var(--border-secondary-soft)', backgroundColor: 'var(--background-info-subtle)', boxShadow: 'var(--shadow-1)' }}>
            <CardContent>
              <Typography className="font-style-8" sx={{ color: 'var(--text-secondary-hard)', marginBottom: 'var(--spacing-2)'}}>Uploaded</Typography>
              <Typography className="font-style-16" sx={{ color: 'var(--text-secondary-main)' }}>
                {stats.uploaded}
              </Typography>
            </CardContent>
          </Card>
          <Card data-testid="candidate-portal__documents-stat-validated" sx={{ borderRadius: 'var(--border-radius-12)', border: 'var(--stroke-2) solid var(--border-success-soft)', backgroundColor: 'var(--background-success-subtle)', boxShadow: 'var(--shadow-1)' }}>
            <CardContent>
              <Typography className="font-style-8" sx={{ color: 'var(--text-success-hard)', marginBottom: 'var(--spacing-2)'}}>Validated</Typography>
              <Typography className="font-style-16" sx={{ color: 'var(--text-success-main)' }}>
                {stats.validated}
              </Typography>
            </CardContent>
          </Card>
          <Card data-testid="candidate-portal__documents-stat-pending" sx={{ borderRadius: 'var(--border-radius-12)', border: 'var(--stroke-2) solid var(--border-disabled)', backgroundColor: 'var(--background-neutral-subtle)', boxShadow: 'var(--shadow-1)' }}>
            <CardContent>
              <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)', marginBottom: 'var(--spacing-2)'}}>Pending</Typography>
              <Typography className="font-style-16" sx={{ color: 'var(--text-neutral-main)' }}>
                {stats.pending}
              </Typography>
            </CardContent>
          </Card>
          <Card data-testid="candidate-portal__documents-stat-total" sx={{ borderRadius: 'var(--border-radius-12)', border: 'var(--stroke-2) solid var(--background-primary-soft)', backgroundColor: 'var(--background-primary-subtle)', boxShadow: 'var(--shadow-1)' }}>
            <CardContent>
              <Typography className="font-style-8" sx={{ color: 'var(--text-primary-hard)', marginBottom: 'var(--spacing-2)'}}>Total</Typography>
              <Typography className="font-style-16" sx={{ color: 'var(--text-primary-main)' }}>
                {stats.total}
              </Typography>
            </CardContent>
          </Card>
        </Box>

        {/* Progress Bar */}
        <Paper data-testid="candidate-portal__documents-progress" sx={{ 
          padding: { xs: 'var(--spacing-4)', md: 'var(--spacing-8)' }, 
          borderRadius: 'var(--border-radius-12)', 
          border: `var(--stroke-2) solid ${(documents.filter(d => d.status !== 'Pending').length / documents.length) * 100 === 100 ? 'var(--text-success-soft)' : 'var(--border-secondary-soft)'}`,
          backgroundColor: (documents.filter(d => d.status !== 'Pending').length / documents.length) * 100 === 100 ? 'var(--background-success-subtle)' : 'var(--background-info-subtle)',
          boxShadow: 'var(--shadow-2)'
        }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-4)' }}>
            <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)' }}>
              Overall Progress
            </Typography>
            <Chip className="font-style-8" 
              label={`${Math.round((documents.filter(d => d.status !== 'Pending').length / documents.length) * 100)}%`}
              sx={{ 
                backgroundColor: (documents.filter(d => d.status !== 'Pending').length / documents.length) * 100 === 100 ? 'var(--background-success-main)' : 'var(--background-secondary-main)',
                color: 'var(--text-softer)'}}
            />
          </Box>
          <LinearProgress
            variant="determinate"
            value={documents.length > 0 ? (documents.filter(d => d.status !== 'Pending').length / documents.length) * 100 : 0}
            sx={{
              height: 'var(--spacing-4)',
              borderRadius: 'var(--border-radius-full)',
              backgroundColor: 'var(--background-neutral-soft)',
              '& .MuiLinearProgress-bar': {
                backgroundColor: (documents.filter(d => d.status !== 'Pending').length / documents.length) * 100 === 100 ? 'var(--background-success-main)' : 'var(--background-secondary-main)',
                borderRadius: 'var(--border-radius-full)',
              },
            }}
          />
          <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)', marginTop: 'var(--spacing-4)'}}>
            {documents.filter(d => d.status !== 'Pending').length} of {documents.length} documents completed
          </Typography>
        </Paper>

        {/* All Documents List */}
        <Box>
          <Typography className="font-style-14" sx={{ color: 'var(--text-primary-main)', marginBottom: 'var(--spacing-4)' }}>
            All Documents
          </Typography>
          {documents.length === 0 ? (
            <Paper sx={{ padding: 'var(--spacing-8)', borderRadius: 'var(--border-radius-12)', border: 'var(--stroke-1) solid var(--background-neutral-soft)', backgroundColor: 'var(--background-paper-main)' }}>
              <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)', fontStyle: 'italic' }}>
                No documents available
              </Typography>
            </Paper>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-4)' }}>
              {documents.map((doc) => {
                const getStatusChipColor = (status: string) => {
                  switch (status) {
                    case 'Uploaded': return 'var(--background-secondary-hard)';
                    case 'Validated': return 'var(--text-success-hard)';
                    case 'Verified': return 'var(--text-extended-violet-hard)';
                    case 'Rejected': return 'var(--text-error-hard)';
                    case 'Pending': return 'var(--text-extended-orange-hard)';
                    default: return 'var(--text-extended-orange-hard)';
                  }
                };
                const chipColor = getStatusChipColor(doc.status);
                
                const isHighlighted = highlightedDocId === doc.id;
                return (
                  <Paper 
                    key={doc.id}
                    data-testid={`candidate-portal__document-row-${doc.id}`}
                    sx={{ 
                      padding: 'var(--spacing-4)', 
                      borderRadius: 'var(--border-radius-12)', 
                      border: isHighlighted ? 'var(--stroke-2) solid var(--border-secondary-main)' : 'var(--stroke-1) solid var(--border-neutral-soft)',
                      backgroundColor: isHighlighted ? 'var(--background-info-subtle)' : 'var(--background-paper-main)',
                      boxShadow: isHighlighted ? '0 0 0 var(--stroke-3) rgba(from var(--background-info-main) r g b / 0.2)' : 'var(--shadow-1)',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      '&:hover': {
                        boxShadow: 'var(--shadow-2)',
                        transform: 'translateY(-2px)',
                        transition: 'all 0.2s ease-in-out'
                      }
                    }}
                  >
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <Box sx={{ flex: 1 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)', marginBottom: 'var(--spacing-2)' }}>
                          <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)' }}>
                            {doc.name}
                          </Typography>
                          <Chip className="font-style-8" 
                            label={doc.status}
                            size="small"
                            sx={{ 
                              height: 'var(--spacing-24)', borderRadius: 'var(--border-radius-pill)',
                              backgroundColor: chipColor,
                              color: 'var(--text-softer)'}}
                          />
                          {doc.mandatory && (
                            <Chip className="font-style-8" 
                              label="Required"
                              size="small"
                              sx={{ 
                                height: 'var(--spacing-24)', borderRadius: 'var(--border-radius-pill)',
                                backgroundColor: 'var(--background-error-main)',
                                color: 'var(--text-softer)'}}
                            />
                          )}
                        </Box>
                        {doc.fileName && (
                          <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>
                            <strong>File:</strong> {doc.fileName} • <strong>Uploaded:</strong> {doc.uploadedDate}
                          </Typography>
                        )}
                      </Box>
                      <Box sx={{ display: 'flex', gap: 'var(--spacing-2)', marginLeft: 'var(--spacing-4)' }}>
                        <Tooltip arrow title="Upload">
                          <IconButton
                            data-testid={`candidate-portal__document-upload-button-${doc.id}`}
                            size="small"
                            onClick={() => handleUploadClick(doc)}
                            sx={{ 
                              backgroundColor: 'var(--background-paper-main)',
                              border: 'var(--stroke-1) solid var(--border-disabled)',
                              color: 'var(--text-secondary-main)',
                              '&:hover': { 
                                backgroundColor: 'var(--background-info-subtle)',
                                borderColor: 'var(--background-secondary-main)'
                              }
                            }}
                          >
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
                                mask: `url("${UploadBorderFilledUrl}") no-repeat center`,
                                maskSize: 'contain',
                                WebkitMask: `url("${UploadBorderFilledUrl}") no-repeat center`,
                                WebkitMaskSize: 'contain',
                              }}
                            />
                          </IconButton>
                        </Tooltip>
                        <Tooltip arrow title="Download">
                          <IconButton
                            data-testid={`candidate-portal__document-download-button-${doc.id}`}
                            size="small"
                            disabled={!doc.fileName}
                            sx={{ 
                              backgroundColor: 'var(--background-paper-main)',
                              border: 'var(--stroke-1) solid var(--border-disabled)',
                              color: doc.fileName ? 'var(--text-success-main)' : 'var(--text-neutral-soft)',
                              '&:hover': { 
                                backgroundColor: doc.fileName ? 'var(--background-success-subtle)' : 'var(--background-paper-main)',
                                borderColor: doc.fileName ? 'var(--background-success-main)' : 'var(--border-disabled)'
                              }
                            }}
                          >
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
                                mask: `url("${DownloadBorderFilledUrl}") no-repeat center`,
                                maskSize: 'contain',
                                WebkitMask: `url("${DownloadBorderFilledUrl}") no-repeat center`,
                                WebkitMaskSize: 'contain',
                              }}
                            />
                          </IconButton>
                        </Tooltip>
                        <Tooltip arrow title="View">
                          <IconButton
                            data-testid={`candidate-portal__document-view-button-${doc.id}`}
                            size="small"
                            disabled={!doc.fileName}
                            sx={{ 
                              backgroundColor: 'var(--background-paper-main)',
                              border: 'var(--stroke-1) solid var(--border-disabled)',
                              color: doc.fileName ? 'var(--text-neutral-hard)' : 'var(--text-neutral-soft)',
                              '&:hover': { 
                                backgroundColor: doc.fileName ? 'var(--background-neutral-soft)' : 'var(--background-paper-main)',
                                borderColor: doc.fileName ? 'var(--text-neutral-main)' : 'var(--border-disabled)'
                              }
                            }}
                          >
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
                                mask: `url("${SearchBorderFilledUrl}") no-repeat center`,
                                maskSize: 'contain',
                                WebkitMask: `url("${SearchBorderFilledUrl}") no-repeat center`,
                                WebkitMaskSize: 'contain',
                              }}
                            />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </Box>
                  </Paper>
                );
              })}
            </Box>
          )}
        </Box>
      </Box>
    );
  };

  const renderCommunications = () => {
    const getCommunicationTypeStyle = (subject: string) => {
      if (subject.includes('considered')) {
        return { bg: 'var(--background-info-soft)', color: 'var(--text-secondary-hard)', label: 'Application' };
      }
      if (subject.includes('Document')) {
        return { bg: 'var(--background-extended-orange-soft)', color: 'var(--text-extended-orange-hard)', label: 'Document Request' };
      }
      if (subject.includes('Verbal Offer') && subject.includes('Sent')) {
        return { bg: 'var(--background-success-soft)', color: 'var(--text-success-hard)', label: 'Verbal Offer' };
      }
      if (subject.includes('Accepted')) {
        return { bg: 'var(--background-extended-violet-soft)', color: 'var(--text-extended-violet-hard)', label: 'Offer Response' };
      }
      return { bg: 'var(--text-neutral-soft)', color: 'var(--text-primary-main)', label: 'System' };
    };

    return (
      <Box data-testid="candidate-portal__communications-page" sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 'var(--spacing-4)', md: 'var(--spacing-8)' } }}>
        <Typography className="font-style-14" sx={{ color: 'var(--text-primary-main)' }}>
          Communication History
        </Typography>
        
        {/* Communication List */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 'var(--spacing-4)', md: 'var(--spacing-4)' } }}>
          {communications.map((comm) => {
            const typeStyle = getCommunicationTypeStyle(comm.subject);
            const commDate = new Date(comm.sentDate);
            const formattedDate = commDate.toLocaleDateString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' });
            
            return (
              <Box 
                key={comm.id}
                data-testid={`candidate-portal__communication-row-${comm.id}`}
                sx={{ 
                  display: 'flex',
                  gap: 'var(--spacing-4)',
                  paddingY: 'var(--spacing-4)',
                  paddingX: 'var(--spacing-4)',
                  borderRadius: 'var(--border-radius-8)',
                  backgroundColor: 'var(--background-paper-main)',
                  border: 'var(--stroke-1) solid var(--border-neutral-soft)',
                  alignItems: 'center',
                  '&:hover': {
                    backgroundColor: 'var(--background-neutral-subtle)',
                    boxShadow: 'var(--shadow-1)'
                  }
                }}
              >
                {/* Email Icon */}
                <Box sx={{ 
                  width: "var(--spacing-40)", 
                  height: "var(--spacing-40)", 
                  borderRadius: 'var(--border-radius-8)', 
                  backgroundColor: 'var(--background-info-soft)', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  flexShrink: 0,
                  color: 'var(--text-secondary-main)'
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
                      backgroundColor: 'currentColor',
                      mask: `url("${EmailFilledUrl}") no-repeat center`,
                      maskSize: 'contain',
                      WebkitMask: `url("${EmailFilledUrl}") no-repeat center`,
                      WebkitMaskSize: 'contain',
                    }}
                  />
                </Box>

                {/* Content */}
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)', marginBottom: 'var(--spacing-2)' }}>
                    <Chip className="font-style-8"
                      label={typeStyle.label}
                      sx={{
                        backgroundColor: typeStyle.bg,
                        color: typeStyle.color,
                        height: "var(--spacing-24)",
                        borderRadius: 'var(--border-radius-pill)',
                      }}
                    />
                  </Box>
                  <Typography className="font-style-10" sx={{ 
                    color: 'var(--text-primary-main)',
                    marginBottom: 'var(--spacing-2)'
                  }}>
                    {comm.subject}
                  </Typography>
                  <Typography className="font-style-7" sx={{ 
                    color: 'var(--text-neutral-main)',
                    marginBottom: 'var(--spacing-2)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                  }}>
                    {comm.message.replace(/\n/g, ' ')}
                  </Typography>
                  <Typography className="font-style-5" sx={{ 
                    color: 'var(--text-neutral-main)'
                  }}>
                    {formattedDate}
                  </Typography>
                </Box>

                {/* Action Button */}
                <Box sx={{ flexShrink: 0 }}>
                  {/* canonical-button-exception: communications "View Email" CTA uses blue-600/700 accent rather than canonical primary hard token */}
                  <IqorPrimaryButton className="font-style-8"
                    data-testid={`candidate-portal__communication-view-button-${comm.id}`}
                    onClick={() => handleViewEmail(comm)}
                    sx={{
                      backgroundColor: 'var(--background-secondary-main)',
                      color: 'var(--text-softer)',
                      height: "var(--spacing-32)",
                      paddingX: 'var(--spacing-4)',
                      borderRadius: 'var(--border-radius-8)',
                      '&:hover': {
                        backgroundColor: 'var(--background-secondary-hard)',
                        boxShadow: 'var(--shadow-1)'
                      },
                    }}
                  >
                    View Email
                  </IqorPrimaryButton>
                </Box>
              </Box>
            );
          })}
        </Box>
      </Box>
    );
  };

  const handleUpdateSuccess = () => {
    window.location.reload();
  };

  const renderContent = () => {
    if (showPersonalInfo) {
      return <PersonalInformation candidate={candidate} onUpdate={handleUpdateSuccess} />;
    }
    
    if (showChangePassword) {
      return <ChangePassword onClose={() => setShowChangePassword(false)} />;
    }

    switch (selectedItem) {
      case 'dashboard':
        return renderDashboard();
      case 'pre-onboarding':
        return <PreOnboarding candidate={candidate} onUpdate={handleUpdateSuccess} />;
      case 'offers':
        return renderOffers();
      case 'documents':
        return renderDocuments();
      case 'communication':
        return renderCommunications();
      default:
        return renderDashboard();
    }
  };

  return (
    <Box data-testid="candidate-portal__root" sx={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <Box data-testid="candidate-portal__sidenav-wrapper" sx={{ position: 'relative', display: 'flex', flexDirection: 'column', height: '100%' }}>
        <SideNav
          selectedItem={selectedItem}
          onItemClick={handleItemClick}
          collapsed={sideNavCollapsed}
          onToggleCollapse={handleToggleCollapse}
          menuItems={candidateMenuItemsBase.map(item => {
            if (item.id === 'pre-onboarding') return { ...item, badge: preonboardingDocs.filter(d => d.status !== 'Signed').length || undefined };
            if (item.id === 'offers') return { ...item, badge: offers.filter(o => o.status === 'pending' || o.status === 'sent').length || undefined };
            if (item.id === 'documents') return { ...item, badge: documents.filter(d => d.status === 'Pending').length || undefined };
            return item;
          })}
        />
        <Box
          data-testid="candidate-portal__ava-chat-trigger"
          onClick={() => openAvaWith('Hi Ava, I need help!')}
          sx={{
            position: 'fixed',
            bottom: "var(--spacing-16)",
            left: sideNavCollapsed ? 'var(--spacing-8)' : 'var(--spacing-16)',
            width: sideNavCollapsed ? 'var(--spacing-48)' : 'var(--spacing-256)',
            cursor: 'pointer',
            backgroundColor: 'var(--background-extended-violet-subtle)',
            border: 'var(--stroke-1) solid var(--background-extended-violet-soft)',
            borderRadius: 'var(--border-radius-12)',
            padding: sideNavCollapsed ? 'var(--spacing-12)' : 'var(--spacing-12) var(--spacing-16)',
            display: 'flex',
            alignItems: 'center',
            gap: "var(--spacing-10)",
            transition: 'all 0.3s cubic-bezier(0.4,0,0.2,1)',
            zIndex: 1300,
            boxShadow: 'var(--shadow-1)',
            '&:hover': { backgroundColor: 'var(--background-extended-violet-soft)' },
          }}
        >
          <Box sx={{ position: 'relative', flexShrink: 0 }}>
            <Box component="img" src="/ava-avatar.png" alt="Ava AI" sx={{ width: "var(--spacing-28)", height: "var(--spacing-28)", borderRadius: 'var(--border-radius-pill)', objectFit: 'cover' }} />
            <Box sx={{ position: 'absolute', bottom: -1, right: -1, width: "var(--spacing-8)", height: "var(--spacing-8)", borderRadius: 'var(--border-radius-pill)', backgroundColor: 'var(--background-success-main)', border: 'var(--stroke-2) solid var(--background-extended-violet-subtle)' }} />
          </Box>
          {!sideNavCollapsed && (
            <Box>
              <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)', lineHeight: 1.2 }}>Chat with Ava</Typography>
              <Typography className="font-style-3" sx={{ color: 'var(--text-neutral-main)', lineHeight: 1.2 }}>Your AI recruiting assistant is active</Typography>
            </Box>
          )}
        </Box>
      </Box>
      <Box data-testid="candidate-portal__main-area" sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {renderPortalHeader()}
        <MainContainer>
          {loading ? (
            <Box data-testid="candidate-portal__loading-state" sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
              <CircularProgress data-testid="candidate-portal__loading-spinner" />
            </Box>
          ) : docWorkflowDoc ? (
            <Box data-testid="candidate-portal__doc-workflow" sx={{ height: '100%', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--background-paper-subtle)' }}>
              <Box sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                px: "var(--spacing-24)",
                py: "var(--spacing-16)",
                backgroundColor: 'var(--background-paper-main)',
                borderBottom: 'var(--stroke-1) solid var(--border-neutral-soft)',
                minHeight: "var(--spacing-64)",
              }}>
                <IqorSecondaryButton className="font-style-10"
                  data-testid="candidate-portal__doc-workflow-back-button"
                  onClick={() => {
                    setDocWorkflowDoc(null);
                    setDocWorkflowStep(0);
                    setDocAcknowledged(false);
                    setDocWorkflowCompleted(false);
                  }}
                  startIcon={<Box
                    component="span"
                    sx={{
                      display: 'inline-block',
                      width: "var(--spacing-18)",
                      height: "var(--spacing-18)",
                      minWidth: "var(--spacing-18)",
                      minHeight: "var(--spacing-18)",
                      flexShrink: 0,
                      backgroundColor: 'currentColor',
                      mask: `url("${ArrowBackFilledUrl}") no-repeat center`,
                      maskSize: 'contain',
                      WebkitMask: `url("${ArrowBackFilledUrl}") no-repeat center`,
                      WebkitMaskSize: 'contain',
                    }}
                  />}
                  sx={{
                    height: "var(--spacing-40)",
                    color: 'var(--text-neutral-main)',
                    border: 'var(--stroke-1) solid var(--border-disabled)',
                    borderRadius: 'var(--border-radius-8)',
                    px: "var(--spacing-16)",
                    '&:hover': { backgroundColor: 'var(--background-paper-subtle)', borderColor: 'var(--text-disabled)' },
                  }}
                >
                  Back
                </IqorSecondaryButton>
                <Box sx={{ display: 'flex', gap: "var(--spacing-2)"}}>
                  {!docWorkflowCompleted && docWorkflowDoc.status !== 'Signed' && (
                    <IqorPrimaryButton
                      data-testid="candidate-portal__doc-workflow-sign-button"
                      onClick={() => setSignaturePadOpen(true)}
                      startIcon={<Box
                        component="span"
                        sx={{
                          display: 'inline-block',
                          width: "var(--spacing-18)",
                          height: "var(--spacing-18)",
                          minWidth: "var(--spacing-18)",
                          minHeight: "var(--spacing-18)",
                          flexShrink: 0,
                          backgroundColor: 'var(--background-paper-main)',
                          mask: `url("${CheckBorderFilledUrl}") no-repeat center`,
                          maskSize: 'contain',
                          WebkitMask: `url("${CheckBorderFilledUrl}") no-repeat center`,
                          WebkitMaskSize: 'contain',
                        }}
                      />}
                      sx={{
                        height: "var(--spacing-40)",
                        backgroundColor: 'var(--background-primary-hard)',
                        color: 'var(--text-softer)',
                        borderRadius: 'var(--border-radius-8)',
                        px: "var(--spacing-20)",
                        '&:hover': { backgroundColor: 'var(--action-primary-focused)' },
                      }}
                    >
                      Sign Letter
                    </IqorPrimaryButton>
                  )}
                </Box>
              </Box>

              <Box sx={{ flex: 1, overflow: 'auto', px: "var(--spacing-24)", py: "var(--spacing-24)"}}>
                {docWorkflowCompleted && (
                  <Alert
                    data-testid="candidate-portal__doc-workflow-success-alert"
                    severity="success"
                    sx={{
                      mb: "var(--spacing-24)",
                      borderRadius: 'var(--border-radius-8)',
                      backgroundColor: 'var(--background-success-soft)',
                      color: 'var(--text-success-hard)',
                      '& .MuiAlert-icon': { color: 'var(--text-success-hard)' },
                    }}
                  >
                    This letter was signed on {new Date().toLocaleDateString()} at{' '}
                    {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </Alert>
                )}

                {docWorkflowSubmitting && (
                  <Box data-testid="candidate-portal__doc-workflow-submitting-state" sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', py: "var(--spacing-80)"}}>
                    <CircularProgress data-testid="candidate-portal__doc-workflow-submitting-spinner" sx={{ color: 'var(--text-extended-teal-main)', mb: "var(--spacing-16)"}} />
                    <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>Processing your signature...</Typography>
                  </Box>
                )}

                {!docWorkflowSubmitting && (
                  <Paper
                    data-testid="candidate-portal__doc-workflow-content"
                    elevation={0}
                    sx={{
                      border: 'var(--stroke-1) solid var(--border-neutral-soft)',
                      borderRadius: 'var(--border-radius-12)',
                      boxShadow: 'var(--shadow-1)',
                      backgroundColor: 'var(--background-paper-main)',
                      overflow: 'hidden',
                    }}
                  >
                    <Box className="font-style-9" sx={{
                      p: "var(--spacing-32)",
                      mx: "var(--spacing-16)",
                      lineHeight: 1.7,
                      color: 'var(--text-neutral-main)',
                      whiteSpace: 'pre-wrap',
                    }}>
                      <Typography className="font-style-18" sx={{ color: 'var(--text-primary-main)', mb: "var(--spacing-24)" }}>
                        {docWorkflowDoc.name}
                      </Typography>
                      {PREONBOARDING_DOCUMENT_CONTENT[docWorkflowDoc.fileName] || 'Document content not available'}
                    </Box>
                  </Paper>
                )}
              </Box>
            </Box>
          ) : offerWorkflowOffer ? (
            <Box data-testid="candidate-portal__offer-workflow" sx={{ height: '100%', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--background-paper-subtle)' }}>
              <Box sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                px: "var(--spacing-24)",
                py: "var(--spacing-16)",
                backgroundColor: 'var(--background-paper-main)',
                borderBottom: 'var(--stroke-1) solid var(--border-neutral-soft)',
                minHeight: "var(--spacing-64)",
              }}>
                <IqorSecondaryButton className="font-style-10"
                  data-testid="candidate-portal__offer-workflow-back-button"
                  onClick={() => {
                    setOfferWorkflowOffer(null);
                    setOfferWorkflowStep(0);
                    setOfferAcknowledged(false);
                    setOfferWorkflowCompleted(false);
                  }}
                  startIcon={<Box
                    component="span"
                    sx={{
                      display: 'inline-block',
                      width: "var(--spacing-18)",
                      height: "var(--spacing-18)",
                      minWidth: "var(--spacing-18)",
                      minHeight: "var(--spacing-18)",
                      flexShrink: 0,
                      backgroundColor: 'currentColor',
                      mask: `url("${ArrowBackFilledUrl}") no-repeat center`,
                      maskSize: 'contain',
                      WebkitMask: `url("${ArrowBackFilledUrl}") no-repeat center`,
                      WebkitMaskSize: 'contain',
                    }}
                  />}
                  sx={{
                    height: "var(--spacing-40)",
                    color: 'var(--text-neutral-main)',
                    border: 'var(--stroke-1) solid var(--border-disabled)',
                    borderRadius: 'var(--border-radius-8)',
                    px: "var(--spacing-16)",
                    '&:hover': { backgroundColor: 'var(--background-paper-subtle)', borderColor: 'var(--text-disabled)' },
                  }}
                >
                  Back
                </IqorSecondaryButton>
                <Box sx={{ display: 'flex', gap: "var(--spacing-2)"}}>
                  {!offerWorkflowCompleted && offerWorkflowOffer.status !== 'accepted' && (
                    <IqorPrimaryButton
                      data-testid="candidate-portal__offer-workflow-sign-button"
                      onClick={() => setOfferSignaturePadOpen(true)}
                      startIcon={<Box
                        component="span"
                        sx={{
                          display: 'inline-block',
                          width: "var(--spacing-18)",
                          height: "var(--spacing-18)",
                          minWidth: "var(--spacing-18)",
                          minHeight: "var(--spacing-18)",
                          flexShrink: 0,
                          backgroundColor: 'var(--background-paper-main)',
                          mask: `url("${CheckBorderFilledUrl}") no-repeat center`,
                          maskSize: 'contain',
                          WebkitMask: `url("${CheckBorderFilledUrl}") no-repeat center`,
                          WebkitMaskSize: 'contain',
                        }}
                      />}
                      sx={{
                        height: "var(--spacing-40)",
                        backgroundColor: 'var(--background-primary-hard)',
                        color: 'var(--text-softer)',
                        borderRadius: 'var(--border-radius-8)',
                        px: "var(--spacing-20)",
                        '&:hover': { backgroundColor: 'var(--action-primary-focused)' },
                      }}
                    >
                      Sign Letter
                    </IqorPrimaryButton>
                  )}
                </Box>
              </Box>

              <Box sx={{ flex: 1, overflow: 'auto', px: "var(--spacing-24)", py: "var(--spacing-24)"}}>
                {offerWorkflowCompleted && (
                  <Alert
                    data-testid="candidate-portal__offer-workflow-success-alert"
                    severity="success"
                    sx={{
                      mb: "var(--spacing-24)",
                      borderRadius: 'var(--border-radius-8)',
                      backgroundColor: 'var(--background-success-soft)',
                      color: 'var(--text-success-hard)',
                      '& .MuiAlert-icon': { color: 'var(--text-success-hard)' },
                    }}
                  >
                    This letter was signed on {new Date().toLocaleDateString()} at{' '}
                    {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </Alert>
                )}

                {offerWorkflowSubmitting && (
                  <Box data-testid="candidate-portal__offer-workflow-submitting-state" sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', py: "var(--spacing-80)"}}>
                    <CircularProgress data-testid="candidate-portal__offer-workflow-submitting-spinner" sx={{ color: 'var(--text-extended-teal-main)', mb: "var(--spacing-16)"}} />
                    <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>Processing your signature...</Typography>
                  </Box>
                )}

                {!offerWorkflowSubmitting && (
                  <Paper
                    data-testid="candidate-portal__offer-workflow-content"
                    elevation={0}
                    sx={{
                      border: 'var(--stroke-1) solid var(--border-neutral-soft)',
                      borderRadius: 'var(--border-radius-12)',
                      boxShadow: 'var(--shadow-1)',
                      backgroundColor: 'var(--background-paper-main)',
                      overflow: 'hidden',
                    }}
                  >
                    <Box sx={{ p: "var(--spacing-32)", mx: "var(--spacing-16)"}}>
                      {offerWorkflowOffer.htmlContent ? (
                        <div dangerouslySetInnerHTML={{ __html: offerWorkflowOffer.htmlContent }} />
                      ) : (
                        renderOfferContent(offerWorkflowOffer)
                      )}
                    </Box>
                  </Paper>
                )}
              </Box>
            </Box>
          ) : (
            renderContent()
          )}
        </MainContainer>
      </Box>

      {/* User Menu */}
      <Menu
        data-testid="candidate-portal__user-menu"
        anchorEl={userMenuAnchor}
        open={Boolean(userMenuAnchor)}
        onClose={handleUserMenuClose}
        PaperProps={{
          sx: {
            marginTop: 'var(--spacing-2)',
            minWidth: "var(--spacing-192)",
            boxShadow: 'var(--shadow-3)',
            borderRadius: 'var(--border-radius-8)',
          }
        }}
      >
        <MenuItem className="font-style-7" 
          data-testid="candidate-portal__user-menu-personal-info"
          onClick={() => {
            setShowPersonalInfo(true);
            setShowChangePassword(false);
            setSelectedItem('');
            handleUserMenuClose();
          }}
          sx={{
            padding: 'var(--spacing-4) var(--spacing-4)',
          }}
        >
          <ListItemIcon>
            <Box
              component="span"
              sx={{
                display: 'inline-block',
                width: 'var(--spacing-16)',
                height: 'var(--spacing-16)',
                minWidth: 'var(--spacing-16)',
                minHeight: 'var(--spacing-16)',
                flexShrink: 0,
                backgroundColor: 'currentColor',
                mask: `url("${UserFilledUrl}") no-repeat center`,
                maskSize: 'contain',
                WebkitMask: `url("${UserFilledUrl}") no-repeat center`,
                WebkitMaskSize: 'contain',
              }}
            />
          </ListItemIcon>
          <ListItemText>Personal Information</ListItemText>
        </MenuItem>
        <MenuItem className="font-style-7" 
          data-testid="candidate-portal__user-menu-change-password"
          onClick={() => {
            setShowChangePassword(true);
            setShowPersonalInfo(false);
            setSelectedItem('');
            handleUserMenuClose();
          }}
          sx={{
            padding: 'var(--spacing-4) var(--spacing-4)',
          }}
        >
          <ListItemIcon>
            <Box
              component="span"
              sx={{
                display: 'inline-block',
                width: 'var(--spacing-16)',
                height: 'var(--spacing-16)',
                minWidth: 'var(--spacing-16)',
                minHeight: 'var(--spacing-16)',
                flexShrink: 0,
                backgroundColor: 'currentColor',
                mask: `url("${SettingsFilledUrl}") no-repeat center`,
                maskSize: 'contain',
                WebkitMask: `url("${SettingsFilledUrl}") no-repeat center`,
                WebkitMaskSize: 'contain',
              }}
            />
          </ListItemIcon>
          <ListItemText>Change Password</ListItemText>
        </MenuItem>
      </Menu>

      {/* Notifications Menu */}
      <Menu
        data-testid="candidate-portal__notifications-menu"
        anchorEl={notificationsAnchor}
        open={Boolean(notificationsAnchor)}
        onClose={handleNotificationsClose}
        PaperProps={{
          sx: {
            marginTop: 'var(--spacing-2)',
            minWidth: "var(--spacing-320)",
            maxWidth: "var(--spacing-384)",
            boxShadow: 'var(--shadow-3)',
            borderRadius: 'var(--border-radius-8)',
          }
        }}
      >
        {hasPreOnboardingNotification ? (
          <MenuItem
            data-testid="candidate-portal__notifications-menu-preonboarding"
            onClick={() => {
              setSelectedItem('pre-onboarding');
              setShowPersonalInfo(false);
              setShowChangePassword(false);
              handleNotificationsClose();
            }}
            sx={{
              padding: 'var(--spacing-4)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 'var(--spacing-2)',
              '&:hover': { backgroundColor: 'var(--background-info-subtle)' },
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)', width: '100%' }}>
              <Box
                sx={{
                  width: 'var(--spacing-2)',
                  height: 'var(--spacing-2)',
                  borderRadius: 'var(--border-radius-pill)',
                  backgroundColor: 'var(--background-error-main)',
                  flexShrink: 0,
                }}
              />
              <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)' }}>
                Pre-Onboarding Information Required
              </Typography>
            </Box>
            <Typography className="font-style-5" sx={{ color: 'var(--text-neutral-main)', marginLeft: 'var(--spacing-4)' }}>
              Please complete your pre-onboarding information to proceed with your application.
            </Typography>
          </MenuItem>
        ) : (
          <MenuItem data-testid="candidate-portal__notifications-menu-empty" disabled sx={{ padding: 'var(--spacing-4)', justifyContent: 'center' }}>
            <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)', fontStyle: 'italic' }}>
              No new notifications
            </Typography>
          </MenuItem>
        )}
      </Menu>

      <IqorModal
        data-testid="candidate-portal__withdraw-dialog"
        open={withdrawDialogOpen}
        onClose={() => setWithdrawDialogOpen(false)}
        maxWidth="xs"
        fullWidth
        title="Withdraw Application"
        actions={
          <>
            <IqorSecondaryButton data-testid="candidate-portal__withdraw-dialog-cancel-button" onClick={() => setWithdrawDialogOpen(false)}>Cancel</IqorSecondaryButton>
            <IqorDangerButton
              data-testid="candidate-portal__withdraw-dialog-confirm-button"
              onClick={() => { if (withdrawAppId) { setWithdrawnApps(prev => [...prev, withdrawAppId]); } setWithdrawDialogOpen(false); setWithdrawAppId(null); }}
            >
              Confirm Withdraw
            </IqorDangerButton>
          </>
        }
      >
        <Typography className="font-style-7" sx={{ color: 'var(--text-primary-soft)', lineHeight: 1.6 }}>
          Are you sure you want to withdraw your application for <strong>{withdrawAppId}</strong>? This action cannot be undone.
        </Typography>
      </IqorModal>

      {/* View Email Dialog */}
      <IqorModal
        data-testid="candidate-portal__view-email-dialog"
        open={viewEmailDialogOpen}
        onClose={() => setViewEmailDialogOpen(false)}
        maxWidth="md"
        fullWidth
        title="Email Details"
      >
        {selectedEmail && (
          <Box>
            <Typography className="font-style-12" sx={{ marginBottom: 'var(--spacing-2)' }}>
              {selectedEmail.subject}
            </Typography>
            <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)', marginBottom: 'var(--spacing-4)' }}>
              {new Date(selectedEmail.sentDate).toLocaleDateString()}
            </Typography>
            <Typography className="font-style-7">
              {selectedEmail.message}
            </Typography>
          </Box>
        )}
      </IqorModal>

      {/* Upload Document Dialog */}
      <IqorDialog data-testid="candidate-portal__upload-dialog" open={uploadDialogOpen} onClose={() => { setUploadDialogOpen(false); setUploadFiles([]); }} maxWidth="md" fullWidth
        PaperProps={{ sx: { maxHeight: '85vh' } }}>
        <IqorModalHeader
          title="Upload Documents"
          subtitle="Drag & drop files or click to browse. AI will auto-classify your documents."
          onClose={() => { setUploadDialogOpen(false); setUploadFiles([]); }}
          sx={{
            px: 'var(--spacing-24)',
            pt: 'var(--spacing-16)',
            pb: 'var(--spacing-8)',
            mb: 'var(--spacing-8)',
            borderBottom: 'var(--stroke-1) solid var(--border-neutral-soft)',
          }}
        />
        <DialogContent className="font-style-11" sx={{ p: 'var(--spacing-4) !important' }}>
          <input
            data-testid="candidate-portal__upload-dialog-file-input"
            type="file"
            ref={uploadInputRef}
            multiple
            accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
            style={{ display: 'none' }}
            onChange={(e) => { if (e.target.files) handleFilesSelected(e.target.files); e.target.value = ''; }}
          />
          <Box
            data-testid="candidate-portal__upload-dialog-dropzone"
            onClick={() => uploadInputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={(e) => { e.preventDefault(); setIsDragOver(false); if (e.dataTransfer.files) handleFilesSelected(e.dataTransfer.files); }}
            sx={{
              border: isDragOver ? 'var(--stroke-2) dashed var(--border-secondary-main)' : 'var(--stroke-2) dashed var(--border-disabled)',
              borderRadius: 'var(--border-radius-12)',
              padding: 'var(--spacing-8) var(--spacing-8)',
              textAlign: 'center',
              cursor: 'pointer',
              backgroundColor: isDragOver ? 'var(--background-info-subtle)' : 'var(--background-neutral-subtle)',
              transition: 'all 0.2s ease',
              mb: 'var(--spacing-4)',
              '&:hover': { borderColor: 'var(--background-secondary-main)', backgroundColor: 'var(--background-info-subtle)' },
            }}
          >
            <CloudUploadOutlinedIcon className="font-style-23" sx={{ color: isDragOver ? 'var(--icon-secondary-main)' : 'var(--icon-disabled)', mb: 'var(--spacing-2)' }} />
            <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-2)' }}>
              {isDragOver ? 'Drop files here' : 'Drag & drop files here'}
            </Typography>
            <Typography className="font-style-7" sx={{ color: 'var(--text-disabled)', mb: 'var(--spacing-4)' }}>
              or click to browse your computer
            </Typography>
            <Typography className="font-style-5" sx={{ color: 'var(--text-neutral-soft)' }}>
              Supported: PDF, JPG, PNG, DOC, DOCX
            </Typography>
          </Box>

          {uploadFiles.length > 0 && (
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)', mb: 'var(--spacing-4)' }}>
                <AiGradientIcon icon={AutoAwesomeIcon} className="font-style-11" testIdPrefix="candidate-portal__upload-ai-icon" />
                <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)' }}>
                  {uploadFiles.length} file{uploadFiles.length > 1 ? 's' : ''} selected
                </Typography>
                {uploadFiles.some(f => f.aiClassified) && (
                  <Chip className="font-style-8" label="AI Classified" size="small" sx={{ height: "var(--spacing-24)", borderRadius: 'var(--border-radius-pill)', backgroundColor: 'var(--background-extended-blue-subtle)', color: 'var(--text-extended-blue-main)' }} />
                )}
              </Box>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-4)' }}>
                {uploadFiles.map((entry, idx) => (
                  <Paper key={idx} data-testid={`candidate-portal__upload-dialog-file-${idx}`} elevation={0} sx={{
                    p: 'var(--spacing-4)',
                    border: entry.aiClassified ? 'var(--stroke-1) solid var(--border-success-soft)' : 'var(--stroke-1) solid var(--border-neutral-soft)',
                    borderRadius: 'var(--border-radius-8)',
                    backgroundColor: entry.aiClassified ? 'var(--background-success-subtle)' : 'var(--background-paper-main)',
                  }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
                      <InsertDriveFileOutlinedIcon className="font-style-17" sx={{ color: 'var(--icon-secondary-main)', flexShrink: 0 }} />
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {entry.file.name}
                        </Typography>
                        <Typography className="font-style-5" sx={{ color: 'var(--text-disabled)' }}>
                          {(entry.file.size / 1024).toFixed(1)} KB
                        </Typography>
                      </Box>
                      {entry.classifying ? (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                          <CircularProgress size={14} sx={{ color: 'var(--text-extended-blue-main)' }} />
                          <Typography className="font-style-5" sx={{ color: 'var(--text-extended-blue-main)', whiteSpace: 'nowrap' }}>Classifying...</Typography>
                        </Box>
                      ) : (
                        <FormControl size="small" sx={{ minWidth: "var(--spacing-192)"}}>
                          <Select className="font-style-5"
                            data-testid={`candidate-portal__upload-dialog-file-type-select-${idx}`}
                            value={entry.assignedDoc}
                            displayEmpty
                            onChange={(e) => {
                              setUploadFiles(prev => prev.map((f, i) => i === idx ? { ...f, assignedDoc: e.target.value, aiClassified: false } : f));
                            }}
                            sx={{ height: "var(--spacing-32)", '& .MuiSelect-select': { py: '4px' } }}
                          >
                            <MenuItem className="font-style-5" data-testid={`candidate-portal__upload-dialog-file-type-option-empty-${idx}`} value=""><em>Select document type...</em></MenuItem>
                            {documents.filter(d => d.status === 'Pending').map(d => (
                              <MenuItem className="font-style-5" key={d.id} data-testid={`candidate-portal__upload-dialog-file-type-option-${idx}-${d.id}`} value={d.name}>{d.name}</MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      )}
                      {entry.aiClassified && !entry.classifying && (
                        <Tooltip arrow title="AI auto-classified">
                          <CheckCircleIcon className="font-style-13" sx={{ color: 'var(--icon-success-main)', flexShrink: 0 }} />
                        </Tooltip>
                      )}
                      <IconButton data-testid={`candidate-portal__upload-dialog-file-delete-${idx}`} size="small" onClick={() => setUploadFiles(prev => prev.filter((_, i) => i !== idx))}
                        sx={{ color: 'var(--text-disabled)', '&:hover': { color: 'var(--text-error-main)' } }}>
                        <DeleteOutlineIcon className="font-style-13" />
                      </IconButton>
                    </Box>
                  </Paper>
                ))}
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 'var(--spacing-4)', py: 'var(--spacing-4)', borderTop: 'var(--stroke-1) solid var(--border-neutral-soft)', gap: 'var(--spacing-2)' }}>
          <IqorSecondaryButton data-testid="candidate-portal__upload-dialog-cancel-button" onClick={() => { setUploadDialogOpen(false); setUploadFiles([]); }}>
            Cancel
          </IqorSecondaryButton>
          <IqorPrimaryButton
            data-testid="candidate-portal__upload-dialog-submit-button"
            onClick={handleUploadDocument}
            disabled={uploadFiles.length === 0 || uploadFiles.every(f => !f.assignedDoc) || uploadFiles.some(f => f.classifying)}
            startIcon={<CloudUploadOutlinedIcon />}
          >
            Upload {uploadFiles.filter(f => f.assignedDoc).length > 0 ? `(${uploadFiles.filter(f => f.assignedDoc).length})` : ''}
          </IqorPrimaryButton>
        </DialogActions>
      </IqorDialog>



      {/* Offer Signature Pad */}
      <SignaturePadComponent
        open={offerSignaturePadOpen}
        onClose={() => {
          setOfferSignaturePadOpen(false);
          setOfferWorkflowStep(0);
        }}
        onSubmit={handleCompleteOfferSignature}
        employeeName={candidate.fullName || ''}
      />

      {/* Signature Pad for Document Acceptance */}
      <SignaturePadComponent
        open={signaturePadOpen}
        onClose={() => {
          setSignaturePadOpen(false);
          setDocWorkflowStep(0);
        }}
        onSubmit={async (signatureData: string, signerName: string) => {
          setSignaturePadOpen(false);
          setDocWorkflowSubmitting(true);
          try {
            const response = await fetch(`/api/candidates/${candidate.id}/documents/${docWorkflowDoc?.id}/sign`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                signatureData,
                signedBy: signerName,
              }),
            });
            if (response.ok) {
              const updated = await response.json();
              const signedDate = updated.signedDate ? new Date(updated.signedDate).toLocaleDateString() : new Date().toLocaleDateString();
              setPreonboardingDocs(prev => prev.map(d =>
                d.id === docWorkflowDoc?.id
                  ? { ...d, status: 'Signed', signedDate, signatureData }
                  : d
              ));
              setDocWorkflowCompleted(true);
            } else {
              console.error('Failed to sign document');
            }
          } catch (error) {
            console.error('Error signing document:', error);
          }
          setDocWorkflowSubmitting(false);
        }}
        employeeName={candidate.fullName || ''}
      />

      <PortalAssistant
        ref={avaRef}
        candidateFirstName={candidate.fullName?.split(' ')[0] || ''}
        documents={documents}
        onNavigate={handleAssistantNavigate}
      />
    </Box>
  );
}
