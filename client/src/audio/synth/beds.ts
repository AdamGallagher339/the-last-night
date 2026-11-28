import type { BedId } from '../cues';
import { defeat, victory } from './music';
import { midi, note, noiseBurst, Rig } from './rig';

type Factory = (ctx: AudioContext, out: AudioNode) => () => void;

/** Low, slowly breathing drone: two detuned saws and a sub sine through a moving lowpass. */
function drone(r: Rig, level: number): void {
  const bus = r.gain(level);
  const lp = r.filter('lowpass', 170, bus, 0.5);
  r.lfo(lp.frequency, 0.05, 60);
  r.osc('sawtooth', 55, lp, -6);
  r.osc('sawtooth', 55, lp, 7);
  r.osc('sine', 41.2, bus);
}

/** Night wind: looping noise through a bandpass whose centre and level drift. */
function wind(r: Rig, level: number): void {
  const bus = r.gain(level);
  r.lfo(bus.gain, 0.07, level * 0.6);
  const bp = r.filter('bandpass', 520, bus, 0.6);
  r.lfo(bp.frequency, 0.04, 220);
  r.noise(bp);
}

/** Distant city, now and then: a far-off horn, a tram bell or a murmur of voices. Soft and rare. */
function city(r: Rig, level: number): void {
  const far = r.filter('lowpass', 1400, r.out, 0.4);
  const bus = r.gain(level, far);
  r.every(5000, 11000, () => {
    const pick = Math.random();
    if (pick < 0.35) {
      const f = [196, 220, 247][Math.floor(Math.random() * 3)]!;
      note(r.ctx, bus, { type: 'triangle', freq: f, attack: 0.15, hold: 0.5, release: 0.9, peak: 0.5, glideTo: f * 0.94, lowpass: 900 });
      note(r.ctx, bus, { type: 'triangle', freq: f * 1.26, attack: 0.15, hold: 0.5, release: 0.9, peak: 0.3, glideTo: f * 1.2, lowpass: 900 });
    } else if (pick < 0.65) {
      note(r.ctx, bus, { freq: 1318, attack: 0.005, release: 1.1, peak: 0.25 });
      note(r.ctx, bus, { freq: 1318, at: 0.35, attack: 0.005, release: 1.1, peak: 0.18 });
    } else {
      noiseBurst(r.ctx, bus, { attack: 0.9, release: 1.8, peak: 0.55, freq: 380, q: 1.1 });
    }
  });
}

/** A warm pad: sine pairs on the given MIDI notes, slowly swelling. */
function pad(r: Rig, notes: number[], level: number, cutoff = 1100): void {
  const bus = r.gain(level);
  const lp = r.filter('lowpass', cutoff, bus, 0.4);
  r.lfo(bus.gain, 0.09, level * 0.35);
  for (const n of notes) {
    r.osc('sine', midi(n), lp, -4);
    r.osc('triangle', midi(n), lp, 5);
  }
}

/** Birds-ish chirps: two or three quick rising glides, now and then. */
function chirps(r: Rig, level: number): void {
  r.every(900, 3200, () => {
    const base = 2600 + Math.random() * 1600;
    const count = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < count; i++) {
      note(r.ctx, r.out, { freq: base, glideTo: base * 1.35, at: i * 0.11, attack: 0.01, release: 0.07, peak: level });
    }
  });
}

/** A slow, soft pulse under the vote: a heartbeat that never gets loud. */
function pulse(r: Rig): void {
  r.every(1300, 1300, () => {
    note(r.ctx, r.out, { freq: 62, glideTo: 40, attack: 0.01, release: 0.35, peak: 0.28 });
    note(r.ctx, r.out, { freq: 62, glideTo: 40, at: 0.26, attack: 0.01, release: 0.3, peak: 0.18 });
  }, true);
}

const build = (fn: (r: Rig) => void): Factory => (ctx, out) => {
  const r = new Rig(ctx, out);
  fn(r);
  return r.stop;
};

export const BEDS: Record<BedId, Factory> = {
  ambience: build((r) => {
    drone(r, 0.5);
    pad(r, [45, 52, 57], 0.05);
    city(r, 0.5);
  }),
  night: build((r) => {
    drone(r, 0.55);
    wind(r, 0.3);
    city(r, 0.55);
  }),
  morning: build((r) => {
    pad(r, [48, 55, 60, 64, 67], 0.07, 1500);
    chirps(r, 0.04);
    city(r, 0.25);
  }),
  day: build((r) => {
    pad(r, [45, 52, 57, 60], 0.05, 900);
    city(r, 0.7);
  }),
  tension: build((r) => {
    drone(r, 0.5);
    pulse(r);
  }),
  victory: (ctx, out) => victory(new Rig(ctx, out)),
  defeat: (ctx, out) => defeat(new Rig(ctx, out)),
};
