import { Box, Dialog, DialogContent, DialogTitle, IconButton, Typography } from "@mui/material";
import { replaceEmailTokensWithSampleData } from "./emailEditorTokens";
import type { EmailTemplateRecipient } from "./emailTemplateTypes";

interface Props {
  open: boolean;
  onClose: () => void;
  subject: string;
  body: string;
  recipient: EmailTemplateRecipient;
}

// Sample values for the "To:" line based on the selected recipient.
const RECIPIENT_SAMPLE_ADDRESS: Record<EmailTemplateRecipient, string> = {
  Candidate: "john.doe@example.com",
  Recruiter: "sarah.johnson@iqor.com",
  Manager: "michael.chen@iqor.com",
};

export default function EmailTemplatePreview({
  open,
  onClose,
  subject,
  body,
  recipient,
}: Props) {
  const previewSubject = replaceEmailTokensWithSampleData(subject);
  const previewBody = replaceEmailTokensWithSampleData(body);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      data-testid="email-template-preview__dialog"
    >
      <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Box>
          <Typography className="font-style-14" sx={{ color: "var(--text-primary-main)" }}>
            Email Preview
          </Typography>
          <Typography className="font-style-9" sx={{ color: "var(--text-neutral-main)" }}>
            Tokens are rendered with sample data. No email is sent.
          </Typography>
        </Box>
        <IconButton onClick={onClose} data-testid="email-template-preview__close">
          ×
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>
        <Box sx={{ mb: "var(--spacing-12)" }}>
          <Row label="To" value={`${recipient} · ${RECIPIENT_SAMPLE_ADDRESS[recipient]}`} testId="preview__to" />
          <Row label="Subject" value={previewSubject || "(no subject)"} testId="preview__subject" />
        </Box>
        <Box
          data-testid="email-template-preview__body"
          sx={{
            border: "var(--stroke-1) solid var(--border-neutral-soft)",
            borderRadius: "var(--border-radius-8)",
            p: "var(--spacing-16)",
            backgroundColor: "var(--background-paper-main)",
            minHeight: 200,
          }}
          // Sample data only, no external HTML from candidates.
          dangerouslySetInnerHTML={{ __html: previewBody || "<p><em>(empty body)</em></p>" }}
        />
      </DialogContent>
    </Dialog>
  );
}

function Row({ label, value, testId }: { label: string; value: string; testId: string }) {
  return (
    <Box sx={{ display: "flex", gap: "var(--spacing-8)", mb: "var(--spacing-4)" }}>
      <Typography
        className="font-style-9"
        sx={{ color: "var(--text-neutral-main)", minWidth: 80 }}
      >
        {label}
      </Typography>
      <Typography
        className="font-style-10"
        data-testid={testId}
        sx={{ color: "var(--text-primary-main)", flex: 1, wordBreak: "break-word" }}
      >
        {value}
      </Typography>
    </Box>
  );
}
