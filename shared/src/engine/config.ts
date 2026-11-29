/** Every tunable game number in one place. Stage 5 may tune the short cinematic phases. */

/** Phase durations in seconds. `resolution` is an instantaneous server step: the state never rests there. */
export const PHASE_SECONDS = {
  intro: 24,
  nightfall: 6,
  mafia: 60,
  doctor: 30,
  detective: 30,
  /** The Bodyguard's night watch; exists only when that role is enabled. */
  watch: 30,
  resolution: 0,
  morning: 15,
  discussion: 180,
  voting: 60,
  runoff: 60,
  elimination: 11,
} as const;

/** Role balance: mafia = max(minMafia, floor(n / playersPerMafia)); the rest are civilians. */
export const ROLE_BALANCE = {
  playersPerMafia: 4,
  minMafia: 1,
  detectives: 1,
  doctors: 1,
} as const;
export type RoleBalance = { readonly [K in keyof typeof ROLE_BALANCE]: number };

/**
 * Whether a night phase ends as soon as its actor has acted. Doctor and Detective are false on purpose: a dead
 * Doctor/Detective can never act, so an early finish would tell the TV that the role is still alive. The Mafia
 * phase does not end at once either: when the kill locks, its clock is cut to `MAFIA_LOCK_GRACE_SECONDS`.
 */
export const END_EARLY_ON_ACTION = { mafia: false, doctor: false, detective: false, watch: false } as const;

/** When every living Mafia confirms the same victim, the Mafia phase ends this many seconds later (if more were left). */
export const MAFIA_LOCK_GRACE_SECONDS = 10;

export const MAFIA_CHAT = { maxLength: 200, maxMessages: 5, windowMs: 10_000, history: 100 } as const;
