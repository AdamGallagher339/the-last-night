import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AudioEngine, type Voices } from './engine';
import { DEFAULT_SETTINGS, busLevels } from './settings';
import type { LoadedTrack, MusicLibrary, MusicMood, TrackMeta } from './musicLibrary';

class FakeParam {
  value = 1;
  setTargetAtTime = (v: number) => void (this.value = v);
  linearRampToValueAtTime = (v: number) => void (this.value = v);
  setValueAtTime = (v: number) => void (this.value = v);
  cancelScheduledValues = () => this;
}
class FakeGain {
  gain = new FakeParam();
  target: unknown = null;
  connect = (t: unknown) => void (this.target = t);
  disconnect = vi.fn();
}
class FakeSource {
  buffer: unknown = null;
  loop = false;
  loopStart = 0;
  loopEnd = 0;
  started: Array<[number | undefined, number | undefined]> = [];
  target: unknown = null;
  connect = (t: unknown) => void (this.target = t);
  disconnect = vi.fn();
  start = (when?: number, offset?: number) => void this.started.push([when, offset]);
  stop = vi.fn();
}
class FakeContext {
  state: 'suspended' | 'running' = 'suspended';
  currentTime = 0;
  destination = {};
  gains: FakeGain[] = [];
  sources: FakeSource[] = [];
  closed = false;
  decodeFails = false;
  createGain() {
    const g = new FakeGain();
    this.gains.push(g);
    return g;
  }
  createBufferSource() {
    const s = new FakeSource();
    this.sources.push(s);
    return s;
  }
  decodeAudioData = vi.fn(async (b: ArrayBuffer) => {
    if (this.decodeFails) throw new Error('bad audio');
    return { duration: 80, bytes: b.byteLength };
  });
  resume = vi.fn(async () => void (this.state = 'running'));
  close = vi.fn(async () => void (this.closed = true));
  addEventListener = vi.fn();
}

const meta = (id: string, moods: MusicMood[]): TrackMeta => ({
  id,
  file: `${id}.mp3`,
  title: `Title ${id}`,
  performer: `Band ${id}`,
  year: 1920,
  kind: 'record',
  moods,
  composers: [{ name: 'X', died: 1930 }],
  source: 'https://example.org',
  licence: 'PD',
  reasoning: 'PD because of reasons that are long enough',
  loopStart: 0.05,
  loopEnd: 79.5,
});

function fakeLibrary(tracks: Partial<Record<MusicMood, TrackMeta>>) {
  const loads: MusicMood[] = [];
  const failed: string[] = [];
  let gate: Promise<void> | null = null;
  const lib: MusicLibrary & { loads: MusicMood[]; failed: string[]; hold(): () => void } = {
    loads,
    failed,
    hold() {
      let open!: () => void;
      gate = new Promise<void>((r) => (open = r));
      return () => {
        open();
        gate = null;
      };
    },
    async load(mood) {
      loads.push(mood);
      if (gate) await gate;
      const m = tracks[mood];
      return m ? ({ meta: m, data: new ArrayBuffer(16) } satisfies LoadedTrack) : null;
    },
    fail: (file: string) => void failed.push(file),
  };
  return lib;
}

function setup(tracks: Partial<Record<MusicMood, TrackMeta>> = {}) {
  const ctx = new FakeContext();
  const started: string[] = [];
  const stopped: string[] = [];
  const make = (name: string) => () => {
    started.push(name);
    return () => void stopped.push(name);
  };
  const voices = {
    beds: { ambience: make('ambience'), night: make('night'), morning: make('morning'), day: make('day'), tension: make('tension'), victory: make('victory'), defeat: make('defeat') },
    stings: { suspense: make('suspense'), murder: make('murder'), bell: make('bell'), tick: make('tick') },
  } as unknown as Voices;
  const library = fakeLibrary(tracks);
  const engine = new AudioEngine({ createContext: () => ctx as never, voices, storage: null, music: library });
  return { ctx, engine, library, started, stopped };
}

