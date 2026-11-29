import { rand } from './rand';

/** The moon: soft halo, disc and a few craters. `x`/`y` are % of the frame. */
export function Moon({ x = 76, y = 18, size = 9, tint = '#f3ead2' }: { x?: number; y?: number; size?: number; tint?: string }) {
  return (
    <svg className="absolute" style={{ left: `${x}%`, top: `${y}%`, width: `${size * 3.4}vw`, transform: 'translate(-50%, -50%)' }} viewBox="-170 -170 340 340" aria-hidden>
      <defs>
        <radialGradient id="moon-halo">
          <stop offset="0.25" stopColor={tint} stopOpacity="0.38" />
          <stop offset="1" stopColor={tint} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle r="170" fill="url(#moon-halo)" />
      <circle r="50" fill={tint} />
      <g fill="#c9bfa4" opacity="0.55">
        <circle cx="-14" cy="-10" r="11" />
        <circle cx="16" cy="14" r="8" />
        <circle cx="-4" cy="26" r="5" />
        <circle cx="20" cy="-22" r="5" />
      </g>
      <path d="M-10 -50a50 50 0 1 0 0 100a38 50 0 1 1 0 -100z" fill="#0a0908" opacity="0.18" />
    </svg>
  );
}

/** Stars in two groups that twinkle out of step. Few elements: two paths. */
export function Stars({ count = 70, className = 'inset-x-0 top-0 h-[55%]' }: { count?: number; className?: string }) {
  const a: string[] = [];
  const b: string[] = [];
  for (let i = 0; i < count; i++) {
    const x = rand(i * 3 + 1) * 1600;
    const y = rand(i * 3 + 2) * 600;
    const s = 1 + rand(i * 3 + 3) * 2.2;
    (i % 2 ? a : b).push(`M${x.toFixed(0)} ${y.toFixed(0)}h${s.toFixed(1)}v${s.toFixed(1)}h-${s.toFixed(1)}z`);
  }
  return (
    <svg className={`absolute ${className}`} viewBox="0 0 1600 600" preserveAspectRatio="none" aria-hidden>
      <path className="art-twinkle-a" d={a.join('')} fill="#f3ead2" />
      <path className="art-twinkle-b" d={b.join('')} fill="#f3ead2" opacity="0.8" />
    </svg>
  );
}

const CLOUDS = [
  { x: 6, y: 10, w: 34, h: 7, o: 0.5 },
  { x: 48, y: 22, w: 42, h: 8, o: 0.4 },
  { x: 24, y: 34, w: 30, h: 5, o: 0.35 },
  { x: 70, y: 6, w: 26, h: 5, o: 0.45 },
];

/** Cloud banks drifting across the sky: soft radial gradients, no filters. */
export function Clouds({ color = '40, 38, 46', className = 'inset-0' }: { color?: string; className?: string }) {
  return (
    <div className={`absolute ${className}`} aria-hidden>
      {CLOUDS.map((c, i) => (
        <div key={i} className="art-cloud absolute" style={{ left: `${c.x}%`, top: `${c.y}%`, width: `${c.w}%`, height: `${c.h}%`, animationDelay: `${i * -17}s` }}>
          <div className="h-full w-full" style={{ background: `radial-gradient(ellipse closest-side at 50% 50%, rgba(${color}, ${c.o}) 0%, rgba(${color}, 0) 100%)` }} />
        </div>
      ))}
    </div>
  );
}

/** Slowly turning shafts of light behind the horizon. `y` is the centre, in % from the top. */
export function SunRays({ y = 62, color = '255, 222, 150', size = 150 }: { y?: number; color?: string; size?: number }) {
  return (
    <div className="absolute left-1/2 overflow-visible" style={{ top: `${y}%`, width: `${size}vw`, height: `${size}vw`, transform: 'translate(-50%, -50%)' }} aria-hidden>
      <div
        className="art-rays h-full w-full"
        style={{
          background: `repeating-conic-gradient(rgba(${color}, 0.30) 0deg 5deg, rgba(${color}, 0) 5deg 15deg)`,
          WebkitMaskImage: 'radial-gradient(circle, #000 0%, transparent 62%)',
          maskImage: 'radial-gradient(circle, #000 0%, transparent 62%)',
        }}
      />
    </div>
  );
}

/** The sun disc with a warm halo. */
export function SunDisc({ x = 50, y = 56, size = 17, className = '' }: { x?: number; y?: number; size?: number; className?: string }) {
  return (
    <div
      className={`absolute rounded-full ${className}`}
      style={{
        left: `${x}%`, top: `${y}%`, width: `${size}vw`, height: `${size}vw`, transform: 'translate(-50%, -50%)',
        background: 'radial-gradient(circle, #fffbe6 0%, #ffe9a8 38%, #ffcf78 62%, rgba(255, 190, 110, 0) 72%)',
      }}
      aria-hidden
    />
  );
}

/** A few birds crossing the dawn. */
export function Birds({ className = 'left-[18%] top-[22%] w-[14vw]' }: { className?: string }) {
  return (
    <svg className={`art-cloud absolute ${className}`} viewBox="0 0 160 60" aria-hidden>
      <path d="M10 30q8 -10 16 0q8 -10 16 0M60 14q6 -8 12 0q6 -8 12 0M100 38q7 -9 14 0q7 -9 14 0" fill="none" stroke="#2a1a14" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
