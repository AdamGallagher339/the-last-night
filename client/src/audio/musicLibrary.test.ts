import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { cuesFor } from './cues';
import { HttpMusicLibrary, MUSIC_MOODS, parseManifest, type TrackMeta } from './musicLibrary';

// vitest runs with the client workspace as the working directory
const musicDir = resolve(process.cwd(), 'public/music') + '/';
const assetsDoc = readFileSync(resolve(process.cwd(), '../docs/ASSETS.md'), 'utf8');

const track = (over: Partial<TrackMeta> = {}): TrackMeta => ({
  id: 'a',
  file: 'a.mp3',
  title: 'A',
  performer: 'P',
  year: 1920,
  kind: 'record',
  moods: ['day'],
  composers: [{ name: 'C', died: 1930 }],
  source: 'https://example.org/a',
  licence: 'PD',
  reasoning: 'because',
  loopStart: 0.05,
  loopEnd: 10,
  ...over,
});

function fakeFetch(manifest: unknown, files: Record<string, boolean | 'throw'> = {}) {
  const calls: string[] = [];
  const fn = vi.fn(async (url: string) => {
    calls.push(url);
    if (url.endsWith('manifest.json')) return manifest === null ? { ok: false, status: 404 } : { ok: true, json: async () => manifest };
    const name = url.split('/').pop()!;
    if (files[name] === 'throw') throw new Error('network');
    if (files[name] === false) return { ok: false, status: 404 };
    return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) };
  });
  return { fn: fn as unknown as typeof fetch, calls };
}

describe('parseManifest', () => {
  it('keeps complete entries and drops incomplete or malformed ones', () => {
    const good = track();
    const bad = { ...track({ id: 'b', file: 'b.mp3' }), title: '' };
    expect(parseManifest({ tracks: [good, bad, null, 'x'] }).map((t) => t.id)).toEqual(['a']);
    expect(parseManifest({ tracks: [track({ moods: ['nonsense' as never] })] })).toEqual([]);
    expect(parseManifest(null)).toEqual([]);
    expect(parseManifest({})).toEqual([]);
  });
});

describe('HttpMusicLibrary', () => {
  const two = { tracks: [track({ id: 'a', file: 'a.mp3' }), track({ id: 'b', file: 'b.mp3' })] };

  it('fetches lazily, only the file it needs, and caches it', async () => {
    const { fn, calls } = fakeFetch(two);
    const lib = new HttpMusicLibrary('/music', fn);
    expect(calls).toEqual([]);
    const first = await lib.load('day');
    expect(first?.meta.id).toBe('a');
    expect(calls).toEqual(['/music/manifest.json', '/music/a.mp3']);
    await lib.load('day'); // rotates to b
    await lib.load('day'); // back to a: served from cache
    expect(calls).toEqual(['/music/manifest.json', '/music/a.mp3', '/music/b.mp3']);
  });

  it('rotates through the tracks of a mood so repeated scenes vary', async () => {
    const lib = new HttpMusicLibrary('/music', fakeFetch(two).fn);
    const ids = [];
    for (let i = 0; i < 4; i++) ids.push((await lib.load('day'))?.meta.id);
    expect(ids).toEqual(['a', 'b', 'a', 'b']);
  });

  it('returns null for a mood with no track', async () => {
    const lib = new HttpMusicLibrary('/music', fakeFetch(two).fn);
    expect(await lib.load('mafia')).toBeNull();
  });

  it('skips a file that fails to load, remembers it, and uses the next one', async () => {
    const { fn, calls } = fakeFetch(two, { 'a.mp3': 'throw' });
    const lib = new HttpMusicLibrary('/music', fn);
    expect((await lib.load('day'))?.meta.id).toBe('b');
    expect((await lib.load('day'))?.meta.id).toBe('b');
    expect(calls.filter((c) => c.endsWith('a.mp3'))).toHaveLength(1);
  });

  it('returns null when every file fails or the manifest is missing, without throwing', async () => {
    const all = new HttpMusicLibrary('/music', fakeFetch(two, { 'a.mp3': false, 'b.mp3': 'throw' }).fn);
    expect(await all.load('day')).toBeNull();
    const none = new HttpMusicLibrary('/music', fakeFetch(null).fn);
    expect(await none.load('day')).toBeNull();
    const broken = new HttpMusicLibrary('/music', vi.fn(async () => Promise.reject(new Error('offline'))) as never);
    expect(await broken.load('day')).toBeNull();
  });

  it('fail(file) takes a file out of rotation (decode errors)', async () => {
    const lib = new HttpMusicLibrary('/music', fakeFetch(two).fn);
    expect((await lib.load('day'))?.meta.id).toBe('a');
    lib.fail('a.mp3');
    expect((await lib.load('day'))?.meta.id).toBe('b');
    expect((await lib.load('day'))?.meta.id).toBe('b');
  });
});

