/**
 * Domain IDs lookup: fetches the deduplicated, sorted list of domain IDs
 * known across all requisitions' people fields and approvers, with an
 * in-memory promise cache so the list is fetched once per session.
 */

let cached: Promise<string[]> | null = null;

export function getDomainIds(): Promise<string[]> {
  if (cached) return cached;
  cached = fetch('/api/requisitions/domain-ids')
    .then(async (res) => {
      if (!res.ok) throw new Error(`Failed to load domain ids: ${res.status}`);
      const rows = await res.json();
      if (!Array.isArray(rows)) return [];
      const set = new Set<string>();
      for (const r of rows) {
        if (typeof r === 'string') {
          const t = r.trim();
          if (t) set.add(t);
        }
      }
      const sorted = Array.from(set).sort((a, b) =>
        a.localeCompare(b, undefined, { sensitivity: 'base' }),
      );
      if (sorted.length === 0) {
        console.warn(
          '[domainIdsService] /api/requisitions/domain-ids returned an empty list',
        );
      }
      return sorted;
    })
    .catch((err) => {
      cached = null;
      console.warn(
        '[domainIdsService] Failed to fetch /api/requisitions/domain-ids:',
        err,
      );
      throw err;
    });
  return cached;
}

export function clearDomainIdsCache() {
  cached = null;
}
