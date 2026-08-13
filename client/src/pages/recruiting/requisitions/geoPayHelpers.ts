export interface GeoPayInfo {
  currency: string;
  defaultSalary: number;
  salaryRangeMin: number;
  salaryRangeMax: number;
}

export interface FoundationItemLike {
  code: string;
  parentCode?: string | undefined;
  metadata?: Record<string, unknown> | null | undefined;
}

export function getGeoPayForLocation(
  workLocationCode: string,
  workLocations: FoundationItemLike[],
  geoPayComponents: FoundationItemLike[],
): GeoPayInfo | null {
  if (!workLocationCode) return null;
  const wl = workLocations.find((w) => w.code === workLocationCode);
  const countryCode = wl?.parentCode;
  if (!countryCode) return null;
  const gpc = geoPayComponents.find((g) => g.code === countryCode);
  if (!gpc?.metadata) return null;
  const meta = gpc.metadata as Record<string, unknown>;
  const currency = meta.currency;
  if (typeof currency !== 'string') return null;
  return {
    currency,
    defaultSalary: typeof meta.defaultSalary === 'number' ? meta.defaultSalary : 0,
    salaryRangeMin: typeof meta.salaryRangeMin === 'number' ? meta.salaryRangeMin : 0,
    salaryRangeMax: typeof meta.salaryRangeMax === 'number' ? meta.salaryRangeMax : 0,
  };
}

export interface SalaryFields {
  targetedSalary: string;
  minimumSalary: string;
  midPointSalary: string;
  maximumSalary: string;
}

function isSalaryEmpty(v: string): boolean {
  if (!v) return true;
  const n = parseFloat(v);
  return Number.isNaN(n) || n === 0;
}

export function applyGeoPayToSalaryFields<T extends SalaryFields>(
  formValues: T,
  geoPayInfo: GeoPayInfo | null,
  options: { onlyIfEmpty?: boolean } = {},
): T {
  if (!geoPayInfo) return formValues;
  const { onlyIfEmpty = false } = options;
  const shouldFill = (v: string) => !onlyIfEmpty || isSalaryEmpty(v);

  const next = { ...formValues };

  if (shouldFill(next.minimumSalary) && geoPayInfo.salaryRangeMin > 0) {
    next.minimumSalary = String(geoPayInfo.salaryRangeMin);
  }
  if (shouldFill(next.maximumSalary) && geoPayInfo.salaryRangeMax > 0) {
    next.maximumSalary = String(geoPayInfo.salaryRangeMax);
  }
  if (
    shouldFill(next.midPointSalary) &&
    geoPayInfo.salaryRangeMin > 0 &&
    geoPayInfo.salaryRangeMax > 0
  ) {
    const min = isSalaryEmpty(next.minimumSalary)
      ? geoPayInfo.salaryRangeMin
      : parseFloat(next.minimumSalary);
    const max = isSalaryEmpty(next.maximumSalary)
      ? geoPayInfo.salaryRangeMax
      : parseFloat(next.maximumSalary);
    if (!Number.isNaN(min) && !Number.isNaN(max)) {
      next.midPointSalary = String(Math.round((min + max) / 2));
    }
  }

  return next;
}

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$',
  CAD: '$',
  AUD: '$',
  MXN: '$',
  COP: '$',
  HKD: '$',
  TTD: '$',
  PAB: '$',
  EUR: '\u20AC',
  GBP: '\u00A3',
  EGP: '\u00A3',
  PHP: '\u20B1',
  INR: '\u20B9',
  PLN: 'z\u0142',
};

export function getCurrencySymbol(code: string | null | undefined): string {
  if (!code) return '';
  const upper = code.toUpperCase();
  return CURRENCY_SYMBOLS[upper] || code;
}
