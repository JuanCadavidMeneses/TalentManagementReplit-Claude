import { useState } from "react";
import { Box, Typography, IconButton, Tooltip } from "@mui/material";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import CheckIcon from "@mui/icons-material/Check";
import { IqorCheckbox } from "@/components/IqorCheckbox";
import { Candidate } from "../../../types/candidate";

export interface CandidateStatusMeta {
  /** Display label for the pipeline status chip. */
  statusLabel: string;
  /** Extended-color family token suffix (e.g. "green", "blue"). */
  family: string;
}

interface CandidateCardListProps {
  candidates: Candidate[];
  /** Candidate row ids (candidate.id) currently selected. */
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  /** Row id of the candidate currently open in the detail panel. */
  activeCandidateRowId?: string | null;
  onCandidateClick: (candidate: Candidate) => void;
  /** Resolves the bucketed status label + color family for a candidate. */
  getStatusMeta: (candidate: Candidate) => CandidateStatusMeta;
  /**
   * Token prefix for the active requisition typology's color family
   * (e.g. "extended-teal", "primary"). Drives the selected card's border color.
   */
  accentPrefix?: string;
  emptyContent?: React.ReactNode;
}

/**
 * Compact vertical card list used in place of the wide DataTable when the
 * candidate detail panel is open in split mode and the left column is too
 * narrow for the full grid.
 */
