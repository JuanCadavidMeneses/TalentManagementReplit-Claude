/**
 * Shared table date formatter.
 * Formats a date value as "Jan 13, 2025" (short month, numeric day, numeric year).
 * Returns the given fallback for null/empty/invalid values.
 */
export function formatTableDate(raw?: string | number | Date | null, fallback = '—'): string {
  if (raw === null || raw === undefined) return fallback;
  if (typeof raw === 'string' && raw.trim() === '') return fallback;
  const d = raw instanceof Date ? raw : new Date(raw);
  if (Number.isNaN(d.getTime())) return fallback;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
