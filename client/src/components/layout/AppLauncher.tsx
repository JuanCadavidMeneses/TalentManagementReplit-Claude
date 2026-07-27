import { useState } from "react";
import {
  Box,
  IconButton,
  Popover,
  Stack,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  Divider,
  Tooltip,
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

interface HubAppItem {
  label: string;
  icon: string;
  id: string;
  disabled?: boolean;
  externalUrl?: string;
  active?: boolean;
}

const hubApps: HubAppItem[] = [
  { label: "Hub Home", icon: HomeBorderFilledIcon, id: "hub-home", externalUrl: "#" },
  { label: "Attendance", icon: AttendanceBorderFilledIcon, id: "attendance", externalUrl: "#" },
  { label: "Coaching", icon: CoachingBorderFilledIcon, id: "coaching", externalUrl: "#" },
  { label: "Quality", icon: MonitoringBorderFilledIcon, id: "quality", externalUrl: "#" },
  { label: "Human Resources", icon: HumanResourcesBorderFilledIcon, id: "human-resources", externalUrl: "#" },
  { label: "Talent", icon: RecruitingBorderFilledIcon, id: "recruiting", active: true },
  { label: "Learning & Development", icon: GlobalLearningBorderFilledIcon, id: "learning-development", externalUrl: "#" },
];

interface AppLauncherProps {
  isCollapsed?: boolean;
}

export default function AppLauncher({ isCollapsed = false }: AppLauncherProps) {
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
  const open = Boolean(anchorEl);

  const handleOpen = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleItemClick = (item: HubAppItem) => {
    if (item.disabled || item.active) {
      handleClose();
      return;
    }
    if (item.externalUrl && item.externalUrl !== "#") {
      window.open(item.externalUrl, "_blank", "noopener,noreferrer");
    }
    handleClose();
  };

  return (
    <>
      <Tooltip title="iQor Apps" placement="right" disableHoverListener={!isCollapsed}>
        <IconButton
          onClick={handleOpen}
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
            transition: "all 0.2s ease",
            flexShrink: 0,
            "&:hover": {
              bgcolor: "var(--action-primary-hovered)",
            },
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
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        data-testid="app-launcher__popover"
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
              width: "auto",
              minWidth: "var(--spacing-320)",
              maxHeight: "none",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
            },
          },
        }}
      >
        <Box sx={{ px: "var(--spacing-16)", pt: "var(--spacing-16)", pb: "var(--spacing-8)", flexShrink: 0 }}>
          <Typography
            className="font-style-14"
            sx={{ color: "var(--text-primary-hard)" }}
          >
            iQor Apps
          </Typography>
        </Box>
        <Divider sx={{ borderColor: "var(--border-primary-subtle)", mx: "var(--spacing-12)", flexShrink: 0 }} />
        <Stack
          sx={{
            gap: "var(--spacing-4)",
            p: "var(--spacing-8)",
            overflowY: "auto",
            flex: 1,
            scrollbarWidth: "thin",
            scrollbarColor: "var(--background-primary-soft) transparent",
          }}
        >
          {hubApps.map((app) => {
            const isActive = app.active === true;
            const isDisabled = app.disabled === true;
            return (
              <ListItemButton
                key={app.id}
                role="menuitem"
                disabled={isDisabled}
                onClick={() => handleItemClick(app)}
                aria-current={isActive ? "page" : undefined}
                data-testid={`app-launcher-item-${app.id}`}
                sx={{
                  bgcolor: isActive
                    ? "var(--action-primary-selected)"
                    : "var(--background-paper-main)",
                  borderRadius: "var(--border-radius-12)",
                  px: "var(--spacing-16)",
                  py: "var(--spacing-8)",
                  gap: "var(--spacing-8)",
                  minHeight: "auto",
                  height: "auto",
                  "&:hover": {
                    bgcolor: isActive
                      ? "var(--action-primary-selected)"
                      : "var(--action-primary-hovered)",
                  },
                  "&.Mui-disabled": {
                    bgcolor: "var(--background-paper-main)",
                    opacity: 1,
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: "var(--spacing-24)" }}>
                  <Box
                    sx={{
                      width: "var(--spacing-24)",
                      height: "var(--spacing-24)",
                      backgroundColor: isDisabled
                        ? "var(--icon-disabled)"
                        : isActive
                          ? "var(--icon-softer)"
                          : "var(--icon-primary-main)",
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
                    flex: "0 0 auto",
                    "& .MuiListItemText-primary": {
                      color: isDisabled
                        ? "var(--text-disabled)"
                        : isActive
                          ? "var(--text-softer) !important"
                          : "var(--text-primary-main)",
                      whiteSpace: "nowrap",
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
