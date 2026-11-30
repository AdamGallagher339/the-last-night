import { motion, useReducedMotion } from 'framer-motion';
import './art/art.css';
import { AlleyBackdrop, SwingingBulb } from './art/Alley';
import { Grain, Vignette } from './art/Cinematic';
import { Puffs } from './art/Fog';
import { Motorcar } from './art/death/Motorcar';
import type { CinematicId } from './art/death/pick';
import { Pier } from './art/death/Pier';
import { fx } from './art/death/Shell';
import { Silhouette } from './art/death/Silhouette';
import { Speakeasy } from './art/death/Speakeasy';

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
 * The murder cinematic of the night (it never shows a name; the headline follows separately). `variant` picks one of
 * four scenes, each about 3.5 s with its beat at 77%: the alley, the pier, the speakeasy back door, the motorcar. No gore.
 */
export function DeathCinematic({ durationMs = 3500, variant = 'alley' }: { durationMs?: number; variant?: CinematicId }) {
  if (variant === 'pier') return <Pier durationMs={durationMs} />;
  if (variant === 'speakeasy') return <Speakeasy durationMs={durationMs} />;
  if (variant === 'motorcar') return <Motorcar durationMs={durationMs} />;
  return <Alley durationMs={durationMs} />;
}

/**
 * The alley: a brick alley, a single swinging bulb, the shadow figure stalking in with a long shadow behind him, the
 * lunge, the bulb gutters and the screen cuts to black. Reduced motion holds the moment of the lunge.
 */
function Alley({ durationMs }: { durationMs: number }) {
  const t = durationMs / 1000;
  const still = !!useReducedMotion();
  const final = ATTACKER.x[3]!;
  return (
    <div data-testid="death-cinematic" data-art="alley" data-still={still ? 'true' : undefined} className="tv-art absolute inset-0 overflow-hidden bg-noir" aria-hidden>
      <motion.div className="absolute inset-0" initial={{ scale: 1 }} animate={{ scale: still ? 1.03 : 1.09 }} transition={{ duration: still ? 0 : t, ease: 'easeIn' }} style={{ transformOrigin: '65% 60%' }}>
        <svg className="h-full w-full" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice">
          <AlleyBackdrop />
          <motion.g {...fx(still, t, [1, 1, 0.2, 1, 0.1, 0.6, 0], [0, 0.5, 0.58, 0.64, 0.76, 0.84, 1], 0)}>
            <SwingingBulb />
          </motion.g>
          {/* The victim waits under the bulb, then is gone. */}
          <motion.g {...fx(still, t, [1, 1, 1, 0.9, 0], [0, 0.6, 0.72, 0.8, 0.9], 0)}>
            <Silhouette x={VICTIM_X} fill="#0a0807" />
            <path d={`M${VICTIM_X - 6} 83 L${VICTIM_X - 34} 87 L${VICTIM_X - 31} 89 L${VICTIM_X + 7} 84.5 Z`} fill="#000" opacity="0.45" />
          </motion.g>
          {/* The shadow figure stalks closer and lunges. Framer's `x` on an SVG <g> sets an attribute, not a transform,
              hence SMIL for the walk and framer for the fade. His shadow trails long behind him, away from the bulb. */}
          <motion.g {...fx(still, t, [...ATTACKER.opacity], [...ATTACKER.times], 3)}>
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
              <Silhouette x={0} hat fill="#000" />
            </g>
          </motion.g>
          <motion.ellipse cx="88" cy="84" rx="30" ry="2.4" fill="#000" {...fx(still, t, [0, 0.6, 0.8, 0], [0, 0.5, 0.8, 1], 2)} />
        </svg>
        <Puffs n={3} size={9} rate="steam" alpha={0.18} className="bottom-[8%] left-[14%] h-[30vw] w-[24vw]" />
      </motion.div>
      <Vignette />
      <Grain opacity={0.12} />
      {!still && <motion.div data-testid="blackout" className="absolute inset-0 bg-black" initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 1] }} transition={{ duration: t, times: [0, 0.82, 1] }} />}
    </div>
  );
}
