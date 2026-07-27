import { useState, useRef, useCallback, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Box,
  Chip,
  IconButton,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { IqorPrimaryButton, IqorSecondaryButton } from "@/components/iqorDialog";
import CloseIcon from "@mui/icons-material/Close";
import CheckIcon from "@mui/icons-material/Check";
import ArrowBackFilledUrl from '@/assets/icons/ArrowBackFilled.svg?url';
import CancelSmallFilledIcon from "@/assets/icons/CancelSmallFilled.svg";
import AttachFileBorderFilledIcon from "@/assets/icons/AttachFileBorderFilled.svg";
import MicrophoneFilledIcon from "@/assets/icons/MicrophoneFilled.svg";
import AttachFileBorderFilledUrl from '@/assets/icons/AttachFileBorderFilled.svg?url';
import EditBorderFilledUrl from '@/assets/icons/EditBorderFilled.svg?url';
import RequisitionAgentHourlyBorderFilledUrl from '@/assets/icons/RequisitionAgentHourlyBorderFilled.svg?url';
import RequisitionExemptSalariedBorderFilledUrl from '@/assets/icons/RequisitionExemptSalariedBorderFilled.svg?url';
import RequisitionContingentBorderFilledUrl from '@/assets/icons/RequisitionContingentBorderFilled.svg?url';
import RequisitionConfidentialBorderFilledUrl from '@/assets/icons/RequisitionConfidentialBorderFilled.svg?url';
import InfoBorderFilledUrl from '@/assets/icons/InfoRoundedBorderFilled.svg?url';

const iconMap: Record<string, string> = {
  AttachFileBorderFilled: AttachFileBorderFilledUrl,
  EditBorderFilled: EditBorderFilledUrl,
  RequisitionAgentHourlyBorderFilled: RequisitionAgentHourlyBorderFilledUrl,
  RequisitionExemptSalariedBorderFilled: RequisitionExemptSalariedBorderFilledUrl,
  RequisitionContingentBorderFilled: RequisitionContingentBorderFilledUrl,
  RequisitionConfidentialBorderFilled: RequisitionConfidentialBorderFilledUrl,
};


const MAX_FILES = 1;
const ACCEPTED_FILE_TYPES = ".pdf,.doc,.docx,.jpg,.jpeg,.png";

interface AttachedFile {
  file: File;
  id: string;
}

interface ParsedField {
  label: string;
  value: string;
}

interface AiResult {
  fields: ParsedField[];
  detectedType: string | null;
}

interface NewRequisitionPageProps {
  onBack: () => void;
  onSelectType?: (type: string, aiData?: Record<string, unknown>) => void;
}

const REQUISITION_TYPES = [
  {
    type: "Agent/Hourly",
    title: "Agent / Hourly",
    description:
      "For hourly-based positions such as call center agents, customer service, and operational roles.",
    icon: "RequisitionAgentHourlyBorderFilled",
    color: "var(--text-extended-teal-main)",
    bg: "var(--background-extended-teal-subtle)",
    solidBg: "var(--background-extended-teal-main)",
    borderHover: "var(--border-extended-teal-main)",
    promptPlaceholder:
      "Describe your idea and the AI can help you creating the requisition",
  },
  {
    type: "Exempt",
    title: "Exempt / Salaried",
    description:
      "For salaried exempt positions including management, professional, and administrative roles.",
    icon: "RequisitionExemptSalariedBorderFilled",
    color: "var(--text-extended-yellow-main)",
    bg: "var(--background-extended-yellow-subtle)",
    solidBg: "var(--background-extended-yellow-main)",
    borderHover: "var(--border-extended-yellow-main)",
    promptPlaceholder:
      "Describe your idea and the AI can help you creating the requisition",
  },
  {
    type: "Contingent Worker",
    title: "Contingent Worker",
    description:
      "For contract or contingent workforce positions with defined engagement terms.",
    icon: "RequisitionContingentBorderFilled",
    color: "var(--text-extended-violet-main)",
    bg: "var(--background-extended-violet-subtle)",
    solidBg: "var(--background-extended-violet-main)",
    borderHover: "var(--border-extended-violet-main)",
    promptPlaceholder:
      "Describe your idea and the AI can help you creating the requisition",
  },
  {
    type: "Confidential",
    title: "Confidential",
    description:
      "For confidential requisitions that will not be publicly posted. Candidates are manually assigned.",
    icon: "RequisitionConfidentialBorderFilled",
    color: "var(--text-extended-orange-main)",
    bg: "var(--background-extended-orange-subtle)",
    solidBg: "var(--background-extended-orange-main)",
    borderHover: "var(--border-extended-orange-main)",
    promptPlaceholder:
      "Describe your idea and the AI can help you creating the requisition",
  },
];

const EXAMPLE_PROMPTS: { label: string; prompt: string; type: string }[] = [
  {
    label: "Agent",
    type: "Agent/Hourly",
    prompt: [
      "Open 5 openings for a Customer Service Agent in Clark, Philippines. Agent/Hourly, Day Shift, English and Tagalog bilingual.",
      "Job Title: Customer Service Agent",
      "Location: Clark 01",
      "Hiring Manager: Robert Johnson",
      "Requisition Owner: Maria Rodriguez",
      "Vertical: Financial & Commercial Services",
      "Profit Center: Operations-CS",
      "Functional Area: OP01",
      "Functional Sub Area: OP01_0002",
      "Cost Center: Operations-CS",
      "Tier: Tier 2",
      "Employee Class: Employee",
      "Requisition Type: Attrition Replacement",
      "Target Hire Date: 2025-03-01",
      "Targeted Salary: 48000",
      "Trainer: Emily Davis",
      "Language: English and Tagalog - Bilingual",
      "Work in Office: Work in Office",
      "Hybrid: No",
      "Onsite at iQor: Yes",
      "BYOD: No",
      "Hiring Manager Team: Inside Sales Team B",
      "Recruiting Team: Recruiting Team 2",
      "Coordinator Team: Onboarding Specialists",
      "Competency Indicator: Customer Service Level 1",
    ].join("\n"),
  },
  {
    label: "Sr. Agent",
    type: "Agent/Hourly",
    prompt: [
      "Open 3 openings for a Sr. Agent in Fairview, Philippines. Agent/Hourly, Night Shift.",
      "Job Title: Sr. Agent",
      "Location: Fairview",
      "Hiring Manager: Michael Chen",
      "Requisition Owner: Grace Garay",
      "Vertical: Telcom Carriers",
      "Profit Center: Operations-Support",
      "Functional Area: OP01",
      "Functional Sub Area: OP01_0003",
      "Cost Center: Operations-Support",
      "Tier: Tier 2",
      "Employee Class: Employee",
      "Requisition Type: Growth- Ramp",
      "Target Hire Date: 2025-04-01",
      "Targeted Salary: 55000",
      "Trainer: David Park",
      "Language: English - Fluent",
      "Work in Office: Work in Office",
      "Hybrid: No",
      "Onsite at iQor: Yes",
      "BYOD: No",
      "Hiring Manager Team: Tech Support Team A",
      "Recruiting Team: Recruiting Team 1",
      "Coordinator Team: HR Coordinators",
      "Competency Indicator: Sr Agent Level 2",
    ].join("\n"),
  },
  {
    label: "Quality Analyst",
    type: "Exempt",
    prompt: [
      "Open 2 openings for a Quality Analyst. Exempt / Salaried, Day Shift.",
      "Job Title: Quality Analyst",
      "Location: Clark 01",
      "Hiring Manager: Robert Johnson",
      "Requisition Owner: Maria Rodriguez",
      "Vertical: Financial & Commercial Services",
      "Profit Center: Quality-Ops",
      "Functional Area: QA01",
      "Functional Sub Area: QA01_0001",
      "Cost Center: Quality-Ops",
      "Tier: Tier 1",
      "Employee Class: Employee",
      "Requisition Type: Growth- Ramp",
      "Target Hire Date: 2025-05-01",
      "Targeted Salary: 72000",
      "Trainer: Emily Davis",
      "Language: English - Fluent",
      "Work in Office: Work in Office",
      "Hybrid: No",
      "Onsite at iQor: Yes",
      "BYOD: No",
      "Hiring Manager Team: Quality Team A",
      "Recruiting Team: Recruiting Team 2",
      "Coordinator Team: HR Coordinators",
      "Competency Indicator: Quality Analyst Level 1",
    ].join("\n"),
  },
  {
    label: "Operations Manager",
    type: "Exempt",
    prompt: [
      "Open 1 opening for an Operations Manager. Exempt / Salaried, Day Shift.",
      "Job Title: Operations Manager",
      "Location: Fairview",
      "Hiring Manager: Michael Chen",
      "Requisition Owner: Grace Garay",
      "Vertical: Telcom Carriers",
      "Profit Center: Mgmt-Ops",
      "Functional Area: MG01",
      "Functional Sub Area: MG01_0001",
      "Cost Center: Mgmt-Ops",
      "Tier: Tier 3",
      "Employee Class: Employee",
      "Requisition Type: Attrition Replacement",
      "Target Hire Date: 2025-06-01",
      "Targeted Salary: 95000",
      "Trainer: David Park",
      "Language: English - Fluent",
      "Work in Office: Work in Office",
      "Hybrid: Yes",
      "Onsite at iQor: Yes",
      "BYOD: No",
      "Hiring Manager Team: Management Team A",
      "Recruiting Team: Recruiting Team 1",
      "Coordinator Team: Onboarding Specialists",
      "Competency Indicator: Operations Management Level 3",
    ].join("\n"),
  },
  {
    label: "Contract Agent",
    type: "Contingent Worker",
    prompt: [
      "Open 10 openings for a Contract Agent. Contingent Worker, Night Shift.",
      "Job Title: Contract Agent",
      "Location: Clark 01",
      "Hiring Manager: Robert Johnson",
      "Requisition Owner: Maria Rodriguez",
      "Vertical: Financial & Commercial Services",
      "Profit Center: Contingent-Ops",
      "Functional Area: OP01",
      "Functional Sub Area: OP01_0002",
      "Cost Center: Contingent-Ops",
      "Tier: Tier 1",
      "Employee Class: Contingent",
      "Requisition Type: Growth- Ramp",
      "Target Hire Date: 2025-04-15",
      "Targeted Salary: 42000",
      "Trainer: Emily Davis",
      "Language: English and Tagalog - Bilingual",
      "Work in Office: Work in Office",
      "Hybrid: No",
      "Onsite at iQor: Yes",
      "BYOD: No",
      "Hiring Manager Team: Inside Sales Team B",
      "Recruiting Team: Recruiting Team 2",
      "Coordinator Team: HR Coordinators",
      "Competency Indicator: Customer Service Level 1",
    ].join("\n"),
  },
  {
    label: "Sr. Agent",
    type: "Confidential",
    prompt: [
      "Open 2 openings for a Sr. Agent. Confidential requisition, Day Shift.",
      "Job Title: Sr. Agent",
      "Location: Fairview",
      "Hiring Manager: Michael Chen",
      "Requisition Owner: Grace Garay",
      "Vertical: Telcom Carriers",
      "Profit Center: Operations-Support",
      "Functional Area: OP01",
      "Functional Sub Area: OP01_0003",
      "Cost Center: Operations-Support",
      "Tier: Tier 2",
      "Employee Class: Employee",
      "Requisition Type: Attrition Replacement",
      "Target Hire Date: 2025-05-15",
      "Targeted Salary: 56000",
      "Trainer: David Park",
      "Language: English - Fluent",
      "Work in Office: Work in Office",
      "Hybrid: No",
      "Onsite at iQor: Yes",
      "BYOD: No",
      "Hiring Manager Team: Tech Support Team A",
      "Recruiting Team: Recruiting Team 1",
      "Coordinator Team: Onboarding Specialists",
      "Competency Indicator: Sr Agent Level 2",
    ].join("\n"),
  },
];

async function callAiParseRequisition(description: string): Promise<AiResult> {
  const response = await fetch("/api/ai/parse-requisition", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ description }),
  });

  const data = await response.json();

  if (data.error && (!data.fields || data.fields.length === 0)) {
    return { fields: [], detectedType: null };
  }

  return {
    fields: data.fields || [],
    detectedType: data.detectedType || null,
  };
}

