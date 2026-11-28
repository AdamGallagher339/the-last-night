import type { ReactNode } from 'react';

/** Smoke: soft drifting puffs. Decorative. */
export function Smoke({ className = '' }: { className?: string }) {
  return (
    <div className={`pointer-events-none absolute overflow-hidden ${className}`} aria-hidden>
      {[10, 38, 66].map((left, i) => (
        <div
          key={left}
          className="smoke-puff absolute bottom-0 h-[30%] w-[22%] rounded-full bg-cream/25"
          style={{ left: `${left}%`, animationDelay: `${i * -4.5}s` }}
        />
      ))}
    </div>
  );
}

/** Street lamp with a flickering pool of light. `x` is the left offset in %. */
export function StreetLamp({ x, scale = 1 }: { x: number; scale?: number }) {
  return (
    <svg className="absolute bottom-[14%] h-[52%]" style={{ left: `${x}%`, transform: `scale(${scale})`, transformOrigin: 'bottom' }} viewBox="0 0 80 300" aria-hidden>
      <defs>
        <radialGradient id={`lamp-${x}`}>
          <stop offset="0" stopColor="#f3d98b" stopOpacity="0.85" />
          <stop offset="1" stopColor="#f3d98b" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle className="lamp-glow" cx="40" cy="38" r="70" fill={`url(#lamp-${x})`} />
      <rect x="37" y="50" width="6" height="250" fill="#0d0b0a" />
      <path d="M24 44 L56 44 L50 26 L30 26 Z" fill="#0d0b0a" />
      <rect x="31" y="30" width="18" height="14" fill="#f3d98b" className="lamp-glow" />
    </svg>
  );
}

/** Common scene shell: gradient sky, slow camera drift on the art, vignette, optional smoke. */
export function Frame({ sky, children, art, smoke = false }: { sky: string; art?: ReactNode; children?: ReactNode; smoke?: boolean }) {
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: sky }}>
      <div className="camera-drift absolute inset-0">{art}</div>
      {smoke && <Smoke className="inset-x-0 bottom-0 h-1/2" />}
      <div className="host-vignette" />
      <div className="relative z-40 flex h-full w-full flex-col items-center justify-center px-[6vw] text-center">{children}</div>
    </div>
  );
}
