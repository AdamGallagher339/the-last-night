import { LOBBY } from '../lobby';
import type { RoleId } from '../roles/registry';
import { maxFixedMafia } from '../settings';
import { ROLE_BALANCE, type RoleBalance } from './config';

export type Rng = () => number;

/** Uniform float in [0, 1) from 53 cryptographically strong random bits (Web Crypto; Node 20+ and browsers). */
export const secureRandom: Rng = () => {
  const [hi, lo] = globalThis.crypto.getRandomValues(new Uint32Array(2)) as Uint32Array;
  return ((hi! >>> 11) * 2 ** 32 + lo!) / 2 ** 53;
};

/** `mafiaOverride` (from the lobby settings) replaces the formula; it is kept below parity (floor((n-1)/2)). */
export function roleCounts(n: number, balance: RoleBalance = ROLE_BALANCE, mafiaOverride?: number): Record<RoleId, number> {
  const mafia =
    mafiaOverride === undefined
      ? Math.max(balance.minMafia, Math.floor(n / balance.playersPerMafia))
      : Math.min(maxFixedMafia(n), Math.max(1, Math.round(mafiaOverride)));
  const detective = balance.detectives;
  const doctor = balance.doctors;
  return { mafia, detective, doctor, civilian: n - mafia - detective - doctor };
}

/** Random role per player. Injectable RNG (Fisher–Yates) so tests are deterministic. Throws outside 5–20 players. */
export function distribute(
  playerIds: readonly string[],
  rng: Rng = secureRandom,
  balance: RoleBalance = ROLE_BALANCE,
  mafiaCount?: number,
): Record<string, RoleId> {
  const n = playerIds.length;
  if (n < LOBBY.MIN_PLAYERS || n > LOBBY.MAX_PLAYERS) {
    throw new Error(`A game needs ${LOBBY.MIN_PLAYERS}–${LOBBY.MAX_PLAYERS} players (got ${n}).`);
  }
  if (new Set(playerIds).size !== n) throw new Error('Duplicate player ids.');
  const counts = roleCounts(n, balance, mafiaCount);
  if (counts.civilian < 0) throw new Error('Role balance needs more players than the room has.');
  const deck: RoleId[] = [];
  for (const [role, count] of Object.entries(counts) as [RoleId, number][]) for (let i = 0; i < count; i++) deck.push(role);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(rng() * (i + 1)));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
  }
  return Object.fromEntries(playerIds.map((id, i) => [id, deck[i]!]));
}
