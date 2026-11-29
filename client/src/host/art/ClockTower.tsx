import { clockHands } from './clockHands';

/**
 * The town-hall clock tower. Its hands follow the countdown (see `clockHands`): they close in on twelve as time
 * runs out. `remainingMs` comes from the scene's (pause-aware) clock.
 */
export function ClockTower({ remainingMs, className = '' }: { remainingMs: number | null; className?: string }) {
  const { minute, hour } = clockHands(remainingMs);
  const tick = Array.from({ length: 12 }, (_, i) => `M0 -${i % 3 === 0 ? 74 : 80}V-88`).map((d, i) => <path key={i} d={d} transform={`rotate(${i * 30})`} stroke="#2a1d14" strokeWidth={i % 3 === 0 ? 5 : 3} />);
  return (
    <svg className={`absolute ${className}`} viewBox="0 0 240 700" data-testid="clock-tower" aria-hidden>
      <defs>
        <linearGradient id="ct-brick" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6b4630" />
          <stop offset="0.6" stopColor="#4c3022" />
          <stop offset="1" stopColor="#2d1c14" />
        </linearGradient>
      </defs>
      <path d="M62 700V250H178V700Z" fill="url(#ct-brick)" />
      <path d="M52 250H188V232H52Z" fill="#2a1a12" />
      <path d="M62 232V150H178V232Z" fill="url(#ct-brick)" />
      <path d="M48 150H192L120 40Z" fill="#241713" />
      <path d="M120 40V8M104 22H136" stroke="#241713" strokeWidth="5" />
      <circle cx="120" cy="190" r="48" fill="#2a1a12" />
      <circle cx="120" cy="190" r="44" fill="#f0e2bf" />
      <g transform="translate(120 190) scale(0.5)">{tick}</g>
      <g transform="translate(120 190)">
        <g style={{ transform: `rotate(${hour}deg)`, transition: 'transform 0.3s linear' }}>
          <path d="M-2.5 6V-22L0 -26L2.5 -22V6Z" fill="#1c130e" />
        </g>
        <g data-testid="minute-hand" style={{ transform: `rotate(${minute}deg)`, transition: 'transform 0.3s linear' }}>
          <path d="M-1.8 8V-34L0 -39L1.8 -34V8Z" fill="#1c130e" />
        </g>
        <circle r="3" fill="#7a1414" />
      </g>
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M${82 + i * 30} 330v70q0 -22 0 -22M${82 + i * 30} 400q12 -26 24 0V330H${82 + i * 30}Z`} fill="#120b08" />
      ))}
      {[0, 1].map((i) => (
        <path key={i} d={`M${94 + i * 38} 540v60q10 -22 20 0V540Z`} fill="#120b08" />
      ))}
      <path d="M62 700V250" stroke="#f3d98b" strokeOpacity="0.25" strokeWidth="3" />
    </svg>
  );
}
