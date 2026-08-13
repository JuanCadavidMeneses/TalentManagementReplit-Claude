/**
 * Deterministic 8-digit dummy code for a Job Title name.
 *
 * Job Title is currently a free-text field with no canonical catalog. To let
 * the UI render every Job Title as `Name (Code)` like the other foundation
 * dropdowns, we derive a stable code from the title's normalized text
 * (trimmed + lowercased) using a djb2-style hash, formatted as `52` + a
 * 6-digit number (e.g. `52000400`). Same title always yields the same code,
 * so it doesn't need to be persisted — it's recomputed on read.
 *
 * Must stay in sync with `client/src/utils/formatNameCode.ts` -> `jobTitleCode`.
 */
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
