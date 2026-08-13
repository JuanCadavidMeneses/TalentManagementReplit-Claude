import { Box, MenuItem, Select, TextField } from "@mui/material";
import { useState } from "react";
import { formFieldSx, formSelectSx, formSelectProps, FormFieldLabel } from "@/styles/shared";
import {
  IqorModal,
  IqorPrimaryButton,
  IqorSecondaryButton,
} from "@/components/iqorDialog";

interface CloseRequisitionModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (reason: string, comments: string) => void;
  requisition?: any;
}

export function CloseRequisitionModal({ open, onClose, onConfirm, requisition }: CloseRequisitionModalProps) {
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");

  const requisitionId = requisition?.requisitionId || '';
  const requisitionTitle = requisition?.jobTitle || '';

  return (
    <IqorModal
      open={open}
      onClose={onClose}
      title="Close Requisition"
      subtitle={`${requisitionId} · ${requisitionTitle}`}
      maxWidth="sm"
      fullWidth
      testId="close-requisition-modal"
      actions={
        <>
          <IqorSecondaryButton onClick={onClose} data-testid="close-requisition-modal__back-button">Cancel</IqorSecondaryButton>
          <IqorPrimaryButton disabled={!reason} onClick={() => onConfirm(reason, notes)} data-testid="close-requisition-modal__confirm-button">
            Close Requisition
          </IqorPrimaryButton>
        </>
      }
    >
      <Box sx={{ display: "flex", flexDirection: "column", gap: "var(--spacing-12)" }} data-testid="close-requisition-modal__body">
        <Box>
          <FormFieldLabel text="Reason for Closing" />
          <Select
            fullWidth
            displayEmpty
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            sx={formSelectSx}
            IconComponent={formSelectProps.IconComponent}
            MenuProps={formSelectProps.MenuProps}
            data-testid="close-requisition-modal__reason-select"
            renderValue={(selected) => {
              if (!selected) return <em style={{ color: "var(--text-neutral-main)" }}>Select a reason</em>;
              const labels: Record<string, string> = { filled: "Position Filled", cancelled: "Requisition Cancelled", budget: "Budget Constraints", restructure: "Team Restructure", duplicate: "Duplicate Requisition", other: "Other" };
              return labels[selected] || selected;
            }}
          >
            <MenuItem value="filled" data-testid="close-requisition-modal__reason-option-filled">Position Filled</MenuItem>
            <MenuItem value="cancelled" data-testid="close-requisition-modal__reason-option-cancelled">Requisition Cancelled</MenuItem>
            <MenuItem value="budget" data-testid="close-requisition-modal__reason-option-budget">Budget Constraints</MenuItem>
            <MenuItem value="restructure" data-testid="close-requisition-modal__reason-option-restructure">Team Restructure</MenuItem>
            <MenuItem value="duplicate" data-testid="close-requisition-modal__reason-option-duplicate">Duplicate Requisition</MenuItem>
            <MenuItem value="other" data-testid="close-requisition-modal__reason-option-other">Other</MenuItem>
          </Select>
        </Box>

        <Box>
          <FormFieldLabel text="Additional Notes" />
          <TextField
            multiline
            minRows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            fullWidth
            placeholder="Provide any additional context for closing this requisition..."
            sx={formFieldSx}
            data-testid="close-requisition-modal__notes-input"
          />
        </Box>
      </Box>
    </IqorModal>
  );
}
