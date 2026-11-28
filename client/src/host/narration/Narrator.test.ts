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

  it('ducks the music while speaking and restores at the end', () => {
    const { n, engine, spoken } = setup();
    n.speak(['A.', 'B.']);
    expect(engine.duck).toHaveBeenLastCalledWith(true);
    spoken[0]!.onend?.();
    expect(engine.duck).toHaveBeenLastCalledWith(true);
    spoken[1]!.onend?.();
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
