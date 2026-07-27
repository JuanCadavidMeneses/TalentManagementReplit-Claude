import { useEffect, useMemo, useState } from 'react';
import {
  Box, Typography, Chip, IconButton, Tooltip, Drawer, Tabs, Tab,
  TextField, MenuItem, InputAdornment, Snackbar, Alert, CircularProgress, TablePagination,
} from '@mui/material';
import { IqorModal, IqorPrimaryButton, IqorSecondaryButton, IqorDangerButton, IqorOutlinedDangerButton } from '@/components/iqorDialog';
import { DataTable, type DataTableColumn, type SortOrder } from '@/components/DataTable';
import { FormFieldLabel, formFieldSx, formMultilineFieldSx } from '@/styles/shared';
import SearchBorderFilledUrl from '@/assets/icons/SearchBorderFilled.svg?url';
import FilterBorderFilledUrl from '@/assets/icons/FilterBorderFilled.svg?url';
import CheckBorderFilledUrl from '@/assets/icons/CheckBorderFilled.svg?url';
import CloseBorderFilledUrl from '@/assets/icons/CloseBorderFilled.svg?url';
import CancelBorderFilledUrl from '@/assets/icons/CancelBorderFilled.svg?url';
import EditBorderFilledUrl from '@/assets/icons/EditBorderFilled.svg?url';
import InfoBorderFilledUrl from '@/assets/icons/InfoBorderFilled.svg?url';
import ViewBorderFilledUrl from '@/assets/icons/ViewBorderFilled.svg?url';
import CheckCircleBorderFilledUrl from '@/assets/icons/CheckCircleBorderFilled.svg?url';
import ApprovalBorderFilledUrl from '@/assets/icons/ApprovalBorderFilled.svg?url';
import SearchTeamBorderFilledUrl from '@/assets/icons/SearchTeamBorderFilled.svg?url';
import RefreshBorderFilledUrl from '@/assets/icons/RefreshBorderFilled.svg?url';
import GenerateLetterBorderFilledUrl from '@/assets/icons/GenerateLetterBorderFilled.svg?url';

type ChainState = 'approved' | 'current' | 'pending' | 'rejected' | 'sentback' | 'delegated';

interface ChainStep {
  order: number;
  fullName: string;
  state: ChainState;
  receivedDate?: string;
  actionDate?: string;
  comment?: string;
}

interface CompRow { component: string; amount: string; payout?: string }

interface OfferApproval {
  id: string;
  offerId: string;
  applicantName: string;
  jobTitle: string;
  requestType: 'Offer Approval' | 'Crossboarding';
  template: string | null;
  targetedSalary: string | null;
  currency: string;
  payFrequency: string | null;
  letterPayFrequency: string | null;
  outsideBand: boolean;
  initiated: string | null;
  targetHire: string | null;
  offerCreationDate: string | null;
  offerExpiryDate: string | null;
  isRehire: boolean;
  hiringManager: string | null;
  createdBy: string | null;
  recruiter: string | null;
  requisitionId: string | null;
  location: string | null;
  profitCenter: string | null;
  costCenter: string | null;
  tier: string | null;
  approvalStatus: 'Pending' | 'Approved' | 'Rejected';
  pendingHours: number;
  chain: ChainStep[];
  comp: CompRow[] | null;
}

const OVERDUE_HOURS = 120;

const APPROVER_DIRECTORY = [
  'Liza Cruz', 'Ramon Dela Cruz', 'Grace Lim', 'Victor Tan', 'Paolo Garcia',
  'Karen Uy', 'Michael Chen', 'Diana Soriano', 'Ben Aquino', 'Cathy Robles',
];

function iconMask(url: string, size: string = 'var(--spacing-16)', color: string = 'currentColor') {
  return {
    display: 'inline-block', width: size, height: size, backgroundColor: color,
    mask: `url("${url}") no-repeat center`,
    WebkitMask: `url("${url}") no-repeat center`,
    maskSize: 'contain',
    WebkitMaskSize: 'contain',
    flexShrink: 0,
  } as const;
}

function pendingLabel(hours: number): string {
  const d = Math.floor(hours / 24);
  const h = hours % 24;
  if (d <= 0) return `Pending ${h}h`;
  return `Pending ${d}d ${h}h`;
}

function stepDotSx(state: ChainState) {
  switch (state) {
    case 'approved': return { background: 'var(--background-success-soft)', color: 'var(--text-success-main)', border: 'none' };
    case 'current': return { background: 'var(--background-extended-teal-main)', color: 'var(--text-white)', border: 'none', boxShadow: '0 0 0 3px var(--background-extended-teal-soft)' };
    case 'rejected': return { background: 'var(--background-error-soft)', color: 'var(--text-error-main)', border: 'none' };
    case 'sentback': return { background: 'var(--background-warning-soft)', color: 'var(--text-warning-main)', border: 'none' };
    case 'delegated': return { background: 'var(--background-neutral-soft)', color: 'var(--text-neutral-main)', border: 'none' };
    default: return { background: 'var(--background-paper-main)', color: 'var(--text-neutral-main)', border: 'var(--stroke-1) solid var(--border-neutral-soft)' };
  }
}

function stateLabel(state: ChainState): string {
  switch (state) {
    case 'approved': return 'Approved';
    case 'current': return 'Awaiting decision';
    case 'rejected': return 'Denied';
    case 'sentback': return 'Sent back';
    case 'delegated': return 'Delegated';
    default: return 'Waiting';
  }
}

function stateColor(state: ChainState): string {
  switch (state) {
    case 'approved': return 'var(--text-success-main)';
    case 'current': return 'var(--text-extended-teal-main)';
    case 'rejected': return 'var(--text-error-main)';
    case 'sentback': return 'var(--text-warning-main)';
    default: return 'var(--text-neutral-main)';
  }
}

