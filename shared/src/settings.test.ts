import { describe, expect, it } from 'vitest';
import { distribute } from './engine/distribute';
import { advance } from './engine/advance';
import { restartPhase } from './engine/admin';
import { createGame } from './engine/state';
import { makeGame } from './engine/testkit';
import { PHASE_SECONDS } from './engine/config';
import {
  DEFAULT_SETTINGS,
  SETTINGS_PRESETS,
  SETTINGS_RANGES,
  maxFixedMafia,
  parseSettingsPatch,
  phaseSeconds,
  resolveMafiaCount,
  type GameSettings,
} from './settings';

const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);
const ok = (raw: unknown) => {
  const r = parseSettingsPatch(raw);
  if (!r.ok) throw new Error(r.message);
  return r.patch;
};

describe('defaults', () => {
  it('equal the timings the game already used', () => {
    expect(DEFAULT_SETTINGS).toEqual({ familySeconds: 60, nightSeconds: 30, discussionSeconds: 180, voteSeconds: 60, familySize: 'auto', bodyguard: false, mayor: false, jester: false });
    expect(phaseSeconds(DEFAULT_SETTINGS, 'mafia')).toBe(PHASE_SECONDS.mafia);
    expect(phaseSeconds(DEFAULT_SETTINGS, 'doctor')).toBe(PHASE_SECONDS.doctor);
    expect(phaseSeconds(DEFAULT_SETTINGS, 'detective')).toBe(PHASE_SECONDS.detective);
    expect(phaseSeconds(DEFAULT_SETTINGS, 'discussion')).toBe(PHASE_SECONDS.discussion);
    expect(phaseSeconds(DEFAULT_SETTINGS, 'voting')).toBe(PHASE_SECONDS.voting);
    expect(phaseSeconds(DEFAULT_SETTINGS, 'runoff')).toBe(PHASE_SECONDS.runoff);
  });
  it('Doctor and Detective share one value so the TV cannot tell them apart', () => {
    const s = { ...DEFAULT_SETTINGS, nightSeconds: 45 };
    expect(phaseSeconds(s, 'doctor')).toBe(45);
    expect(phaseSeconds(s, 'detective')).toBe(45);
  });
  it('vote and runoff share one value; fixed cinematic phases ignore settings', () => {
    const s = { ...DEFAULT_SETTINGS, voteSeconds: 90 };
    expect(phaseSeconds(s, 'voting')).toBe(90);
    expect(phaseSeconds(s, 'runoff')).toBe(90);
    expect(phaseSeconds(s, 'intro')).toBe(PHASE_SECONDS.intro);
    expect(phaseSeconds(s, 'morning')).toBe(PHASE_SECONDS.morning);
  });
});

describe('parseSettingsPatch', () => {
  it('accepts a partial patch and an empty one', () => {
    expect(ok({ discussionSeconds: 120 })).toEqual({ discussionSeconds: 120 });
    expect(ok({})).toEqual({});
  });
  it('clamps numbers to their range and rounds', () => {
    expect(ok({ familySeconds: 5 }).familySeconds).toBe(SETTINGS_RANGES.familySeconds.min);
    expect(ok({ familySeconds: 9999 }).familySeconds).toBe(SETTINGS_RANGES.familySeconds.max);
    expect(ok({ nightSeconds: 14 }).nightSeconds).toBe(15);
    expect(ok({ nightSeconds: 61 }).nightSeconds).toBe(60);
    expect(ok({ discussionSeconds: 59 }).discussionSeconds).toBe(60);
    expect(ok({ discussionSeconds: 601 }).discussionSeconds).toBe(600);
    expect(ok({ voteSeconds: 29 }).voteSeconds).toBe(30);
    expect(ok({ voteSeconds: 121 }).voteSeconds).toBe(120);
    expect(ok({ voteSeconds: 44.6 }).voteSeconds).toBe(45);
  });
  it('familySize is "auto" or a clamped whole number', () => {
    expect(ok({ familySize: 'auto' }).familySize).toBe('auto');
    expect(ok({ familySize: 3 }).familySize).toBe(3);
    expect(ok({ familySize: 0 }).familySize).toBe(1);
    expect(ok({ familySize: 99 }).familySize).toBe(9);
    expect(ok({ familySize: 2.4 }).familySize).toBe(2);
  });
  it.each([null, undefined, 5, 'x', [], [1]])('rejects a non-object payload %p', (raw) => {
    expect(parseSettingsPatch(raw).ok).toBe(false);
  });
  it('rejects unknown keys, even next to valid ones', () => {
    expect(parseSettingsPatch({ discussionSeconds: 90, godMode: true }).ok).toBe(false);
    expect(parseSettingsPatch({ difficulty: 'normal' }).ok).toBe(false);
    expect(parseSettingsPatch({ __proto__: { x: 1 }, constructor: 1 }).ok).toBe(false);
  });
  it.each([['abc'], [NaN], [Infinity], [null], [{}], [true]])('rejects a bad value %p', (v) => {
    expect(parseSettingsPatch({ voteSeconds: v }).ok).toBe(false);
  });
  it.each([['many'], [NaN], [null], [true]])('rejects a bad familySize %p', (v) => {
    expect(parseSettingsPatch({ familySize: v }).ok).toBe(false);
  });
});

