import { Box, Typography, Tabs, Tab, CircularProgress } from "@mui/material";
import ArrowBackFilledIcon from "@/assets/icons/ArrowBackFilled.svg";
import ViewBorderFilledIcon from "@/assets/icons/ViewBorderFilled.svg";
import SaveDraftBorderFilledIcon from "@/assets/icons/SaveDraftBorderFilled.svg";
import ShareBorderFilledIcon from "@/assets/icons/ShareBorderFilled.svg";
import { IqorPrimaryButton, IqorSecondaryButton } from "@/components/iqorDialog";

interface EditLayoutProps {
  title: string;
  onBack?: () => void;
  backDisabled?: boolean;
  children: React.ReactNode;
  sidePanel?: React.ReactNode;
  customHeader?: React.ReactNode;
  subHeader?: React.ReactNode;
  actionBar?: React.ReactNode;
  headerRightSlot?: React.ReactNode;
  titleAdornment?: React.ReactNode;
  bottomBar?: React.ReactNode;
  tabs?: { label: React.ReactNode; index: number }[];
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
  hideHeader?: boolean;
  compact?: boolean;
  noContentPadding?: boolean;
  splitCardStyle?: boolean;
  /** Keep every tab visible at all widths: tabs share the row and shrink instead of scrolling. */
  fitTabs?: boolean;
}

