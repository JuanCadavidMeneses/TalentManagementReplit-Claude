export interface LetterTemplate {
  id: string;
  name: string;
  country: string;
  letterType: string;
  status: string;
  requiresSignature: boolean;
  content: string | null;
  createdAt: string;
  updatedAt: string;
}

export const COUNTRY_OPTIONS = [
  "All",
  "AUS",
  "CAN",
  "COL",
  "EGY",
  "HKG",
  "IND",
  "MEX",
  "PAN",
  "PHL",
  "POL",
  "TTO",
  "USA",
];

export const COUNTRY_LABELS: Record<string, string> = {
  All: "All",
  AUS: "Australia",
  CAN: "Canada",
  COL: "Colombia",
  EGY: "Egypt",
  HKG: "Hong Kong",
  IND: "India",
  MEX: "Mexico",
  PAN: "Panama",
  PHL: "Philippines",
  POL: "Poland",
  TTO: "Trinidad and Tobago",
  USA: "United States",
};

export function getCountryLabel(code: string): string {
  return COUNTRY_LABELS[code] ?? code;
}

export const LETTER_TYPE_OPTIONS = ["Legal Offer", "Verbal Offer"];

export function formatLetterDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
