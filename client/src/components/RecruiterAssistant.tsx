import { Box } from "@mui/material";

interface RecruiterAssistantProps {
  open?: boolean;
  onClose?: () => void;
  pipelineType?: string;
  requisitionName?: string;
  candidateCount?: number;
  selectedCandidate?: any;
  selectedCandidateName?: string;
  stages?: Array<{ name: string; count: number }>;
  fullCandidates?: any[];
  candidates?: any[];
  pipelineContext?: any;
  onNavigateToCandidate?: (candidateId: string, tab?: number) => void;
}

export function RecruiterAssistant({ open, onClose }: RecruiterAssistantProps) {
  if (!open) return null;

  return (
    <Box
      data-testid="recruiter-assistant__root"
      sx={{
        position: "fixed",
        bottom: "var(--spacing-16)",
        right: "var(--spacing-16)",
        width: "var(--spacing-384)",
        height: "var(--spacing-512)",
        borderRadius: "var(--border-radius-12)",
        backgroundColor: "var(--background-paper-main)",
        boxShadow: "var(--shadow-5)",
        border: "var(--stroke-1) solid var(--border-neutral-soft)",
        display: "flex",
        flexDirection: "column",
        zIndex: 1300,
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          p: "var(--spacing-12)",
          borderBottom: "var(--stroke-1) solid var(--border-neutral-soft)",
        }}
      >
        <Box className="font-style-12" sx={{ color: "var(--text-primary-main)" }}>
          Recruiter Assistant
        </Box>
        <Box className="font-style-13"
          component="button"
          onClick={onClose}
          data-testid="recruiter-assistant__close-button"
          sx={{
            background: "none",
            border: "none",
            cursor: "pointer",
            color: "var(--text-neutral-main)",
          }}
        >
          &times;
        </Box>
      </Box>
      <Box sx={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", p: "var(--spacing-16)" }}>
        <Box className="font-style-9" sx={{ color: "var(--text-neutral-main)", textAlign: "center" }}>
          AI Recruiter Assistant is ready. This feature requires backend AI integration to be configured.
        </Box>
      </Box>
    </Box>
  );
}
