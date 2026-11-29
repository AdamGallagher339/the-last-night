import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, SETTINGS_PRESETS, parseSettingsPatch, resolveMafiaCount } from '../settings';
import { ROLE_IDS } from '../roles/registry';
import { distribute, roleCounts, rolesFit } from './distribute';
import { createGame } from './state';

const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);
const extras = (bodyguard: boolean, mayor: boolean, jester: boolean) => ({ bodyguard, mayor, jester });

describe('registry', () => {
  it('registers the three extras with the right teams', async () => {
    const { ROLES } = await import('../roles/registry');
    expect(ROLE_IDS).toEqual(expect.arrayContaining(['bodyguard', 'mayor', 'jester']));
    expect(ROLES.bodyguard).toMatchObject({ team: 'town', nightAction: 'guard' });
    expect(ROLES.mayor).toMatchObject({ team: 'town', nightAction: 'none', dayAction: 'reveal' });
    expect(ROLES.jester).toMatchObject({ team: 'neutral', nightAction: 'none' });
  });
});

describe('roleCounts with extras', () => {
  it('is unchanged when nothing is enabled', () => {
    expect(roleCounts(8)).toEqual({ mafia: 2, detective: 1, doctor: 1, civilian: 4 });
    expect(roleCounts(8, undefined, undefined, extras(false, false, false))).toEqual({ mafia: 2, detective: 1, doctor: 1, civilian: 4 });
  });
  it('takes extras from the civilians', () => {
    expect(roleCounts(8, undefined, undefined, extras(true, true, true))).toEqual({ mafia: 2, detective: 1, doctor: 1, civilian: 1, bodyguard: 1, mayor: 1, jester: 1 });
    expect(roleCounts(5, undefined, undefined, extras(true, false, false))).toMatchObject({ civilian: 1, bodyguard: 1 });
  });
});

describe('rolesFit', () => {
  it.each([
    [5, extras(false, false, false), true],
    [5, extras(true, false, false), true],
    [5, extras(true, true, false), false],
    [6, extras(true, true, false), true],
    [6, extras(true, true, true), false],
    [7, extras(true, true, true), true],
    [20, extras(true, true, true), true],
  ])('%i players with %j → %s', (n, e, ok) => {
    const r = rolesFit(n, e);
    expect(r.ok).toBe(ok);
    if (!r.ok) expect(r.message).toMatch(/special roles|civilian/i);
  });
});

describe('distribute with extras', () => {
  it('deals exactly the enabled extras and still one of each core role', () => {
    const deal = distribute(ids(9), undefined, undefined, undefined, extras(true, true, true));
    const tally: Record<string, number> = {};
    for (const r of Object.values(deal)) tally[r] = (tally[r] ?? 0) + 1;
    expect(tally).toEqual({ mafia: 2, detective: 1, doctor: 1, bodyguard: 1, mayor: 1, jester: 1, civilian: 2 });
  });
  it('is unchanged when called the classic way', () => {
    const a = distribute(ids(8), () => 0.3);
    const b = distribute(ids(8), () => 0.3, undefined, undefined, extras(false, false, false));
    expect(b).toEqual(a);
    expect(Object.values(a)).not.toContain('bodyguard');
  });
  it('throws when the extras do not fit', () => {
    expect(() => distribute(ids(5), undefined, undefined, undefined, extras(true, true, true))).toThrow(/special roles/i);
  });
});

describe('settings toggles', () => {
  it('default to off and accept only booleans', () => {
    expect(DEFAULT_SETTINGS).toMatchObject({ bodyguard: false, mayor: false, jester: false });
    expect(parseSettingsPatch({ mayor: true })).toEqual({ ok: true, patch: { mayor: true } });
    expect(parseSettingsPatch({ jester: 'yes' }).ok).toBe(false);
    expect(parseSettingsPatch({ bodyguard: 1 }).ok).toBe(false);
  });
  it('presets leave the toggles off', () => {
    for (const p of SETTINGS_PRESETS) expect(p.settings).toMatchObject({ bodyguard: false, mayor: false, jester: false });
  });
  it('a fixed Mafia count stays below parity of the players who are not the Jester', () => {
    const s = { ...DEFAULT_SETTINGS, familySize: 9, jester: true };
    expect(resolveMafiaCount(s, 10)).toBe(4); // (10 - 1 - 1) / 2
    expect(resolveMafiaCount({ ...s, jester: false }, 10)).toBe(4); // floor(9/2)
    expect(resolveMafiaCount({ ...s, jester: true }, 9)).toBe(3); // (9 - 1 - 1) / 2 = 3
    expect(resolveMafiaCount({ ...s, jester: false }, 9)).toBe(4);
  });
  it('createGame refuses an impossible set of extras', () => {
    const players = ids(5).map((id) => ({ id, name: id }));
    expect(() => createGame({ players, difficulty: 'normal', now: 0, settings: { ...DEFAULT_SETTINGS, bodyguard: true, mayor: true, jester: true } })).toThrow();
  });
});