export default function NewRequisitionPage({
  onBack,
  onSelectType,
}: NewRequisitionPageProps) {
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const selectedTypeRef = useRef<string | null>(null);
  useEffect(() => {
    selectedTypeRef.current = selectedType;
  }, [selectedType]);
  const [aiPrompt, setAiPrompt] = useState("");
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [attachedFiles, setAttachedFiles] = useState<AttachedFile[]>([]);

  const [isDictating, setIsDictating] = useState(false);
  const [audioLevels, setAudioLevels] = useState<number[]>(Array(32).fill(0));

  const [isAiProcessing, setIsAiProcessing] = useState(false);
  const [aiError, setAiError] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const preDictationTextRef = useRef<string>("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const selectedReqType = REQUISITION_TYPES.find(
    (r) => r.type === selectedType,
  );

  const handleCardClick = (type: string) => {
    if (type === 'Confidential') {
      onSelectType?.(type);
      return;
    }
    if (selectedType === type) {
      setSelectedType(null);
      return;
    }
    setSelectedType(type);
    setAiPrompt("");
    setAttachedFiles([]);

    setAiError(false);
    setTimeout(() => textareaRef.current?.focus(), 100);
  };

  const updateAudioLevels = useCallback(() => {
    if (!analyserRef.current) return;
    const barCount = 32;
    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteFrequencyData(dataArray);
    const step = Math.floor(dataArray.length / barCount);
    const levels: number[] = [];
    for (let i = 0; i < barCount; i++) {
      let sum = 0;
      for (let j = 0; j < step; j++) sum += dataArray[i * step + j];
      levels.push(sum / step / 255);
    }
    setAudioLevels(levels);
    animationFrameRef.current = requestAnimationFrame(updateAudioLevels);
  }, []);

  const stopDictation = useCallback(
    (applyText: boolean) => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
        recognitionRef.current = null;
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
      }
      analyserRef.current = null;
      setAudioLevels(Array(32).fill(0));
      if (!applyText) {
        setAiPrompt(preDictationTextRef.current);
      }
      preDictationTextRef.current = "";
      setIsDictating(false);
    },
    [],
  );

  const startDictation = useCallback(async () => {
    if (isDictating) return;
    const SR =
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).SpeechRecognition ||
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).webkitSpeechRecognition;
    if (!SR) {
      alert("Voice dictation is not supported in this browser. Please use Chrome or Edge.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const audioContext = new AudioContext();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.7;
      source.connect(analyser);
      audioContextRef.current = audioContext;
      analyserRef.current = analyser;

      const recognition = new SR();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";

      let finalTranscript = "";

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recognition.onresult = (event: any) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const t = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += t + " ";
          } else {
            interim += t;
          }
        }
        const currentTranscript = finalTranscript + interim;
        const base = preDictationTextRef.current;
        setAiPrompt(base ? base + " " + currentTranscript : currentTranscript);
      };

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recognition.onerror = (event: any) => {
        if (event.error !== "aborted" && event.error !== "no-speech") {
          stopDictation(false);
        }
      };

      recognition.onend = () => {};

      recognitionRef.current = recognition;
      preDictationTextRef.current = aiPrompt;
      recognition.start();
      setIsDictating(true);
      animationFrameRef.current = requestAnimationFrame(updateAudioLevels);
    } catch {
      alert("Microphone access is required for voice dictation. Please allow microphone access and try again.");
    }
  }, [isDictating, aiPrompt, updateAudioLevels, stopDictation]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) recognitionRef.current.stop();
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      if (audioContextRef.current) audioContextRef.current.close();
      if (mediaStreamRef.current) mediaStreamRef.current.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const remaining = MAX_FILES - attachedFiles.length;
    const newFiles: AttachedFile[] = Array.from(files)
      .slice(0, remaining)
      .map((file) => ({
        file,
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      }));
    setAttachedFiles((prev) => [...prev, ...newFiles]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSend = async () => {
    if (!selectedType || isAiProcessing) return;
    const prompt = aiPrompt.trim();
    if (!prompt && attachedFiles.length === 0) return;

    setIsAiProcessing(true);
    setAiError(false);


    const requestedType = selectedType;
    try {
      const description = prompt || attachedFiles.map((f) => f.file.name).join(", ");
      const result = await callAiParseRequisition(description);

      if (selectedTypeRef.current !== requestedType) {
        setIsAiProcessing(false);
        return;
      }

      if (result.fields.length === 0) {
        setAiError(true);
        setIsAiProcessing(false);
        return;
      }

      const navigationType = result.detectedType || requestedType;
      const aiData: Record<string, unknown> = {
        prompt,
        files: attachedFiles.map((f) => f.file),
        parsedFields: result.fields,
      };

      setIsAiProcessing(false);
      onSelectType?.(navigationType, aiData);
    } catch {
      setAiError(true);
      setIsAiProcessing(false);
    }
  };

  const handleClearAiResult = () => {

    setAiError(false);
    setAiPrompt("");
    setTimeout(() => textareaRef.current?.focus(), 100);
  };

  const handleBlankForm = () => {
    if (!selectedType) return;
    onSelectType?.(selectedType);
  };

  const handleChipClick = (preset: { label: string; prompt: string }) => {
    setAiPrompt(preset.prompt);

    setAiError(false);
    setTimeout(() => textareaRef.current?.focus(), 100);
  };

  const canSend = (aiPrompt.trim().length > 0 || attachedFiles.length > 0) && !isAiProcessing;

  return (
    <Box
      data-testid="new-requisition-page__root"
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        overflow: "hidden",
      }}
    >
    <Box
      data-testid="new-requisition-page__container"
      sx={{
        display: "flex",
        flexDirection: "column",
        flex: 1,
        overflow: "hidden",
        backgroundColor: "var(--background-paper-main)",
        borderRadius: "var(--border-radius-16)",
        position: "relative",
        "&::before": {
          content: '""',
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background:
            "linear-gradient(to top, color-mix(in srgb, var(--text-error-main) 8%, transparent) 0%, color-mix(in srgb, var(--text-error-main) 8%, transparent) 30%, color-mix(in srgb, var(--text-secondary-main) 8%, transparent) 70%, color-mix(in srgb, var(--text-secondary-main) 1%, transparent) 100%)",
          opacity: selectedType ? 1 : 0,
          transform: selectedType ? "scaleY(1)" : "scaleY(0)",
          transformOrigin: "bottom",
          transition: "opacity 0.6s ease, transform 0.6s ease",
          borderRadius: "inherit",
          pointerEvents: "none",
          zIndex: 0,
        },
        "& > *": {
          position: "relative",
          zIndex: 1,
        },
      }}
    >
      {/* ──── SHARED OUTER WRAPPER ──── */}
      <Box
        sx={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "flex-start",
          overflow: "auto",
        }}
      >
        <Box
          sx={{
            width: "100%",
            pt: "var(--spacing-24)",
            px: "var(--spacing-24)",
          }}
        >
          {/* Header row: back button (left) + export library button (right) */}
          <Box
            data-testid="new-requisition-page__header-row"
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
            }}
          >
            <Box
              data-testid="new-requisition-page__back-button"
              onClick={() => {
                if (selectedType) {
                  if (isDictating) stopDictation(false);
                  setSelectedType(null);
                  setAiPrompt("");
                  setAttachedFiles([]);
                  setAiError(false);
                  return;
                }
                onBack();
              }}
              sx={{
                display: "inline-flex",
                alignItems: "center",
                gap: "var(--spacing-8)",
                cursor: "pointer",
                color: "var(--text-primary-main)",
                "&:hover span.back-icon": { backgroundColor: "var(--text-primary-main)" },
                "&:hover .back-label": { color: "var(--text-primary-main)" },
              }}
            >
              <Box
                component="span"
                className="back-icon"
                sx={{
                  display: "inline-block",
                  width: "var(--spacing-24)",
                  height: "var(--spacing-24)",
                  minWidth: "var(--spacing-24)",
                  minHeight: "var(--spacing-24)",
                  flexShrink: 0,
                  backgroundColor: "var(--icon-neutral-main)",
                  mask: `url("${ArrowBackFilledUrl}") no-repeat center`,
                  maskSize: "contain",
                  WebkitMask: `url("${ArrowBackFilledUrl}") no-repeat center`,
                  WebkitMaskSize: "contain",
                  transition: "background-color 0.15s ease",
                }}
              />
              <Typography
                className="font-style-9 back-label"
                sx={{
                  color: "var(--text-neutral-main)",
                  transition: "color 0.15s ease",
                }}
              >
                Cancel
              </Typography>
            </Box>
          </Box>
        </Box>

        <Box
          sx={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            width: "100%",
            minHeight: 0,
          }}
        >
        <AnimatePresence mode="wait">
          {!selectedType ? (
            <motion.div
              key="picker"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
              style={{ width: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}
            >
              {/* Title + subtitle inside the cards container */}
              <Box
                data-testid="new-requisition-page__picker-heading"
                sx={{
                  width: "100%",
                  px: "var(--spacing-24)",
                  mb: "var(--spacing-32)",
                  textAlign: "center",
                }}
              >
                <Typography
                  className="font-style-24"
                  sx={{
                    background: "linear-gradient(90deg, var(--text-extended-blue-main) 0%, var(--text-extended-red-main) 100%)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    backgroundClip: "text",
                    lineHeight: 1.2,
                    mb: "var(--spacing-12)",
                  }}
                >
                  Create a New Requisition
                </Typography>
                <Typography
                  className="font-style-11"
                  sx={{ color: "var(--text-primary-soft)" }}
                >
                  Choose a requisition type below to get started — the AI Assistant will then help you quickly pre-fill the form.
                </Typography>
              </Box>
              <Box
                sx={{
                  display: "flex",
                  gap: "var(--spacing-20)",
                  justifyContent: "center",
                  flexWrap: "wrap",
                  width: "100%",
                  px: "var(--spacing-32)",
                }}
              >
                {REQUISITION_TYPES.map((reqType) => (
                  <Box
                    key={reqType.type}
                    data-testid={`new-requisition-page__type-card-${reqType.type.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                    onClick={() => handleCardClick(reqType.type)}
                    sx={{
                      flex: "1 1 0",
                      minWidth: 0,
                      cursor: "pointer",
                      borderRadius: "var(--border-radius-16)",
                      border: "var(--stroke-1) solid var(--border-primary-subtle)",
                      backgroundColor: "var(--background-paper-main)",
                      overflow: "hidden",
                      boxShadow: "var(--shadow-1)",
                      transition: "all 0.2s ease",
                      "&:hover": {
                        borderColor: reqType.borderHover,
                        boxShadow: "var(--shadow-3)",
                      },
                    }}
                  >
                    <Box
                      sx={{
                        backgroundColor: reqType.bg,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        py: "var(--spacing-40)",
                        px: "var(--spacing-24)",
                      }}
                    >
                      <Box
                        component="span"
                        sx={{
                          display: 'inline-block',
                          width: "var(--spacing-48)",
                          height: "var(--spacing-48)",
                          minWidth: "var(--spacing-48)",
                          minHeight: "var(--spacing-48)",
                          flexShrink: 0,
                          backgroundColor: reqType.color,
                          mask: `url("${iconMap[reqType.icon]}") no-repeat center`,
                          maskSize: 'contain',
                          WebkitMask: `url("${iconMap[reqType.icon]}") no-repeat center`,
                          WebkitMaskSize: 'contain',
                        }}
                      />
                    </Box>
                    <Box
                      sx={{
                        px: "var(--spacing-24)",
                        py: "var(--spacing-28)",
                        textAlign: "center",
                      }}
                    >
                      <Typography className="font-style-16"
                        sx={{
                          color: reqType.color,
                          mb: "var(--spacing-8)",
                          lineHeight: 1.3,
                        }}
                      >
                        {reqType.title}
                      </Typography>
                      <Typography className="font-style-9"
                        sx={{
                          color: "var(--text-primary-soft)",
                          lineHeight: 1.6,
                        }}
                      >
                        {reqType.description}
                      </Typography>
                    </Box>
                  </Box>
                ))}
              </Box>
            </motion.div>
          ) : selectedReqType ? (
            <motion.div
              key="ai-input"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
              style={{ width: "100%", flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", paddingLeft: "var(--spacing-24)", paddingRight: "var(--spacing-24)", paddingBottom: "var(--spacing-32)" }}
            >
          {/* Compact cards row */}
          <Box
            sx={{
              display: "flex",
              gap: "var(--spacing-12)",
              flexWrap: "wrap",
              width: "100%",
            }}
          >
            {REQUISITION_TYPES.map((reqType) => {
              const isSelected = reqType.type === selectedType;
              return (
                <Box
                  key={reqType.type}
                  data-testid={`new-requisition-page__compact-type-card-${reqType.type.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                  onClick={() => handleCardClick(reqType.type)}
                  sx={{
                    cursor: "pointer",
                    borderRadius: "var(--border-radius-12)",
                    border: isSelected
                      ? `var(--stroke-1) solid ${reqType.solidBg}`
                      : "var(--stroke-1) solid var(--border-primary-subtle)",
                    backgroundColor: isSelected
                      ? reqType.solidBg
                      : "var(--background-paper-main)",
                    overflow: "hidden",
                    boxShadow: isSelected ? "none" : "var(--shadow-1)",
                    transition: "all 0.2s ease",
                    minWidth: 0,
                    flex: "1 1 0",
                    "&:hover": isSelected
                      ? {}
                      : {
                          borderColor: reqType.borderHover,
                          boxShadow: "var(--shadow-3)",
                        },
                  }}
                >
                  {/* Icon area */}
                  <Box
                    sx={{
                      backgroundColor: isSelected
                        ? "rgba(from var(--text-softer) r g b / 0.15)"
                        : reqType.bg,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      py: "var(--spacing-28)",
                      px: "var(--spacing-24)",
                    }}
                  >
                    <Box
                      component="span"
                      sx={{
                        display: 'inline-block',
                        width: "var(--spacing-28)",
                        height: "var(--spacing-28)",
                        minWidth: "var(--spacing-28)",
                        minHeight: "var(--spacing-28)",
                        flexShrink: 0,
                        backgroundColor: isSelected ? 'var(--background-paper-main)' : reqType.color,
                        mask: `url("${iconMap[reqType.icon]}") no-repeat center`,
                        maskSize: 'contain',
                        WebkitMask: `url("${iconMap[reqType.icon]}") no-repeat center`,
                        WebkitMaskSize: 'contain',
                      }}
                    />
                  </Box>
                  {/* Title */}
                  <Box
                    sx={{
                      px: "var(--spacing-12)",
                      py: "var(--spacing-12)",
                      textAlign: "center",
                    }}
                  >
                    <Typography className="font-style-10"
                      sx={{
                        color: isSelected ? "var(--text-softer)" : reqType.color,
                        lineHeight: 1.3,
                      }}
                    >
                      {reqType.title}
                    </Typography>
                  </Box>
                </Box>
              );
            })}
          </Box>

          {/* Bottom section wrapper */}
          <Box sx={{ display: "flex", flexDirection: "column", gap: "var(--spacing-16)", mt: "var(--spacing-24)" }}>

          {/* Action buttons row */}
          <Box
            sx={{
              display: "flex",
              justifyContent: "flex-end",
              gap: "var(--spacing-12)",
            }}
          >
            {/* canonical-button-exception: outlined button with dynamic per-requisition-type accent
                color (selectedReqType.color/bg). Aligned to canonical tokens: pill border-radius-98,
                no uppercase, no shadow, font-style-11-equivalent typography. */}
            <IqorSecondaryButton
              data-testid="new-requisition-page__blank-form-button"
              onClick={handleBlankForm}
              startIcon={
                <Box
                  component="span"
                  sx={{
                    display: 'inline-block',
                    width: "var(--spacing-16)",
                    height: "var(--spacing-16)",
                    minWidth: "var(--spacing-16)",
                    minHeight: "var(--spacing-16)",
                    flexShrink: 0,
                    backgroundColor: selectedReqType.color,
                    mask: `url("${EditBorderFilledUrl}") no-repeat center`,
                    maskSize: 'contain',
                    WebkitMask: `url("${EditBorderFilledUrl}") no-repeat center`,
                    WebkitMaskSize: 'contain',
                  }}
                />
              }
              sx={{
                color: selectedReqType.color,
                border: 'var(--stroke-1) solid',
                borderColor: selectedReqType.color,
                "&:hover": {
                  backgroundColor: selectedReqType.bg,
                  border: 'var(--stroke-1) solid',
                  borderColor: selectedReqType.color,
                },
              }}
            >
              Blank Requisitions
            </IqorSecondaryButton>
          </Box>

          {/* AI Prompt input box */}
          <Box
            data-testid="new-requisition-page__ai-prompt-box"
            sx={{
              width: "100%",
              position: "relative",
              backgroundColor: "var(--background-paper-main)",
              borderRadius: "var(--border-radius-12)",
              border: "var(--stroke-2) solid transparent",
              backgroundImage:
                "linear-gradient(var(--background-paper-main), var(--background-paper-main)), linear-gradient(90deg, var(--background-error-main) 0%, var(--background-secondary-main) 100%)",
              backgroundOrigin: "border-box",
              backgroundClip: "padding-box, border-box",
              overflow: "hidden",
              transition: "box-shadow 0.2s ease",
              boxShadow: isInputFocused
                ? "0 0 0 3px color-mix(in srgb, var(--text-error-main) 25%, transparent), 0 0 12px color-mix(in srgb, var(--text-error-main) 20%, transparent), 0 0 24px color-mix(in srgb, var(--text-secondary-main) 20%, transparent), 0 0 36px color-mix(in srgb, var(--text-secondary-main) 10%, transparent)"
                : "var(--shadow-1)",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {/* Attached files */}
            {attachedFiles.length > 0 && (
              <Box
                sx={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "var(--spacing-8)",
                  px: "var(--spacing-20)",
                  pt: "var(--spacing-16)",
                  pb: "var(--spacing-4)",
                }}
              >
                {attachedFiles.map((af) => (
                  <Box
                    key={af.id}
                    data-testid={`new-requisition-page__attached-file-${af.id}`}
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: "var(--spacing-4)",
                      px: "var(--spacing-8)",
                      py: "var(--spacing-4)",
                      borderRadius: "var(--border-radius-pill)",
                      backgroundColor: selectedReqType.bg,
                      border: `var(--stroke-1) solid ${selectedReqType.borderHover}`,
                      maxWidth: "var(--spacing-224)",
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
                        backgroundColor: selectedReqType.color,
                        mask: `url("${AttachFileBorderFilledUrl}") no-repeat center`,
                        maskSize: 'contain',
                        WebkitMask: `url("${AttachFileBorderFilledUrl}") no-repeat center`,
                        WebkitMaskSize: 'contain',
                      }}
                    />
                    <Typography className="font-style-7"
                      sx={{
                        color: selectedReqType.color,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        maxWidth: "var(--spacing-160)",
                      }}
                    >
                      {af.file.name}
                    </Typography>
                    <Box
                      component="img"
                      data-testid={`new-requisition-page__remove-attached-file-${af.id}`}
                      src={CancelSmallFilledIcon}
                      onClick={() =>
                        setAttachedFiles((prev) =>
                          prev.filter((f) => f.id !== af.id),
                        )
                      }
                      sx={{
                        width: "var(--spacing-14)",
                        height: "var(--spacing-14)",
                        cursor: "pointer",
                        opacity: 0.6,
                        flexShrink: 0,
                        "&:hover": { opacity: 1 },
                      }}
                    />
                  </Box>
                ))}
              </Box>
            )}

            {/* Textarea */}
            <Box
              sx={{
                display: "flex",
                alignItems: "flex-start",
                gap: "var(--spacing-12)",
                p: "var(--spacing-12)",
              }}
            >
              {/* AI spark icon with gradient */}
              <Box
                component="svg"
                viewBox="0 0 24 24"
                sx={{
                  width: "var(--spacing-24)",
                  height: "var(--spacing-24)",
                  minWidth: "var(--spacing-24)",
                  flexShrink: 0,
                }}
              >
                <defs>
                  <linearGradient id="aiIconGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="var(--text-error-main)" />
                    <stop offset="100%" stopColor="var(--text-secondary-main)" />
                  </linearGradient>
                </defs>
                <path
                  fill="url(#aiIconGradient)"
                  d="M12.1802 3.51518C12.3581 3.54447 12.527 3.61674 12.6721 3.72675C12.8658 3.87364 13.0064 4.07983 13.072 4.31386C13.0733 4.31867 13.0748 4.32421 13.076 4.32905L14.3049 9.09783C14.3419 9.24132 14.4168 9.37265 14.5216 9.47743C14.6263 9.58222 14.7577 9.65704 14.9012 9.69406L19.6699 10.9229L19.6821 10.926L19.8532 10.9887C20.0173 11.0646 20.1615 11.1795 20.2722 11.3248C20.42 11.5188 20.5 11.7562 20.5 12C20.5 12.2439 20.42 12.4811 20.2722 12.6752C20.1245 12.8692 19.9172 13.0092 19.6821 13.074L19.6699 13.0781V13.0771L14.9012 14.307C14.7577 14.344 14.6263 14.4188 14.5216 14.5236C14.417 14.6283 14.3419 14.7589 14.3049 14.9022L13.075 19.672C13.0738 19.6766 13.0733 19.6815 13.072 19.6861C13.0065 19.9202 12.8657 20.1263 12.6721 20.2733C12.4784 20.4202 12.2412 20.5 11.998 20.5C11.7549 20.4999 11.5184 20.4201 11.3248 20.2733C11.1312 20.1263 10.9905 19.9202 10.925 19.6861C10.9237 19.6815 10.9231 19.6766 10.9219 19.672L9.69203 14.9022C9.65499 14.7588 9.58011 14.6283 9.47541 14.5236C9.3707 14.4189 9.24019 14.344 9.09682 14.307L4.32702 13.0771C4.32138 13.0756 4.31542 13.0736 4.30981 13.072C4.07682 13.0058 3.87182 12.8654 3.72574 12.6721C3.61609 12.527 3.54428 12.3579 3.51518 12.1802L3.5 12L3.51518 11.8198C3.54431 11.6423 3.61625 11.4738 3.72574 11.3289L3.8462 11.1932C3.97638 11.0693 4.13518 10.9776 4.30981 10.928C4.31536 10.9264 4.32143 10.9254 4.32702 10.924L9.09682 9.69305C9.24016 9.65607 9.37068 9.58103 9.47541 9.47642C9.5801 9.3718 9.65492 9.24111 9.69203 9.09783L10.9219 4.32905L10.926 4.31386C10.9916 4.07979 11.1322 3.87366 11.3258 3.72675L11.4787 3.62957C11.6383 3.54523 11.8167 3.50004 11.999 3.5L12.1802 3.51518Z"
                />
              </Box>

              {/* TextField — always visible; text updates live during dictation */}
              <TextField
                data-testid="new-requisition-page__ai-prompt-input"
                fullWidth
                multiline
                minRows={4}
                maxRows={6}
                inputRef={textareaRef}
                value={aiPrompt}
                onChange={(e) => {
                  if (!isDictating) setAiPrompt(e.target.value);
                }}
                onFocus={() => setIsInputFocused(true)}
                onBlur={() => setIsInputFocused(false)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                    e.preventDefault();
                    if (canSend) handleSend();
                  }
                }}
                placeholder="Describe your idea and the AI can help you creating the requisition"
                sx={{
                  "& .MuiOutlinedInput-root": {
                    backgroundColor: "transparent",
                    p: 0,
                    "& fieldset": { border: "none" },
                  },
                  "& .MuiInputBase-input": {
                    color: "var(--text-primary-hard)",
                    lineHeight: 1.6,
                    "&::placeholder": {
                      color: "var(--text-primary-soft)",
                      opacity: 1,
                    },
                    "&::-webkit-scrollbar": { width: "var(--spacing-8)" },
                    "&::-webkit-scrollbar-track": { background: "transparent" },
                    "&::-webkit-scrollbar-thumb": {
                      background: "transparent",
                      borderRadius: "var(--border-radius-pill)",
                    },
                    scrollbarWidth: "thin",
                    scrollbarColor: "transparent transparent",
                  },
                  "&:hover .MuiInputBase-input::-webkit-scrollbar-thumb": {
                    background: "var(--background-primary-soft)",
                  },
                }}
              />
            </Box>

            {/* Action bar at the bottom */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "var(--spacing-12)",
                px: "var(--spacing-12)",
                pt: "var(--spacing-4)",
                pb: "var(--spacing-8)",
              }}
            >
              {/* Left side — Attach + Mic */}
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--spacing-12)",
                }}
              >
                <Tooltip
                  title={
                    attachedFiles.length >= MAX_FILES
                      ? `Maximum ${MAX_FILES} files reached`
                      : "Attach file"
                  }
                  arrow
                >
                  <span>
                    <IconButton
                      data-testid="new-requisition-page__attach-button"
                      size="small"
                      onClick={() => {
                        if (!isDictating) fileInputRef.current?.click();
                      }}
                      disabled={attachedFiles.length >= MAX_FILES || isDictating}
                      sx={{
                        width: "var(--spacing-40)",
                        height: "var(--spacing-40)",
                        "&:hover": { backgroundColor: "var(--action-primary-hovered)" },
                        "&.Mui-disabled": { opacity: 0.5 },
                      }}
                    >
                      <Box
                        component="img"
                        src={AttachFileBorderFilledIcon}
                        sx={{ width: "var(--spacing-24)", height: "var(--spacing-24)" }}
                      />
                    </IconButton>
                  </span>
                </Tooltip>

                {!isDictating && (
                  <Tooltip title="Dictate" arrow>
                    <IconButton
                      data-testid="new-requisition-page__dictate-button"
                      size="small"
                      onClick={startDictation}
                      sx={{
                        width: "var(--spacing-40)",
                        height: "var(--spacing-40)",
                        "&:hover": { backgroundColor: "var(--action-primary-hovered)" },
                      }}
                    >
                      <Box
                        component="img"
                        src={MicrophoneFilledIcon}
                        sx={{ width: "var(--spacing-24)", height: "var(--spacing-24)" }}
                      />
                    </IconButton>
                  </Tooltip>
                )}
              </Box>

              {/* Center — Waveform pill (only while dictating) */}
              {isDictating && (
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: "var(--spacing-4)",
                    flex: 1,
                    mx: "var(--spacing-4)",
                  }}
                >
                  <Box sx={{ flex: 1 }}>
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "var(--spacing-2)",
                        height: "var(--spacing-40)",
                        backgroundColor: "var(--background-neutral-soft)",
                        borderRadius: "var(--border-radius-pill)",
                        px: "var(--spacing-12)",
                        overflow: "hidden",
                        border: "var(--stroke-2) solid transparent",
                        backgroundClip: "padding-box",
                        position: "relative",
                        boxShadow: "var(--shadow-1)",
                        "&::before": {
                          content: '""',
                          position: "absolute",
                          inset: 0,
                          margin: "calc(-1 * var(--spacing-2))",
                          borderRadius: "inherit",
                          background: "linear-gradient(90deg, var(--background-error-main) 0%, var(--background-secondary-main) 100%)",
                          zIndex: -1,
                        },
                      }}
                    >
                      {audioLevels.map((level, i) => (
                        <Box
                          key={i}
                          sx={{
                            width: "var(--spacing-2)",
                            minHeight: "var(--spacing-2)",
                            maxHeight: "var(--spacing-24)",
                            height: `${Math.max(3, level * 24)}px`,
                            borderRadius: 'var(--border-radius-4)',
                            background: "linear-gradient(180deg, var(--background-error-main) 0%, var(--action-focused-visible) 100%)",
                            opacity: 0.6 + level * 0.4,
                            transition: "height 0.08s ease-out",
                          }}
                        />
                      ))}
                    </Box>
                  </Box>

                  {/* X — cancel */}
                  <Tooltip title="Cancel" arrow>
                    <IconButton
                      data-testid="new-requisition-page__dictate-cancel-button"
                      size="small"
                      onClick={() => stopDictation(false)}
                      sx={{
                        width: "var(--spacing-40)",
                        height: "var(--spacing-40)",
                        color: "var(--text-primary-soft)",
                        "&:hover": {
                          backgroundColor: "var(--background-error-subtle)",
                          color: "var(--text-error-main)",
                        },
                      }}
                    >
                      <CloseIcon className="font-style-13" />
                    </IconButton>
                  </Tooltip>

                  {/* ✓ — apply */}
                  <Tooltip title="Done" arrow>
                    <IconButton
                      data-testid="new-requisition-page__dictate-done-button"
                      size="small"
                      onClick={() => stopDictation(true)}
                      sx={{
                        width: "var(--spacing-40)",
                        height: "var(--spacing-40)",
                        color: "var(--text-success-main)",
                        "&:hover": {
                          backgroundColor: "var(--background-success-subtle)",
                          color: "var(--text-success-hard)",
                        },
                      }}
                    >
                      <CheckIcon className="font-style-13" />
                    </IconButton>
                  </Tooltip>
                </Box>
              )}

              {/* Right — Send button (only when not dictating) */}
              {!isDictating && (
                <Tooltip title="Generate" arrow>
                  <span>
                    <IconButton
                      data-testid="new-requisition-page__send-button"
                      onClick={handleSend}
                      disabled={!canSend}
                      size="small"
                      sx={{
                        width: "var(--spacing-40)",
                        height: "var(--spacing-40)",
                        borderRadius: 'var(--border-radius-pill)',
                        background: canSend
                          ? "linear-gradient(135deg, var(--background-extended-blue-main) 0%, var(--background-extended-red-main) 100%)"
                          : "var(--action-disabled)",
                        transition: "all 0.2s ease",
                        "&:hover": {
                          background: canSend
                            ? "linear-gradient(135deg, var(--background-extended-blue-hard) 0%, var(--background-extended-red-hard) 100%)"
                            : "var(--action-disabled)",
                          boxShadow: canSend ? "var(--shadow-1)" : "none",
                        },
                        "&.Mui-disabled": {
                          background: "var(--action-disabled)",
                        },
                      }}
                    >
                      {isAiProcessing ? (
                        <Box sx={{ display: "flex", gap: "var(--spacing-2)", alignItems: "center" }}>
                          {[0, 1, 2].map((i) => (
                            <Box
                              key={i}
                              sx={{
                                width: "var(--spacing-4)",
                                height: "var(--spacing-4)",
                                borderRadius: 'var(--border-radius-pill)',
                                backgroundColor: "var(--background-paper-main)",
                                animation: "aiDotBounce 1.2s ease-in-out infinite",
                                animationDelay: `${i * 0.2}s`,
                                "@keyframes aiDotBounce": {
                                  "0%, 80%, 100%": { opacity: 0.3, transform: "scale(0.8)" },
                                  "40%": { opacity: 1, transform: "scale(1.2)" },
                                },
                              }}
                            />
                          ))}
                        </Box>
                      ) : (
                        <Box
                          component="svg"
                          viewBox="0 0 24 24"
                          sx={{
                            width: "var(--spacing-16)",
                            height: "var(--spacing-16)",
                            fill: canSend ? "var(--text-softer)" : "var(--icon-disabled)",
                          }}
                        >
                          <path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z" />
                        </Box>
                      )}
                    </IconButton>
                  </span>
                </Tooltip>
              )}
            </Box>
          </Box>

          {/* Example prompt chips */}
          {!aiError && !isAiProcessing && selectedType && (
            <Box
              sx={{
                display: "flex",
                gap: "var(--spacing-8)",
                flexWrap: "wrap",
                justifyContent: "center",
              }}
            >
              {EXAMPLE_PROMPTS.filter((p) => p.type === selectedType).map((preset, idx) => (
                <Chip className="font-style-8"
                  key={preset.label}
                  data-testid={`new-requisition-page__example-prompt-chip-${idx}`}
                  label={preset.label}
                  onClick={() => handleChipClick(preset)}
                  variant="outlined"
                  sx={{
                    color: "var(--text-primary-main)",
                    backgroundColor: "var(--background-primary-subtle)",
                    borderColor: "var(--border-primary-soft)",
                    borderRadius: "var(--border-radius-pill)",
                    cursor: "pointer",
                    transition: "all 0.15s ease-in-out",
                    "&:hover": {
                      backgroundColor: "var(--background-primary-soft)",
                      borderColor: "var(--border-primary-main)",
                      color: "var(--text-primary-main)",
                      boxShadow: "var(--shadow-1)",
                    },
                  }}
                />
              ))}
            </Box>
          )}

          {/* AI Loading indicator */}
          {isAiProcessing && (
            <Box
              data-testid="new-requisition-page__ai-loading"
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "var(--spacing-8)",
                py: "var(--spacing-8)",
              }}
            >
              <Box sx={{ display: "flex", gap: "var(--spacing-4)", alignItems: "center" }}>
                {[0, 1, 2].map((i) => (
                  <Box
                    key={i}
                    sx={{
                      width: "var(--spacing-8)",
                      height: "var(--spacing-8)",
                      borderRadius: 'var(--border-radius-pill)',
                      backgroundColor: selectedReqType.solidBg,
                      animation: "aiDotBounce 1.2s ease-in-out infinite",
                      animationDelay: `${i * 0.2}s`,
                      "@keyframes aiDotBounce": {
                        "0%, 80%, 100%": { opacity: 0.3, transform: "scale(0.8)" },
                        "40%": { opacity: 1, transform: "scale(1.2)" },
                      },
                    }}
                  />
                ))}
              </Box>
              <Typography className="font-style-9"
                sx={{
                  color: "var(--text-primary-soft)",
                }}
              >
                Analyzing your description...
              </Typography>
            </Box>
          )}

          {/* AI Error message */}
          {aiError && !isAiProcessing && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
            >
              <Box
                data-testid="new-requisition-page__ai-error"
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--spacing-12)",
                  p: "var(--spacing-16)",
                  borderRadius: "var(--border-radius-12)",
                  backgroundColor: "var(--background-error-subtle)",
                  border: "var(--stroke-1) solid var(--border-error-soft)",
                }}
              >
                <Box sx={{
                  width: "var(--spacing-18)",
                  height: "var(--spacing-18)",
                  flexShrink: 0,
                  backgroundColor: "var(--icon-error-main)",
                  mask: `url("${InfoBorderFilledUrl}") no-repeat center`,
                  maskSize: "contain",
                  WebkitMask: `url("${InfoBorderFilledUrl}") no-repeat center`,
                  WebkitMaskSize: "contain",
                }} />
                <Typography className="font-style-9"
                  sx={{
                    color: "var(--text-error-main)",
                    flex: 1,
                  }}
                >
                  Could not parse the description. Please try rephrasing or fill the form manually.
                </Typography>
                <Typography className="font-style-7"
                  data-testid="new-requisition-page__try-again-link"
                  onClick={handleClearAiResult}
                  sx={{
                    color: "var(--text-error-main)",
                    cursor: "pointer",
                    flexShrink: 0,
                    "&:hover": { textDecoration: "underline" },
                  }}
                >
                  Try again
                </Typography>
              </Box>
            </motion.div>
          )}

          {/* Disclaimer */}
          <Typography
            className="font-style-7"
            sx={{
              color: "var(--text-primary-soft)",
              textAlign: "center",
              mt: "var(--spacing-4)",
            }}
          >
            While the iQor AI Assistant enhances your workflow, its output may
            contain inaccuracies. Please verify all generated results.
          </Typography>
          </Box>{/* /bottom section wrapper */}
            </motion.div>
          ) : null}
        </AnimatePresence>
        </Box>
      </Box>

      {/* Hidden file input */}
      <input
        data-testid="new-requisition-page__file-input"
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_FILE_TYPES}
        multiple
        style={{ display: "none" }}
        onChange={handleFileChange}
      />
    </Box>
    </Box>
  );
}
