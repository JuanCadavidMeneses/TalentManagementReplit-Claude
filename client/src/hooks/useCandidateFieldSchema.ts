import { useEffect, useState } from 'react';
import {
  getCandidateFieldSchema,
  type CandidateFieldSchema,
} from '../services/candidateFieldSchemaService';

type UseCandidateFieldSchemaResult = {
  schema: CandidateFieldSchema | null;
  loading: boolean;
  error: string | null;
};

const warned = new Set<string>();

/**
 * Loads the per-country Create Candidate field schema. Pass a null/undefined
 * country to skip the fetch (returns { schema: null, loading: false }).
 */
export function useCandidateFieldSchema(
  country: string | null | undefined,
): UseCandidateFieldSchemaResult {
  const [schema, setSchema] = useState<CandidateFieldSchema | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(country));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!country) {
      setSchema(null);
      setLoading(false);
      setError(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    getCandidateFieldSchema(country)
      .then((s) => {
        if (cancelled) return;
        setSchema(s);
        setLoading(false);
        if (!s && !warned.has(country)) {
          warned.add(country);
          console.warn(
            `[useCandidateFieldSchema] No schema for country '${country}'; falling back to minimal layout.`,
          );
        }
      })
      .catch((err) => {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : String(err);
        setError(msg);
        setLoading(false);
        if (!warned.has(country)) {
          warned.add(country);
          console.warn(
            `[useCandidateFieldSchema] Failed to load schema for '${country}':`,
            msg,
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [country]);

  return { schema, loading, error };
}
