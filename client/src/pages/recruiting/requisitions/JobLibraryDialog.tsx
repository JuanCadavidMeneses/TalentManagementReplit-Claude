import { useState, useMemo, useEffect } from 'react';
import {
  Box,
  TextField,
  TablePagination,
  InputAdornment,
  Typography,
  Divider,
} from '@mui/material';
import { IqorDialog, IqorModalHeader, IqorModalBody, IqorPrimaryButton } from '@/components/iqorDialog';
import SearchBorderFilledUrl from '@/assets/icons/SearchBorderFilled.svg?url';
import DownloadBorderFilledUrl from '@/assets/icons/DownloadBorderFilled.svg?url';
import JobDescriptionsLibraryUrl from '@/assets/icons/JobDescriptionsLibrary.svg?url';
import { DataTable, DataTableColumn } from '@/components/DataTable';
import jobTitleLibraryData from '@/data/jobTitleLibrary.json';
import * as XLSX from 'xlsx';

interface JobLibraryRow {
  jobCode: string;
  jobTitle: string;
  jobSummary: string;
  responsibilities: string;
  skillsRequirements: string;
  educationRequirements: string;
  physicalRequirements: string;
}

const ALL_ROWS = jobTitleLibraryData as JobLibraryRow[];

function isBlank(value: string | null | undefined): boolean {
  if (!value) return true;
  return value.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim() === '';
}

interface PreviewSection {
  label: string;
  content: string;
  isHtml: boolean;
}

function looksLikeHtml(value: string | null | undefined): boolean {
  if (!value) return false;
  return /<\/?[a-z][^>]*>/i.test(value);
}

const BULLET_PREFIX_RE = /^(?:[\s\u00A0]*(?:[•·●◦▪■\u2022\u00B7\u25CF\u25E6\u25AA\u25A0]|\*|-{1,2}|\u2013|\u2014)[\s\u00A0]+)+/u;

function stripBulletPrefix(s: string): string {
  return s.replace(BULLET_PREFIX_RE, '').trim();
}

function hasBulletPrefix(s: string): boolean {
  return BULLET_PREFIX_RE.test(s);
}