describe('the committed music folder', () => {
  const manifest = JSON.parse(readFileSync(`${musicDir}manifest.json`, 'utf8')) as { tracks: unknown[] };
  const tracks = parseManifest(manifest);

  it('parses completely: no entry is dropped for missing fields', () => {
    expect(tracks.length).toBe(manifest.tracks.length);
    expect(tracks.length).toBeGreaterThanOrEqual(7);
  });

  it('every track has a file, a credit, a source link and a licence reason', () => {
    for (const t of tracks) {
      expect(existsSync(`${musicDir}${t.file}`), t.file).toBe(true);
      expect(t.title.length).toBeGreaterThan(1);
      expect(t.performer.length).toBeGreaterThan(1);
      expect(Number.isInteger(t.year)).toBe(true);
      expect(t.source, t.id).toMatch(/^https:\/\//);
      expect(t.licence.length, t.id).toBeGreaterThan(5);
      expect(t.reasoning.length, t.id).toBeGreaterThan(30);
      expect(t.loopEnd).toBeGreaterThan(t.loopStart + 30);
    }
    expect(new Set(tracks.map((t) => t.id)).size).toBe(tracks.length);
  });

  it('applies the licensing rule: records are 1925 or older and every composer died before 1956', () => {
    const records = tracks.filter((t) => t.kind === 'record');
    expect(records.length).toBeGreaterThanOrEqual(4);
    for (const t of records) {
      expect(t.year, t.id).toBeLessThanOrEqual(1925);
      expect(t.composers.length, t.id).toBeGreaterThan(0);
      for (const c of t.composers) {
        expect(c.died, `${t.id}: ${c.name}`).not.toBeNull();
        expect(c.died!, `${t.id}: ${c.name}`).toBeLessThan(1956);
      }
    }
    for (const t of tracks.filter((x) => x.kind === 'original')) expect(t.licence).toMatch(/original/i);
  });

  it('every file in the folder is in the manifest and logged in docs/ASSETS.md', () => {
    const files = readdirSync(musicDir).filter((f) => f.endsWith('.mp3'));
    expect(files.sort()).toEqual(tracks.map((t) => t.file).sort());
    for (const t of tracks) expect(assetsDoc, t.file).toContain(t.file);
  });

  it('stays within the 8 MB budget', () => {
    const total = readdirSync(musicDir).reduce((n, f) => n + statSync(`${musicDir}${f}`).size, 0);
    expect(total).toBeLessThanOrEqual(8 * 1024 * 1024);
  });

  it('has a track for every mood the cues ask for; records for lobby/day, original waltzes for night and the endings', () => {
    const scenes = ['intro', 'discussion', 'murder', 'nightfall', 'sleeping', 'mafia', 'doctor', 'detective', 'townVictory', 'mafiaVictory'] as const;
    for (const id of scenes) {
      for (const step of [0, 1]) {
        const mood = cuesFor({ id, step }).music;
        if (mood) expect(tracks.some((t) => t.moods.includes(mood)), `${id} -> ${mood}`).toBe(true);
      }
    }
    for (const m of MUSIC_MOODS) expect(tracks.some((t) => t.moods.includes(m)), m).toBe(true);
    for (const m of ['night', 'town', 'mafia'] as const) for (const t of tracks.filter((x) => x.moods.includes(m))) expect(t.kind, t.id).toBe('original');
    for (const m of ['lobby', 'day'] as const) for (const t of tracks.filter((x) => x.moods.includes(m))) expect(t.kind, t.id).toBe('record');
  });
});