export function CandidateCardList({
  candidates,
  selectedIds,
  onToggleSelect,
  activeCandidateRowId,
  onCandidateClick,
  getStatusMeta,
  accentPrefix = "primary",
  emptyContent,
}: CandidateCardListProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = async (
    event: React.MouseEvent<HTMLElement>,
    value: string,
    key: string,
  ) => {
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
    } catch {
      // Clipboard unavailable — leave the icon unchanged.
    }
  };

  const renderCopyRow = (
    candidate: Candidate,
    value: string,
    field: "email" | "phone",
  ) => {
    const key = `${candidate.candidateId}-${field}`;
    const copied = copiedKey === key;
    const display = field === "phone" ? value.replace(/^\+/, "") : value;
    return (
      <Box sx={{ display: "flex", alignItems: "center", gap: "var(--spacing-4)", minWidth: 0 }}>
        <Typography
          className="font-style-9"
          sx={{
            color: "var(--text-primary-soft)",
            lineHeight: 1.3,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            minWidth: 0,
          }}
        >
          {display}
        </Typography>
        <Tooltip arrow title={copied ? "Copied!" : field === "email" ? "Copy email" : "Copy phone number"}>
          <IconButton
            data-testid={`candidate-card__copy-${field}-${candidate.candidateId}`}
            size="small"
            className="card-copy-btn"
            onClick={(e) => handleCopy(e, value, key)}
            sx={{
              padding: "var(--spacing-2)",
              opacity: copied ? 1 : 0,
              transition: "opacity 0.15s",
              flexShrink: 0,
              color: copied ? "var(--icon-success-main)" : "var(--icon-neutral-main)",
              "&:hover": {
                color: copied ? "var(--icon-success-main)" : "var(--icon-primary-main)",
                backgroundColor: "var(--action-primary-hovered)",
              },
            }}
          >
            {copied
              ? <CheckIcon sx={{ fontSize: "var(--spacing-12)" }} />
              : <ContentCopyIcon sx={{ fontSize: "var(--spacing-12)" }} />}
          </IconButton>
        </Tooltip>
      </Box>
    );
  };

  if (candidates.length === 0) {
    return (
      <Box
        data-testid="candidate-card-list__empty"
        sx={{
          flex: 1,
          minHeight: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "var(--background-paper-main)",
          border: "var(--stroke-1) solid var(--border-neutral-soft)",
          borderRadius: "var(--border-radius-12)",
        }}
      >
        {emptyContent}
      </Box>
    );
  }

  return (
    <Box
      data-testid="candidate-card-list"
      sx={{
        flex: 1,
        minHeight: 0,
        overflowY: "auto",
        display: "flex",
        flexDirection: "column",
        gap: "var(--spacing-8)",
        p: "var(--spacing-8)",
        mx: "calc(var(--spacing-8) * -1)",
        my: 0,
        "&::-webkit-scrollbar": { display: "none" },
        scrollbarWidth: "none",
        msOverflowStyle: "none",
      }}
    >
      {candidates.map((candidate) => {
        const { statusLabel, family } = getStatusMeta(candidate);
        const isActive = activeCandidateRowId === candidate.id;
        const isSelected = selectedIds.has(candidate.id);
        return (
          <Box
            key={candidate.id}
            data-testid={`candidate-card-${candidate.candidateId}`}
            onClick={() => onCandidateClick(candidate)}
            sx={{
              display: "flex",
              gap: "var(--spacing-8)",
              alignItems: "flex-start",
              background: "var(--background-paper-main)",
              border: isActive
                ? `var(--stroke-2) solid var(--border-${accentPrefix}-main)`
                : "var(--stroke-2) solid transparent",
              boxShadow: isActive ? "var(--shadow-3)" : "none",
              borderRadius: "var(--border-radius-12)",
              padding: "var(--spacing-12)",
              cursor: "pointer",
              flexShrink: 0,
              transition: "background 0.12s",
              "&:hover": {
                background: isActive ? "var(--background-paper-main)" : "var(--background-neutral-subtle)",
                borderColor: isActive ? `var(--border-${accentPrefix}-main)` : "var(--border-neutral-soft)",
                "& .card-copy-btn": { opacity: 1 },
              },
            }}
          >
            <Box onClick={(e) => e.stopPropagation()} sx={{ flexShrink: 0, mt: "calc(var(--spacing-4) * -1)" }}>
              <IqorCheckbox
                size="small"
                checked={isSelected}
                onChange={() => onToggleSelect(candidate.id)}
                inputProps={{
                  "aria-label": `Select ${candidate.fullName}`,
                } as any}
                data-testid={`candidate-card__checkbox-${candidate.candidateId}`}
              />
            </Box>
            <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--spacing-4)" }}>
              <Box sx={{ display: "flex", alignItems: "baseline", gap: "var(--spacing-8)", minWidth: 0 }}>
                <Typography
                  data-testid={`candidate-card__name-${candidate.candidateId}`}
                  className="font-style-12"
                  sx={{
                    color: "var(--text-primary-main)",
                    lineHeight: 1.3,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    minWidth: 0,
                  }}
                >
                  {candidate.fullName}
                </Typography>
                <Typography className="font-style-9" sx={{ color: "var(--text-disabled)", lineHeight: 1.3, flexShrink: 0 }}>
                  {candidate.candidateId}
                </Typography>
              </Box>
              <Box sx={{ display: "flex", alignItems: "center", gap: "var(--spacing-8)", flexWrap: "wrap" }}>
                <Box
                  data-testid={`candidate-card__status-chip-${candidate.candidateId}`}
                  className="font-style-8"
                  sx={{
                    display: "inline-flex",
                    alignItems: "center",
                    height: "var(--spacing-20)",
                    px: "var(--spacing-8)",
                    borderRadius: "var(--border-radius-pill)",
                    backgroundColor: `var(--background-extended-${family}-soft)`,
                    color: `var(--text-extended-${family}-hard)`,
                    whiteSpace: "nowrap",
                  }}
                >
                  {statusLabel}
                </Box>
                {candidate.subStatus && (
                  <Box
                    data-testid={`candidate-card__substatus-chip-${candidate.candidateId}`}
                    className="font-style-8"
                    sx={{
                      display: "inline-flex",
                      alignItems: "center",
                      height: "var(--spacing-20)",
                      px: "var(--spacing-8)",
                      borderRadius: "var(--border-radius-pill)",
                      backgroundColor: `var(--background-extended-${family}-subtle)`,
                      color: `var(--text-extended-${family}-main)`,
                      border: `var(--stroke-1) solid var(--border-extended-${family}-soft)`,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {candidate.subStatus}
                  </Box>
                )}
              </Box>
              {candidate.email && renderCopyRow(candidate, candidate.email, "email")}
              {candidate.phone && renderCopyRow(candidate, candidate.phone, "phone")}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}
