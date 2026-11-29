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

/** Lobby and the opening of the story: E minor, in the style of "Midnight on Mulberry Street". A B A, 24 bars at 58 bpm. */
const lobbyA = [
  bar('Em', [0,71,1], [1,76,1], [2,79,1]),
  bar('C', [0,79,2], [2,76,1]),
  bar('Am', [0,81,1.5], [1.5,79,0.5], [2,76,1]),
  bar('B7', [0,75,1], [1,78,1], [2,75,1]),
  bar('Em', [0,76,2], [2,74,1]),
  bar('Am', [0,72,1], [1,76,1], [2,72,1]),
  bar('B7', [0,71,2], [2,75,1]),
  bar('Em', [0,76,3]),
];
const lobbyB = [
  bar('G', [0,79,2], [2,83,1]),
  bar('D', [0,81,1], [1,78,1], [2,74,1]),
  bar('C', [0,79,1.5], [1.5,76,0.5], [2,72,1]),
  bar('B7', [0,78,2], [2,75,1]),
  bar('Am', [0,76,1], [1,72,1], [2,69,1]),
  bar('Em', [0,71,1], [1,74,1], [2,76,1]),
  bar('B7', [0,78,1.5], [1.5,75,0.5], [2,71,1]),
  bar('Em', [0,76,3]),
];

/** Daytime (discussion, morning headline): G minor, same band and mood, a touch lighter. A B A, 24 bars at 62 bpm. */
const dayA = [
  bar('Gm', [0,74,1], [1,70,1], [2,74,1]),
  bar('Eb', [0,75,2], [2,79,1]),
  bar('Cm', [0,77,1.5], [1.5,75,0.5], [2,72,1]),
  bar('D7', [0,78,1], [1,74,1], [2,72,1]),
  bar('Gm', [0,70,1], [1,74,1], [2,79,1]),
  bar('Cm', [0,77,2], [2,75,1]),
  bar('D7', [0,74,1.5], [1.5,72,0.5], [2,69,1]),
  bar('Gm', [0,67,3]),
];
const dayB = [
  bar('Bb', [0,74,2], [2,77,1]),
  bar('F', [0,77,1], [1,74,1], [2,72,1]),
  bar('Eb', [0,75,2], [2,70,1]),
  bar('D7', [0,78,2], [2,74,1]),
  bar('Cm', [0,75,1], [1,72,1], [2,75,1]),
  bar('Gm', [0,74,1.5], [1.5,70,0.5], [2,74,1]),
  bar('D7', [0,72,1], [1,69,1], [2,66,1]),
  bar('Gm', [0,67,3]),
];

/** Town victory: C major / A minor, brighter but the same mandolin-and-accordion sound. A B A B, 32 bars at 66 bpm. */
const townA = [
  bar('C', [0,79,1], [1,76,1], [2,72,1]),
  bar('Am', [0,76,2], [2,81,1]),
  bar('F', [0,81,1.5], [1.5,79,0.5], [2,77,1]),
  bar('G7', [0,79,1], [1,83,1], [2,79,1]),
  bar('C', [0,84,2], [2,79,1]),
  bar('F', [0,81,1], [1,77,1], [2,81,1]),
  bar('G7', [0,79,1.5], [1.5,77,0.5], [2,74,1]),
  bar('C', [0,72,3]),
];
const townB = [
  bar('Am', [0,76,1], [1,81,1], [2,76,1]),
  bar('Dm', [0,77,2], [2,81,1]),
  bar('E7', [0,80,1.5], [1.5,76,0.5], [2,71,1]),
  bar('Am', [0,81,2], [2,76,1]),
  bar('F', [0,77,1], [1,81,1], [2,84,1]),
  bar('C', [0,79,2], [2,76,1]),
  bar('G7', [0,74,1], [1,77,1], [2,79,1]),
  bar('C', [0,72,3]),
];

/** A slow, romantic waltz for the night (B minor): long singing notes, wide leaps, then a stepwise climb. Original tune. A B A, 24 bars at 52 bpm. */
const loveA = [
  bar('Bm', [0,78,2], [2,74,1]),
  bar('G', [0,79,1.5], [1.5,78,0.5], [2,74,1]),
  bar('Em', [0,76,2], [2,71,1]),
  bar('F#7', [0,73,1], [1,76,1], [2,78,1]),
  bar('Bm', [0,83,2], [2,81,1]),
  bar('Em', [0,79,1], [1,76,1], [2,79,1]),
  bar('F#7', [0,78,1.5], [1.5,76,0.5], [2,73,1]),
  bar('Bm', [0,74,3]),
];
const loveB = [
  bar('D', [0,81,2], [2,78,1]),
  bar('A', [0,76,1], [1,81,1], [2,85,1]),
  bar('G', [0,83,2], [2,79,1]),
  bar('F#7', [0,81,1.5], [1.5,78,0.5], [2,76,1]),
  bar('Em', [0,79,1], [1,76,1], [2,71,1]),
  bar('Bm', [0,74,2], [2,78,1]),
  bar('F#7', [0,76,1], [1,73,1], [2,70,1]),
  bar('Bm', [0,71,3]),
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
    id: 'serenade',
    title: 'Lamplight Serenade',
    bpm: 52,
    seed: 61,
    stabs: 0.08,
    levels: { lead: 0.58, accordion: 0.32, pad: 0.24, bass: 0.5 },
    moods: ['night'],
    sections: [
      { bars: loveA, lead: 'mandolin' },
      { bars: loveB, lead: 'both' },
      { bars: loveA, lead: 'accordion' },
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
    id: 'lobby',
    title: 'Back Room Lamplight',
    bpm: 58,
    seed: 41,
    stabs: 0.1,
    levels: { lead: 0.55, accordion: 0.3, pad: 0.22, bass: 0.5 },
    moods: ['lobby'],
    sections: [
      { bars: lobbyA, lead: 'mandolin' },
      { bars: lobbyB, lead: 'both' },
      { bars: lobbyA, lead: 'accordion' },
    ],
  },
  {
    id: 'day',
    title: 'Morning Edition',
    bpm: 62,
    seed: 53,
    stabs: 0.1,
    levels: { lead: 0.55, accordion: 0.3, pad: 0.22, bass: 0.5 },
    moods: ['day'],
    sections: [
      { bars: dayA, lead: 'mandolin' },
      { bars: dayB, lead: 'both' },
      { bars: dayA, lead: 'accordion' },
    ],
  },
  {
    id: 'town',
    title: 'Dawn Over the Docks',
    bpm: 66,
    seed: 37,
    stabs: 0.1,
    levels: { lead: 0.55, accordion: 0.3, pad: 0.22, bass: 0.5 },
    moods: ['town'],
    sections: [
      { bars: townA, lead: 'mandolin' },
      { bars: townB, lead: 'both' },
      { bars: townA, lead: 'accordion' },
      { bars: townB, lead: 'both' },
    ],
  },
];
