import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Box,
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
import { IqorModal, IqorSecondaryButton } from "@/components/iqorDialog";
import ArrowBackFilledIcon from "@/assets/icons/ArrowBackFilled.svg";
import PreviewBorderFilledIcon from "@/assets/icons/PreviewBorderFilled.svg";
import HistoryBorderFilledIcon from "@/assets/icons/HistoryBorderFilled.svg";
import InputControlsPanel from "./InputControlsPanel";
import EmailTokensPanel from "./EmailTokensPanel";
import EmailTemplatePreview from "./EmailTemplatePreview";
import {
  createDefaultComponent,
  generateComponentHtml,
  TOKEN_SPAN_STYLE,
  type ComponentType,
} from "./letterEditorTokens";
import { findUnknownTokens } from "./emailEditorTokens";
import { EmailTemplateApi } from "@/services/emailTemplateStorage";
import { useLookup } from "@/hooks/useLookup";
import {
  EMAIL_TEMPLATE_SCOPE_ALL,
  type EmailTemplate,
  type EmailTemplateCatalog,
  type EmailTemplateRecipient,
  type EmailTemplateStatus,
} from "./emailTemplateTypes";

interface EmailTemplateEditorProps {
  template: EmailTemplate | null;
  catalog: EmailTemplateCatalog;
  onClose: () => void;
  onSaved: (saved: EmailTemplate) => void;
}

