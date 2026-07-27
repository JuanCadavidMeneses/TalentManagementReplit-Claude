import html2pdf from 'html2pdf.js';

// Minimal structural type for export — accepts any Requisition-shaped
// object with the fields we render. Defined locally so this util doesn't
// have to import the page-level interface.
export interface ExportableRequisition {
  requisitionId?: string;
  jobTitle?: string;
  client?: string;
  hiringManager?: string;
  requisitionOwner?: string;
  location?: string;
  status?: string;
  postingStatus?: string;
  requisitionCategory?: string;
  requisitionType?: string;
  numberOfOpenings?: string | number;
  candidates?: string | number;
  hired?: string | number;
  targetHireDate?: string;
  createdAt?: string | Date;
}

interface ExportField {
  label: string;
  get: (req: ExportableRequisition) => string;
}

const EXPORT_FIELDS: ExportField[] = [
  { label: 'Req ID', get: (r) => r.requisitionId ?? '' },
  { label: 'Job Title', get: (r) => r.jobTitle ?? '' },
  { label: 'Client', get: (r) => r.client ?? '' },
  { label: 'Hiring Manager', get: (r) => r.hiringManager ?? '' },
  { label: 'Owner', get: (r) => r.requisitionOwner ?? '' },
  { label: 'Location', get: (r) => r.location ?? '' },
  { label: 'Status', get: (r) => r.status ?? '' },
  { label: 'Posting Status', get: (r) => r.postingStatus ?? 'Not Posted' },
  { label: 'Category', get: (r) => r.requisitionCategory ?? '' },
  { label: 'Type', get: (r) => r.requisitionType ?? '' },
  { label: 'Openings', get: (r) => String(r.numberOfOpenings ?? '') },
  { label: 'Candidates', get: (r) => String(r.candidates ?? '') },
  { label: 'Hired', get: (r) => String(r.hired ?? '') },
  { label: 'Target Hire Date', get: (r) => r.targetHireDate ?? '' },
  {
    label: 'Created',
    get: (r) => {
      if (!r.createdAt) return '';
      const d = new Date(r.createdAt);
      return isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
    },
  },
];

function csvEscape(value: string): string {
  if (value == null) return '';
  const needsQuoting = /[",\r\n]/.test(value);
  const escaped = value.replace(/"/g, '""');
  return needsQuoting ? `"${escaped}"` : escaped;
}

function buildFilename(ext: string): string {
  const ts = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  return `requisitions-tracker-${ts}.${ext}`;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function exportRequisitionsToCSV(requisitions: ExportableRequisition[]): void {
  const header = EXPORT_FIELDS.map((f) => csvEscape(f.label)).join(',');
  const rows = requisitions.map((req) =>
    EXPORT_FIELDS.map((f) => csvEscape(f.get(req))).join(','),
  );
  const csv = [header, ...rows].join('\r\n');
  // Prepend BOM so Excel opens UTF-8 correctly (ph-PH names, peso sign, etc.)
  const blob = new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' });
  triggerDownload(blob, buildFilename('csv'));
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildExportHtml(requisitions: ExportableRequisition[]): string {
  const generatedOn = new Date().toLocaleString();
  const rowsHtml = requisitions
    .map((req) => {
      const cells = EXPORT_FIELDS.map(
        (f) => `<td>${escapeHtml(f.get(req))}</td>`,
      ).join('');
      return `<tr>${cells}</tr>`;
    })
    .join('');
  const headerHtml = EXPORT_FIELDS.map(
    (f) => `<th>${escapeHtml(f.label)}</th>`,
  ).join('');

  return `
    <div style="font-family: var(--font-family); font-size: var(--font-size-5); font-weight: var(--font-weight-regular); line-height: var(--line-height-default); color: var(--text-neutral-main);">
      <div style="display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 12px; border-bottom: var(--stroke-2) solid var(--border-neutral-soft); padding-bottom: 8px;">
        <div>
          <div style="font-size: var(--font-size-7); font-weight: var(--font-weight-bold);">Requisitions Tracker</div>
          <div style="font-size: var(--font-size-4); font-weight: var(--font-weight-regular); color: var(--text-neutral-soft);">Generated ${escapeHtml(generatedOn)}</div>
        </div>
        <div style="font-size: var(--font-size-4); font-weight: var(--font-weight-regular); color: var(--text-neutral-soft);">${requisitions.length} requisition${requisitions.length === 1 ? '' : 's'}</div>
      </div>
      <table style="width: 100%; border-collapse: collapse; font-size: var(--font-size-3);">
        <thead>
          <tr style="background-color: var(--background-neutral-subtle);">${headerHtml}</tr>
        </thead>
        <tbody>${rowsHtml || `<tr><td colspan="${EXPORT_FIELDS.length}" style="text-align: center; padding: 16px; color: var(--text-neutral-soft);">No requisitions to display</td></tr>`}</tbody>
      </table>
      <style>
        table th, table td {
          border: var(--stroke-1) solid var(--border-neutral-soft);
          padding: 4px 6px;
          text-align: left;
          vertical-align: top;
          word-wrap: break-word;
        }
        table th { font-weight: var(--font-weight-semi-bold); }
        table tr { page-break-inside: avoid; }
      </style>
    </div>
  `;
}

export function exportRequisitionsToPDF(requisitions: ExportableRequisition[]): void {
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-10000px';
  container.style.top = '0';
  container.style.width = '270mm';
  container.innerHTML = buildExportHtml(requisitions);
  document.body.appendChild(container);

  const options = {
    margin: [10, 10, 10, 10] as [number, number, number, number],
    filename: buildFilename('pdf'),
    image: { type: 'jpeg' as const, quality: 0.95 },
    html2canvas: { scale: 2, useCORS: true, logging: false },
    jsPDF: {
      unit: 'mm' as const,
      format: 'a4' as const,
      orientation: 'landscape' as const,
    },
    pagebreak: { mode: ['css', 'legacy'] },
  };

  html2pdf()
    .set(options)
    .from(container)
    .save()
    .catch((error: Error) => {
      console.error('Error generating PDF:', error);
      alert('Error generating PDF. Please try again.');
    })
    .finally(() => {
      if (container.parentNode) container.parentNode.removeChild(container);
    });
}
