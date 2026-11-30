import { describe, expect, it } from 'vitest';
import { PORTRAIT_IDS, isPortraitId, nextFreePortrait, parsePortrait } from './portraits';

const ROLE_IDS_FOR_TEST = ['mafia', 'detective', 'doctor', 'civilian', 'bodyguard', 'mayor', 'jester', 'killer', 'cop'];

describe('portrait allow-list', () => {
  it('has 12–16 unique, lowercase ids', () => {
    expect(PORTRAIT_IDS.length).toBeGreaterThanOrEqual(12);
    expect(PORTRAIT_IDS.length).toBeLessThanOrEqual(16);
    expect(new Set(PORTRAIT_IDS).size).toBe(PORTRAIT_IDS.length);
    for (const id of PORTRAIT_IDS) expect(id).toMatch(/^[a-z]+$/);
  });
  it('carries no role information in any id', () => {
    for (const id of PORTRAIT_IDS) for (const role of ROLE_IDS_FOR_TEST) expect(id).not.toContain(role);
  });
  it('accepts only allow-listed ids', () => {
    expect(isPortraitId(PORTRAIT_IDS[0])).toBe(true);
    for (const bad of ['', 'detective', '__proto__', 'constructor', 42, null, undefined, {}, ['flapper']]) expect(isPortraitId(bad)).toBe(false);
  });
  it('parsePortrait returns the id or null', () => {
    expect(parsePortrait('flapper')).toBe('flapper');
    expect(parsePortrait('nope')).toBeNull();
  });
});

describe('nextFreePortrait', () => {
  it('returns an unused portrait, starting from the given one', () => {
    expect(nextFreePortrait([], 0)).toBe(PORTRAIT_IDS[0]);
    expect(nextFreePortrait([PORTRAIT_IDS[0]!], 0)).toBe(PORTRAIT_IDS[1]);
    expect(nextFreePortrait([PORTRAIT_IDS[2]!], 2)).toBe(PORTRAIT_IDS[3]);
  });
  it('wraps around and allows duplicates once everyone is taken', () => {
    const all = [...PORTRAIT_IDS];
    expect(nextFreePortrait(all.slice(1), 1)).toBe(PORTRAIT_IDS[0]);
    expect(isPortraitId(nextFreePortrait([...all, ...all], 5))).toBe(true);
  });
  it('ignores unknown ids in the taken list', () => {
    expect(nextFreePortrait(['junk'], 0)).toBe(PORTRAIT_IDS[0]);
  });
});
