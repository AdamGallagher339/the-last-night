/** Small helpers shared by every synthesised voice. Everything is generated in code: no audio files. */

export type NoteOpts = {
  type?: OscillatorType;
  freq: number;
  /** Seconds from now. */
  at?: number;
  attack?: number;
  hold?: number;
  release?: number;
  peak: number;
  /** Optional lowpass cutoff in Hz. */
  lowpass?: number;
  /** Frequency the note glides to over its length. */
  glideTo?: number;
};

/** A one-shot enveloped note that stops and frees itself. */
export function note(ctx: AudioContext, out: AudioNode, o: NoteOpts): void {
  const t = ctx.currentTime + (o.at ?? 0);
  const attack = o.attack ?? 0.02;
  const hold = o.hold ?? 0;
  const release = o.release ?? 0.4;
  const osc = ctx.createOscillator();
  osc.type = o.type ?? 'sine';
  osc.frequency.setValueAtTime(o.freq, t);
  if (o.glideTo) osc.frequency.exponentialRampToValueAtTime(o.glideTo, t + attack + hold + release);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(o.peak, t + attack);
  g.gain.setValueAtTime(o.peak, t + attack + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + release);
  let head: AudioNode = osc;
  if (o.lowpass) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = o.lowpass;
    osc.connect(f);
    head = f;
  }
  head.connect(g);
  g.connect(out);
  osc.start(t);
  osc.stop(t + attack + hold + release + 0.05);
}

/** A burst of filtered noise: wind gusts, murmurs, clicks, swells. */
export function noiseBurst(ctx: AudioContext, out: AudioNode, o: { at?: number; attack: number; release: number; peak: number; freq: number; q?: number; type?: BiquadFilterType; sweepTo?: number }): void {
  const t = ctx.currentTime + (o.at ?? 0);
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx);
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = o.type ?? 'bandpass';
  f.frequency.setValueAtTime(o.freq, t);
  if (o.sweepTo) f.frequency.exponentialRampToValueAtTime(o.sweepTo, t + o.attack + o.release);
  f.Q.value = o.q ?? 0.8;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(o.peak, t + o.attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + o.attack + o.release);
  src.connect(f);
  f.connect(g);
  g.connect(out);
  src.start(t);
  src.stop(t + o.attack + o.release + 0.05);
}

const buffers = new WeakMap<BaseAudioContext, AudioBuffer>();

/** Four seconds of soft (pink-ish) noise, made once per context and reused. */
export function noiseBuffer(ctx: AudioContext): AudioBuffer {
  const cached = buffers.get(ctx);
  if (cached) return cached;
  const len = ctx.sampleRate * 4;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + white * 0.099;
    b1 = 0.963 * b1 + white * 0.2965;
    data[i] = (b0 + b1 + white * 0.1) * 0.5;
  }
  buffers.set(ctx, buf);
  return buf;
}

/** Collects the long-lived nodes and timers of a looping bed so one `stop()` releases them all. */
export class Rig {
  private stops: Array<() => void> = [];
  constructor(readonly ctx: AudioContext, readonly out: AudioNode) {}

  gain(value: number, dest: AudioNode = this.out): GainNode {
    const g = this.ctx.createGain();
    g.gain.value = value;
    g.connect(dest);
    this.stops.push(() => g.disconnect());
    return g;
  }

  osc(type: OscillatorType, freq: number, dest: AudioNode, detune = 0): OscillatorNode {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    o.detune.value = detune;
    o.connect(dest);
    o.start();
    this.stops.push(() => {
      try {
        o.stop();
      } catch {
        /* already stopped */
      }
      o.disconnect();
    });
    return o;
  }

  filter(type: BiquadFilterType, freq: number, dest: AudioNode, q = 0.7): BiquadFilterNode {
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    f.connect(dest);
    this.stops.push(() => f.disconnect());
    return f;
  }

  /** Slow wobble: an oscillator scaled by `depth` added onto `param`. */
  lfo(param: AudioParam, rate: number, depth: number): void {
    const l = this.ctx.createOscillator();
    l.frequency.value = rate;
    const d = this.ctx.createGain();
    d.gain.value = depth;
    l.connect(d);
    d.connect(param);
    l.start();
    this.stops.push(() => {
      try {
        l.stop();
      } catch {
        /* already stopped */
      }
      l.disconnect();
      d.disconnect();
    });
  }

  /** Continuous looping noise into `dest`. */
  noise(dest: AudioNode): void {
    const s = this.ctx.createBufferSource();
    s.buffer = noiseBuffer(this.ctx);
    s.loop = true;
    s.connect(dest);
    s.start();
    this.stops.push(() => {
      try {
        s.stop();
      } catch {
        /* already stopped */
      }
      s.disconnect();
    });
  }

  /** Run `fn` at random intervals while sound is actually running (nothing piles up behind a suspended context). */
  every(minMs: number, maxMs: number, fn: () => void, immediately = false): void {
    let id: ReturnType<typeof setTimeout>;
    const tick = () => {
      if (this.ctx.state === 'running') fn();
      id = setTimeout(tick, minMs + Math.random() * (maxMs - minMs));
    };
    id = setTimeout(tick, immediately ? 0 : minMs + Math.random() * (maxMs - minMs));
    this.stops.push(() => clearTimeout(id));
  }

  stop = (): void => {
    for (const s of this.stops.splice(0)) s();
  };
}

/** Equal-tempered frequency from a MIDI note number (60 = middle C). */
export const midi = (n: number): number => 440 * 2 ** ((n - 69) / 12);
