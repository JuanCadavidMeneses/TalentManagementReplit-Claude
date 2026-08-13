import { useEffect, useMemo, useState } from 'react';
import { getLookup, type LookupOption } from '../services/lookupService';

type UseLookupResult = {
  options: LookupOption[];
  /** Convenience: just the codes/names, useful for legacy `string[]` selects. */
  values: string[];
  loading: boolean;
  error: string | null;
};

/**
 * Hook that loads a foundation_objects lookup by objectType.
 *
 * Replaces hardcoded constant arrays. Backed by an in-memory cache so the
 * same objectType across multiple components only fetches once.
 */
export function useLookup(objectType: string): UseLookupResult {
  const [options, setOptions] = useState<LookupOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getLookup(objectType)
      .then((opts) => {
        if (cancelled) return;
        setOptions(opts);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : String(err));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [objectType]);

  const values = useMemo(() => options.map((o) => o.name), [options]);
  return { options, values, loading, error };
}
