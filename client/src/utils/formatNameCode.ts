export function formatNameCode(
  name: string | null | undefined,
  code?: string | null,
): string {
  const n = (name ?? '').trim();
  const c = (code ?? '').trim();
  if (n && c) return `${n} (${c})`;
  if (n) return n;
  return c;
}

/** @deprecated Hash-based fake job codes — use real codes from foundation_objects instead. */
export function jobTitleCode(name: string | null | undefined): string {
  const norm = (name ?? '').trim().toLowerCase();
  if (!norm) return '';
  let h = 5381;
  for (let i = 0; i < norm.length; i++) {
    h = (((h << 5) + h) + norm.charCodeAt(i)) | 0;
  }
  const six = Math.abs(h) % 1000000;
  return `52${six.toString().padStart(6, '0')}`;
}