function FieldLabel({
  label,
  required,
  testId,
}: {
  label: string;
  required?: boolean;
  testId: string;
}) {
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

const STATUS_OPTIONS: EmailTemplateStatus[] = ["Draft", "Active", "Inactive"];

export default function EmailTemplateEditor({
  template,
  catalog,
  onClose,
  onSaved,
}: EmailTemplateEditorProps) {
  const isEdit = !!template;

  const firstEvent = catalog.events[0]?.key ?? "";
  const [name, setName] = useState(template?.name ?? "");
  const [event, setEvent] = useState(template?.event ?? firstEvent);
  const [recipient, setRecipient] = useState<EmailTemplateRecipient>(
    template?.recipient ?? "Candidate",
  );
  const [status, setStatus] = useState<EmailTemplateStatus>(template?.status ?? "Draft");
  const [geo, setGeo] = useState(template?.geo ?? EMAIL_TEMPLATE_SCOPE_ALL);
  const [workLocation, setWorkLocation] = useState(
    template?.workLocation ?? EMAIL_TEMPLATE_SCOPE_ALL,
  );
  const [subject, setSubject] = useState(template?.subject ?? "");
  const [leftPanelTab, setLeftPanelTab] = useState(0);
  const [saving, setSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tokenTarget, setTokenTarget] = useState<"subject" | "body">("body");
  const subjectRef = useRef<HTMLInputElement | null>(null);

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

  const insertSubjectToken = useCallback(
    (tokenKey: string) => {
      const el = subjectRef.current;
      const token = `{{${tokenKey}}}`;
      if (!el) {
        setSubject((prev) => `${prev}${token}`);
        return;
      }
      const start = el.selectionStart ?? subject.length;
      const end = el.selectionEnd ?? subject.length;
      const before = subject.slice(0, start);
      const after = subject.slice(end);
      const next = `${before}${token}${after}`;
      setSubject(next);
      requestAnimationFrame(() => {
        try {
          el.focus();
          const pos = before.length + token.length;
          el.setSelectionRange(pos, pos);
        } catch {
          /* ignore */
        }
      });
    },
    [subject],
  );

  const insertToken = useCallback(
    (tokenKey: string) => {
      if (tokenTarget === "subject") {
        insertSubjectToken(tokenKey);
        return;
      }
      const tokenHtml = `<span class="v4-token" data-token-key="${tokenKey}" style="${TOKEN_SPAN_STYLE}" contenteditable="false">{{${tokenKey}}}</span>&nbsp;`;
      insertHtmlAtCursor(tokenHtml);
    },
    [insertHtmlAtCursor, insertSubjectToken, tokenTarget],
  );

  const froalaConfig = useMemo(
    () => ({
      key: "open",
      attribution: false,
      placeholderText: "Compose your email template here...",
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
        focus: function () {
          setTokenTarget("body");
        },
        destroy: function () {
          undoRedoHandlers.handleUndo = null;
          undoRedoHandlers.handleRedo = null;
        },
      },
    }),
    [],
  );

  const handleModelChange = useCallback(
    (raw: string) => {
      contentRef.current = raw;
      setEditorModel(raw);
      updateCharCount(raw);
    },
    [updateCharCount],
  );

  useEffect(() => {
    if (isEdit) return;
    const chosen = catalog.events.find((e) => e.key === event);
    if (chosen && !chosen.defaultRecipients.includes(recipient)) {
      setRecipient(chosen.defaultRecipients[0] ?? "Candidate");
    }
  }, [event, catalog.events, isEdit, recipient]);

  const eventGroups = useMemo(() => {
    const groups: { group: string; events: typeof catalog.events }[] = [];
    for (const evt of catalog.events) {
      const g = groups.find((x) => x.group === evt.group);
      if (g) g.events.push(evt);
      else groups.push({ group: evt.group, events: [evt] });
    }
    return groups;
  }, [catalog.events]);

  // GEO and Work Location come from the same foundation objects the
  // Requisition screens use, so the admin scopes templates with the same codes.
  const { options: countryOptions } = useLookup("country");
  const { options: workLocationOptions } = useLookup("work_location");

  const geoChoices = useMemo(
    () => [
      { code: EMAIL_TEMPLATE_SCOPE_ALL, label: "All GEOs" },
      ...countryOptions.map((c) => ({
        code: c.code,
        label: c.name ? `${c.name} (${c.code})` : c.code,
      })),
    ],
    [countryOptions],
  );

  // A work location belongs to a country through parentCode, so narrowing the
  // GEO narrows the work location list. "All GEOs" shows every location.
  const workLocationChoices = useMemo(() => {
    const inScope =
      geo === EMAIL_TEMPLATE_SCOPE_ALL
        ? workLocationOptions
        : workLocationOptions.filter(
            (wl) => (wl.parentCode || "").trim().toUpperCase() === geo.toUpperCase(),
          );
    return [
      { code: EMAIL_TEMPLATE_SCOPE_ALL, label: "All Work Locations" },
      ...inScope.map((wl) => ({
        code: wl.code,
        label: wl.name ? `${wl.name} (${wl.code})` : wl.code,
      })),
    ];
  }, [geo, workLocationOptions]);

  // Changing the GEO invalidates a work location that belongs to another GEO.
  useEffect(() => {
    if (workLocation === EMAIL_TEMPLATE_SCOPE_ALL) return;
    if (workLocationOptions.length === 0) return;
    if (!workLocationChoices.some((c) => c.code === workLocation)) {
      setWorkLocation(EMAIL_TEMPLATE_SCOPE_ALL);
    }
  }, [workLocationChoices, workLocation, workLocationOptions.length]);

  const unknownTokens = useMemo(
    () => findUnknownTokens(`${subject}\n${editorModel}`),
    [subject, editorModel],
  );

  const canSave =
    name.trim().length > 0 &&
    subject.trim().length > 0 &&
    catalog.events.some((e) => e.key === event);

  const handleSave = async () => {
    if (!canSave || saving) return;
    setSaving(true);
    setError(null);
    try {
      const payload = {
        name: name.trim(),
        event,
        recipient,
        geo,
        workLocation,
        subject: subject.trim(),
        content: contentRef.current,
        status,
      };
      const saved = isEdit
        ? await EmailTemplateApi.update(template!.id, payload)
        : await EmailTemplateApi.create(payload);
      onSaved(saved);
    } catch (err: any) {
      setError(err?.message || "Failed to save email template");
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (iso?: string | null) => {
    if (!iso) return "-";
    try {
      return new Date(iso).toLocaleString();
    } catch {
      return iso;
    }
  };

  return (
    <Box
      data-testid="email-template-editor__root"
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
            data-testid="email-template-editor__header"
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
              onClick={onClose}
              data-testid="email-template-editor__back-button"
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
              data-testid="email-template-editor__title"
            >
              {isEdit ? "Edit Email Template" : "Create Email Template"}
            </Typography>
          </Box>
        }
        onCancel={onClose}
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
          {error && (
            <Alert severity="error" onClose={() => setError(null)} data-testid="email-template-editor__error">
              {error}
            </Alert>
          )}
          {unknownTokens.length > 0 && (
            <Alert severity="warning" data-testid="email-template-editor__unknown-tokens">
              Unknown tokens will not be replaced: {unknownTokens.join(", ")}
            </Alert>
          )}

          {/* Header fields row */}
          <Box
            data-testid="email-template-editor__fields-row"
            sx={{
              display: "flex",
              alignItems: "flex-end",
              gap: "var(--spacing-12)",
              flexWrap: "wrap",
            }}
          >
            <Box sx={{ width: "var(--spacing-192)" }}>
              <FieldLabel label="Template Name" required testId="email-template-editor__name-label" />
              <TextField
                size="small"
                fullWidth
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Template Name"
                data-testid="email-template-editor__name-input"
                sx={fieldSx}
              />
            </Box>

            <Box sx={{ minWidth: "var(--spacing-240)" }}>
              <FieldLabel label="Event" required testId="email-template-editor__event-label" />
              <TextField
                size="small"
                select
                fullWidth
                value={event}
                onChange={(e) => setEvent(e.target.value)}
                data-testid="email-template-editor__event-select"
                sx={fieldSx}
                slotProps={{ select: { MenuProps: selectMenuProps } }}
              >
                {eventGroups.flatMap((g) => [
                  <MenuItem
                    key={`group-${g.group}`}
                    disabled
                    className="font-style-8"
                    sx={{ opacity: 0.7, color: "var(--text-neutral-main)" }}
                  >
                    {g.group}
                  </MenuItem>,
                  ...g.events.map((evt) => (
                    <MenuItem
                      key={evt.key}
                      value={evt.key}
                      className="font-style-9"
                      data-testid={`email-template-editor__event-option-${evt.key}`}
                      sx={{ pl: "var(--spacing-24)" }}
                    >
                      {evt.label}
                    </MenuItem>
                  )),
                ])}
              </TextField>
            </Box>

            <Box sx={{ width: "var(--spacing-160)" }}>
              <FieldLabel label="Recipient" required testId="email-template-editor__recipient-label" />
              <TextField
                size="small"
                select
                fullWidth
                value={recipient}
                onChange={(e) => setRecipient(e.target.value as EmailTemplateRecipient)}
                data-testid="email-template-editor__recipient-select"
                sx={fieldSx}
                slotProps={{ select: { MenuProps: selectMenuProps } }}
              >
                {catalog.recipients.map((r) => (
                  <MenuItem
                    key={r.key}
                    value={r.key}
                    className="font-style-9"
                    data-testid={`email-template-editor__recipient-option-${r.key.toLowerCase()}`}
                  >
                    {r.label}
                  </MenuItem>
                ))}
              </TextField>
            </Box>

            <Box sx={{ width: "var(--spacing-160)" }}>
              <FieldLabel label="GEO" required testId="email-template-editor__geo-label" />
              <TextField
                size="small"
                select
                fullWidth
                value={geo}
                onChange={(e) => setGeo(e.target.value)}
                data-testid="email-template-editor__geo-select"
                sx={fieldSx}
                slotProps={{ select: { MenuProps: selectMenuProps } }}
              >
                {geoChoices.map((g) => (
                  <MenuItem
                    key={g.code}
                    value={g.code}
                    className="font-style-9"
                    data-testid={`email-template-editor__geo-option-${g.code.toLowerCase()}`}
                  >
                    {g.label}
                  </MenuItem>
                ))}
              </TextField>
            </Box>

            <Box sx={{ width: "var(--spacing-192)" }}>
              <FieldLabel
                label="Work Location"
                required
                testId="email-template-editor__work-location-label"
              />
              <TextField
                size="small"
                select
                fullWidth
                value={workLocation}
                onChange={(e) => setWorkLocation(e.target.value)}
                data-testid="email-template-editor__work-location-select"
                sx={fieldSx}
                slotProps={{ select: { MenuProps: selectMenuProps } }}
              >
                {workLocationChoices.map((wl) => (
                  <MenuItem
                    key={wl.code}
                    value={wl.code}
                    className="font-style-9"
                    data-testid={`email-template-editor__work-location-option-${wl.code.toLowerCase()}`}
                  >
                    {wl.label}
                  </MenuItem>
                ))}
              </TextField>
            </Box>

            <Box>
              <FieldLabel label="Status" testId="email-template-editor__status-label" />
              <ToggleButtonGroup
                exclusive
                value={status}
                onChange={(_, v) => {
                  if (v) setStatus(v as EmailTemplateStatus);
                }}
                data-testid="email-template-editor__status-toggle"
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
                {STATUS_OPTIONS.map((s) => (
                  <ToggleButton
                    key={s}
                    value={s}
                    data-testid={`email-template-editor__status-${s.toLowerCase()}`}
                    sx={{
                      "&.Mui-selected": {
                        backgroundColor:
                          s === "Active"
                            ? "var(--background-success-soft)"
                            : s === "Inactive"
                              ? "var(--background-neutral-soft)"
                              : "var(--background-neutral-soft)",
                        color:
                          s === "Active"
                            ? "var(--text-extended-green-hard)"
                            : "var(--text-neutral-hard)",
                        "&:hover": {
                          backgroundColor:
                            s === "Active"
                              ? "var(--background-success-soft)"
                              : "var(--background-neutral-soft)",
                        },
                      },
                    }}
                  >
                    {s}
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>
            </Box>

            <Box sx={{ flex: 1 }} />

            <Box sx={{ display: "flex", gap: "var(--spacing-8)", alignItems: "center" }}>
              <HeaderActionButton
                label="Preview"
                iconUrl={PreviewBorderFilledIcon}
                onClick={() => setShowPreview(true)}
                testId="email-template-editor__preview-button"
              />
              <HeaderActionButton
                label="History"
                iconUrl={HistoryBorderFilledIcon}
                onClick={() => setShowHistory(true)}
                testId="email-template-editor__history-button"
              />
            </Box>
          </Box>

          {/* Subject row */}
          <Box data-testid="email-template-editor__subject-row">
            <FieldLabel label="Subject" required testId="email-template-editor__subject-label" />
            <TextField
              size="small"
              fullWidth
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              onFocus={() => setTokenTarget("subject")}
              placeholder="Email subject line — tokens allowed"
              inputRef={subjectRef}
              data-testid="email-template-editor__subject-input"
              sx={fieldSx}
            />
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
              data-testid="email-template-editor__left-panel"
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
                data-testid="email-template-editor__panel-tabs"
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
                  data-testid="email-template-editor__tab-input-controls"
                  sx={panelTabSx}
                />
                <Tab
                  label="Merge Tokens"
                  disableRipple
                  data-testid="email-template-editor__tab-merge-tokens"
                  sx={panelTabSx}
                />
              </Tabs>

              <Box sx={{ flex: 1, overflow: "auto" }} data-testid="email-template-editor__panel-content">
                {leftPanelTab === 0 ? (
                  <InputControlsPanel onInsertComponent={insertComponent} />
                ) : (
                  <EmailTokensPanel onInsertToken={insertToken} />
                )}
              </Box>

              <Box
                sx={{
                  borderTop: "var(--stroke-1) solid var(--border-neutral-soft)",
                  p: "var(--spacing-8)",
                }}
              >
                <Typography
                  className="font-style-8"
                  sx={{ color: "var(--text-neutral-main)", mb: "var(--spacing-4)" }}
                >
                  Insert tokens into
                </Typography>
                <ToggleButtonGroup
                  exclusive
                  fullWidth
                  size="small"
                  value={tokenTarget}
                  onChange={(_, v) => v && setTokenTarget(v)}
                  data-testid="email-template-editor__token-target-toggle"
                  sx={{
                    height: "var(--spacing-28)",
                    "& .MuiToggleButton-root": {
                      textTransform: "none",
                      fontFamily: "var(--font-family)",
                      fontSize: "var(--font-size-4)",
                      borderColor: "var(--border-neutral-soft)",
                      color: "var(--text-neutral-main)",
                      "&.Mui-selected": {
                        backgroundColor: "var(--action-primary-selected)",
                        color: "var(--text-primary-main)",
                        borderColor: "var(--border-primary-soft)",
                      },
                    },
                  }}
                >
                  <ToggleButton value="subject" data-testid="email-template-editor__token-target-subject">
                    Subject
                  </ToggleButton>
                  <ToggleButton value="body" data-testid="email-template-editor__token-target-body">
                    Body
                  </ToggleButton>
                </ToggleButtonGroup>
              </Box>
            </Box>

            {/* Editor area */}
            <Box
              className="letter-template-editor"
              data-testid="email-template-editor__editor-area"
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
                data-testid="email-template-editor__char-count"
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

      <EmailTemplatePreview
        open={showPreview}
        onClose={() => setShowPreview(false)}
        subject={subject}
        body={editorModel}
        recipient={recipient}
      />

      <IqorModal
        open={showHistory}
        onClose={() => setShowHistory(false)}
        maxWidth="xs"
        fullWidth
        testId="email-template-editor__history-dialog"
        title="Template History"
        bodySx={{
          borderTop: "var(--stroke-1) solid var(--border-neutral-soft)",
          padding: "var(--spacing-24)",
        }}
      >
        <Box data-testid="email-template-editor__history-content">
          {template ? (
            <Box sx={{ display: "flex", flexDirection: "column", gap: "var(--spacing-12)" }}>
              <Box data-testid="email-template-editor__history-updated">
                <Typography className="font-style-8" sx={{ color: "var(--text-neutral-main)" }}>
                  Last Updated
                </Typography>
                <Typography className="font-style-11" sx={{ color: "var(--text-neutral-hard)" }}>
                  {formatDate(template.updatedAt)}
                </Typography>
              </Box>
              <Box data-testid="email-template-editor__history-created">
                <Typography className="font-style-8" sx={{ color: "var(--text-neutral-main)" }}>
                  Created
                </Typography>
                <Typography className="font-style-11" sx={{ color: "var(--text-neutral-hard)" }}>
                  {formatDate(template.createdAt)}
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
