import { motion, useReducedMotion } from 'framer-motion';
import './art/art.css';
import { AlleyBackdrop, SwingingBulb } from './art/Alley';
import { Grain, Vignette } from './art/Cinematic';
import { Puffs } from './art/Fog';

/** A man in coat and fedora, feet at y=82. Shoulders are ±9 wide (the staging test relies on it). */
function Figure({ x, hat, fill }: { x: number; hat?: boolean; fill: string }) {
  return (
    <g fill={fill} transform={`translate(${x} 0)`}>
      <ellipse cx="0" cy="43.2" rx="3.3" ry="3.9" />
      <rect x="-1.6" y="45.5" width="3.2" height="3" />
      <path d="M-9 50.5 Q-9 48.4 -5 47.8 L-1.8 47.2 H1.8 L5 47.8 Q9 48.4 9 50.5 L9.2 66 L10 82 H-10 L-9.2 66 Z" />
      <path d="M-6.4 52 L-7.2 74 M6.4 52 L7.2 74" stroke="#1c1612" strokeWidth="0.5" fill="none" />
      <path d="M-9 41 Q0 38.6 9 41 Q0 43.4 -9 41 Z M-4.8 40.6 Q-5 34.2 0 33.6 Q5 34.2 4.8 40.6 Z" />
      <path d="M-4.7 39.6 H4.7" stroke="#3a2a22" strokeWidth="1" />
      {hat && <path d="M-9 50.5 Q-9 48.4 -5 47.8 M9 50.5 Q9 48.4 5 47.8" stroke="#f3d98b" strokeOpacity="0.35" strokeWidth="0.5" fill="none" />}
    </g>
  );
}

export const VICTIM_X = 100;
/**
 * The attacker's path in viewBox units (the frame is 160 wide, shoulders ±9). He fades in at once inside the
 * alley mouth, stalks toward the victim, pauses, then lunges beside them. Never off-screen while visible.
 */
export const ATTACKER = {
  x: [50, 50, 66, 74, 90, 92, 92],
  opacity: [0, 1, 1, 1, 1, 0, 0],
  times: [0, 0.16, 0.56, 0.72, 0.82, 0.92, 1],
} as const;

/**
 * Reusable murder cinematic (it never shows a name; the headline follows separately). A brick alley, a single
 * swinging bulb, the shadow figure stalking in with a long shadow behind him, the lunge, the bulb gutters and the
 * screen cuts to black. No gore.
 */
export function DeathCinematic({ durationMs = 3500 }: { durationMs?: number }) {
  const t = durationMs / 1000;
  const still = useReducedMotion();
  const final = ATTACKER.x[3]!;
  return (
    <div data-testid="death-cinematic" data-art="alley" className="tv-art absolute inset-0 overflow-hidden bg-noir" aria-hidden>
      <motion.div className="absolute inset-0" initial={{ scale: 1 }} animate={{ scale: 1.09 }} transition={{ duration: t, ease: 'easeIn' }} style={{ transformOrigin: '65% 60%' }}>
        <svg className="h-full w-full" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice">
          <AlleyBackdrop />
          <motion.g animate={{ opacity: [1, 1, 0.2, 1, 0.1, 0.6, 0] }} transition={{ duration: t, times: [0, 0.5, 0.58, 0.64, 0.76, 0.84, 1] }}>
            <SwingingBulb />
          </motion.g>
          {/* The victim waits under the bulb, then is gone. */}
          <motion.g animate={{ opacity: [1, 1, 1, 0.9, 0] }} transition={{ duration: t, times: [0, 0.6, 0.72, 0.8, 0.9] }}>
            <Figure x={VICTIM_X} fill="#0a0807" />
            <path d={`M${VICTIM_X - 6} 83 L${VICTIM_X - 34} 87 L${VICTIM_X - 31} 89 L${VICTIM_X + 7} 84.5 Z`} fill="#000" opacity="0.45" />
          </motion.g>
          {/* The shadow figure stalks closer and lunges. Framer's `x` on an SVG <g> sets an attribute, not a transform,
              hence SMIL for the walk and framer for the fade. His shadow trails long behind him, away from the bulb. */}
          <motion.g animate={{ opacity: [...ATTACKER.opacity] }} transition={{ duration: t, times: [...ATTACKER.times] }}>
            <g transform={still ? `translate(${final} 0)` : undefined}>
              {!still && (
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  values={ATTACKER.x.map((x) => `${x} 0`).join(';')}
                  keyTimes={ATTACKER.times.join(';')}
                  dur={`${t}s`}
                  fill="freeze"
                />
              )}
              <path d="M-7 83 L-56 87.5 L-53 89.5 L8 84.5 Z" fill="#000" opacity="0.7" />
              <Figure x={0} hat fill="#000" />
            </g>
          </motion.g>
          <motion.ellipse cx="88" cy="84" rx="30" ry="2.4" fill="#000" animate={{ opacity: [0, 0.6, 0.8, 0] }} transition={{ duration: t, times: [0, 0.5, 0.8, 1] }} />
        </svg>
        <Puffs n={3} size={9} rate="steam" alpha={0.18} className="bottom-[8%] left-[14%] h-[30vw] w-[24vw]" />
      </motion.div>
      <Vignette />
      <Grain opacity={0.12} />
      <motion.div className="absolute inset-0 bg-black" initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 1] }} transition={{ duration: t, times: [0, 0.82, 1] }} />
    </div>
  );
}
