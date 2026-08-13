import { useCallback, useMemo, useRef, useState } from "react";
import {
  Box,
  Checkbox,
  Chip,
  Divider,
  FormControlLabel,
  IconButton,
  MenuItem,
  Tab,
  Tabs,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import FroalaEditorComponent from "react-froala-wysiwyg";
import FroalaEditor from "froala-editor";
import "froala-editor/css/froala_style.min.css";
import "froala-editor/css/froala_editor.pkgd.min.css";
import "froala-editor/js/plugins.pkgd.min.js";
import "@/styles/froala-overrides.css";
import "@/styles/froalaIconOverrides";
import { undoRedoHandlers } from "@/styles/froalaIconOverrides";
import { EditLayout } from "@/components/layout/EditLayout";
import { IqorModal, IqorPrimaryButton, IqorSecondaryButton } from "@/components/iqorDialog";
import ArrowBackFilledIcon from "@/assets/icons/ArrowBackFilled.svg";
import PreviewBorderFilledIcon from "@/assets/icons/PreviewBorderFilled.svg";
import HistoryBorderFilledIcon from "@/assets/icons/HistoryBorderFilled.svg";
import DeleteBorderFilledIcon from "@/assets/icons/DeleteBorderFilled.svg";
import UploadBorderFilledIcon from "@/assets/icons/UploadBorderFilled.svg";
import InputControlsPanel from "./InputControlsPanel";
import HRTokensPanel from "./HRTokensPanel";
import {
  FILE_TYPE_OPTIONS,
  RENDER_MODE_OPTIONS,
  createDefaultComponent,
  generateComponentHtml,
  getComponentTypeLabel,
  parseComponentFromElement,
  replaceTokensWithSampleData,
  TOKEN_SPAN_STYLE,
  type ComponentType,
  type LetterComponent,
} from "./letterEditorTokens";
import {
  COUNTRY_OPTIONS,
  LETTER_TYPE_OPTIONS,
  formatLetterDate,
  getCountryLabel,
  type LetterTemplate,
} from "./offerLetterTypes";

interface LetterTemplateEditorProps {
  template: LetterTemplate | null;
  onBack: () => void;
  onSaved: (saved: LetterTemplate, mode: "create" | "edit") => void;
  onError: (message: string) => void;
}

function FieldLabel({ label, required, testId }: { label: string; required?: boolean; testId: string }) {
  return (
    <Typography
      className="font-style-8"
      data-testid={testId}
      sx={{ color: "var(--text-neutral-hard)", mb: "var(--spacing-2)", whiteSpace: "nowrap" }}
    >
      {required && (
        <Box component="span" sx={{ color: "var(--text-extended-red-hard)", mr: "2px" }}>
          *
        </Box>
      )}
      {label}
    </Typography>
  );
}

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    fontFamily: "var(--font-family)",
    fontSize: "var(--font-size-5)",
    height: "var(--spacing-32)",
    borderRadius: "var(--border-radius-8)",
    backgroundColor: "var(--background-paper-main)",
    "& fieldset": { borderColor: "var(--border-neutral-soft)" },
    "&:hover fieldset": { borderColor: "var(--border-neutral-soft)" },
    "&.Mui-focused fieldset": { borderColor: "var(--border-primary-soft)" },
  },
  "& .MuiOutlinedInput-input": {
    padding: "var(--spacing-4) var(--spacing-8)",
  },
  "& .MuiOutlinedInput-input::placeholder": {
    color: "var(--text-primary-soft)",
    opacity: 1,
  },
};

function ConfigFieldLabel({ label, testId }: { label: string; testId: string }) {
  return (
    <Typography
      className="font-style-10"
      data-testid={testId}
      sx={{ color: "var(--text-primary-main)", mb: "var(--spacing-4)", whiteSpace: "nowrap" }}
    >
      {label}
    </Typography>
  );
}

const configFieldSx = {
  "& .MuiOutlinedInput-root": {
    fontFamily: "var(--font-family)",
    fontSize: "var(--font-size-5)",
    height: "var(--spacing-44)",
    borderRadius: "var(--border-radius-8)",
    backgroundColor: "var(--background-paper-main)",
    "& fieldset": { borderColor: "var(--border-neutral-soft)" },
    "&:hover fieldset": { borderColor: "var(--border-primary-soft)" },
    "&.Mui-focused fieldset": { borderColor: "var(--border-primary-main)" },
    "&.Mui-disabled": { backgroundColor: "var(--background-neutral-subtle)" },
  },
  "& .MuiOutlinedInput-input": {
    padding: "var(--spacing-8) var(--spacing-12)",
  },
  "& .MuiOutlinedInput-input::placeholder": {
    color: "var(--text-primary-soft)",
    opacity: 1,
  },
  "& .MuiFormHelperText-root": {
    fontFamily: "var(--font-family)",
    fontSize: "var(--font-size-4)",
    color: "var(--text-error-main)",
    marginLeft: 0,
  },
};

const selectMenuProps = {
  PaperProps: {
    sx: {
      padding: "var(--spacing-4)",
      "& .MuiMenuItem-root": {
        fontFamily: "var(--font-family)",
        fontSize: "var(--font-size-5)",
        borderRadius: "var(--border-radius-8)",
        "&:hover": { backgroundColor: "var(--action-primary-hovered)" },
        "&.Mui-focusVisible": { backgroundColor: "var(--action-primary-hovered)" },
      },
    },
  },
};

function HeaderActionButton({
  label,
  iconUrl,
  onClick,
  testId,
}: {
  label: string;
  iconUrl: string;
  onClick: () => void;
  testId: string;
}) {
  return (
    <IqorSecondaryButton
      size="small"
      onClick={onClick}
      data-testid={testId}
      startIcon={
        <Box
          component="span"
          sx={{
            display: "inline-block",
            width: "var(--spacing-16)",
            height: "var(--spacing-16)",
            backgroundColor: "currentColor",
            mask: `url("${iconUrl}") no-repeat center`,
            maskSize: "contain",
            WebkitMask: `url("${iconUrl}") no-repeat center`,
            WebkitMaskSize: "contain",
            flexShrink: 0,
          }}
        />
      }
      sx={{
        border: "var(--stroke-1) solid var(--border-neutral-soft)",
        whiteSpace: "nowrap",
        "&:hover": {
          border: "var(--stroke-1) solid var(--border-neutral-soft)",
          backgroundColor: "var(--action-primary-hovered)",
        },
      }}
    >
      {label}
    </IqorSecondaryButton>
  );
}

