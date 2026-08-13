import { useEffect, useMemo, useState } from 'react';
import { getTrainers, subscribeTrainers, type TrainerOption } from '../services/trainersService';

type UseTrainersResult = {
  trainers: TrainerOption[];
  values: string[];
  loading: boolean;
  error: string | null;
};

/**
 * Loads the list of trainers (candidates whose currentJobTitle is "Trainer")
 * with their derived `firstname.lastname` display value. Backed by an
 * in-memory promise cache so the same data is fetched only once and shared
 * across components. Subscribes to cache invalidations so the hook
 * automatically refetches when a candidate is created, updated, or deleted.
 */
export function useTrainers(): UseTrainersResult {
  const [trainers, setTrainers] = useState<TrainerOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = () => {
      setLoading(true);
      setError(null);
      getTrainers()
        .then((rows) => {
          if (cancelled) return;
          setTrainers(rows);
          setLoading(false);
        })
        .catch((err) => {
          if (cancelled) return;
          setError(err instanceof Error ? err.message : String(err));
          setLoading(false);
        });
    };

    load();
    const unsubscribe = subscribeTrainers(load);

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const values = useMemo(() => trainers.map((t) => t.displayValue), [trainers]);
  return { trainers, values, loading, error };
}
