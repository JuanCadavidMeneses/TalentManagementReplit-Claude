const avatarModules = import.meta.glob<{ default: string }>(
  '../assets/avatars/*.png',
  { eager: true }
);

const avatarMap: Record<string, string> = {};
for (const [path, mod] of Object.entries(avatarModules)) {
  const filename = path.split('/').pop()!.replace('.png', '');
  avatarMap[filename] = mod.default;
}

const VALID_REGIONS = ['IND', 'PHL', 'TTO', 'USA'];
const FALLBACK_REGION = 'USA';
const AVATAR_COUNT = 13;

function hashName(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash);
}

function normalizeGender(gender?: string): 'Male' | 'Female' {
  if (!gender) return 'Male';
  const g = gender.toLowerCase().trim();
  if (g === 'female' || g === 'f') return 'Female';
  return 'Male';
}

export function getCandidateAvatarUrl(
  geoRegion?: string,
  gender?: string,
  fullName?: string
): string {
  const normalizedRegion = geoRegion?.trim().toUpperCase() || '';
  const region = VALID_REGIONS.includes(normalizedRegion) ? normalizedRegion : FALLBACK_REGION;
  const g = normalizeGender(gender);
  const num = (hashName(fullName || '') % AVATAR_COUNT) + 1;
  const key = `${region}${g}Avatar${num}`;
  return avatarMap[key] || avatarMap[`${FALLBACK_REGION}MaleAvatar1`] || '';
}
