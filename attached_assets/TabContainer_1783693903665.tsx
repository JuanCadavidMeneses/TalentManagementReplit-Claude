import { useState, SyntheticEvent } from "react";
import { Box, Tabs, Tab, Chip, Button } from "@mui/material";

export interface TabDescriptor {
  key: string | number;
  label: string;
  content?: React.ReactNode;
  badgeCount?: number;
  icon?: React.ReactNode;
  disabled?: boolean;
  testId?: string;
}

export interface TabContainerProps {
  tabs: TabDescriptor[];
  variant?: "primary" | "secondary" | "pills";
  value?: number;
  onChange?: (event: SyntheticEvent, newValue: number) => void;
  defaultValue?: number;
  actions?: React.ReactNode;
  renderContent?: (tab: TabDescriptor, index: number) => React.ReactNode;
  keepMounted?: boolean;
  testId?: string;
  hideTabs?: boolean;
}

const primaryTabStyles = {
  minHeight: "var(--spacing-56)",
  "& .MuiTabs-flexContainer": {
    gap: 0,
  },
  "& .MuiTabs-indicator": {
    backgroundColor: "var(--background-primary-main)",
    height: "var(--spacing-4)",
    borderRadius: "var(--border-radius-4)",
  },
  "& .MuiTab-root": {
    textTransform: "none",
    color: "var(--text-primary-soft)",
    fontWeight: "var(--font-weight-semi-bold)",
    minHeight: "var(--spacing-56)",
    minWidth: "auto",
    padding: "var(--spacing-8) var(--spacing-16)",
    margin: 0,
    borderBottom: "var(--stroke-2) solid transparent",
    transition: "color 0.2s ease, border-color 0.2s ease, background-color 0.2s ease",
    "&.Mui-selected": {
      color: "var(--text-primary-main)",
      borderBottom: "var(--stroke-2) solid var(--border-primary-main)",
    },
    "&:hover": {
      backgroundColor: "var(--action-primary-hovered)",
    },
    "&.Mui-selected:hover": {
      color: "var(--text-primary-main)",
      borderBottom: "var(--stroke-2) solid var(--border-primary-main)",
      backgroundColor: "var(--action-primary-hovered)",
    },
    "&:focus-visible": {
      outline: "var(--stroke-1-5) solid var(--border-primary-soft)",
      outlineOffset: "var(--spacing-2)",
    },
  },
} as const;

const secondaryTabStyles = {
  minHeight: "var(--spacing-56)",
  "& .MuiTabs-flexContainer": {
    gap: 0,
  },
  "& .MuiTabs-indicator": {
    backgroundColor: "var(--background-primary-main)",
    height: "var(--spacing-4)",
    borderRadius: "var(--border-radius-4)",
  },
  "& .MuiTab-root": {
    textTransform: "none",
    color: "var(--text-primary-soft)",
    fontWeight: "var(--font-weight-semi-bold)",
    minHeight: "var(--spacing-56)",
    minWidth: "auto",
    padding: "var(--spacing-8) var(--spacing-16)",
    margin: 0,
    borderBottom: "var(--stroke-2) solid transparent",
    transition: "color 0.2s ease, border-color 0.2s ease, background-color 0.2s ease",
    "&.Mui-selected": {
      color: "var(--text-primary-main)",
      borderBottom: "var(--stroke-2) solid var(--border-primary-main)",
    },
    "&:hover": {
      backgroundColor: "var(--action-primary-hovered)",
    },
    "&.Mui-selected:hover": {
      color: "var(--text-primary-main)",
      borderBottom: "var(--stroke-2) solid var(--border-primary-main)",
      backgroundColor: "var(--action-primary-hovered)",
    },
    "&:focus-visible": {
      outline: "var(--stroke-1-5) solid var(--border-primary-soft)",
      outlineOffset: "var(--spacing-2)",
    },
  },
} as const;

