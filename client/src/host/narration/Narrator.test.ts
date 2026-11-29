import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Narrator } from './Narrator';
import { toSpeech } from './speech';

class FakeUtterance {
  voice: unknown = null;
  rate = 1;
  pitch = 1;
  volume = 1;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(public text: string) {}
}

function setup(over: Partial<{ state: string; narrator: boolean; muted: boolean }> = {}) {
  const spoken: FakeUtterance[] = [];
  const synth = {
    speak: vi.fn((u: FakeUtterance) => void spoken.push(u)),
    cancel: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    getVoices: () => [{ name: 'Aria Online (Natural)', lang: 'en-US' }],
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  const engine = {
    state: over.state ?? 'running',
    settings: { master: 1, muted: over.muted ?? false, narrator: over.narrator ?? true, narratorVolume: 0.5, voice: null as string | null },
    subscribe: vi.fn(() => () => undefined),
    duck: vi.fn(),
  };
  const n = new Narrator(engine as never, synth as never, FakeUtterance as never);
  return { n, synth, engine, spoken };
}

describe('toSpeech', () => {
  it('sentence-cases and turns ellipses into pauses, keeping the sentence end', () => {
    expect(toSpeech('THE MAFIA ARE DECIDING...')).toBe('The mafia are deciding.');
    expect(toSpeech('...BUT THE TOWN HAS BEEN SPARED.')).toBe('But the town has been spared.');
  });
});

describe('Narrator', () => {
  beforeEach(() => vi.clearAllMocks());

  it('speaks each line with the chosen female voice, modestly noir', () => {
    const { n, spoken } = setup();
    n.speak(['ONE.', 'TWO.']);
    expect(spoken).toHaveLength(2);
    expect((spoken[0]!.voice as { name: string }).name).toContain('Aria');
    expect(spoken[0]!.rate).toBeLessThan(1);
    expect(spoken[0]!.volume).toBeCloseTo(0.5);
  });

  it('cancels unfinished speech on every new scene', () => {
    const { n, synth } = setup();
    n.speak(['A.']);
    n.speak(['B.']);
    expect(synth.cancel).toHaveBeenCalledTimes(2);
  });

  it('is silent before Enable sound, when switched off, and when muted', () => {
    for (const o of [{ state: 'suspended' }, { narrator: false }, { muted: true }]) {
      const { n, spoken } = setup(o);
      n.speak(['A.']);
      expect(spoken).toHaveLength(0);
    }
  });

  it('speaks nothing for a silent scene but still cancels old speech', () => {
    const { n, synth, spoken } = setup();
    n.speak([]);
    expect(synth.cancel).toHaveBeenCalled();
    expect(spoken).toHaveLength(0);
  });

  it('pauses and resumes', () => {
    const { n, synth } = setup();
    n.setPaused(true);
    n.setPaused(false);
    expect(synth.pause).toHaveBeenCalled();
    expect(synth.resume).toHaveBeenCalled();
  });

  it('ducks the music while speaking and restores at the end', async () => {
    const { n, engine, spoken } = setup();
    n.speak(['A.', 'B.']);
    expect(engine.duck).toHaveBeenLastCalledWith(true);
    spoken[0]!.onend?.();
    expect(engine.duck).toHaveBeenLastCalledWith(true);
    spoken[1]!.onend?.();
    await new Promise((r) => setTimeout(r, 0));
    expect(engine.duck).toHaveBeenLastCalledWith(false);
  });

  it('is inert without speechSynthesis', () => {
    const engine = { state: 'running', settings: { master: 1, muted: false, narrator: true, narratorVolume: 1, voice: null }, subscribe: () => () => undefined, duck: vi.fn() };
    const n = new Narrator(engine as never, null, null);
    expect(() => {
      n.speak(['A.']);
      n.setPaused(true);
      n.dispose();
    }).not.toThrow();
    expect(n.voices()).toEqual([]);
  });
});

describe('Narrator with Kokoro', () => {
  const flush = () => new Promise((r) => setTimeout(r, 0));
  function kokoroSetup(over: { voice?: string | null; status?: 'ready' | 'loading' | 'unavailable' | 'unknown'; wav?: (t: string) => Promise<ArrayBuffer | null> } = {}) {
    const base = setup();
    const clips: Array<{ done: Promise<void>; finish: () => void; pause: ReturnType<typeof vi.fn>; resume: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }> = [];
    (base.engine as { playNarration?: unknown }).playNarration = vi.fn(async () => {
      let finish!: () => void;
      const done = new Promise<void>((r) => (finish = r));
      const clip = { done, finish, pause: vi.fn(), resume: vi.fn(), stop: vi.fn(() => finish()) };
      clips.push(clip);
      return clip;
    });
    base.engine.settings.voice = over.voice === undefined ? null : over.voice;
    const kokoro = {
      status: vi.fn(() => over.status ?? 'ready'),
      subscribe: vi.fn(() => () => undefined),
      fetchWav: vi.fn<(t: string, v: string) => Promise<ArrayBuffer | null>>(over.wav ?? (async () => new ArrayBuffer(4))),
      dispose: vi.fn(),
    };
    const n = new Narrator(base.engine as never, base.synth as never, FakeUtterance as never, kokoro as never);
    return { ...base, n, kokoro, clips };
  }

  it('fetches every line of the scene up front (prefetch) with the default British voice, then plays them in order', async () => {
    const { n, kokoro, clips, engine } = kokoroSetup();
    n.speak(['ONE.', 'TWO.']);
    expect(kokoro.fetchWav.mock.calls.map((c) => [c[0], c[1]])).toEqual([['One.', 'bf_emma'], ['Two.', 'bf_emma']]);
    await flush();
    expect(clips).toHaveLength(1); // second line waits for the first
    expect(engine.duck).toHaveBeenCalledWith(true);
    clips[0]!.finish();
    await flush();
    expect(clips).toHaveLength(2);
    clips[1]!.finish();
    await flush();
    expect(engine.duck).toHaveBeenLastCalledWith(false);
  });

  it('uses the Kokoro voice chosen in settings', async () => {
    const { n, kokoro } = kokoroSetup({ voice: 'kokoro:af_heart' });
    n.speak(['ONE.']);
    expect(kokoro.fetchWav.mock.calls[0]![1]).toBe('af_heart');
  });

  it('falls back to the browser voice for a line the server cannot render (503, error)', async () => {
    const { n, spoken, clips } = kokoroSetup({ wav: async () => null });
    n.speak(['ONE.']);
    await flush();
    expect(clips).toHaveLength(0);
    expect(spoken.map((u) => u.text)).toEqual(['One.']);
    const rej = kokoroSetup({ wav: () => Promise.reject(new Error('net')) });
    rej.n.speak(['TWO.']);
    await flush();
    expect(rej.spoken.map((u) => u.text)).toEqual(['Two.']);
  });

  it('uses only the browser voice when a browser voice is chosen, or Kokoro is unavailable', () => {
    const chosen = kokoroSetup({ voice: 'Aria Online (Natural)' });
    chosen.n.speak(['ONE.']);
    expect(chosen.kokoro.fetchWav).not.toHaveBeenCalled();
    expect(chosen.spoken).toHaveLength(1);
    const off = kokoroSetup({ status: 'unavailable' });
    off.n.speak(['ONE.']);
    expect(off.kokoro.fetchWav).not.toHaveBeenCalled();
    expect(off.spoken).toHaveLength(1);
  });

  it('a new scene cancels the playing clip and never plays the old pending lines', async () => {
    const { n, clips, kokoro } = kokoroSetup();
    n.speak(['ONE.', 'TWO.']);
    await flush();
    n.speak(['THREE.']);
    expect(clips[0]!.stop).toHaveBeenCalled();
    clips[0]!.finish();
    await flush();
    expect(clips).toHaveLength(2); // only the new scene's line started
    expect(kokoro.fetchWav.mock.calls.at(-1)![0]).toBe('Three.');
  });

  it('stays silent when sound is not running or the narrator is off, and pauses the clip', async () => {
    const quiet = kokoroSetup();
    quiet.engine.state = 'suspended';
    quiet.n.speak(['ONE.']);
    expect(quiet.kokoro.fetchWav).not.toHaveBeenCalled();
    const { n, clips } = kokoroSetup();
    n.speak(['ONE.']);
    await flush();
    n.setPaused(true);
    expect(clips[0]!.pause).toHaveBeenCalled();
    n.setPaused(false);
    expect(clips[0]!.resume).toHaveBeenCalled();
  });
});
