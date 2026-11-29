import { FedoraBust } from './Figure';
import { Puffs } from './Fog';

/** Five men around the table: x, y of the chest line, scale, tilt and a mirrored lean. Positions only, never player data. */
const SEATS = [
  { x: 330, y: 770, s: 1.45, t: -5 },
  { x: 560, y: 720, s: 1.3, t: -2 },
  { x: 800, y: 700, s: 1.25, t: 0 },
  { x: 1040, y: 720, s: 1.3, t: 2 },
  { x: 1270, y: 770, s: 1.45, t: 5 },
];

/** Art Deco fan wallpaper tile, drawn once and repeated. */
function Wallpaper() {
  return (
    <pattern id="br-paper" width="90" height="60" patternUnits="userSpaceOnUse">
      <rect width="90" height="60" fill="#141612" />
      <path d="M0 60a45 45 0 0 1 90 0M12 60a33 33 0 0 1 66 0M24 60a21 21 0 0 1 42 0M45 0a45 45 0 0 1 45 0M0 0a45 45 0 0 0 45 0" fill="none" stroke="#b89b5e" strokeOpacity="0.16" strokeWidth="1.6" />
    </pattern>
  );
}

/**
 * The Mafia's back room: Art Deco wallpaper, velvet curtains, a green-shaded lamp over a card table and five
 * fedora silhouettes with slow idle motion, wreathed in cigarette smoke.
 */
export function BackRoom() {
  return (
    <>
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <defs>
          <Wallpaper />
          <linearGradient id="br-curtain" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#2a0a12" />
            <stop offset="0.5" stopColor="#5c1a28" />
            <stop offset="1" stopColor="#1f070d" />
          </linearGradient>
          <radialGradient id="br-room" cx="0.5" cy="0.45" r="0.7">
            <stop offset="0" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.6" />
          </radialGradient>
          <linearGradient id="br-cone" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f6d27a" stopOpacity="0.55" />
            <stop offset="1" stopColor="#f6d27a" stopOpacity="0.05" />
          </linearGradient>
          <radialGradient id="br-halo">
            <stop offset="0" stopColor="#ffe29a" stopOpacity="0.75" />
            <stop offset="1" stopColor="#ffe29a" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="br-felt" cx="0.5" cy="0.4" r="0.6">
            <stop offset="0" stopColor="#2f7a52" />
            <stop offset="1" stopColor="#10301f" />
          </radialGradient>
        </defs>
        <rect width="1600" height="900" fill="url(#br-paper)" />
        <ellipse cx="800" cy="640" rx="700" ry="340" fill="url(#br-halo)" opacity="0.4" />
        <rect y="560" width="1600" height="340" fill="#0d0b09" />
        <path d="M0 560H1600" stroke="#b89b5e" strokeOpacity="0.4" strokeWidth="4" />
        {Array.from({ length: 10 }, (_, i) => (
          <rect key={i} x={20 + i * 160} y="580" width="120" height="260" fill="#161009" stroke="#b89b5e" strokeOpacity="0.14" strokeWidth="2" />
        ))}
        {/* curtains and a doorway with a sliver of light */}
        <rect x="0" y="0" width="190" height="640" fill="url(#br-curtain)" />
        <rect x="1410" y="0" width="190" height="640" fill="url(#br-curtain)" />
        <path d="M40 0V640M90 0V640M140 0V640M1460 0V640M1510 0V640M1560 0V640" stroke="#000" strokeOpacity="0.35" strokeWidth="6" />
        <rect x="1000" y="190" width="150" height="300" fill="#070605" stroke="#b89b5e" strokeOpacity="0.4" strokeWidth="4" />
        <rect x="1070" y="190" width="6" height="300" fill="#f0c06a" opacity="0.6" />
        {/* framed picture */}
        <rect x="420" y="140" width="190" height="130" fill="#0a0907" stroke="#b89b5e" strokeOpacity="0.55" strokeWidth="6" />
        <path d="M430 260 L500 190 L540 230 L580 200 L600 260Z" fill="#241a12" />
        <g className="art-flicker" transform="translate(0 110)">
          <path d="M770 300 L470 740 H1130 L830 300Z" fill="url(#br-cone)" />
          <circle cx="800" cy="330" r="260" fill="url(#br-halo)" opacity="0.5" />
        </g>
        <g transform="translate(0 120)">
        {/* the table */}
        <ellipse cx="800" cy="716" rx="460" ry="86" fill="#050403" />
        <ellipse cx="800" cy="700" rx="430" ry="76" fill="#3a2418" />
        <ellipse cx="800" cy="696" rx="396" ry="64" fill="url(#br-felt)" />
        <g fill="#ece3cf" opacity="0.8">
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={690 + i * 34} y={688 - (i % 2) * 5} width="26" height="36" rx="3" transform={`rotate(${(i - 2) * 9} ${703 + i * 34} 706)`} />
          ))}
        </g>
        {[0, 1, 2, 3].map((i) => (
          <ellipse key={i} cx={1000 + (i % 2) * 22} cy={702 - i * 6} rx="15" ry="5" fill={i % 2 ? '#7a1414' : '#b89b5e'} />
        ))}
        </g>
        <g transform="translate(0 0)">
        {/* the men */}
        {SEATS.map((p, i) => (
          <g key={i} transform={`translate(${p.x} ${p.y}) scale(${p.s})`}>
            <g className="art-sway" style={{ animationDelay: `${i * -0.8}s` }}>
              <FedoraBust tilt={p.t} rimOpacity={0.5} />
              {/* cigarette ember */}
              <circle className="art-flicker-b" cx={p.x < 800 ? 12 : -12} cy="-80" r="2.2" fill="#ff7a3a" />
            </g>
          </g>
        ))}
        </g>
        {/* hanging lamp with a green glass shade */}
        <g transform="translate(0 110)">
        <path d="M800 -110V300" stroke="#050403" strokeWidth="5" />
        <path d="M730 380 Q740 308 800 296 Q860 308 870 380 Z" fill="#1d6b48" />
        <path d="M730 380 Q740 308 800 296 Q860 308 870 380" fill="none" stroke="#6fd0a0" strokeOpacity="0.5" strokeWidth="3" />
        <path d="M722 380 H878" stroke="#b89b5e" strokeWidth="7" />
        <ellipse cx="800" cy="388" rx="46" ry="12" fill="#fff0b8" className="art-flicker" />
        </g>
        <rect width="1600" height="900" fill="url(#br-room)" />
      </svg>
      <Puffs n={5} size={16} alpha={0.2} className="bottom-[28%] left-[26%] h-[38vw] w-[50vw]" />
      <Puffs n={3} size={11} alpha={0.16} className="bottom-[34%] left-[56%] h-[30vw] w-[24vw]" />
    </>
  );
}
