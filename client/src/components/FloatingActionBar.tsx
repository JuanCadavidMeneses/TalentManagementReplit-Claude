import { useState, useEffect } from "react";
import { Box, Button, Paper, Typography } from "@mui/material";
import CheckBorderFilledIcon from "@/assets/icons/CheckBorderFilled.svg?url";
import CloseBorderFilledIcon from "@/assets/icons/CloseBorderFilled.svg?url";

const iconMaskSx = (icon: string, size: string) => ({
  width: size,
  height: size,
  backgroundColor: "currentColor",
  mask: `url("${icon}") no-repeat center`,
  maskSize: "contain",
  WebkitMask: `url("${icon}") no-repeat center`,
  WebkitMaskSize: "contain",
  flexShrink: 0,
});

interface SelectionBreakdown {
  type: string;
  count: number;
}

interface FloatingActionBarProps {
  selectedCount: number;
  onApprove?: () => void;
  onReject?: () => void;
  actions?: Array<{
    label: string;
    icon?: React.ReactNode;
    onClick: (...args: unknown[]) => void;
    color?: "primary" | "secondary" | "error" | "warning" | "info" | "success";
    variant?: "contained" | "outlined" | "text";
    ariaLabel?: string;
  }>;
  position?: "relative" | "absolute" | "fixed" | "sticky";
  selectionBreakdown?: SelectionBreakdown[];
}

