import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AudioEngine, type Voices } from './engine';
import { busLevels, DEFAULT_SETTINGS } from './settings';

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
class FakeContext {
  state: 'suspended' | 'running' = 'suspended';
  currentTime = 0;
  destination = { kind: 'destination' };
  gains: FakeGain[] = [];
  closed = false;
  createGain() {
    const g = new FakeGain();
    this.gains.push(g);
    return g;
  }
  resume = vi.fn(async () => void (this.state = 'running'));
  close = vi.fn(async () => void (this.closed = true));
  addEventListener = vi.fn();
  sources: FakeSource[] = [];
  decodeAudioData = vi.fn(async (b: ArrayBuffer) => ({ duration: 2, bytes: b.byteLength }));
  createBufferSource() {
    const src = new FakeSource();
    this.sources.push(src);
    return src;
  }
}
class FakeSource {
  buffer: unknown = null;
  onended: (() => void) | null = null;
  started: number[] = [];
  connect = vi.fn();
  disconnect = vi.fn();
  start = (_when?: number, offset = 0) => void this.started.push(offset);
  stop = vi.fn(() => this.onended?.());
}

function setup(opts: { fail?: boolean } = {}) {
  const ctx = new FakeContext();
  if (opts.fail) ctx.resume = vi.fn(async () => Promise.reject(new Error('blocked')));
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
  const engine = new AudioEngine({ createContext: () => ctx as never, voices, storage: null });
  return { ctx, engine, started, stopped };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('AudioEngine gain graph', () => {
  it('routes music and sfx buses through the master bus to the destination', async () => {
    const { ctx, engine } = setup();
    await engine.enable();
    const [master, music, sfx] = ctx.gains;
    expect(master!.target).toBe(ctx.destination);
    expect(music!.target).toBe(master);
    expect(sfx!.target).toBe(master);
  });

  it('applies the settings math to the three buses and updates on change', async () => {
    const { ctx, engine } = setup();
    await engine.enable();
    const [master, music, sfx] = ctx.gains;
    const lv = busLevels(DEFAULT_SETTINGS);
    expect(master!.gain.value).toBeCloseTo(lv.master);
    expect(music!.gain.value).toBeCloseTo(lv.music);
    engine.setSettings({ master: 0.5, sfx: 0.5 });
    expect(master!.gain.value).toBeCloseTo(0.25);
    expect(sfx!.gain.value).toBeCloseTo(busLevels({ ...DEFAULT_SETTINGS, sfx: 0.5 }).sfx);
    engine.setSettings({ muted: true });
    expect(master!.gain.value).toBe(0);
    engine.toggleMute();
    expect(engine.settings.muted).toBe(false);
    expect(master!.gain.value).toBeCloseTo(0.25);
  });

  it('ducks only the music bus while the narrator speaks', async () => {
    const { ctx, engine } = setup();
    await engine.enable();
    const [, music, sfx] = ctx.gains;
    const lv = busLevels(DEFAULT_SETTINGS);
    engine.duck(true);
    expect(music!.gain.value).toBeCloseTo(lv.music * 0.35);
    expect(sfx!.gain.value).toBeCloseTo(lv.sfx);
    engine.duck(false);
    expect(music!.gain.value).toBeCloseTo(lv.music);
  });
});

describe('AudioEngine playback', () => {
  it('reports suspended until enabled, then running', async () => {
    const { engine } = setup();
    expect(engine.state).toBe('suspended');
    await engine.enable();
    expect(engine.state).toBe('running');
  });

  it('crossfades beds: new bed starts, old bed stops only after its fade, same bed is not restarted', async () => {
    const { engine, started, stopped } = setup();
    await engine.enable();
    engine.play({ bed: 'night' });
    engine.play({ bed: 'night' });
    expect(started).toEqual(['night']);
    engine.play({ bed: 'morning' });
    expect(started).toEqual(['night', 'morning']);
    expect(stopped).toEqual([]);
    vi.advanceTimersByTime(5000);
    expect(stopped).toEqual(['night']);
  });

  it('plays stings (optionally delayed) only while running', async () => {
    const { engine, started } = setup();
    engine.play({ bed: 'night', sting: { id: 'suspense', delayMs: 0 } });
    expect(started).toEqual(['night']); // bed is built, sting skipped while suspended
    await engine.enable();
    engine.play({ bed: 'night', sting: { id: 'murder', delayMs: 2000 } });
    expect(started).not.toContain('murder');
    vi.advanceTimersByTime(2100);
    expect(started).toContain('murder');
  });

  it('a delayed sting is cancelled when the scene changes first', async () => {
    const { engine, started } = setup();
    await engine.enable();
    engine.play({ bed: 'night', sting: { id: 'murder', delayMs: 2000 } });
    engine.play({ bed: 'morning' });
    vi.advanceTimersByTime(3000);
    expect(started).not.toContain('murder');
  });

  it('rebuilds the current bed when sound is enabled after the scene began', async () => {
    const { engine, started } = setup();
    engine.play({ bed: 'night' });
    await engine.enable();
    expect(started.filter((s) => s === 'night').length).toBeGreaterThanOrEqual(1);
  });

  it('stopAll silences beds and pending stings; dispose closes the context and the engine stays usable', async () => {
    const { ctx, engine, stopped, started } = setup();
    await engine.enable();
    engine.play({ bed: 'victory', sting: { id: 'bell', delayMs: 500 } });
    engine.stopAll();
    vi.advanceTimersByTime(5000);
    expect(stopped).toContain('victory');
    expect(started).not.toContain('bell');
    engine.dispose();
    expect(ctx.closed).toBe(true);
    expect(() => engine.play({ bed: 'night' })).not.toThrow();
  });

  it('tick and bell go through sting()', async () => {
    const { engine, started } = setup();
    await engine.enable();
    engine.sting('tick');
    engine.sting('bell');
    expect(started).toEqual(['tick', 'bell']);
  });
});

describe('AudioEngine without audio', () => {
  it('is unsupported and silent when there is no AudioContext', async () => {
    const engine = new AudioEngine({ createContext: () => null, storage: null });
    expect(engine.state).toBe('unsupported');
    await expect(engine.enable()).resolves.toBeUndefined();
    expect(() => engine.play({ bed: 'night', sting: { id: 'murder', delayMs: 0 } })).not.toThrow();
    expect(() => engine.stopAll()).not.toThrow();
  });

  it('survives a blocked resume() and stays suspended', async () => {
    const { engine } = setup({ fail: true });
    await expect(engine.enable()).resolves.toBeUndefined();
    expect(engine.state).toBe('suspended');
    expect(() => engine.play({ bed: 'night' })).not.toThrow();
  });

  it('notifies subscribers when state or settings change', async () => {
    const { engine } = setup();
    const cb = vi.fn();
    const off = engine.subscribe(cb);
    engine.setSettings({ music: 0.1 });
    await engine.enable();
    off();
    const n = cb.mock.calls.length;
    engine.setSettings({ music: 0.2 });
    expect(cb.mock.calls.length).toBe(n);
    expect(n).toBeGreaterThanOrEqual(2);
  });
});

describe('AudioEngine narration clips', () => {
  it('plays a decoded WAV on a narrator bus feeding master, level = narrator volume', async () => {
    const { ctx, engine } = setup();
    await engine.enable();
    const clip = await engine.playNarration(new ArrayBuffer(8));
    expect(clip).not.toBeNull();
    const narrator = ctx.gains[3]!;
    expect(narrator.target).toBe(ctx.gains[0]);
    expect(narrator.gain.value).toBeCloseTo(DEFAULT_SETTINGS.narratorVolume);
    expect(ctx.sources).toHaveLength(1);
    engine.setSettings({ narratorVolume: 0.4 });
    expect(narrator.gain.value).toBeCloseTo(0.4);
  });

  it('pause stops the source without finishing; resume restarts from the offset; the end resolves done', async () => {
    const { ctx, engine } = setup();
    await engine.enable();
    const clip = (await engine.playNarration(new ArrayBuffer(8)))!;
    let resolved = false;
    void clip.done.then(() => (resolved = true));
    ctx.currentTime = 0.5;
    clip.pause();
    expect(ctx.sources[0]!.stop).toHaveBeenCalled();
    await Promise.resolve();
    expect(resolved).toBe(false); // paused is not finished
    ctx.currentTime = 10;
    clip.resume();
    expect(ctx.sources).toHaveLength(2);
    expect(ctx.sources[1]!.started[0]).toBeCloseTo(0.5);
    ctx.sources[1]!.onended!();
    await clip.done;
    expect(resolved).toBe(true);
  });

  it('stop ends the clip; returns null when audio is not running', async () => {
    const { ctx, engine } = setup();
    expect(await engine.playNarration(new ArrayBuffer(8))).toBeNull(); // suspended / no graph
    await engine.enable();
    const clip = (await engine.playNarration(new ArrayBuffer(8)))!;
    clip.stop();
    await clip.done;
    expect(ctx.sources[0]!.stop).toHaveBeenCalled();
  });
});
