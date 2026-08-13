import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Box,
  TextField,
  IconButton,
  Tooltip,
  Chip,
  TablePagination,
  CircularProgress,
  InputAdornment,
  Typography,
} from '@mui/material';
import { EditLayout } from '@/components/layout/EditLayout';
import { IqorPrimaryButton } from '@/components/iqorDialog';
import { DataTable, type DataTableColumn, type SortOrder } from '@/components/DataTable';
import AddIcon from '@mui/icons-material/Add';
import EditBorderFilledUrl from '@/assets/icons/EditBorderFilled.svg?url';
import PreviewBorderFilledUrl from '@/assets/icons/PreviewBorderFilled.svg?url';
import SearchBorderFilledUrl from '@/assets/icons/SearchBorderFilled.svg?url';
import DirectorySearchBorderFilledUrl from '@/assets/icons/DirectorySearchBorderFilled.svg?url';
import { JobPostingEditor } from './JobPostingEditor';
import { JobPostingModal } from './JobPostingModal';
import { useLookup } from '@/hooks/useLookup';
import { formatTableDate } from '@/utils/dateFormat';

interface JobPosting {
  id: string;
  requisitionId: string;
  jobPostingLinkId?: string | null;
  postingTitle?: string | null;
  positionType?: string | null;
  postingType?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  internalStartDate?: string | null;
  internalEndDate?: string | null;
  externalStartDate?: string | null;
  externalEndDate?: string | null;
  isRemote?: boolean | null;
  content?: string | null;
  status?: string | null;
  postingStatus?: 'Active' | 'Inactive';
  createdAt?: string | null;
  updatedAt?: string | null;
}

interface JobPostingListProps {
  requisition: any;
  onClose: () => void;
  onUpdated?: () => void;
}

