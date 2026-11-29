/**
 * Host-tunable game settings (lobby only). Public by design: they are numbers the host chose and reveal no roles.
 * One validator (`parseSettingsPatch`) serves the server (authoritative) and the TV (pre-validation).
 */
import { PHASE_SECONDS, ROLE_BALANCE } from './engine/config';

export interface GameSettings {
  /** The Mafia turn. After every living Mafia agrees the clock is cut to the 10 s grace (decision #84). */
  familySeconds: number;
  /** Doctor AND Detective: one value, so the TV cannot tell which of them is awake. */
  nightSeconds: number;
  discussionSeconds: number;
  /** Voting AND the runoff. */
  voteSeconds: number;
  /** `'auto'` = max(1, floor(n/4)); otherwise a fixed number, kept below parity at start. */
  familySize: 'auto' | number;
  /** Optional roles (decision #P3): each adds one player of that role, taken from the civilians. Public: says a role is in the deck, never who holds it. */
  bodyguard: boolean;
  mayor: boolean;
  jester: boolean;
}

export const ROLE_TOGGLES = ['bodyguard', 'mayor', 'jester'] as const;
export type RoleToggle = (typeof ROLE_TOGGLES)[number];
export type ExtraRoles = Pick<GameSettings, RoleToggle>;

type NumericKey = Exclude<keyof GameSettings, 'familySize' | RoleToggle>;

export const SETTINGS_RANGES: Record<NumericKey, { min: number; max: number; step: number }> = {
  familySeconds: { min: 30, max: 120, step: 5 },
  nightSeconds: { min: 15, max: 60, step: 5 },
  discussionSeconds: { min: 60, max: 600, step: 30 },
  voteSeconds: { min: 30, max: 120, step: 5 },
};

/** Largest fixed Mafia count the lobby accepts before the player count is known (20 players → 9). */
export const MAFIA_COUNT_LIMIT = 9;

export const DEFAULT_SETTINGS: GameSettings = {
  familySeconds: PHASE_SECONDS.mafia,
  nightSeconds: PHASE_SECONDS.doctor,
  discussionSeconds: PHASE_SECONDS.discussion,
  voteSeconds: PHASE_SECONDS.voting,
  familySize: 'auto',
  bodyguard: false,
  mayor: false,
  jester: false,
};

export const SETTINGS_PRESETS: { name: string; blurb: string; settings: GameSettings }[] = [
  { name: 'Quick game', blurb: 'Short nights, a brisk debate.', settings: { familySeconds: 40, nightSeconds: 20, discussionSeconds: 90, voteSeconds: 40, familySize: 'auto', bodyguard: false, mayor: false, jester: false } },
  { name: 'Standard', blurb: 'The intended pace.', settings: { ...DEFAULT_SETTINGS } },
  { name: 'Long nights', blurb: 'Room to scheme and to argue.', settings: { familySeconds: 90, nightSeconds: 45, discussionSeconds: 300, voteSeconds: 90, familySize: 'auto', bodyguard: false, mayor: false, jester: false } },
];

const KEYS: readonly (keyof GameSettings)[] = ['familySeconds', 'nightSeconds', 'discussionSeconds', 'voteSeconds', 'familySize', ...ROLE_TOGGLES];
const clampInt = (v: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(v)));

export type SettingsPatchResult = { ok: true; patch: Partial<GameSettings> } | { ok: false; message: string };

/** Untrusted payload → validated, clamped patch. Unknown keys and wrong types are rejected, never ignored. */
export function parseSettingsPatch(raw: unknown): SettingsPatchResult {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return { ok: false, message: 'Invalid settings.' };
  const unknown = Object.keys(raw).filter((k) => !KEYS.includes(k as keyof GameSettings));
  if (unknown.length) return { ok: false, message: `Unknown setting: ${unknown.slice(0, 3).join(', ')}.` };
  const input = raw as Record<string, unknown>;
  const patch: Partial<GameSettings> = {};
  for (const key of KEYS) {
    if (!Object.hasOwn(input, key)) continue;
    const v = input[key];
    if ((ROLE_TOGGLES as readonly string[]).includes(key)) {
      if (typeof v !== 'boolean') return { ok: false, message: `${key} must be on or off.` };
      (patch as Record<string, unknown>)[key] = v;
    } else if (key === 'familySize') {
      if (v === 'auto') patch.familySize = 'auto';
      else if (typeof v === 'number' && Number.isFinite(v)) patch.familySize = clampInt(v, 1, MAFIA_COUNT_LIMIT);
      else return { ok: false, message: 'The Mafia count must be "auto" or a number.' };
    } else {
      if (typeof v !== 'number' || !Number.isFinite(v)) return { ok: false, message: `${key} must be a number of seconds.` };
      const { min, max } = SETTINGS_RANGES[key as NumericKey];
      (patch as Record<string, unknown>)[key] = clampInt(v, min, max);
    }
  }
  return { ok: true, patch };
}

/** Most Mafia a table of `n` can have while staying below parity (they must never start at or above half). */
export const maxFixedMafia = (n: number): number => Math.max(1, Math.floor((n - 1) / 2));

/** Mafia dealt for `n` players. A fixed count is clamped to `1..maxFixedMafia(n)`. */
export function resolveMafiaCount(settings: Pick<GameSettings, 'familySize'> & { jester?: boolean }, n: number): number {
  if (settings.familySize === 'auto') return Math.max(ROLE_BALANCE.minMafia, Math.floor(n / ROLE_BALANCE.playersPerMafia));
  // The Jester counts for neither side, so parity is judged on everyone else.
  return Math.min(maxFixedMafia(n - (settings.jester ? 1 : 0)), Math.max(1, Math.round(settings.familySize)));
}

type PhaseName = keyof typeof PHASE_SECONDS;

/** Length of a phase in seconds under `settings`; the cinematic phases are fixed. */
export function phaseSeconds(settings: GameSettings, phase: PhaseName): number {
  switch (phase) {
    case 'mafia':
      return settings.familySeconds;
    case 'doctor':
    case 'detective':
    case 'watch':
      return settings.nightSeconds;
    case 'discussion':
      return settings.discussionSeconds;
    case 'voting':
    case 'runoff':
      return settings.voteSeconds;
    default:
      return PHASE_SECONDS[phase];
  }
}

/** Compact m:ss / "45 s" style for summaries. */
export const formatSeconds = (s: number): string => (s < 90 ? `${s} s` : s % 60 === 0 ? `${s / 60} min` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} min`);
