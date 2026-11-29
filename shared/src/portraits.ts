/**
 * 1920s townsfolk portraits. A portrait is a purely cosmetic choice by the player: the ids are role-neutral
 * (nobody looks like a "detective" or "doctor"), the role system never reads them, and they are public.
 */
export const PORTRAIT_IDS = [
  'flapper',
  'newsboy',
  'bootlegger',
  'singer',
  'patrolman',
  'docker',
  'socialite',
  'bartender',
  'preacher',
  'cabbie',
  'nurse',
  'banker',
  'gardener',
  'sailor',
] as const;

export type PortraitId = (typeof PORTRAIT_IDS)[number];

const LIST: readonly string[] = PORTRAIT_IDS;

export const isPortraitId = (v: unknown): v is PortraitId => typeof v === 'string' && LIST.includes(v);

export const parsePortrait = (v: unknown): PortraitId | null => (isPortraitId(v) ? v : null);

/**
 * The first portrait nobody has taken, looking from index `start` and wrapping. Duplicates are allowed, so when
 * every portrait is taken the one at `start` is returned.
 */
export function nextFreePortrait(taken: readonly unknown[], start = 0): PortraitId {
  const used = new Set(taken);
  const n = PORTRAIT_IDS.length;
  const from = ((Math.trunc(start) % n) + n) % n;
  for (let i = 0; i < n; i++) {
    const id = PORTRAIT_IDS[(from + i) % n]!;
    if (!used.has(id)) return id;
  }
  return PORTRAIT_IDS[from]!;
}
