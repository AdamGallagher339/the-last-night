import { midi, note, type Rig } from './rig';

/** Town victory: a warm major progression (C – G – Am – F) with a brass-like swell on each chord. */
export function victory(r: Rig): () => void {
  const CHORDS = [
    [48, 60, 64, 67],
    [43, 59, 62, 67],
    [45, 60, 64, 69],
    [41, 60, 65, 69],
  ];
  let i = 0;
  r.every(3600, 3600, () => {
    for (const n of CHORDS[i++ % CHORDS.length]!) {
      note(r.ctx, r.out, { type: 'sawtooth', freq: midi(n), attack: 0.5, hold: 1.8, release: 1.6, peak: 0.05, lowpass: 1000 });
      note(r.ctx, r.out, { type: 'sine', freq: midi(n - 12), attack: 0.3, hold: 2, release: 1.4, peak: 0.07 });
    }
    // A bright bell on top of the first chord tone, like a fanfare's last note.
    note(r.ctx, r.out, { freq: midi(CHORDS[(i - 1) % CHORDS.length]![3]! + 12), attack: 0.01, release: 1.8, peak: 0.04 });
  }, true);
  return r.stop;
}

/** Mafia victory: a low minor motif on soft plucks over a dark string pad (A minor). */
export function defeat(r: Rig): () => void {
  const MOTIF = [57, 60, 64, 62, 60, 57, 55, 57];
  r.every(7000, 7000, () => {
    note(r.ctx, r.out, { type: 'sawtooth', freq: midi(33), attack: 1.2, hold: 4, release: 1.8, peak: 0.05, lowpass: 450 });
    note(r.ctx, r.out, { type: 'sawtooth', freq: midi(45), attack: 1.5, hold: 3.6, release: 1.8, peak: 0.03, lowpass: 600 });
    MOTIF.forEach((n, k) => note(r.ctx, r.out, { type: 'triangle', freq: midi(n - 12), at: 0.4 + k * 0.8, attack: 0.01, release: 1.4, peak: 0.12, lowpass: 1400 }));
  }, true);
  return r.stop;
}
