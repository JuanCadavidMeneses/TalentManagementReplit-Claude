import React from "react";
import { Box, Typography, Popover, Tooltip, IconButton } from "@mui/material";
import ArrowDropDownUrl from "@/assets/icons/ArrowDropDownBorderFilled.svg?url";
import CloseBorderFilledUrl from "@/assets/icons/CloseBorderFilled.svg?url";

export interface TypeOption {
  key: string;
  mode: string;
  label: string;
  count: number;
  iconUrl?: string;
  colors: {
    selectedBg: string;
    selectedIconBg: string;
    selectedIconColor: string;
    selectedText: string;
    unselectedBg: string;
  };
}

export interface StageOption {
  label: string;
  status: string;
  count: number;
}

export interface PillStyle {
  bg: string;
  text: string;
  icon: string;
}

export interface CandidateNavigationBarProps {
  typologyOptions?: TypeOption[];
  stageOptions?: StageOption[];
  selectedMode?: string | null;
  selectedStage?: string | null;
  onModeChange?: (mode: string) => void;
  onStageChange?: (status: string | null) => void;
  pillStyle?: PillStyle;
  candidateName?: string;
  onClose?: () => void;
  closeBtnColor?: string;
  closeBtnHoverBg?: string;
}

const iconMask = (url: string, size = "20px", color = "var(--icon-primary-main)") => ({
  width: size,
  height: size,
  backgroundColor: color,
  mask: `url("${url}") no-repeat center`,
  maskSize: "contain",
  WebkitMask: `url("${url}") no-repeat center`,
  WebkitMaskSize: "contain",
  display: "inline-block",
  flexShrink: 0,
});

const popoverPaperSx = {
  mt: "var(--spacing-4)",
  p: "var(--spacing-4)",
  borderRadius: "var(--border-radius-12)",
  boxShadow: "var(--shadow-4)",
  display: "flex",
  flexDirection: "column" as const,
  gap: "var(--spacing-2)",
  minWidth: "220px",
};

