import { motion } from 'framer-motion';

/** A silhouette: hat, head, shoulders. `hat` adds the brim for the attacker. */
function Figure({ x, hat, fill }: { x: number; hat?: boolean; fill: string }) {
  return (
    <g fill={fill} transform={`translate(${x} 0)`}>
      <circle cx="0" cy="44" r="4.2" />
      {hat && <path d="M-7 41 h14 l-1 -2 h-12 Z M-4 39 q4 -7 8 0 Z" />}
      <path d="M-9 80 Q-9 50 0 49 Q9 50 9 80 Z" />
    </g>
  );
}

/**
 * Reusable murder cinematic. A dark alley and a street lamp; a shadow figure approaches a silhouette,
 * lunges, the lamp gutters and the screen cuts to black. No gore, no names: the headline follows separately.
 */
export function DeathCinematic({ durationMs = 3500 }: { durationMs?: number }) {
  const t = durationMs / 1000;
  return (
    <div data-testid="death-cinematic" className="absolute inset-0 bg-noir" aria-hidden>
      <svg className="h-full w-full" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="alley-lamp">
            <stop offset="0" stopColor="#f3d98b" stopOpacity="0.75" />
            <stop offset="1" stopColor="#f3d98b" stopOpacity="0" />
          </radialGradient>
          <pattern id="bricks" width="10" height="5" patternUnits="userSpaceOnUse">
            <rect width="10" height="5" fill="#1a1411" />
            <path d="M0 0 H10 M0 2.5 H10 M5 0 V2.5 M0 2.5 V5" stroke="#0d0a08" strokeWidth="0.35" fill="none" />
          </pattern>
        </defs>
        <rect width="160" height="90" fill="#070606" />
        <rect x="0" y="0" width="46" height="82" fill="url(#bricks)" />
        <rect x="114" y="0" width="46" height="82" fill="url(#bricks)" />
        <path d="M46 82 H114 L160 90 H0 Z" fill="#0d0b0a" />
        <motion.g animate={{ opacity: [1, 1, 0.2, 1, 0.1, 0.6, 0] }} transition={{ duration: t, times: [0, 0.5, 0.58, 0.64, 0.76, 0.84, 1] }}>
          <circle cx="104" cy="26" r="34" fill="url(#alley-lamp)" />
          <rect x="102.6" y="26" width="2.8" height="56" fill="#0a0807" />
          <path d="M98 26 h12 l-2 -6 h-8 Z" fill="#0a0807" />
          <rect x="100.5" y="21" width="7" height="5" fill="#f3d98b" />
        </motion.g>
        {/* The victim waits under the lamp, then is gone. */}
        <motion.g initial={{ x: 0 }} animate={{ opacity: [1, 1, 1, 0.9, 0] }} transition={{ duration: t, times: [0, 0.6, 0.72, 0.8, 0.9] }}>
          <Figure x={100} fill="#0a0807" />
        </motion.g>
        {/* The shadow figure stalks in from the left and lunges. */}
        <motion.g animate={{ x: [-20, 18, 56, 72, 80], opacity: [0, 1, 1, 1, 0] }} transition={{ duration: t, times: [0, 0.35, 0.62, 0.74, 0.92], ease: 'easeInOut' }}>
          <Figure x={0} hat fill="#000" />
        </motion.g>
        <motion.ellipse
          cx="88" cy="84" rx="30" ry="2.4" fill="#000"
          animate={{ opacity: [0, 0.6, 0.8, 0] }} transition={{ duration: t, times: [0, 0.5, 0.8, 1] }}
        />
      </svg>
      <motion.div className="absolute inset-0 bg-black" initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 1] }} transition={{ duration: t, times: [0, 0.82, 1] }} />
    </div>
  );
}
