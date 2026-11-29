import type { ReactNode } from 'react';

/** Skin tones used across the set (light to deep). */
export const SKIN = { fair: '#ecc9a6', warm: '#dcae82', tan: '#c08c60', brown: '#94643f', deep: '#6d4630' } as const;

export interface BustProps {
  /** Backdrop colour behind the figure. */
  bg: string;
  skin: string;
  /** Jacket / dress colour on the shoulders. */
  cloth: string;
  /** Drawn behind the head (long hair, hat back, collar). */
  back?: ReactNode;
  /** Drawn over the shoulders, under the head (shirt, tie, lapels). */
  outfit?: ReactNode;
  /** Drawn over the face (hair fringe, hat, glasses, moustache). */
  front?: ReactNode;
  lips?: string;
  brow?: string;
  /** Adds a shadow of stubble across the jaw. */
  stubble?: boolean;
}

/** Shared head-and-shoulders construction so every portrait reads at the same scale (100 x 120). */
export function Bust({ bg, skin, cloth, back, outfit, front, lips = '#8a463c', brow = '#2a1d14', stubble }: BustProps) {
  return (
    <>
      <rect width="100" height="120" fill={bg} />
      <ellipse cx="50" cy="62" rx="44" ry="52" fill="#000" opacity="0.18" />
      {back}
      <path d="M6 121C6 94 24 83 50 83s44 11 44 38Z" fill={cloth} />
      {outfit}
      <rect x="43" y="66" width="14" height="20" fill={skin} />
      <path d="M43 78q7 6 14 0v-5h-14Z" fill="#000" opacity="0.18" />
      <circle cx="33.5" cy="52" r="3.2" fill={skin} />
      <circle cx="66.5" cy="52" r="3.2" fill={skin} />
      <ellipse cx="50" cy="49" rx="16.5" ry="20" fill={skin} />
      {stubble && <path d="M34 54q0 18 16 20q16-2 16-20q-4 10-16 10t-16-10Z" fill="#1a120c" opacity="0.28" />}
      <path d="M38.5 44.5l7-1M54.5 43.5l7 1" stroke={brow} strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="42.5" cy="49" r="1.7" fill="#17110c" />
      <circle cx="57.5" cy="49" r="1.7" fill="#17110c" />
      <path d="M50 50q-2 6 1 8" stroke="#000" strokeOpacity="0.25" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <path d="M44.5 62q5.5 3.2 11 0" stroke={lips} strokeWidth="2" fill="none" strokeLinecap="round" />
      {front}
    </>
  );
}
