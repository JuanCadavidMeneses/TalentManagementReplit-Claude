import { useEffect, useState } from 'react';
import { getDomainIds } from '../services/domainIdsService';

export function useDomainIds(enabled: boolean = true) {
  const [options, setOptions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    getDomainIds()
      .then((ids) => {
        if (cancelled) return;
        setOptions(ids);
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
  }, [enabled]);

  return { options, loading, error };
}