describe('Mafia count', () => {
  it('auto is max(1, floor(n/4)) at 5/8/12/20', () => {
    expect([5, 8, 12, 20].map((n) => resolveMafiaCount(DEFAULT_SETTINGS, n))).toEqual([1, 2, 3, 5]);
  });
  it('the largest fixed count never reaches parity: floor((n-1)/2)', () => {
    expect([5, 8, 12, 20].map(maxFixedMafia)).toEqual([2, 3, 5, 9]);
  });
  it.each([
    [5, 2, 2],
    [8, 3, 3],
    [12, 5, 5],
    [20, 9, 9],
  ])('a fixed count that fits is kept (%i players, %i)', (n, fixed, want) => {
    expect(resolveMafiaCount({ ...DEFAULT_SETTINGS, familySize: fixed }, n)).toBe(want);
  });
  it.each([
    [5, 3, 2],
    [5, 9, 2],
    [8, 4, 3],
    [12, 6, 5],
    [20, 10, 9],
  ])('parity guard: %i players with fixed %i start with %i Mafia', (n, fixed, want) => {
    const m = resolveMafiaCount({ ...DEFAULT_SETTINGS, familySize: fixed }, n);
    expect(m).toBe(want);
    expect(m).toBeLessThan(n - m);
  });
  it('distribute deals exactly the requested Mafia and the rest civilians', () => {
    for (const [n, fixed] of [[5, 2], [8, 3], [12, 1], [20, 9]] as const) {
      const roles = Object.values(distribute(ids(n), () => 0.3, undefined, fixed));
      const count = (r: string) => roles.filter((x) => x === r).length;
      expect(count('mafia')).toBe(fixed);
      expect(count('detective')).toBe(1);
      expect(count('doctor')).toBe(1);
      expect(count('civilian')).toBe(n - fixed - 2);
    }
  });
  it('distribute still guards parity if asked for too many', () => {
    const roles = Object.values(distribute(ids(5), () => 0.3, undefined, 4));
    expect(roles.filter((x) => x === 'mafia')).toHaveLength(2);
  });
  it('createGame applies the resolved count from its settings', () => {
    const settings: GameSettings = { ...DEFAULT_SETTINGS, familySize: 2 };
    const s = createGame({ players: ids(5).map((id) => ({ id, name: id })), difficulty: 'normal', now: 0, settings });
    expect(s.players.filter((p) => p.role === 'mafia')).toHaveLength(2);
    expect(s.settings).toEqual(settings);
  });
});

describe('presets', () => {
  it('are complete, valid and distinct', () => {
    expect(SETTINGS_PRESETS.map((p) => p.name)).toEqual(['Quick game', 'Standard', 'Long nights']);
    for (const p of SETTINGS_PRESETS) expect(ok(p.settings)).toEqual(p.settings);
    expect(SETTINGS_PRESETS[1]!.settings).toEqual(DEFAULT_SETTINGS);
    expect(new Set(SETTINGS_PRESETS.map((p) => JSON.stringify(p.settings))).size).toBe(3);
  });
});

describe('the engine reads durations from the game settings', () => {
  const settings: GameSettings = { familySeconds: 45, nightSeconds: 20, discussionSeconds: 90, voteSeconds: 40, familySize: 'auto', bodyguard: false, mayor: false, jester: false };
  const R5 = ['mafia', 'detective', 'doctor', 'civilian', 'civilian'] as const;
  const fresh = () => {
    const base = makeGame([...R5]);
    return { ...base, settings };
  };
  it('walks every configurable phase with the configured length', () => {
    let now = 0;
    let s = fresh();
    const seen: Record<string, number> = {};
    for (let i = 0; i < 12 && s.phase !== 'voting'; i++) {
      now = s.endsAt!;
      s = advance(s, now);
      if (s.endsAt !== null) seen[s.phase] = (s.endsAt - now) / 1000;
    }
    expect(seen).toMatchObject({ mafia: 45, doctor: 20, detective: 20, discussion: 90, voting: 40 });
  });
  it('restart phase uses them too', () => {
    let s = fresh();
    for (let i = 0; i < 20 && s.phase !== 'discussion'; i++) s = advance(s, s.endsAt!);
    const r = restartPhase(s, 5_000);
    if (!r.ok) throw new Error(r.message);
    expect(r.state.endsAt).toBe(5_000 + 90_000);
  });
  it('the Mafia grace after agreement is unchanged by settings (10 s)', async () => {
    const { MAFIA_LOCK_GRACE_SECONDS } = await import('./engine/config');
    expect(MAFIA_LOCK_GRACE_SECONDS).toBe(10);
  });
});