function parseLocalDate(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatDate(value?: string | null): string {
  if (!value) return '';
  const s = String(value).trim();
  if (!s) return '';
  const d = parseLocalDate(s);
  if (!d) return s;
  return formatTableDate(d, '');
}

export function JobPostingList({ requisition, onClose, onUpdated }: JobPostingListProps) {
  const [postings, setPostings] = useState<JobPosting[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [sortBy, setSortBy] = useState<string>('startDate');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingPosting, setEditingPosting] = useState<JobPosting | null>(null);
  const [previewPosting, setPreviewPosting] = useState<JobPosting | null>(null);
  // `displayedPosting` mirrors `previewPosting` but lingers through the modal's
  // close animation so the status chip doesn't flash to "Not Posted" while the
  // modal fades out. It clears when the dialog's exit transition completes.
  const [displayedPosting, setDisplayedPosting] = useState<JobPosting | null>(null);

  const reqDbId: string | undefined = requisition?.id;

  const { options: workLocationOptions } = useLookup('work_location');
  const { options: countryOptions } = useLookup('country');

  const loadPostings = useCallback(async () => {
    if (!reqDbId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/requisitions/${reqDbId}/job-postings`);
      if (res.ok) {
        const data = await res.json();
        setPostings(Array.isArray(data) ? data : []);
      } else {
        setPostings([]);
      }
    } catch (err) {
      console.error('Failed to load job postings', err);
      setPostings([]);
    } finally {
      setLoading(false);
    }
  }, [reqDbId]);

  useEffect(() => {
    loadPostings();
  }, [loadPostings]);

  const handleAdd = () => {
    setEditingPosting(null);
    setEditorOpen(true);
  };

  const handleEdit = (posting: JobPosting) => {
    setEditingPosting(posting);
    setEditorOpen(true);
  };

  const handlePreview = (posting: JobPosting) => {
    setPreviewPosting(posting);
    setDisplayedPosting(posting);
  };

  const handleSavePosting = async (data: any): Promise<string | null> => {
    if (!reqDbId) return 'Missing requisition reference.';
    try {
      if (editingPosting?.id) {
        const res = await fetch(`/api/job-postings/${editingPosting.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
        if (!res.ok) {
          const payload = await res.json().catch(() => ({}));
          return payload?.error || 'Failed to save job posting.';
        }
      } else {
        const res = await fetch(`/api/requisitions/${reqDbId}/job-postings`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
        if (res.status === 409) {
          const payload = await res.json().catch(() => ({}));
          return payload?.error || 'A Job posting record already exists for same time period.';
        }
        if (!res.ok) {
          const payload = await res.json().catch(() => ({}));
          return payload?.error || 'Failed to save job posting.';
        }
      }
      await loadPostings();
      onUpdated?.();
      return null;
    } catch (err) {
      console.error('Failed to save job posting', err);
      return 'Failed to save job posting.';
    }
  };

  const postingTypeLabel = (postingType?: string | null, isRemote?: boolean | null): string => {
    const base =
      postingType === 'External' ? 'External' :
      postingType === 'Internal' ? 'Internal' :
      null;
    if (!base) return '—';
    return isRemote === true ? `${base} - Remote` : base;
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return postings;
    return postings.filter((p) => {
      const fields = [
        p.postingTitle, postingTypeLabel(p.postingType, p.isRemote), p.city, p.state,
        p.country, p.status, p.postingStatus,
      ].map((v) => (v ?? '').toString().toLowerCase());
      return fields.some((f) => f.includes(q));
    });
  }, [postings, search]);

  const sorted = useMemo(() => {
    if (!sortBy) return filtered;
    const getVal = (p: JobPosting): string | number => {
      switch (sortBy) {
        case 'postingType':
          return postingTypeLabel(p.postingType, p.isRemote).toLowerCase();
        case 'postingStatus':
          return (p.postingStatus || 'Inactive').toLowerCase();
        case 'startDate': {
          const d = p.startDate ? parseLocalDate(p.startDate) : null;
          return d ? d.getTime() : 0;
        }
        case 'endDate': {
          const d = p.endDate ? parseLocalDate(p.endDate) : null;
          return d ? d.getTime() : 0;
        }
        default:
          return ((p as any)[sortBy] ?? '').toString().toLowerCase();
      }
    };
    const arr = [...filtered];
    arr.sort((a, b) => {
      const av = getVal(a);
      const bv = getVal(b);
      if (av < bv) return sortOrder === 'asc' ? -1 : 1;
      if (av > bv) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
    return arr;
  }, [filtered, sortBy, sortOrder]);

  const paged = useMemo(() => {
    const start = page * rowsPerPage;
    return sorted.slice(start, start + rowsPerPage);
  }, [sorted, page, rowsPerPage]);

  useEffect(() => { setPage(0); }, [search, rowsPerPage]);

  const columns: DataTableColumn<JobPosting>[] = [
    {
      id: 'postingType',
      label: 'Posting Type',
      render: (row) => (
        <Box className="font-style-9" data-testid={`job-posting-list__row-posting-type-${row.id}`}>
          {postingTypeLabel(row.postingType, row.isRemote)}
        </Box>
      ),
    },
    {
      id: 'postingStatus',
      label: 'Posting Status',
      render: (row) => {
        const status = row.postingStatus || 'Inactive';
        const isActive = status === 'Active';
        return (
          <Chip
            className="font-style-8"
            label={status}
            size="small"
            data-testid={`job-posting-list__row-status-${row.id}`}
            sx={{
              backgroundColor: isActive ? 'var(--background-success-subtle)' : 'var(--background-error-subtle)',
              color: isActive ? 'var(--text-success-main)' : 'var(--text-error-main)',
              borderRadius: 'var(--border-radius-pill)',
              height: 'var(--spacing-24)',
            }}
          />
        );
      },
    },
    {
      id: 'startDate',
      label: 'Posting Start Date',
      render: (row) => (
        <Box className="font-style-9" data-testid={`job-posting-list__row-start-${row.id}`}>
          {formatDate(row.startDate)}
        </Box>
      ),
    },
    {
      id: 'endDate',
      label: 'Posting End Date',
      render: (row) => (
        <Box className="font-style-9" data-testid={`job-posting-list__row-end-${row.id}`}>
          {formatDate(row.endDate)}
        </Box>
      ),
    },
    {
      id: 'actions',
      label: 'Actions',
      align: 'left',
      sortable: false,
      render: (row) => (
        <Box sx={{ display: 'flex', gap: 'var(--spacing-4)', justifyContent: 'flex-start' }}>
          <Tooltip title="View / Edit" arrow>
            <IconButton
              size="small"
              onClick={(e) => { e.stopPropagation(); handleEdit(row); }}
              data-testid={`job-posting-list__row-edit-${row.id}`}
              sx={{ padding: 'var(--spacing-4)' }}
            >
              <Box
                component="span"
                sx={{
                  display: 'inline-block',
                  width: 'var(--spacing-20)',
                  height: 'var(--spacing-20)',
                  backgroundColor: 'var(--icon-primary-main)',
                  mask: `url("${EditBorderFilledUrl}") no-repeat center`,
                  maskSize: 'contain',
                  WebkitMask: `url("${EditBorderFilledUrl}") no-repeat center`,
                  WebkitMaskSize: 'contain',
                }}
              />
            </IconButton>
          </Tooltip>
          <Tooltip title="Preview" arrow>
            <IconButton
              size="small"
              onClick={(e) => { e.stopPropagation(); handlePreview(row); }}
              data-testid={`job-posting-list__row-preview-${row.id}`}
              sx={{ padding: 'var(--spacing-4)' }}
            >
              <Box
                component="span"
                sx={{
                  display: 'inline-block',
                  width: 'var(--spacing-20)',
                  height: 'var(--spacing-20)',
                  backgroundColor: 'var(--icon-primary-main)',
                  mask: `url("${PreviewBorderFilledUrl}") no-repeat center`,
                  maskSize: 'contain',
                  WebkitMask: `url("${PreviewBorderFilledUrl}") no-repeat center`,
                  WebkitMaskSize: 'contain',
                }}
              />
            </IconButton>
          </Tooltip>
        </Box>
      ),
    },
  ];

  // Posting-centric props for the preview modal: map postingType to the
  // audience labels the modal reads, and gate the link via Active status.
  const audienceForRow = (() => {
    const t = displayedPosting?.postingType;
    if (t === 'Internal') return 'Internally Posted';
    return 'Externally Posted';
  })();
  const isActive = displayedPosting?.postingStatus === 'Active';
  const previewRequisition = displayedPosting
    ? {
        ...requisition,
        posting: isActive ? 'Published' : 'None',
        postingStatus: audienceForRow,
        jobTitle:
          displayedPosting.postingTitle && String(displayedPosting.postingTitle).trim().length > 0
            ? displayedPosting.postingTitle
            : requisition?.jobTitle,
        jobPostingContent: displayedPosting.content ?? requisition?.jobPostingContent,
        jobPostingLinkId: displayedPosting.jobPostingLinkId ?? requisition?.jobPostingLinkId,
        jobPostingCity: displayedPosting.city ?? requisition?.jobPostingCity,
        jobPostingState: displayedPosting.state ?? requisition?.jobPostingState,
        jobPostingCountry: displayedPosting.country ?? requisition?.jobPostingCountry,
        jobPostingType: displayedPosting.postingType ?? requisition?.jobPostingType,
        jobPostingStartDate: displayedPosting.startDate ?? requisition?.jobPostingStartDate,
        jobPostingEndDate: displayedPosting.endDate ?? requisition?.jobPostingEndDate,
        positionType: displayedPosting.positionType ?? requisition?.positionType,
        jobPostingIsRemote: displayedPosting.isRemote === true,
      }
    : null;

  const profileCells = useMemo(() => {
    const dash = '';
    const trim = (v: unknown) => (v == null ? '' : String(v).trim());
    const firstNonEmpty = (...vals: unknown[]) => {
      for (const v of vals) {
        const s = trim(v);
        if (s) return s;
      }
      return '';
    };
    // Resolve Country and Work Location strictly from the ORIGINAL requisition
    // form's `workLocation` foundation object. The country comes from the FO's
    // `parentCode` → country FO. Job-posting-specific city/state/country and
    // the "Remote" flag are intentionally ignored — those belong to the
    // posting, not the requisition.
    const workLocationFo = (() => {
      const code = trim(requisition?.workLocation);
      if (!code) return null;
      return workLocationOptions.find((o) => o.code === code) || null;
    })();
    const originalWorkLocation = workLocationFo?.name || dash;
    const originalCountry = (() => {
      const countryCode = trim(workLocationFo?.parentCode);
      if (!countryCode) return dash;
      const country = countryOptions.find((c) => c.code === countryCode);
      return country?.name || dash;
    })();
    return [
      { testId: 'requisition-id', label: 'Requisition ID', value: firstNonEmpty(requisition?.requisitionId) || dash },
      { testId: 'job-title', label: 'Job Title', value: firstNonEmpty(requisition?.jobTitle) || dash },
      { testId: 'country', label: 'Country', value: originalCountry },
      { testId: 'work-location', label: 'Work Location', value: originalWorkLocation },
      { testId: 'status', label: 'Status', value: firstNonEmpty(requisition?.status) || dash },
    ];
  }, [requisition, workLocationOptions, countryOptions]);

  return (
    <Box
      sx={{ position: 'fixed', inset: 0, zIndex: 1300, background: 'var(--background-paper-main)' }}
      data-testid="job-posting-list__container"
    >
      <EditLayout
        title="Job Postings"
        onBack={onClose}
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-24)' }}>
          <Box
            data-testid="job-posting-list__header"
            sx={{
              display: 'flex',
              flexWrap: 'nowrap',
              gap: 'var(--spacing-8)',
              backgroundColor: 'var(--background-paper-main)',
            }}
          >
            {profileCells.map((cell) => (
              <Box
                key={cell.testId}
                data-testid={`job-posting-list__header-${cell.testId}`}
                sx={{ flex: '1 1 0', minWidth: 0, display: 'flex', alignItems: 'center' }}
              >
                <Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                  <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)' }}>
                    {cell.label}
                  </Typography>
                  <Typography
                    className="font-style-9"
                    sx={{ color: 'var(--text-primary-soft)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                    title={cell.value}
                  >
                    {cell.value}
                  </Typography>
                </Box>
              </Box>
            ))}
          </Box>

          <Box
            data-testid="job-posting-list__toolbar"
            sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 'var(--spacing-12)', flexWrap: 'wrap' }}
          >
            {false && (<TextField
              size="small"
              placeholder="Search job postings"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              data-testid="job-posting-list__search-input"
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <Box
                        component="span"
                        sx={{
                          display: 'inline-block',
                          width: "var(--spacing-20)",
                          height: "var(--spacing-20)",
                          minWidth: "var(--spacing-20)",
                          minHeight: "var(--spacing-20)",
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
                width: "var(--spacing-320)",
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
            />)}
            <IqorPrimaryButton
              startIcon={<AddIcon />}
              onClick={handleAdd}
              data-testid="job-posting-list__add-button"
            >
              Add Job Posting
            </IqorPrimaryButton>
          </Box>

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 'var(--spacing-24)' }} data-testid="job-posting-list__loading">
              <CircularProgress size={24} />
            </Box>
          ) : (
            <Box data-testid="job-posting-list__table-section">
              <DataTable
                attachedPagination
                columns={columns}
                data={paged}
                getRowId={(r) => r.id}
                testId="job-posting-list__table"
                getRowTestId={(r) => `job-posting-list__row-${r.id}`}
                sortable
                sortBy={sortBy}
                sortOrder={sortOrder}
                onSort={(col, order) => { setSortBy(col); setSortOrder(order); }}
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
                    data-testid="job-posting-list__empty-state"
                  >
                    <Box
                      component="span"
                      sx={{
                        display: 'inline-block',
                        width: 'var(--spacing-48)',
                        height: 'var(--spacing-48)',
                        backgroundColor: 'var(--icon-primary-subtle)',
                        mask: `url("${DirectorySearchBorderFilledUrl}") no-repeat center`,
                        maskSize: 'contain',
                        WebkitMask: `url("${DirectorySearchBorderFilledUrl}") no-repeat center`,
                        WebkitMaskSize: 'contain',
                      }}
                    />
                    <Typography
                      className="font-style-11"
                      sx={{ color: 'var(--text-primary-soft)', textAlign: 'center' }}
                      data-testid="job-posting-list__empty-state-message"
                    >
                      No job postings found
                    </Typography>
                  </Box>
                }
              />
              <TablePagination
                component="div"
                count={filtered.length}
                page={page}
                onPageChange={(_, p) => setPage(p)}
                rowsPerPage={rowsPerPage}
                onRowsPerPageChange={(e) => setRowsPerPage(parseInt(e.target.value, 10))}
                rowsPerPageOptions={[5, 10, 25, 50]}
                data-testid="job-posting-list__pagination"
              />
            </Box>
          )}
        </Box>
      </EditLayout>

      <JobPostingEditor
        open={editorOpen}
        onClose={() => { setEditorOpen(false); setEditingPosting(null); }}
        onSave={handleSavePosting}
        requisition={requisition}
        existingPosting={editingPosting}
      />

      <JobPostingModal
        open={Boolean(previewPosting)}
        onClose={() => setPreviewPosting(null)}
        onExited={() => setDisplayedPosting(null)}
        requisition={previewRequisition}
        forceHideLink={displayedPosting?.postingStatus === 'Inactive'}
      />
    </Box>
  );
}
