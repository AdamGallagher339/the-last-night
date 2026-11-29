/** A parked 1920s sedan in silhouette, with a rim of lamplight along the roof and a dim headlamp. */
export function Car({ left = 58, bottom = 12, width = 25, flip = false }: { left?: number; bottom?: number; width?: number; flip?: boolean }) {
  return (
    <svg className="absolute" style={{ left: `${left}%`, bottom: `${bottom}%`, width: `${width}vw`, transform: flip ? 'scaleX(-1)' : undefined }} viewBox="0 0 430 150" aria-hidden>
      <defs>
        <radialGradient id="car-lamp">
          <stop offset="0" stopColor="#ffe6a0" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffe6a0" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="car-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3a4150" />
          <stop offset="1" stopColor="#14161c" />
        </linearGradient>
      </defs>
      <ellipse cx="215" cy="146" rx="205" ry="7" fill="#000" opacity="0.5" />
      <circle cx="404" cy="92" r="34" fill="url(#car-lamp)" />
      <g fill="#0b0a0a">
        <path d="M16 116 L20 88 Q22 80 34 80 L112 78 L118 42 Q120 34 130 34 L262 34 Q272 34 274 42 L284 78 L360 82 Q402 86 408 104 L410 116 Z" />
        <path d="M40 116 a38 38 0 0 1 76 0 Z M298 116 a38 38 0 0 1 76 0 Z" />
        <rect x="124" y="108" width="190" height="9" rx="3" />
        <rect x="406" y="84" width="8" height="24" rx="3" />
      </g>
      <path d="M126 46 H184 V76 H122 Z M194 46 H260 V76 H194 Z" fill="url(#car-glass)" />
      <path d="M118 42 Q120 34 130 34 L262 34 Q272 34 274 42" fill="none" stroke="#f3d98b" strokeOpacity="0.45" strokeWidth="2" />
      <path d="M34 80 L112 78 M284 78 L360 82" stroke="#f3d98b" strokeOpacity="0.28" strokeWidth="1.6" fill="none" />
      <circle cx="404" cy="94" r="6" fill="#ffe6a0" opacity="0.9" />
      {[78, 336].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="118" r="27" fill="#050505" />
          <circle cx={cx} cy="118" r="17" fill="none" stroke="#f3d98b" strokeOpacity="0.28" strokeWidth="1.5" />
          <path d={`M${cx} 101 V135 M${cx - 17} 118 H${cx + 17} M${cx - 12} 106 L${cx + 12} 130 M${cx + 12} 106 L${cx - 12} 130`} stroke="#f3d98b" strokeOpacity="0.2" strokeWidth="1.2" />
        </g>
      ))}
    </svg>
  );
}