const flush = () => vi.advanceTimersByTimeAsync(0);
const dayTrack = meta('day1', ['day']);
const nightTrack = meta('night1', ['night']);
const lobbyTrack = meta('lobby1', ['lobby']);

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('AudioEngine music tracks', () => {
  it('plays the lobby record as a seamless loop on the music bus once sound is enabled', async () => {
    const { ctx, engine, started } = setup({ lobby: lobbyTrack });
    await engine.enable();
    engine.play({ bed: null, music: 'lobby' });
    await flush();
    expect(ctx.sources).toHaveLength(1);
    const src = ctx.sources[0]!;
    expect(src.loop).toBe(true);
    expect(src.loopStart).toBeCloseTo(0.05);
    expect(src.loopEnd).toBeCloseTo(79.5);
    expect(src.started).toEqual([[0, 0.05]]);
    const trackGain = src.target as FakeGain;
    expect(trackGain.target).toBe(ctx.gains[1]); // music bus: master/mute/volume/ducking all apply
    expect(trackGain.gain.value).toBe(1);
    expect(started).toEqual([]); // no synth bed under a playing record
    expect(engine.nowPlaying).toBe(lobbyTrack);
  });

  it('keeps the bus levels working: ducking lowers the music bus, mute zeroes master, the track gain is untouched', async () => {
    const { ctx, engine } = setup({ day: dayTrack });
    await engine.enable();
    engine.play({ bed: 'day', music: 'day' });
    await flush();
    const [master, music] = ctx.gains;
    const lv = busLevels(DEFAULT_SETTINGS);
    engine.duck(true);
    expect(music!.gain.value).toBeCloseTo(lv.music * 0.35);
    engine.duck(false);
    engine.setSettings({ muted: true });
    expect(master!.gain.value).toBe(0);
    expect((ctx.sources[0]!.target as FakeGain).gain.value).toBe(1);
  });

  it('does not restart when the next scene wants the same mood (night turns, intro after lobby)', async () => {
    const { ctx, engine, library } = setup({ night: nightTrack });
    await engine.enable();
    for (const _ of [1, 2, 3]) {
      engine.play({ bed: 'night', music: 'night' });
      await flush();
    }
    expect(ctx.sources).toHaveLength(1);
    expect(library.loads.length).toBe(1);
    expect(ctx.sources[0]!.stop).not.toHaveBeenCalled();
  });

  it('crossfades track to track: the old one fades out and stops only after the fade', async () => {
    const { ctx, engine } = setup({ day: dayTrack, night: nightTrack });
    await engine.enable();
    engine.play({ bed: 'day', music: 'day' });
    await flush();
    engine.play({ bed: 'night', music: 'night' });
    await flush();
    const [oldSrc, newSrc] = ctx.sources;
    expect((oldSrc!.target as FakeGain).gain.value).toBe(0); // ramped down
    expect((newSrc!.target as FakeGain).gain.value).toBe(1); // ramped up
    expect(oldSrc!.stop).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(4000);
    expect(oldSrc!.stop).toHaveBeenCalled();
    expect(newSrc!.stop).not.toHaveBeenCalled();
    expect(engine.nowPlaying).toBe(nightTrack);
  });

  it('crossfades from a synth bed into a record and from a record back to a synth bed', async () => {
    const { ctx, engine, started, stopped } = setup({ night: nightTrack });
    await engine.enable();
    engine.play({ bed: 'tension' });
    engine.play({ bed: 'night', music: 'night' });
    await flush();
    expect(started).toEqual(['tension']);
    await vi.advanceTimersByTimeAsync(4000);
    expect(stopped).toEqual(['tension']);
    engine.play({ bed: 'tension', sting: { id: 'murder', delayMs: 0 } }); // tense scene: synth again
    expect(started).toContain('tension');
    await vi.advanceTimersByTimeAsync(4000);
    expect(ctx.sources[0]!.stop).toHaveBeenCalled();
    expect(engine.nowPlaying).toBeNull();
  });

  it('falls back to the synth bed when there is no track or the library has nothing for the mood', async () => {
    const { ctx, engine, started } = setup({});
    await engine.enable();
    engine.play({ bed: 'night', music: 'night' });
    await flush();
    expect(started).toEqual(['night']);
    expect(ctx.sources).toHaveLength(0);
    expect(engine.nowPlaying).toBeNull();
  });

  it('falls back silently when the file will not decode, and tells the library to skip it', async () => {
    const { ctx, engine, library, started } = setup({ day: dayTrack });
    ctx.decodeFails = true;
    await engine.enable();
    engine.play({ bed: 'day', music: 'day' });
    await flush();
    expect(library.failed).toEqual(['day1.mp3']);
    expect(started).toEqual(['day']);
    expect(ctx.sources).toHaveLength(0);
  });

  it('falls back silently when the library itself throws', async () => {
    const { engine, library, started } = setup();
    library.load = async () => {
      throw new Error('offline');
    };
    await engine.enable();
    expect(() => engine.play({ bed: 'night', music: 'night' })).not.toThrow();
    await flush();
    expect(started).toEqual(['night']);
  });

  it('the lobby has no fallback bed: a missing record means silence', async () => {
    const { engine, started } = setup({});
    await engine.enable();
    engine.play({ bed: null, music: 'lobby' });
    await flush();
    expect(started).toEqual([]);
  });

  it('ignores a slow load that finishes after the scene changed', async () => {
    const { ctx, engine, library, started } = setup({ night: nightTrack });
    await engine.enable();
    const release = library.hold();
    engine.play({ bed: 'night', music: 'night' });
    engine.play({ bed: 'morning' });
    release();
    await flush();
    expect(ctx.sources).toHaveLength(0);
    expect(started).toEqual(['morning']);
  });

  it('stopAll fades the record out; dispose stops it at once and drops a load that is still pending', async () => {
    const { ctx, engine, library } = setup({ day: dayTrack, night: nightTrack });
    await engine.enable();
    engine.play({ bed: 'day', music: 'day' });
    await flush();
    engine.stopAll();
    await vi.advanceTimersByTimeAsync(1000);
    expect(ctx.sources[0]!.stop).toHaveBeenCalled();
    expect(engine.nowPlaying).toBeNull();

    engine.play({ bed: 'day', music: 'day' });
    await flush();
    const release = library.hold();
    engine.play({ bed: 'night', music: 'night' });
    engine.dispose();
    release();
    await flush();
    expect(ctx.sources[1]!.stop).toHaveBeenCalled();
    expect(ctx.sources).toHaveLength(2); // nothing started after dispose
  });

  it('can be used again after dispose (React StrictMode remount)', async () => {
    const { ctx, engine } = setup({ day: dayTrack });
    await engine.enable();
    engine.play({ bed: 'day', music: 'day' });
    await flush();
    engine.dispose();
    expect(() => engine.play({ bed: 'day', music: 'day' })).not.toThrow();
    await flush();
    expect(ctx.sources.length).toBeGreaterThanOrEqual(1);
  });

  it('tells subscribers when the track changes', async () => {
    const { engine } = setup({ day: dayTrack });
    const cb = vi.fn();
    engine.subscribe(cb);
    await engine.enable();
    cb.mockClear();
    engine.play({ bed: 'day', music: 'day' });
    await flush();
    expect(cb).toHaveBeenCalled();
  });

  it('a sting still lands over a record', async () => {
    const { engine, started } = setup({ night: nightTrack });
    await engine.enable();
    engine.play({ bed: 'night', music: 'night', sting: { id: 'suspense', delayMs: 0 } });
    await flush();
    expect(started).toEqual(['suspense']);
  });
});