function StepDot({ step, size = 'var(--spacing-24)', onClick, testId }: { step: ChainStep; size?: string; onClick?: () => void; testId?: string }) {
  const sx = stepDotSx(step.state);
  const tooltip = (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-2)' }}>
      <Typography component="span" className="font-style-8" sx={{ color: 'inherit' }}>
        {`Step ${step.order} · ${step.fullName}`}
      </Typography>
      <Typography component="span" className="font-style-8" sx={{ color: 'inherit' }}>
        {stateLabel(step.state)}
        {step.actionDate ? ` · ${step.actionDate}` : step.receivedDate ? ` · Received ${step.receivedDate}` : ''}
      </Typography>
      {step.comment && (
        <Typography component="span" className="font-style-8" sx={{ color: 'inherit', fontStyle: 'italic' }}>
          “{step.comment}”
        </Typography>
      )}
      {onClick && (
        <Typography component="span" className="font-style-8" sx={{ color: 'inherit', opacity: 0.75 }}>
          Click to view details
        </Typography>
      )}
    </Box>
  );
  return (
    <Tooltip title={tooltip} arrow>
      <Box
        data-testid={testId}
        onClick={onClick}
        sx={{
          width: size, height: size, borderRadius: 'var(--border-radius-pill)',
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          cursor: onClick ? 'pointer' : 'default', flexShrink: 0,
          ...sx,
        }}
      >
        <Typography component="span" className="font-style-7" sx={{ color: 'inherit', lineHeight: 1 }}>{step.order}</Typography>
      </Box>
    </Tooltip>
  );
}

function chainSummary(row: OfferApproval): { kind: 'completed' | 'denied' | 'progress'; text: string } {
  if (row.approvalStatus === 'Approved') return { kind: 'completed', text: 'Completed' };
  const rejectedStep = row.chain.find(s => s.state === 'rejected');
  if (row.approvalStatus === 'Rejected' || rejectedStep) {
    return { kind: 'denied', text: `Denied by ${rejectedStep?.fullName ?? '—'}` };
  }
  const active = row.chain.find(s => s.state === 'current' || s.state === 'sentback');
  if (!active) return { kind: 'progress', text: `— of ${row.chain.length}` };
  const sentBack = active.state === 'sentback' ? ' · Sent back' : '';
  return { kind: 'progress', text: `${active.order} of ${row.chain.length} · ${active.fullName}${sentBack}` };
}

type SortKey = 'applicant' | 'initiated' | 'targetHire' | 'manager' | 'approvals' | 'status';

function parseDate(v: string | null): number {
  if (!v) return 0;
  const t = Date.parse(v);
  return Number.isNaN(t) ? 0 : t;
}

