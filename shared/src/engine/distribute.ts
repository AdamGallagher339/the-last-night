import { LOBBY } from '../lobby';
import type { RoleId } from '../roles/registry';
import { maxFixedMafia, ROLE_TOGGLES, type ExtraRoles } from '../settings';
import { ROLE_BALANCE, type RoleBalance } from './config';

export type Rng = () => number;

/** Uniform float in [0, 1) from 53 cryptographically strong random bits (Web Crypto; Node 20+ and browsers). */
export const secureRandom: Rng = () => {
  const [hi, lo] = globalThis.crypto.getRandomValues(new Uint32Array(2)) as Uint32Array;
  return ((hi! >>> 11) * 2 ** 32 + lo!) / 2 ** 53;
};

/** `mafiaOverride` (from the lobby settings) replaces the formula; it is kept below parity (floor((n-1)/2)). */
export type RoleCounts = Record<'mafia' | 'detective' | 'doctor' | 'civilian', number> & Partial<Record<RoleId, number>>;

/** Extras are taken from the civilians and appear in the result only when enabled, so the classic shape is unchanged. */
export function roleCounts(n: number, balance: RoleBalance = ROLE_BALANCE, mafiaOverride?: number, extras?: Partial<ExtraRoles>): RoleCounts {
  const mafia =
    mafiaOverride === undefined
      ? Math.max(balance.minMafia, Math.floor(n / balance.playersPerMafia))
      : Math.min(maxFixedMafia(n - (extras?.jester ? 1 : 0)), Math.max(1, Math.round(mafiaOverride)));
  const detective = balance.detectives;
  const doctor = balance.doctors;
  const counts: RoleCounts = { mafia, detective, doctor, civilian: n - mafia - detective - doctor };
  for (const role of ROLE_TOGGLES) {
    if (!extras?.[role]) continue;
    counts[role] = 1;
    counts.civilian -= 1;
  }
  return counts;
}

/** The table must keep at least one plain civilian after the extras are dealt. */
export const MIN_CIVILIANS_WITH_EXTRAS = 1;

export type RolesFit = { ok: true } | { ok: false; message: string };

/** Whether n players can seat the enabled extras. Used by the server at start and by the TV settings panel. */
export function rolesFit(n: number, extras: Partial<ExtraRoles>, mafiaOverride?: number): RolesFit {
  if (!ROLE_TOGGLES.some((r) => extras[r])) return { ok: true };
  const left = roleCounts(n, ROLE_BALANCE, mafiaOverride, extras).civilian;
  if (left >= MIN_CIVILIANS_WITH_EXTRAS) return { ok: true };
  return { ok: false, message: `Too many special roles for ${n} players: at least one plain civilian must remain. Turn one off or invite more players.` };
}

/** Random role per player. Injectable RNG (Fisher–Yates) so tests are deterministic. Throws outside 5–20 players. */
export function distribute(
  playerIds: readonly string[],
  rng: Rng = secureRandom,
  balance: RoleBalance = ROLE_BALANCE,
  mafiaCount?: number,
  extras?: Partial<ExtraRoles>,
): Record<string, RoleId> {
  const n = playerIds.length;
  if (n < LOBBY.MIN_PLAYERS || n > LOBBY.MAX_PLAYERS) {
    throw new Error(`A game needs ${LOBBY.MIN_PLAYERS}–${LOBBY.MAX_PLAYERS} players (got ${n}).`);
  }
  if (new Set(playerIds).size !== n) throw new Error('Duplicate player ids.');
  const fit = rolesFit(n, extras ?? {}, mafiaCount);
  if (!fit.ok) throw new Error(fit.message);
  const counts = roleCounts(n, balance, mafiaCount, extras);
  if (counts.civilian < 0) throw new Error('Role balance needs more players than the room has.');
  const deck: RoleId[] = [];
  for (const [role, count] of Object.entries(counts) as [RoleId, number][]) for (let i = 0; i < count; i++) deck.push(role);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(rng() * (i + 1)));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
  }
  return Object.fromEntries(playerIds.map((id, i) => [id, deck[i]!]));
}
