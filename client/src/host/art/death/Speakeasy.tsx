import { motion, useReducedMotion } from 'framer-motion';
import { BrickPattern } from '../Alley';
import { CinematicShell, fx, IMPACT_AT, Slide } from './Shell';
import { Silhouette } from './Silhouette';

/**
 * The Speakeasy back door: a brick wall and a steel door under a flickering neon sign. The door swings open on warm light,
 * a figure steps out and a second, larger shadow fills the doorway; the door shuts and the sign goes dark.
 */
export function Speakeasy({ durationMs = 3500 }: { durationMs?: number }) {
  const t = durationMs / 1000;
  const still = !!useReducedMotion();
  const I = IMPACT_AT;
  // the sign: steady, stuttering, then dead at the strike
  const sign = fx(still, t, [1, 0.35, 1, 0.5, 1, 0.3, 1, 0.9, 0], [0, 0.08, 0.14, 0.3, 0.36, 0.5, 0.6, I - 0.02, I + 0.02], 0);
  return (
    <CinematicShell id="speakeasy" durationMs={durationMs} still={still} cutAt={0.88} origin="50% 55%">
      <defs>
        <BrickPattern id="spk-bricks" />
        <radialGradient id="spk-neon"><stop offset="0" stopColor="#ff4f8b" stopOpacity="0.7" /><stop offset="1" stopColor="#ff4f8b" stopOpacity="0" /></radialGradient>
        <linearGradient id="spk-spill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffcf7a" stopOpacity="0.85" /><stop offset="1" stopColor="#ffcf7a" stopOpacity="0.05" /></linearGradient>
        <linearGradient id="spk-ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#15110e" /><stop offset="1" stopColor="#050403" /></linearGradient>
      </defs>
      <rect width="160" height="90" fill="#06050a" />
      <rect y="0" width="160" height="78" fill="url(#spk-bricks)" />
      <rect y="0" width="160" height="78" fill="#050309" opacity="0.62" />
      <path d="M12 0V78M148 0V78" stroke="#030203" strokeWidth="2.2" opacity="0.7" />
      <path d="M118 14V60M121 14V62M124 14V60" stroke="#030203" strokeWidth="1.1" />
      <rect y="78" width="160" height="12" fill="url(#spk-ground)" />
      <path d="M0 78H160" stroke="#3a2a22" strokeWidth="0.4" opacity="0.7" />
      {/* the room behind the door, lit gold */}
      <rect x="66" y="30" width="28" height="48" fill="#f3c06a" opacity="0.95" />
      <rect x="66" y="30" width="28" height="48" fill="#3a1d10" opacity="0.35" />
      <path d="M62 29h36v2H62zM64 31v47M96 31v47" stroke="#0a0807" strokeWidth="1.6" />
      {/* the light spilling across the wet ground, then cut off */}
      <motion.path d="M66 78H94L132 90H30Z" fill="url(#spk-spill)" {...fx(still, t, [0, 0, 0.75, 0.8, 0.5, 0], [0, 0.1, 0.18, 0.7, I, I + 0.04], 2)} />
      {/* the figure who steps out into the light, and the shadow that fills the doorway behind */}
      <motion.g {...fx(still, t, [0, 0, 1, 1, 0, 0], [0, 0.2, 0.28, 0.62, 0.7, 1], 2)}>
        <Slide still={still} t={t} values={['70 0', '70 0', '76 0', '96 0', '96 0']} times={[0, 0.2, 0.3, 0.64, 1]} stillIdx={3}>
          <g transform="translate(10 18) scale(0.78)"><Silhouette fill="#0b0705" hat /></g>
          <path d="M-6 79L-44 84L-40 86L2 80Z" fill="#000" opacity="0.5" />
        </Slide>
      </motion.g>
      <motion.g {...fx(still, t, [0, 0, 0.92, 0.92, 0], [0, 0.55, 0.68, I, I + 0.04], 2)}>
        <g transform="translate(80 -4) scale(1.05)"><Silhouette fill="#000" hat /></g>
      </motion.g>
      {/* the steel door, hinged on its left edge: swings open (seen edge-on), shuts at the strike */}
      <g transform="translate(66 0)">
        <Slide still={still} t={t} type="scale" values={['1 1', '1 1', '0.14 1', '0.14 1', '1 1', '1 1']} times={[0, 0.1, 0.2, 0.68, I, 1]} stillIdx={2}>
          <rect x="0" y="30" width="28" height="48" fill="#17181c" />
          <rect x="2.5" y="33" width="23" height="42" fill="none" stroke="#2c2e35" strokeWidth="0.6" />
          <rect x="9" y="38" width="10" height="3" fill="#050506" />
          <circle cx="23" cy="56" r="1.3" fill="#8a7a56" />
          <path d="M0 30H28" stroke="#f3d98b" strokeOpacity="0.2" strokeWidth="0.5" />
        </Slide>
      </g>
      {/* the neon sign: a cocktail glass in a tube frame, its halo and its wet reflection */}
      <motion.g {...sign}>
        <circle cx="120" cy="30" r="22" fill="url(#spk-neon)" />
        <ellipse cx="120" cy="84" rx="14" ry="2.4" fill="#ff4f8b" opacity="0.28" />
      </motion.g>
      <motion.g {...sign}>
        <rect x="108" y="18" width="24" height="24" rx="3" fill="none" stroke="#ff7fae" strokeWidth="0.9" />
        <path d="M114 24H126L120 32ZM120 32V38M116 38H124" fill="none" stroke="#ffc0d6" strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="122" cy="25.4" r="0.9" fill="#ffc0d6" />
      </motion.g>
      <path d="M120 0V18" stroke="#050403" strokeWidth="0.5" />
    </CinematicShell>
  );
}
