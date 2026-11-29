/** A horizontal bank of fog drifting slowly. `y` is the centre, % from the top. */
export function FogBank({ y = 80, height = 30, opacity = 0.5, color = '210, 200, 190', slow = false }: { y?: number; height?: number; opacity?: number; color?: string; slow?: boolean }) {
  return (
    <div className={`${slow ? 'art-fog-slow' : 'art-fog'} pointer-events-none absolute inset-x-[-10%]`} style={{ top: `${y - height / 2}%`, height: `${height}%` }} aria-hidden>
      <div
        className="h-full w-full"
        style={{ background: `radial-gradient(ellipse 60% 50% at 30% 50%, rgba(${color}, ${opacity}), transparent 70%), radial-gradient(ellipse 55% 45% at 75% 55%, rgba(${color}, ${opacity * 0.85}), transparent 70%)` }}
      />
    </div>
  );
}

/** Rising puffs (cigarette smoke or steam). Positioned by the caller; puffs are radial gradients. */
export function Puffs({ n = 4, size = 14, rate = 'smoke', color = '236, 227, 207', alpha = 0.35, className = '' }: { n?: number; size?: number; rate?: 'smoke' | 'steam'; color?: string; alpha?: number; className?: string }) {
  return (
    <div className={`pointer-events-none absolute ${className}`} aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <div
          key={i}
          className={`${rate === 'steam' ? 'art-steam' : 'art-smoke'} absolute bottom-0 rounded-full`}
          style={{
            left: `${(i / Math.max(1, n)) * 80}%`, width: `${size}vw`, height: `${size}vw`, animationDelay: `${i * (rate === 'steam' ? -1.5 : -3.2)}s`,
            background: `radial-gradient(circle, rgba(${color}, ${alpha}) 0%, rgba(${color}, 0) 68%)`,
          }}
        />
      ))}
    </div>
  );
}
