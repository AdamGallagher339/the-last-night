export type MorningKind = 'killed' | 'saved' | 'quiet';

/** Every morning scene, by what the town wakes to. The alley is the original cinematic. */
export const MORNING_SCENES = {
  killed: ['alley', 'pier', 'speakeasy', 'motorcar'],
  saved: ['doorway', 'doctorBag'],
  quiet: ['milkCart', 'catFence'],
} as const;

export const CINEMATICS = MORNING_SCENES.killed;
export type CinematicId = (typeof MORNING_SCENES.killed)[number];
export type SavedId = (typeof MORNING_SCENES.saved)[number];
export type QuietId = (typeof MORNING_SCENES.quiet)[number];
export type SceneVariant = CinematicId | SavedId | QuietId;

/** FNV-1a: a small stable string hash (the same on every device and reload). */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

/**
 * Which scene plays on `night` of the game in room `seed`. Night 1 comes from the room code; every later night steps
 * forward by at least one place, so it never repeats the night before. Pure and stateless: a reload shows the same
 * scene. Roles, victims and players never enter, so the choice says nothing about the game.
 */
export function pickScene<K extends MorningKind>(kind: K, seed: string, night: number): (typeof MORNING_SCENES)[K][number] {
  const list = MORNING_SCENES[kind];
  const k = list.length;
  let at = hash(`${seed}|${kind}`) % k;
  for (let n = 2; n <= Math.floor(night); n++) at = (at + 1 + (hash(`${seed}|${kind}|${n}`) % (k - 1))) % k;
  return list[at]!;
}
