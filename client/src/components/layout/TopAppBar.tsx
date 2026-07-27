import { useState } from "react";
import {
  AppBar,
  Toolbar,
  Box,
  TextField,
  IconButton,
  Avatar,
  Stack,
} from "@mui/material";
import SearchBorderFilled from "@/assets/icons/SearchBorderFilled.svg";
import NotificationsBorderFilled from "@/assets/icons/NotificationsBorderFilled.svg";
import HelpBorderFilled from "@/assets/icons/HelpBorderFilled.svg";
import { ProfilePopover, type ProfilePopoverUserData } from "./ProfilePopover";
import { CURRENT_USER as CURRENT_USER_DATA } from "@/lib/currentUser";

const CURRENT_USER: ProfilePopoverUserData = {
  firstName: CURRENT_USER_DATA.firstName,
  lastName: CURRENT_USER_DATA.lastName,
  domainId: CURRENT_USER_DATA.domainId,
  initials: CURRENT_USER_DATA.initials,
  avatar: CURRENT_USER_DATA.avatar,
};

interface TopAppBarProps {
  isSecondaryCollapsed?: boolean;
}

export function TopAppBar({
  isSecondaryCollapsed = false,
}: TopAppBarProps) {
  const [searchValue, setSearchValue] = useState("");
  const [profileAnchorEl, setProfileAnchorEl] = useState<HTMLElement | null>(null);

  return (
    <AppBar
      position="relative"
      data-testid="top-app-bar__root"
      sx={{
        backgroundColor: "transparent",
        color: "var(--text-primary-main)",
        boxShadow: "none",
      }}
    >
      <Toolbar
        data-testid="top-app-bar__toolbar"
        sx={{
          px: "var(--spacing-8)",
          pt: "var(--spacing-16)",
          justifyContent: "space-between",
        }}
      >
        <Stack direction="row" alignItems="center" sx={{ gap: "var(--spacing-8)" }}>
          <Box data-testid="top-app-bar__search-container" sx={{ width: "var(--spacing-384)" }}>
          <TextField
            placeholder="Search"
            variant="outlined"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            className="font-style-11"
            data-testid="top-app-bar__search-input"
            sx={{
              width: "100%",
              "& .MuiOutlinedInput-root": {
                backgroundColor: "var(--background-paper-soft)",
                borderRadius: "var(--border-radius-pill) !important",
                border: "none",
                padding: "var(--spacing-8) var(--spacing-16)",
                "& fieldset": { border: "none", borderRadius: "var(--border-radius-pill)" },
                "&:hover fieldset": { border: "none" },
                "&.Mui-focused fieldset": { border: "none" },
              },
              "& .MuiInputBase-input": {
                padding: "var(--spacing-4) 0",
              },
              "& .MuiInputBase-input::placeholder": {
                color: "var(--text-primary-main)",
                opacity: 1,
              },
            }}
            slotProps={{
              input: {
                startAdornment: (
                  <Box
                    sx={{
                      mr: "var(--spacing-8)",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <Box
                      sx={{
                        width: "var(--spacing-24)",
                        height: "var(--spacing-24)",
                        backgroundColor: "var(--text-primary-main)",
                        mask: `url("${SearchBorderFilled}") no-repeat center`,
                        maskSize: "contain",
                        WebkitMask: `url("${SearchBorderFilled}") no-repeat center`,
                        WebkitMaskSize: "contain",
                      }}
                    />
                  </Box>
                ),
              },
            }}
          />
          </Box>
        </Stack>

        <Stack direction="row" alignItems="center" data-testid="top-app-bar__actions" sx={{ gap: "var(--spacing-16)" }}>
          <IconButton
            aria-label="Notifications"
            data-testid="top-app-bar__notifications-button"
            sx={{
              p: "var(--spacing-4)",
              borderRadius: "var(--border-radius-pill)",
              "&:hover": { backgroundColor: "var(--background-neutral-soft)" },
            }}
          >
            <Box
              component="span"
              sx={{
                display: "inline-block",
                width: "var(--spacing-24)",
                height: "var(--spacing-24)",
                backgroundColor: "var(--icon-primary-main)",
                mask: `url("${NotificationsBorderFilled}") no-repeat center`,
                maskSize: "contain",
                WebkitMask: `url("${NotificationsBorderFilled}") no-repeat center`,
                WebkitMaskSize: "contain",
                flexShrink: 0,
              }}
            />
          </IconButton>

          <IconButton
            aria-label="Help"
            data-testid="top-app-bar__help-button"
            sx={{
              p: "var(--spacing-4)",
              borderRadius: "var(--border-radius-pill)",
              "&:hover": { backgroundColor: "var(--background-neutral-soft)" },
            }}
          >
            <Box
              component="span"
              sx={{
                display: "inline-block",
                width: "var(--spacing-24)",
                height: "var(--spacing-24)",
                backgroundColor: "var(--icon-primary-main)",
                mask: `url("${HelpBorderFilled}") no-repeat center`,
                maskSize: "contain",
                WebkitMask: `url("${HelpBorderFilled}") no-repeat center`,
                WebkitMaskSize: "contain",
                flexShrink: 0,
              }}
            />
          </IconButton>

          <Avatar
            src={CURRENT_USER.avatar}
            alt={`${CURRENT_USER.firstName} ${CURRENT_USER.lastName}`}
            className="font-style-8"
            data-testid="top-app-bar__avatar"
            onClick={(e) => setProfileAnchorEl(e.currentTarget)}
            aria-haspopup="true"
            aria-expanded={Boolean(profileAnchorEl)}
            sx={{
              width: "var(--spacing-40)",
              height: "var(--spacing-40)",
              backgroundColor: "var(--background-primary-main)",
              color: "var(--text-softer)",
              border: "var(--stroke-2) solid var(--border-primary-subtle)",
              cursor: "pointer",
              "&:hover": { opacity: 0.85 },
            }}
          >
            {CURRENT_USER.initials}
          </Avatar>
          <ProfilePopover
            anchorEl={profileAnchorEl}
            open={Boolean(profileAnchorEl)}
            onClose={() => setProfileAnchorEl(null)}
            userData={CURRENT_USER}
            showAdmin={false}
          />
        </Stack>
      </Toolbar>
    </AppBar>
  );
}