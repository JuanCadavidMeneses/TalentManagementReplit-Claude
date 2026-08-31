import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Chip,
  IconButton,
  InputAdornment,
  Snackbar,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { IqorPrimaryButton } from "@/components/iqorDialog";
import SearchBorderFilledUrl from "@/assets/icons/SearchBorderFilled.svg?url";
import CopyBorderFilledUrl from "@/assets/icons/CopyBorderFilled.svg?url";
import EditBorderFilledUrl from "@/assets/icons/EditBorderFilled.svg?url";
import PreviewBorderFilledUrl from "@/assets/icons/PreviewBorderFilled.svg?url";
import DeleteBorderFilledUrl from "@/assets/icons/DeleteBorderFilled.svg?url";
import { EmailTemplateApi } from "@/services/emailTemplateStorage";
import type {
  EmailTemplate,
  EmailTemplateCatalog,
} from "./emailTemplateTypes";
import EmailTemplateEditor from "./EmailTemplateEditor";
import EmailTemplatePreview from "./EmailTemplatePreview";

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  Active: {
    bg: "var(--background-extended-green-soft)",
    text: "var(--text-extended-green-hard)",
  },
  Draft: {
    bg: "var(--background-extended-yellow-soft, var(--background-neutral-soft))",
    text: "var(--text-extended-yellow-hard, var(--text-neutral-main))",
  },
  Inactive: {
    bg: "var(--background-extended-red-soft)",
    text: "var(--text-extended-red-hard)",
  },
};

function StatusChip({ status }: { status: string }) {
  const c = STATUS_COLORS[status] ?? {
    bg: "var(--background-neutral-soft)",
    text: "var(--text-neutral-main)",
  };
  return (
    <Chip
      label={status}
      size="small"
      className="font-style-8"
      sx={{
        backgroundColor: c.bg,
        color: c.text,
        borderRadius: "var(--border-radius-pill)",
        height: "var(--spacing-24)",
      }}
    />
  );
}

function MaskIcon({ url, color }: { url: string; color?: string }) {
  return (
    <Box
      component="span"
      sx={{
        display: "inline-block",
        width: "var(--spacing-20)",
        height: "var(--spacing-20)",
        backgroundColor: color ?? "var(--icon-primary-main)",
        mask: `url("${url}") no-repeat center`,
        maskSize: "contain",
        WebkitMask: `url("${url}") no-repeat center`,
        WebkitMaskSize: "contain",
      }}
    />
  );
}

