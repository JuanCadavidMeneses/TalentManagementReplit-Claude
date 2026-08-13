import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Box,
  Typography,
  Chip,
  IconButton,
  Tooltip,
  Snackbar,
  Alert,
  Collapse,
} from '@mui/material';
import { IqorPrimaryButton, IqorSecondaryButton } from '@/components/iqorDialog';
import type { Candidate } from '../../../types/candidate';
import { ALL_DOCUMENTS, PRESCREENING_DOCUMENTS } from '../../../types/candidate';
import AttachFileBorderFilledUrl from '@/assets/icons/AttachFileBorderFilled.svg?url';
import CancelBorderFilledUrl from '@/assets/icons/CancelBorderFilled.svg?url';
import CheckCircleBorderFilledUrl from '@/assets/icons/CheckCircleBorderFilled.svg?url';
import CopyBorderFilledUrl from '@/assets/icons/CopyBorderFilled.svg?url';
import DownloadBorderFilledUrl from '@/assets/icons/DownloadBorderFilled.svg?url';
import RefreshBorderFilledUrl from '@/assets/icons/RefreshBorderFilled.svg?url';
import StarBorderFilledUrl from '@/assets/icons/StarBorderFilled.svg?url';
import UploadBorderFilledUrl from '@/assets/icons/UploadBorderFilled.svg?url';
import UserSecurityBorderFilledUrl from '@/assets/icons/UserSecurityBorderFilled.svg?url';
import ViewBorderFilledUrl from '@/assets/icons/ViewBorderFilled.svg?url';

// ---------------------------------------------------------------------------
// Types mirroring the server-side candidate_documents row + metadata.ai
// ---------------------------------------------------------------------------

export interface AiExtractedField {
  key: string;
  label: string;
  value: string;
  profileField?: string;
}

export interface AiAnalysisResult {
  detectedType: string;
  matchesRequirement: boolean;
  confidence: number;
  issues: string[];
  extractedFields: AiExtractedField[];
  summary: string;
  source: 'openai' | 'simulated';
  analyzedAt: string;
}

export interface ApiCandidateDocument {
  id: string;
  candidateId: string;
  documentType: string;
  fileName: string;
  filePath?: string | null;
  status: string; // Pending | Uploaded | Validated | Rejected
  verificationStatus?: string | null; // unverified | verified
  uploadedAt?: string;
  mandatory: boolean;
  category?: string | null;
  metadata?: { ai?: AiAnalysisResult; reviewNotes?: string } | null;
}

/** Display status: manual verification (violet) trumps the AI/pipeline status. */
export const displayStatusOf = (doc: ApiCandidateDocument): string =>
  doc.verificationStatus === 'verified' ? 'Verified' : doc.status;

export interface DocSummaryRow {
  id: string;
  name: string;
  mandatory: boolean;
  status: string;
  fileName: string;
  uploadedDate: string;
}

interface CandidateDocumentsAIProps {
  candidate: Candidate;
  /** 'full' = detail-view layout (larger header buttons); 'panel' = compact split panel */
  variant?: 'full' | 'panel';
  /** Called whenever documents load/change so parents can mirror counts. */
  onDocsChange?: (docs: DocSummaryRow[]) => void;
}

const iconMask = (url: string, size = 'var(--spacing-16)', color = 'currentColor') => ({
  display: 'inline-block',
  width: size,
  height: size,
  minWidth: size,
  minHeight: size,
  flexShrink: 0,
  backgroundColor: color,
  mask: `url("${url}") no-repeat center / contain`,
  WebkitMask: `url("${url}") no-repeat center / contain`,
});

const aiGradient = 'linear-gradient(135deg, var(--background-extended-blue-main) 0%, var(--background-extended-red-main) 100%)';
const aiGradientHover = 'linear-gradient(135deg, var(--background-extended-blue-hard) 0%, var(--background-extended-red-hard) 100%)';

const statusChipStyle: Record<string, { bg: string; text: string; dot: string }> = {
  Uploaded:  { bg: 'var(--background-info-subtle)',             text: 'var(--text-secondary-main)',        dot: 'var(--background-secondary-main)' },
  Validated: { bg: 'var(--background-warning-subtle)',          text: 'var(--text-warning-main)',          dot: 'var(--background-warning-main)' },
  Rejected:  { bg: 'var(--background-error-subtle)',            text: 'var(--text-error-main)',            dot: 'var(--background-error-main)' },
  Verified:  { bg: 'var(--background-extended-violet-subtle)',  text: 'var(--text-extended-violet-main)',  dot: 'var(--background-extended-violet-main)' },
  Pending:   { bg: 'var(--background-neutral-soft)',            text: 'var(--text-neutral-main)',          dot: 'var(--background-neutral-main)' },
};

