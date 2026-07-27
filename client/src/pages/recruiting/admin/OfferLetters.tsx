import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Chip,
  IconButton,
  InputAdornment,
  Snackbar,
  TablePagination,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { DataTable, type DataTableColumn, type SortOrder } from "@/components/DataTable";
import { IqorPrimaryButton } from "@/components/iqorDialog";
import SearchBorderFilledUrl from "@/assets/icons/SearchBorderFilled.svg?url";
import DownloadBorderFilledUrl from "@/assets/icons/DownloadBorderFilled.svg?url";
import CopyBorderFilledUrl from "@/assets/icons/CopyBorderFilled.svg?url";
import EditBorderFilledUrl from "@/assets/icons/EditBorderFilled.svg?url";
import AddEmployeeBorderFilledUrl from "@/assets/icons/AddEmployeeBorderFilled.svg?url";
import LetterTemplateEditor from "./LetterTemplateEditor";
import type { LetterTemplate } from "./offerLetterTypes";
import { formatLetterDate, getCountryLabel } from "./offerLetterTypes";

const statusChipColors: Record<string, { bg: string; text: string }> = {
  Active: { bg: "var(--background-extended-green-soft)", text: "var(--text-extended-green-hard)" },
  Inactive: { bg: "var(--background-extended-red-soft)", text: "var(--text-extended-red-hard)" },
};
const defaultChipColors = { bg: "var(--background-neutral-soft)", text: "var(--text-neutral-main)" };

function StatusChip({ status, testId }: { status: string; testId: string }) {
  const colors = statusChipColors[status] ?? defaultChipColors;
  return (
    <Chip
      className="font-style-8"
      label={status}
      size="small"
      data-testid={testId}
      sx={{
        backgroundColor: colors.bg,
        color: colors.text,
        height: "var(--spacing-24)",
        borderRadius: "var(--border-radius-pill)",
      }}
    />
  );
}

function MaskIcon({ url, color = "var(--icon-primary-main)", size = "var(--spacing-20)" }: { url: string; color?: string; size?: string }) {
  return (
    <Box
      component="span"
      sx={{
        display: "inline-block",
        width: size,
        height: size,
        minWidth: size,
        minHeight: size,
        flexShrink: 0,
        backgroundColor: color,
        mask: `url("${url}") no-repeat center`,
        maskSize: "contain",
        WebkitMask: `url("${url}") no-repeat center`,
        WebkitMaskSize: "contain",
      }}
    />
  );
}

function RowActionButton({
  title,
  iconUrl,
  onClick,
  testId,
}: {
  title: string;
  iconUrl: string;
  onClick: () => void;
  testId: string;
}) {
  return (
    <Tooltip title={title} arrow>
      <IconButton
        size="small"
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        data-testid={testId}
        sx={{
          width: "var(--spacing-32)",
          height: "var(--spacing-32)",
          borderRadius: "var(--border-radius-8)",
          "&:hover": { backgroundColor: "var(--action-primary-hovered)" },
        }}
      >
        <MaskIcon url={iconUrl} size="var(--spacing-18)" />
      </IconButton>
    </Tooltip>
  );
}

