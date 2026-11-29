import { describe, expect, it, vi } from 'vitest';
import { ROLE_IDS } from '../roles/registry';
import { distribute, roleCounts } from './distribute';

const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);
const count = (n: number) => {
  let s = 1;
  const rng = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const out: Record<string, number> = {};
  for (const r of Object.values(distribute(ids(n), rng))) out[r] = (out[r] ?? 0) + 1;
  return out;
};

describe('distribute', () => {
  it.each([
    [5, 1, 2],
    [8, 2, 4],
    [12, 3, 7],
    [20, 5, 13],
  ])('%i players → %i mafia, %i civilians', (n, mafia, civilian) => {
    expect(count(n)).toEqual({ mafia, detective: 1, doctor: 1, civilian });
    expect(roleCounts(n).mafia).toBe(mafia);
  });
  it('rejects 4 and 21 players and duplicate ids', () => {
    expect(() => distribute(ids(4))).toThrow();
    expect(() => distribute(ids(21))).toThrow();
    expect(() => distribute(['a', 'a', 'b', 'c', 'd'])).toThrow();
  });
  it('is deterministic for a given rng and actually shuffles', () => {
    const rng = () => 0.3;
    expect(distribute(ids(8), rng)).toEqual(distribute(ids(8), rng));
    const seen = new Set(Array.from({ length: 30 }, (_, i) => distribute(ids(8), () => (i * 0.037) % 1).p0));
    expect(seen.size).toBeGreaterThan(1);
  });
  it('default RNG is cryptographically strong, not Math.random', () => {
    const math = vi.spyOn(Math, 'random');
    const crypt = vi.spyOn(globalThis.crypto, 'getRandomValues');
    distribute(ids(8));
    expect(math).not.toHaveBeenCalled();
    expect(crypt).toHaveBeenCalled();
    vi.restoreAllMocks();
  });
  it('honours a custom balance', () => {
    expect(roleCounts(8, { playersPerMafia: 2, minMafia: 1, detectives: 1, doctors: 1 }).mafia).toBe(4);
  });
  it('registry holds the four core roles plus the three opt-in extras', () => {
    expect([...ROLE_IDS].sort()).toEqual(['bodyguard', 'civilian', 'detective', 'doctor', 'jester', 'mafia', 'mayor']);
  });
});