export const CandidateNavigationBar: React.FC<CandidateNavigationBarProps> = ({
  typologyOptions = [],
  stageOptions = [],
  selectedMode,
  selectedStage,
  onModeChange,
  onStageChange,
  pillStyle,
  candidateName,
  onClose,
  closeBtnColor,
  closeBtnHoverBg,
}) => {
  const pillBg   = pillStyle?.bg   ?? "var(--background-primary-soft)";
  const pillText = pillStyle?.text ?? "var(--text-harder)";
  const pillIcon = pillStyle?.icon ?? "var(--icon-primary-main)";
  const closeColor   = closeBtnColor   ?? "var(--icon-neutral-main)";
  const closeHoverBg = closeBtnHoverBg ?? "var(--action-primary-hovered)";

  const [typeAnchor, setTypeAnchor]   = React.useState<null | HTMLElement>(null);
  const [stageAnchor, setStageAnchor] = React.useState<null | HTMLElement>(null);

  const activeType  = typologyOptions.find((o) => o.mode === selectedMode);
  const activeStage = stageOptions.find((s) => s.status === selectedStage);
  const showStages  = selectedMode && selectedMode !== "NotAssigned" && stageOptions.length > 0;

  const pillTextStyle = {
    fontFamily: "var(--font-family)",
    fontSize: "var(--font-size-6)",
    fontWeight: "var(--font-weight-regular)",
    color: pillText,
    whiteSpace: "nowrap" as const,
  };

  const separatorStyle = {
    fontFamily: "var(--font-family)",
    fontSize: "var(--font-size-6)",
    fontWeight: "var(--font-weight-regular)",
    color: pillText,
  };

  const optionRowBase = {
    display: "flex",
    alignItems: "center",
    px: "var(--spacing-12)",
    py: "var(--spacing-8)",
    borderRadius: "var(--border-radius-8)",
    cursor: "pointer",
  };

  const optionLabelStyle = {
    fontFamily: "var(--font-family)",
    fontSize: "var(--font-size-6)",
    fontWeight: "var(--font-weight-regular)",
    whiteSpace: "nowrap" as const,
  };

  return (
    <Box
      data-testid="candidate-navigation-bar__wrapper"
      sx={{ px: "var(--spacing-8)", py: "var(--spacing-8)" }}
    >
      {/* Pill */}
      <Box
        data-testid="candidate-navigation-bar__root"
        sx={{
          display: "flex",
          alignItems: "center",
          px: "var(--spacing-16)",
          backgroundColor: pillBg,
          borderRadius: "var(--border-radius-pill)",
          height: "56px",
          minHeight: "56px",
          maxHeight: "56px",
        }}
      >
        {/* Left — type + stage selectors */}
        <Box sx={{ display: "flex", alignItems: "center", gap: "var(--spacing-8)", flex: 1 }}>

          {/* Type selector */}
          {typologyOptions.length > 0 && (
            <>
              <Box
                data-testid="candidate-navigation-bar__type-btn"
                onClick={(e) => setTypeAnchor(e.currentTarget)}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--spacing-4)",
                  cursor: "pointer",
                  "&:hover p": { textDecoration: "underline" },
                }}
              >
                <Typography sx={pillTextStyle}>
                  {activeType?.label ?? "Select Type"}
                </Typography>
                <Box component="span" sx={iconMask(ArrowDropDownUrl, "16px", pillIcon)} />
              </Box>

              <Popover
                data-testid="candidate-navigation-bar__type-popover"
                open={Boolean(typeAnchor)}
                anchorEl={typeAnchor}
                onClose={() => setTypeAnchor(null)}
                anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
                transformOrigin={{ vertical: "top", horizontal: "left" }}
                slotProps={{ paper: { sx: popoverPaperSx } }}
              >
                {typologyOptions.map((opt) => {
                  const isSelected = opt.mode === selectedMode;
                  return (
                    <Box
                      key={opt.key}
                      data-testid={`candidate-navigation-bar__type-option-${opt.key}`}
                      onClick={() => { onModeChange?.(opt.mode); setTypeAnchor(null); }}
                      sx={{
                        ...optionRowBase,
                        backgroundColor: isSelected ? "var(--background-primary-main)" : "transparent",
                        "&:hover": {
                          backgroundColor: isSelected
                            ? "var(--background-primary-main)"
                            : "var(--action-primary-hovered)",
                        },
                      }}
                    >
                      <Typography sx={{
                        ...optionLabelStyle,
                        color: isSelected ? "var(--text-softer)" : "var(--text-primary-main)",
                        fontWeight: isSelected ? "var(--font-weight-semibold)" : "var(--font-weight-regular)",
                      }}>
                        {opt.label}
                      </Typography>
                    </Box>
                  );
                })}
              </Popover>
            </>
          )}

          {/* Separator */}
          {showStages && (
            <Typography sx={separatorStyle}>›</Typography>
          )}

          {/* Stage selector */}
          {showStages && (
            <>
              <Box
                data-testid="candidate-navigation-bar__stage-btn"
                onClick={(e) => setStageAnchor(e.currentTarget)}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--spacing-4)",
                  cursor: "pointer",
                  "&:hover p": { textDecoration: "underline" },
                }}
              >
                <Typography sx={pillTextStyle}>
                  {activeStage ? activeStage.label : "All Stages"}
                </Typography>
                <Box component="span" sx={iconMask(ArrowDropDownUrl, "16px", pillIcon)} />
              </Box>

              <Popover
                data-testid="candidate-navigation-bar__stage-popover"
                open={Boolean(stageAnchor)}
                anchorEl={stageAnchor}
                onClose={() => setStageAnchor(null)}
                anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
                transformOrigin={{ vertical: "top", horizontal: "left" }}
                slotProps={{ paper: { sx: popoverPaperSx } }}
              >
                {/* All Stages */}
                <Box
                  data-testid="candidate-navigation-bar__stage-option-all"
                  onClick={() => { onStageChange?.(null); setStageAnchor(null); }}
                  sx={{
                    ...optionRowBase,
                    backgroundColor: !selectedStage ? "var(--background-primary-main)" : "transparent",
                    "&:hover": {
                      backgroundColor: !selectedStage
                        ? "var(--background-primary-main)"
                        : "var(--action-primary-hovered)",
                    },
                  }}
                >
                  <Typography sx={{
                    ...optionLabelStyle,
                    color: !selectedStage ? "var(--text-softer)" : "var(--text-primary-main)",
                    fontWeight: !selectedStage ? "var(--font-weight-semibold)" : "var(--font-weight-regular)",
                  }}>
                    All Stages
                  </Typography>
                </Box>

                {stageOptions.map((opt) => {
                  const isSelected = opt.status === selectedStage;
                  const isRejected = opt.status === "Rejected / Withdraw";
                  return (
                    <Box
                      key={opt.status}
                      data-testid={`candidate-navigation-bar__stage-option-${opt.status.replace(/\s+/g, "-").toLowerCase()}`}
                      onClick={() => { onStageChange?.(opt.status); setStageAnchor(null); }}
                      sx={{
                        ...optionRowBase,
                        backgroundColor: isSelected ? "var(--background-primary-main)" : "transparent",
                        "&:hover": {
                          backgroundColor: isSelected
                            ? "var(--background-primary-main)"
                            : isRejected
                              ? "var(--background-error-subtle)"
                              : "var(--action-primary-hovered)",
                        },
                      }}
                    >
                      <Typography sx={{
                        ...optionLabelStyle,
                        color: isSelected
                          ? "var(--text-softer)"
                          : isRejected
                            ? "var(--text-error-main)"
                            : "var(--text-primary-main)",
                        fontWeight: isSelected ? "var(--font-weight-semibold)" : "var(--font-weight-regular)",
                      }}>
                        {opt.label}
                      </Typography>
                    </Box>
                  );
                })}
              </Popover>
            </>
          )}
        </Box>

        {/* Right — candidate name + close button */}
        <Box sx={{ display: "flex", alignItems: "center", gap: "var(--spacing-8)", flexShrink: 0 }}>
          {candidateName && (
            <Typography
              data-testid="candidate-navigation-bar__candidate-name"
              sx={{
                fontFamily: "var(--font-family)",
                fontSize: "var(--font-size-6)",
                fontWeight: "var(--font-weight-semibold)",
                color: pillText,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                maxWidth: "200px",
              }}
            >
              {candidateName}
            </Typography>
          )}
          {onClose && (
            <Tooltip arrow data-testid="candidate-navigation-bar__close-tooltip" title="Close">
              <IconButton
                data-testid="candidate-navigation-bar__close-btn"
                onClick={onClose}
                sx={{
                  width: "var(--spacing-32)",
                  height: "var(--spacing-32)",
                  "&:hover": { background: closeHoverBg },
                }}
              >
                <Box component="span" sx={iconMask(CloseBorderFilledUrl, "var(--spacing-16)", closeColor)} />
              </IconButton>
            </Tooltip>
          )}
        </Box>
      </Box>
    </Box>
  );
};

export default CandidateNavigationBar;
