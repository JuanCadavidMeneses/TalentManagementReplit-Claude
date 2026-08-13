import { useState } from "react";
import {
  Box,
  Divider,
  IconButton,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Popover,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import IQorAppsBorderFilledIcon from "@/assets/icons/iQorAppsBorderFilled.svg";
import HomeBorderFilledIcon from "@/assets/icons/HomeBorderFilled.svg";
import AttendanceBorderFilledIcon from "@/assets/icons/AttendanceBorderFilled.svg";
import CoachingBorderFilledIcon from "@/assets/icons/CoachingBorderFilled.svg";
import MonitoringBorderFilledIcon from "@/assets/icons/monitoringBorderFilled.svg";
import HumanResourcesBorderFilledIcon from "@/assets/icons/HumanResourcesBorderFilled.svg";
import RecruitingBorderFilledIcon from "@/assets/icons/RecruitingBorderFilled.svg";
import GlobalLearningBorderFilledIcon from "@/assets/icons/GlobalLearningBorderFilled.svg";

const POPOVER_ID = "app-launcher-popover";

// ---------------------------------------------------------------------------
// Status model
// ---------------------------------------------------------------------------

/** The three mutually exclusive display states for an app launcher item. */
export type AppItemStatus = "default" | "active" | "disabled";

// ---------------------------------------------------------------------------
// App-item shape
// ---------------------------------------------------------------------------

export interface HubAppItem {
  label: string;
  /** SVG asset URL (use an imported SVG path). */
  icon: string;
  id: string;
  /** When true, the item is always rendered as disabled regardless of activeAppLabel. */
  disabled?: boolean;
  /** External URL opened in a new tab when clicked. Omit for the current (active) app. */
  externalUrl?: string;
}

// ---------------------------------------------------------------------------
// Default app list (exported so callers can reference or extend it)
// ---------------------------------------------------------------------------

export const DEFAULT_IQOR_APPS: HubAppItem[] = [
  { label: "Hub Home", icon: HomeBorderFilledIcon, id: "hub-home", externalUrl: "#" },
  { label: "Attendance", icon: AttendanceBorderFilledIcon, id: "attendance", externalUrl: "#" },
  { label: "Coaching", icon: CoachingBorderFilledIcon, id: "coaching", externalUrl: "#" },
  { label: "Quality", icon: MonitoringBorderFilledIcon, id: "quality", externalUrl: "#" },
  { label: "Human Resources", icon: HumanResourcesBorderFilledIcon, id: "human-resources", externalUrl: "#" },
  { label: "Talent Management", icon: RecruitingBorderFilledIcon, id: "recruiting" },
  { label: "Learning & Development", icon: GlobalLearningBorderFilledIcon, id: "learning-development", externalUrl: "#" },
];

// ---------------------------------------------------------------------------
// Status resolver
// ---------------------------------------------------------------------------

/**
 * Derives the display status for a single app item.
 * Priority: disabled flag > label match with activeAppLabel > default.
 */
function resolveItemStatus(item: HubAppItem, activeAppLabel: string): AppItemStatus {
  if (item.disabled) return "disabled";
  if (item.label === activeAppLabel) return "active";
  return "default";
}

// ---------------------------------------------------------------------------
// Token maps per status
// ---------------------------------------------------------------------------

const iconColorByStatus: Record<AppItemStatus, string> = {
  active: "var(--icon-softer)",
  disabled: "var(--icon-disabled)",
  default: "var(--icon-primary-main)",
};

const textColorByStatus: Record<AppItemStatus, string> = {
  active: "var(--text-softer) !important",
  disabled: "var(--text-disabled)",
  default: "var(--text-primary-main)",
};

const bgByStatus: Record<AppItemStatus, string> = {
  active: "var(--action-primary-selected)",
  disabled: "transparent",
  default: "transparent",
};

const hoverBgByStatus: Record<AppItemStatus, string> = {
  active: "var(--action-primary-selected)",
  disabled: "transparent",
  default: "var(--action-primary-hovered)",
};

// ---------------------------------------------------------------------------
// Component props
// ---------------------------------------------------------------------------

export interface AppLauncherProps {
  /** The list of apps to display in the launcher. Defaults to DEFAULT_IQOR_APPS. */
  apps?: HubAppItem[];
  /**
   * Label of the currently active/open app.
   * The matching item is rendered with the "active" status.
   */
  activeAppLabel?: string;
  isCollapsed?: boolean;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function AppLauncher({
  apps = DEFAULT_IQOR_APPS,
  activeAppLabel = "Talent Management",
}: AppLauncherProps) {
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
  const open = Boolean(anchorEl);

  return (
    <>
      <Tooltip arrow title="iQor Apps" placement="right">
        <IconButton
          onClick={(e) => setAnchorEl(e.currentTarget)}
          aria-label="iQor Apps"
          aria-haspopup="true"
          aria-expanded={open}
          aria-controls={open ? POPOVER_ID : undefined}
          data-testid="app-launcher-button"
          sx={{
            width: "var(--spacing-32)",
            height: "var(--spacing-32)",
            padding: "var(--spacing-4)",
            bgcolor: open ? "var(--action-primary-hovered)" : "transparent",
            borderRadius: "var(--border-radius-pill)",
            flexShrink: 0,
            transition: "all 0.2s ease",
            "&:hover": { bgcolor: "var(--action-primary-hovered)" },
          }}
        >
          <Box
            sx={{
              width: "var(--spacing-24)",
              height: "var(--spacing-24)",
              backgroundColor: "var(--icon-primary-main)",
              mask: `url("${IQorAppsBorderFilledIcon}") no-repeat center`,
              maskSize: "contain",
              WebkitMask: `url("${IQorAppsBorderFilledIcon}") no-repeat center`,
              WebkitMaskSize: "contain",
            }}
          />
        </IconButton>
      </Tooltip>

      <Popover
        id={POPOVER_ID}
        data-testid="app-launcher__popover"
        open={open}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
        transformOrigin={{ vertical: "top", horizontal: "left" }}
        slotProps={{
          paper: {
            sx: {
              mt: "var(--spacing-4)",
              borderRadius: "var(--border-radius-12)",
              backgroundColor: "var(--background-paper-main)",
              boxShadow: "var(--shadow-3)",
              border: "none",
              width: "var(--spacing-320)",
              maxHeight: "none",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
            },
          },
        }}
      >
        <Box
          sx={{
            px: "var(--spacing-16)",
            pt: "var(--spacing-16)",
            pb: "var(--spacing-8)",
            flexShrink: 0,
          }}
        >
          <Typography
            className="font-style-14"
            sx={{ color: "var(--text-primary-hard)" }}
          >
            iQor Apps
          </Typography>
        </Box>

        <Divider
          sx={{
            borderColor: "var(--border-primary-subtle)",
            mx: "var(--spacing-12)",
            flexShrink: 0,
          }}
        />

        <Stack
          data-testid="app-launcher__app-list"
          sx={{
            gap: "var(--spacing-4)",
            p: "var(--spacing-8)",
            overflowY: "auto",
            flex: 1,
            scrollbarWidth: "thin",
            scrollbarColor: "var(--background-primary-soft) transparent",
          }}
        >
          {apps.map((app) => {
            const status = resolveItemStatus(app, activeAppLabel);
            const isDisabled = status === "disabled";
            const isActive = status === "active";

            return (
              <ListItemButton
                key={app.id}
                role="menuitem"
                data-testid={`app-launcher-item-${app.id}`}
                disabled={isDisabled}
                aria-current={isActive ? "page" : undefined}
                onClick={() => {
                  if (isDisabled) return;
                  if (!isActive && app.externalUrl && app.externalUrl !== "#") {
                    window.open(app.externalUrl, "_blank", "noopener,noreferrer");
                  }
                  setAnchorEl(null);
                }}
                sx={{
                  bgcolor: bgByStatus[status],
                  borderRadius: "var(--border-radius-12)",
                  px: "var(--spacing-16)",
                  py: "var(--spacing-8)",
                  gap: "var(--spacing-12)",
                  cursor: isDisabled ? "not-allowed" : "pointer",
                  pointerEvents: isDisabled ? "none" : "auto",
                  "&:hover": { bgcolor: hoverBgByStatus[status] },
                  "&.Mui-disabled": { bgcolor: "transparent", opacity: 1 },
                }}
              >
                <ListItemIcon sx={{ minWidth: "var(--spacing-24)" }}>
                  <Box
                    sx={{
                      width: "var(--spacing-24)",
                      height: "var(--spacing-24)",
                      backgroundColor: iconColorByStatus[status],
                      mask: `url("${app.icon}") no-repeat center`,
                      maskSize: "contain",
                      WebkitMask: `url("${app.icon}") no-repeat center`,
                      WebkitMaskSize: "contain",
                    }}
                  />
                </ListItemIcon>

                <ListItemText
                  primary={app.label}
                  primaryTypographyProps={{ className: "font-style-11" }}
                  sx={{
                    overflow: "hidden",
                    "& .MuiListItemText-primary": {
                      color: textColorByStatus[status],
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    },
                  }}
                />
              </ListItemButton>
            );
          })}
        </Stack>
      </Popover>
    </>
  );
}