const PROFILE_FIELD_LABELS: Record<string, string> = {
  nationalId: 'National ID',
  sssNumber: 'SSS Number',
  tinNumber: 'TIN Number',
  philhealthNumber: 'PhilHealth Number',
  pagibigNumber: 'Pag-IBIG Number',
};

const fmtDate = (iso?: string): string => {
  if (!iso) return '';
  const d = new Date(iso);
  return isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const fmtDateTime = (iso?: string): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
};

const fileFormatOf = (fileName?: string): string => {
  if (!fileName || !fileName.includes('.')) return '—';
  return fileName.split('.').pop()!.toUpperCase();
};

export function CandidateDocumentsAI({ candidate, variant = 'full', onDocsChange }: CandidateDocumentsAIProps) {
  const [docs, setDocs] = useState<ApiCandidateDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [analyzingIds, setAnalyzingIds] = useState<Set<string>>(new Set());
  const [aiVerifyingAll, setAiVerifyingAll] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [appliedFields, setAppliedFields] = useState<Set<string>>(new Set());
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' | 'info' }>({ open: false, message: '', severity: 'success' });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pendingUploadRef = useRef<{ documentType: string; documentId?: string; mandatory: boolean } | null>(null);

  const notify = (message: string, severity: 'success' | 'error' | 'info' = 'success') =>
    setSnackbar({ open: true, message, severity });

  const emitDocsChange = useCallback((list: ApiCandidateDocument[]) => {
    onDocsChange?.(
      list.map((d) => ({
        id: d.id,
        name: d.documentType,
        mandatory: !!d.mandatory,
        status: displayStatusOf(d),
        fileName: d.fileName || '',
        uploadedDate: fmtDate(d.uploadedAt),
      })),
    );
  }, [onDocsChange]);

  const applyDocs = useCallback((list: ApiCandidateDocument[]) => {
    const general = list.filter((d) => d.category !== 'preonboarding');
    setDocs(general);
    emitDocsChange(general);
  }, [emitDocsChange]);

  const fetchDocs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/candidates/${candidate.id}/documents`);
      if (res.ok) applyDocs(await res.json());
    } catch (err) {
      console.error('Failed to load candidate documents:', err);
    } finally {
      setLoading(false);
    }
  }, [candidate.id, applyDocs]);

  useEffect(() => {
    setExpandedIds(new Set());
    setAppliedFields(new Set());
    fetchDocs();
  }, [fetchDocs]);

  const docsRef = useRef<ApiCandidateDocument[]>([]);
  docsRef.current = docs;

  const patchDocInState = (updated: ApiCandidateDocument) => {
    const prev = docsRef.current;
    const next = prev.some((d) => d.id === updated.id)
      ? prev.map((d) => (d.id === updated.id ? updated : d))
      : [...prev, updated];
    setDocs(next);
    emitDocsChange(next);
  };

  // ----- Requirement rows: canonical list entries with no DB doc yet -------
  const requirementList =
    candidate.status === 'Prescreening' || candidate.status === 'Preoffer Docs'
      ? PRESCREENING_DOCUMENTS
      : ALL_DOCUMENTS;
  const missingRequirements = requirementList.filter(
    (r) => !docs.some((d) => d.documentType === r.name),
  );

  // ----- Stats --------------------------------------------------------------
  const statusOf = displayStatusOf;
  const counts = {
    uploaded: docs.filter((d) => statusOf(d) === 'Uploaded').length,
    validated: docs.filter((d) => statusOf(d) === 'Validated').length,
    rejected: docs.filter((d) => statusOf(d) === 'Rejected').length,
    verified: docs.filter((d) => statusOf(d) === 'Verified').length,
    pending: docs.filter((d) => statusOf(d) === 'Pending').length + missingRequirements.length,
  };
  const totalCount = docs.length + missingRequirements.length;

  // ----- Actions --------------------------------------------------------------

  const analyzeDoc = async (docId: string) => {
    setAnalyzingIds((prev) => new Set(prev).add(docId));
    try {
      const res = await fetch(`/api/candidates/${candidate.id}/documents/${docId}/analyze`, { method: 'POST' });
      if (!res.ok) throw new Error('analyze failed');
      const updated: ApiCandidateDocument = await res.json();
      patchDocInState(updated);
      setExpandedIds((prev) => new Set(prev).add(docId));
      const ai = updated.metadata?.ai;
      notify(
        ai?.matchesRequirement
          ? `AI validated "${updated.documentType}" (${ai.confidence}% confidence)`
          : `AI rejected "${updated.documentType}"`,
        ai?.matchesRequirement ? 'success' : 'error',
      );
    } catch (err) {
      console.error('AI analysis failed:', err);
      notify('AI analysis failed. Please try again.', 'error');
    } finally {
      setAnalyzingIds((prev) => {
        const next = new Set(prev);
        next.delete(docId);
        return next;
      });
    }
  };

  const handleAiVerifyAll = async () => {
    const targets = docs.filter((d) => d.status === 'Uploaded' && d.verificationStatus !== 'verified');
    if (targets.length === 0) return;
    setAiVerifyingAll(true);
    for (const doc of targets) {
      // eslint-disable-next-line no-await-in-loop
      await analyzeDoc(doc.id);
    }
    setAiVerifyingAll(false);
  };

  const startUpload = (documentType: string, mandatory: boolean, documentId?: string) => {
    pendingUploadRef.current = { documentType, mandatory, documentId };
    fileInputRef.current?.click();
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const pending = pendingUploadRef.current;
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (!file || !pending) return;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('documentType', pending.documentType);
    formData.append('mandatory', String(pending.mandatory));
    if (pending.documentId) formData.append('documentId', pending.documentId);
    try {
      const res = await fetch(`/api/candidates/${candidate.id}/documents/upload`, {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Upload failed');
      }
      const doc: ApiCandidateDocument = await res.json();
      patchDocInState(doc);
      notify(`Uploaded ${file.name} — running AI analysis…`, 'info');
      await analyzeDoc(doc.id);
    } catch (err) {
      console.error('Document upload failed:', err);
      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
    }
  };

  const setDocStatus = async (
    docId: string,
    patch: { status?: string; verificationStatus?: string },
    message: string,
  ) => {
    try {
      const res = await fetch(`/api/candidates/${candidate.id}/documents/${docId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error('status update failed');
      patchDocInState(await res.json());
      notify(message);
    } catch (err) {
      console.error('Failed to update document status:', err);
      notify('Failed to update document status', 'error');
    }
  };

  const handleCopyValue = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      notify(`${label} copied to clipboard`);
    } catch {
      notify(`Failed to copy ${label.toLowerCase()}`, 'error');
    }
  };

  const handleApplyToProfile = async (doc: ApiCandidateDocument, field: AiExtractedField) => {
    if (!field.profileField) return;
    try {
      const res = await fetch(`/api/candidates/${candidate.id}/documents/${doc.id}/apply-to-profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileFields: [field.profileField] }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Apply failed');
      }
      setAppliedFields((prev) => new Set(prev).add(`${doc.id}:${field.profileField}`));
      notify(`Applied ${PROFILE_FIELD_LABELS[field.profileField] || field.label} to candidate profile`);
    } catch (err) {
      console.error('Apply to profile failed:', err);
      notify(err instanceof Error ? err.message : 'Failed to apply to profile', 'error');
    }
  };

  const handleDownloadAll = () => {
    const uploaded = docs.filter((d) => d.fileName && d.status !== 'Pending');
    if (uploaded.length === 0) {
      notify('No uploaded documents to download', 'info');
      return;
    }
    window.open(`/api/candidates/${candidate.id}/documents/download-all`, '_blank');
  };

  const toggleExpanded = (docId: string) =>
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(docId)) next.delete(docId);
      else next.add(docId);
      return next;
    });

  const pendingAiCount = docs.filter((d) => d.status === 'Uploaded' && d.verificationStatus !== 'verified').length;

  return (
    <Box data-testid="candidate-documents-ai">
      <input ref={fileInputRef} type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" hidden onChange={handleFileSelected} />

      {/* Header row */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-12)', flexWrap: 'wrap', gap: 'var(--spacing-8)' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)' }}>
          <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)' }}>Document List</Typography>
          {(() => {
            const pendingCount = docs.filter((d) => statusOf(d) === 'Pending' || !d.fileName).length + missingRequirements.length;
            const errorCount = docs.filter((d) => statusOf(d) === 'Rejected').length;
            return (
              <>
                {pendingCount > 0 && (
                  <Chip data-testid="candidate-documents-ai__pending-chip" size="small" className="font-style-8"
                    label={`${pendingCount} Pending${pendingCount === 1 ? '' : 's'}`}
                    sx={{ height: 'var(--spacing-24)', borderRadius: 'var(--border-radius-pill)', backgroundColor: 'var(--background-warning-subtle)', color: 'var(--text-extended-yellow-main)', border: 'var(--stroke-1) solid var(--background-warning-main)' }} />
                )}
                {errorCount > 0 && (
                  <Chip data-testid="candidate-documents-ai__error-chip" size="small" className="font-style-8"
                    label={`${errorCount} Error${errorCount === 1 ? '' : 's'}`}
                    sx={{ height: 'var(--spacing-24)', borderRadius: 'var(--border-radius-pill)', backgroundColor: 'var(--background-error-subtle)', color: 'var(--text-error-main)', border: 'var(--stroke-1) solid var(--background-error-main)' }} />
                )}
              </>
            );
          })()}
        </Box>
        <Box sx={{ display: 'flex', gap: 'var(--spacing-8)' }}>
          <IqorSecondaryButton
            size="small"
            data-testid="candidate-documents-ai__download-all-button"
            startIcon={<Box component="span" sx={iconMask(DownloadBorderFilledUrl, 'var(--spacing-16)', 'var(--background-primary-main)')} />}
            onClick={handleDownloadAll}
            sx={{ height: 'var(--spacing-28)', px: 'var(--spacing-14)', border: 'var(--stroke-1) solid var(--border-primary-main)', color: 'var(--text-primary-main)', '&:hover': { borderColor: 'var(--text-primary-hard)', backgroundColor: 'var(--background-primary-subtle)' } }}
          >
            Download All (ZIP)
          </IqorSecondaryButton>
          {/* canonical-button-exception: AI gradient CTA */}
          <IqorPrimaryButton
            size="small"
            data-testid="candidate-documents-ai__ai-verify-all-button"
            onClick={handleAiVerifyAll}
            disabled={aiVerifyingAll || pendingAiCount === 0}
            startIcon={
              aiVerifyingAll ? (
                <Box sx={{ width: 'var(--spacing-16)', height: 'var(--spacing-16)', border: 'var(--stroke-2) solid rgba(from var(--text-softer) r g b / 0.3)', borderTopColor: 'var(--background-paper-main)', borderRadius: 'var(--border-radius-pill)', animation: 'spin 0.8s linear infinite', '@keyframes spin': { to: { transform: 'rotate(360deg)' } } }} />
              ) : (
                <Box component="span" sx={iconMask(StarBorderFilledUrl, 'var(--spacing-16)', 'var(--background-paper-main)')} />
              )
            }
            sx={{
              height: 'var(--spacing-28)',
              px: 'var(--spacing-14)',
              background: aiGradient,
              '&:hover': { background: aiGradientHover },
              '&:disabled': { background: 'var(--action-disabled)', color: 'var(--text-neutral-main)' },
            }}
          >
            {aiVerifyingAll ? 'AI Analyzing…' : `AI Verify All (${pendingAiCount})`}
          </IqorPrimaryButton>
        </Box>
      </Box>

      {/* Document rows */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-12)' }}>
        {loading && docs.length === 0 && (
          <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)', padding: 'var(--spacing-8)' }}>
            Loading documents…
          </Typography>
        )}
        {docs.map((doc) => {
          const isAnalyzing = analyzingIds.has(doc.id);
          const status = statusOf(doc);
          const sc = statusChipStyle[status] || statusChipStyle.Pending;
          const ai = doc.metadata?.ai;
          const expanded = expandedIds.has(doc.id);
          const isAiRejected = status === 'Rejected' && ai && !ai.matchesRequirement;
          return (
            <Box key={doc.id}
              data-testid={`candidate-documents-ai__row-${doc.id}`}
              sx={{
                borderRadius: 'var(--border-radius-12)',
                border: `var(--stroke-1) solid ${isAnalyzing ? 'var(--text-warning-soft)' : 'var(--border-neutral-soft)'}`,
                backgroundColor: 'var(--background-paper-main)',
                overflow: 'hidden',
                display: 'flex', flexDirection: 'column',
                transition: 'all 0.3s ease',
              }}
            >
              {/* Card header bar */}
              <Box sx={{
                display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)',
                px: 'var(--spacing-16)', py: 'var(--spacing-8)', minHeight: 'var(--spacing-44)',
                backgroundColor: isAnalyzing ? 'var(--background-warning-subtle)' : 'var(--background-neutral-subtle)',
              }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-6)', flex: 1, minWidth: 0 }}>
                  <Typography className="font-style-12" sx={{ color: 'var(--text-primary-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {doc.mandatory && <Box component="span" sx={{ color: 'var(--text-error-main)', mr: 'var(--spacing-2)' }}>*</Box>}
                    {doc.documentType}
                  </Typography>
                  {!doc.mandatory && (
                    <Chip className="font-style-8" label="Optional"
                      sx={{ backgroundColor: 'var(--background-neutral-soft)', color: 'var(--text-neutral-hard)', height: 'var(--spacing-24)', borderRadius: 'var(--border-radius-pill)' }} />
                  )}
                </Box>

                {/* Header actions */}
                <Box sx={{ display: 'flex', gap: 'var(--spacing-4)' }}>
                  {status === 'Pending' || !doc.fileName ? (
                    <Tooltip arrow title="Upload file">
                      <IconButton size="small"
                        data-testid={`candidate-documents-ai__upload-button-${doc.id}`}
                        onClick={() => startUpload(doc.documentType, !!doc.mandatory, doc.id)}
                        sx={{ width: 'var(--spacing-28)', height: 'var(--spacing-28)', color: 'var(--text-primary-main)', '&:hover': { backgroundColor: 'var(--background-neutral-soft)' } }}>
                        <Box component="span" sx={iconMask(UploadBorderFilledUrl, 'var(--spacing-16)')} />
                      </IconButton>
                    </Tooltip>
                  ) : (
                    <>
                      <Tooltip arrow title="Open file">
                        <IconButton size="small"
                          data-testid={`candidate-documents-ai__open-button-${doc.id}`}
                          onClick={() => window.open(`/api/candidates/${candidate.id}/documents/${doc.id}/download`, '_blank')}
                          sx={{ width: 'var(--spacing-28)', height: 'var(--spacing-28)', color: 'var(--text-primary-main)', '&:hover': { backgroundColor: 'var(--background-neutral-soft)' } }}>
                          <Box component="span" sx={iconMask(ViewBorderFilledUrl, 'var(--spacing-16)')} />
                        </IconButton>
                      </Tooltip>
                      {status === 'Uploaded' && (
                        <Tooltip arrow title="Run AI Validation">
                          <span>
                            <IconButton size="small"
                              data-testid={`candidate-documents-ai__analyze-button-${doc.id}`}
                              onClick={() => analyzeDoc(doc.id)}
                              disabled={isAnalyzing || aiVerifyingAll}
                              sx={{ width: 'var(--spacing-28)', height: 'var(--spacing-28)', background: aiGradient, color: 'var(--text-softer)', '&:hover': { background: aiGradientHover }, '&:disabled': { background: 'var(--text-neutral-soft)', color: 'var(--text-neutral-main)' } }}>
                              <Box component="span" sx={iconMask(StarBorderFilledUrl, 'var(--spacing-14)')} />
                            </IconButton>
                          </span>
                        </Tooltip>
                      )}
                      {(status === 'Validated' || status === 'Uploaded') && (
                        <Tooltip arrow title="Manual Verification">
                          <IconButton size="small"
                            data-testid={`candidate-documents-ai__verify-button-${doc.id}`}
                            onClick={() => setDocStatus(doc.id, { verificationStatus: 'verified' }, `"${doc.documentType}" marked as Verified`)}
                            sx={{ width: 'var(--spacing-28)', height: 'var(--spacing-28)', color: 'var(--text-extended-violet-main)', '&:hover': { backgroundColor: 'var(--background-extended-violet-soft)' } }}>
                            <Box component="span" sx={iconMask(UserSecurityBorderFilledUrl, 'var(--spacing-16)')} />
                          </IconButton>
                        </Tooltip>
                      )}
                      {(status === 'Validated' || status === 'Uploaded') && (
                        <Tooltip arrow title="Reject file">
                          <IconButton size="small"
                            data-testid={`candidate-documents-ai__reject-button-${doc.id}`}
                            onClick={() => setDocStatus(doc.id, { status: 'Rejected', verificationStatus: 'unverified' }, `"${doc.documentType}" rejected`)}
                            sx={{ width: 'var(--spacing-28)', height: 'var(--spacing-28)', color: 'var(--icon-error-main)', '&:hover': { backgroundColor: 'var(--background-error-subtle)' } }}>
                            <Box component="span" sx={iconMask(CancelBorderFilledUrl, 'var(--spacing-16)')} />
                          </IconButton>
                        </Tooltip>
                      )}
                      {status === 'Rejected' && (
                        <Tooltip arrow title="Override AI — restore to Uploaded">
                          <IconButton size="small"
                            data-testid={`candidate-documents-ai__restore-button-${doc.id}`}
                            onClick={() => setDocStatus(doc.id, { status: 'Uploaded', verificationStatus: 'unverified' }, `"${doc.documentType}" restored to Uploaded`)}
                            sx={{ width: 'var(--spacing-28)', height: 'var(--spacing-28)', color: 'var(--icon-warning-main)', '&:hover': { backgroundColor: 'var(--background-warning-subtle)' } }}>
                            <Box component="span" sx={iconMask(RefreshBorderFilledUrl, 'var(--spacing-16)')} />
                          </IconButton>
                        </Tooltip>
                      )}
                      {status === 'Verified' && (
                        <Tooltip arrow title="Revert manual verification">
                          <IconButton size="small"
                            data-testid={`candidate-documents-ai__unverify-button-${doc.id}`}
                            onClick={() => setDocStatus(doc.id, { verificationStatus: 'unverified' }, `"${doc.documentType}" verification reverted`)}
                            sx={{ width: 'var(--spacing-28)', height: 'var(--spacing-28)', color: 'var(--icon-warning-main)', '&:hover': { backgroundColor: 'var(--background-warning-subtle)' } }}>
                            <Box component="span" sx={iconMask(RefreshBorderFilledUrl, 'var(--spacing-16)')} />
                          </IconButton>
                        </Tooltip>
                      )}
                      <Tooltip arrow title="Replace file">
                        <IconButton size="small"
                          data-testid={`candidate-documents-ai__replace-button-${doc.id}`}
                          onClick={() => startUpload(doc.documentType, !!doc.mandatory, doc.id)}
                          sx={{ width: 'var(--spacing-28)', height: 'var(--spacing-28)', color: 'var(--text-primary-main)', '&:hover': { backgroundColor: 'var(--background-neutral-soft)' } }}>
                          <Box component="span" sx={iconMask(UploadBorderFilledUrl, 'var(--spacing-16)')} />
                        </IconButton>
                      </Tooltip>
                      <Tooltip arrow title="Download file">
                        <IconButton size="small"
                          data-testid={`candidate-documents-ai__download-button-${doc.id}`}
                          onClick={() => window.open(`/api/candidates/${candidate.id}/documents/${doc.id}/download`, '_blank')}
                          sx={{ width: 'var(--spacing-28)', height: 'var(--spacing-28)', color: 'var(--text-primary-main)', '&:hover': { backgroundColor: 'var(--background-neutral-soft)' } }}>
                          <Box component="span" sx={iconMask(DownloadBorderFilledUrl, 'var(--spacing-16)')} />
                        </IconButton>
                      </Tooltip>
                    </>
                  )}
                </Box>
              </Box>

              {/* Card body */}
              <Box sx={{ p: 'var(--spacing-16)', display: 'flex', flexDirection: 'column', gap: 'var(--spacing-12)' }}>
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--spacing-12) var(--spacing-24)' }}>
                  <Box>
                    <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-2)' }}>File Name</Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
                      {doc.fileName && <Box component="span" sx={iconMask(AttachFileBorderFilledUrl, 'var(--spacing-14)', 'var(--text-neutral-main)')} />}
                      <Typography className="font-style-10" sx={{ color: doc.fileName ? 'var(--text-primary-main)' : 'var(--text-disabled)', wordBreak: 'break-all' }}>
                        {doc.fileName || 'Not uploaded'}
                      </Typography>
                    </Box>
                  </Box>
                  <Box>
                    <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-2)' }}>File Format</Typography>
                    <Typography className="font-style-10" sx={{ color: doc.fileName ? 'var(--text-primary-main)' : 'var(--text-disabled)' }}>
                      {fileFormatOf(doc.fileName)}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-2)' }}>Uploaded</Typography>
                    <Typography className="font-style-10" sx={{ color: doc.uploadedAt ? 'var(--text-primary-main)' : 'var(--text-disabled)' }}>
                      {fmtDateTime(doc.uploadedAt) || '—'}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-2)' }}>Status</Typography>
                    {isAnalyzing ? (
                      <Chip className="font-style-8" label="AI Analyzing…"
                        data-testid={`candidate-documents-ai__badge-analyzing-${doc.id}`}
                        icon={<Box sx={{ width: 'var(--spacing-12)', height: 'var(--spacing-12)', border: 'var(--stroke-2) solid rgba(from var(--text-softer) r g b / 0.4)', borderTopColor: 'var(--text-softer)', borderRadius: 'var(--border-radius-pill)', animation: 'spin 0.8s linear infinite', '@keyframes spin': { to: { transform: 'rotate(360deg)' } }, marginLeft: 'var(--spacing-4)' }} />}
                        sx={{ background: aiGradient, color: 'var(--text-softer)', height: 'var(--spacing-24)', animation: 'pulse 1.5s infinite', '@keyframes pulse': { '0%, 100%': { opacity: 1 }, '50%': { opacity: 0.7 } } }} />
                    ) : (
                      <Tooltip
                        title={isAiRejected && ai ? (
                          <Box>
                            {ai.issues.map((iss, i) => (
                              <Typography key={i} className="font-style-5" sx={{ color: 'inherit' }}>• {iss}</Typography>
                            ))}
                          </Box>
                        ) : ''}
                        arrow
                      >
                        <Chip className="font-style-8"
                          data-testid={`candidate-documents-ai__badge-${doc.id}`}
                          label={status}
                          onClick={ai ? () => toggleExpanded(doc.id) : undefined}
                          sx={{ backgroundColor: sc.bg, color: sc.text, height: 'var(--spacing-24)', border: `var(--stroke-1) solid ${sc.dot}`, borderRadius: 'var(--border-radius-pill)', cursor: ai ? 'pointer' : 'default' }} />
                      </Tooltip>
                    )}
                  </Box>
                  <Box>
                    <Typography className="font-style-9" sx={{ color: 'var(--text-neutral-main)', mb: 'var(--spacing-2)' }}>Verification Process</Typography>
                    <Typography className="font-style-10" sx={{
                      color: doc.verificationStatus === 'verified' ? 'var(--text-extended-violet-main)'
                        : ai ? (ai.matchesRequirement ? 'var(--text-success-main)' : 'var(--text-error-main)')
                        : 'var(--text-disabled)',
                    }}>
                      {doc.verificationStatus === 'verified' ? 'Manually Verified'
                        : ai ? `AI ${ai.matchesRequirement ? 'Validated' : 'Rejected'} · ${ai.confidence}%${ai.source === 'simulated' ? ' · Simulated' : ''}`
                        : 'Pending review'}
                    </Typography>
                  </Box>
                </Box>

              {/* AI details: issues + extracted data */}
              {ai && (
                <Collapse in={expanded}>
                  <Box sx={{
                    padding: 'var(--spacing-4) var(--spacing-8)',
                    backgroundColor: ai.matchesRequirement ? 'var(--background-success-subtle)' : 'var(--background-error-subtle)',
                    borderRadius: 'var(--border-radius-4)',
                    border: `var(--stroke-1) solid ${ai.matchesRequirement ? 'var(--border-success-soft)' : 'var(--border-error-soft)'}`,
                  }}
                    data-testid={`candidate-documents-ai__details-${doc.id}`}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)', flexWrap: 'wrap' }}>
                      <Typography className="font-style-6" sx={{ color: ai.matchesRequirement ? 'var(--text-success-hard)' : 'var(--text-error-hard)' }}>
                        AI Analysis — {ai.detectedType}
                      </Typography>
                      <Typography className="font-style-5" sx={{ color: 'var(--text-neutral-main)' }}>
                        {fmtDate(ai.analyzedAt)}{ai.source === 'simulated' ? ' • Simulated (no API key)' : ''}
                      </Typography>
                      <Typography className="font-style-6" sx={{ color: ai.matchesRequirement ? 'var(--text-success-hard)' : 'var(--text-error-hard)', marginLeft: 'auto' }}>
                        Confidence: {ai.confidence}%
                      </Typography>
                    </Box>
                    {ai.summary && (
                      <Typography className="font-style-5" sx={{ color: 'var(--text-primary-main)', marginTop: 'var(--spacing-2)' }}>{ai.summary}</Typography>
                    )}
                    {ai.issues.length > 0 && (
                      <Box sx={{ marginTop: 'var(--spacing-2)' }}>
                        {ai.issues.map((iss, i) => (
                          <Typography key={i} className="font-style-5" sx={{ color: 'var(--text-error-hard)' }}>✗ {iss}</Typography>
                        ))}
                      </Box>
                    )}
                    {ai.extractedFields.length > 0 && (
                      <Box sx={{ marginTop: 'var(--spacing-4)' }} data-testid={`candidate-documents-ai__extracted-${doc.id}`}>
                        <Typography className="font-style-6" sx={{ color: 'var(--text-primary-main)', marginBottom: 'var(--spacing-2)' }}>
                          AI Extracted Data
                        </Typography>
                        <Box sx={{ display: 'grid', gridTemplateColumns: variant === 'panel' ? '1fr' : '1fr 1fr', gap: 'var(--spacing-2)' }}>
                          {ai.extractedFields.map((field, i) => {
                            const appliedKey = `${doc.id}:${field.profileField}`;
                            const applied = field.profileField ? appliedFields.has(appliedKey) : false;
                            return (
                              <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)', padding: 'var(--spacing-2) var(--spacing-4)', backgroundColor: 'var(--background-paper-main)', borderRadius: 'var(--border-radius-4)', border: 'var(--stroke-1) solid var(--border-neutral-soft)' }}>
                                <Box sx={{ flex: 1, minWidth: 0 }}>
                                  <Typography className="font-style-5" sx={{ color: 'var(--text-neutral-main)' }}>{field.label}</Typography>
                                  <Typography className="font-style-8" sx={{ color: 'var(--text-primary-main)', wordBreak: 'break-all' }}>{field.value}</Typography>
                                </Box>
                                <Tooltip arrow title={`Copy ${field.label}`}>
                                  <IconButton size="small"
                                    data-testid={`candidate-documents-ai__copy-${doc.id}-${field.key}`}
                                    onClick={() => handleCopyValue(field.value, field.label)}
                                    sx={{ width: 'var(--spacing-24)', height: 'var(--spacing-24)', color: 'var(--text-primary-main)' }}>
                                    <Box component="span" sx={iconMask(CopyBorderFilledUrl, 'var(--spacing-14)')} />
                                  </IconButton>
                                </Tooltip>
                                {field.profileField && (
                                  applied ? (
                                    <Chip className="font-style-5" label="Applied ✓"
                                      sx={{ height: 'var(--spacing-20)', backgroundColor: 'var(--background-success-soft)', color: 'var(--text-success-hard)' }} />
                                  ) : (
                                    <Tooltip arrow title={`Apply to profile (${PROFILE_FIELD_LABELS[field.profileField] || field.profileField})`}>
                                      <IconButton size="small"
                                        data-testid={`candidate-documents-ai__apply-${doc.id}-${field.profileField}`}
                                        onClick={() => handleApplyToProfile(doc, field)}
                                        sx={{ width: 'var(--spacing-24)', height: 'var(--spacing-24)', color: 'var(--icon-success-main)' }}>
                                        <Box component="span" sx={iconMask(CheckCircleBorderFilledUrl, 'var(--spacing-14)')} />
                                      </IconButton>
                                    </Tooltip>
                                  )
                                )}
                              </Box>
                            );
                          })}
                        </Box>
                      </Box>
                    )}
                  </Box>
                </Collapse>
              )}
              </Box>
            </Box>
          );
        })}

        {/* Requirement rows with no uploaded document yet */}
        {!loading && missingRequirements.map((req) => (
          <Box key={req.name}
            data-testid={`candidate-documents-ai__missing-${req.name.slice(0, 20).replace(/[^a-zA-Z]/g, '-')}`}
            sx={{ borderRadius: 'var(--border-radius-12)', border: 'var(--stroke-1) dashed var(--border-neutral-soft)', backgroundColor: 'var(--background-paper-main)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <Box sx={{
              display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)',
              px: 'var(--spacing-16)', py: 'var(--spacing-8)', minHeight: 'var(--spacing-44)',
              backgroundColor: 'var(--background-neutral-subtle)',
            }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-6)', flex: 1, minWidth: 0 }}>
                <Typography className="font-style-12" sx={{ color: 'var(--text-neutral-hard)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {req.mandatory && <Box component="span" sx={{ color: 'var(--text-error-main)', mr: 'var(--spacing-2)' }}>*</Box>}
                  {req.name}
                </Typography>
                {!req.mandatory && (
                  <Chip className="font-style-8" label="Optional"
                    sx={{ backgroundColor: 'var(--background-neutral-soft)', color: 'var(--text-neutral-hard)', height: 'var(--spacing-24)', borderRadius: 'var(--border-radius-pill)' }} />
                )}
              </Box>
              <IqorSecondaryButton size="small"
                data-testid={`candidate-documents-ai__upload-missing-${req.name.slice(0, 20).replace(/[^a-zA-Z]/g, '-')}`}
                startIcon={<Box component="span" sx={iconMask(UploadBorderFilledUrl, 'var(--spacing-14)')} />}
                onClick={() => startUpload(req.name, req.mandatory)}
                sx={{ height: 'var(--spacing-28)', border: 'var(--stroke-1) solid var(--border-primary-main)', color: 'var(--text-primary-main)' }}>
                Upload
              </IqorSecondaryButton>
            </Box>
            <Box sx={{ p: 'var(--spacing-12) var(--spacing-16)', display: 'flex', alignItems: 'center', gap: 'var(--spacing-6)' }}>
              <Box component="span" sx={iconMask(AttachFileBorderFilledUrl, 'var(--spacing-16)', 'var(--text-neutral-soft)')} />
              <Typography className="font-style-7" sx={{ color: 'var(--text-neutral-main)' }}>Not uploaded</Typography>
            </Box>
          </Box>
        ))}
      </Box>

      <Snackbar open={snackbar.open} autoHideDuration={3500} onClose={() => setSnackbar(s => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity={snackbar.severity} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>{snackbar.message}</Alert>
      </Snackbar>
    </Box>
  );
}