// Convert bullet-prefixed <p>•&nbsp;item</p> runs into proper <ul><li> lists.
// Also splits single <p> blocks whose inner text uses <br> + bullet markers.
function normalizeHtml(html: string): string {
  if (!html) return html;
  let out = html;

  // 1) Within a single <p>, if it contains <br> + bullet markers, split it
  //    into separate <p>• item</p> blocks first so the next pass groups them.
  out = out.replace(/<p([^>]*)>([\s\S]*?)<\/p>/gi, (_m, attrs, inner) => {
    const parts = inner.split(/<br\s*\/?>/i).map((p: string) => p.trim()).filter(Boolean);
    if (parts.length > 1 && parts.every((p: string) => hasBulletPrefix(p.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ')))) {
      return parts.map((p: string) => `<p${attrs}>${p}</p>`).join('');
    }
    return `<p${attrs}>${inner}</p>`;
  });

  // 2) Group runs of bullet-prefixed <p> blocks into <ul><li>.
  out = out.replace(
    /(?:<p[^>]*>\s*(?:&nbsp;|\s)*(?:[•·●◦▪■\u2022\u00B7\u25CF\u25E6\u25AA\u25A0]|\*|-{1,2}|\u2013|\u2014)[\s\S]*?<\/p>\s*)+/gi,
    (run) => {
      const items: string[] = [];
      run.replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, (_m, inner) => {
        const cleaned = stripBulletPrefix(
          inner.replace(/^(?:&nbsp;|\s)+/, ''),
        );
        if (cleaned) items.push(`<li>${cleaned}</li>`);
        return '';
      });
      return items.length ? `<ul>${items.join('')}</ul>` : run;
    },
  );

  // 3) Strip leading bullet characters from inside existing <li> items.
  out = out.replace(/<li([^>]*)>\s*((?:&nbsp;|\s)*)([\s\S]*?)<\/li>/gi, (_m, attrs, _ws, inner) => {
    const stripped = stripBulletPrefix(inner.replace(/^(?:&nbsp;|\s)+/, ''));
    return `<li${attrs}>${stripped}</li>`;
  });

  return out;
}

function buildSections(row: JobLibraryRow): PreviewSection[] {
  return [
    { label: 'Job Summary', content: row.jobSummary, isHtml: looksLikeHtml(row.jobSummary) },
    { label: 'Responsibilities', content: row.responsibilities, isHtml: looksLikeHtml(row.responsibilities) },
    { label: 'Skills Requirements', content: row.skillsRequirements, isHtml: looksLikeHtml(row.skillsRequirements) },
    { label: 'Education Requirements', content: row.educationRequirements, isHtml: looksLikeHtml(row.educationRequirements) },
    { label: 'Physical Requirements', content: row.physicalRequirements, isHtml: looksLikeHtml(row.physicalRequirements) },
  ].filter((s) => !isBlank(s.content));
}

interface JobLibraryDialogProps {
  open: boolean;
  onClose: () => void;
}

export function JobLibraryDialog({ open, onClose }: JobLibraryDialogProps) {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('jobCode');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [selectedJobCode, setSelectedJobCode] = useState<string | null>(null);

  const COLUMNS: DataTableColumn<JobLibraryRow>[] = useMemo(() => [
    {
      id: 'jobCode',
      label: 'Job Code',
      sortable: true,
      width: 130,
    },
    {
      id: 'jobTitle',
      label: 'Job Title',
      sortable: true,
    },
  ], []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return ALL_ROWS;
    return ALL_ROWS.filter(
      (r) =>
        r.jobCode.toLowerCase().includes(q) ||
        r.jobTitle.toLowerCase().includes(q),
    );
  }, [search]);

  const sorted = useMemo(() => {
    if (!sortBy) return filtered;
    return [...filtered].sort((a, b) => {
      const aVal = (a as any)[sortBy] ?? '';
      const bVal = (b as any)[sortBy] ?? '';
      const cmp = String(aVal).localeCompare(String(bVal), undefined, { numeric: true });
      return sortOrder === 'asc' ? cmp : -cmp;
    });
  }, [filtered, sortBy, sortOrder]);

  const paginated = useMemo(
    () => sorted.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [sorted, page, rowsPerPage],
  );

  // Default selection: first row of current paginated view; reset if current
  // selection isn't present on the visible page.
  useEffect(() => {
    if (!open) return;
    if (paginated.length === 0) {
      setSelectedJobCode(null);
      return;
    }
    const stillVisible = selectedJobCode && paginated.some((r) => r.jobCode === selectedJobCode);
    if (!stillVisible) {
      setSelectedJobCode(paginated[0].jobCode);
    }
  }, [open, paginated, selectedJobCode]);

  const selectedRow = useMemo(
    () => (selectedJobCode ? ALL_ROWS.find((r) => r.jobCode === selectedJobCode) ?? null : null),
    [selectedJobCode],
  );

  const handleSort = (col: string, order: 'asc' | 'desc') => {
    setSortBy(col);
    setSortOrder(order);
    setPage(0);
  };

  const handleSearch = (val: string) => {
    setSearch(val);
    setPage(0);
  };

  const toExportHtml = (html: string | null | undefined) => {
    if (!html) return '';
    const normalized = looksLikeHtml(html) ? normalizeHtml(html) : `<p>${html}</p>`;
    return normalized.replace(/\r?\n/g, '');
  };

  const handleExport = () => {
    const rows = ALL_ROWS.map((r) => ({
      'Job Code': r.jobCode,
      'Job Title': r.jobTitle,
      'Job Summary': toExportHtml(r.jobSummary),
      Responsibilities: toExportHtml(r.responsibilities),
      'Skills Requirements': toExportHtml(r.skillsRequirements),
      'Education Requirements': toExportHtml(r.educationRequirements),
      'Physical Requirements': toExportHtml(r.physicalRequirements),
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [
      { wch: 14 },
      { wch: 40 },
      { wch: 60 },
      { wch: 60 },
      { wch: 60 },
      { wch: 60 },
      { wch: 60 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Jobs Library');
    const today = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(wb, `jobs-library-${today}.xlsx`);
  };

  const handleClose = () => {
    setSearch('');
    setPage(0);
    setSelectedJobCode(null);
    onClose();
  };

  const sections = selectedRow ? buildSections(selectedRow) : [];

  return (
    <IqorDialog
      open={open}
      onClose={handleClose}
      fullWidth
      maxWidth="lg"
      data-testid="job-library-dialog__root"
      PaperProps={{
        sx: {
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          p: 'var(--spacing-24)',
          gap: 'var(--spacing-24)',
        },
      }}
    >
      <Box
        data-testid="job-library-dialog__title"
        sx={{
          px: 'var(--spacing-0)',
          pt: 'var(--spacing-0)',
          pb: 'var(--spacing-0)',
        }}
      >
        <IqorModalHeader
          title={
            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 'var(--spacing-12)' }}>
              <span>Jobs Library</span>
              <Box
                component="span"
                className="font-style-11"
                sx={{ color: 'var(--text-primary-soft)', fontWeight: 400 }}
                data-testid="job-library-dialog__record-count"
              >
                {sorted.length.toLocaleString()} {sorted.length === 1 ? 'Record' : 'Records'}
              </Box>
            </Box>
          }
          onClose={handleClose}
          sx={{ mb: 'var(--spacing-0)' }}
          rightSlot={
            <IqorPrimaryButton
              startIcon={
                <Box
                  component="span"
                  sx={{
                    display: 'inline-block',
                    width: 'var(--spacing-20)',
                    height: 'var(--spacing-20)',
                    minWidth: 'var(--spacing-18)',
                    minHeight: 'var(--spacing-18)',
                    flexShrink: 0,
                    backgroundColor: 'currentColor',
                    mask: `url("${DownloadBorderFilledUrl}") no-repeat center`,
                    maskSize: 'contain',
                    WebkitMask: `url("${DownloadBorderFilledUrl}") no-repeat center`,
                    WebkitMaskSize: 'contain',
                  }}
                />
              }
              onClick={handleExport}
              sx={{
                whiteSpace: 'nowrap',
                backgroundColor: 'transparent',
                color: 'var(--text-primary-main)',
                border: 'var(--stroke-1) solid var(--background-primary-main)',
                mr: 'var(--spacing-8)',
                '&:hover': { backgroundColor: 'var(--action-primary-hovered-surface)' },
              }}
              data-testid="job-library-dialog__export-button"
            >
              Export
            </IqorPrimaryButton>
          }
        />
      </Box>

      <Box
        data-testid="job-library-dialog__toolbar"
        sx={{
          px: 'var(--spacing-0)',
          py: 'var(--spacing-0)',
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--spacing-8)',
        }}
      >
        <TextField
          placeholder="Search Job"
          value={search}
          onChange={(e) => handleSearch(e.target.value)}
          size="small"
          data-testid="job-library-dialog__search-input"
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Box
                    component="span"
                    sx={{
                      display: 'inline-block',
                      width: 'var(--spacing-20)',
                      height: 'var(--spacing-20)',
                      minWidth: 'var(--spacing-20)',
                      minHeight: 'var(--spacing-20)',
                      flexShrink: 0,
                      backgroundColor: 'var(--icon-neutral-main)',
                      mask: `url("${SearchBorderFilledUrl}") no-repeat center`,
                      maskSize: 'contain',
                      WebkitMask: `url("${SearchBorderFilledUrl}") no-repeat center`,
                      WebkitMaskSize: 'contain',
                    }}
                  />
                </InputAdornment>
              ),
              className: 'font-style-9',
            },
          }}
          sx={{
            width: 'var(--spacing-320)',
            '& .MuiOutlinedInput-root': {
              borderRadius: 'var(--border-radius-pill)',
              height: 'var(--spacing-40)',
              backgroundColor: 'transparent',
              border: 'var(--stroke-1) solid var(--border-primary-soft)',
              color: 'var(--text-primary-soft)',
              paddingLeft: 'var(--spacing-12)',
              paddingTop: 'var(--spacing-8)',
              paddingBottom: 'var(--spacing-8)',
              overflow: 'hidden',
              '& fieldset': { border: 'none', borderRadius: 'var(--border-radius-pill)' },
              '&:hover': {
                backgroundColor: 'var(--action-primary-hovered-surface)',
                '& .MuiInputAdornment-root .MuiSvgIcon-root': { color: 'var(--text-primary-main)' },
                '& .MuiInputBase-input': { color: 'var(--text-primary-main)' },
              },
              '&.Mui-focused': { borderColor: 'var(--border-primary-soft)' },
              '& .MuiInputBase-input': {
                padding: 0,
                color: 'var(--text-primary-soft)',
                '&::placeholder': { color: 'var(--text-primary-soft)', opacity: 1 },
              },
            },
          }}
        />
      </Box>

      <IqorModalBody
        data-testid="job-library-dialog__content"
        sx={{
          p: 'var(--spacing-0)',
          flex: 1,
          minHeight: 0,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'row',
          gap: 'var(--spacing-24)',
        }}
      >
        {/* Left pane: table + pagination */}
        <Box
          data-testid="job-library-dialog__left-pane"
          sx={{
            flex: '0 0 48%',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
            p: 'var(--spacing-0)',
            gap: 'var(--spacing-0)',
          }}
        >
          <DataTable<JobLibraryRow>
            testId="job-library-dialog__table"
            columns={COLUMNS}
            data={paginated}
            sortable
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={handleSort}
            getRowId={(row) => row.jobCode}
            onRowClick={(row) => setSelectedJobCode(row.jobCode)}
            getRowSx={(row) =>
              row.jobCode === selectedJobCode
                ? {
                    backgroundColor: 'var(--background-secondary-soft)',
                    boxShadow: 'inset var(--spacing-4) 0 0 0 var(--border-secondary-main)',
                    '& td': { backgroundColor: 'var(--background-secondary-soft)' },
                    '&:hover': {
                      backgroundColor: 'var(--background-secondary-soft)',
                      '& td': { backgroundColor: 'var(--background-secondary-soft)' },
                    },
                  }
                : {}
            }
            stickyHeader
            wrapCells={false}
            containerSx={{ flex: 1, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}
            bodyCellSx={{
              verticalAlign: 'middle',
              fontSize: 'var(--font-size-12)',
              lineHeight: 'var(--line-height-default)',
              color: 'var(--text-primary-main)',
            }}
            emptyContent={
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 'var(--spacing-8)',
                  py: 'var(--spacing-24)',
                }}
              >
                <Box
                  component="span"
                  sx={{
                    display: 'inline-block',
                    width: 'var(--spacing-48)',
                    height: 'var(--spacing-48)',
                    backgroundColor: 'var(--icon-primary-subtle)',
                    mask: `url("${SearchBorderFilledUrl}") no-repeat center`,
                    maskSize: 'contain',
                    WebkitMask: `url("${SearchBorderFilledUrl}") no-repeat center`,
                    WebkitMaskSize: 'contain',
                  }}
                />
                <Typography
                  className="font-style-11"
                  sx={{ color: 'var(--text-primary-soft)', textAlign: 'center' }}
                >
                  No job titles match your search.
                </Typography>
              </Box>
            }
          />
          <TablePagination
            component="div"
            count={sorted.length}
            page={page}
            onPageChange={(_, p) => setPage(p)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
            rowsPerPageOptions={[10, 25, 50, 100]}
            data-testid="job-library-dialog__pagination"
            sx={{
              flexShrink: 0,
              border: 'var(--stroke-1) solid var(--border-primary-subtle)',
              borderTop: 'none',
              borderBottomLeftRadius: 'var(--border-radius-12)',
              borderBottomRightRadius: 'var(--border-radius-12)',
              backgroundColor: 'var(--background-paper-main)',
              color: 'var(--text-primary-main)',
              '& .MuiTablePagination-select': { color: 'var(--text-primary-main)' },
              '& .MuiTablePagination-displayedRows': { color: 'var(--text-primary-main)' },
              '& .MuiTablePagination-selectLabel': { color: 'var(--text-neutral-main)' },
              '& .MuiIconButton-root': { color: 'var(--icon-primary-main)' },
              '& .MuiIconButton-root.Mui-disabled': { color: 'var(--icon-disabled)' },
            }}
          />
        </Box>

        {/* Right pane: job description */}
        <Box
          data-testid="job-library-dialog__right-pane"
          sx={{
            flex: 1,
            minWidth: 0,
            minHeight: 0,
            overflow: 'auto',
            p: 'var(--spacing-24)',
            backgroundColor: 'var(--background-primary-subtle)',
            borderRadius: 'var(--border-radius-12)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {selectedRow ? (
            <>
              <Box
                sx={{
                  mb: 'var(--spacing-16)',
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: 'var(--spacing-12)',
                }}
                data-testid="job-library-dialog__description-header"
              >
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography
                    component="div"
                    className="font-style-14"
                    sx={{ color: 'var(--text-primary-main)', fontWeight: 700 }}
                    data-testid="job-library-dialog__description-title"
                  >
                    {selectedRow.jobTitle}
                  </Typography>
                  <Typography
                    component="div"
                    className="font-style-9"
                    sx={{ color: 'var(--text-neutral-main)', mt: 'var(--spacing-2)' }}
                    data-testid="job-library-dialog__description-code"
                  >
                    {selectedRow.jobCode}
                  </Typography>
                </Box>
              </Box>
              {sections.length === 0 ? (
                <Box
                  sx={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 'var(--spacing-8)',
                    py: 'var(--spacing-24)',
                  }}
                  data-testid="job-library-dialog__description-empty"
                >
                  <Box
                    component="span"
                    sx={{
                      display: 'inline-block',
                      width: 'var(--spacing-48)',
                      height: 'var(--spacing-48)',
                      backgroundColor: 'var(--icon-primary-subtle)',
                      mask: `url("${JobDescriptionsLibraryUrl}") no-repeat center`,
                      maskSize: 'contain',
                      WebkitMask: `url("${JobDescriptionsLibraryUrl}") no-repeat center`,
                      WebkitMaskSize: 'contain',
                    }}
                  />
                  <Typography
                    className="font-style-11"
                    sx={{ color: 'var(--text-primary-soft)', textAlign: 'center' }}
                  >
                    No content available for this job.
                  </Typography>
                </Box>
              ) : (
                sections.map((section, index) => {
                  const slug = section.label.toLowerCase().replace(/\s+/g, '-');
                  return (
                    <Box key={section.label} data-testid={`job-library-dialog__section-${slug}`}>
                      {index > 0 && (
                        <Divider
                          sx={{
                            my: 'var(--spacing-16)',
                            borderColor: 'var(--border-neutral-soft)',
                          }}
                        />
                      )}
                      <Typography
                        component="div"
                        className="font-style-10"
                        data-testid={`job-library-dialog__section-heading-${slug}`}
                        sx={{
                          color: 'var(--text-primary-main)',
                          fontWeight: 700,
                          mb: 'var(--spacing-8)',
                        }}
                      >
                        {section.label}
                      </Typography>
                      {section.isHtml ? (
                        <Box
                          data-testid={`job-library-dialog__section-content-${slug}`}
                          className="font-style-9"
                          sx={{
                            color: 'var(--text-primary-main)',
                            '& ul, & ol': { pl: 'var(--spacing-20)' },
                            '& li': { mb: 'var(--spacing-4)' },
                            '& p': { mt: 0, mb: 'var(--spacing-8)' },
                          }}
                          dangerouslySetInnerHTML={{ __html: normalizeHtml(section.content) }}
                        />
                      ) : (
                        <Typography
                          component="div"
                          className="font-style-9"
                          data-testid={`job-library-dialog__section-content-${slug}`}
                          sx={{ color: 'var(--text-primary-main)', whiteSpace: 'pre-wrap' }}
                        >
                          {section.content}
                        </Typography>
                      )}
                    </Box>
                  );
                })
              )}
            </>
          ) : (
            <Box
              sx={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 'var(--spacing-8)',
                py: 'var(--spacing-24)',
              }}
              data-testid="job-library-dialog__no-selection"
            >
              <Box
                component="span"
                sx={{
                  display: 'inline-block',
                  width: 'var(--spacing-48)',
                  height: 'var(--spacing-48)',
                  backgroundColor: 'var(--icon-primary-subtle)',
                  mask: `url("${JobDescriptionsLibraryUrl}") no-repeat center`,
                  maskSize: 'contain',
                  WebkitMask: `url("${JobDescriptionsLibraryUrl}") no-repeat center`,
                  WebkitMaskSize: 'contain',
                }}
              />
              <Typography
                className="font-style-11"
                sx={{ color: 'var(--text-primary-soft)', textAlign: 'center' }}
              >
                Select a job to view its description.
              </Typography>
            </Box>
          )}
        </Box>
      </IqorModalBody>
    </IqorDialog>
  );
}