function downloadFile(filename: string, mimeType: string, contents: string) {
  const blob = new Blob([contents], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function csvEscape(value: string | null | undefined): string {
  const s = value == null ? "" : String(value);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export default function OfferLetters() {
  const [templates, setTemplates] = useState<LetterTemplate[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(true);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("updatedAt");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<LetterTemplate | null>(null);
  const [successToast, setSuccessToast] = useState("");
  const [errorToast, setErrorToast] = useState("");

  const fetchTemplates = useCallback(async () => {
    setLoadingTemplates(true);
    try {
      const res = await fetch("/api/letter-templates");
      if (!res.ok) throw new Error("Failed to fetch letter templates");
      setTemplates(await res.json());
    } catch (err) {
      setErrorToast(err instanceof Error ? err.message : "Failed to fetch letter templates");
    } finally {
      setLoadingTemplates(false);
    }
  }, []);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  const filteredTemplates = useMemo(() => {
    const q = search.trim().toLowerCase();
    let rows = templates;
    if (q) {
      rows = rows.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.country.toLowerCase().includes(q) ||
          getCountryLabel(t.country).toLowerCase().includes(q) ||
          t.letterType.toLowerCase().includes(q) ||
          t.status.toLowerCase().includes(q),
      );
    }
    const dir = sortOrder === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      const key = sortBy as keyof LetterTemplate;
      const av = a[key];
      const bv = b[key];
      if (sortBy === "createdAt" || sortBy === "updatedAt") {
        return (new Date(av as string).getTime() - new Date(bv as string).getTime()) * dir;
      }
      return String(av ?? "").localeCompare(String(bv ?? "")) * dir;
    });
  }, [templates, search, sortBy, sortOrder]);

  const pagedRows = filteredTemplates.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  const handleSort = (columnId: string, order: SortOrder) => {
    setSortBy(columnId);
    setSortOrder(order);
  };

  const handleDuplicate = async (template: LetterTemplate) => {
    try {
      const res = await fetch(`/api/letter-templates/${template.id}/duplicate`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("Failed to duplicate template");
      setSuccessToast(`Template "${template.name}" duplicated`);
      fetchTemplates();
    } catch (err) {
      setErrorToast(err instanceof Error ? err.message : "Failed to duplicate template");
    }
  };

  const handleDownload = (template: LetterTemplate) => {
    const safeName = template.name.replace(/[^a-z0-9-_]+/gi, "_") || "letter_template";
    downloadFile(
      `${safeName}.html`,
      "text/html;charset=utf-8",
      template.content ?? "<p>(No content)</p>",
    );
  };

  const handleExport = () => {
    const header = "Template Name,Country,Letter Type,Status,Created Date,Updated Date";
    const lines = filteredTemplates.map((t) =>
      [
        csvEscape(t.name),
        csvEscape(getCountryLabel(t.country)),
        csvEscape(t.letterType),
        csvEscape(t.status),
        csvEscape(formatLetterDate(t.createdAt)),
        csvEscape(formatLetterDate(t.updatedAt)),
      ].join(","),
    );
    downloadFile("letter_templates.csv", "text/csv;charset=utf-8", [header, ...lines].join("\n"));
  };

  const templateColumns: DataTableColumn<LetterTemplate>[] = [
    {
      id: "name",
      label: "Template Name",
      sortable: true,
      render: (row: LetterTemplate) => (
        <Box className="font-style-12" sx={{ color: "var(--text-primary-main)" }}>
          {row.name}
        </Box>
      ),
    },
    {
      id: "country",
      label: "Country",
      sortable: true,
      render: (row: LetterTemplate) => getCountryLabel(row.country),
    },
    { id: "letterType", label: "Letter Type", sortable: true },
    {
      id: "status",
      label: "Status",
      sortable: true,
      render: (row: LetterTemplate) => (
        <StatusChip status={row.status} testId={`offer-letters__status-chip-${row.id}`} />
      ),
    },
    {
      id: "createdAt",
      label: "Created Date",
      sortable: true,
      render: (row: LetterTemplate) => formatLetterDate(row.createdAt),
    },
    {
      id: "updatedAt",
      label: "Updated Date",
      sortable: true,
      render: (row: LetterTemplate) => formatLetterDate(row.updatedAt),
    },
    {
      id: "actions",
      label: "Actions",
      sortable: false,
      align: "right" as const,
      render: (row: LetterTemplate) => (
        <Box sx={{ display: "flex", gap: "var(--spacing-4)", justifyContent: "flex-end" }}>
          <RowActionButton
            title="Duplicate"
            iconUrl={CopyBorderFilledUrl}
            onClick={() => handleDuplicate(row)}
            testId={`offer-letters__duplicate-button-${row.id}`}
          />
          <RowActionButton
            title="Download"
            iconUrl={DownloadBorderFilledUrl}
            onClick={() => handleDownload(row)}
            testId={`offer-letters__download-button-${row.id}`}
          />
          <RowActionButton
            title="Edit"
            iconUrl={EditBorderFilledUrl}
            onClick={() => {
              setEditingTemplate(row);
              setEditorOpen(true);
            }}
            testId={`offer-letters__edit-button-${row.id}`}
          />
        </Box>
      ),
    },
  ];

  return (
    <Box
      data-testid="offer-letters__root"
      sx={{
        display: "flex",
        flexDirection: "column",
        flex: 1,
        minHeight: 0,
        gap: "var(--spacing-16)",
        overflow: "auto",
      }}
    >
      <Box
        data-testid="offer-letters__toolbar"
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "var(--spacing-12)",
          flexWrap: "wrap",
        }}
      >
        {/* Left: title + record count */}
        <Box sx={{ display: "flex", alignItems: "center", gap: "var(--spacing-8)" }}>
          <Typography className="font-style-16" sx={{ color: "var(--text-primary-main)", lineHeight: 1.167 }}>
            Offer Letters
          </Typography>
          <Typography className="font-style-9" sx={{ color: "var(--text-primary-soft)" }}>
            {filteredTemplates.length} {filteredTemplates.length === 1 ? "Record" : "Records"}
          </Typography>
        </Box>

        {/* Right: search + Export + Create */}
        <Box sx={{ display: "flex", alignItems: "center", gap: "var(--spacing-12)", flexWrap: "wrap" }}>
          <TextField
            size="small"
            placeholder="Search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            data-testid="offer-letters__search-input"
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <MaskIcon url={SearchBorderFilledUrl} color="var(--icon-neutral-main)" />
                  </InputAdornment>
                ),
                className: "font-style-9",
              },
            }}
            sx={{
              width: "var(--spacing-224)",
              "& .MuiOutlinedInput-root": {
                borderRadius: "var(--border-radius-pill)",
                height: "var(--spacing-40)",
                backgroundColor: "transparent",
                border: "var(--stroke-1) solid var(--border-primary-soft)",
                color: "var(--text-primary-soft)",
                paddingLeft: "var(--spacing-12)",
                paddingTop: "var(--spacing-8)",
                paddingBottom: "var(--spacing-8)",
                overflow: "hidden",
                "& fieldset": { border: "none", borderRadius: "var(--border-radius-pill)" },
                "&:hover": {
                  backgroundColor: "var(--action-primary-hovered-surface)",
                  "& .MuiInputBase-input": { color: "var(--text-primary-main)" },
                },
                "&.Mui-focused": { borderColor: "var(--border-primary-soft)" },
                "& .MuiInputBase-input": {
                  padding: 0,
                  color: "var(--text-primary-soft)",
                  "&::placeholder": { color: "var(--text-primary-soft)", opacity: 1 },
                },
              },
            }}
          />

          <IqorPrimaryButton
            onClick={handleExport}
            startIcon={
              <MaskIcon url={DownloadBorderFilledUrl} color="currentColor" size="var(--spacing-20)" />
            }
            data-testid="offer-letters__export-button"
            sx={{
              whiteSpace: "nowrap",
              backgroundColor: "transparent",
              color: "var(--text-primary-main)",
              border: "var(--stroke-1) solid var(--background-primary-main)",
              "&:hover": { backgroundColor: "var(--action-primary-hovered-surface)" },
            }}
          >
            Export
          </IqorPrimaryButton>

          <IqorPrimaryButton
            onClick={() => {
              setEditingTemplate(null);
              setEditorOpen(true);
            }}
            startIcon={
              <MaskIcon
                url={AddEmployeeBorderFilledUrl}
                color="currentColor"
                size="var(--spacing-20)"
              />
            }
            data-testid="offer-letters__create-template-button"
            sx={{
              whiteSpace: "nowrap",
              backgroundColor: "var(--background-primary-main)",
              color: "var(--text-softer)",
              border: "var(--stroke-1) solid var(--background-primary-main)",
              "&:hover": {
                backgroundColor: "var(--action-primary-hovered-surface)",
                color: "var(--text-primary-main)",
                borderColor: "var(--action-primary-hovered-surface)",
                "& .MuiButton-startIcon > span": {
                  backgroundColor: "var(--icon-primary-main)",
                },
              },
            }}
          >
            Create Letter Template
          </IqorPrimaryButton>
        </Box>
      </Box>

      <Box sx={{ display: "flex", flexDirection: "column", flexShrink: 0 }}>
        <DataTable<LetterTemplate>
          columns={templateColumns}
          data={pagedRows}
          getRowId={(row) => row.id}
          testId="offer-letters__templates-table"
          sortable
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSort={handleSort}
          emptyMessage={loadingTemplates ? "Loading..." : "No letter templates found"}
          containerSx={{
            borderBottomLeftRadius: 0,
            borderBottomRightRadius: 0,
          }}
        />

        <TablePagination
          component="div"
          className="font-style-9"
          count={filteredTemplates.length}
          page={page}
          onPageChange={(_, newPage) => setPage(newPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          rowsPerPageOptions={[5, 10, 25, 50]}
          data-testid="offer-letters__pagination"
          slotProps={{
            toolbar: { className: "font-style-9" },
            selectLabel: { className: "font-style-9" },
            displayedRows: { className: "font-style-9" },
            select: { className: "font-style-9" },
            menuItem: { className: "font-style-9" },
          }}
          sx={{
            flexShrink: 0,
            backgroundColor: "var(--background-paper-main)",
            border: "var(--stroke-1) solid var(--border-primary-subtle)",
            borderTop: "none",
            borderBottomLeftRadius: "var(--border-radius-12)",
            borderBottomRightRadius: "var(--border-radius-12)",
            "& .MuiTablePagination-toolbar": { minHeight: "var(--spacing-44)" },
            "& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows, & .MuiTablePagination-select, & .MuiTablePagination-actions, & .MuiInputBase-root, & .MuiTablePagination-menuItem": {
              color: "var(--text-neutral-main)",
            },
          }}
        />
      </Box>

      {editorOpen && (
        <LetterTemplateEditor
          template={editingTemplate}
          onBack={() => setEditorOpen(false)}
          onSaved={(saved, mode) => {
            setSuccessToast(
              mode === "create"
                ? `Template "${saved.name}" created`
                : `Template "${saved.name}" updated`,
            );
            fetchTemplates();
          }}
          onError={setErrorToast}
        />
      )}

      <Snackbar
        open={!!successToast}
        autoHideDuration={4000}
        onClose={() => setSuccessToast("")}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={() => setSuccessToast("")}
          severity="success"
          sx={{ width: "100%" }}
          data-testid="offer-letters__success-alert"
        >
          {successToast}
        </Alert>
      </Snackbar>

      <Snackbar
        open={!!errorToast}
        autoHideDuration={6000}
        onClose={() => setErrorToast("")}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={() => setErrorToast("")}
          severity="error"
          sx={{ width: "100%" }}
          data-testid="offer-letters__error-alert"
        >
          {errorToast}
        </Alert>
      </Snackbar>
    </Box>
  );
}