function formatDate(iso?: string | null) {
  if (!iso) return "-";
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export default function EmailTemplates() {
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [catalog, setCatalog] = useState<EmailTemplateCatalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<EmailTemplate | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [previewing, setPreviewing] = useState<EmailTemplate | null>(null);
  const [snack, setSnack] = useState<{
    open: boolean;
    severity: "success" | "error";
    message: string;
  }>({
    open: false,
    severity: "success",
    message: "",
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    const [cat, list] = await Promise.all([
      EmailTemplateApi.getCatalog(),
      EmailTemplateApi.getAll(),
    ]);
    setCatalog(cat);
    setTemplates(list);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const eventLabel = useCallback(
    (key: string) =>
      catalog?.events.find((e) => e.key === key)?.label ?? key,
    [catalog],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return templates;
    return templates.filter((t) => {
      return (
        t.name.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        eventLabel(t.event).toLowerCase().includes(q) ||
        t.recipient.toLowerCase().includes(q) ||
        (t.geo ?? "").toLowerCase().includes(q) ||
        (t.workLocation ?? "").toLowerCase().includes(q)
      );
    });
  }, [templates, search, eventLabel]);

  const handleNew = () => {
    setEditing(null);
    setEditorOpen(true);
  };

  const handleEdit = (t: EmailTemplate) => {
    setEditing(t);
    setEditorOpen(true);
  };

  const handleDuplicate = async (t: EmailTemplate) => {
    try {
      const copy = await EmailTemplateApi.duplicate(t.id);
      setTemplates((prev) => [copy, ...prev]);
      setSnack({
        open: true,
        severity: "success",
        message: `Duplicated "${t.name}".`,
      });
    } catch (e: any) {
      setSnack({ open: true, severity: "error", message: e?.message || "Duplicate failed." });
    }
  };

  const handleDelete = async (t: EmailTemplate) => {
    if (!window.confirm(`Delete "${t.name}"?`)) return;
    try {
      await EmailTemplateApi.delete(t.id);
      setTemplates((prev) => prev.filter((x) => x.id !== t.id));
      setSnack({
        open: true,
        severity: "success",
        message: `Deleted "${t.name}".`,
      });
    } catch (e: any) {
      setSnack({ open: true, severity: "error", message: e?.message || "Delete failed." });
    }
  };

  const handleSaved = (saved: EmailTemplate) => {
    setTemplates((prev) => {
      const idx = prev.findIndex((t) => t.id === saved.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = saved;
        return next;
      }
      return [saved, ...prev];
    });
    setEditorOpen(false);
    setEditing(null);
    setSnack({
      open: true,
      severity: "success",
      message: `Saved "${saved.name}".`,
    });
  };

  if (loading || !catalog) {
    return (
      <Box sx={{ p: "var(--spacing-24)" }} data-testid="email-templates__loading">
        <Typography className="font-style-11">Loading email templates...</Typography>
      </Box>
    );
  }

  if (editorOpen) {
    return (
      <EmailTemplateEditor
        template={editing}
        catalog={catalog}
        onClose={() => {
          setEditorOpen(false);
          setEditing(null);
        }}
        onSaved={handleSaved}
      />
    );
  }

  return (
    <Box sx={{ p: "var(--spacing-24)" }} data-testid="email-templates__root">
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "var(--spacing-12)",
          mb: "var(--spacing-16)",
        }}
      >
        <Box>
          <Typography
            className="font-style-16"
            sx={{ color: "var(--text-primary-main)" }}
          >
            Email Templates
          </Typography>
          <Typography className="font-style-9" sx={{ color: "var(--text-neutral-main)" }}>
            Design the emails sent by each Talent Pipeline event, per recipient.
          </Typography>
        </Box>
        <Box sx={{ display: "flex", gap: "var(--spacing-8)", alignItems: "center" }}>
          <TextField
            size="small"
            placeholder="Search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            data-testid="email-templates__search"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <MaskIcon url={SearchBorderFilledUrl} color="var(--icon-neutral-main)" />
                </InputAdornment>
              ),
            }}
            sx={{ width: 260 }}
          />
          <IqorPrimaryButton
            onClick={handleNew}
            data-testid="email-templates__new-button"
          >
            + New Template
          </IqorPrimaryButton>
        </Box>
      </Box>

      <Box
        sx={{
          border: "var(--stroke-1) solid var(--border-neutral-soft)",
          borderRadius: "var(--border-radius-12)",
          overflow: "hidden",
          backgroundColor: "var(--background-paper-main)",
        }}
      >
        <Table size="small" data-testid="email-templates__table">
          <TableHead>
            <TableRow sx={{ backgroundColor: "var(--background-neutral-subtle)" }}>
              <TableCell>Name</TableCell>
              <TableCell>Event</TableCell>
              <TableCell>Recipient</TableCell>
              <TableCell>GEO</TableCell>
              <TableCell>Work Location</TableCell>
              <TableCell>Subject</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Last Updated</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} align="center" data-testid="email-templates__empty">
                  <Typography className="font-style-10" sx={{ color: "var(--text-neutral-main)", py: "var(--spacing-16)" }}>
                    No email templates found.
                  </Typography>
                </TableCell>
              </TableRow>
            )}
            {filtered.map((t, i) => (
              <TableRow key={t.id} data-testid={`email-templates__row-${i}`}>
                <TableCell>{t.name}</TableCell>
                <TableCell>{eventLabel(t.event)}</TableCell>
                <TableCell>{t.recipient}</TableCell>
                <TableCell data-testid={`email-templates__geo-${i}`}>
                  {t.geo || "All"}
                </TableCell>
                <TableCell data-testid={`email-templates__work-location-${i}`}>
                  {t.workLocation || "All"}
                </TableCell>
                <TableCell sx={{ maxWidth: 320, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {t.subject}
                </TableCell>
                <TableCell>
                  <StatusChip status={t.status} />
                </TableCell>
                <TableCell>{formatDate(t.updatedAt)}</TableCell>
                <TableCell align="right">
                  <Tooltip title="Preview">
                    <IconButton
                      size="small"
                      onClick={() => setPreviewing(t)}
                      data-testid={`email-templates__preview-${i}`}
                    >
                      <MaskIcon url={PreviewBorderFilledUrl} />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Edit">
                    <IconButton
                      size="small"
                      onClick={() => handleEdit(t)}
                      data-testid={`email-templates__edit-${i}`}
                    >
                      <MaskIcon url={EditBorderFilledUrl} />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Duplicate">
                    <IconButton
                      size="small"
                      onClick={() => handleDuplicate(t)}
                      data-testid={`email-templates__duplicate-${i}`}
                    >
                      <MaskIcon url={CopyBorderFilledUrl} />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Delete">
                    <IconButton
                      size="small"
                      onClick={() => handleDelete(t)}
                      data-testid={`email-templates__delete-${i}`}
                    >
                      <MaskIcon url={DeleteBorderFilledUrl} color="var(--icon-extended-red-main)" />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>

      {previewing && (
        <EmailTemplatePreview
          open={!!previewing}
          onClose={() => setPreviewing(null)}
          subject={previewing.subject}
          body={previewing.content ?? ""}
          recipient={previewing.recipient}
        />
      )}

      <Snackbar
        open={snack.open}
        autoHideDuration={4000}
        onClose={() => setSnack({ ...snack, open: false })}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      >
        <Alert
          severity={snack.severity}
          onClose={() => setSnack({ ...snack, open: false })}
        >
          {snack.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
