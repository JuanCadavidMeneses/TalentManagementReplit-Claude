import React, { useMemo, useEffect, useState } from "react";
import { Box, Typography, IconButton, Menu, MenuItem, Divider, Button } from "@mui/material";
import LiveActivityIcon from "@/assets/icons/LiveActivityBorderFilled.svg";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { EmployeeSelectorUnified } from "./EmployeeSelectorUnified";
import {
  ModuleToggleUnified,
  getModuleToggleConfig,
} from "./ButtonGroupIconsNav";
import {
  getNavigationHierarchy,
  getTeamLabel,
  removeNavigationLevelsFrom,
  saveNavigationHierarchy,
  formatName,
} from "@/utils/navigationHierarchy";
import { getMyTeamPath, getCurrentDashboardPath } from "@/lib/usersData";
import { ActivityViewerDialog } from "./ActivityViewerDialog";
import {
  buildLiveActivityDialogTarget,
  generateHourlyDataForDate,
  HourlyEmployee,
} from "@/data/teamData";
import MoreVerticalIcon from "@/assets/icons/MoreVerticalBorderFilled.svg";

interface TeamNavigationBarProps {
  employeeId: string;
  teamType: "hourly" | "salaried";
  showModuleToggle?: boolean;
  showTeamSegment?: boolean;
  navigationSource?: "myteam" | "search";
  onLiveViewClick?: () => void;
}

