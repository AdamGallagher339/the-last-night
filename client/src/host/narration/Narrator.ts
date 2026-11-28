import type { AudioEngine } from '../../audio/engine';
import { englishVoices, pickVoice } from './pickVoice';
import { toSpeech } from './speech';

/** Noir delivery: a touch slower and lower than default. Modest on purpose. */
export const NARRATOR_VOICE = { rate: 0.9, pitch: 0.95 } as const;

type EngineLike = Pick<AudioEngine, 'state' | 'settings' | 'subscribe' | 'duck'>;
type UtteranceCtor = new (text: string) => SpeechSynthesisUtterance;

/**
 * Reads the TV's narration with the browser's built-in speech (Web Speech API): free, offline-capable, host only.
 * One scene at a time (a new scene cancels the old speech), silent until "Enable sound", and never throws.
 */
export class Narrator {
  private listeners = new Set<() => void>();
  private token = 0;
  private offEngine: () => void;
  private readonly onVoices = () => this.notify();

  constructor(
    private readonly engine: EngineLike,
    private readonly synth: SpeechSynthesis | null = typeof speechSynthesis === 'undefined' ? null : speechSynthesis,
    private readonly Utterance: UtteranceCtor | null = typeof SpeechSynthesisUtterance === 'undefined' ? null : SpeechSynthesisUtterance,
  ) {
    try {
      this.synth?.addEventListener?.('voiceschanged', this.onVoices); // Chrome loads voices asynchronously
    } catch {
      /* ignore */
    }
    // Switching the narrator off or muting stops speech at once.
    this.offEngine = engine.subscribe(() => {
      if (!this.allowed()) this.stop();
    });
  }

  private allowed(): boolean {
    const s = this.engine.settings;
    return !!this.synth && !!this.Utterance && this.engine.state === 'running' && s.narrator && !s.muted;
  }

  /** English voices for the settings dropdown (empty when speech is unavailable). */
  voices(): SpeechSynthesisVoice[] {
    try {
      return englishVoices(this.synth?.getVoices() ?? []);
    } catch {
      return [];
    }
  }

  /** Called when the list of voices may have changed. Returns the unsubscribe function. */
  subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => void this.listeners.delete(cb);
  }

  private currentVoice(): SpeechSynthesisVoice | null {
    const all = this.voices();
    const chosen = this.engine.settings.voice;
    return (chosen && all.find((v) => v.name === chosen)) || pickVoice(all);
  }

  /** Speak the lines of the scene that just began, replacing anything still being said. */
  speak(lines: string[]): void {
    this.stop();
    if (!this.allowed() || !this.Utterance || !this.synth) return;
    const texts = lines.map(toSpeech).filter(Boolean);
    if (texts.length === 0) return;
    const token = ++this.token;
    const { settings } = this.engine;
    const voice = this.currentVoice();
    let remaining = texts.length;
    const done = () => {
      if (token === this.token && --remaining <= 0) this.engine.duck(false);
    };
    try {
      this.engine.duck(true);
      for (const text of texts) {
        const u = new this.Utterance(text);
        if (voice) u.voice = voice;
        u.rate = NARRATOR_VOICE.rate;
        u.pitch = NARRATOR_VOICE.pitch;
        u.volume = Math.min(1, Math.max(0, settings.narratorVolume * settings.master));
        u.onend = done;
        u.onerror = done;
        this.synth.speak(u);
      }
    } catch {
      this.engine.duck(false);
    }
  }

  setPaused(paused: boolean): void {
    try {
      if (paused) this.synth?.pause();
      else this.synth?.resume();
    } catch {
      /* ignore */
    }
  }

  /** Silence now and let the music back up. */
  stop(): void {
    this.token++;
    try {
      this.synth?.cancel();
    } catch {
      /* ignore */
    }
    this.engine.duck(false);
  }

  dispose(): void {
    this.stop();
    this.offEngine();
    try {
      this.synth?.removeEventListener?.('voiceschanged', this.onVoices);
    } catch {
      /* ignore */
    }
    this.listeners.clear();
  }

  private notify(): void {
    for (const cb of [...this.listeners]) cb();
  }
}
