import type { MusicMood, TrackMeta } from './musicLibrary';

interface Playing {
  meta: TrackMeta;
  mood: MusicMood;
  source: AudioBufferSourceNode;
  gain: GainNode;
}

/**
 * Plays one music track at a time on a bus: a looping buffer source behind its own gain, so a track can be
 * crossfaded with the next one (or a synth bed) without touching the bus levels the settings and ducking control.
 */
export class MusicDeck {
  private current: Playing | null = null;

  constructor(
    private readonly ctx: AudioContext,
    private readonly out: AudioNode,
  ) {}

  get meta(): TrackMeta | null {
    return this.current?.meta ?? null;
  }
  get mood(): MusicMood | null {
    return this.current?.mood ?? null;
  }

  /** Fade the new track in over `fadeS` while the old one fades out. Returns false if the nodes could not be built. */
  start(meta: TrackMeta, mood: MusicMood, buffer: AudioBuffer, fadeS: number): boolean {
    let next: Playing;
    try {
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(1, this.ctx.currentTime + fadeS);
      gain.connect(this.out);
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true; // one source looping inside the file: no timers, so suspend/resume cannot drift
      source.loopStart = meta.loopStart;
      source.loopEnd = Math.min(meta.loopEnd, buffer.duration);
      source.connect(gain);
      source.start(0, meta.loopStart); // skip the encoder's leading silence
      next = { meta, mood, source, gain };
    } catch {
      return false;
    }
    this.release(this.current, fadeS);
    this.current = next;
    return true;
  }

  /** Fade out and stop. `fadeS` of 0 stops now. */
  stop(fadeS: number): void {
    const old = this.current;
    this.current = null;
    this.release(old, fadeS);
  }

  private release(p: Playing | null, fadeS: number): void {
    if (!p) return;
    const end = () => {
      try {
        p.source.stop();
        p.source.disconnect();
        p.gain.disconnect();
      } catch {
        /* already stopped */
      }
    };
    if (fadeS <= 0) return end();
    try {
      p.gain.gain.cancelScheduledValues(this.ctx.currentTime);
      p.gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + fadeS);
    } catch {
      /* ignore */
    }
    setTimeout(end, fadeS * 1000 + 100); // not cancelled by scene changes: the old track must still be stopped
  }
}
