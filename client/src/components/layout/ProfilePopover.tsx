import {
  Popover,
  Box,
  Avatar,
  Typography,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Chip,
  Link,
  Tooltip,
} from "@mui/material";
import UserIcon from "@/assets/icons/UserBorderFilled.svg?url";
import AdminIcon from "@/assets/icons/AdminBorderFilled.svg?url";

export interface ProfilePopoverUserData {
  firstName: string;
  lastName: string;
  avatar?: string;
  domainId: string;
  initials?: string;
}

interface ProfilePopoverProps {
  anchorEl: HTMLElement | null;
  open: boolean;
  onClose: () => void;
  userData: ProfilePopoverUserData | null;
  showAdmin?: boolean;
  onAdminClick?: () => void;
  myProfileHref?: string;
  onMyProfileClick?: () => void;
}

export function ProfilePopover({
  anchorEl,
  open,
  onClose,
  userData,
  showAdmin = true,
  onAdminClick,
  myProfileHref = "https://engagehr.iqor.com/V3/Employee/",
  onMyProfileClick,
}: ProfilePopoverProps) {
  const handleMyProfileClick = () => {
    onClose();
    onMyProfileClick?.();
  };

  const handleAdminClick = () => {
    onClose();
    onAdminClick?.();
  };

  const itemSx = {
    px: "var(--spacing-12)",
    py: "var(--spacing-8)",
    borderRadius: "var(--border-radius-8)",
    "&:hover": {
      backgroundColor: "var(--action-primary-hovered)",
    },
  } as const;

  const iconBoxSx = (icon: string) => ({
    width: "var(--spacing-24)",
    height: "var(--spacing-24)",
    backgroundColor: "var(--icon-primary-main)",
    mask: `url("${icon}") no-repeat center`,
    maskSize: "contain",
    WebkitMask: `url("${icon}") no-repeat center`,
    WebkitMaskSize: "contain",
  });

  const labelSx = {
    color: "var(--text-primary-main)",
  };

  const fullName = userData ? `${userData.firstName} ${userData.lastName}` : "User";
  const initials =
    userData?.initials ||
    (userData ? `${userData.firstName[0] ?? ""}${userData.lastName[0] ?? ""}` : "");

  return (
    <Popover
      open={open}
      anchorEl={anchorEl}
      onClose={onClose}
      anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      transformOrigin={{ vertical: "top", horizontal: "right" }}
      data-testid="profile-popover__root"
      sx={{
        "& .MuiPopover-paper": {
          backgroundColor: "var(--background-paper-main)",
          borderRadius: "var(--border-radius-10)",
          boxShadow: "var(--shadow-4)",
          overflow: "visible",
          minWidth: "var(--spacing-288)",
          maxWidth: "var(--spacing-400)",
          mt: "var(--spacing-8)",
          padding: "var(--spacing-4)",
        },
      }}
    >
      <Box
        data-testid="profile-popover__header"
        sx={{ p: "var(--spacing-4)" }}
      >
        <Box
          sx={{
            borderRadius: "var(--border-radius-10)",
            p: "var(--spacing-12)",
            display: "flex",
            alignItems: "center",
            gap: "var(--spacing-12)",
            backgroundColor: "var(--background-primary-subtle)",
          }}
        >
          <Avatar
            src={userData?.avatar}
            alt={fullName}
            data-testid="profile-popover__avatar"
            className="font-style-8"
            sx={{
              width: "var(--spacing-40)",
              height: "var(--spacing-40)",
              ...(!userData?.avatar && {
                backgroundColor: "var(--background-primary-main)",
                color: "var(--text-softer)",
              }),
            }}
          >
            {!userData?.avatar && initials}
          </Avatar>
          <Box sx={{ display: "flex", flexDirection: "column", gap: "var(--spacing-4)", minWidth: 0 }}>
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: "var(--spacing-8)",
                flexWrap: "nowrap",
              }}
            >
              <Typography
                className="font-style-7"
                data-testid="profile-popover__name"
                sx={{
                  color: "var(--text-primary-main)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {fullName}
              </Typography>
              <Chip
                label="Active"
                size="small"
                data-testid="profile-popover__status-chip"
                sx={{
                  backgroundColor: "var(--background-success-main)",
                  color: "var(--text-softer)",
                  height: "var(--spacing-24)",
                  borderRadius: "var(--border-radius-pill)",
                  flexShrink: 0,
                  "& .MuiChip-label": {
                    px: "var(--spacing-8)",
                    fontSize: "var(--font-size-4)",
                    fontFamily: "var(--font-family)",
                  },
                }}
              />
            </Box>
            <Link
              href="#"
              underline="none"
              data-testid="profile-popover__domain-link"
              className="font-style-9"
              sx={{
                color: "var(--text-info-hard)",
                cursor: "pointer",
                "&:hover": { color: "var(--text-info-main)" },
              }}
              onClick={(e) => e.preventDefault()}
            >
              {userData?.domainId || "user@domain"}
            </Link>
          </Box>
        </Box>
      </Box>

      <List
        data-testid="profile-popover__menu"
        sx={{ py: "var(--spacing-4)", px: "var(--spacing-4)" }}
      >
        <ListItem disablePadding>
          <ListItemButton
            component="a"
            href={myProfileHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleMyProfileClick}
            sx={{ ...itemSx, textDecoration: "none", color: "inherit" }}
            data-testid="profile-popover__my-profile-item"
          >
            <ListItemIcon sx={{ minWidth: "var(--spacing-32)" }}>
              <Box sx={iconBoxSx(UserIcon)} />
            </ListItemIcon>
            <ListItemText
              primary="My Profile"
              primaryTypographyProps={{ className: "font-style-9", sx: labelSx }}
            />
          </ListItemButton>
        </ListItem>
        {showAdmin && (
          <ListItem disablePadding>
            <Tooltip arrow title="Coming soon" placement="left">
              <span style={{ width: "100%" }}>
                <ListItemButton
                  disabled
                  sx={{
                    ...itemSx,
                    "&.Mui-disabled": {
                      opacity: 1,
                      backgroundColor: "transparent",
                      cursor: "not-allowed",
                    },
                  }}
                  data-testid="profile-popover__admin-item"
                >
                  <ListItemIcon sx={{ minWidth: "var(--spacing-32)" }}>
                    <Box sx={{ ...iconBoxSx(AdminIcon), backgroundColor: "var(--icon-disabled)" }} />
                  </ListItemIcon>
                  <ListItemText
                    primary="Admin"
                    primaryTypographyProps={{
                      className: "font-style-9",
                      sx: { color: "var(--text-disabled)" },
                    }}
                  />
                </ListItemButton>
              </span>
            </Tooltip>
          </ListItem>
        )}
      </List>
    </Popover>
  );
}
