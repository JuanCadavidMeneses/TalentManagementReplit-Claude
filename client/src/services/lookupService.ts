/**
 * Lookup service: fetches reference / dropdown values from
 * /api/foundation-objects?type=<objectType> and caches them in memory.
 *
 * Replaces all the hardcoded constant arrays that used to live inside
 * components (SALUTATIONS, SUFFIXES, EMPLOYEE_CLASSES, etc.).
 */

export type LookupOption = {
  code: string;
  name: string;
  metadata?: Record<string, unknown> | null;
  parentCode?: string | null;
};

type FoundationObjectRow = {
  id: string;
  objectType: string;
  code: string;
  name: string;
  metadata?: Record<string, unknown> | null;
  parentCode?: string | null;
};

const cache = new Map<string, Promise<LookupOption[]>>();

export function getLookup(objectType: string): Promise<LookupOption[]> {
  const cached = cache.get(objectType);
  if (cached) return cached;

  const promise = fetch(`/api/foundation-objects?type=${encodeURIComponent(objectType)}`)
    .then(async (res) => {
      if (!res.ok) throw new Error(`Failed to load lookup '${objectType}': ${res.status}`);
      const rows: FoundationObjectRow[] = await res.json();
      const sorted = rows.slice().sort((a, b) => {
        const aOrder = (a.metadata as { sortOrder?: number } | null | undefined)?.sortOrder;
        const bOrder = (b.metadata as { sortOrder?: number } | null | undefined)?.sortOrder;
        if (typeof aOrder === 'number' && typeof bOrder === 'number') return aOrder - bOrder;
        return a.name.localeCompare(b.name);
      });
      return sorted.map((r) => ({ code: r.code, name: r.name, metadata: r.metadata ?? null, parentCode: r.parentCode ?? null }));
    })
    .catch((err) => {
      cache.delete(objectType);
      throw err;
    });

  cache.set(objectType, promise);
  return promise;
}

export function clearLookupCache(objectType?: string) {
  if (objectType) cache.delete(objectType);
  else cache.clear();
}