const panelTabSx = {
  textTransform: "none",
  color: "var(--text-primary-soft)",
  fontFamily: "var(--font-family)",
  fontSize: "var(--font-size-5)",
  fontWeight: "var(--font-weight-semi-bold)",
  minHeight: "var(--spacing-44)",
  minWidth: "auto",
  padding: "var(--spacing-8) var(--spacing-12)",
  margin: 0,
  "&.Mui-selected": { color: "var(--text-primary-main)" },
  "&:hover": { backgroundColor: "var(--action-primary-hovered)" },
  "&:focus-visible": {
    outline: "var(--stroke-1-5) solid var(--border-primary-soft)",
    outlineOffset: "var(--spacing-2)",
  },
};

export default function LetterTemplateEditor({
  template,
  onBack,
  onSaved,
  onError,
}: LetterTemplateEditorProps) {
  const isEdit = !!template;
  const [name, setName] = useState(template?.name ?? "");
  const [letterType, setLetterType] = useState(
    template?.letterType && LETTER_TYPE_OPTIONS.includes(template.letterType)
      ? template.letterType
      : "",
  );
  const [country, setCountry] = useState(template?.country ?? "All");
  const [status, setStatus] = useState(template?.status ?? "Active");
  const [leftPanelTab, setLeftPanelTab] = useState(0);
  const [saving, setSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [charCount, setCharCount] = useState(() => {
    if (!template?.content) return 0;
    const tmp = document.createElement("div");
    tmp.innerHTML = template.content;
    return (tmp.textContent || "").length;
  });

  const editorRef = useRef<any>(null);
  const contentRef = useRef<string>(template?.content ?? "");
  const [editorModel, setEditorModel] = useState(template?.content ?? "");

  const updateCharCount = useCallback((html: string) => {
    const tmp = document.createElement("div");
    tmp.innerHTML = html;
    setCharCount((tmp.textContent || "").length);
  }, []);

  const hasSavedSelectionRef = useRef(false);

  const restoreSelection = (editor: any) => {
    editor.events?.focus?.();
    if (hasSavedSelectionRef.current) {
      editor.selection?.restore?.();
      hasSavedSelectionRef.current = false;
    }
    if (editor.selection?.setAtEnd && !editor.selection?.inEditor?.()) {
      editor.selection.setAtEnd(editor.el);
      editor.selection.restore?.();
    }
  };

  const insertHtmlAtCursor = useCallback(
    (html: string) => {
      const editor = editorRef.current;
      if (!editor) return;
      restoreSelection(editor);
      editor.html?.insert?.(html, false);
      editor.undo?.saveStep?.();
      const raw = editor.html?.get?.() ?? contentRef.current;
      contentRef.current = raw;
      setEditorModel(raw);
      updateCharCount(raw);
    },
    [updateCharCount],
  );

  const insertComponent = useCallback(
    (type: ComponentType) => {
      const id = `comp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const component = createDefaultComponent(type, id);
      insertHtmlAtCursor(`${generateComponentHtml(component)}&nbsp;`);
    },
    [insertHtmlAtCursor],
  );

  const [editingComponent, setEditingComponent] = useState<LetterComponent | null>(null);
  const [showComponentEditor, setShowComponentEditor] = useState(false);
  const componentDialogOpenRef = useRef(false);
  const signatureFileInputRef = useRef<HTMLInputElement | null>(null);

  const openComponentEditor = useCallback((el: Element) => {
    componentDialogOpenRef.current = true;
    setEditingComponent(parseComponentFromElement(el));
    setShowComponentEditor(true);
  }, []);

  const closeComponentEditor = useCallback(() => {
    componentDialogOpenRef.current = false;
    setShowComponentEditor(false);
    setEditingComponent(null);
  }, []);

  const applyHtmlUpdate = useCallback(
    (mutate: (doc: Document) => boolean, focusComponentId?: string) => {
      const editor = editorRef.current;
      const currentHtml = editor?.html?.get?.() ?? contentRef.current;
      const doc = new DOMParser().parseFromString(currentHtml, "text/html");
      if (!mutate(doc)) return;
      const newHtml = doc.body.innerHTML;
      contentRef.current = newHtml;
      if (editor?.html?.set) {
        editor.html.set(newHtml);
        editor.undo?.saveStep?.();
      }
      setEditorModel(newHtml);
      updateCharCount(newHtml);
      requestAnimationFrame(() => {
        const ed = editorRef.current;
        if (!ed) return;
        try {
          ed.events?.focus?.();
          if (focusComponentId && ed.el) {
            const el = ed.el.querySelector(`[data-component-id="${focusComponentId}"]`);
            if (el && ed.selection?.setAfter) {
              ed.selection.setAfter(el);
              ed.selection.restore?.();
            }
          }
          ed.selection?.save?.();
          hasSavedSelectionRef.current = true;
        } catch {
          hasSavedSelectionRef.current = false;
        }
      });
    },
    [updateCharCount],
  );

  const handleSaveComponentEdit = useCallback(() => {
    if (!editingComponent) return;
    applyHtmlUpdate((doc) => {
      const el = doc.querySelector(`[data-component-id="${editingComponent.id}"]`);
      if (!el) return false;
      el.outerHTML = generateComponentHtml(editingComponent);
      return true;
    }, editingComponent.id);
    closeComponentEditor();
  }, [applyHtmlUpdate, closeComponentEditor, editingComponent]);

  const handleRemoveComponent = useCallback(() => {
    if (!editingComponent) return;
    applyHtmlUpdate((doc) => {
      const el = doc.querySelector(`[data-component-id="${editingComponent.id}"]`);
      if (!el) return false;
      const next = el.nextSibling;
      if (next?.nodeType === Node.TEXT_NODE && next.textContent === "\u00a0") {
        next.remove();
      }
      el.remove();
      return true;
    });
    closeComponentEditor();
  }, [applyHtmlUpdate, closeComponentEditor, editingComponent]);

  const handleSignatureImageUpload = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = typeof reader.result === "string" ? reader.result : "";
        if (!dataUrl) return;
        setEditingComponent((prev) => (prev ? { ...prev, signatureImage: dataUrl } : prev));
      };
      reader.readAsDataURL(file);
    },
    [],
  );

  const insertToken = useCallback(
    (tokenKey: string, _sampleValue: string) => {
      const tokenHtml = `<span class="v4-token" data-token-key="${tokenKey}" style="${TOKEN_SPAN_STYLE}" contenteditable="false">{{${tokenKey}}}</span>&nbsp;`;
      insertHtmlAtCursor(tokenHtml);
    },
    [insertHtmlAtCursor],
  );

  const froalaConfig = useMemo(
    () => ({
      key: "open",
      attribution: false,
      placeholderText: "Compose your letter template here...",
      charCounterCount: false,
      toolbarButtons: {
        undoRedo: {
          buttons: ["customUndo", "customRedo"],
          buttonsVisible: 2,
        },
        moreText: {
          buttons: [
            "bold",
            "italic",
            "underline",
            "strikeThrough",
            "subscript",
            "superscript",
            "fontFamily",
            "fontSize",
            "textColor",
            "backgroundColor",
            "clearFormatting",
          ],
        },
        moreParagraph: {
          buttons: [
            "alignLeft",
            "alignCenter",
            "formatOLSimple",
            "alignRight",
            "alignJustify",
            "formatOL",
            "formatUL",
            "paragraphFormat",
            "lineHeight",
            "outdent",
            "indent",
            "quote",
          ],
        },
        moreRich: {
          buttons: [
            "insertLink",
            "insertImage",
            "insertTable",
            "specialCharacters",
            "insertHR",
          ],
        },
        moreMisc: {
          buttons: [],
          align: "right",
          buttonsVisible: 0,
        },
      },
      enter: FroalaEditor.ENTER_P,
      fontFamilySelection: true,
      fontSizeSelection: true,
      paragraphFormatSelection: true,
      heightMin: 0,
      heightMax: 100000,
      htmlAllowedAttrs: [
        "class",
        "style",
        "data-component-id",
        "data-component-type",
        "data-component-config",
        "data-token-key",
        "contenteditable",
        "id",
        "href",
        "src",
        "alt",
        "title",
        "name",
        "width",
        "height",
        "colspan",
        "rowspan",
        "border",
        "cellpadding",
        "cellspacing",
      ],
      events: {
        initialized: function (this: any) {
          editorRef.current = this;
          undoRedoHandlers.handleUndo = () => this.undo?.run?.();
          undoRedoHandlers.handleRedo = () => this.redo?.run?.();
        },
        blur: function (this: any) {
          try {
            this.selection?.save?.();
            hasSavedSelectionRef.current = true;
          } catch {
            hasSavedSelectionRef.current = false;
          }
        },
        click: function (this: any, clickEvent: any) {
          const target = clickEvent?.target as HTMLElement | null;
          const compEl = target?.closest?.(".v4-component");
          if (compEl) {
            try {
              this.selection?.save?.();
              hasSavedSelectionRef.current = true;
            } catch {
              hasSavedSelectionRef.current = false;
            }
            openComponentEditor(compEl);
          }
        },
        destroy: function () {
          undoRedoHandlers.handleUndo = null;
          undoRedoHandlers.handleRedo = null;
        },
      },
    }),
    [openComponentEditor],
  );

  const handleModelChange = useCallback(
    (raw: string) => {
      contentRef.current = raw;
      setEditorModel(raw);
      updateCharCount(raw);
    },
    [updateCharCount],
  );

  const canSave = name.trim().length > 0 && LETTER_TYPE_OPTIONS.includes(letterType);

  const handleSave = async () => {
    if (!canSave || saving) return;
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        letterType,
        country,
        status,
        content: contentRef.current,
      };
      const res = await fetch(
        isEdit ? `/api/letter-templates/${template!.id}` : "/api/letter-templates",
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error || "Failed to save template");
      }
      const saved = (await res.json()) as LetterTemplate;
      onSaved(saved, isEdit ? "edit" : "create");
      onBack();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to save template");
    } finally {
      setSaving(false);
    }
  };

  const previewHtml = useMemo(
    () => (showPreview ? replaceTokensWithSampleData(contentRef.current) : ""),
    [showPreview],
  );

  return (
    <Box
      data-testid="letter-template-editor__root"
      sx={{
        position: "fixed",
        inset: 0,
        zIndex: 1300,
        backgroundColor: "var(--background-paper-main)",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <EditLayout
        title=""
        hideHeader={false}
        customHeader={
          <Box
            data-testid="letter-template-editor__header"
            sx={{
              display: "flex",
              alignItems: "center",
              gap: "var(--spacing-12)",
              px: "var(--spacing-16)",
              py: "var(--spacing-8)",
              borderBottom: "var(--stroke-1) solid var(--border-neutral-soft)",
            }}
          >
            <IconButton
              onClick={onBack}
              data-testid="letter-template-editor__back-button"
              sx={{
                width: "var(--spacing-36)",
                height: "var(--spacing-36)",
                borderRadius: "var(--border-radius-pill)",
                "&:hover": { backgroundColor: "var(--action-primary-hovered)" },
              }}
            >
              <Box
                sx={{
                  width: "var(--spacing-20)",
                  height: "var(--spacing-20)",
                  backgroundColor: "var(--icon-primary-main)",
                  mask: `url("${ArrowBackFilledIcon}") no-repeat center`,
                  maskSize: "contain",
                  WebkitMask: `url("${ArrowBackFilledIcon}") no-repeat center`,
                  WebkitMaskSize: "contain",
                }}
              />
            </IconButton>
            <Typography
              className="font-style-18"
              sx={{ color: "var(--text-primary-main)" }}
              data-testid="letter-template-editor__title"
            >
              {isEdit ? "Edit Template" : "Create Template"}
            </Typography>
          </Box>
        }
        onCancel={onBack}
        onSave={handleSave}
        saving={saving}
        saveDisabled={!canSave}
        noContentPadding
      >
        <Box
          sx={{
            flex: 1,
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
            px: "var(--spacing-16)",
            pt: "var(--spacing-12)",
            pb: "var(--spacing-12)",
            gap: "var(--spacing-12)",
          }}
        >
          {/* Header fields row */}
          <Box
            data-testid="letter-template-editor__fields-row"
            sx={{
              display: "flex",
              alignItems: "flex-end",
              gap: "var(--spacing-12)",
              flexWrap: "wrap",
            }}
          >
            <Box sx={{ width: "var(--spacing-192)" }}>
              <FieldLabel label="Template Name" required testId="letter-template-editor__name-label" />
              <TextField
                size="small"
                fullWidth
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Template Name"
                data-testid="letter-template-editor__name-input"
                sx={fieldSx}
              />
            </Box>

            <Box sx={{ width: "var(--spacing-160)" }}>
              <FieldLabel label="Letter Type" required testId="letter-template-editor__letter-type-label" />
              <TextField
                size="small"
                select
                fullWidth
                value={letterType}
                onChange={(e) => setLetterType(e.target.value)}
                data-testid="letter-template-editor__letter-type-select"
                sx={fieldSx}
                slotProps={{
                  select: {
                    displayEmpty: true,
                    MenuProps: selectMenuProps,
                    renderValue: (v: unknown) =>
                      (v as string) || (
                        <Box component="span" sx={{ color: "var(--text-primary-soft)" }}>
                          Select
                        </Box>
                      ),
                  },
                }}
              >
                {LETTER_TYPE_OPTIONS.map((opt) => (
                  <MenuItem
                    key={opt}
                    value={opt}
                    className="font-style-9"
                    data-testid={`letter-template-editor__letter-type-option-${opt.toLowerCase()}`}
                  >
                    {opt}
                  </MenuItem>
                ))}
              </TextField>
            </Box>

            <Box sx={{ width: "var(--spacing-160)" }}>
              <FieldLabel label="Country" required testId="letter-template-editor__country-label" />
              <TextField
                size="small"
                select
                fullWidth
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                data-testid="letter-template-editor__country-select"
                sx={fieldSx}
                slotProps={{ select: { MenuProps: selectMenuProps } }}
              >
                {COUNTRY_OPTIONS.map((opt) => (
                  <MenuItem
                    key={opt}
                    value={opt}
                    className="font-style-9"
                    data-testid={`letter-template-editor__country-option-${opt.toLowerCase()}`}
                  >
                    {getCountryLabel(opt)}
                  </MenuItem>
                ))}
              </TextField>
            </Box>

            <Box>
              <FieldLabel label="Status" testId="letter-template-editor__status-label" />
              <ToggleButtonGroup
                exclusive
                value={status}
                onChange={(_, v) => {
                  if (v) setStatus(v);
                }}
                data-testid="letter-template-editor__status-toggle"
                sx={{
                  height: "var(--spacing-32)",
                  border: "var(--stroke-1) solid var(--border-neutral-soft)",
                  borderRadius: "var(--border-radius-8)",
                  overflow: "hidden",
                  "& .MuiToggleButton-root": {
                    textTransform: "none",
                    fontFamily: "var(--font-family)",
                    fontSize: "var(--font-size-5)",
                    fontWeight: "var(--font-weight-medium)",
                    border: "none",
                    borderRadius: 0,
                    px: "var(--spacing-12)",
                    color: "var(--text-neutral-main)",
                  },
                }}
              >
                <ToggleButton
                  value="Active"
                  data-testid="letter-template-editor__status-active"
                  sx={{
                    "&.Mui-selected": {
                      backgroundColor: "var(--background-success-soft)",
                      color: "var(--text-extended-green-hard)",
                      "&:hover": { backgroundColor: "var(--background-success-soft)" },
                    },
                  }}
                >
                  Active
                </ToggleButton>
                <ToggleButton
                  value="Inactive"
                  data-testid="letter-template-editor__status-inactive"
                  sx={{
                    "&.Mui-selected": {
                      backgroundColor: "var(--background-neutral-soft)",
                      color: "var(--text-neutral-hard)",
                      "&:hover": { backgroundColor: "var(--background-neutral-soft)" },
                    },
                  }}
                >
                  Inactive
                </ToggleButton>
              </ToggleButtonGroup>
            </Box>

            <Box sx={{ flex: 1 }} />

            <Box sx={{ display: "flex", gap: "var(--spacing-8)", alignItems: "center" }}>
              <HeaderActionButton
                label="Preview"
                iconUrl={PreviewBorderFilledIcon}
                onClick={() => setShowPreview(true)}
                testId="letter-template-editor__preview-button"
              />
              <HeaderActionButton
                label="History"
                iconUrl={HistoryBorderFilledIcon}
                onClick={() => setShowHistory(true)}
                testId="letter-template-editor__history-button"
              />
            </Box>
          </Box>

          {/* Panel + Editor grid */}
          <Box
            sx={{
              flex: 1,
              minHeight: "var(--spacing-320)",
              display: "grid",
              gridTemplateColumns: "var(--spacing-224) 1fr",
              gap: "var(--spacing-12)",
            }}
          >
            {/* Left panel */}
            <Box
              data-testid="letter-template-editor__left-panel"
              sx={{
                border: "var(--stroke-1) solid var(--border-neutral-soft)",
                borderRadius: "var(--border-radius-12)",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                backgroundColor: "var(--background-paper-main)",
              }}
            >
              <Tabs
                value={leftPanelTab}
                onChange={(_, v) => setLeftPanelTab(v)}
                variant="fullWidth"
                data-testid="letter-template-editor__panel-tabs"
                sx={{
                  minHeight: "var(--spacing-44)",
                  borderBottom: "var(--stroke-1) solid var(--border-neutral-soft)",
                  "& .MuiTabs-indicator": {
                    backgroundColor: "var(--background-primary-main)",
                    height: "var(--stroke-2)",
                  },
                }}
              >
                <Tab
                  label="Input Controls"
                  disableRipple
                  data-testid="letter-template-editor__tab-input-controls"
                  sx={panelTabSx}
                />
                <Tab
                  label="HR Tokens"
                  disableRipple
                  data-testid="letter-template-editor__tab-hr-tokens"
                  sx={panelTabSx}
                />
              </Tabs>

              <Box sx={{ flex: 1, overflow: "auto" }} data-testid="letter-template-editor__panel-content">
                {leftPanelTab === 0 ? (
                  <InputControlsPanel onInsertComponent={insertComponent} />
                ) : (
                  <HRTokensPanel onInsertToken={insertToken} />
                )}
              </Box>
            </Box>

            {/* Editor area */}
            <Box
              className="letter-template-editor"
              data-testid="letter-template-editor__editor-area"
              sx={{
                minWidth: 0,
                minHeight: 0,
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                border: "var(--stroke-1) solid var(--border-neutral-soft)",
                borderRadius: "var(--border-radius-12)",
                backgroundColor: "var(--background-paper-main)",
              }}
            >
              <FroalaEditorComponent
                tag="textarea"
                model={editorModel}
                onModelChange={handleModelChange}
                config={froalaConfig}
              />
              <Box
                data-testid="letter-template-editor__char-count"
                sx={{
                  flexShrink: 0,
                  display: "flex",
                  justifyContent: "flex-end",
                  px: "var(--spacing-12)",
                  py: "var(--spacing-4)",
                  borderTop: "var(--stroke-1) solid var(--border-neutral-soft)",
                }}
              >
                <Typography className="font-style-8" sx={{ color: "var(--text-neutral-main)" }}>
                  Chars: {charCount}
                </Typography>
              </Box>
            </Box>
          </Box>
        </Box>
      </EditLayout>

      {/* Configure component dialog */}
      <IqorModal
        open={showComponentEditor}
        onClose={closeComponentEditor}
        maxWidth="xs"
        fullWidth
        testId="component-config__dialog"
        hideCloseButton
        title={
          <span data-testid="component-config__title">
            Configure {editingComponent ? getComponentTypeLabel(editingComponent.type) : ""}
          </span>
        }
        actionsJustify="space-between"
        actions={
          <>
            <IqorSecondaryButton
              onClick={handleRemoveComponent}
              data-testid="component-config__remove-button"
              sx={{
                color: "var(--text-error-main)",
                "&:hover": {
                  backgroundColor: "var(--action-error-hovered)",
                  color: "var(--text-error-hard)",
                },
              }}
            >
              Remove
            </IqorSecondaryButton>
            <Box sx={{ display: "flex", gap: "var(--spacing-8)" }}>
              <IqorSecondaryButton
                onClick={closeComponentEditor}
                data-testid="component-config__cancel-button"
                sx={{
                  border: "var(--stroke-1) solid var(--border-neutral-soft)",
                  "&:hover": {
                    border: "var(--stroke-1) solid var(--border-neutral-soft)",
                    backgroundColor: "var(--action-primary-hovered)",
                  },
                }}
              >
                Cancel
              </IqorSecondaryButton>
              <IqorPrimaryButton
                onClick={handleSaveComponentEdit}
                data-testid="component-config__save-button"
              >
                Save
              </IqorPrimaryButton>
            </Box>
          </>
        }
      >
        <Box data-testid="component-config__content">
          {editingComponent && (
            <Box sx={{ display: "flex", flexDirection: "column", gap: "var(--spacing-16)" }}>
              <Box>
                <ConfigFieldLabel label="Label" testId="component-config__label-label" />
                <TextField
                  size="small"
                  fullWidth
                  value={editingComponent.label}
                  onChange={(e) =>
                    setEditingComponent({ ...editingComponent, label: e.target.value })
                  }
                  placeholder="Label"
                  data-testid="component-config__label-input"
                  sx={configFieldSx}
                />
              </Box>

              {(editingComponent.type === "text" ||
                editingComponent.type === "textarea" ||
                editingComponent.type === "dropdown") && (
                <Box>
                  <ConfigFieldLabel label="Placeholder" testId="component-config__placeholder-label" />
                  <TextField
                    size="small"
                    fullWidth
                    value={editingComponent.placeholder ?? ""}
                    onChange={(e) =>
                      setEditingComponent({ ...editingComponent, placeholder: e.target.value })
                    }
                    placeholder="Placeholder text"
                    data-testid="component-config__placeholder-input"
                    sx={configFieldSx}
                  />
                </Box>
              )}

              <Box>
                <ConfigFieldLabel label="Help Text" testId="component-config__help-text-label" />
                <TextField
                  size="small"
                  fullWidth
                  value={editingComponent.helpText ?? ""}
                  onChange={(e) =>
                    setEditingComponent({ ...editingComponent, helpText: e.target.value })
                  }
                  placeholder="Help Text"
                  data-testid="component-config__help-text-input"
                  sx={configFieldSx}
                />
              </Box>

              <FormControlLabel
                control={
                  <Checkbox
                    checked={!!editingComponent.required}
                    onChange={(e) =>
                      setEditingComponent({ ...editingComponent, required: e.target.checked })
                    }
                    size="small"
                    data-testid="component-config__required-checkbox"
                    sx={{
                      color: "var(--icon-neutral-main)",
                      "&.Mui-checked": { color: "var(--icon-primary-main)" },
                    }}
                  />
                }
                label={
                  <Typography className="font-style-9" sx={{ color: "var(--text-neutral-hard)" }}>
                    Required
                  </Typography>
                }
              />

              {(editingComponent.type === "dropdown" ||
                editingComponent.type === "radio" ||
                editingComponent.type === "checkbox") && (
                <Box data-testid="component-config__options-section">
                  <Divider sx={{ mb: "var(--spacing-8)" }} />
                  <ConfigFieldLabel label="Options" testId="component-config__options-label" />
                  {(editingComponent.options ?? []).map((opt, idx) => (
                    <Box
                      key={idx}
                      sx={{
                        display: "flex",
                        gap: "var(--spacing-8)",
                        alignItems: "center",
                        mb: "var(--spacing-4)",
                      }}
                      data-testid={`component-config__option-row-${idx}`}
                    >
                      <TextField
                        size="small"
                        fullWidth
                        value={opt.label}
                        placeholder={`Option ${idx + 1}`}
                        onChange={(e) => {
                          const newOptions = [...(editingComponent.options ?? [])];
                          newOptions[idx] = { label: e.target.value, value: e.target.value };
                          setEditingComponent({ ...editingComponent, options: newOptions });
                        }}
                        data-testid={`component-config__option-input-${idx}`}
                        sx={configFieldSx}
                      />
                      <IconButton
                        size="small"
                        onClick={() => {
                          const newOptions = (editingComponent.options ?? []).filter(
                            (_, i) => i !== idx,
                          );
                          setEditingComponent({ ...editingComponent, options: newOptions });
                        }}
                        data-testid={`component-config__option-delete-${idx}`}
                        sx={{ "&:hover": { backgroundColor: "var(--action-error-hovered)" } }}
                      >
                        <Box
                          component="span"
                          sx={{
                            display: "inline-block",
                            width: "var(--spacing-16)",
                            height: "var(--spacing-16)",
                            backgroundColor: "var(--icon-neutral-main)",
                            mask: `url("${DeleteBorderFilledIcon}") no-repeat center`,
                            maskSize: "contain",
                            WebkitMask: `url("${DeleteBorderFilledIcon}") no-repeat center`,
                            WebkitMaskSize: "contain",
                            flexShrink: 0,
                          }}
                        />
                      </IconButton>
                    </Box>
                  ))}
                  <IqorSecondaryButton
                    size="small"
                    onClick={() => {
                      const current = editingComponent.options ?? [];
                      const next = `Option ${current.length + 1}`;
                      setEditingComponent({
                        ...editingComponent,
                        options: [...current, { label: next, value: next }],
                      });
                    }}
                    data-testid="component-config__add-option-button"
                    sx={{
                      border: "var(--stroke-1) solid var(--border-neutral-soft)",
                      mt: "var(--spacing-4)",
                      "&:hover": {
                        border: "var(--stroke-1) solid var(--border-neutral-soft)",
                        backgroundColor: "var(--action-primary-hovered)",
                      },
                    }}
                  >
                    Add Option
                  </IqorSecondaryButton>
                </Box>
              )}

              {editingComponent.type === "signatureImage" && (
                <Box data-testid="component-config__signature-section">
                  <Divider sx={{ mb: "var(--spacing-8)" }} />
                  <ConfigFieldLabel label="Signature Image" testId="component-config__signature-label" />
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    ref={signatureFileInputRef}
                    style={{ display: "none" }}
                    data-testid="component-config__signature-file-input"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleSignatureImageUpload(file);
                      e.target.value = "";
                    }}
                  />
                  {editingComponent.signatureImage ? (
                    <Box
                      sx={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "var(--spacing-8)",
                        alignItems: "flex-start",
                      }}
                    >
                      <Box
                        component="img"
                        src={editingComponent.signatureImage}
                        alt="Signature preview"
                        data-testid="component-config__signature-preview"
                        sx={{
                          maxHeight: "80px",
                          maxWidth: "100%",
                          border: "var(--stroke-1) solid var(--border-neutral-soft)",
                          borderRadius: "var(--border-radius-8)",
                          p: "var(--spacing-4)",
                          backgroundColor: "var(--background-paper-main)",
                        }}
                      />
                      <Box sx={{ display: "flex", gap: "var(--spacing-8)" }}>
                        <IqorSecondaryButton
                          size="small"
                          onClick={() => signatureFileInputRef.current?.click()}
                          data-testid="component-config__signature-change-button"
                          sx={{
                            border: "var(--stroke-1) solid var(--border-neutral-soft)",
                            "&:hover": {
                              border: "var(--stroke-1) solid var(--border-neutral-soft)",
                              backgroundColor: "var(--action-primary-hovered)",
                            },
                          }}
                        >
                          Change Image
                        </IqorSecondaryButton>
                        <IqorSecondaryButton
                          size="small"
                          onClick={() =>
                            setEditingComponent({ ...editingComponent, signatureImage: undefined })
                          }
                          data-testid="component-config__signature-remove-button"
                          sx={{
                            color: "var(--text-error-main)",
                            "&:hover": {
                              backgroundColor: "var(--action-error-hovered)",
                              color: "var(--text-error-hard)",
                            },
                          }}
                        >
                          Remove Image
                        </IqorSecondaryButton>
                      </Box>
                    </Box>
                  ) : (
                    <IqorSecondaryButton
                      size="small"
                      onClick={() => signatureFileInputRef.current?.click()}
                      data-testid="component-config__signature-upload-button"
                      startIcon={
                        <Box
                          component="span"
                          sx={{
                            display: "inline-block",
                            width: "var(--spacing-16)",
                            height: "var(--spacing-16)",
                            backgroundColor: "currentColor",
                            mask: `url("${UploadBorderFilledIcon}") no-repeat center`,
                            maskSize: "contain",
                            WebkitMask: `url("${UploadBorderFilledIcon}") no-repeat center`,
                            WebkitMaskSize: "contain",
                            flexShrink: 0,
                          }}
                        />
                      }
                      sx={{
                        border: "var(--stroke-1) solid var(--border-neutral-soft)",
                        "&:hover": {
                          border: "var(--stroke-1) solid var(--border-neutral-soft)",
                          backgroundColor: "var(--action-primary-hovered)",
                        },
                      }}
                    >
                      Upload Image
                    </IqorSecondaryButton>
                  )}
                </Box>
              )}

              {editingComponent.type === "matrix" && (
                <Box data-testid="component-config__matrix-section">
                  <Divider sx={{ mb: "var(--spacing-8)" }} />
                  <ConfigFieldLabel label="Rows" testId="component-config__matrix-rows-label" />
                  {(editingComponent.matrixRows ?? []).map((row, idx) => (
                    <Box
                      key={idx}
                      sx={{
                        display: "flex",
                        gap: "var(--spacing-8)",
                        alignItems: "center",
                        mb: "var(--spacing-4)",
                      }}
                      data-testid={`component-config__matrix-row-${idx}`}
                    >
                      <TextField
                        size="small"
                        fullWidth
                        value={row}
                        placeholder={`Row ${idx + 1}`}
                        onChange={(e) => {
                          const newRows = [...(editingComponent.matrixRows ?? [])];
                          newRows[idx] = e.target.value;
                          setEditingComponent({ ...editingComponent, matrixRows: newRows });
                        }}
                        data-testid={`component-config__matrix-row-input-${idx}`}
                        sx={configFieldSx}
                      />
                      <IconButton
                        size="small"
                        onClick={() => {
                          const newRows = (editingComponent.matrixRows ?? []).filter(
                            (_, i) => i !== idx,
                          );
                          setEditingComponent({ ...editingComponent, matrixRows: newRows });
                        }}
                        data-testid={`component-config__matrix-row-delete-${idx}`}
                        sx={{ "&:hover": { backgroundColor: "var(--action-error-hovered)" } }}
                      >
                        <Box
                          component="span"
                          sx={{
                            display: "inline-block",
                            width: "var(--spacing-16)",
                            height: "var(--spacing-16)",
                            backgroundColor: "var(--icon-neutral-main)",
                            mask: `url("${DeleteBorderFilledIcon}") no-repeat center`,
                            maskSize: "contain",
                            WebkitMask: `url("${DeleteBorderFilledIcon}") no-repeat center`,
                            WebkitMaskSize: "contain",
                            flexShrink: 0,
                          }}
                        />
                      </IconButton>
                    </Box>
                  ))}
                  <IqorSecondaryButton
                    size="small"
                    onClick={() => {
                      const rows = editingComponent.matrixRows ?? [];
                      setEditingComponent({
                        ...editingComponent,
                        matrixRows: [...rows, `Row ${rows.length + 1}`],
                      });
                    }}
                    data-testid="component-config__matrix-add-row-button"
                    sx={{
                      border: "var(--stroke-1) solid var(--border-neutral-soft)",
                      mt: "var(--spacing-4)",
                      mb: "var(--spacing-12)",
                      "&:hover": {
                        border: "var(--stroke-1) solid var(--border-neutral-soft)",
                        backgroundColor: "var(--action-primary-hovered)",
                      },
                    }}
                  >
                    Add Row
                  </IqorSecondaryButton>

                  <ConfigFieldLabel label="Columns" testId="component-config__matrix-columns-label" />
                  <Box sx={{ display: "flex", gap: "var(--spacing-8)", mb: "var(--spacing-2)" }}>
                    <Typography
                      className="font-style-8"
                      sx={{ flex: 1, color: "var(--text-neutral-main)" }}
                    >
                      Name
                    </Typography>
                    <Typography
                      className="font-style-8"
                      sx={{ flex: 1, color: "var(--text-neutral-main)" }}
                    >
                      Header
                    </Typography>
                    <Box sx={{ width: "32px" }} />
                  </Box>
                  {(editingComponent.matrixColumns ?? []).map((col, idx) => (
                    <Box
                      key={idx}
                      sx={{
                        display: "flex",
                        gap: "var(--spacing-8)",
                        alignItems: "center",
                        mb: "var(--spacing-4)",
                      }}
                      data-testid={`component-config__matrix-column-${idx}`}
                    >
                      <TextField
                        size="small"
                        fullWidth
                        value={col}
                        placeholder={`Column ${idx + 1}`}
                        onChange={(e) => {
                          const newCols = [...(editingComponent.matrixColumns ?? [])];
                          newCols[idx] = e.target.value;
                          setEditingComponent({ ...editingComponent, matrixColumns: newCols });
                        }}
                        data-testid={`component-config__matrix-column-input-${idx}`}
                        sx={configFieldSx}
                      />
                      <TextField
                        size="small"
                        fullWidth
                        value={(editingComponent.matrixColumnHeaders ?? [])[idx] ?? ""}
                        placeholder={`Header ${idx + 1}`}
                        onChange={(e) => {
                          const cols = editingComponent.matrixColumns ?? [];
                          const newHeaders = [
                            ...(editingComponent.matrixColumnHeaders ?? cols.map(() => "")),
                          ];
                          while (newHeaders.length < cols.length) newHeaders.push("");
                          newHeaders[idx] = e.target.value;
                          setEditingComponent({
                            ...editingComponent,
                            matrixColumnHeaders: newHeaders,
                          });
                        }}
                        data-testid={`component-config__matrix-header-input-${idx}`}
                        sx={configFieldSx}
                      />
                      <IconButton
                        size="small"
                        onClick={() => {
                          const newCols = (editingComponent.matrixColumns ?? []).filter(
                            (_, i) => i !== idx,
                          );
                          const newHeaders = (editingComponent.matrixColumnHeaders ?? []).filter(
                            (_, i) => i !== idx,
                          );
                          setEditingComponent({
                            ...editingComponent,
                            matrixColumns: newCols,
                            matrixColumnHeaders: newHeaders,
                          });
                        }}
                        data-testid={`component-config__matrix-column-delete-${idx}`}
                        sx={{ "&:hover": { backgroundColor: "var(--action-error-hovered)" } }}
                      >
                        <Box
                          component="span"
                          sx={{
                            display: "inline-block",
                            width: "var(--spacing-16)",
                            height: "var(--spacing-16)",
                            backgroundColor: "var(--icon-neutral-main)",
                            mask: `url("${DeleteBorderFilledIcon}") no-repeat center`,
                            maskSize: "contain",
                            WebkitMask: `url("${DeleteBorderFilledIcon}") no-repeat center`,
                            WebkitMaskSize: "contain",
                            flexShrink: 0,
                          }}
                        />
                      </IconButton>
                    </Box>
                  ))}
                  <IqorSecondaryButton
                    size="small"
                    onClick={() => {
                      const cols = editingComponent.matrixColumns ?? [];
                      const headers = [
                        ...(editingComponent.matrixColumnHeaders ?? cols.map(() => "")),
                        "",
                      ];
                      setEditingComponent({
                        ...editingComponent,
                        matrixColumns: [...cols, `Column ${cols.length + 1}`],
                        matrixColumnHeaders: headers,
                      });
                    }}
                    data-testid="component-config__matrix-add-column-button"
                    sx={{
                      border: "var(--stroke-1) solid var(--border-neutral-soft)",
                      mt: "var(--spacing-4)",
                      "&:hover": {
                        border: "var(--stroke-1) solid var(--border-neutral-soft)",
                        backgroundColor: "var(--action-primary-hovered)",
                      },
                    }}
                  >
                    Add Column
                  </IqorSecondaryButton>
                </Box>
              )}

              {editingComponent.type === "file" && (
                <Box data-testid="component-config__file-section">
                  <Divider sx={{ mb: "var(--spacing-8)" }} />
                  <FieldLabel
                    label="Accepted File Types"
                    testId="component-config__file-types-label"
                  />
                  <Box
                    sx={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "var(--spacing-4)",
                      mb: "var(--spacing-12)",
                    }}
                  >
                    {FILE_TYPE_OPTIONS.map((ft) => {
                      const selected = (editingComponent.acceptedFileTypes ?? []).includes(ft);
                      return (
                        <Chip
                          key={ft}
                          label={ft}
                          onClick={() => {
                            const current = editingComponent.acceptedFileTypes ?? [];
                            const updated = selected
                              ? current.filter((t) => t !== ft)
                              : [...current, ft];
                            setEditingComponent({
                              ...editingComponent,
                              acceptedFileTypes: updated,
                            });
                          }}
                          data-testid={`component-config__file-type-chip-${ft.toLowerCase()}`}
                          sx={{
                            fontFamily: "var(--font-family)",
                            fontSize: "var(--font-size-5)",
                            fontWeight: "var(--font-weight-medium)",
                            borderRadius: "var(--border-radius-98)",
                            cursor: "pointer",
                            border: selected
                              ? "var(--stroke-1) solid var(--border-primary-main)"
                              : "var(--stroke-1) solid var(--border-neutral-soft)",
                            backgroundColor: selected
                              ? "var(--action-primary-selected)"
                              : "transparent",
                            color: selected
                              ? "var(--text-softer)"
                              : "var(--text-primary-main)",
                            "&:hover": {
                              backgroundColor: selected
                                ? "var(--action-primary-selected)"
                                : "var(--action-primary-hovered)",
                            },
                          }}
                        />
                      );
                    })}
                  </Box>
                  <FieldLabel
                    label="Max File Size (MB)"
                    testId="component-config__file-size-label"
                  />
                  <TextField
                    size="small"
                    fullWidth
                    type="number"
                    value={editingComponent.maxFileSize ?? ""}
                    placeholder="e.g., 10"
                    onChange={(e) =>
                      setEditingComponent({
                        ...editingComponent,
                        maxFileSize: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                    data-testid="component-config__file-size-input"
                    sx={configFieldSx}
                  />
                </Box>
              )}

              {editingComponent.type !== "signatureImage" && (
                <Box>
                  <ConfigFieldLabel label="Render Mode" testId="component-config__render-mode-label" />
                  <TextField
                    size="small"
                    select
                    fullWidth
                    value={editingComponent.renderMode ?? "Fillable"}
                    onChange={(e) =>
                      setEditingComponent({
                        ...editingComponent,
                        renderMode: e.target.value as LetterComponent["renderMode"],
                      })
                    }
                    data-testid="component-config__render-mode-select"
                    sx={configFieldSx}
                    slotProps={{ select: { MenuProps: selectMenuProps } }}
                  >
                    {RENDER_MODE_OPTIONS.map((opt) => (
                      <MenuItem
                        key={opt.value}
                        value={opt.value}
                        data-testid={`component-config__render-mode-option-${opt.value.toLowerCase()}`}
                      >
                        {opt.label}
                      </MenuItem>
                    ))}
                  </TextField>
                </Box>
              )}
            </Box>
          )}
        </Box>
      </IqorModal>

      {/* Preview dialog */}
      <IqorModal
        open={showPreview}
        onClose={() => setShowPreview(false)}
        maxWidth="md"
        fullWidth
        testId="letter-template-editor__preview-dialog"
        title="Preview"
        bodySx={{ borderTop: "var(--stroke-1) solid var(--border-neutral-soft)", padding: "var(--spacing-24)" }}
      >
        <Box
          className="fr-view"
          data-testid="letter-template-editor__preview-content"
          sx={{ fontFamily: "var(--font-family)", color: "var(--text-neutral-hard)" }}
          dangerouslySetInnerHTML={{
            __html: previewHtml || "<p>(No content)</p>",
          }}
        />
      </IqorModal>

      {/* History dialog */}
      <IqorModal
        open={showHistory}
        onClose={() => setShowHistory(false)}
        maxWidth="xs"
        fullWidth
        testId="letter-template-editor__history-dialog"
        title="Template History"
        bodySx={{ borderTop: "var(--stroke-1) solid var(--border-neutral-soft)", padding: "var(--spacing-24)" }}
      >
        <Box data-testid="letter-template-editor__history-content">
          {template ? (
            <Box sx={{ display: "flex", flexDirection: "column", gap: "var(--spacing-12)" }}>
              <Box data-testid="letter-template-editor__history-updated">
                <Typography className="font-style-8" sx={{ color: "var(--text-neutral-main)" }}>
                  Last Updated
                </Typography>
                <Typography className="font-style-11" sx={{ color: "var(--text-neutral-hard)" }}>
                  {formatLetterDate(template.updatedAt)}
                </Typography>
              </Box>
              <Box data-testid="letter-template-editor__history-created">
                <Typography className="font-style-8" sx={{ color: "var(--text-neutral-main)" }}>
                  Created
                </Typography>
                <Typography className="font-style-11" sx={{ color: "var(--text-neutral-hard)" }}>
                  {formatLetterDate(template.createdAt)}
                </Typography>
              </Box>
            </Box>
          ) : (
            <Typography className="font-style-11" sx={{ color: "var(--text-neutral-main)" }}>
              No history available.
            </Typography>
          )}
        </Box>
      </IqorModal>
    </Box>
  );
}
