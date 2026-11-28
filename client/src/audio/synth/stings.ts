import type { StingId } from '../cues';
import { note, noiseBurst } from './rig';

type Factory = (ctx: AudioContext, out: AudioNode) => () => void;

/** One-shot effects fire their notes and need no teardown (their nodes stop themselves). */
const oneShot = (fn: (ctx: AudioContext, out: AudioNode) => void): Factory => (ctx, out) => {
  fn(ctx, out);
  return () => undefined;
};

export const STINGS: Record<StingId, Factory> = {
  /** Transition: a rising filtered-noise swell over a slowly climbing low tone. */
  suspense: oneShot((ctx, out) => {
    noiseBurst(ctx, out, { attack: 2.2, release: 1.6, peak: 0.28, freq: 180, sweepTo: 1800, q: 1.2 });
    note(ctx, out, { type: 'triangle', freq: 98, glideTo: 196, attack: 2.4, release: 1.4, peak: 0.16, lowpass: 600 });
  }),

  /** A heavy low thud, a dissonant stab (minor second) and a rasp. No gore, just dread. */
  murder: oneShot((ctx, out) => {
    note(ctx, out, { freq: 80, glideTo: 32, attack: 0.005, release: 0.9, peak: 0.7 });
    note(ctx, out, { type: 'sawtooth', freq: 233, attack: 0.01, release: 1.4, peak: 0.16, lowpass: 700 });
    note(ctx, out, { type: 'sawtooth', freq: 247, attack: 0.01, release: 1.4, peak: 0.16, lowpass: 700 });
    noiseBurst(ctx, out, { attack: 0.01, release: 0.35, peak: 0.3, freq: 2800, q: 0.7 });
  }),

  /** A struck bell: inharmonic partials with different decays. */
  bell: oneShot((ctx, out) => {
    [[1, 0.3, 2.8], [2.76, 0.16, 1.8], [5.4, 0.08, 1.1], [8.93, 0.04, 0.7]].forEach(([ratio, peak, release]) =>
      note(ctx, out, { freq: 220 * ratio!, attack: 0.004, release: release!, peak: peak! }),
    );
  }),

  /** A dry clock-like tick. */
  tick: oneShot((ctx, out) => {
    note(ctx, out, { type: 'triangle', freq: 1500, attack: 0.002, release: 0.05, peak: 0.22 });
    noiseBurst(ctx, out, { attack: 0.002, release: 0.03, peak: 0.1, freq: 4000, type: 'highpass' });
  }),
};
