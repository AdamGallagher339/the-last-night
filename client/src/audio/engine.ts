import type { BedId, CueSet, StingId } from './cues';
import { MusicDeck } from './musicDeck';
import { HttpMusicLibrary, type MusicLibrary, type MusicMood, type TrackMeta } from './musicLibrary';
import { busLevels, DUCK_LEVEL, loadSettings, saveSettings, type AudioSettings } from './settings';
import { BEDS } from './synth/beds';
import { STINGS } from './synth/stings';

/** A voice builds its nodes into `out` and returns a function that stops and disconnects them. */
export type VoiceFactory = (ctx: AudioContext, out: AudioNode) => () => void;
export interface Voices {
  beds: Record<BedId, VoiceFactory>;
  stings: Record<StingId, VoiceFactory>;
}
export type EngineState = 'unsupported' | 'suspended' | 'running';

export interface EngineOptions {
  createContext?: () => AudioContext | null;
  voices?: Voices;
  /** Where music files come from. `undefined` = the shipped `/music` folder, `null` = synth beds only. */
  music?: MusicLibrary | null;
  /** `undefined` = localStorage, `null` = do not persist (tests). */
  storage?: Storage | null;
}

const FADE_S = 2.5;
const QUICK_FADE_S = 0.3;
const STING_TTL_MS = 12_000;

function defaultContext(): AudioContext | null {
  try {
    const w = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
    const Ctor = w.AudioContext ?? w.webkitAudioContext;
    return Ctor ? new Ctor() : null;
  } catch {
    return null;
  }
}

interface Graph {
  ctx: AudioContext;
  master: GainNode;
  music: GainNode;
  sfx: GainNode;
  narrator: GainNode;
}

/** One spoken line playing on the narrator bus. `done` resolves when it ends or is stopped (not when paused). */
export interface NarrationClip {
  done: Promise<void>;
  pause(): void;
  resume(): void;
  stop(): void;
}
interface Bed {
  id: BedId;
  gain: GainNode;
  stop: () => void;
}

/**
 * Web Audio graph: voices → music|sfx bus → master → destination. Nothing here may throw into the game:
 * with no AudioContext, blocked autoplay or any node error the engine is silent and the game carries on.
 */
export class AudioEngine {
  settings: AudioSettings;
  private graph: Graph | null = null;
  private unsupported = false;
  private ducked = false;
  private bed: Bed | null = null;
  private deck: MusicDeck | null = null;
  private seq = 0; // bumped by every scene change; a music load that finishes under an older number is dropped
  private buffers = new Map<string, AudioBuffer>();
  private readonly library: MusicLibrary | null;
  private timers = new Set<ReturnType<typeof setTimeout>>();
  private listeners = new Set<() => void>();
  private readonly createContext: () => AudioContext | null;
  private readonly voices: Voices;
  private readonly storage: Storage | null | undefined;

  constructor(opts: EngineOptions = {}) {
    this.createContext = opts.createContext ?? defaultContext;
    this.voices = opts.voices ?? { beds: BEDS, stings: STINGS };
    this.library = opts.music === undefined ? new HttpMusicLibrary() : opts.music;
    this.storage = opts.storage;
    this.settings = loadSettings(this.storage);
  }

  get state(): EngineState {
    const g = this.ensure();
    if (!g) return 'unsupported';
    return g.ctx.state === 'running' ? 'running' : 'suspended';
  }

  /** The record or waltz now playing (for the credit in the sound panel), or null while only synth sound plays. */
  get nowPlaying(): TrackMeta | null {
    return this.deck?.meta ?? null;
  }

  subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => void this.listeners.delete(cb);
  }

  /** Call from a user gesture: resumes the context so sound can start. Never rejects. */
  async enable(): Promise<void> {
    const g = this.ensure();
    if (!g) return;
    try {
      await g.ctx.resume();
    } catch {
      /* blocked: stay silent, the game does not depend on audio */
    }
    this.notify();
  }

  setSettings(patch: Partial<AudioSettings>): void {
    this.settings = { ...this.settings, ...patch };
    saveSettings(this.settings, this.storage);
    this.applyLevels();
    this.notify();
  }

  /** Lower (or restore) the music bus while the narrator speaks. Effects are unaffected. */
  duck(on: boolean): void {
    if (this.ducked === on) return;
    this.ducked = on;
    this.applyLevels();
  }

  toggleMute(): void {
    this.setSettings({ muted: !this.settings.muted });
  }

  /** Apply the cues for the scene now showing: crossfade the bed, schedule the sting. */
  play(cues: CueSet): void {
    this.clearTimers();
    if (!this.ensure()) return;
    const seq = ++this.seq;
    if (cues.music && this.library) void this.playMusic(cues.music, cues.bed, seq);
    else {
      this.stopTrack(FADE_S);
      this.setBed(cues.bed);
    }
    if (cues.sting) {
      const { id, delayMs } = cues.sting;
      if (delayMs <= 0) this.sting(id);
      else this.later(() => this.sting(id), delayMs);
    }
  }

  /** Play a narrator WAV on its own bus (master and mute apply; music ducking is the caller's job). Null when sound is not running. */
  async playNarration(wav: ArrayBuffer): Promise<NarrationClip | null> {
    const g = this.graph;
    if (!g || g.ctx.state !== 'running') return null;
    try {
      const buffer = await g.ctx.decodeAudioData(wav);
      let source: AudioBufferSourceNode | null = null;
      let startedAt = 0;
      let offset = 0;
      let finished = false;
      let finish!: () => void;
      const done = new Promise<void>((r) => (finish = r));
      const begin = () => {
        const s = g.ctx.createBufferSource();
        s.buffer = buffer;
        s.connect(g.narrator);
        s.onended = () => {
          if (source !== s) return; // replaced by pause/resume
          finished = true;
          finish();
        };
        source = s;
        startedAt = g.ctx.currentTime;
        s.start(0, offset);
      };
      const halt = () => {
        const s = source;
        source = null;
        try {
          s?.stop();
          s?.disconnect();
        } catch {
          /* already stopped */
        }
      };
      begin();
      return {
        done,
        pause: () => {
          if (!source || finished) return;
          offset += g.ctx.currentTime - startedAt;
          halt();
        },
        resume: () => {
          if (source || finished) return;
          begin();
        },
        stop: () => {
          if (finished) return;
          finished = true;
          halt();
          finish();
        },
      };
    } catch {
      return null;
    }
  }

  /** One-shot effect. Skipped while the context is suspended, because it would otherwise play late. */
  sting(id: StingId): void {
    const g = this.graph;
    if (!g || g.ctx.state !== 'running') return;
    try {
      const stop = this.voices.stings[id](g.ctx, g.sfx);
      setTimeout(stop, STING_TTL_MS); // release nodes; deliberately not cancelled by scene changes
    } catch {
      /* ignore */
    }
  }

  /** Fade everything out (scene end, game over, return to lobby). */
  stopAll(): void {
    this.clearTimers();
    this.seq++;
    this.stopTrack(QUICK_FADE_S);
    this.setBed(null, QUICK_FADE_S);
  }

  /** Stop all sound and release the context. The engine can be used again afterwards (React StrictMode remounts). */
  dispose(): void {
    this.clearTimers();
    this.seq++;
    this.deck?.stop(0);
    this.deck = null;
    this.buffers.clear();
    this.bed?.stop();
    this.bed = null;
    const g = this.graph;
    this.graph = null;
    try {
      void g?.ctx.close().catch(() => undefined);
    } catch {
      /* ignore */
    }
    this.notify();
  }

  private ensure(): Graph | null {
    if (this.graph) return this.graph;
    if (this.unsupported) return null;
    try {
      const ctx = this.createContext();
      if (!ctx) {
        this.unsupported = true;
        return null;
      }
      const master = ctx.createGain();
      const music = ctx.createGain();
      const sfx = ctx.createGain();
      music.connect(master);
      sfx.connect(master);
      const narrator = ctx.createGain();
      narrator.connect(master);
      master.connect(ctx.destination);
      this.graph = { ctx, master, music, sfx, narrator };
      this.deck = new MusicDeck(ctx, music);
      this.applyLevels(true);
      ctx.addEventListener?.('statechange', () => this.notify());
      return this.graph;
    } catch {
      this.unsupported = true;
      return null;
    }
  }

  private applyLevels(immediate = false): void {
    const g = this.graph;
    if (!g) return;
    const lv = busLevels(this.settings);
    const t = g.ctx.currentTime;
    for (const [node, v] of [[g.master, lv.master], [g.music, lv.music * (this.ducked ? DUCK_LEVEL : 1)], [g.sfx, lv.sfx], [g.narrator, lv.narrator]] as const) {
      node.gain.cancelScheduledValues(t);
      if (immediate) node.gain.setValueAtTime(v, t);
      else node.gain.setTargetAtTime(v, t, 0.05);
    }
  }

  private setBed(id: BedId | null, fadeS = FADE_S): void {
    const g = this.graph;
    if (!g) return;
    if (this.bed?.id === id) return;
    const old = this.bed;
    this.bed = null;
    if (old) this.fadeOut(old, fadeS);
    if (id === null) return;
    try {
      const gain = g.ctx.createGain();
      gain.gain.setValueAtTime(0, g.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(1, g.ctx.currentTime + fadeS);
      gain.connect(g.music);
      this.bed = { id, gain, stop: this.voices.beds[id](g.ctx, gain) };
    } catch {
      this.bed = null;
    }
  }

  /** Crossfade to a record or waltz once it has loaded; any failure leaves the synth bed (`fallback`) playing instead. */
  private async playMusic(mood: MusicMood, fallback: BedId | null, seq: number): Promise<void> {
    const deck = this.deck;
    if (!deck) return;
    if (deck.mood === mood) {
      this.setBed(null); // already on this mood (night turns, intro after the lobby): never restart
      return;
    }
    const loaded = await this.loadTrack(mood);
    if (seq !== this.seq || this.deck !== deck) return; // the scene moved on, or the engine was disposed
    if (loaded && deck.start(loaded.meta, mood, loaded.buffer, FADE_S)) {
      this.setBed(null);
    } else {
      deck.stop(FADE_S);
      this.setBed(fallback);
    }
    this.notify();
  }

  private async loadTrack(mood: MusicMood): Promise<{ meta: TrackMeta; buffer: AudioBuffer } | null> {
    const ctx = this.graph?.ctx;
    const library = this.library;
    if (!ctx || !library) return null;
    try {
      const tried = new Set<string>();
      for (;;) {
        const track = await library.load(mood);
        if (!track || tried.has(track.meta.file)) return null;
        tried.add(track.meta.file);
        let buffer = this.buffers.get(track.meta.file);
        if (!buffer) {
          try {
            buffer = await ctx.decodeAudioData(track.data.slice(0)); // decoding detaches the bytes, so decode a copy
            this.buffers.set(track.meta.file, buffer);
          } catch {
            library.fail?.(track.meta.file);
            continue;
          }
        }
        return { meta: track.meta, buffer };
      }
    } catch {
      return null;
    }
  }

  private stopTrack(fadeS: number): void {
    const had = this.deck?.meta;
    this.deck?.stop(fadeS);
    if (had) this.notify();
  }

  private fadeOut(bed: Bed, fadeS: number): void {
    const g = this.graph;
    try {
      if (g) {
        bed.gain.gain.cancelScheduledValues(g.ctx.currentTime);
        bed.gain.gain.linearRampToValueAtTime(0, g.ctx.currentTime + fadeS);
      }
    } catch {
      /* ignore */
    }
    // Not cleared by clearTimers on purpose: the old bed must still be stopped after its fade.
    setTimeout(() => {
      try {
        bed.stop();
        bed.gain.disconnect();
      } catch {
        /* ignore */
      }
    }, fadeS * 1000 + 100);
  }

  private later(fn: () => void, ms: number): void {
    const id = setTimeout(() => {
      this.timers.delete(id);
      fn();
    }, ms);
    this.timers.add(id);
  }

  private clearTimers(): void {
    for (const id of this.timers) clearTimeout(id);
    this.timers.clear();
  }

  private notify(): void {
    for (const cb of [...this.listeners]) cb();
  }
}
