import { Box, Tab, Tabs } from "@mui/material";
import { useState } from "react";

export interface TabDescriptor {
  key: string | number;
  label: string;
  icon?: React.ReactNode;
  content: React.ReactNode;
  badge?: number;
}

interface TabContainerProps {
  tabs: TabDescriptor[];
  defaultTab?: string | number;
  activeTab?: string | number;
  onTabChange?: (key: string | number) => void;
  sx?: object;
}

export function TabContainer({ tabs, defaultTab, activeTab: controlledTab, onTabChange, sx }: TabContainerProps) {
  const [internalTab, setInternalTab] = useState<string | number>(defaultTab ?? tabs[0]?.key ?? 0);
  const activeTab = controlledTab ?? internalTab;

  const handleChange = (_: React.SyntheticEvent, newValue: string | number) => {
    setInternalTab(newValue);
    onTabChange?.(newValue);
  };

  const activeContent = tabs.find((t) => String(t.key) === String(activeTab))?.content;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%", ...sx }} data-testid="tab-container__root">
      <Tabs
        value={activeTab}
        onChange={handleChange}
        data-testid="tab-container__tabs"
        sx={{
          borderBottom: "var(--stroke-1) solid var(--border-neutral-soft)",
          minHeight: "auto",
          "& .MuiTab-root": {
            textTransform: "none",
            minHeight: "var(--spacing-40)",
            px: "var(--spacing-12)",
          },
          "& .Mui-selected": {
            color: "var(--text-secondary-main) !important",
          },
          "& .MuiTabs-indicator": {
            backgroundColor: "var(--background-secondary-main)",
          },
        }}
      >
        {tabs.map((tab) => (
          <Tab key={tab.key} value={tab.key} label={tab.label} icon={tab.icon as any} iconPosition="start" className="font-style-9" data-testid={`tab-container__tab-${tab.key}`} />
        ))}
      </Tabs>
      <Box sx={{ flex: 1, overflow: "auto" }} data-testid="tab-container__panel">{activeContent}</Box>
    </Box>
  );
}
