export const BGC_VENDORS = [
  'Sterling',
  'HireRight',
  'Checkr',
  'First Advantage',
  'Accurate',
] as const;

export type BgcVendor = (typeof BGC_VENDORS)[number];
