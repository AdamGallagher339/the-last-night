import { describe, expect, it } from 'vitest';
import { LOBBY, normalizeCode, normalizeName } from './index';

describe('LOBBY config', () => {
  it('limits players 5–20 and avoids ambiguous code characters', () => {
    expect(LOBBY.MIN_PLAYERS).toBe(5);
    expect(LOBBY.MAX_PLAYERS).toBe(20);
    expect(LOBBY.CODE_LENGTH).toBe(6);
    for (const bad of '0O1IL') expect(LOBBY.CODE_ALPHABET).not.toContain(bad);
  });
});

describe('normalizeName', () => {
  it('trims and strips control characters', () => {
    expect(normalizeName('  Al\u0000ice\u0007\n ')).toEqual({ ok: true, name: 'Alice' });
  });
  it('strips invisible format characters', () => {
    expect(normalizeName('Bo\u200Bb')).toEqual({ ok: true, name: 'Bob' });
  });
  it('rejects empty, whitespace-only and non-strings', () => {
    expect(normalizeName('   ').ok).toBe(false);
    expect(normalizeName('\u0000\u0001').ok).toBe(false);
    expect(normalizeName(42).ok).toBe(false);
    expect(normalizeName(undefined).ok).toBe(false);
  });
  it('accepts exactly 16 characters and rejects 17', () => {
    expect(normalizeName('a'.repeat(16)).ok).toBe(true);
    expect(normalizeName('a'.repeat(17)).ok).toBe(false);
  });
  it('collapses inner whitespace runs', () => {
    expect(normalizeName('Mary   Jane')).toEqual({ ok: true, name: 'Mary Jane' });
  });
});

describe('normalizeCode', () => {
  it('uppercases and trims valid codes', () => {
    expect(normalizeCode(' abc234 ')).toBe('ABC234');
  });
  it('rejects wrong length, bad characters and non-strings', () => {
    expect(normalizeCode('ABC23')).toBeNull();
    expect(normalizeCode('ABC0OI')).toBeNull();
    expect(normalizeCode(5)).toBeNull();
  });
});