export function EditLayout({
  title,
  onBack,
  backDisabled = false,
  children,
  sidePanel,
  customHeader,
  subHeader,
  actionBar,
  headerRightSlot,
  titleAdornment,
  bottomBar,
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
  hideHeader = false,
  compact = false,
  noContentPadding = false,
  splitCardStyle = false,
  fitTabs = false,
}: EditLayoutProps) {
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        backgroundColor: "var(--background-paper-main)",
        overflow: "hidden",
        padding: compact ? 0 : "var(--spacing-4)",
      }}
      data-testid="edit-layout-container"
    >
      {!hideHeader && (
      <Box
        sx={{
          backgroundColor: "var(--background-paper-main)",
          flexShrink: 0,
          borderRadius: "var(--border-radius-10)",
          p: "var(--spacing-8)",
        }}
        data-testid="edit-layout-header"
      >
        {customHeader ? (
          <Box data-testid="edit-layout-header-inner">
            {customHeader}
          </Box>
        ) : (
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
            <Box sx={{ display: "flex", alignItems: "center", zIndex: 1 }}>
              {onBack && (
                <Box
                  onClick={backDisabled ? undefined : onBack}
                  aria-disabled={backDisabled || undefined}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: "var(--spacing-4)",
                    pl: "var(--spacing-8)",
                    pr: "var(--spacing-12)",
                    py: "var(--spacing-4)",
                    borderRadius: "var(--border-radius-pill)",
                    cursor: backDisabled ? "not-allowed" : "pointer",
                    opacity: backDisabled ? 0.4 : 1,
                    pointerEvents: backDisabled ? "none" : "auto",
                    "&:hover": {
                      backgroundColor: backDisabled ? "transparent" : "var(--action-primary-hovered-surface)",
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
                  <Typography
                    className="font-style-11"
                    sx={{
                      color: "var(--text-primary-main)",
                    }}
                  >
                    Back
                  </Typography>
                </Box>
              )}
            </Box>

            <Box
              sx={{
                position: "absolute",
                left: "50%",
                transform: "translateX(-50%)",
                display: "flex",
                alignItems: "center",
                gap: "var(--spacing-12)",
                maxWidth: "calc(100% - var(--spacing-320))",
              }}
            >
              <Typography
                className="font-style-22"
                sx={{ color: "var(--text-primary-main)", whiteSpace: "nowrap" }}
                data-testid="edit-layout-title"
              >
                {title}
              </Typography>
              {titleAdornment}
            </Box>

            <Box sx={{ display: "flex", alignItems: "center", gap: "var(--spacing-8)", zIndex: 1 }}>
              {headerRightSlot}
              {actionBar}
            </Box>
          </Box>
        )}
      </Box>
      )}

      <Box
        className="MainContainer"
        sx={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          overflowX: "hidden",
          overflowY: "hidden",
          minHeight: 0,
          px: noContentPadding ? 0 : compact ? "var(--spacing-12)" : "var(--spacing-40)",
          pt: noContentPadding ? 0 : compact ? "var(--spacing-12)" : "var(--spacing-24)",
          pb: 0,
          gap: noContentPadding ? 0 : compact ? "var(--spacing-16)" : "var(--spacing-32)",
        }}
        data-testid="edit-layout-main"
      >
        {subHeader && (
          <Box
            sx={{
              flexShrink: 0,
            }}
            data-testid="edit-layout-subheader"
          >
            {subHeader}
          </Box>
        )}

        {(tabs && tabs.length > 0 || onPreview || onSaveDraft || onShare) && (
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexShrink: 0,
            }}
          >
            {tabs && tabs.length > 0 ? (
              <Tabs
                value={activeTab}
                onChange={(_, newValue) => onTabChange?.(newValue)}
                data-testid="edit-layout__tabs"
                variant={fitTabs ? "standard" : "scrollable"}
                scrollButtons={fitTabs ? false : "auto"}
                allowScrollButtonsMobile={!fitTabs}
                sx={{
                  minHeight: fitTabs ? "var(--spacing-36)" : "var(--spacing-56)",
                  minWidth: 0,
                  maxWidth: "100%",
                  ...(fitTabs ? { flex: 1, width: "100%" } : {}),
                  "& .MuiTabs-flexContainer": {
                    gap: 0,
                  },
                  ...(fitTabs
                    ? {
                        "& .MuiTabs-scroller": { overflow: "visible !important" },
                        "& .MuiTabs-flexContainer": {
                          gap: "var(--spacing-16)",
                          px: "var(--spacing-16)",
                        },
                      }
                    : {}),
                  "& .MuiTabs-indicator": {
                    backgroundColor: "var(--background-primary-main)",
                    height: fitTabs ? "var(--spacing-2)" : "var(--spacing-4)",
                    borderRadius: "var(--border-radius-4)",
                  },
                  "& .MuiTabs-scrollButtons.Mui-disabled": {
                    opacity: 0.3,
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
                            px: "calc(var(--spacing-12) + var(--spacing-4))",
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
                        minHeight: fitTabs ? "var(--spacing-36)" : "var(--spacing-56)",
                        minWidth: fitTabs ? 0 : "auto",
                        ...(fitTabs
                          ? {
                              flex: "0 1 auto",
                              maxWidth: "none",
                              overflow: "hidden",
                              "& .MuiBox-root": { minWidth: 0 },
                              "& span, & .MuiBox-root > span": {
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              },
                            }
                          : {}),
                        padding: fitTabs
                          ? "var(--spacing-4) var(--spacing-6)"
                          : "var(--spacing-8) var(--spacing-16)",
                        margin: 0,
                        borderBottom: `var(${fitTabs ? "--stroke-1" : "--stroke-2"}) solid transparent`,
                        transition: "color 0.2s ease, border-color 0.2s ease, background-color 0.2s ease",
                        "&.Mui-selected": {
                          color: "var(--text-primary-main)",
                          borderBottom: `var(${fitTabs ? "--stroke-1" : "--stroke-2"}) solid var(--border-primary-main)`,
                        },
                        "&:hover": {
                          backgroundColor: "var(--action-primary-hovered)",
                        },
                        "&.Mui-selected:hover": {
                          color: "var(--text-primary-main)",
                          borderBottom: `var(${fitTabs ? "--stroke-1" : "--stroke-2"}) solid var(--border-primary-main)`,
                          backgroundColor: "var(--action-primary-hovered)",
                        },
                        "&:focus-visible": {
                          outline: "var(--stroke-2) solid var(--border-primary-soft)",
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
                <IqorSecondaryButton
                  size="large"
                  onClick={onPreview}
                  disabled={isPreviewDisabled}
                  data-testid="edit-layout__preview-button"
                  startIcon={
                    <Box
                      component="img"
                      src={ViewBorderFilledIcon}
                      alt=""
                      sx={{ width: "var(--spacing-24)", height: "var(--spacing-24)" }}
                    />
                  }
                  sx={{
                    border: "var(--stroke-1) solid var(--border-primary-main)",
                    color: "var(--text-primary-main)",
                    "&:hover": {
                      border: "var(--stroke-1) solid var(--border-primary-main)",
                      backgroundColor: "var(--action-primary-hovered)",
                    },
                  }}
                >
                  Preview
                </IqorSecondaryButton>
              )}
              {onSaveDraft && (
                <IqorSecondaryButton
                  size="large"
                  onClick={onSaveDraft}
                  disabled={isSaveDraftDisabled}
                  data-testid="edit-layout__save-draft-button"
                  startIcon={
                    <Box
                      component="img"
                      src={SaveDraftBorderFilledIcon}
                      alt=""
                      sx={{ width: "var(--spacing-24)", height: "var(--spacing-24)" }}
                    />
                  }
                  sx={{
                    border: "var(--stroke-1) solid var(--border-primary-main)",
                    color: "var(--text-primary-main)",
                    "&:hover": {
                      border: "var(--stroke-1) solid var(--border-primary-main)",
                      backgroundColor: "var(--action-primary-hovered)",
                    },
                  }}
                >
                  Save Draft
                </IqorSecondaryButton>
              )}
              {onShare && (
                <IqorPrimaryButton
                  size="large"
                  onClick={onShare}
                  disabled={isShareDisabled}
                  data-testid="edit-layout__share-button"
                  startIcon={
                    <Box
                      component="img"
                      src={ShareBorderFilledIcon}
                      alt=""
                      sx={{
                        width: "var(--spacing-24)",
                        height: "var(--spacing-24)",
                        filter: "brightness(0) invert(1)",
                      }}
                    />
                  }
                >
                  Publish
                </IqorPrimaryButton>
              )}
            </Box>
          </Box>
        )}

        {sidePanel ? (
          <Box
            sx={{
              flex: 1,
              minHeight: 0,
              display: "flex",
              overflow: "hidden",
              gap: "var(--spacing-16)",
            }}
            data-testid="edit-layout-split-content"
          >
            <Box
              sx={{
                flexShrink: 0,
                display: 'flex',
                overflow: 'hidden',
                ...(splitCardStyle ? {
                  borderRadius: 'var(--border-radius-10)',
                  border: 'var(--stroke-1) solid var(--border-neutral-soft)',
                  background: 'var(--background-paper-main)',
                  boxShadow: 'var(--shadow-1)',
                } : {}),
              }}
              data-testid="edit-layout-split-side"
            >
              {sidePanel}
            </Box>
            <Box
              sx={{
                flex: 1,
                minWidth: 0,
                overflowY: "auto",
                '&::-webkit-scrollbar': { width: 'var(--spacing-4)', backgroundColor: 'transparent' },
                '&::-webkit-scrollbar-track': { backgroundColor: 'transparent', border: 'none' },
                '&::-webkit-scrollbar-thumb': { backgroundColor: 'var(--background-primary-soft)', borderRadius: 'var(--border-radius-4)', border: 'none' },
                scrollbarWidth: 'thin',
                scrollbarColor: 'var(--background-primary-soft) transparent',
                ...(splitCardStyle ? {
                  borderRadius: 'var(--border-radius-10)',
                  border: 'var(--stroke-1) solid var(--border-neutral-soft)',
                  background: 'var(--background-paper-main)',
                  boxShadow: 'var(--shadow-1)',
                } : {}),
              }}
              data-testid="edit-layout-split-main"
            >
              {children}
            </Box>
          </Box>
        ) : (
          <Box
            sx={{
              flex: 1,
              minHeight: 0,
              overflowY: "auto",
              overflowX: "hidden",
              pb: noContentPadding ? 0 : compact ? "var(--spacing-12)" : "var(--spacing-24)",
              '&::-webkit-scrollbar': { width: 'var(--spacing-4)', backgroundColor: 'transparent' },
              '&::-webkit-scrollbar-track': { backgroundColor: 'transparent', border: 'none' },
              '&::-webkit-scrollbar-thumb': { backgroundColor: 'var(--background-primary-soft)', borderRadius: 'var(--border-radius-4)', border: 'none' },
              scrollbarWidth: 'thin',
              scrollbarColor: 'var(--background-primary-soft) transparent',
            }}
            data-testid="edit-layout-content"
          >
            {children}
          </Box>
        )}
      </Box>

      {bottomBar && (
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
          {bottomBar}
        </Box>
      )}

      {!bottomBar && (onCancel || onSave) && (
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
            <IqorSecondaryButton
              size="large"
              onClick={onCancel}
              data-testid="edit-layout__cancel-button"
              sx={{
                border: "var(--stroke-1) solid var(--border-primary-main)",
                color: "var(--text-primary-main)",
                "&:hover": {
                  border: "var(--stroke-1) solid var(--border-primary-main)",
                  backgroundColor: "var(--action-primary-hovered)",
                },
              }}
            >
              Cancel
            </IqorSecondaryButton>
          )}
          {onSave && (
            <IqorPrimaryButton
              size="large"
              onClick={onSave}
              disabled={saving || saveDisabled}
              data-testid="edit-layout__save-button"
              startIcon={saving ? <CircularProgress size={16} color="inherit" data-testid="edit-layout__save-spinner" /> : null}
            >
              Save
            </IqorPrimaryButton>
          )}
        </Box>
      )}
    </Box>
  );
}
