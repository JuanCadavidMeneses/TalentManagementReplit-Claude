import { Box, Typography, Button, Tabs, Tab, CircularProgress } from "@mui/material";
import ArrowBackFilledIcon from "@/assets/icons/ArrowBackFilled.svg";
import ViewBorderFilledIcon from "@/assets/icons/ViewBorderFilled.svg";
import ShareBorderFilledIcon from "@/assets/icons/ShareBorderFilled.svg";


export type EditLayoutTypology = 
  | "ActivityAdjustment"
  | "Attendance"
  | "RestDayRequest"
  | "OutOfOfficeRequest"
  | "UnlockRequest"
  | "CreateAnnouncement"
  | "CreateArticle"
  | "CreateSurvey"
  | "CreateAssessment"
  | "CreateForm"
  | "BulkSend";

interface EditLayoutProps {
  title: string;
  typology?: EditLayoutTypology;
  onBack?: () => void;
  onClose?: () => void;
  children: React.ReactNode;
  subHeader?: React.ReactNode;
  actionBar?: React.ReactNode;
  tabs?: { label: string; index: number }[];
  activeTab?: number;
  onTabChange?: (index: number) => void;
  onPreview?: () => void;
  onSaveDraft?: () => void;
  onShare?: () => void;
  isPreviewDisabled?: boolean;
  isSaveDraftDisabled?: boolean;
  isShareDisabled?: boolean;
  onCancel?: () => void;
  onSave?: () => void;
  saving?: boolean;
  saveDisabled?: boolean;
}

