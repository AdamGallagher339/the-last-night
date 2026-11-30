import { motion, useReducedMotion } from 'framer-motion';
import { rand } from '../rand';
import { CinematicShell, fx, IMPACT_AT, Slide } from './Shell';
import { Silhouette } from './Silhouette';

const LAMP = { x: 48.8, y: 11.4 } as const; // the front lamp, in the car's own units (the car is 52 wide)
const WINDOWS = Array.from({ length: 46 }, (_, i) => ({ x: 4 + (i % 23) * 7, y: 14 + Math.floor(i / 23) * 12 + rand(i) * 6, on: rand(i + 7) > 0.62 }));

/**
 * The Motorcar: a wet street at night. Headlights sweep the road as a sedan glides in and slows; a lone figure waits at the kerb.
 * Two blinding flares from the lamps, and when the light clears the kerb is empty and the tail lights dim.
 */
export function Motorcar({ durationMs = 3500 }: { durationMs?: number }) {
  const t = durationMs / 1000;
  const still = !!useReducedMotion();
  const I = IMPACT_AT;
  return (
    <CinematicShell id="motorcar" durationMs={durationMs} still={still} cutAt={0.9} origin="70% 62%">
      <defs>
        <linearGradient id="mc-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#090b14" /><stop offset="1" stopColor="#2a2430" /></linearGradient>
        <linearGradient id="mc-road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#191719" /><stop offset="1" stopColor="#060606" /></linearGradient>
        <linearGradient id="mc-beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff0c0" stopOpacity="0.85" /><stop offset="1" stopColor="#fff0c0" stopOpacity="0" /></linearGradient>
        <radialGradient id="mc-flare"><stop offset="0" stopColor="#ffffff" stopOpacity="1" /><stop offset="0.35" stopColor="#ffe9a8" stopOpacity="0.7" /><stop offset="1" stopColor="#ffe9a8" stopOpacity="0" /></radialGradient>
        <radialGradient id="mc-tail"><stop offset="0" stopColor="#ff3b2a" stopOpacity="0.9" /><stop offset="1" stopColor="#ff3b2a" stopOpacity="0" /></radialGradient>
        <radialGradient id="mc-lamp"><stop offset="0" stopColor="#ffd98a" stopOpacity="0.7" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="160" height="90" fill="url(#mc-sky)" />
      <rect y="12" width="160" height="50" fill="#0c0b10" />
      {WINDOWS.map((w, i) => <rect key={i} x={w.x} y={w.y} width="3" height="4" fill={w.on ? '#f0cf7a' : '#15131a'} opacity={w.on ? 0.55 : 1} />)}
      <path d="M0 62H160V90H0Z" fill="url(#mc-road)" />
      <rect y="58" width="160" height="5" fill="#26211f" />
      <path d="M0 63H160" stroke="#8a7a66" strokeWidth="0.3" opacity="0.5" />
      <path d="M0 78H160" stroke="#8a7a66" strokeWidth="0.25" strokeDasharray="5 5" opacity="0.18" />
      {/* a street lamp and its smear on the wet road */}
      <path d="M26 62V28M26 28H31" stroke="#050403" strokeWidth="0.9" fill="none" />
      <circle cx="31" cy="28" r="14" fill="url(#mc-lamp)" />
      <circle cx="31" cy="28.4" r="1.4" fill="#fff2c8" />
      <ellipse cx="31" cy="76" rx="3" ry="12" fill="#ffd98a" opacity="0.12" />
      {/* the figure at the kerb, backlit by the lamps, gone when the flares clear */}
      <motion.g {...fx(still, t, [1, 1, 0, 0], [0, I - 0.03, I + 0.03, 1], 0)}>
        <g transform="translate(143 26.8) scale(0.6)"><Silhouette fill="#050507" hat /></g>
        <path d="M137 76L112 78L112 79.6L139 77.6Z" fill="#000" opacity="0.45" />
      </motion.g>
      {/* the car glides in from the left and slows; its beams sweep the street */}
      <Slide still={still} t={t} values={['-60 62', '-8 62', '40 62', '66 62', '76 62', '76 62']} times={[0, 0.25, 0.5, 0.68, I, 1]} stillIdx={4}>
        <Slide still={still} t={t} type="rotate" values={[`-9 ${LAMP.x} ${LAMP.y}`, `5 ${LAMP.x} ${LAMP.y}`, `0 ${LAMP.x} ${LAMP.y}`, `0 ${LAMP.x} ${LAMP.y}`]} times={[0, 0.35, 0.6, 1]} stillIdx={2}>
          <path d={`M${LAMP.x} ${LAMP.y - 1.5}L120 -6V30L${LAMP.x} ${LAMP.y + 1.5}Z`} fill="url(#mc-beam)" opacity="0.7" />
        </Slide>
        <motion.g {...fx(still, t, [0, 0, 1, 1, 0.1], [0, 0.3, 0.5, 0.9, 1], 2)}>
          <circle cx="3.2" cy="11.8" r="6" fill="url(#mc-tail)" />
          <circle cx="3.2" cy="11.8" r="0.9" fill="#ff7a5a" />
        </motion.g>
        <g transform="scale(0.121)" fill="#0b0a0a">
          <ellipse cx="215" cy="146" rx="205" ry="7" fill="#000" opacity="0.5" />
          <path d="M16 116 L20 88 Q22 80 34 80 L112 78 L118 42 Q120 34 130 34 L262 34 Q272 34 274 42 L284 78 L360 82 Q402 86 408 104 L410 116 Z" />
          <path d="M40 116 a38 38 0 0 1 76 0 Z M298 116 a38 38 0 0 1 76 0 Z" />
          <path d="M126 46 H184 V76 H122 Z M194 46 H260 V76 H194 Z" fill="#2a303c" />
          <path d="M118 42 Q120 34 130 34 L262 34 Q272 34 274 42" fill="none" stroke="#f3d98b" strokeOpacity="0.45" strokeWidth="2" />
          <circle cx="404" cy="94" r="6" fill="#ffe6a0" />
          {[78, 336].map((cx) => <circle key={cx} cx={cx} cy="118" r="27" fill="#050505" stroke="#f3d98b" strokeOpacity="0.2" strokeWidth="2" />)}
        </g>
        {/* two flares from the lamps: a streak and a bloom each time */}
        <motion.g {...fx(still, t, [0, 0, 1, 0.15, 1, 0.25, 0], [0, 0.6, 0.66, 0.7, I - 0.01, 0.84, 0.95], 4)}>
          <circle cx={LAMP.x} cy={LAMP.y} r="13" fill="url(#mc-flare)" />
          <ellipse cx={LAMP.x} cy={LAMP.y} rx="17" ry="0.7" fill="#fff6d8" opacity="0.8" />
        </motion.g>
      </Slide>
    </CinematicShell>
  );
}
