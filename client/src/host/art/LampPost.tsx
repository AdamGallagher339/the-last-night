export interface LampPostProps {
  /** Centre of the post, % of the frame width. */
  x: number;
  /** Height of the whole post + cone, % of the frame height. */
  h?: number;
  /** Distance from the bottom edge, % of the frame height. */
  bottom?: number;
  /** Light colour. */
  glow?: string;
  /** Show the cone of light (off for daytime). */
  lit?: boolean;
  flicker?: 'a' | 'b';
}

/**
 * Cast-iron street lamp: stepped base, fluted post with collars, scrolled bracket, caged glass lantern, finial,
 * a soft cone of light and a flickering halo.
 */
export function LampPost({ x, h = 62, bottom = 14, glow = '#f3d98b', lit = true, flicker = 'a' }: LampPostProps) {
  const fl = flicker === 'a' ? 'art-flicker' : 'art-flicker-b';
  return (
    <svg className="absolute" style={{ left: `${x}%`, bottom: `${bottom}%`, height: `${h}%`, transform: 'translateX(-50%)' }} viewBox="-130 -40 380 460" overflow="visible" aria-hidden>
      <defs>
        <linearGradient id="lp-cone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={glow} stopOpacity="0.28" />
          <stop offset="1" stopColor={glow} stopOpacity="0" />
        </linearGradient>
        <radialGradient id="lp-halo">
          <stop offset="0" stopColor={glow} stopOpacity="0.8" />
          <stop offset="1" stopColor={glow} stopOpacity="0" />
        </radialGradient>
      </defs>
      {lit && (
        <g className={fl}>
          <path d="M52 62 L-120 418 H240 L68 62 Z" fill="url(#lp-cone)" />
          <circle cx="60" cy="52" r="82" fill="url(#lp-halo)" />
        </g>
      )}
      <g fill="#090807">
        <path d="M34 420 V408 H86 V420 Z M40 408 V396 H80 V408 Z M46 396 L50 384 H70 L74 396 Z" />
        <path d="M54 384 L56 96 H64 L66 384 Z" />
        <rect x="50" y="330" width="20" height="5" rx="2" />
        <rect x="51" y="250" width="18" height="4" rx="2" />
        <rect x="51" y="170" width="18" height="4" rx="2" />
        <path d="M60 130 q-46 6 -48 -34 q0 -14 12 -14 q8 1 6 10 q-1 8 -8 6" fill="none" stroke="#090807" strokeWidth="4" strokeLinecap="round" />
        <path d="M60 130 q46 6 48 -34 q0 -14 -12 -14 q-8 1 -6 10 q1 8 8 6" fill="none" stroke="#090807" strokeWidth="4" strokeLinecap="round" />
        <path d="M38 76 H82 L76 66 H44 Z" />
        <path d="M44 66 L56 28 H64 L76 66 Z" opacity="0" />
        <path d="M42 36 H78 L68 18 H52 Z" />
        <path d="M58 18 V6 q2 -6 4 0 V18 Z" />
        <circle cx="60" cy="5" r="3.5" />
      </g>
      <rect className={fl} x="46" y="38" width="28" height="36" fill={glow} />
      <path d="M46 38 V74 M60 38 V74 M74 38 V74 M46 56 H74" stroke="#090807" strokeWidth="2.5" fill="none" />
      <rect x="46" y="38" width="28" height="36" fill="none" stroke="#090807" strokeWidth="3" />
    </svg>
  );
}

/** The glow of a lamp lying on wet ground: a stretched, flickering streak. `x` is the centre in % of width. */
export function LampReflection({ x, y = 90, w = 7, h = 22, glow = '243, 217, 139' }: { x: number; y?: number; w?: number; h?: number; glow?: string }) {
  return (
    <div
      className="art-flicker pointer-events-none absolute"
      style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%`, transform: 'translate(-50%, -20%)', background: `radial-gradient(ellipse 50% 50% at 50% 30%, rgba(${glow}, 0.5), rgba(${glow}, 0.16) 55%, transparent 80%)` }}
      aria-hidden
    />
  );
}
