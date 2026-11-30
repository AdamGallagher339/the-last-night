/** Everything is drawn in a 160 x 90 box (one-point perspective: a brick alley with a lit street far away). */
export const BULB = { x: 104, wireY: 11, y: 27 } as const;

const BRICKS = ['#3b261c', '#33211a', '#43291d', '#2d1c16', '#3a2a22'];

export function BrickPattern({ id }: { id: string }) {
  return (
    <pattern id={id} width="12" height="6" patternUnits="userSpaceOnUse">
      <rect width="12" height="6" fill="#0d0907" />
      {[[0.3, 0.3, 0], [6.3, 0.3, 1], [-2.7, 3.3, 2], [3.3, 3.3, 3], [9.3, 3.3, 4]].map(([x, y, c]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="5.4" height="2.4" fill={BRICKS[c as number]} />
      ))}
    </pattern>
  );
}

/** Fire escape on a flat wall: two landings, a zig-zag stair, a drop ladder and a railing. */
function FireEscape({ x, y, w }: { x: number; y: number; w: number }) {
  const stair = Array.from({ length: 7 }, (_, i) => `${x + 3 + i * 3} ${y + 14 - i * 2}`).join(' L');
  return (
    <g stroke="#050403" fill="none" strokeLinecap="round">
      <path d={`M${x} ${y}h${w}M${x} ${y + 14}h${w}`} strokeWidth="1.1" />
      <path d={`M${x} ${y - 5}h${w}M${x} ${y - 5}v5M${x + w} ${y - 5}v5M${x + w / 2} ${y - 5}v5`} strokeWidth="0.5" />
      <path d={`M${x} ${y + 9}h${w}M${x} ${y + 9}v5M${x + w} ${y + 9}v5M${x + w / 3} ${y + 9}v5M${x + (w * 2) / 3} ${y + 9}v5`} strokeWidth="0.5" />
      <path d={`M${stair}`} strokeWidth="0.9" />
      <path d={`M${x + w - 4} ${y + 14}v22M${x + w - 8} ${y + 14}v22${Array.from({ length: 6 }, (_, i) => `M${x + w - 8} ${y + 18 + i * 3.4}h4`).join('')}`} strokeWidth="0.45" />
    </g>
  );
}

/** The brick alley itself: sky strip, lit far end, textured walls, fire escapes, pipes, wet ground. */
export function AlleyBackdrop() {
  return (
    <>
      <defs>
        <BrickPattern id="alley-bricks" />
        <linearGradient id="alley-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b0d15" />
          <stop offset="1" stopColor="#2a2430" />
        </linearGradient>
        <linearGradient id="alley-end" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#14110f" />
          <stop offset="1" stopColor="#4a3822" />
        </linearGradient>
        <linearGradient id="alley-grime" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.55" />
          <stop offset="0.5" stopColor="#000" stopOpacity="0.05" />
          <stop offset="1" stopColor="#000" stopOpacity="0.6" />
        </linearGradient>
        <linearGradient id="alley-wall-shade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.75" />
          <stop offset="1" stopColor="#000" stopOpacity="0.2" />
        </linearGradient>
        <radialGradient id="alley-dark" cx="0.65" cy="0.35" r="0.75">
          <stop offset="0.25" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.72" />
        </radialGradient>
        <radialGradient id="alley-bulb-glow">
          <stop offset="0" stopColor="#ffd98a" stopOpacity="0.8" />
          <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="alley-cone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd98a" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ffd98a" stopOpacity="0.03" />
        </linearGradient>
      </defs>
      <rect width="160" height="90" fill="url(#alley-sky)" />
      {/* the far wall, with a glimpse of the lit street through a gap */}
      <rect x="46" y="14" width="68" height="58" fill="url(#alley-bricks)" />
      <rect x="46" y="14" width="68" height="58" fill="#06050a" opacity="0.7" />
      <rect x="77" y="48" width="8" height="24" fill="url(#alley-end)" />
      <path d="M77 48q4 -6 8 0z" fill="url(#alley-end)" />
      <FireEscape x={50} y={26} w={20} />
      <FireEscape x={92} y={30} w={19} />
      <rect x="55" y="48" width="8" height="12" fill="#07070b" />
      {/* side walls in perspective */}
      <path d="M0 0L46 14V72L0 90Z" fill="url(#alley-bricks)" />
      <path d="M160 0L114 14V72L160 90Z" fill="url(#alley-bricks)" />
      <path d="M0 0L46 14V72L0 90Z" fill="url(#alley-wall-shade)" />
      <path d="M160 0L114 14V72L160 90Z" fill="#000" opacity="0.4" />
      <path d="M0 0L46 14V72L0 90ZM160 0L114 14V72L160 90Z" fill="url(#alley-grime)" />
      <path d="M12 10V84M18 12V82" stroke="#030202" strokeWidth="1.1" />
      <path d="M24 16 L26 76 M32 20 L33 72" stroke="#000" strokeOpacity="0.4" strokeWidth="3" />
      <FireEscape x={4} y={44} w={18} />
      {/* wet ground */}
      <path d="M0 90L46 72H114L160 90Z" fill="#0e0b0a" />
      <path d="M46 72H114L160 90H0Z" fill="#000" opacity="0.1" />
      <rect width="160" height="90" fill="url(#alley-dark)" />
      <path d="M60 76H100L112 84H48Z" fill="#1a1512" opacity="0.7" />
      {[[96, 85, 20], [60, 82, 11]].map(([cx, cy, rx], i) => (
        <ellipse key={i} cx={cx} cy={cy} rx={rx} ry="1.6" fill="#8a7a66" opacity="0.2" />
      ))}
    </>
  );
}

/** One bare bulb on a cord, swinging, with its cone of light and the pool it throws. Wrap in an opacity group to flicker it. */
export function SwingingBulb() {
  return (
    <>
      <ellipse cx={BULB.x} cy="82" rx="26" ry="3.6" fill="url(#alley-bulb-glow)" opacity="0.75" />
      <g className="art-swing" style={{ ['--ox' as string]: `${BULB.x}px`, ['--oy' as string]: `${BULB.wireY}px` }}>
        <path d={`M${BULB.x} 0V${BULB.y - 4}`} stroke="#050403" strokeWidth="0.45" />
        <path d={`M${BULB.x - 2.2} ${BULB.y - 4}h4.4l-0.6 3h-3.2z`} fill="#050403" />
        <path d={`M${BULB.x - 2} ${BULB.y - 1}L${BULB.x - 26} 84H${BULB.x + 26}L${BULB.x + 2} ${BULB.y - 1}Z`} fill="url(#alley-cone)" />
        <circle cx={BULB.x} cy={BULB.y + 2} r="26" fill="url(#alley-bulb-glow)" />
        <circle cx={BULB.x} cy={BULB.y + 1.5} r="2.6" fill="#fff0c0" />
      </g>
    </>
  );
}
