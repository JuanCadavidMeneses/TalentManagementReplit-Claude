import {
  Box,
  Drawer,
  IconButton,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import LeftSidebarOpenBorderFilledIcon from "@/assets/icons/LeftSidebarOpenBorderFilled.svg";
import LeftSidebarCloseBorderFilledIcon from "@/assets/icons/LeftSidebarCloseBorderFilled.svg";
import AdminBorderFilledIcon from "@/assets/icons/AdminBorderFilled.svg";
import ApprovalBorderFilledIcon from "@/assets/icons/ApprovalBorderFilled.svg";
import RequisitionsBorderFilledIcon from "@/assets/icons/RequisitionsBorderFilled.svg";
import TalentPipelineBorderFilledIcon from "@/assets/icons/TalentPipelineBorderFilled.svg";
import UserSecurityBorderFilledIcon from "@/assets/icons/UserSecurityBorderFilled.svg";
import LogoTalentRedNavy from "@/assets/logos/LogoTalentManagementRedNavy.png";
import LogoTalentRedWhite from "@/assets/logos/LogoTalentRedWhite.png";
import IQorIconMain from "@/assets/logos/iQorIconMain.png";
import AppLauncher from "./AppLauncher";

const EXPANDED_WIDTH = "var(--spacing-256)";
const COLLAPSED_WIDTH = "var(--spacing-56)";

export interface MenuItem {
  icon?: string;
  label?: string;
  id: string;
  text?: string;
  iconName?: string;
  disabled?: boolean;
  disabledTooltip?: string;
}

const defaultNavigationItems: MenuItem[] = [
  {
    icon: RequisitionsBorderFilledIcon,
    label: "Requisitions",
    id: "recruiting",
  },
  {
    icon: TalentPipelineBorderFilledIcon,
    label: "Talent Pipeline",
    id: "talent-pipeline",
  },
  {
    icon: ApprovalBorderFilledIcon,
    label: "Offer Approvals",
    id: "approvals",
  },
  {
    icon: AdminBorderFilledIcon,
    label: "Admin",
    id: "admin",
  },
  {
    icon: UserSecurityBorderFilledIcon,
    label: "Role Management",
    id: "role-management",
  },
];

interface SideNavProps {
  selectedItem?: string;
  onItemClick?: (id: string) => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  hideToggleButton?: boolean;
  menuItems?: MenuItem[];
  footerContent?: React.ReactNode;
}

export function SideNav({
  selectedItem,
  onItemClick,
  collapsed = false,
  onToggleCollapse,
  hideToggleButton = false,
  menuItems,
  footerContent,
}: SideNavProps) {
  const navigationItems = menuItems || defaultNavigationItems;

  const toggleButton = !hideToggleButton && (
    <Tooltip arrow title={collapsed ? "Expand" : "Collapse"} placement="right">
      <IconButton
        onClick={onToggleCollapse}
        data-testid={
          collapsed ? "button-expand-sidebar" : "button-collapse-sidebar"
        }
        sx={{
          width: "var(--spacing-32)",
          height: "var(--spacing-32)",
          padding: "var(--spacing-4)",
          bgcolor: "transparent",
          borderRadius: "var(--border-radius-pill)",
          transition: "all 0.2s ease",
          "&:hover": {
            bgcolor: "var(--action-primary-hovered)",
          },
          "&:active": {
            transform: "scale(0.95)",
          },
        }}
      >
        <Box
          component="img"
          src={
            collapsed
              ? LeftSidebarOpenBorderFilledIcon
              : LeftSidebarCloseBorderFilledIcon
          }
          alt={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          sx={{
            width: "var(--spacing-24)",
            height: "var(--spacing-24)",
            pointerEvents: "none",
          }}
        />
      </IconButton>
    </Tooltip>
  );

  return (
    <Drawer
      variant="permanent"
      data-testid="side-nav__drawer"
      sx={{
        width: collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH,
        flexShrink: 0,
        transition: "width 0.3s ease",
        "& .MuiDrawer-paper": {
          width: collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH,
          boxSizing: "border-box",
          backgroundColor: "var(--background-paper-main)",
          border: "none",
          boxShadow: "none",
          transition: "width 0.3s ease",
          overflow: "visible",
        },
      }}
    >
      <Box
        sx={{
          width: collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH,
          height: "100vh",
          bgcolor: "var(--background-paper-main)",
          py: "var(--spacing-16)",
          px: collapsed ? "var(--spacing-4)" : "var(--spacing-16)",
          transition: "all 0.3s ease",
          display: "flex",
          flexDirection: "column",
          overflowY: "auto",
          overflowX: "hidden",
          "&::-webkit-scrollbar": {
            width: "var(--spacing-4)",
          },
          "&::-webkit-scrollbar-track": {
            background: "transparent",
          },
          "&::-webkit-scrollbar-thumb": {
            background: "transparent",
            borderRadius: "var(--border-radius-8)",
          },
          "&:hover::-webkit-scrollbar-thumb": {
            background: "var(--background-primary-soft)",
          },
          scrollbarWidth: "thin",
          scrollbarColor: "transparent transparent",
          "&:hover": {
            scrollbarColor: "var(--background-primary-soft) transparent",
          },
        }}
      >
        <Box
          component="header"
          data-testid="side-nav__header"
          sx={{
            display: "flex",
            flexDirection: collapsed ? "column" : "row",
            alignItems: "center",
            justifyContent: collapsed ? "center" : "space-between",
            minHeight: "var(--spacing-56)",
            mb: "var(--spacing-24)",
            px: collapsed ? 0 : "var(--spacing-4)",
            gap: "var(--spacing-8)",
          }}
        >
          {collapsed ? (
            <Stack spacing="var(--spacing-8)" alignItems="center">
              <AppLauncher isCollapsed={collapsed} />
              <Box
                component="img"
                src={IQorIconMain}
                alt="iQor"
                sx={{
                  height: "var(--spacing-24)",
                  width: "auto",
                  flexShrink: 0,
                  display: "block",
                }}
              />
              {toggleButton}
            </Stack>
          ) : (
            <>
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--spacing-8)",
                  minWidth: 0,
                  "& .logo-light": { display: "block" },
                  "& .logo-dark": { display: "none" },
                  ".dark-theme & .logo-light": { display: "none" },
                  ".dark-theme & .logo-dark": { display: "block" },
                }}
              >
                <AppLauncher isCollapsed={collapsed} />
                <img
                  className="logo-light"
                  src={LogoTalentRedNavy}
                  alt="iQor Talent App"
                  style={{
                    height: "var(--spacing-24)",
                    width: "auto",
                    flexShrink: 0,
                  }}
                />
                <img
                  className="logo-dark"
                  src={LogoTalentRedWhite}
                  alt="iQor Talent App"
                  style={{
                    height: "var(--spacing-24)",
                    width: "auto",
                    flexShrink: 0,
                  }}
                />
              </Box>
              {toggleButton}
            </>
          )}
        </Box>

        <Stack
          data-testid="side-nav__items"
          sx={{ gap: "var(--spacing-4)", flex: 1 }}
          alignItems={collapsed ? "center" : "stretch"}
        >
          {navigationItems.map((item, index) => {
            const isSelected = selectedItem === item.id;
            const isDisabled = !!item.disabled;

            if (collapsed) {
              return (
                <Tooltip
                  arrow
                  key={index}
                  title={
                    <Typography className="font-style-9">
                      {isDisabled
                        ? item.disabledTooltip || item.label
                        : item.label}
                    </Typography>
                  }
                  placement="right"
                >
                  <span>
                    <IconButton
                      onClick={() => {
                        if (!isDisabled) onItemClick?.(item.id);
                      }}
                      disabled={isDisabled}
                      sx={{
                        width: "var(--spacing-44)",
                        height: "var(--spacing-44)",
                        borderRadius: "var(--border-radius-12) !important",
                        bgcolor: isSelected
                          ? "var(--action-primary-selected)"
                          : "transparent",
                        transition: "all 0.2s ease",
                        "&:hover": {
                          bgcolor: isSelected
                            ? "var(--action-primary-selected)"
                            : "var(--action-primary-hovered)",
                        },
                        "&.Mui-disabled": {
                          opacity: 1,
                          bgcolor: "transparent",
                        },
                      }}
                      data-testid={`nav-collapsed-${(item.label || item.text || "").toLowerCase().replace(/\s/g, "-")}`}
                    >
                      <Box
                        sx={{
                          width: "var(--spacing-24)",
                          height: "var(--spacing-24)",
                          backgroundColor: isDisabled
                            ? "var(--icon-disabled)"
                            : isSelected
                              ? "var(--icon-softer)"
                              : "var(--icon-primary-main)",
                          mask: `url("${item.icon}") no-repeat center`,
                          maskSize: "contain",
                          WebkitMask: `url("${item.icon}") no-repeat center`,
                          WebkitMaskSize: "contain",
                          transition: "background-color 0.2s ease",
                        }}
                      />
                    </IconButton>
                  </span>
                </Tooltip>
              );
            }

            const button = (
              <ListItemButton
                key={index}
                onClick={() => {
                  if (!isDisabled) onItemClick?.(item.id);
                }}
                disabled={isDisabled}
                sx={{
                  bgcolor: isSelected
                    ? "var(--action-primary-selected)"
                    : "var(--background-paper-main)",
                  borderRadius: "var(--border-radius-12)",
                  px: "var(--spacing-16)",
                  py: "var(--spacing-12)",
                  gap: "var(--spacing-8)",
                  flexGrow: 0,
                  transition: "all 0.2s ease",
                  "&:hover": {
                    bgcolor: isSelected
                      ? "var(--action-primary-selected)"
                      : "var(--action-primary-hovered)",
                  },
                  "&.Mui-disabled": {
                    opacity: 1,
                    bgcolor: "var(--background-paper-main)",
                    cursor: "not-allowed",
                  },
                }}
                data-testid={`nav-${(item.label || item.text || "").toLowerCase().replace(/\s/g, "-")}`}
              >
                <ListItemIcon sx={{ minWidth: "auto" }}>
                  <Box
                    sx={{
                      width: "var(--spacing-24)",
                      height: "var(--spacing-24)",
                      backgroundColor: isDisabled
                        ? "var(--icon-disabled)"
                        : isSelected
                          ? "var(--icon-softer)"
                          : "var(--icon-primary-main)",
                      mask: `url("${item.icon}") no-repeat center`,
                      maskSize: "contain",
                      WebkitMask: `url("${item.icon}") no-repeat center`,
                      WebkitMaskSize: "contain",
                      transition: "background-color 0.2s ease",
                    }}
                  />
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  sx={{
                    margin: 0,
                    "& .MuiListItemText-primary": {
                      color: isDisabled
                        ? "var(--text-disabled)"
                        : isSelected
                          ? "var(--text-softer) !important"
                          : "var(--text-primary-main)",
                    },
                  }}
                  primaryTypographyProps={{ className: "font-style-11" }}
                />
              </ListItemButton>
            );

            if (isDisabled) {
              return (
                <Tooltip
                  arrow
                  key={index}
                  title={item.disabledTooltip || ""}
                  placement="right"
                >
                  <span>{button}</span>
                </Tooltip>
              );
            }
            return button;
          })}
        </Stack>
        {!collapsed && footerContent && (
          <Box
            data-testid="side-nav__footer"
            sx={{ mt: "auto", pt: "var(--spacing-12)" }}
          >
            {footerContent}
          </Box>
        )}
      </Box>
    </Drawer>
  );
}
