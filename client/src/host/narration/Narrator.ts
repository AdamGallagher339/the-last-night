import { DEFAULT_KOKORO_VOICE, isKokoroVoice } from '@tln/shared';
import type { AudioEngine, NarrationClip } from '../../audio/engine';
import type { KokoroClient } from './kokoroClient';
import { englishVoices, pickVoice } from './pickVoice';
import { toSpeech } from './speech';

/** Noir delivery: a touch slower and lower than default. Modest on purpose. */
export const NARRATOR_VOICE = { rate: 0.9, pitch: 0.95 } as const;

type EngineLike = Pick<AudioEngine, 'state' | 'settings' | 'subscribe' | 'duck' | 'playNarration'>;

/** A line the server has not rendered after this long is read by the browser voice instead. */
const KOKORO_WAIT_MS = 15_000;
const KOKORO_PREFIX = 'kokoro:';
type UtteranceCtor = new (text: string) => SpeechSynthesisUtterance;

/**
 * Reads the TV's narration, host only. Prefers the server's Kokoro voice (natural, played through the AudioEngine);
 * any line it cannot get falls back to the browser's Web Speech voice, so the game never goes silent.
 * One scene at a time (a new scene cancels the old speech), silent until "Enable sound", and never throws.
 */
export class Narrator {
  private listeners = new Set<() => void>();
  private token = 0;
  private paused = false;
  private clip: NarrationClip | null = null;
  private abort: AbortController | null = null;
  private offEngine: () => void;
  private offKokoro: () => void;
  private readonly onVoices = () => this.notify();

  constructor(
    private readonly engine: EngineLike,
    private readonly synth: SpeechSynthesis | null = typeof speechSynthesis === 'undefined' ? null : speechSynthesis,
    private readonly Utterance: UtteranceCtor | null = typeof SpeechSynthesisUtterance === 'undefined' ? null : SpeechSynthesisUtterance,
    private readonly kokoro: KokoroClient | null = null,
  ) {
    this.offKokoro = kokoro?.subscribe(() => this.notify()) ?? (() => undefined);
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
    return this.engine.state === 'running' && s.narrator && !s.muted;
  }

  private canWebSpeak(): boolean {
    return !!this.synth && !!this.Utterance;
  }

  /** Loading state of the Kokoro voice for the sound panel ('unavailable' when there is no server voice). */
  kokoroStatus(): ReturnType<KokoroClient['status']> {
    return this.kokoro?.status() ?? 'unavailable';
  }

  /** The Kokoro voice id to use for this scene, or null when the browser voice is chosen or Kokoro is out. */
  private kokoroVoice(): string | null {
    if (!this.kokoro || this.kokoro.status() === 'unavailable') return null;
    const chosen = this.engine.settings.voice;
    if (!chosen) return DEFAULT_KOKORO_VOICE;
    const id = chosen.startsWith(KOKORO_PREFIX) ? chosen.slice(KOKORO_PREFIX.length) : null;
    return isKokoroVoice(id) ? id : null;
  }

  /** English voices for the settings dropdown (empty when speech is unavailable). */
  voices(): SpeechSynthesisVoice[] {
    try {
      return englishVoices(this.synth?.getVoices() ?? []);
    } catch {
      return [];
    }
  }

  /** Called when the list of voices or the Kokoro loading state may have changed. Returns the unsubscribe function. */
  subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => void this.listeners.delete(cb);
  }

  /** Speak the lines of the scene that just began, replacing anything still being said. */
  speak(lines: string[]): void {
    this.stop();
    if (!this.allowed()) return;
    const texts = lines.map(toSpeech).filter(Boolean);
    if (texts.length === 0) return;
    const token = ++this.token;
    const voice = this.kokoroVoice();
    if (voice) {
      void this.speakKokoro(texts, voice, token);
      return;
    }
    if (!this.canWebSpeak()) return;
    this.engine.duck(true);
    void Promise.all(texts.map((t) => this.speakWeb(t))).then(() => token === this.token && this.engine.duck(false));
  }

  /** All lines are requested at once (the server renders them in order), then played one after the other. */
  private async speakKokoro(texts: string[], voice: string, token: number): Promise<void> {
    const abort = (this.abort = new AbortController());
    const fetches = texts.map((t) => this.kokoro!.fetchWav(t, voice, abort.signal).catch(() => null));
    this.engine.duck(true);
    for (let i = 0; i < texts.length; i++) {
      const wav = await this.within(fetches[i]!, KOKORO_WAIT_MS);
      if (token !== this.token) return;
      const clip = wav ? await this.engine.playNarration(wav).catch(() => null) : null;
      if (token !== this.token) {
        clip?.stop();
        return;
      }
      if (clip) {
        this.clip = clip;
        if (this.paused) clip.pause();
        await clip.done;
      } else {
        await this.speakWeb(texts[i]!);
      }
      if (token !== this.token) return;
    }
    this.engine.duck(false);
  }

  private within<T>(p: Promise<T | null>, ms: number): Promise<T | null> {
    return new Promise((resolve) => {
      const t = setTimeout(() => resolve(null), ms);
      void p.then((v) => (clearTimeout(t), resolve(v)));
    });
  }

  /** One line through the browser voice; resolves when it ends (or at once when speech is unavailable). */
  private speakWeb(text: string): Promise<void> {
    return new Promise((resolve) => {
      if (!this.synth || !this.Utterance) return resolve();
      try {
        const { settings } = this.engine;
        const chosen = settings.voice && !settings.voice.startsWith(KOKORO_PREFIX) ? settings.voice : null;
        const all = this.voices();
        const voice = (chosen && all.find((v) => v.name === chosen)) || pickVoice(all);
        const u = new this.Utterance(text);
        if (voice) u.voice = voice;
        u.rate = NARRATOR_VOICE.rate;
        u.pitch = NARRATOR_VOICE.pitch;
        u.volume = Math.min(1, Math.max(0, settings.narratorVolume * settings.master));
        u.onend = () => resolve();
        u.onerror = () => resolve();
        this.synth.speak(u);
      } catch {
        resolve();
      }
    });
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) this.clip?.pause();
    else this.clip?.resume();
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
    this.abort?.abort();
    this.abort = null;
    this.clip?.stop();
    this.clip = null;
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
    this.offKokoro();
    this.kokoro?.dispose();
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
