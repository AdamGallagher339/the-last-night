// Turns a piece from pieces.mjs into a looping mono Float32Array at SR.
import { Mix, SR, accordion, loopReverb, mandolin, mtof, pluck, rng, strings } from './dsp.mjs';

const ROOTS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** 'Am' -> { root: 9, tones: [9, 0, 4] }; 'E7' adds the flat seventh; 'Bb' is B-flat major. */
export function parseChord(name) {
  const m = /^([A-G])([b#]?)(m|7)?$/.exec(name);
  if (!m) throw new Error(`bad chord ${name}`);
  const root = (ROOTS[m[1]] + (m[2] === 'b' ? -1 : m[2] === '#' ? 1 : 0) + 12) % 12;
  const iv = m[3] === 'm' ? [0, 3, 7] : m[3] === '7' ? [0, 4, 7, 10] : [0, 4, 7];
  return { root, tones: iv.map((i) => (root + i) % 12) };
}

/** The MIDI note with this pitch class inside [lo, lo + 12). */
const within = (pc, lo) => lo + ((((pc - lo) % 12) + 12) % 12);

export function renderPiece(piece) {
  const beat = Math.round((60 / piece.bpm) * SR);
  const bars = piece.sections.flatMap((s) => s.bars.map((b) => ({ ...b, lead: s.lead })));
  const len = bars.length * 3 * beat;
  const rand = rng(piece.seed);
  const L = piece.levels;
  const lead = new Mix(len);
  const harmony = new Mix(len);
  const human = () => (rand() - 0.5) * 0.024 * SR; // +-12 ms of timing drift, so it does not sound machine-made

  bars.forEach((b, bi) => {
    const t0 = bi * 3 * beat;
    const chord = parseChord(b.chord);
    const dur = (beats) => (beats * beat) / SR;

    // Bass on the downbeat, soft chord strums on the other two beats (the waltz "oom-pah-pah").
    harmony.add(t0, pluck(mtof(within(chord.root, 38)), dur(2.4), L.bass, 0.8));
    if (piece.stabs > 0) {
      for (const k of [1, 2]) {
        chord.tones.slice(0, 3).forEach((pc, i) => harmony.add(t0 + k * beat + human() + i * 0.011 * SR, pluck(mtof(within(pc, 60)), dur(1.1), piece.stabs, 0.6)));
      }
    }
    // Strings sustain the chord across the bar; the accordion breathes under it.
    for (const pc of chord.tones.slice(0, 3)) {
      harmony.add(t0, strings(mtof(within(pc, 52)), dur(3.4), L.pad, rand));
    }
    if (b.lead === 'mandolin') {
      for (const pc of chord.tones.slice(0, 3)) harmony.add(t0 + human(), accordion(mtof(within(pc, 55)), dur(2.9), L.accordion * 0.45, rand));
    }

    // The tune.
    for (const [at, midi, beats] of b.mel) {
      const start = t0 + at * beat + human();
      const vel = (0.85 + 0.3 * rand()) * L.lead;
      const d = dur(beats) * 0.97;
      if (b.lead !== 'accordion') lead.add(start, mandolin(mtof(midi), d, vel, rand));
      if (b.lead !== 'mandolin') lead.add(start, accordion(mtof(b.lead === 'both' ? midi - 12 : midi), d, L.accordion * 1.5, rand));
    }
  });

  const dry = new Float32Array(len);
  for (let i = 0; i < len; i++) dry[i] = lead.buf[i] + harmony.buf[i];
  return loopReverb(dry);
}
