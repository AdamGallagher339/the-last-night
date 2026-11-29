import { describe, expect, it } from 'vitest';
import { busLevels, DEFAULT_SETTINGS, loadSettings, saveSettings, STORAGE_KEY } from './settings';

function memoryStorage(initial?: string) {
  const data = new Map<string, string>(initial === undefined ? [] : [[STORAGE_KEY, initial]]);
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
}

const NARR = { narrator: true, narratorVolume: 0.9 };

describe('audio settings', () => {
  it('defaults are quiet and unmuted', () => {
    expect(DEFAULT_SETTINGS.muted).toBe(false);
    expect(DEFAULT_SETTINGS.master).toBeLessThanOrEqual(0.8);
  });

  it('round-trips through storage', () => {
    const s = memoryStorage();
    const custom = { master: 0.3, music: 0.2, sfx: 0.9, muted: true, narrator: false, narratorVolume: 0.4 };
    saveSettings(custom, s);
    expect(loadSettings(s)).toEqual(custom);
  });

  it('narrator defaults on, and a voice saved by an older version is ignored', () => {
    expect(DEFAULT_SETTINGS).toMatchObject({ narrator: true });
    const loaded = loadSettings(memoryStorage(JSON.stringify({ narrator: 'yes', voice: 'Aria' })));
    expect(loaded).toMatchObject({ narrator: true });
    expect(loaded).not.toHaveProperty('voice');
  });

  it('falls back to defaults when nothing is stored, or the JSON is corrupt', () => {
    expect(loadSettings(memoryStorage())).toEqual(DEFAULT_SETTINGS);
    expect(loadSettings(memoryStorage('{nope'))).toEqual(DEFAULT_SETTINGS);
    expect(loadSettings(memoryStorage('42'))).toEqual(DEFAULT_SETTINGS);
  });

  it('keeps valid fields and clamps or replaces invalid ones', () => {
    const got = loadSettings(memoryStorage(JSON.stringify({ master: 5, music: 'loud', sfx: -1, muted: 'yes' })));
    expect(got).toEqual({ ...DEFAULT_SETTINGS, master: 1, sfx: 0 });
  });

  it('never throws when storage is missing or throws', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('full');
      },
    };
    expect(loadSettings(broken)).toEqual(DEFAULT_SETTINGS);
    expect(() => saveSettings(DEFAULT_SETTINGS, broken)).not.toThrow();
    expect(loadSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(() => saveSettings(DEFAULT_SETTINGS, null)).not.toThrow();
  });

  it('bus levels follow a squared curve; mute zeroes only the master bus', () => {
    const lv = busLevels({ master: 0.5, music: 1, sfx: 0.5, muted: false, ...NARR });
    expect(lv.master).toBeCloseTo(0.25);
    expect(lv.music).toBeGreaterThan(lv.sfx);
    const muted = busLevels({ master: 0.5, music: 1, sfx: 0.5, muted: true, ...NARR });
    expect(muted.master).toBe(0);
    expect(muted.music).toBeGreaterThan(0);
    expect(busLevels({ master: 0, music: 1, sfx: 1, muted: false, ...NARR }).master).toBe(0);
  });
});