export default function OfferApprovals() {
  const [rows, setRows] = useState<OfferApproval[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [cardFilter, setCardFilter] = useState<'all' | 'Offer Approval' | 'Crossboarding'>('all');
  const [sortKey, setSortKey] = useState<SortKey>('status');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filterType, setFilterType] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterManager, setFilterManager] = useState('All');
  const [filterLocation, setFilterLocation] = useState('All');
  const [appliedFilters, setAppliedFilters] = useState({ type: 'All', status: 'All', manager: 'All', location: 'All' });
  const [drawerRow, setDrawerRow] = useState<OfferApproval | null>(null);
  const [drawerTab, setDrawerTab] = useState(0);
  const [actionModal, setActionModal] = useState<{ kind: 'approve' | 'deny' | 'delegate'; row: OfferApproval; stepOrder?: number } | null>(null);
  const [actionComment, setActionComment] = useState('');
  const [delegateTo, setDelegateTo] = useState('');
  const [approveStep, setApproveStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({ open: false, message: '', severity: 'success' });

  const loadRows = async () => {
    try {
      const res = await fetch('/api/offer-approvals');
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      setRows(await res.json());
    } catch (err) {
      console.error('Failed to load offer approvals:', err);
      setSnackbar({ open: true, message: 'Failed to load offer approvals', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadRows(); }, []);

  const filtered = useMemo(() => {
    let out = rows;
    if (cardFilter !== 'all') out = out.filter(r => r.requestType === cardFilter);
    if (appliedFilters.type !== 'All') out = out.filter(r => r.requestType === appliedFilters.type);
    if (appliedFilters.status !== 'All') out = out.filter(r => r.approvalStatus === appliedFilters.status);
    if (appliedFilters.manager !== 'All') out = out.filter(r => r.hiringManager === appliedFilters.manager);
    if (appliedFilters.location !== 'All') out = out.filter(r => r.location === appliedFilters.location);
    const q = search.trim().toLowerCase();
    if (q) {
      out = out.filter(r =>
        r.applicantName.toLowerCase().includes(q) ||
        r.jobTitle.toLowerCase().includes(q) ||
        r.offerId.toLowerCase().includes(q) ||
        r.chain.some(s => s.fullName.toLowerCase().includes(q)),
      );
    }
    const dir = sortDir === 'asc' ? 1 : -1;
    return [...out].sort((a, b) => {
      switch (sortKey) {
        case 'applicant': return dir * a.applicantName.localeCompare(b.applicantName);
        case 'initiated': return dir * (parseDate(a.initiated) - parseDate(b.initiated));
        case 'targetHire': return dir * (parseDate(a.targetHire) - parseDate(b.targetHire));
        case 'manager': return dir * String(a.hiringManager ?? '').localeCompare(String(b.hiringManager ?? ''));
        case 'approvals': {
          const prog = (r: OfferApproval) => r.chain.filter(s => s.state === 'approved').length / Math.max(1, r.chain.length);
          return dir * (prog(a) - prog(b));
        }
        default: return dir * (a.pendingHours - b.pendingHours);
      }
    });
  }, [rows, cardFilter, appliedFilters, search, sortKey, sortDir]);

  const pageRows = filtered.slice(page * rowsPerPage, (page + 1) * rowsPerPage);
  const pageCount = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
  useEffect(() => { if (page >= pageCount) setPage(pageCount - 1); }, [pageCount, page]);

  const pendingRows = rows.filter(r => r.approvalStatus === 'Pending');
  const overdueCount = pendingRows.filter(r => r.pendingHours > OVERDUE_HOURS).length;
  const offerCount = pendingRows.filter(r => r.requestType === 'Offer Approval').length;
  const crossCount = pendingRows.filter(r => r.requestType === 'Crossboarding').length;
  const offerOverdueCount = pendingRows.filter(r => r.requestType === 'Offer Approval' && r.pendingHours > OVERDUE_HOURS).length;
  const crossOverdueCount = pendingRows.filter(r => r.requestType === 'Crossboarding' && r.pendingHours > OVERDUE_HOURS).length;

  const hasActiveFilters = Object.values(appliedFilters).some(v => v !== 'All');

  const managers = useMemo(() => Array.from(new Set(rows.map(r => r.hiringManager).filter(Boolean))) as string[], [rows]);
  const locations = useMemo(() => Array.from(new Set(rows.map(r => r.location).filter(Boolean))) as string[], [rows]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortKey(key); setSortDir('asc'); }
  };

  const closeActionModal = () => {
    setActionModal(null);
    setActionComment('');
    setDelegateTo('');
    setApproveStep(0);
  };

  const submitAction = async () => {
    if (!actionModal) return;
    setSaving(true);
    try {
      const { kind, row, stepOrder } = actionModal;
      const body: Record<string, unknown> = { comment: actionComment };
      if (kind === 'delegate') {
        body.newApprover = delegateTo;
        if (stepOrder !== undefined) body.stepOrder = stepOrder;
      }
      const res = await fetch(`/api/offer-approvals/${row.id}/${kind === 'delegate' ? 'delegate' : kind}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Action failed');
      setRows(prev => prev.map(r => (r.id === data.id ? data : r)));
      if (drawerRow?.id === data.id) setDrawerRow(data);
      const msg = kind === 'approve'
        ? `Offer for ${row.applicantName} approved. Moved to next step.`
        : kind === 'deny'
          ? `Offer for ${row.applicantName} denied.`
          : `Approver changed to ${delegateTo}.`;
      setSnackbar({ open: true, message: msg, severity: 'success' });
      closeActionModal();
    } catch (err) {
      setSnackbar({ open: true, message: err instanceof Error ? err.message : 'Action failed', severity: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const statCards = [
    {
      key: 'all' as const, label: 'Total', count: pendingRows.length, icon: ApprovalBorderFilledUrl, overdue: 0,
      unselected: { bg: 'var(--background-info-subtle)', iconBg: 'var(--background-primary-main)', iconColor: 'var(--icon-softer)', text: 'var(--text-primary-main)' },
      selected: { bg: 'var(--background-primary-main)', iconBg: 'var(--background-paper-main)', iconColor: 'var(--icon-primary-main)', text: 'var(--text-softer)' },
    },
    {
      key: 'Offer Approval' as const, label: 'Offer approval', count: offerCount, icon: CheckCircleBorderFilledUrl, overdue: offerOverdueCount,
      unselected: { bg: 'var(--background-extended-teal-subtle)', iconBg: 'var(--background-extended-teal-main)', iconColor: 'var(--icon-softer)', text: 'var(--text-extended-teal-main)' },
      selected: { bg: 'var(--background-extended-teal-main)', iconBg: 'var(--background-paper-main)', iconColor: 'var(--icon-extended-teal-main)', text: 'var(--text-softer)' },
    },
    {
      key: 'Crossboarding' as const, label: 'Crossboarding', count: crossCount, icon: SearchTeamBorderFilledUrl, overdue: crossOverdueCount,
      unselected: { bg: 'var(--background-extended-violet-subtle)', iconBg: 'var(--background-extended-violet-main)', iconColor: 'var(--icon-softer)', text: 'var(--text-extended-violet-main)' },
      selected: { bg: 'var(--background-extended-violet-main)', iconBg: 'var(--background-paper-main)', iconColor: 'var(--icon-extended-violet-main)', text: 'var(--text-softer)' },
    },
  ];

  const renderStepper = (row: OfferApproval) => {
    const summary = chainSummary(row);
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)', minWidth: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
          {row.chain.map((step, i) => (
            <Box key={step.order} sx={{ display: 'flex', alignItems: 'center' }}>
              {i > 0 && <Box sx={{ width: 'var(--spacing-12)', height: 'var(--stroke-2)', background: 'var(--border-neutral-soft)' }} />}
              <StepDot
                step={step}
                testId={`offer-approvals__step-${row.id}-${step.order}`}
                onClick={
                  (row.approvalStatus === 'Pending' && (step.state === 'current' || step.state === 'pending' || step.state === 'sentback')) ||
                  (row.approvalStatus === 'Rejected' && step.state === 'rejected')
                    ? () => setActionModal({ kind: 'delegate', row, stepOrder: step.order })
                    : () => { setDrawerRow(row); setDrawerTab(1); }
                }
              />
            </Box>
          ))}
        </Box>
        {summary.kind === 'completed' ? (
          <Chip data-testid={`offer-approvals__summary-chip-${row.id}`} label="Completed" size="small" className="font-style-8" sx={{
            height: 'var(--spacing-24)', background: 'var(--background-success-soft)', color: 'var(--text-success-main)',
            borderRadius: 'var(--border-radius-pill)', whiteSpace: 'nowrap',
          }} />
        ) : (
          <Typography className="font-style-7" sx={{ color: summary.kind === 'denied' ? 'var(--text-error-main)' : 'var(--text-neutral-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {summary.text}
          </Typography>
        )}
      </Box>
    );
  };

  const handleTableSort = (columnId: string, order: SortOrder) => {
    setSortKey(columnId as SortKey);
    setSortDir(order);
  };

  const tableColumns: DataTableColumn<OfferApproval>[] = [
    {
      id: 'applicant',
      label: 'Applicant',
      sortable: true,
      render: (row, idx) => {
        const chipBg = row.requestType === 'Crossboarding'
          ? 'var(--background-extended-violet-soft)'
          : 'var(--background-extended-teal-soft)';
        const chipColor = row.requestType === 'Crossboarding'
          ? 'var(--text-extended-violet-main)'
          : 'var(--text-extended-teal-main)';
        return (
          <Box>
            <Typography
              data-testid={`offer-approvals__applicant-${idx}`}
              className="font-style-11"
              onClick={() => { setDrawerRow(row); setDrawerTab(0); }}
              sx={{ color: 'var(--text-primary-main)', cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
            >
              {row.applicantName}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)', mt: 'var(--spacing-2)' }}>
              <Chip label={row.requestType} size="small" className="font-style-8" sx={{ height: 'var(--spacing-20)', background: chipBg, color: chipColor, borderRadius: 'var(--border-radius-pill)' }} />
              <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '160px' }}>{row.jobTitle}</Typography>
            </Box>
          </Box>
        );
      },
    },
    {
      id: 'initiated',
      label: 'Initiated',
      sortable: true,
      render: (row) => (
        <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', whiteSpace: 'nowrap' }}>
          {row.initiated ? new Date(row.initiated).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' }) : '—'}
        </Typography>
      ),
    },
    {
      id: 'targetHire',
      label: 'Target hire',
      sortable: true,
      render: (row) => (
        <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', whiteSpace: 'nowrap' }}>
          {row.targetHire ? new Date(row.targetHire).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' }) : '—'}
        </Typography>
      ),
    },
    {
      id: 'manager',
      label: 'Hiring manager',
      sortable: true,
      render: (row) => (
        <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)', whiteSpace: 'nowrap' }}>{row.hiringManager ?? '—'}</Typography>
      ),
    },
    {
      id: 'approvals',
      label: 'Approvals',
      sortable: true,
      render: (row) => renderStepper(row),
    },
    {
      id: 'status',
      label: 'Status',
      sortable: true,
      render: (row) => {
        const overdue = row.approvalStatus === 'Pending' && row.pendingHours > OVERDUE_HOURS;
        const chipSx = row.approvalStatus === 'Approved'
          ? { background: 'var(--background-success-soft)', color: 'var(--text-success-main)' }
          : row.approvalStatus === 'Rejected'
          ? { background: 'var(--background-error-soft)', color: 'var(--text-error-main)' }
          : overdue
          ? { background: 'var(--background-error-soft)', color: 'var(--text-error-main)' }
          : { background: 'var(--background-warning-soft)', color: 'var(--text-warning-main)' };
        const chipLabel = row.approvalStatus === 'Pending'
          ? `${pendingLabel(row.pendingHours)}${overdue ? ' · Overdue' : ''}`
          : row.approvalStatus;
        return (
          <Chip
            data-testid={`offer-approvals__status-chip-${row.id}`}
            label={chipLabel}
            size="small"
            className="font-style-8"
            sx={{ height: 'var(--spacing-24)', borderRadius: 'var(--border-radius-pill)', whiteSpace: 'nowrap', ...chipSx }}
          />
        );
      },
    },
    {
      id: 'actions',
      label: 'Actions',
      sortable: false,
      width: '120px',
      align: 'left',
      render: (row, idx) => {
        const actionable = row.approvalStatus === 'Pending' || row.approvalStatus === 'Rejected';
        const canDelegate = actionable && row.chain.some(s => s.state === 'current' || s.state === 'sentback');
        return (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
            {actionable ? (
              <>
                <Tooltip title="Approve" arrow>
                  <IconButton data-testid={`offer-approvals__approve-btn-${idx}`} size="small"
                    onClick={() => setActionModal({ kind: 'approve', row })}
                    sx={{ padding: 'var(--spacing-4)', '&:hover': { backgroundColor: 'var(--icon-success-subtle)' } }}>
                    <Box component="span" sx={iconMask(CheckCircleBorderFilledUrl, 'var(--spacing-20)', 'var(--icon-success-main)')} />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Deny" arrow>
                  <IconButton data-testid={`offer-approvals__deny-btn-${idx}`} size="small"
                    onClick={() => setActionModal({ kind: 'deny', row })}
                    sx={{ padding: 'var(--spacing-4)', '&:hover': { backgroundColor: 'var(--icon-error-subtle)' } }}>
                    <Box component="span" sx={iconMask(CancelBorderFilledUrl, 'var(--spacing-20)', 'var(--icon-error-main)')} />
                  </IconButton>
                </Tooltip>
                {canDelegate && (
                  <Tooltip title="Change approver" arrow>
                    <IconButton data-testid={`offer-approvals__delegate-btn-${idx}`} size="small"
                      onClick={() => setActionModal({ kind: 'delegate', row })}
                      sx={{ padding: 'var(--spacing-4)', '&:hover': { backgroundColor: 'var(--action-primary-hovered)' } }}>
                      <Box component="span" sx={iconMask(EditBorderFilledUrl, 'var(--spacing-20)', 'var(--icon-primary-main)')} />
                    </IconButton>
                  </Tooltip>
                )}
              </>
            ) : (
              <Tooltip title="View details" arrow>
                <IconButton data-testid={`offer-approvals__view-btn-${idx}`} size="small"
                  onClick={() => { setDrawerRow(row); setDrawerTab(0); }}
                  sx={{ padding: 'var(--spacing-4)', '&:hover': { backgroundColor: 'var(--action-primary-hovered)' } }}>
                  <Box component="span" sx={iconMask(ViewBorderFilledUrl, 'var(--spacing-20)', 'var(--icon-primary-main)')} />
                </IconButton>
              </Tooltip>
            )}
          </Box>
        );
      },
    },
  ];

  const compColumns: DataTableColumn<CompRow>[] = [
    { id: 'component', label: 'Component', render: (c) => <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)' }}>{c.component}</Typography> },
    { id: 'amount', label: 'Amount', render: (c) => <Typography className="font-style-9" sx={{ color: 'var(--text-primary-main)' }}>{c.amount}</Typography> },
    { id: 'payout', label: 'Payout', render: (c) => <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)' }}>{c.payout ?? '—'}</Typography> },
  ];

  const currency = (v: string | null, cur: string) => {
    if (!v) return '—';
    const n = Number(v);
    if (Number.isNaN(n)) return v;
    return `${cur} ${n.toLocaleString()}`;
  };

  const summaryField = (label: string, value: React.ReactNode) => (
    <Box key={label}>
      <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>{label}</Typography>
      <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)' }}>{value ?? '—'}</Typography>
    </Box>
  );

  return (
    <Box data-testid="offer-approvals__root" sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-16)', height: '100%', overflow: 'hidden' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)', flexWrap: 'wrap' }}>
        <Typography className="font-style-16" sx={{ color: 'var(--text-primary-main)', lineHeight: 1.167 }}>Approvals dashboard</Typography>
        <Typography className="font-style-9" sx={{ color: 'var(--text-primary-soft)' }}>Offer template: Salaried / Non agent</Typography>
      </Box>

      {/* Stat cards */}
      <Box data-testid="offer-approvals__stat-cards" sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--spacing-12)' }}>
        {statCards.map(card => {
          const isSelected = card.key !== 'all' && cardFilter === card.key;
          const tokens = isSelected ? card.selected : card.unselected;
          return (
            <Box
              key={card.key}
              data-testid={`offer-approvals__stat-card-${card.key === 'all' ? 'total' : card.key.toLowerCase().replace(/\s+/g, '-')}`}
              onClick={() => { setCardFilter(prev => (prev === card.key ? 'all' : card.key)); setPage(0); }}
              sx={{
                flex: 1, position: 'relative',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--spacing-12)',
                px: 'var(--spacing-24)', py: 'var(--spacing-16)',
                backgroundColor: tokens.bg, borderRadius: 'var(--border-radius-12)',
                cursor: 'pointer', transition: 'all 0.2s ease-in-out',
                '&:hover': { opacity: 0.85 },
              }}
            >
              {card.overdue > 0 && (
                <Tooltip title="Overdue" placement="top" arrow>
                  <Box
                    data-testid={`offer-approvals__overdue-badge-${card.key.toLowerCase().replace(/\s+/g, '-')}`}
                    className="font-style-8"
                    sx={{
                      position: 'absolute', top: 'var(--spacing-8)', right: 'var(--spacing-8)',
                      minWidth: 'var(--spacing-20)', height: 'var(--spacing-20)',
                      px: 'var(--spacing-4)',
                      backgroundColor: 'var(--background-error-soft)',
                      color: 'var(--text-error-main)',
                      borderRadius: 'var(--border-radius-pill)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      lineHeight: 1,
                    }}
                  >
                    {card.overdue}
                  </Box>
                </Tooltip>
              )}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)', minWidth: 0 }}>
                <Box sx={{ width: 'var(--spacing-40)', height: 'var(--spacing-40)', borderRadius: 'var(--border-radius-pill)', backgroundColor: tokens.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Box component="span" sx={iconMask(card.icon, 'var(--spacing-20)', tokens.iconColor)} />
                </Box>
                <Box className="font-style-12" sx={{ color: tokens.text }}>{card.label}</Box>
              </Box>
              <Box className="font-style-16" sx={{ color: tokens.text, flexShrink: 0 }}>{card.count}</Box>
            </Box>
          );
        })}
      </Box>

      {/* Toolbar */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--spacing-12)' }}>
        <TextField
          data-testid="offer-approvals__search-input"
          placeholder="Search by Approvals Details"
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(0); }}
          size="small"
          slotProps={{
            input: {
              className: 'font-style-9',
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
        <IqorSecondaryButton
          data-testid="offer-approvals__filters-button"
          startIcon={<Box component="span" sx={iconMask(FilterBorderFilledUrl, 'var(--spacing-16)')} />}
          onClick={() => {
            setFilterType(appliedFilters.type); setFilterStatus(appliedFilters.status);
            setFilterManager(appliedFilters.manager); setFilterLocation(appliedFilters.location);
            setFiltersOpen(true);
          }}
          sx={{ position: 'relative' }}
        >
          Filters
          {hasActiveFilters && (
            <Box data-testid="offer-approvals__filters-active-dot" sx={{ position: 'absolute', top: 'var(--spacing-6)', right: 'var(--spacing-6)', width: 'var(--spacing-8)', height: 'var(--spacing-8)', borderRadius: 'var(--border-radius-pill)', background: 'var(--background-error-main)' }} />
          )}
        </IqorSecondaryButton>
      </Box>

      {/* Table */}
      <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {loading ? (
          <Box data-testid="offer-approvals__loading" sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1, p: 'var(--spacing-48)' }}>
            <CircularProgress size={28} />
          </Box>
        ) : (
          <Box sx={{ flex: '0 1 auto', minHeight: 0, maxHeight: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <DataTable
              testId="offer-approvals__table"
              columns={tableColumns}
              data={pageRows}
              getRowId={(row) => row.id}
              getRowTestId={(_, idx) => `offer-approvals__row-${idx}`}
              sortable
              sortBy={sortKey}
              sortOrder={sortDir}
              onSort={handleTableSort}
              stickyHeader
              emptyMessage="No approval requests match the current filters."
              containerSx={{
                flex: '0 1 auto',
                minHeight: 0,
                maxHeight: '100%',
                overflowY: 'auto',
                overflowX: 'auto',
                borderBottomLeftRadius: 0,
                borderBottomRightRadius: 0,
              }}
              headerCellSx={{ whiteSpace: 'nowrap' }}
            />
          </Box>
        )}
        {!loading && (
          <TablePagination
            component="div"
            className="font-style-9"
            data-testid="offer-approvals__pagination"
            count={filtered.length}
            page={page}
            onPageChange={(_, newPage) => setPage(newPage)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
            rowsPerPageOptions={[10, 25, 50]}
            slotProps={{
              toolbar: { className: 'font-style-9' },
              selectLabel: { className: 'font-style-9' },
              displayedRows: { className: 'font-style-9' },
              select: { className: 'font-style-9' },
              menuItem: { className: 'font-style-9' },
            }}
            sx={{
              flexShrink: 0,
              backgroundColor: 'var(--background-paper-main)',
              border: 'var(--stroke-1) solid var(--border-primary-subtle)',
              borderTop: 'none',
              borderBottomLeftRadius: 'var(--border-radius-12)',
              borderBottomRightRadius: 'var(--border-radius-12)',
              '& .MuiTablePagination-toolbar': { minHeight: 'var(--spacing-44)' },
              '& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows, & .MuiTablePagination-select, & .MuiTablePagination-actions, & .MuiInputBase-root, & .MuiTablePagination-menuItem': {
                color: 'var(--text-neutral-main)',
              },
            }}
          />
        )}
      </Box>

      {/* Detail drawer */}
      <Drawer
        anchor="right"
        open={!!drawerRow}
        onClose={() => setDrawerRow(null)}
        data-testid="offer-approvals__drawer"
        sx={{ zIndex: 1400 }}
        PaperProps={{ sx: { width: 'min(820px, 68vw)', p: 0 } }}
      >
        {drawerRow && (
          <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <Box sx={{ p: 'var(--spacing-24)', borderBottom: 'var(--stroke-1) solid var(--border-neutral-soft)' }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--spacing-8)' }}>
                <Box>
                  <Typography className="font-style-16" sx={{ color: 'var(--text-primary-main)' }}>{drawerRow.applicantName}</Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)', mt: 'var(--spacing-4)' }}>
                    <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)' }}>{drawerRow.jobTitle}</Typography>
                    <Chip label={drawerRow.requestType} size="small" className="font-style-8" sx={{
                      height: 'var(--spacing-20)',
                      background: drawerRow.requestType === 'Crossboarding' ? 'var(--background-extended-violet-soft)' : 'var(--background-extended-teal-soft)',
                      color: drawerRow.requestType === 'Crossboarding' ? 'var(--text-extended-violet-main)' : 'var(--text-extended-teal-main)',
                      borderRadius: 'var(--border-radius-pill)',
                    }} />
                  </Box>
                </Box>
                <IconButton data-testid="offer-approvals__drawer-close" onClick={() => setDrawerRow(null)} size="small">
                  <Box component="span" sx={iconMask(CloseBorderFilledUrl, 'var(--spacing-18)')} />
                </IconButton>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 'var(--spacing-8)' }}>
                <IqorPrimaryButton data-testid="offer-approvals__view-offer-letter" size="small"
                  onClick={() => setSnackbar({ open: true, message: 'Offer letter preview is not available in this demo', severity: 'success' })}
                  startIcon={<Box component="span" sx={iconMask(GenerateLetterBorderFilledUrl, 'var(--spacing-16)', 'var(--icon-white)')} />}
                  sx={{ height: 'var(--spacing-36)', px: 'var(--spacing-12)', background: 'var(--background-success-main)', '&:hover': { background: 'var(--background-success-main)' } }}>
                  View offer letter
                </IqorPrimaryButton>
              </Box>
              {/* One-line timeline */}
              <Box data-testid="offer-approvals__drawer-timeline" sx={{ display: 'flex', alignItems: 'center', mt: 'var(--spacing-12)' }}>
                {drawerRow.chain.map((step, i) => (
                  <Box key={step.order} sx={{ display: 'flex', alignItems: 'center', flex: i < drawerRow.chain.length - 1 ? 1 : '0 0 auto', minWidth: 0 }}>
                    <StepDot step={step} />
                    <Box sx={{ ml: 'var(--spacing-8)', minWidth: 0 }}>
                      <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)', whiteSpace: 'nowrap' }}>{step.fullName}</Typography>
                      <Typography className="font-style-5" sx={{ color: stateColor(step.state), whiteSpace: 'nowrap' }}>{stateLabel(step.state)}</Typography>
                    </Box>
                    {i < drawerRow.chain.length - 1 && (
                      <Box sx={{ flex: 1, height: 'var(--stroke-2)', background: 'var(--border-neutral-soft)', mx: 'var(--spacing-8)', minWidth: 'var(--spacing-12)' }} />
                    )}
                  </Box>
                ))}
              </Box>
              <Tabs value={drawerTab} onChange={(_, v) => setDrawerTab(v)} sx={{ mt: 'var(--spacing-12)', minHeight: 'var(--spacing-36)' }}
                data-testid="offer-approvals__drawer-tabs">
                <Tab data-testid="offer-approvals__drawer-tab-summary" label="Summary" className="font-style-9" sx={{ minHeight: 'var(--spacing-36)', textTransform: 'none' }} />
                <Tab data-testid="offer-approvals__drawer-tab-approvers" label="Approvers" className="font-style-9" sx={{ minHeight: 'var(--spacing-36)', textTransform: 'none' }} />
              </Tabs>
            </Box>
            <Box sx={{ flex: 1, overflow: 'auto', p: 'var(--spacing-24)' }}>
              {drawerTab === 0 ? (
                <Box data-testid="offer-approvals__drawer-summary" sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-20)' }}>
                  <Box>
                    <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-8)' }}>
                      Requisition details {drawerRow.requisitionId ? `(${drawerRow.requisitionId})` : ''}
                    </Typography>
                    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--spacing-12)' }}>
                      {summaryField('Job title', drawerRow.jobTitle)}
                      {summaryField('Hiring manager', drawerRow.hiringManager)}
                      {summaryField('Work location', drawerRow.location)}
                      {summaryField('Profit center', drawerRow.profitCenter)}
                      {summaryField('Cost center', drawerRow.costCenter)}
                      {summaryField('Tier level', drawerRow.tier)}
                    </Box>
                  </Box>
                  <Box>
                    <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-8)' }}>Offer details</Typography>
                    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--spacing-12)' }}>
                      {summaryField('Offer creation date', drawerRow.offerCreationDate)}
                      {summaryField('Targeted salary', currency(drawerRow.targetedSalary, drawerRow.currency))}
                      {summaryField('Payroll pay frequency', drawerRow.payFrequency)}
                      {summaryField('Letter pay frequency', drawerRow.letterPayFrequency)}
                      {summaryField('Target hire date', drawerRow.targetHire)}
                      {summaryField('Offer expiry date', drawerRow.offerExpiryDate)}
                      {summaryField('Requisition ID', drawerRow.requisitionId)}
                      {summaryField('Request type', drawerRow.requestType)}
                      {summaryField('Rehire', drawerRow.isRehire ? 'Yes' : 'No')}
                    </Box>
                  </Box>
                  <Box>
                    <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)', mb: 'var(--spacing-8)' }}>Compensation components</Typography>
                    <DataTable
                      testId="offer-approvals__comp-table"
                      columns={compColumns}
                      data={drawerRow.comp ?? []}
                      getRowId={(c) => c.component}
                      rowSx={{ '&:nth-of-type(even)': { background: 'var(--background-paper-subtle)' } }}
                      bodyCellSx={{ padding: 'var(--spacing-8)' }}
                      headerCellSx={{ padding: 'var(--spacing-8)', color: 'var(--text-neutral-main)' }}
                    />
                  </Box>
                </Box>
              ) : (
                <Box data-testid="offer-approvals__drawer-approvers" sx={{ display: 'flex', flexDirection: 'column' }}>
                  {drawerRow.chain.map((step, i) => {
                    const isLast = i === drawerRow.chain.length - 1;
                    const isActionable = drawerRow.approvalStatus === 'Pending' && (step.state === 'current' || step.state === 'sentback');
                    return (
                      <Box key={step.order} sx={{ display: 'flex', gap: 'var(--spacing-12)' }}>
                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                          <StepDot step={step} />
                          {!isLast && <Box sx={{ width: 'var(--stroke-2)', flex: 1, background: 'var(--border-neutral-soft)', my: 'var(--spacing-4)' }} />}
                        </Box>
                        <Box sx={{ flex: 1, pb: isLast ? 0 : 'var(--spacing-20)' }}>
                          <Typography className="font-style-10" sx={{ color: 'var(--text-primary-main)' }}>{step.fullName}</Typography>
                          <Typography className="font-style-7" sx={{ color: stateColor(step.state) }}>{stateLabel(step.state)}</Typography>
                          <Typography className="font-style-7" sx={{ color: 'var(--text-disabled)', mt: 'var(--spacing-2)' }}>
                            {step.receivedDate ? `Received ${step.receivedDate}` : ''}{step.actionDate ? ` · Decided ${step.actionDate}` : ''}
                          </Typography>
                          {step.comment && (
                            <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', mt: 'var(--spacing-4)', borderLeft: 'var(--stroke-2) solid var(--border-neutral-soft)', pl: 'var(--spacing-8)' }}>
                              {step.comment}
                            </Typography>
                          )}
                          {isActionable && (
                            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--spacing-8)', mt: 'var(--spacing-8)' }}>
                              <IqorOutlinedDangerButton data-testid="offer-approvals__drawer-deny-btn" size="small" onClick={() => setActionModal({ kind: 'deny', row: drawerRow })}>
                                Deny
                              </IqorOutlinedDangerButton>
                              <IqorPrimaryButton data-testid="offer-approvals__drawer-approve-btn" size="small" onClick={() => setActionModal({ kind: 'approve', row: drawerRow })}>
                                Approve
                              </IqorPrimaryButton>
                            </Box>
                          )}
                        </Box>
                      </Box>
                    );
                  })}
                </Box>
              )}
            </Box>
          </Box>
        )}
      </Drawer>

      {/* Filters modal */}
      <IqorModal open={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filters" maxWidth="sm"
        data-testid="offer-approvals__filters-modal"
        actions={
          <>
            <IqorSecondaryButton data-testid="offer-approvals__filters-reset" onClick={() => { setFilterType('All'); setFilterStatus('All'); setFilterManager('All'); setFilterLocation('All'); }}>
              Reset
            </IqorSecondaryButton>
            <IqorPrimaryButton data-testid="offer-approvals__filters-apply" onClick={() => {
              setAppliedFilters({ type: filterType, status: filterStatus, manager: filterManager, location: filterLocation });
              setPage(0); setFiltersOpen(false);
            }}>
              Apply filters
            </IqorPrimaryButton>
          </>
        }>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 'var(--spacing-12)', pt: 'var(--spacing-4)' }}>
          <Box>
            <FormFieldLabel text="Request type" />
            <TextField data-testid="offer-approvals__filter-type" select fullWidth size="small" value={filterType} onChange={e => setFilterType(e.target.value)} sx={formFieldSx} inputProps={{ className: 'font-style-9' }}>
              {['All', 'Offer Approval', 'Crossboarding'].map(v => <MenuItem key={v} value={v}>{v}</MenuItem>)}
            </TextField>
          </Box>
          <Box>
            <FormFieldLabel text="Status" />
            <TextField data-testid="offer-approvals__filter-status" select fullWidth size="small" value={filterStatus} onChange={e => setFilterStatus(e.target.value)} sx={formFieldSx} inputProps={{ className: 'font-style-9' }}>
              {['All', 'Pending', 'Approved', 'Rejected'].map(v => <MenuItem key={v} value={v}>{v}</MenuItem>)}
            </TextField>
          </Box>
          <Box>
            <FormFieldLabel text="Hiring manager" />
            <TextField data-testid="offer-approvals__filter-manager" select fullWidth size="small" value={filterManager} onChange={e => setFilterManager(e.target.value)} sx={formFieldSx} inputProps={{ className: 'font-style-9' }}>
              {['All', ...managers].map(v => <MenuItem key={v} value={v}>{v}</MenuItem>)}
            </TextField>
          </Box>
          <Box>
            <FormFieldLabel text="Location" />
            <TextField data-testid="offer-approvals__filter-location" select fullWidth size="small" value={filterLocation} onChange={e => setFilterLocation(e.target.value)} sx={formFieldSx} inputProps={{ className: 'font-style-9' }}>
              {['All', ...locations].map(v => <MenuItem key={v} value={v}>{v}</MenuItem>)}
            </TextField>
          </Box>
        </Box>
      </IqorModal>

      {/* Approve modal (2 steps) */}
      <IqorModal open={actionModal?.kind === 'approve'} onClose={closeActionModal} title={approveStep === 0 ? 'Approve offer' : 'Confirm approval'} maxWidth="sm"
        data-testid="offer-approvals__approve-modal"
        actions={
          approveStep === 0 ? (
            <>
              <IqorSecondaryButton data-testid="offer-approvals__approve-cancel" onClick={closeActionModal}>Cancel</IqorSecondaryButton>
              <IqorPrimaryButton data-testid="offer-approvals__approve-continue" onClick={() => setApproveStep(1)}>Continue</IqorPrimaryButton>
            </>
          ) : (
            <>
              <IqorSecondaryButton data-testid="offer-approvals__approve-back" onClick={() => setApproveStep(0)} disabled={saving}>Back</IqorSecondaryButton>
              <IqorPrimaryButton data-testid="offer-approvals__approve-confirm" onClick={submitAction} disabled={saving}>
                {saving ? 'Approving…' : 'Approve'}
              </IqorPrimaryButton>
            </>
          )
        }>
        {approveStep === 0 ? (
          <Box>
            <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-12)' }}>
              You are approving the offer for <b>{actionModal?.row.applicantName}</b> ({actionModal?.row.jobTitle}). The request will move to the next approver in the chain.
            </Typography>
            <FormFieldLabel text="Comment (optional)" />
            <TextField
              data-testid="offer-approvals__approve-comment"
              fullWidth multiline rows={3} size="small"
              value={actionComment}
              onChange={e => setActionComment(e.target.value.slice(0, 288))}
              helperText={`${actionComment.length}/288`}
              sx={formMultilineFieldSx}
              inputProps={{ className: 'font-style-9' }}
            />
          </Box>
        ) : (
          <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)' }}>
            Confirm approval of the offer for <b>{actionModal?.row.applicantName}</b>. This action cannot be undone.
          </Typography>
        )}
      </IqorModal>

      {/* Deny modal */}
      <IqorModal open={actionModal?.kind === 'deny'} onClose={closeActionModal} title="Deny offer" maxWidth="sm"
        data-testid="offer-approvals__deny-modal"
        actions={
          <>
            <IqorSecondaryButton data-testid="offer-approvals__deny-cancel" onClick={closeActionModal} disabled={saving}>Cancel</IqorSecondaryButton>
            <IqorDangerButton data-testid="offer-approvals__deny-confirm" onClick={submitAction} disabled={saving || !actionComment.trim()}>
              {saving ? 'Denying…' : 'Deny offer'}
            </IqorDangerButton>
          </>
        }>
        <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-12)' }}>
          You are denying the offer for <b>{actionModal?.row.applicantName}</b>. A reason is required.
        </Typography>
        <FormFieldLabel text="Reason" />
        <TextField
          data-testid="offer-approvals__deny-comment"
          fullWidth multiline rows={3} size="small"
          value={actionComment}
          onChange={e => setActionComment(e.target.value.slice(0, 288))}
          helperText={`${actionComment.length}/288`}
          sx={formMultilineFieldSx}
          inputProps={{ className: 'font-style-9' }}
        />
      </IqorModal>

      {/* Delegate modal */}
      <IqorModal open={actionModal?.kind === 'delegate'} onClose={closeActionModal} title="Change approver" maxWidth="sm"
        data-testid="offer-approvals__delegate-modal"
        actions={
          <>
            <IqorSecondaryButton data-testid="offer-approvals__delegate-cancel" onClick={closeActionModal} disabled={saving}>Cancel</IqorSecondaryButton>
            <IqorPrimaryButton data-testid="offer-approvals__delegate-confirm" onClick={submitAction} disabled={saving || !delegateTo}>
              {saving ? 'Saving…' : 'Change approver'}
            </IqorPrimaryButton>
          </>
        }>
        <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-12)' }}>
          Select a replacement approver for <b>{actionModal?.row.applicantName}</b>'s request.
        </Typography>
        <FormFieldLabel text="New approver" />
        <TextField
          data-testid="offer-approvals__delegate-approver"
          select fullWidth size="small"
          value={delegateTo}
          onChange={e => setDelegateTo(e.target.value)}
          sx={{ ...formFieldSx, mb: 'var(--spacing-12)' }}
          inputProps={{ className: 'font-style-9' }}
        >
          {APPROVER_DIRECTORY
            .filter(name => !actionModal?.row.chain.some(s => s.fullName === name) && name !== actionModal?.row.createdBy)
            .map(name => <MenuItem key={name} value={name}>{name}</MenuItem>)}
        </TextField>
        <FormFieldLabel text="Reason (optional)" />
        <TextField
          data-testid="offer-approvals__delegate-comment"
          fullWidth multiline rows={2} size="small"
          value={actionComment}
          onChange={e => setActionComment(e.target.value.slice(0, 288))}
          sx={formMultilineFieldSx}
          inputProps={{ className: 'font-style-9' }}
        />
      </IqorModal>

      <Snackbar
        data-testid="offer-approvals__snackbar"
        open={snackbar.open}
        autoHideDuration={3500}
        onClose={() => setSnackbar(s => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert severity={snackbar.severity} sx={{ borderRadius: 'var(--border-radius-8)' }}>{snackbar.message}</Alert>
      </Snackbar>
    </Box>
  );
}
