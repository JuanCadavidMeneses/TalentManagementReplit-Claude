import {
  Box,
  Drawer,
  IconButton,
  ListItemButton,
  ListItemText,
  Stack,
  Tooltip,
} from "@mui/material";
import LeftSidebarOpenBorderFilledIcon from "@/assets/icons/LeftSidebarOpenBorderFilled.svg";
import LeftSidebarCloseBorderFilledIcon from "@/assets/icons/LeftSidebarCloseBorderFilled.svg";
import OrgChartBorderFilledIcon from "@/assets/icons/OrgChartBorderFilled.svg";
import DirectorySearchBorderFilledIcon from "@/assets/icons/DirectorySearchBorderFilled.svg";
import AdminBorderFilledIcon from "@/assets/icons/AdminBorderFilled.svg";
import ApprovalBorderFilledIcon from "@/assets/icons/ApprovalBorderFilled.svg";
import RecruitingBorderFilledIcon from "@/assets/icons/RecruitingBorderFilled.svg";
import RequisitionsBorderFilledIcon from "@/assets/icons/RequisitionsBorderFilled.svg";
import SearchTeamBorderFilledIcon from "@/assets/icons/SearchTeamBorderFilled.svg";
import TalentPipelineBorderFilledIcon from "@/assets/icons/TalentPipelineBorderFilled.svg";
import ReportingBorderFilledIcon from "@/assets/icons/ReportingBorderFilled.svg";
import PerformanceBorderFilledIcon from "@/assets/icons/PerformanceBorderFilled.svg";
import CareerBorderFilledIcon from "@/assets/icons/CareerBorderFilled.svg";
import UserSecurityBorderFilledIcon from "@/assets/icons/UserSecurityBorderFilled.svg";
import LogoTalentRedNavy from "@/assets/logos/LogoTalentManagementRedNavy.png";
import LogoTalentRedWhite from "@/assets/logos/LogoTalentRedWhite.png";
import IQorIconMain from "@/assets/logos/iQorIconMain.png";
import AppLauncher from "./AppLauncher";

