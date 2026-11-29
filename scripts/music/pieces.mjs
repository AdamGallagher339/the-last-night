// The three original waltzes: written for this project, not derived from any existing piece.
// A bar is { chord, mel: [[beat, midi, beats], ...] }. Three beats to the bar, one chord per bar.
// `lead` says who plays the tune in a section: 'mandolin', 'accordion' or 'both'.

const bar = (chord, ...mel) => ({ chord, mel });

/** Night turns and nightfall: A minor, slow and brooding. A B A'. 24 bars at 54 bpm = 80 s. */
const nightA = [
  bar('Am', [0, 76, 2], [2, 72, 1]),
  bar('F', [0, 77, 1.5], [1.5, 76, 0.5], [2, 72, 1]),
  bar('Dm', [0, 74, 2], [2, 69, 1]),
  bar('E7', [0, 68, 1], [1, 71, 1], [2, 74, 1]),
  bar('Am', [0, 76, 2], [2, 79, 1]),
  bar('Dm', [0, 77, 1.5], [1.5, 76, 0.5], [2, 74, 1]),
  bar('E7', [0, 71, 1.5], [1.5, 68, 0.5], [2, 71, 1]),
  bar('Am', [0, 69, 3]),
];
const nightB = [
  bar('C', [0, 79, 2], [2, 76, 1]),
  bar('G', [0, 79, 1], [1, 77, 1], [2, 74, 1]),
  bar('F', [0, 77, 2], [2, 81, 1]),
  bar('E7', [0, 80, 2], [2, 76, 1]),
  bar('Dm', [0, 77, 1], [1, 74, 1], [2, 77, 1]),
  bar('Am', [0, 76, 1.5], [1.5, 72, 0.5], [2, 76, 1]),
  bar('E7', [0, 74, 1], [1, 71, 1], [2, 68, 1]),
  bar('Am', [0, 69, 3]),
];

/** Mafia victory: D minor, slower and lower. A B A. 24 bars at 48 bpm = 90 s. */
const mafiaA = [
  bar('Dm', [0, 69, 1], [1, 74, 2]),
  bar('Bb', [0, 74, 1.5], [1.5, 72, 0.5], [2, 70, 1]),
  bar('Gm', [0, 70, 2], [2, 67, 1]),
  bar('A7', [0, 69, 1], [1, 73, 1], [2, 76, 1]),
  bar('Dm', [0, 77, 2], [2, 74, 1]),
  bar('Gm', [0, 74, 1], [1, 70, 1], [2, 67, 1]),
  bar('A7', [0, 69, 1.5], [1.5, 73, 0.5], [2, 69, 1]),
  bar('Dm', [0, 62, 3]),
];
const mafiaB = [
  bar('Gm', [0, 67, 2], [2, 70, 1]),
  bar('Dm', [0, 69, 2], [2, 65, 1]),
  bar('Bb', [0, 70, 1], [1, 74, 1], [2, 72, 1]),
  bar('A7', [0, 69, 2], [2, 73, 1]),
  bar('Gm', [0, 74, 1.5], [1.5, 72, 0.5], [2, 70, 1]),
  bar('Dm', [0, 69, 1], [1, 65, 1], [2, 69, 1]),
  bar('A7', [0, 73, 1], [1, 76, 1], [2, 79, 1]),
  bar('Dm', [0, 77, 2], [2, 76, 1]),
];

/** Town victory: C major, lighter and a little quicker. A B A B. 32 bars at 76 bpm = 76 s. */
const townA = [
  bar('C', [0, 76, 1], [1, 79, 1], [2, 76, 1]),
  bar('G', [0, 74, 2], [2, 71, 1]),
  bar('C', [0, 72, 1], [1, 76, 1], [2, 79, 1]),
  bar('F', [0, 77, 2], [2, 76, 1]),
  bar('C', [0, 79, 1], [1, 76, 1], [2, 72, 1]),
  bar('G7', [0, 74, 1], [1, 77, 1], [2, 74, 1]),
  bar('C', [0, 76, 2], [2, 74, 1]),
  bar('C', [0, 72, 3]),
];
const townB = [
  bar('Am', [0, 81, 2], [2, 79, 1]),
  bar('E7', [0, 80, 1], [1, 76, 1], [2, 80, 1]),
  bar('Am', [0, 81, 1], [1, 76, 1], [2, 72, 1]),
  bar('Dm', [0, 77, 2], [2, 74, 1]),
  bar('G', [0, 79, 1], [1, 74, 1], [2, 71, 1]),
  bar('G7', [0, 77, 1.5], [1.5, 76, 0.5], [2, 74, 1]),
  bar('C', [0, 76, 2], [2, 72, 1]),
  bar('G7', [0, 74, 3]),
];

export const PIECES = [
  {
    id: 'night',
    title: 'Midnight on Mulberry Street',
    bpm: 54,
    seed: 11,
    stabs: 0.1,
    levels: { lead: 0.55, accordion: 0.3, pad: 0.22, bass: 0.5 },
    moods: ['night'],
    sections: [
      { bars: nightA, lead: 'mandolin' },
      { bars: nightB, lead: 'both' },
      { bars: nightA, lead: 'accordion' },
    ],
  },
  {
    id: 'mafia',
    title: 'The Long Table',
    bpm: 48,
    seed: 23,
    stabs: 0,
    levels: { lead: 0.5, accordion: 0.34, pad: 0.3, bass: 0.58 },
    moods: ['mafia'],
    sections: [
      { bars: mafiaA, lead: 'accordion' },
      { bars: mafiaB, lead: 'both' },
      { bars: mafiaA, lead: 'mandolin' },
    ],
  },
  {
    id: 'town',
    title: 'Dawn Over the Docks',
    bpm: 76,
    seed: 37,
    stabs: 0.16,
    levels: { lead: 0.6, accordion: 0.3, pad: 0.15, bass: 0.45 },
    moods: ['town'],
    sections: [
      { bars: townA, lead: 'mandolin' },
      { bars: townB, lead: 'both' },
      { bars: townA, lead: 'both' },
      { bars: townB, lead: 'accordion' },
    ],
  },
];
