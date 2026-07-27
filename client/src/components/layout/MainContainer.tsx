import { Box, Typography, Paper } from "@mui/material";
import SettingsBorderFilledIcon from "@/assets/icons/SettingsBorderFilled.svg";

interface MainContainerProps {
  children?: React.ReactNode;
}

export function MainContainer({ children }: MainContainerProps) {
  return (
    <Box
      component="main"
      data-testid="main-container__root"
      sx={{
        flexGrow: 1,
        minWidth: 0,
        p: "var(--spacing-24)",
        height: "calc(100vh - var(--spacing-64))",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {children || (
        <Box
          data-testid="main-container__placeholder"
          sx={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Paper
            elevation={0}
            data-testid="main-container__placeholder-paper"
            sx={{
              p: "var(--spacing-48)",
              textAlign: "center",
              backgroundColor: "var(--background-neutral-subtle)",
              border: "var(--stroke-2) dashed",
              borderColor: "var(--border-neutral-soft)",
              borderRadius: "var(--border-radius-8)",
              width: "100%",
              maxWidth: "var(--spacing-512)",
            }}
          >
            <Box
              component="span"
              sx={{
                display: "inline-block",
                width: "var(--spacing-72)",
                height: "var(--spacing-72)",
                backgroundColor: "var(--text-neutral-main)",
                opacity: 0.4,
                mb: "var(--spacing-16)",
                mask: `url("${SettingsBorderFilledIcon}") no-repeat center`,
                maskSize: "contain",
                WebkitMask: `url("${SettingsBorderFilledIcon}") no-repeat center`,
                WebkitMaskSize: "contain",
              }}
            />
            <Typography className="font-style-14"
              sx={{
                mb: "var(--spacing-8)",
                color: "var(--text-neutral-hard)",
              }}
            >
              Main Content Area
            </Typography>
            <Typography className="font-style-11"
              sx={{
                mb: "var(--spacing-16)",
                color: "var(--text-neutral-main)",
              }}
            >
              This section is ready for detailed implementation
            </Typography>
            <Typography className="font-style-9"
              sx={{
                color: "var(--text-neutral-soft)",
                opacity: 0.7,
              }}
            >
              Content will include attendance widgets, real-time monitoring, and management
              tools
            </Typography>
          </Paper>
        </Box>
      )}
    </Box>
  );
}