export const TeamNavigationBar: React.FC<TeamNavigationBarProps> = ({
  employeeId,
  teamType,
  showModuleToggle = true,
  showTeamSegment = false,
  navigationSource: navSourceProp,
  onLiveViewClick,
}) => {
  const effectiveNavSource = navSourceProp || sessionStorage.getItem("navigationSource") || "myteam";
  const isSearchContext = effectiveNavSource === "search";
  const [, setLocation] = useLocation();

  // Get navigation hierarchy - use state to force re-renders
  const [hierarchy, setHierarchy] = useState(() => getNavigationHierarchy());
  
  // State for ellipsis dropdown menu
  const [ellipsisMenuAnchor, setEllipsisMenuAnchor] = useState<null | HTMLElement>(null);

  const [liveViewOpen, setLiveViewOpen] = useState(false);
  const [liveViewEmployee, setLiveViewEmployee] = useState<HourlyEmployee | null>(null);
  // Anchor date for the dialog. Defaults to today, but overnight-demo
  // agents must anchor on yesterday so the entire midnight-pass timeline
  // renders as previous activities — same behavior as the My Team
  // table's Live View row click.
  const [liveViewSelectedDate, setLiveViewSelectedDate] = useState<Date>(() => new Date());
  const [liveViewDemoNoActivity, setLiveViewDemoNoActivity] = useState(false);

  // Update hierarchy when employeeId changes
  useEffect(() => {
    setHierarchy(getNavigationHierarchy());
  }, [employeeId]);

  const userRole =
    hierarchy?.userRole || sessionStorage.getItem("selectedRole") || "manager";

  const userDomainId = sessionStorage.getItem("userDomainId") || "";

  const { data: dbTeamMembers = [] } = useQuery<any[]>({
    queryKey: ["/api/iqor-employees/team", userDomainId],
    queryFn: async () => {
      if (!userDomainId) return [];
      const res = await fetch(`/api/iqor-employees/team/${userDomainId}`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!userDomainId,
    staleTime: 5 * 60 * 1000,
  });

  const { isTeamLead, pendingApprovals } = useMemo(() => {
    const emp = dbTeamMembers.find(
      (e: any) => (e.domain_id || e.domainId) === employeeId
    );
    if (!emp) {
      return { isTeamLead: false, pendingApprovals: 0 };
    }
    const jobTitle = emp.job_title || emp.jobTitle || "";
    const domainId = emp.domain_id || emp.domainId || "";
    const pending = domainId.split("").reduce((a: number, c: string) => a + c.charCodeAt(0), 0) % 7;
    return {
      isTeamLead: jobTitle === "Agent Team Lead",
      pendingApprovals: pending,
    };
  }, [employeeId, dbTeamMembers]);
  
  // Handle ellipsis menu
  const handleEllipsisMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setEllipsisMenuAnchor(event.currentTarget);
  };

  const handleEllipsisMenuClose = () => {
    setEllipsisMenuAnchor(null);
  };

  // Live View must appear in the employee dashboard breadcrumb for
  // every persona that owns an hourly team in My Team. That includes
  // Agent Team Leads in addition to Supervisors and Managers — they
  // all see Live View on their My Team table, so the per-employee
  // dashboard's Live Activity button must follow the same gating.
  const showLiveView =
    teamType === "hourly" &&
    (userRole === "manager" ||
      userRole === "supervisor" ||
      userRole === "agentteamlead");

  const handleLiveViewClick = () => {
    if (onLiveViewClick) {
      onLiveViewClick();
      return;
    }
    // Look up the row from the same hourly roster My Team uses so we
    // start from an identical `HourlyEmployee` shape, then run it
    // through the shared dialog-target builder so overrides (off-shift
    // status, no-activity demo, overnight shift, >10h out-of-policy,
    // dynamic 8h fallback) are applied EXACTLY the same way as on the
    // My Team row click.
    const today = new Date();
    const hourlyData = generateHourlyDataForDate(today);
    const emp = hourlyData.find((e) => e.domainId === employeeId);
    const baseRow: HourlyEmployee = emp ?? {
      domainId: employeeId,
      jobTitle: "Agent",
      country: "PHL",
      dayActivityShift: null,
      payHours: null,
      productiveHours: null,
      activities: [],
      pendingApprovals: 0,
      teamType: "myTeam",
    };
    const { employee, selectedDate, demoNoActivity } =
      buildLiveActivityDialogTarget(baseRow);
    setLiveViewEmployee(employee);
    setLiveViewSelectedDate(selectedDate);
    setLiveViewDemoNoActivity(demoNoActivity);
    setLiveViewOpen(true);
  };

  // Get the team lead ID from sessionStorage (if viewing an Agent from Team Lead view)
  const currentTeamLeadId = sessionStorage.getItem("currentTeamLeadId") || undefined;

  // Get employee name from employeeId
  const getEmployeeName = (id: string): string => {
    return formatName(id);
  };

  // Build breadcrumb items for more intuitive display
  const buildBreadcrumbItems = () => {
    const items: Array<{ label: string; route: string; id?: string; isTeamLead?: boolean }> = [];
    
    if (isSearchContext) {
      items.push({
        label: "Search Results",
        route: getCurrentDashboardPath(),
        id: undefined,
      });
      return items;
    }

    const myTeamPath = getMyTeamPath();
    items.push({
      label: "My Team",
      route: myTeamPath,
      id: undefined,
    });
    
    items.push({
      label: `My ${teamType === "hourly" ? "Hourly" : "Salaried"} Team`,
      route: myTeamPath,
      id: undefined,
    });
    
    // Add all navigation levels from hierarchy
    if (hierarchy?.levels && hierarchy.levels.length > 0) {
      hierarchy.levels.forEach((level) => {
        // Since we're now only adding team contexts (not profiles) in the navigation handlers,
        // we should primarily see team contexts in the hierarchy
        if (level.context === "team") {
          // Only show team context if the team owner is not the current employee being viewed
          if (level.domainId !== employeeId) {
            items.push({
              label: `${level.name}'s Team`,
              route: level.route,
              id: level.domainId || undefined,
              isTeamLead: false,
            });
          }
        } else if (level.context === "profile") {
          // This case should be rare now, but handle it for backward compatibility
          // Only show if it's not the current employee
          if (level.domainId !== employeeId) {
            items.push({
              label: level.name,
              route: level.route,
              id: level.domainId || undefined,
              isTeamLead: level.jobTitle === "Agent Team Lead" || level.jobTitle === "Supervisor",
            });
          }
        }
      });
    }
    
    // Don't add the current employee as an item - they'll be shown in the EmployeeSelectorUnified
    
    return items;
  };

  const breadcrumbItems = buildBreadcrumbItems();
  const MAX_VISIBLE_ITEMS = 2; // Only My Team and My Hourly Team
  
  // Determine what to show and what goes in dropdown
  const visibleItems = breadcrumbItems.slice(-MAX_VISIBLE_ITEMS);
  const hiddenItems = breadcrumbItems.slice(0, -MAX_VISIBLE_ITEMS);
  const shouldShowEllipsis = hiddenItems.length > 0;

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        mb: "var(--spacing-16)",
        p: "var(--spacing-8)",
        backgroundColor: "var(--background-primary-soft)",
        borderRadius: "var(--border-radius-pill)",
        height: "56px", // Fixed height
        minHeight: "56px",
        maxHeight: "56px",
      }}
    >
      {/* Breadcrumb */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: "var(--spacing-8)",
          pl: "var(--spacing-12)",
        }}
      >
        {/* Show ellipsis when there are hidden items */}
        {shouldShowEllipsis && (
          <>
            <IconButton
              size="small"
              onClick={handleEllipsisMenuOpen}
              sx={{
                p: "var(--spacing-2)",
                "&:hover": {
                  backgroundColor: "var(--action-primary-hovered)",
                },
              }}
              title="View more"
            >
              <Box
                sx={{
                  width: "20px",
                  height: "20px",
                  backgroundColor: "var(--icon-primary-main)",
                  mask: `url("${MoreVerticalIcon}") no-repeat center`,
                  maskSize: "contain",
                  WebkitMask: `url("${MoreVerticalIcon}") no-repeat center`,
                  WebkitMaskSize: "contain",
                }}
              />
            </IconButton>
            <Typography
              sx={{
                color: "var(--text-harder)",
                fontFamily: "var(--font-family)",
                fontSize: "var(--font-size-6)",
                fontWeight: "var(--font-weight-regular)",
              }}
            >
              ›
            </Typography>
          </>
        )}

        {/* Render visible breadcrumb items */}
        {visibleItems.map((item, index) => {
          return (
            <React.Fragment key={`${item.id}-${index}`}>
              {index > 0 && (
                <Typography
                  sx={{
                    color: "var(--text-harder)",
                    fontFamily: "var(--font-family)",
                    fontSize: "var(--font-size-6)",
                    fontWeight: "var(--font-weight-regular)",
                  }}
                >
                  ›
                </Typography>
              )}
              {/* All items are clickable */}
              <Typography
                component="button"
                onClick={() => {
                  // Clear levels when navigating to My Team
                  const current = getNavigationHierarchy();
                  if (current) {
                    current.levels = [];
                    saveNavigationHierarchy(current);
                    setHierarchy({ ...current });
                  }
                  sessionStorage.removeItem("currentTeamLeadId");
                  
                  // Set tab based on whether it's My Hourly/Salaried Team
                  if (item.label.includes("Hourly")) {
                    sessionStorage.setItem("selectedTeamTab", "0");
                  } else if (item.label.includes("Salaried")) {
                    sessionStorage.setItem("selectedTeamTab", "1");
                  }
                  
                  setLocation(item.route);
                }}
                sx={{
                  background: "none",
                  border: "none",
                  padding: 0,
                  color: "var(--text-harder)",
                  fontFamily: "var(--font-family)",
                  fontSize: "var(--font-size-6)",
                  fontWeight: "var(--font-weight-regular)",
                  cursor: "pointer",
                  "&:hover": {
                    color: "var(--text-harder)",
                    textDecoration: "underline",
                  },
                }}
              >
                {item.label}
              </Typography>
            </React.Fragment>
          );
        })}
        
        {/* Add separator before EmployeeSelectorUnified */}
        <Typography
          sx={{
            color: "var(--text-harder)",
            fontFamily: "var(--font-family)",
            fontSize: "var(--font-size-6)",
            fontWeight: "var(--font-weight-regular)",
          }}
        >
          ›
        </Typography>

        {/* Employee Selector - always at the end */}
        <EmployeeSelectorUnified
          currentEmployeeId={employeeId}
          teamType={teamType}
          forceModule={showTeamSegment ? "dashboard" : undefined}
          teamLeadId={currentTeamLeadId}
        />
      </Box>

      <Box sx={{ display: "flex", alignItems: "center", gap: "var(--spacing-8)" }}>
        {showLiveView && employeeId && (
          <Button
            onClick={handleLiveViewClick}
            data-testid="button-live-activity"
            startIcon={
              <Box
                sx={{
                  width: 18,
                  height: 18,
                  backgroundColor: "var(--icon-primary-main)",
                  mask: `url("${LiveActivityIcon}") no-repeat center`,
                  maskSize: "contain",
                  WebkitMask: `url("${LiveActivityIcon}") no-repeat center`,
                  WebkitMaskSize: "contain",
                }}
              />
            }
            sx={{
              height: "36px",
              px: "var(--spacing-12)",
              borderRadius: "var(--border-radius-pill)",
              border: "1px solid var(--border-primary-main)",
              backgroundColor: "transparent",
              color: "var(--text-primary-main)",
              fontFamily: "var(--font-family)",
              fontSize: "var(--font-size-4)",
              fontWeight: "var(--font-weight-medium)",
              textTransform: "none",
              whiteSpace: "nowrap",
              "&:hover": {
                backgroundColor: "var(--background-paper-subtle)",
              },
            }}
          >
            Live Activity
          </Button>
        )}
        {showModuleToggle && employeeId && (
          <Box data-tour="employee-module-toggle">
            <ModuleToggleUnified
              employeeId={employeeId}
              config={getModuleToggleConfig(employeeId, teamType, isTeamLead, pendingApprovals, isSearchContext ? 'search' : 'myteam', false)}
              onActionClick={(moduleValue) => {
                if (moduleValue === "liveview") {
                  handleLiveViewClick();
                }
              }}
            />
          </Box>
        )}
      </Box>

      {/* Ellipsis Dropdown Menu */}
      <Menu
        anchorEl={ellipsisMenuAnchor}
        open={Boolean(ellipsisMenuAnchor)}
        onClose={handleEllipsisMenuClose}
        slotProps={{
          paper: {
            sx: {
              minWidth: "200px",
              backgroundColor: "var(--background-paper-main)",
              boxShadow: "var(--shadow-4)",
              borderRadius: "var(--border-radius-10)",
              border: "1px solid var(--border-primary-soft)",
              mt: "var(--spacing-4)",
            },
          },
        }}
      >
        {/* Show all hidden items in the dropdown */}
        {hiddenItems.map((item, index) => (
          <MenuItem
            key={`${item.id || index}-${item.label}`}
            onClick={() => {
              if (item.label === "My Team") {
                // Clear navigation when going back to My Team
                const current = getNavigationHierarchy();
                if (current) {
                  current.levels = [];
                  saveNavigationHierarchy(current);
                  setHierarchy({ ...current });
                }
                sessionStorage.removeItem("currentTeamLeadId");
                setLocation(getMyTeamPath());
              } else if (item.label.includes("My Hourly") || item.label.includes("My Salaried")) {
                const current = getNavigationHierarchy();
                if (current) {
                  current.levels = [];
                  saveNavigationHierarchy(current);
                  setHierarchy({ ...current });
                }
                sessionStorage.removeItem("currentTeamLeadId");
                sessionStorage.setItem(
                  "selectedTeamTab",
                  item.label.includes("Hourly") ? "0" : "1"
                );
                setLocation(getMyTeamPath());
              } else if (item.isTeamLead && item.id) {
                // Navigate to team lead's dashboard
                // Remove levels after this team lead
                const itemIndex = hierarchy?.levels?.findIndex(level => level.domainId === item.id) ?? -1;
                if (itemIndex >= 0) {
                  removeNavigationLevelsFrom(itemIndex + 1);
                  const updatedHierarchy = getNavigationHierarchy();
                  setHierarchy(updatedHierarchy);
                }
                sessionStorage.setItem("currentTeamLeadId", item.id);
                setLocation(item.route);
              } else if (item.id) {
                // Handle other navigation items
                sessionStorage.setItem("currentTeamLeadId", item.id);
                setLocation(item.route);
              } else {
                // Default navigation
                setLocation(item.route);
              }
              handleEllipsisMenuClose();
            }}
            sx={{
              fontFamily: "var(--font-family)",
              fontSize: "var(--font-size-3)",
              color: "var(--text-primary-main)",
              p: "var(--spacing-4) var(--spacing-8)",
              "&:hover": {
                backgroundColor: "var(--action-primary-hovered)",
              },
            }}
          >
            {item.label}
          </MenuItem>
        ))}
      </Menu>

      {showLiveView && (
        <ActivityViewerDialog
          open={liveViewOpen}
          onClose={() => {
            setLiveViewOpen(false);
            setLiveViewEmployee(null);
          }}
          employee={liveViewEmployee}
          selectedDate={liveViewSelectedDate}
          demoNoActivity={liveViewDemoNoActivity}
        />
      )}
    </Box>
  );
};
