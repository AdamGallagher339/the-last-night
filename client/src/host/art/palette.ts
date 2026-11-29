/** Film-noir palette shared by every scene (mirrors tailwind: noir, charcoal, brown, gold, burgundy, cream, blood). */
export const C = {
  noir: '#0a0908', charcoal: '#1c1b1a', brown: '#2a1d14', gold: '#b89b5e', burgundy: '#5c1a28', cream: '#ece3cf', blood: '#7a1414',
  lamp: '#f3d98b', window: '#f0cf7a',
} as const;

/** Sky gradients (CSS) used as the base of a `Frame`. */
export const SKY = {
  night: 'linear-gradient(#090a12 0%, #15121a 50%, #2b1d17 100%)',
  deepNight: 'linear-gradient(#06060b 0%, #0d0b10 60%, #1a120e 100%)',
  dusk: 'linear-gradient(#1c1424 0%, #5d3030 45%, #c9803f 100%)',
  dawn: 'linear-gradient(#2d2338 0%, #a9553a 34%, #f0b062 58%, #fbe0a0 74%, #6a3a2a 100%)',
  sepia: 'linear-gradient(#e0b070 0%, #c98a4e 38%, #8c5a36 100%)',
  gloaming: 'linear-gradient(#2d1620 0%, #6a2c32 50%, #d6803c 100%)',
  mist: 'linear-gradient(#2c2e34 0%, #44413f 55%, #5f4f45 100%)',
  ruin: 'linear-gradient(#240910 0%, #4a1219 45%, #130608 100%)',
  indoor: 'radial-gradient(ellipse at 50% 40%, #2a1d14, #070605 80%)',
} as const;

export type Tone = 'night' | 'dusk' | 'dawn' | 'sepia' | 'ruin' | 'mist';

/** Skyline fills from the far haze layer to the near silhouettes, plus the colour of lit windows. */
export const TONES: Record<Tone, { fills: [string, string, string, string]; window: string; haze: string }> = {
  night: { fills: ['#3d3238', '#271f24', '#151113', '#070606'], window: '#f0cf7a', haze: '#3a2a30' },
  dusk: { fills: ['#80504a', '#52323a', '#2c1b20', '#130d10'], window: '#ffd98a', haze: '#7a4040' },
  dawn: { fills: ['#d08a52', '#94503a', '#4c2b26', '#1e1311'], window: '#ffe2a0', haze: '#e6a060' },
  sepia: { fills: ['#c89a64', '#9c6c46', '#6c4832', '#3b291d'], window: '#ffe2a0', haze: '#d8a870' },
  ruin: { fills: ['#4e252b', '#34171c', '#1f0d10', '#0b0507'], window: '#ff4b3a', haze: '#3a141a' },
  mist: { fills: ['#444750', '#2e3037', '#1c1d22', '#0c0c0f'], window: '#e8cf8a', haze: '#4a4a50' },
};