export function TabContainer({
  tabs,
  variant = "primary",
  value: controlledValue,
  onChange: controlledOnChange,
  defaultValue = 0,
  actions,
  renderContent,
  keepMounted = false,
  testId = "tabs",
  hideTabs = false,
}: TabContainerProps) {
  const [internalValue, setInternalValue] = useState(defaultValue);

  const isControlled = controlledValue !== undefined;
  const currentValue = isControlled ? controlledValue : internalValue;

  const handleChange = (event: SyntheticEvent, newValue: number) => {
    if (!isControlled) {
      setInternalValue(newValue);
    }
    controlledOnChange?.(event, newValue);
  };

  const tabStyles =
    variant === "primary" ? primaryTabStyles : secondaryTabStyles;

  if (variant === "pills") {
    return (
      <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            mb: actions ? "var(--spacing-12)" : 0,
          }}
        >
          <Box
            sx={{
              display: "flex",
              gap: "var(--spacing-4)",
            }}
            data-testid={testId}
          >
            {tabs.map((tab, index) => (
              <Button
                key={tab.key}
                onClick={(e) => handleChange(e, index)}
                disabled={tab.disabled}
                data-testid={tab.testId || `tab-${tab.key}`}
                sx={{
                  fontFamily: "var(--font-family)",
                  fontSize: "var(--font-size-3)",
                  fontWeight: "var(--font-weight-medium)",
                  textTransform: "none",
                  borderRadius: "var(--border-radius-98)",
                  px: "var(--spacing-12)",
                  py: "var(--spacing-2)",
                  minHeight: "auto",
                  backgroundColor:
                    currentValue === index ? "var(--background-primary-main)" : "transparent",
                  color:
                    currentValue === index
                      ? "var(--grey-0)"
                      : "var(--text-primary-soft)",
                  border: "1px solid",
                  borderColor:
                    currentValue === index
                      ? "var(--border-primary-main)"
                      : "var(--grey-300)",
                  transition: "color 0.2s ease, border-color 0.2s ease, background-color 0.2s ease",
                  "&:hover": {
                    backgroundColor:
                      currentValue === index
                        ? "var(--action-primary-hovered)"
                        : "var(--grey-100)",
                    borderColor:
                      currentValue === index
                        ? "var(--border-primary-main)"
                        : "var(--grey-400)",
                  },
                  "&.Mui-disabled": {
                    backgroundColor: "var(--grey-200)",
                    color: "var(--grey-400)",
                    borderColor: "var(--grey-200)",
                  },
                }}
              >
                {tab.icon && (
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      mr: tab.label ? "var(--spacing-2)" : 0,
                    }}
                  >
                    {tab.icon}
                  </Box>
                )}
                {tab.label}
                {tab.badgeCount !== undefined && (
                  <Chip
                    label={tab.badgeCount}
                    size="small"
                    sx={{
                      backgroundColor:
                        currentValue === index
                          ? "var(--background-primary-main)"
                          : "var(--background-primary-main)",
                      color: "var(--grey-0)",
                      fontFamily: "var(--font-family)",
                      fontSize: "var(--font-size-4)",
                      fontWeight: "var(--font-weight-bold)",
                      height: "20px",
                      ml: "var(--spacing-2)",
                    }}
                  />
                )}
              </Button>
            ))}
          </Box>

          {actions && <Box>{actions}</Box>}
        </Box>

        {tabs.map((tab, index) => (
          <Box
            key={tab.key}
            role="tabpanel"
            hidden={currentValue !== index}
            id={`tabpanel-${tab.key}`}
            aria-labelledby={`tab-${tab.key}`}
            sx={{
              display: currentValue === index || keepMounted ? "flex" : "none",
              flexDirection: "column",
              flex: 1,
              minHeight: 0,
            }}
          >
            {(currentValue === index || keepMounted) && (
              <Box
                sx={{
                  pt: "var(--spacing-24)",
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  minHeight: 0,
                }}
              >
                {renderContent ? renderContent(tab, index) : tab.content}
              </Box>
            )}
          </Box>
        ))}
      </Box>
    );
  }

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        flex: 1,
        minHeight: 0,
        padding: 0,
      }}
    >
      <Box
        sx={{
          display: hideTabs ? "none" : "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: 0,
        }}
      >
        <Tabs
          value={currentValue}
          onChange={handleChange}
          sx={tabStyles}
          data-testid={testId}
        >
          {tabs.map((tab, index) => (
            <Tab
              key={tab.key}
              label={
                tab.badgeCount !== undefined ? (
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: "var(--spacing-4)",
                    }}
                  >
                    {tab.icon}
                    {tab.label}
                    <Chip
                      label={tab.badgeCount}
                      size="small"
                      sx={{
                        backgroundColor: "var(--background-primary-main)",
                        color: "var(--grey-0)",
                        fontFamily: "var(--font-family)",
                        fontSize: "var(--font-size-4)",
                        fontWeight: "var(--font-weight-bold)",
                        height: "20px",
                        ml: "var(--spacing-2)",
                      }}
                    />
                  </Box>
                ) : (
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: "var(--spacing-4)",
                    }}
                  >
                    {tab.icon}
                    {tab.label}
                  </Box>
                )
              }
              disabled={tab.disabled}
              id={`tab-${tab.key}`}
              aria-controls={`tabpanel-${tab.key}`}
              data-testid={tab.testId || `tab-${tab.key}`}
            />
          ))}
        </Tabs>

        {actions && <Box>{actions}</Box>}
      </Box>

      {tabs.map((tab, index) => (
        <Box
          key={tab.key}
          role="tabpanel"
          hidden={currentValue !== index}
          id={`tabpanel-${tab.key}`}
          aria-labelledby={`tab-${tab.key}`}
          sx={{
            display: currentValue === index || keepMounted ? "flex" : "none",
            flexDirection: "column",
            flex: 1,
            minHeight: 0,
          }}
        >
          {(currentValue === index || keepMounted) && (
            <Box
              sx={{
                pt: "var(--spacing-16)",
                flex: 1,
                display: "flex",
                flexDirection: "column",
                minHeight: 0,
              }}
            >
              {renderContent ? renderContent(tab, index) : tab.content}
            </Box>
          )}
        </Box>
      ))}
    </Box>
  );
}
