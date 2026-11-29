import { motion, useReducedMotion } from 'framer-motion';
import { FogBank } from '../Fog';
import { rand } from '../rand';
import { CinematicShell, fx, IMPACT_AT, Slide } from './Shell';
import { Silhouette } from './Silhouette';

const RIPPLES = Array.from({ length: 16 }, (_, i) => ({ x: 4 + rand(i) * 150, y: 57.5 + rand(i + 40) * 10, w: 5 + rand(i + 80) * 12 }));
const POSTS = Array.from({ length: 17 }, (_, i) => 4 + i * 9.6);
const RING = { transformBox: 'fill-box', transformOrigin: 'center' } as const;

/** The Pier: fog on black water, two dock lamps, a lone figure at the railing, a long shadow closes in, a ring on the water. */
export function Pier({ durationMs = 3500 }: { durationMs?: number }) {
  const t = durationMs / 1000;
  const still = !!useReducedMotion();
  const I = IMPACT_AT;
  const ring = (rx: number, ry: number, from: number, at: number, end: number, peak: number) => (
    <motion.ellipse
      cx="93" cy="62.5" rx={rx} ry={ry} fill="none" stroke="#c8d0da" strokeWidth="0.45"
      style={still ? { ...RING, scale: 1, opacity: peak } : RING}
      {...(still ? {} : { initial: { scale: from, opacity: 0 }, animate: { scale: [from, from, 1.1], opacity: [0, peak, 0] }, transition: { duration: t, times: [0, at, end] } })}
    />
  );
  return (
    <CinematicShell id="pier" durationMs={durationMs} still={still} cutAt={0.9} origin="58% 62%" overlay={<FogBank y={64} height={34} opacity={0.3} color="150, 160, 175" slow />}>
      <defs>
        <linearGradient id="pier-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0a0d16" /><stop offset="1" stopColor="#3a4150" /></linearGradient>
        <linearGradient id="pier-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#202a36" /><stop offset="1" stopColor="#06090d" /></linearGradient>
        <radialGradient id="pier-glow"><stop offset="0" stopColor="#ffe1a0" stopOpacity="0.85" /><stop offset="1" stopColor="#ffe1a0" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="160" height="58" fill="url(#pier-sky)" />
      <circle cx="116" cy="20" r="6.5" fill="#cfd3da" opacity="0.5" />
      <circle cx="116" cy="20" r="16" fill="url(#pier-glow)" opacity="0.18" />
      <path d="M0 58V48H10V44H24V50H34V42H40V50H56V46H70V52H84V47H92L96 38V47H112V50H126V44H138V49H150V45H160V58Z" fill="#171c27" />
      <path d="M100 47V30L124 36M100 30L96 47M124 36V45" stroke="#10131b" strokeWidth="0.6" fill="none" />
      <rect y="56" width="160" height="14" fill="url(#pier-water)" />
      <path d="M112 57H120M110 60H122M108 63.5H124" stroke="#cfd3da" strokeWidth="0.7" opacity="0.25" />
      {RIPPLES.map((r, i) => <path key={i} d={`M${r.x} ${r.y}h${r.w}`} stroke="#8a97a8" strokeWidth="0.35" opacity="0.2" />)}
      <path d="M0 63.5H160" stroke="#07080b" strokeWidth="1.1" />
      {POSTS.map((x) => <path key={x} d={`M${x} 56.5V70`} stroke="#07080b" strokeWidth="1" />)}
      <rect y="70" width="160" height="20" fill="#14100d" />
      {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M0 ${72 + i * 3.6}H160`} stroke="#050403" strokeWidth="0.35" opacity="0.8" />)}
      <path d="M0 70H160" stroke="#3a2a22" strokeWidth="0.5" opacity="0.8" />
      {/* two dock lamps; the near one gutters at the strike */}
      {[{ x: 22, out: false }, { x: 138, out: true }].map(({ x, out }) => (
        <g key={x}>
          <path d={`M${x} 71V34`} stroke="#050403" strokeWidth="0.9" />
          <path d={`M${x - 2.2} 34H${x + 2.2}L${x + 1.4} 31H${x - 1.4}Z`} fill="#050403" />
          <motion.g {...fx(still, t, out ? [1, 0.7, 1, 0.9, 1, 0.1, 0] : [1, 1, 1, 1, 1, 1, 1], [0, 0.2, 0.3, 0.5, 0.7, I, 1], out ? 5 : 0)}>
            <circle cx={x} cy="33" r="17" fill="url(#pier-glow)" opacity="0.7" />
            <circle cx={x} cy="32.6" r="1.6" fill="#fff2c8" />
            <ellipse cx={x} cy="78" rx="20" ry="3.2" fill="url(#pier-glow)" opacity="0.4" />
          </motion.g>
        </g>
      ))}
      {/* a long shadow slides along the deck toward the railing */}
      <motion.g {...fx(still, t, [0, 0, 0.8, 0.8, 0], [0, 0.2, 0.5, I, 0.88], 3)}>
        <Slide still={still} t={t} values={['-40 0', '-40 0', '8 0', '8 0']} times={[0, 0.2, 0.62, 1]} stillIdx={2}>
          <path d="M20 79L66 76L72 78L40 86L22 86Z" fill="#000" opacity="0.65" />
        </Slide>
      </motion.g>
      {/* the figure at the railing, gone at the strike */}
      <motion.g {...fx(still, t, [1, 1, 1, 0, 0], [0, 0.6, I, I + 0.05, 1], 3)}>
        <g transform="translate(82 22.6) scale(0.7)"><Silhouette fill="#050608" hat /></g>
      </motion.g>
      {ring(13, 2.1, 0.15, I, 0.95, 0.8)}
      {ring(7, 1.2, 0.1, I + 0.03, 0.92, 0.9)}
      <motion.g {...fx(still, t, [0, 0, 1], [0, I + 0.02, 0.9], 2)}>
        <path d="M89.6 62.2Q93 60 96.4 62.2Q93 63.6 89.6 62.2ZM91 61.6Q93 59.6 95 61.6Z" fill="#050608" />
      </motion.g>
    </CinematicShell>
  );
}
