import { Alert, Autocomplete, Avatar, Box, Chip, CircularProgress, IconButton, Snackbar, TextField, Tooltip, Typography } from "@mui/material";
import { DataTable, type DataTableColumn } from "@/components/DataTable";
import { useEffect, useMemo, useState } from "react";
import ArrowBackFilledIcon from "@/assets/icons/ArrowBackFilled.svg";

interface HistoryTableRow {
  id: string;
  user: string;
  comment: string;
  action: string;
  dateLabel: string;
}
import {
  FormFieldLabel,
  formAutocompleteSlotProps,
  formAutocompleteSx,
  formMultilineFieldSx,
  ensureTrailingPeriod,
} from "@/styles/shared";
import {
  IqorModal,
  IqorPrimaryButton,
  IqorSecondaryButton,
} from "@/components/iqorDialog";
import EditBorderFilledUrl from "@/assets/icons/EditBorderFilled.svg?url";
import HistoryBorderFilledUrl from "@/assets/icons/HistoryBorderFilled.svg?url";
import { useDomainIds } from "@/hooks/useDomainIds";

export interface ApprovalsDetailApprover {
  id: string;
  name: string;
  role: string;
  department: string;
}

interface ApprovalsDetailModalProps {
  open: boolean;
  onClose: () => void;
  onExited?: () => void;
  requisition?: any;
  onUpdated?: () => void | Promise<void>;
}

