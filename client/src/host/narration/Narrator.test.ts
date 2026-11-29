import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Narrator } from './Narrator';

class FakeUtterance {
  voice: unknown = null;
  rate = 1;
  pitch = 1;
  volume = 1;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(public text: string) {}
}

/** Like Chrome: an utterance spoken in the same instant as cancel() is silently dropped, and a paused synth says nothing. */
function setup(over: Partial<{ state: string; narrator: boolean; muted: boolean }> = {}) {
  const spoken: FakeUtterance[] = [];
  const heard: FakeUtterance[] = [];
  let cancelledAt = -1000;
  let paused = false;
  const synth = {
    speak: vi.fn((u: FakeUtterance) => {
      spoken.push(u);
      if (!paused && Date.now() - cancelledAt >= 50) heard.push(u);
    }),
    cancel: vi.fn(() => void (cancelledAt = Date.now())),
    pause: vi.fn(() => void (paused = true)),
    resume: vi.fn(() => void (paused = false)),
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
  return { n, synth, engine, spoken, heard };
}
const later = (ms = 200) => vi.advanceTimersByTimeAsync(ms);

describe('Narrator', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  it('speaks each line with the chosen female voice, modestly noir', async () => {
    const { n, spoken } = setup();
    n.speak(['One.', 'Two.']);
    await later();
    expect(spoken).toHaveLength(2);
    expect((spoken[0]!.voice as { name: string }).name).toContain('Aria');
    expect(spoken[0]!.rate).toBeLessThan(1);
    expect(spoken[0]!.volume).toBeCloseTo(0.5);
  });

  it('cancels unfinished speech on every new scene', async () => {
    const { n, synth } = setup();
    n.speak(['A.']);
    n.speak(['B.']);
    await later();
    expect(synth.cancel).toHaveBeenCalledTimes(2);
  });

  it('is silent before Enable sound, when switched off, and when muted', async () => {
    for (const o of [{ state: 'suspended' }, { narrator: false }, { muted: true }]) {
      const { n, spoken } = setup(o);
      n.speak(['A.']);
      await later();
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
    await later();
    expect(engine.duck).toHaveBeenLastCalledWith(true);
    spoken[0]!.onend?.();
    expect(engine.duck).toHaveBeenLastCalledWith(true);
    spoken[1]!.onend?.();
    await later();
    expect(engine.duck).toHaveBeenLastCalledWith(false);
  });

  // Regression: online the narrator was silent. Every scene runs stop() (speechSynthesis.cancel()) and then speaks in
  // the same instant, which Chrome drops; a synth left paused also says nothing.
  it('is actually heard when a scene replaces a scene (speak right after cancel is not dropped)', async () => {
    const { n, heard } = setup();
    n.speak(['First.']);
    await later();
    n.speak(['Second.']);
    await later();
    expect(heard.map((u) => u.text)).toEqual(['First.', 'Second.']);
  });

  it('is heard even if the synth was left paused, and not when the game is paused', async () => {
    const a = setup();
    a.synth.pause();
    a.n.speak(['Hello.']);
    await later();
    expect(a.heard).toHaveLength(1);
    const b = setup();
    b.n.setPaused(true);
    b.n.speak(['Hello.']);
    await later();
    expect(b.heard).toHaveLength(0);
  });

  it('a scene that ends before the delayed speech starts never speaks the old lines', async () => {
    const { n, spoken } = setup();
    n.speak(['Old.']);
    n.speak(['New.']);
    await later();
    expect(spoken.map((u) => u.text)).toEqual(['New.']);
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
  const flush = (ms = 0) => new Promise((r) => setTimeout(r, ms));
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

  it('fetches every line of the scene up front (prefetch) with the default Lily voice, then plays them in order', async () => {
    const { n, kokoro, clips, engine } = kokoroSetup();
    n.speak(['One.', 'Two.']);
    expect(kokoro.fetchWav.mock.calls.map((c) => [c[0], c[1]])).toEqual([['One.', 'bf_lily'], ['Two.', 'bf_lily']]);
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
    n.speak(['One.']);
    expect(kokoro.fetchWav.mock.calls[0]![1]).toBe('af_heart');
  });

  it('falls back to the browser voice for a line the server cannot render (503, error)', async () => {
    const { n, spoken, clips } = kokoroSetup({ wav: async () => null });
    n.speak(['One.']);
    await flush(200);
    expect(clips).toHaveLength(0);
    expect(spoken.map((u) => u.text)).toEqual(['One.']);
    const rej = kokoroSetup({ wav: () => Promise.reject(new Error('net')) });
    rej.n.speak(['Two.']);
    await flush(200);
    expect(rej.spoken.map((u) => u.text)).toEqual(['Two.']);
  });

  it('uses only the browser voice when a browser voice is chosen, or Kokoro is unavailable', async () => {
    const chosen = kokoroSetup({ voice: 'Aria Online (Natural)' });
    chosen.n.speak(['One.']);
    await flush(200);
    expect(chosen.kokoro.fetchWav).not.toHaveBeenCalled();
    expect(chosen.spoken).toHaveLength(1);
    const off = kokoroSetup({ status: 'unavailable' });
    off.n.speak(['One.']);
    await flush(200);
    expect(off.kokoro.fetchWav).not.toHaveBeenCalled();
    expect(off.spoken).toHaveLength(1);
  });

  it('a new scene cancels the playing clip and never plays the old pending lines', async () => {
    const { n, clips, kokoro } = kokoroSetup();
    n.speak(['One.', 'Two.']);
    await flush();
    n.speak(['Three.']);
    expect(clips[0]!.stop).toHaveBeenCalled();
    clips[0]!.finish();
    await flush();
    expect(clips).toHaveLength(2); // only the new scene's line started
    expect(kokoro.fetchWav.mock.calls.at(-1)![0]).toBe('Three.');
  });

  it('stays silent when sound is not running or the narrator is off, and pauses the clip', async () => {
    const quiet = kokoroSetup();
    quiet.engine.state = 'suspended';
    quiet.n.speak(['One.']);
    expect(quiet.kokoro.fetchWav).not.toHaveBeenCalled();
    const { n, clips } = kokoroSetup();
    n.speak(['One.']);
    await flush();
    n.setPaused(true);
    expect(clips[0]!.pause).toHaveBeenCalled();
    n.setPaused(false);
    expect(clips[0]!.resume).toHaveBeenCalled();
  });
});

describe('Narrator source order: recorded clip, then live Kokoro, then browser voice', () => {
  const flush = (ms = 0) => new Promise((r) => setTimeout(r, ms));
  const wav = (n: number) => new ArrayBuffer(n);
  function build(opts: { recorded?: Record<string, number>; kokoro?: 'ready' | 'unavailable' | null; voice?: string | null }) {
    const base = setup();
    const played: number[] = [];
    (base.engine as { playNarration?: unknown }).playNarration = vi.fn(async (b: ArrayBuffer) => {
      played.push(b.byteLength);
      return { done: Promise.resolve(), pause: vi.fn(), resume: vi.fn(), stop: vi.fn() };
    });
    base.engine.settings.voice = opts.voice ?? null;
    const clips = {
      hasRecorded: !!opts.recorded,
      fetch: vi.fn(async (text: string, voice: string) => (voice === 'bf_lily' && opts.recorded?.[text] ? wav(opts.recorded[text]!) : null)),
    };
    const kokoro =
      opts.kokoro === null || opts.kokoro === undefined
        ? null
        : { status: () => opts.kokoro!, subscribe: () => () => undefined, fetchWav: vi.fn(async () => wav(99)), dispose: vi.fn() };
    const n = new Narrator(base.engine as never, base.synth as never, FakeUtterance as never, kokoro as never, opts.recorded ? (clips as never) : null);
    return { ...base, n, clips, kokoro, played };
  }

  it('online (no Kokoro): plays the recorded clip, never the browser voice', async () => {
    const t = build({ recorded: { 'One.': 11 } });
    t.n.speak(['One.']);
    await flush();
    expect(t.played).toEqual([11]);
    expect(t.spoken).toHaveLength(0);
  });

  it('online: a line with no clip falls to the browser voice, audibly', async () => {
    const t = build({ recorded: { 'One.': 11 } });
    t.n.speak(['Unrecorded.']);
    await flush(200);
    expect(t.played).toEqual([]);
    expect(t.heard.map((u) => u.text)).toEqual(['Unrecorded.']);
  });

  it('laptop: a recorded line uses the clip, a named line uses live Kokoro with Lily', async () => {
    const t = build({ recorded: { 'One.': 11 }, kokoro: 'ready' });
    t.n.speak(['One.', 'Ann was found dead this morning.']);
    await flush(20);
    expect(t.played).toEqual([11, 99]);
    expect(t.kokoro!.fetchWav).toHaveBeenCalledTimes(1);
    expect(t.kokoro!.fetchWav).toHaveBeenCalledWith('Ann was found dead this morning.', 'bf_lily', expect.anything());
  });

  it('laptop without Kokoro ready: unrecorded lines use the browser voice', async () => {
    const t = build({ recorded: { 'One.': 11 }, kokoro: 'unavailable' });
    t.n.speak(['Ann was found dead.']);
    await flush(200);
    expect(t.heard.map((u) => u.text)).toEqual(['Ann was found dead.']);
  });

  it('another Kokoro voice or a browser voice never uses the Lily clips', async () => {
    const emma = build({ recorded: { 'One.': 11 }, kokoro: 'ready', voice: 'kokoro:bf_emma' });
    emma.n.speak(['One.']);
    await flush(20);
    expect(emma.played).toEqual([99]); // live Emma, not the Lily clip
    expect(emma.kokoro!.fetchWav).toHaveBeenCalledWith('One.', 'bf_emma', expect.anything());
    const web = build({ recorded: { 'One.': 11 }, voice: 'Aria Online (Natural)' });
    web.n.speak(['One.']);
    await flush(200);
    expect(web.played).toEqual([]);
    expect(web.heard).toHaveLength(1);
  });
});
