import html2pdf from 'html2pdf.js';

// Minimal structural type for export — accepts any Candidate-shaped
// object with the fields we render. Defined locally so this util doesn't
// have to import the page-level interface.
export interface ExportableCandidate {
  email?: string;
  phone?: string;
  fullName?: string;
  candidateId?: string;
  requisitionId?: string;
  applicationId?: string;
  applicationDate?: string;
  requisitionOwner?: string;
  hiringManager?: string;
  client?: string;
  workLocation?: string;
  targetHireDate?: string;
  status?: string;
  subStatus?: string;
  documentStatus?: string;
}

interface ExportField {
  label: string;
  get: (c: ExportableCandidate) => string;
}

const EXPORT_FIELDS: ExportField[] = [
  { label: 'Full Name', get: (c) => c.fullName ?? '' },
  { label: 'Candidate ID', get: (c) => c.candidateId ?? '' },
  { label: 'Email', get: (c) => c.email ?? '' },
  { label: 'Phone', get: (c) => c.phone ?? '' },
  { label: 'Requisition ID', get: (c) => c.requisitionId ?? '' },
  { label: 'Application ID', get: (c) => c.applicationId ?? '' },
  { label: 'App Date', get: (c) => c.applicationDate ?? '' },
  { label: 'Req Owner', get: (c) => c.requisitionOwner ?? '' },
  { label: 'Hiring Manager', get: (c) => c.hiringManager ?? '' },
  { label: 'Client', get: (c) => c.client ?? '' },
  { label: 'Work Location', get: (c) => c.workLocation ?? '' },
  { label: 'Target Hire Date', get: (c) => c.targetHireDate ?? '' },
  { label: 'Status', get: (c) => c.status ?? '' },
  { label: 'Sub Status', get: (c) => c.subStatus ?? '' },
  { label: 'Document Status', get: (c) => c.documentStatus ?? '' },
];

function csvEscape(value: string): string {
  if (value == null) return '';
  const needsQuoting = /[",\r\n]/.test(value);
  const escaped = value.replace(/"/g, '""');
  return needsQuoting ? `"${escaped}"` : escaped;
}

function buildFilename(ext: string): string {
  const ts = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  return `talent-pipeline-${ts}.${ext}`;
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

export function exportCandidatesToCSV(candidates: ExportableCandidate[]): void {
  const header = EXPORT_FIELDS.map((f) => csvEscape(f.label)).join(',');
  const rows = candidates.map((c) =>
    EXPORT_FIELDS.map((f) => csvEscape(f.get(c))).join(','),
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

function buildExportHtml(candidates: ExportableCandidate[]): string {
  const generatedOn = new Date().toLocaleString();
  const rowsHtml = candidates
    .map((c) => {
      const cells = EXPORT_FIELDS.map(
        (f) => `<td>${escapeHtml(f.get(c))}</td>`,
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
          <div style="font-size: var(--font-size-7); font-weight: var(--font-weight-bold);">Talent Pipeline</div>
          <div style="font-size: var(--font-size-4); font-weight: var(--font-weight-regular); color: var(--text-neutral-soft);">Generated ${escapeHtml(generatedOn)}</div>
        </div>
        <div style="font-size: var(--font-size-4); font-weight: var(--font-weight-regular); color: var(--text-neutral-soft);">${candidates.length} candidate${candidates.length === 1 ? '' : 's'}</div>
      </div>
      <table style="width: 100%; border-collapse: collapse; font-size: var(--font-size-3);">
        <thead>
          <tr style="background-color: var(--background-neutral-subtle);">${headerHtml}</tr>
        </thead>
        <tbody>${rowsHtml || `<tr><td colspan="${EXPORT_FIELDS.length}" style="text-align: center; padding: 16px; color: var(--text-neutral-soft);">No candidates to display</td></tr>`}</tbody>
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

export function exportCandidatesToPDF(candidates: ExportableCandidate[]): void {
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-10000px';
  container.style.top = '0';
  container.style.width = '270mm';
  container.innerHTML = buildExportHtml(candidates);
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