export function ApprovalsDetailModal({
  open,
  onClose,
  onExited,
  requisition,
  onUpdated,
}: ApprovalsDetailModalProps) {
  const [stableRequisition, setStableRequisition] = useState<any>(requisition);
  const [localApprovalsOverride, setLocalApprovalsOverride] = useState<any[] | null>(null);
  useEffect(() => {
    if (requisition) setStableRequisition(requisition);
  }, [requisition]);
  const displayedRequisition = requisition ?? stableRequisition;

  const baseApprovalsSource: any[] = (Array.isArray(displayedRequisition?.approvals) && displayedRequisition.approvals.length > 0)
    ? displayedRequisition.approvals
    : (Array.isArray(displayedRequisition?.approvalHistory) ? displayedRequisition.approvalHistory : []);
  const approvalsSource: any[] = localApprovalsOverride ?? baseApprovalsSource;
  const approvalHistory: any[] = approvalsSource;
  const status: string = displayedRequisition?.status || "";
  const canReassign = status === "Pending Approval";

  const [localInteractionsOverride, setLocalInteractionsOverride] = useState<any[] | null>(null);
  const baseInteractions: any[] = Array.isArray(displayedRequisition?.approvalInteractions)
    ? displayedRequisition.approvalInteractions
    : [];
  const approvalInteractions: any[] = localInteractionsOverride ?? baseInteractions;
  const [view, setView] = useState<"approvers" | "history">("approvers");

  const [submittingIndex, setSubmittingIndex] = useState<number | null>(null);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({ open: false, message: '', severity: 'success' });

  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const [domainSelection, setDomainSelection] = useState<string>("");
  const [domainInput, setDomainInput] = useState("");
  const [commentsInput, setCommentsInput] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const { options: domainIdOptions } = useDomainIds(open);

  useEffect(() => {
    if (open) {
      setSubmittingIndex(null);
      setExpandedIndex(null);
      setDomainSelection("");
      setDomainInput("");
      setCommentsInput("");
      setInputError(null);
      setLocalApprovalsOverride(null);
      setLocalInteractionsOverride(null);
      setView("approvers");
    }
  }, [open, requisition?.id]);

  const resetEditor = () => {
    setExpandedIndex(null);
    setDomainSelection("");
    setDomainInput("");
    setCommentsInput("");
    setInputError(null);
  };

  const handleToggleExpand = (index: number) => {
    if (expandedIndex === index) {
      resetEditor();
    } else {
      setExpandedIndex(index);
      setDomainSelection("");
      setDomainInput("");
      setCommentsInput("");
      setInputError(null);
    }
  };

  const handleCancel = () => {
    resetEditor();
  };

  const handleSave = async () => {
    if (expandedIndex === null) return;
    const index = expandedIndex;
    const picked = (domainSelection || domainInput).trim();
    if (!picked) {
      setInputError("A Domain ID is required.");
      return;
    }
    const cleaned = [picked];
    if (!displayedRequisition?.id) return;
    setSubmittingIndex(index);
    setInputError(null);
    try {
      const trimmedComments = commentsInput.trim();
      const original = approvalsSource[index] ?? {};
      const newRows = cleaned.map((domainId) => ({
        ...original,
        approverName: domainId,
        approver: domainId,
        approverDomainId: domainId,
        domainId: domainId,
        decision: "Pending",
        status: "Pending",
        comments: trimmedComments || undefined,
        date: undefined,
      }));
      const updatedApprovals = [
        ...approvalsSource.slice(0, index),
        ...newRows,
        ...approvalsSource.slice(index + 1),
      ];
      const usingApprovalHistoryField =
        !(Array.isArray(displayedRequisition?.approvals) && displayedRequisition.approvals.length > 0) &&
        Array.isArray(displayedRequisition?.approvalHistory);
      const interactionDate = new Date().toISOString();
      const newInteractions = cleaned.map((domainId) => ({
        user: domainId,
        comment: trimmedComments || null,
        action: "Reassigned" as const,
        date: interactionDate,
      }));
      const updatedInteractions = [...approvalInteractions, ...newInteractions];
      const payload = {
        ...displayedRequisition,
        approvals: updatedApprovals,
        approvalInteractions: updatedInteractions,
        ...(usingApprovalHistoryField ? { approvalHistory: updatedApprovals } : {}),
      };
      const response = await fetch(`/api/requisitions/${displayedRequisition.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
      }
      setStableRequisition((prev: any) => ({
        ...(prev ?? displayedRequisition),
        approvals: updatedApprovals,
        approvalInteractions: updatedInteractions,
        ...(usingApprovalHistoryField ? { approvalHistory: updatedApprovals } : {}),
      }));
      setLocalApprovalsOverride(updatedApprovals);
      setLocalInteractionsOverride(updatedInteractions);
      if (onUpdated) await onUpdated();
      setSnackbar({
        open: true,
        message: cleaned.length === 1
          ? `Approver reassigned to ${cleaned[0]}.`
          : `Reassigned to ${cleaned.length} approvers.`,
        severity: "success",
      });
      resetEditor();
    } catch (err) {
      setSnackbar({
        open: true,
        message: "Failed to reassign approver",
        severity: "error",
      });
    } finally {
      setSubmittingIndex(null);
    }
  };

  const titleText = "Approval Details History";
  const requisitionIdLabel: string | undefined = displayedRequisition?.requisitionId;
  const isEditing = expandedIndex !== null;
  const isSubmitting = submittingIndex !== null;

  const historyRows = useMemo(() => {
    const formatDate = (raw: unknown): string => {
      if (!raw) return "";
      let parsed: Date | null = null;
      if (raw instanceof Date) parsed = raw;
      else if (typeof raw === "string") {
        const ymd = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
        if (ymd) parsed = new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]));
        else {
          const d = new Date(raw);
          if (!isNaN(d.getTime())) parsed = d;
        }
      }
      if (!parsed || isNaN(parsed.getTime())) return "";
      return parsed.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    };
    const getSortTime = (raw: unknown): number => {
      if (!raw) return 0;
      if (raw instanceof Date) return raw.getTime();
      if (typeof raw === "string") {
        const d = new Date(raw);
        if (!isNaN(d.getTime())) return d.getTime();
      }
      return 0;
    };
    const requisitionCreatedRaw =
      displayedRequisition?.createdAt ||
      (displayedRequisition as any)?.openDate ||
      (displayedRequisition as any)?.openedDate ||
      (displayedRequisition as any)?.requisitionDate ||
      null;
    const fromApprovers = approvalsSource.flatMap((a: any) => {
      const user =
        a.approverDomainId ||
        a.domainId ||
        a.approver ||
        a.approverName ||
        "Unknown";
      const normalizedStatus = String(a.status || "").toLowerCase();
      const normalizedDecision = String(a.decision || "").toLowerCase();
      const isApproved =
        normalizedStatus === "approved" || normalizedDecision === "approved";
      const isRejected =
        normalizedStatus === "rejected" || normalizedDecision === "rejected";
      const assignmentRow = {
        user,
        comment: "System Assigned Automatically",
        action: "Assigned As Approver" as string,
        dateLabel: formatDate(requisitionCreatedRaw),
        sortTime: getSortTime(requisitionCreatedRaw),
      };
      if (isApproved) {
        const approvalRow = {
          user,
          comment: typeof a.comments === "string" ? a.comments : "",
          action: "Approved" as string,
          dateLabel: formatDate(a.date),
          sortTime: getSortTime(a.date),
        };
        return [assignmentRow, approvalRow];
      }
      if (isRejected) {
        const rejectionRow = {
          user,
          comment: typeof a.comments === "string" ? a.comments : "",
          action: "Rejected" as string,
          dateLabel: formatDate(a.date),
          sortTime: getSortTime(a.date),
        };
        return [assignmentRow, rejectionRow];
      }
      return [assignmentRow];
    });
    const fromInteractions = approvalInteractions.map((i: any) => ({
      user: i.user || "Unknown",
      comment: typeof i.comment === "string" ? i.comment : "",
      action: "Reassigned" as const,
      dateLabel: formatDate(i.date),
      sortTime: getSortTime(i.date),
    }));
    return [...fromApprovers, ...fromInteractions].sort((a, b) => b.sortTime - a.sortTime);
  }, [approvalsSource, approvalInteractions]);
  const hasDomainPicked = Boolean((domainSelection || domainInput).trim());
  const saveDisabled = !hasDomainPicked || isSubmitting;

  const footerActions = isEditing ? (
    <>
      <IqorSecondaryButton
        onClick={handleCancel}
        disabled={isSubmitting}
        data-testid="approvals-detail-modal__footer-cancel"
      >
        Cancel
      </IqorSecondaryButton>
      <IqorPrimaryButton
        onClick={handleSave}
        disabled={saveDisabled}
        data-testid="approvals-detail-modal__footer-save"
        startIcon={
          isSubmitting ? (
            <CircularProgress
              size={16}
              sx={{ color: "var(--text-softer)" }}
              data-testid="approvals-detail-modal__footer-spinner"
            />
          ) : undefined
        }
      >
        Save
      </IqorPrimaryButton>
    </>
  ) : null;

  return (
    <>
    <IqorModal
      open={open}
      onClose={onClose}
      TransitionProps={onExited ? { onExited } : undefined}
      maxWidth={view === "history" ? "lg" : "sm"}
      fullWidth
      testId="approvals-detail-modal"
      title={
        <Box className="font-style-16" sx={{ display: "flex", alignItems: "center", gap: "var(--spacing-8)" }} data-testid="approvals-detail-modal__title">
          {view === "history" && (
            <Box
              onClick={() => setView("approvers")}
              role="button"
              tabIndex={0}
              aria-label="Back to Approval Details"
              data-testid="approvals-detail-modal__title-back"
              sx={{
                display: "flex",
                alignItems: "center",
                gap: "var(--spacing-4)",
                pl: "var(--spacing-8)",
                pr: "var(--spacing-12)",
                py: "var(--spacing-4)",
                mr: "var(--spacing-4)",
                borderRadius: "var(--border-radius-pill)",
                cursor: "pointer",
                "&:hover": {
                  backgroundColor: "var(--action-primary-hovered)",
                },
              }}
            >
              <Box
                sx={{
                  width: "var(--spacing-24)",
                  height: "var(--spacing-24)",
                  backgroundColor: "var(--icon-primary-main)",
                  mask: `url("${ArrowBackFilledIcon}") no-repeat center`,
                  maskSize: "contain",
                  WebkitMask: `url("${ArrowBackFilledIcon}") no-repeat center`,
                  WebkitMaskSize: "contain",
                }}
              />
              <Typography
                className="font-style-11"
                sx={{ color: "var(--text-primary-main)" }}
              >
                Back
              </Typography>
            </Box>
          )}
          <span>{titleText}</span>
          {requisitionIdLabel && (
            <Chip className="font-style-8"
              label={requisitionIdLabel}
              size="small"
              data-testid="approvals-detail-modal__requisition-id-chip"
              sx={{
                backgroundColor: "var(--background-neutral-soft)",
                color: "var(--text-primary-main)",
                height: "var(--spacing-24)",
              }}
            />
          )}
        </Box>
      }
      subtitle={undefined}
      bodySx={{ maxHeight: "70vh", display: "flex", flexDirection: "column", gap: "var(--spacing-16)" }}
      actions={footerActions}
      headerRightSlot={
        view === "approvers" ? (
          <Tooltip title="History" arrow>
            <IconButton
              onClick={() => setView("history")}
              aria-label="History"
              data-testid="approvals-detail-modal__history-button"
              sx={{ p: "var(--spacing-4)" }}
            >
              <Box
                component="span"
                aria-hidden
                sx={{
                  display: "inline-block",
                  width: "var(--spacing-24)",
                  height: "var(--spacing-24)",
                  flexShrink: 0,
                  backgroundColor: "var(--icon-primary-main)",
                  mask: `url("${HistoryBorderFilledUrl}") no-repeat center`,
                  maskSize: "contain",
                  WebkitMask: `url("${HistoryBorderFilledUrl}") no-repeat center`,
                  WebkitMaskSize: "contain",
                }}
              />
            </IconButton>
          </Tooltip>
        ) : null
      }
    >
      {view === "history" ? (
        <Box data-testid="approvals-detail-modal__history-view" sx={{ display: "flex", flexDirection: "column", gap: "var(--spacing-12)" }}>
          {historyRows.length > 0 ? (
            <DataTable<HistoryTableRow>
              testId="approvals-detail-modal__history-table"
              getRowId={(row) => row.id}
              getRowTestId={(_row, rowIndex) => `approvals-detail-modal__history-row-${rowIndex}`}
              columns={(
                [
                  {
                    id: "action",
                    label: "Action",
                    render: (row) => (
                      <Box className="font-style-9" sx={{ color: "var(--text-primary-main)" }}>
                        {row.action}
                      </Box>
                    ),
                  },
                  {
                    id: "user",
                    label: "Domain ID",
                    render: (row) => (
                      <Box className="font-style-9" sx={{ color: "var(--text-primary-main)" }}>
                        {row.user}
                      </Box>
                    ),
                  },
                  {
                    id: "date",
                    label: "Date",
                    render: (row) => (
                      <Box className="font-style-9" sx={{ color: "var(--text-primary-main)" }}>
                        {row.dateLabel}
                      </Box>
                    ),
                  },
                  {
                    id: "comment",
                    label: "Comment",
                    width: 360,
                    render: (row) => (
                      <Box
                        className="font-style-9"
                        sx={{
                          color: "var(--text-primary-main)",
                          whiteSpace: "pre-wrap",
                          wordBreak: "break-word",
                          overflowWrap: "anywhere",
                          maxWidth: 360,
                        }}
                      >
                        {row.comment}
                      </Box>
                    ),
                  },
                ] satisfies DataTableColumn<HistoryTableRow>[]
              )}
              data={historyRows.map<HistoryTableRow>((row, idx) => ({
                id: String(idx),
                user: row.user,
                comment: row.comment || "",
                action: row.action,
                dateLabel: row.dateLabel || "",
              }))}
            />
          ) : (
            <Box sx={{ py: "var(--spacing-24)", textAlign: "center" }} data-testid="approvals-detail-modal__history-table-empty">
              <Box className="font-style-12" sx={{ color: "var(--text-neutral-main)" }}>
                No interactions yet
              </Box>
            </Box>
          )}
        </Box>
      ) : (
      <Box data-testid="approvals-detail-modal__history-section">
        <Box className="font-style-12" sx={{ color: "var(--text-primary-main)", mb: "var(--spacing-8)" }}>
          Approvers
        </Box>
        {approvalHistory.length > 0 ? (
          <Box
            data-testid="approvals-detail-modal__history-scroll"
            sx={{
              pr: "var(--spacing-8)",
            }}
          >
            <Box sx={{ display: "flex", flexDirection: "column", gap: "var(--spacing-8)" }} data-testid="approvals-detail-modal__history-list">
            {approvalHistory.map((approver: any, index: number) => {
              const name = approver.approverName || approver.approver || "Unknown";
              const role = approver.approverRole || approver.role || "";
              const domainId = approver.approverDomainId || approver.domainId || "";
              const rawDate = approver.date;
              let date = "";
              if (rawDate) {
                let parsed: Date | null = null;
                if (rawDate instanceof Date) {
                  parsed = rawDate;
                } else if (typeof rawDate === "string") {
                  const ymd = /^(\d{4})-(\d{2})-(\d{2})$/.exec(rawDate);
                  if (ymd) {
                    parsed = new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]));
                  } else {
                    const d = new Date(rawDate);
                    if (!isNaN(d.getTime())) parsed = d;
                  }
                }
                if (parsed && !isNaN(parsed.getTime())) {
                  date = parsed.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  });
                }
              }
              const comments = approver.comments;
              const normalizedStatus = String(approver.status || "").toLowerCase();
              const normalizedDecision = String(approver.decision || "").toLowerCase();
              const rowStatus =
                normalizedStatus === "rejected" || normalizedDecision === "rejected"
                  ? "Rejected"
                  : normalizedStatus === "approved" || normalizedDecision === "approved"
                  ? "Approved"
                  : "Pending";
              const initials = name
                .split(/[.\s]+/)
                .filter(Boolean)
                .map((n: string) => n.charAt(0).toUpperCase())
                .slice(0, 2)
                .join("");
              const chipBg =
                rowStatus === "Approved"
                  ? "var(--background-extended-green-soft)"
                  : rowStatus === "Rejected"
                  ? "var(--background-extended-red-soft)"
                  : "var(--background-extended-yellow-soft)";
              const chipColor =
                rowStatus === "Approved"
                  ? "var(--text-extended-green-hard)"
                  : rowStatus === "Rejected"
                  ? "var(--text-extended-red-hard)"
                  : "var(--text-extended-yellow-hard)";
              const isExpanded = expandedIndex === index;
              const isSubmittingRow = submittingIndex === index;
              return (
                <Box
                  key={index}
                  data-testid={`approvals-detail-modal__history-item-${index}`}
                  sx={{
                    backgroundColor: "var(--background-primary-subtle)",
                    borderRadius: "var(--border-radius-10)",
                    p: "var(--spacing-12)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "var(--spacing-12)",
                  }}
                >
                  <Box sx={{ display: "flex", alignItems: "center", gap: "var(--spacing-12)" }}>
                    <Avatar
                      className="font-style-12"
                      sx={{
                        width: "var(--spacing-56)",
                        height: "var(--spacing-56)",
                        backgroundColor: "var(--background-primary-main)",
                        color: "var(--text-softer)",
                      }}
                    >
                      {initials || "?"}
                    </Avatar>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Box sx={{ display: "flex", alignItems: "center", gap: "var(--spacing-8)" }}>
                        <Typography
                          className="font-style-12"
                          sx={{ color: "var(--text-primary-main)" }}
                        >
                          {name}
                        </Typography>
                        <Chip
                          label={rowStatus}
                          size="small"
                          data-testid={`approvals-detail-modal__history-item-${index}-status`}
                          className="font-style-8"
                          sx={{
                            backgroundColor: chipBg,
                            color: chipColor,
                            height: "var(--spacing-24)",
                          }}
                        />
                      </Box>
                      {role && (
                        <Typography
                          className="font-style-7"
                          sx={{ color: "var(--text-primary-soft)" }}
                        >
                          {role}
                        </Typography>
                      )}
                      {domainId && (
                        <Typography
                          className="font-style-7"
                          data-testid={`approvals-detail-modal__history-item-${index}-domain-id`}
                          sx={{ color: "var(--text-primary-soft)" }}
                        >
                          {domainId}
                        </Typography>
                      )}
                      {date && (
                        <Typography
                          className="font-style-7"
                          sx={{ color: "var(--text-primary-soft)" }}
                        >
                          {date}
                        </Typography>
                      )}
                    </Box>
                    {canReassign && rowStatus === "Pending" && (
                      <Box sx={{ display: "flex", alignItems: "center" }}>
                        <Tooltip title="Change Approver" arrow>
                          <IconButton
                            size="small"
                            onClick={() => handleToggleExpand(index)}
                            data-testid={`approvals-detail-modal__reassign-icon-${index}`}
                            aria-label="Change Approver"
                            aria-pressed={isExpanded}
                            sx={{
                              padding: "var(--spacing-4)",
                              backgroundColor: isExpanded ? "var(--action-primary-hovered)" : "transparent",
                            }}
                          >
                            <Box
                              component="span"
                              aria-hidden
                              sx={{
                                display: "inline-block",
                                width: "var(--spacing-20)",
                                height: "var(--spacing-20)",
                                flexShrink: 0,
                                backgroundColor: "var(--icon-primary-main)",
                                mask: `url("${EditBorderFilledUrl}") no-repeat center`,
                                maskSize: "contain",
                                WebkitMask: `url("${EditBorderFilledUrl}") no-repeat center`,
                                WebkitMaskSize: "contain",
                              }}
                            />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    )}
                  </Box>
                  {comments && (
                    <Box
                      className="font-style-9"
                      sx={{
                        color: "var(--text-primary-main)",
                        py: "var(--spacing-8)",
                        px: "var(--spacing-12)",
                        backgroundColor: "var(--background-paper-main)",
                        borderRadius: "var(--border-radius-8)",
                        width: "100%",
                        boxSizing: "border-box",
                        wordBreak: "break-word",
                      }}
                    >
                      &ldquo;{comments}&rdquo;
                    </Box>
                  )}
                  {isExpanded && canReassign && rowStatus === "Pending" && (
                    <Box
                      data-testid={`approvals-detail-modal__reassign-editor-${index}`}
                      sx={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "var(--spacing-12)",
                        backgroundColor: "var(--background-paper-main)",
                        borderRadius: "var(--border-radius-8)",
                        p: "var(--spacing-12)",
                      }}
                    >
                      <Box>
                        <FormFieldLabel text="Domain ID" required error={!!inputError} />
                        <Autocomplete<string, false, false, true>
                          freeSolo
                          fullWidth
                          openOnFocus
                          selectOnFocus
                          handleHomeEndKeys
                          options={domainIdOptions}
                          value={domainSelection || null}
                          inputValue={domainInput}
                          onInputChange={(_e, newValue) => {
                            setDomainInput(newValue);
                            if (inputError) setInputError(null);
                          }}
                          onChange={(_e, newValue) => {
                            const picked = typeof newValue === "string" ? newValue.trim() : "";
                            setDomainSelection(picked);
                            setDomainInput(picked);
                            if (inputError) setInputError(null);
                          }}
                          disabled={isSubmittingRow}
                          filterOptions={(opts, state) => {
                            const q = state.inputValue.trim().toLowerCase();
                            return q ? opts.filter((o) => o.toLowerCase().includes(q)) : opts;
                          }}
                          sx={formAutocompleteSx}
                          slotProps={formAutocompleteSlotProps}
                          renderOption={(props, option, { index: optionIndex }) => {
                            const { key, ...rest } = props;
                            return (
                              <li
                                key={key ?? `${option}-${optionIndex}`}
                                {...rest}
                                className={`${rest.className ?? ''} font-style-11`}
                                data-testid={`approvals-detail-modal__reassign-domain-option-${optionIndex}-${option}`}
                              >
                                {option}
                              </li>
                            );
                          }}
                          renderInput={(params) => (
                            <TextField
                              {...params}
                              placeholder="Enter new approver's domain ID"
                              error={!!inputError}
                              helperText={ensureTrailingPeriod(inputError) || undefined}
                              inputProps={{
                                ...params.inputProps,
                                className: "font-style-9",
                              }}
                              data-testid={`approvals-detail-modal__reassign-domain-input-${index}`}
                            />
                          )}
                        />
                      </Box>
                      <Box data-testid={`approvals-detail-modal__reassign-comments-container-${index}`}>
                        <FormFieldLabel text="Comments" />
                        <TextField
                          fullWidth
                          multiline
                          minRows={3}
                          maxRows={6}
                          value={commentsInput}
                          onChange={(e) => setCommentsInput(e.target.value)}
                          placeholder="E.g., Approver on leave, change of responsibility…"
                          disabled={isSubmittingRow}
                          inputProps={{
                            "data-testid": `approvals-detail-modal__reassign-comments-input-${index}`,
                          }}
                          sx={formMultilineFieldSx}
                        />
                      </Box>
                    </Box>
                  )}
                </Box>
              );
            })}
            </Box>
          </Box>
        ) : (
          <Box sx={{ py: "var(--spacing-24)", textAlign: "center" }} data-testid="approvals-detail-modal__history-empty">
            <Box className="font-style-12" sx={{ color: "var(--text-neutral-main)" }}>
              No approval history available for this requisition.
            </Box>
          </Box>
        )}
      </Box>
      )}
    </IqorModal>
    <Snackbar
      open={snackbar.open}
      autoHideDuration={4000}
      onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
      anchorOrigin={{ vertical: "top", horizontal: "right" }}
      sx={{ zIndex: (theme) => theme.zIndex.modal + 100 }}
      data-testid="approvals-detail-modal__snackbar"
    >
      <Alert
        severity={snackbar.severity}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
        sx={{ width: "100%" }}
        data-testid="approvals-detail-modal__snackbar-alert"
      >
        {snackbar.message}
      </Alert>
    </Snackbar>
    </>
  );
}