const EXPANDED_WIDTH = "var(--spacing-256)";
const COLLAPSED_WIDTH = "var(--spacing-64)";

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
          transition: "width 0.3s ease",
          overflowX: "hidden",
          overflowY: "auto",
          "&::-webkit-scrollbar": { width: "var(--spacing-4)", backgroundColor: "transparent" },
          "&::-webkit-scrollbar-track": { backgroundColor: "transparent", border: "none" },
          "&::-webkit-scrollbar-thumb": { backgroundColor: "var(--background-primary-soft)", borderRadius: "var(--border-radius-4)", border: "none" },
          scrollbarWidth: "thin",
          scrollbarColor: "var(--background-primary-soft) transparent",
        },
      }}
    >
      <Stack
        spacing={"var(--spacing-24)"}
        sx={{
          width: collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH,
          height: "auto",
          minHeight: "100%",
          bgcolor: "var(--background-paper-main)",
          px: collapsed ? "var(--spacing-8)" : "var(--spacing-12)",
          py: collapsed ? "var(--spacing-24)" : "var(--spacing-16)",
          transition: "all 0.3s ease",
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
            gap: collapsed ? "var(--spacing-4)" : "var(--spacing-8)",
            minHeight: "var(--spacing-56)",
          }}
        >
          <AppLauncher isCollapsed={collapsed} />
          {collapsed ? (
            <Box
              component="img"
              src={IQorIconMain}
              alt="iQor"
              sx={{
                height: "var(--spacing-24)",
                width: "auto",
                display: "block",
              }}
            />
          ) : (
            <Box
              sx={{
                height: "var(--spacing-24)",
                display: "flex",
                alignItems: "center",
                flex: 1,
                minWidth: 0,
                "& img": {
                  height: "var(--spacing-24)",
                  width: "auto",
                  display: "block",
                },
                "& .logo-light": { display: "block" },
                "& .logo-dark": { display: "none" },
                ".dark-theme & .logo-light": { display: "none" },
                ".dark-theme & .logo-dark": { display: "block" },
              }}
            >
              <img
                className="logo-light"
                src={LogoTalentRedNavy}
                alt="iQor Talent App"
                style={{ height: "var(--spacing-28)", width: "auto" }}
              />
              <img
                className="logo-dark"
                src={LogoTalentRedWhite}
                alt="iQor Talent App"
                style={{ height: "var(--spacing-28)", width: "auto" }}
              />
            </Box>
          )}
          {!hideToggleButton && (
            <IconButton
              onClick={onToggleCollapse}
              data-testid={
                collapsed ? "button-expand-sidebar" : "button-collapse-sidebar"
              }
              sx={{
                width: "var(--spacing-40)",
                height: "var(--spacing-40)",
                padding: "var(--spacing-2)",
                flexShrink: 0,
                bgcolor: "transparent",
                "&:hover": {
                  bgcolor: "var(--action-primary-hovered)",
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
          )}
        </Box>

        <Stack
          data-testid="side-nav__items"
          sx={{ gap: "var(--spacing-4)", flex: "0 0 auto" }}
          alignItems={collapsed ? "center" : "stretch"}
        >
          {navigationItems.map((item, index) => {
            const isSelected = selectedItem === item.id;
            const isDisabled = !!item.disabled;

            if (collapsed) {
              return (
                <Tooltip
                  key={index}
                  title={isDisabled ? (item.disabledTooltip || item.label) : item.label}
                  placement="right"
                >
                  <span>
                    <IconButton
                      onClick={() => { if (!isDisabled) onItemClick?.(item.id); }}
                      disabled={isDisabled}
                      sx={{
                        width: "var(--spacing-48)",
                        height: "var(--spacing-48)",
                        borderRadius: "var(--border-radius-12)",
                        bgcolor: isSelected
                          ? "var(--action-primary-selected)"
                          : "transparent",
                        "&:hover": {
                          bgcolor: isSelected
                            ? "var(--action-primary-selected-hovered)"
                            : "var(--action-primary-hovered)",
                        },
                        "&:active": {
                          bgcolor: "var(--action-primary-pressed)",
                        },
                        "&:focus-visible": {
                          outline:
                            "var(--stroke-2) solid var(--action-primary-focused)",
                          outlineOffset: "var(--spacing-2)",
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
                onClick={() => { if (!isDisabled) onItemClick?.(item.id); }}
                disabled={isDisabled}
                sx={{
                  bgcolor: isSelected
                    ? "var(--action-primary-selected)"
                    : "var(--background-paper-main)",
                  borderRadius: "var(--border-radius-12)",
                  px: "var(--spacing-16)",
                  py: "var(--spacing-8)",
                  gap: "var(--spacing-8)",
                  minHeight: "auto",
                  height: "auto",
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
                <Box
                  sx={{
                    width: "var(--spacing-24)",
                    height: "var(--spacing-24)",
                    flexShrink: 0,
                    backgroundColor: isDisabled
                      ? "var(--icon-disabled)"
                      : isSelected
                        ? "var(--icon-softer)"
                        : "var(--icon-primary-main)",
                    mask: `url("${item.icon}") no-repeat center`,
                    maskSize: "contain",
                    WebkitMask: `url("${item.icon}") no-repeat center`,
                    WebkitMaskSize: "contain",
                  }}
                />
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{
                    className: "font-style-11",
                    color: isDisabled
                      ? "var(--text-disabled)"
                      : isSelected
                        ? "var(--text-softer)"
                        : "var(--text-primary-main)",
                  }}
                />
              </ListItemButton>
            );

            if (isDisabled) {
              return (
                <Tooltip key={index} title={item.disabledTooltip || ""} placement="right">
                  <span>{button}</span>
                </Tooltip>
              );
            }
            return button;
          })}
        </Stack>
        {!collapsed && footerContent && (
          <Box data-testid="side-nav__footer" sx={{ mt: "auto", pt: "var(--spacing-12)" }}>
            {footerContent}
          </Box>
        )}
      </Stack>
    </Drawer>
  );
}