export function FloatingActionBar({
  selectedCount,
  onApprove,
  onReject,
  actions,
  selectionBreakdown,
}: FloatingActionBarProps) {
  const [sidebarPx, setSidebarPx] = useState(256);

  useEffect(() => {
    const measure = () => {
      const collapsed = localStorage.getItem("sidebarCollapsed") === "true";
      const root = document.documentElement;
      const cs = getComputedStyle(root);
      if (collapsed) {
        const val = cs.getPropertyValue("--spacing-64").trim();
        const temp = document.createElement("div");
        temp.style.width = val;
        temp.style.position = "absolute";
        temp.style.visibility = "hidden";
        document.body.appendChild(temp);
        setSidebarPx(temp.getBoundingClientRect().width);
        document.body.removeChild(temp);
      } else {
        const val = cs.getPropertyValue("--size-sidebar-width").trim();
        const temp = document.createElement("div");
        temp.style.width = val;
        temp.style.position = "absolute";
        temp.style.visibility = "hidden";
        document.body.appendChild(temp);
        setSidebarPx(temp.getBoundingClientRect().width);
        document.body.removeChild(temp);
      }
    };
    measure();
    const interval = setInterval(measure, 500);
    return () => clearInterval(interval);
  }, []);

  if (selectedCount < 1) {
    return null;
  }

  const defaultActions = [
    ...(onApprove
      ? [
          {
            label: "Approve",
            icon: <Box sx={iconMaskSx(CheckBorderFilledIcon, "var(--size-icon-sm)")} />,
            onClick: onApprove,
            color: "success" as const,
            ariaLabel: `Approve ${selectedCount} selected item${selectedCount !== 1 ? "s" : ""}`,
          },
        ]
      : []),
    ...(onReject
      ? [
          {
            label: "Reject",
            icon: <Box sx={iconMaskSx(CloseBorderFilledIcon, "var(--size-icon-sm)")} />,
            onClick: onReject,
            color: "error" as const,
            ariaLabel: `Reject ${selectedCount} selected item${selectedCount !== 1 ? "s" : ""}`,
          },
        ]
      : []),
  ];

  const actionButtons = actions || defaultActions;

  const breakdownText =
    selectionBreakdown && selectionBreakdown.filter((b) => b.count > 0).length > 0
      ? selectionBreakdown
          .filter((b) => b.count > 0)
          .map((b) => `${b.count} ${b.type}`)
          .join(", ")
      : `${selectedCount} Request${selectedCount !== 1 ? "s" : ""}`;

  return (
    <Paper
      elevation={0}
      sx={{
        position: "fixed",
        bottom: "var(--spacing-24)",
        left: `calc(${sidebarPx}px + var(--spacing-24))`,
        right: "var(--spacing-24)",
        zIndex: 1300,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        px: "var(--spacing-24)",
        py: "var(--spacing-12)",
        backgroundColor: "var(--background-paper-main)",
        borderRadius: "var(--border-radius-12)",
        boxShadow: "var(--shadow-5)",
        animation: "floatingBarSlideUp 0.3s ease-out",
        "@keyframes floatingBarSlideUp": {
          from: { opacity: 0, transform: "translateY(100%)" },
          to: { opacity: 1, transform: "translateY(0)" },
        },
      }}
      data-testid="floating-action-bar"
    >
      <Box sx={{ display: "flex", flexDirection: "column", gap: "var(--spacing-2)" }}>
        <Typography
          className="font-style-11"
          sx={{ color: "var(--text-primary-soft)", fontWeight: "var(--font-weight-semibold)" }}
        >
          Selected
        </Typography>
        <Typography className="font-style-14" sx={{ color: "var(--text-primary-main)" }}>
          {breakdownText}
        </Typography>
      </Box>

      <Box sx={{ display: "flex", gap: "var(--spacing-12)", alignItems: "center" }}>
        {actionButtons.map((action, index) => (
          <Button
            key={index}
            variant={action.variant ?? "contained"}
            size="large"
            startIcon={action.icon}
            onClick={action.onClick}
            disableElevation
            data-testid={`floating-action-${action.label.toLowerCase().replace(/\s+/g, "-")}`}
            aria-label={action.ariaLabel || action.label}
            sx={{
              textTransform: "none",
              fontFamily: "var(--font-family)",
              fontSize: "var(--font-size-5)",
              fontWeight: "var(--font-weight-medium)",
              borderRadius: "var(--border-radius-pill)",
              px: "var(--spacing-16)",
              boxShadow: "none",
              transition: "all 0.15s ease",
              "&:focus-visible": {
                outline: "var(--stroke-1-5) solid var(--action-primary-selected)",
                outlineOffset: "var(--spacing-2)",
              },
              // contained variants
              ...(action.variant !== "outlined" && action.variant !== "text" && action.color === "success" && {
                backgroundColor: "var(--background-success-main)",
                color: "var(--text-softer)",
                "&:hover": { backgroundColor: "var(--action-success-hovered)", color: "var(--text-success-hard)", boxShadow: "none" },
              }),
              ...(action.variant !== "outlined" && action.variant !== "text" && action.color === "error" && {
                backgroundColor: "var(--background-error-main)",
                color: "var(--text-softer)",
                "&:hover": { backgroundColor: "var(--action-error-hovered)", color: "var(--text-error-hard)", boxShadow: "none" },
              }),
              ...(action.variant !== "outlined" && action.variant !== "text" && action.color === "primary" && {
                backgroundColor: "var(--background-primary-main)",
                color: "var(--text-softer)",
                "&:hover": { backgroundColor: "var(--action-primary-hovered-surface)", color: "var(--text-primary-main)", boxShadow: "none" },
              }),
              ...(action.variant !== "outlined" && action.variant !== "text" && action.color === "secondary" && {
                backgroundColor: "transparent",
                color: "var(--text-neutral-main)",
                border: "var(--stroke-1) solid var(--border-neutral-soft)",
                "&:hover": { backgroundColor: "var(--background-neutral-subtle)", color: "var(--text-primary-main)", border: "var(--stroke-1) solid var(--border-neutral-main)", boxShadow: "none" },
              }),
              // outlined variant
              ...(action.variant === "outlined" && action.color === "primary" && {
                backgroundColor: "transparent",
                color: "var(--text-primary-main)",
                border: "var(--stroke-1) solid var(--border-primary-main)",
                "&:hover": { backgroundColor: "var(--action-primary-hovered-surface)", boxShadow: "none" },
              }),
              ...(action.variant === "outlined" && action.color === "error" && {
                backgroundColor: "transparent",
                color: "var(--text-error-main)",
                border: "var(--stroke-1) solid var(--border-error-main)",
                "&:hover": { backgroundColor: "var(--action-error-hovered-surface)", boxShadow: "none" },
              }),
              // text variant
              ...(action.variant === "text" && {
                backgroundColor: "transparent",
                border: "none",
                color: "var(--text-neutral-main)",
                "&:hover": { backgroundColor: "var(--background-neutral-subtle)", color: "var(--text-primary-main)", boxShadow: "none" },
              }),
            }}
          >
            {action.label}
          </Button>
        ))}
      </Box>
    </Paper>
  );
}