export function EditLayout({
  title,
  typology = "Attendance",
  onBack,
  onClose,
  children,
  subHeader,
  actionBar,
  tabs,
  activeTab = 0,
  onTabChange,
  onPreview,
  onSaveDraft,
  onShare,
  isPreviewDisabled = false,
  isSaveDraftDisabled = false,
  isShareDisabled = false,
  onCancel,
  onSave,
  saving = false,
  saveDisabled = false,
}: EditLayoutProps) {
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100vh",
        backgroundColor: "var(--background-paper-main)",
        overflow: "hidden",
        padding: "var(--spacing-4)",
      }}
      data-typology={typology}
      data-testid="edit-layout-container"
    >
      <Box
        sx={{
          backgroundColor: "var(--background-paper-main)",
          flexShrink: 0,
          borderRadius: "var(--border-radius-10)",
          p: "var(--spacing-8)",
        }}
        data-testid="edit-layout-header"
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            height: "var(--spacing-64)",
            p: "var(--spacing-40)",
            backgroundColor: "var(--background-primary-subtle)",
            borderRadius: "var(--border-radius-10)",
            position: "relative",
          }}
          data-testid="edit-layout-header-inner"
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: "var(--spacing-8)", zIndex: 1 }}>
            {onBack && (
              <Box
                onClick={onBack}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--spacing-4)",
                  pl: "var(--spacing-8)",
                  pr: "var(--spacing-12)",
                  py: "var(--spacing-4)",
                  borderRadius: "var(--border-radius-98)",
                  cursor: "pointer",
                  "&:hover": {
                    backgroundColor: "var(--action-primary-hovered-surface)",
                  },
                }}
                data-testid="button-back"
              >
                <Box
                  sx={{
                    width: "var(--spacing-24)",
                    height: "var(--spacing-24)",
                    backgroundColor: "var(--icon-primary-main)",
                    mask: `url("${ArrowBackFilledIcon}") no-repeat center`,
                    maskSize: "contain",
                    WebkitMask: `url("${ArrowBackFilledIcon}") no-repeat center`,
                    WebkitMaskSize: "contain",
                  }}
                />
              </Box>
            )}
            <Typography
              className="font-style-18"
              sx={{ color: "var(--text-primary-main)" }}
              data-testid="edit-layout-title"
            >
              {title}
            </Typography>
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", gap: "var(--spacing-8)", zIndex: 1 }}>
            {actionBar}
            
          </Box>
        </Box>
      </Box>

      <Box
        className="MainContainer"
        sx={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          py: "var(--spacing-24)",
          gap: "var(--spacing-32)",
        }}
        data-testid="edit-layout-main"
      >
        {(tabs && tabs.length > 0 || onPreview || onSaveDraft || onShare) && (
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "var(--spacing-12)",
              flexShrink: 0,
              px: "var(--spacing-40)",
            }}
          >
            {tabs && tabs.length > 0 ? (
              <Tabs
                value={activeTab}
                onChange={(_, newValue) => onTabChange?.(newValue)}
                sx={{
                  minHeight: "var(--spacing-56)",
                  "& .MuiTabs-flexContainer": {
                    gap: 0,
                  },
                  "& .MuiTabs-indicator": {
                    backgroundColor: "var(--background-primary-main)",
                    height: "var(--spacing-4)",
                    borderRadius: "var(--border-radius-4)",
                  },
                }}
              >
                {tabs.map((tab) => {
                  const isSelected = tab.index === activeTab;
                  return (
                    <Tab
                      key={tab.index}
                      label={
                        <Box
                          className={isSelected ? "font-style-12" : "font-style-11"}
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: "var(--spacing-4)",
                          }}
                        >
                          {tab.label}
                        </Box>
                      }
                      disableRipple
                      id={`tab-${tab.index}`}
                      aria-controls={`tabpanel-${tab.index}`}
                      data-testid={`tab-${tab.index}`}
                      sx={{
                        textTransform: "none",
                        color: "var(--text-primary-soft)",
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
                      }}
                    />
                  );
                })}
              </Tabs>
            ) : (
              <Box />
            )}

            <Box sx={{ display: "flex", gap: "var(--spacing-8)" }}>
              {onPreview && (
                <Button
                  variant="outlined"
                  size="large"
                  onClick={onPreview}
                  disabled={isPreviewDisabled}
                  className="font-style-9"
                  sx={{
                    textTransform: "none",
                    borderRadius: "var(--border-radius-98)",
                    border: "var(--stroke-1) solid var(--border-primary-main)",
                    color: "var(--text-primary-main)",
                    px: "var(--spacing-16)",
                    py: "var(--spacing-8)",
                    display: "flex",
                    alignItems: "center",
                    gap: "var(--spacing-8)",
                    "&:hover": {
                      border: "var(--stroke-1) solid var(--border-primary-main)",
                      backgroundColor: "var(--action-primary-hovered)",
                    },
                  }}
                >
                  <Box
                    component="img"
                    src={ViewBorderFilledIcon}
                    alt="Preview"
                    sx={{ 
                      width: "var(--spacing-24)", 
                      height: "var(--spacing-24)",
                    }}
                  />
                  Preview
                </Button>
              )}
              {onShare && (
                <Button
                  variant="contained"
                  size="large"
                  onClick={onShare}
                  disabled={isShareDisabled}
                  className="font-style-9"
                  sx={{
                    textTransform: "none",
                    borderRadius: "var(--border-radius-98)",
                    backgroundColor: "var(--background-primary-main)",
                    color: "var(--text-softer)",
                    px: "var(--spacing-16)",
                    py: "var(--spacing-8)",
                    display: "flex",
                    alignItems: "center",
                    gap: "var(--spacing-8)",
                    boxShadow: "none",
                    "&:hover": {
                      backgroundColor: "var(--background-primary-hard)",
                      boxShadow: "none",
                    },
                  }}
                >
                  <Box
                    component="img"
                    src={ShareBorderFilledIcon}
                    alt="Publish"
                    sx={{ 
                      width: "var(--spacing-24)", 
                      height: "var(--spacing-24)",
                      filter: "brightness(0) invert(1)",
                    }}
                  />
                  Publish
                </Button>
              )}
            </Box>
          </Box>
        )}

        {subHeader && (
          <Box
            sx={{
              flexShrink: 0,
              px: "var(--spacing-40)",
            }}
            data-testid="edit-layout-subheader"
          >
            {subHeader}
          </Box>
        )}
        <Box sx={{ flex: 1, overflow: "auto", minHeight: 0 }}>
          <Box sx={{ px: "var(--spacing-40)", pb: "var(--spacing-8)" }}>
            {children}
          </Box>
        </Box>
      </Box>

      {(onCancel || onSave) && (
        <Box
          sx={{
            flexShrink: 0,
            backgroundColor: "var(--background-paper-main)",
            boxShadow: "var(--shadow-4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            px: "var(--spacing-40)",
            py: "var(--spacing-16)",
            gap: "var(--spacing-8)",
          }}
          data-testid="edit-layout-bottombar"
        >
          {onCancel && (
            <Button
              variant="outlined"
              size="large"
              onClick={onCancel}
              className="font-style-9"
              sx={{
                textTransform: "none",
                borderRadius: "var(--border-radius-98)",
                border: "var(--stroke-1) solid var(--border-primary-main)",
                color: "var(--text-primary-main)",
                px: "var(--spacing-24)",
                py: "var(--spacing-8)",
                "&:hover": {
                  border: "var(--stroke-1) solid var(--border-primary-main)",
                  backgroundColor: "var(--action-primary-hovered)",
                },
              }}
            >
              Cancel
            </Button>
          )}
          {onSave && (
            <Button
              variant="contained"
              size="large"
              onClick={onSave}
              disabled={saving || saveDisabled}
              className="font-style-9"
              startIcon={
                saving ? (
                  <CircularProgress size={16} color="inherit" />
                ) : null
              }
              sx={{
                textTransform: "none",
                borderRadius: "var(--border-radius-98)",
                backgroundColor: "var(--background-primary-main)",
                color: "var(--text-softer)",
                px: "var(--spacing-24)",
                py: "var(--spacing-8)",
                boxShadow: "none",
                "&:hover": {
                  backgroundColor: "var(--background-primary-hard)",
                  boxShadow: "none",
                },
                "&:disabled": {
                  backgroundColor: "var(--border-disabled)",
                  color: "var(--text-neutral-main)",
                },
              }}
            >
              Save
            </Button>
          )}
        </Box>
      )}
    </Box>
  );
}
