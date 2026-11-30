import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import '../art.css';
import { Grain, Vignette } from '../Cinematic';

/** Where in the run every cinematic lands its beat (2.7 s of 3.5 s), so one murder sting delay fits them all. */
export const IMPACT_AT = 0.77;

/** Keyframes for one animated property; under reduced motion the value at `stillIdx` is simply held. */
export function fx(still: boolean, t: number, values: number[], times: number[], stillIdx: number, prop: 'opacity' | 'scale' = 'opacity') {
  return still ? { style: { [prop]: values[stillIdx] } } : { animate: { [prop]: values }, transition: { duration: t, times } };
}

interface SlideProps {
  still: boolean;
  t: number;
  values: string[];
  times: number[];
  stillIdx: number;
  type?: 'translate' | 'scale' | 'rotate';
  children: ReactNode;
}

/**
 * SMIL movement (framer's x on an SVG <g> sets an attribute, not a transform). Under reduced motion no
 * animation element is rendered and the group sits at its still value.
 */
export function Slide({ still, t, values, times, stillIdx, type = 'translate', children }: SlideProps) {
  return (
    <g transform={still ? `${type}(${values[stillIdx]})` : undefined}>
      {!still && <animateTransform attributeName="transform" type={type} values={values.join(';')} keyTimes={times.join(';')} dur={`${t}s`} fill="freeze" />}
      {children}
    </g>
  );
}

export interface ShellProps {
  id: string;
  durationMs: number;
  still: boolean;
  children: ReactNode;
  /** HTML layered over the drawing (fog banks). */
  overlay?: ReactNode;
  /** The black cut starts here (fraction of the run). */
  cutAt?: number;
  origin?: string;
}

/** Common cinematic frame: slow push-in, vignette, film grain and the cut to black at the end. No gore, no names. */
export function CinematicShell({ id, durationMs, still, children, overlay, cutAt = 0.84, origin = '60% 60%' }: ShellProps) {
  const t = durationMs / 1000;
  return (
    <div data-testid="death-cinematic" data-art={id} data-still={still ? 'true' : undefined} className="tv-art absolute inset-0 overflow-hidden bg-noir" aria-hidden>
      <motion.div className="absolute inset-0" initial={{ scale: 1 }} animate={{ scale: still ? 1.03 : 1.08 }} transition={{ duration: still ? 0 : t, ease: 'easeIn' }} style={{ transformOrigin: origin }}>
        <svg className="h-full w-full" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice">{children}</svg>
        {overlay}
      </motion.div>
      <Vignette />
      <Grain opacity={0.12} />
      {!still && <motion.div data-testid="blackout" className="absolute inset-0 bg-black" initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 1] }} transition={{ duration: t, times: [0, cutAt, 1] }} />}
    </div>
  );
}
