/**
 * Per-country candidate field schema fetcher.
 * Backed by GET /api/candidate-field-schema?country=XXX (ISO3 codes like
 * USA, PHL, IND, AUS, etc.). Cached in memory per country so multiple
 * components on the same page only fetch once.
 */

export type CandidateFieldType =
  | 'text'
  | 'numeric'
  | 'picklist'
  | 'boolean'
  | 'date';

export interface CandidateFieldDef {
  key: string;
  label: string;
  type: CandidateFieldType;
  required?: boolean;
  picklistCode?: string;
  validation?: string;
  digitsMin?: number;
  digitsMax?: number;
  displayFormat?: string;
  validationFormatExample?: string;
}

export interface CandidateFieldSectionDef {
  title: string;
  fields: CandidateFieldDef[];
}

export interface NationalIdTypeDef {
  code: string;
  name: string;
  displayFormat?: string;
  regex?: string;
}

export interface CandidateFieldSchema {
  country: string;
  sections: {
    additionalInfo: CandidateFieldSectionDef | null;
    address: CandidateFieldSectionDef | null;
    nationalIds: CandidateFieldSectionDef | null;
    contact: CandidateFieldSectionDef | null;
  };
  nationalIdTypes: NationalIdTypeDef[];
  picklists?: Record<string, Array<{ code: string; name: string }>>;
  payComponents?: Array<Record<string, unknown>>;
}

const cache = new Map<string, Promise<CandidateFieldSchema | null>>();

export function getCandidateFieldSchema(
  country: string,
): Promise<CandidateFieldSchema | null> {
  const key = country.toUpperCase();
  const cached = cache.get(key);
  if (cached) return cached;

  const promise = fetch(
    `/api/candidate-field-schema?country=${encodeURIComponent(key)}`,
  )
    .then(async (res) => {
      if (res.status === 404) return null;
      if (!res.ok) {
        throw new Error(
          `Failed to load candidate field schema '${key}': ${res.status}`,
        );
      }
      return (await res.json()) as CandidateFieldSchema;
    })
    .catch((err) => {
      cache.delete(key);
      throw err;
    });

  cache.set(key, promise);
  return promise;
}

export function clearCandidateFieldSchemaCache(country?: string) {
  if (country) cache.delete(country.toUpperCase());
  else cache.clear();
}
