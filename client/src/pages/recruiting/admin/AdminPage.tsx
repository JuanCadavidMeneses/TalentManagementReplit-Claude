import { useState } from "react";
import { Box, Tab, Tabs } from "@mui/material";
import OfferLetters from "./OfferLetters";
import SalaryCalculator from "./SalaryCalculator";
import EmailTemplates from "./EmailTemplates";

const ADMIN_TABS = [
  { id: "offer-letters", label: "Offer Letters" },
  { id: "email-templates", label: "Email Templates" },
  { id: "salary-calculator", label: "Salary Calculator" },
];

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState("offer-letters");

  return (
    <Box
      data-testid="admin-page__root"
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        minHeight: 0,
        overflow: "hidden",
        gap: "var(--spacing-16)",
      }}
    >
      <Box
        data-testid="admin-page__tabs-bar"
        sx={{
          flexShrink: 0,
        }}
      >
        <Tabs
          value={activeTab}
          onChange={(_, value) => setActiveTab(value)}
          variant="scrollable"
          scrollButtons={false}
          data-testid="admin-page__tabs"
          slotProps={{
            indicator: {
              sx: {
                backgroundColor: "var(--border-primary-main)",
                height: "var(--stroke-2)",
              },
            },
          }}
          sx={{ minHeight: "var(--spacing-48)" }}
        >
          {ADMIN_TABS.map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <Tab
                key={tab.id}
                value={tab.id}
                disableRipple
                data-testid={`admin-page__tab-${tab.id}`}
                label={
                  <Box className={isSelected ? "font-style-12" : "font-style-11"}>
                    {tab.label}
                  </Box>
                }
                sx={{
                  textTransform: "none",
                  color: "var(--text-primary-soft)",
                  minHeight: "var(--spacing-48)",
                  minWidth: "auto",
                  padding: "var(--spacing-8) var(--spacing-16)",
                  margin: 0,
                  "&.Mui-selected": {
                    color: "var(--text-primary-main)",
                  },
                  "&:hover": {
                    backgroundColor: "var(--action-primary-hovered)",
                  },
                  "&:focus-visible": {
                    outline: "var(--stroke-1-5) solid var(--border-primary-soft)",
                    outlineOffset: "var(--spacing-2)",
                  },
                }}
              />
            );
          })}
        </Tabs>
      </Box>

      <Box
        role="tabpanel"
        data-testid={`admin-page__tabpanel-${activeTab}`}
        sx={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}
      >
        {activeTab === "salary-calculator" ? (
          <SalaryCalculator />
        ) : activeTab === "email-templates" ? (
          <EmailTemplates />
        ) : (
          <OfferLetters />
        )}
      </Box>
    </Box>
  );
}
