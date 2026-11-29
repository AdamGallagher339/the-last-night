import { Puffs } from './Fog';
import { Rain } from './Rain';

/** Photos pinned to a cork board and joined with red string. */
const PHOTOS = [
  { x: 40, y: 40, r: -6 }, { x: 170, y: 30, r: 4 }, { x: 300, y: 52, r: -3 },
  { x: 70, y: 170, r: 5 }, { x: 220, y: 160, r: -5 }, { x: 330, y: 180, r: 3 },
];

function PinBoard() {
  const pins = PHOTOS.map((p) => [p.x + 40, p.y + 6] as const);
  const strings = [[0, 1], [1, 2], [0, 3], [1, 4], [4, 5], [2, 5], [3, 4]];
  return (
    <g transform="translate(70 330) scale(0.92)">
      <rect width="420" height="270" fill="#3a2418" />
      <rect x="10" y="10" width="400" height="250" fill="#6a4a30" />
      <rect x="10" y="10" width="400" height="250" fill="#000" opacity="0.2" />
      {PHOTOS.map((p, i) => (
        <g key={i} transform={`rotate(${p.r} ${p.x + 40} ${p.y + 40})`}>
          <rect x={p.x} y={p.y} width="80" height="84" fill="#ece3cf" opacity="0.88" />
          <rect x={p.x + 7} y={p.y + 7} width="66" height="52" fill="#4a4036" />
          <circle cx={p.x + 40} cy={p.y + 28} r="12" fill="#2a231c" />
          <path d={`M${p.x + 20} ${p.y + 59} Q${p.x + 40} ${p.y + 36} ${p.x + 60} ${p.y + 59}Z`} fill="#2a231c" />
          <path d={`M${p.x + 12} ${p.y + 68}h40M${p.x + 12} ${p.y + 75}h28`} stroke="#4a4036" strokeWidth="2" />
        </g>
      ))}
      {strings.map(([a, b], i) => (
        <path key={i} d={`M${pins[a!]![0]} ${pins[a!]![1]} L${pins[b!]![0]} ${pins[b!]![1]}`} stroke="#b02a2a" strokeWidth="2.2" opacity="0.9" />
      ))}
      {pins.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="4.5" fill="#d33" />
      ))}
    </g>
  );
}

/**
 * The Detective's office: rain on the window, venetian-blind light slowly crawling across the wall, a pin board
 * with red string, and a desk with a brass lamp, a magnifier, a cigarette and a candlestick telephone.
 */
export function DetectiveOffice() {
  return (
    <>
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <defs>
          <linearGradient id="do-wall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#17201f" />
            <stop offset="1" stopColor="#0c0e0d" />
          </linearGradient>
          <linearGradient id="do-city" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3b4a5e" />
            <stop offset="1" stopColor="#1b2230" />
          </linearGradient>
          <radialGradient id="do-lamp">
            <stop offset="0" stopColor="#ffd98a" stopOpacity="0.8" />
            <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="do-cone" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffd98a" stopOpacity="0.45" />
            <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="1600" height="900" fill="url(#do-wall)" />
        <path d="M0 640H1600" stroke="#b89b5e" strokeOpacity="0.25" strokeWidth="3" />
        {/* window to the rainy city */}
        <g transform="translate(1040 300) scale(0.72)">
          <rect width="470" height="470" fill="url(#do-city)" />
          <path d="M0 470V330h50V280h40V330h60V250h45V330h70V300h40V330h60V220h40V330h65V470Z" fill="#0a0d14" />
          <path d="M60 300h8v8h-8zM172 270h8v8h-8zM220 350h8v8h-8zM340 250h8v8h-8zM410 280h8v8h-8z" fill="#f0cf7a" opacity="0.8" />
          <rect x="-14" y="-14" width="498" height="14" fill="#050403" />
          <rect x="-14" y="470" width="498" height="18" fill="#050403" />
          <rect x="-14" y="-14" width="14" height="502" fill="#050403" />
          <rect x="470" y="-14" width="14" height="502" fill="#050403" />
          <rect x="228" y="0" width="14" height="470" fill="#050403" />
        </g>
        <PinBoard />
        {/* coat stand with hat */}
        <g fill="#050403">
          <path d="M1540 880V300M1500 300h80M1500 296l-12 14M1580 296l12 14" stroke="#050403" strokeWidth="9" fill="none" />
          <path d="M1470 330Q1500 316 1550 332 L1560 560 Q1520 580 1480 560Z" />
          <path d="M1496 300Q1498 270 1520 270Q1542 270 1544 300Z" />
          <path d="M1480 304H1560Q1540 316 1520 316Q1500 316 1480 304Z" />
        </g>
        {/* desk */}
        <path d="M0 690H1600V900H0Z" fill="#150e09" />
        <path d="M0 690H1600" stroke="#b89b5e" strokeOpacity="0.5" strokeWidth="5" />
        <rect y="696" width="1600" height="20" fill="#2a1a10" />
        <g fill="#ece3cf">
          <rect x="260" y="640" width="150" height="50" opacity="0.8" transform="rotate(-2 335 665)" />
          <rect x="285" y="618" width="150" height="48" opacity="0.7" transform="rotate(3 360 642)" />
          <path d="M296 628h92M296 640h70" stroke="#6a6256" strokeWidth="3" />
        </g>
        {/* candlestick phone */}
        <g fill="#050403">
          <rect x="1130" y="650" width="70" height="40" rx="8" />
          <rect x="1160" y="560" width="10" height="92" />
          <ellipse cx="1165" cy="556" rx="22" ry="8" />
          <path d="M1110 590Q1090 620 1112 640" stroke="#050403" strokeWidth="9" fill="none" />
        </g>
        {/* brass lamp, its cone and halo */}
        <g className="art-flicker">
          <path d="M650 520 L430 700 H870 L670 520Z" fill="url(#do-cone)" />
          <circle cx="660" cy="500" r="190" fill="url(#do-lamp)" opacity="0.5" />
        </g>
        <path d="M600 690Q660 668 720 690Z" fill="#050403" />
        <path d="M660 676V560Q640 520 590 540" fill="none" stroke="#050403" strokeWidth="9" />
        <path d="M550 548Q580 490 640 520Q650 540 620 560Z" fill="#1c3a2c" />
        <path d="M552 548Q580 492 640 520" fill="none" stroke="#b89b5e" strokeWidth="4" />
        <ellipse cx="596" cy="552" rx="22" ry="8" fill="#fff0b8" className="art-flicker" />
        {/* magnifier */}
        <g transform="translate(880 626) rotate(-18)">
          <circle cx="0" cy="0" r="40" fill="#cfe0e0" fillOpacity="0.14" stroke="#b89b5e" strokeWidth="9" />
          <path d="M-18 -16 Q-6 -28 10 -24" stroke="#fff" strokeOpacity="0.5" strokeWidth="3" fill="none" />
          <path d="M40 0H112" stroke="#050403" strokeWidth="14" strokeLinecap="round" />
          <path d="M40 0H64" stroke="#b89b5e" strokeWidth="8" />
        </g>
        {/* ashtray and cigarette */}
        <ellipse cx="1010" cy="684" rx="48" ry="10" fill="#050403" />
        <path d="M980 680l56 -6" stroke="#ece3cf" strokeWidth="5" strokeLinecap="round" />
        <circle className="art-flicker-b" cx="1040" cy="673" r="3" fill="#ff7a3a" />
      </svg>
      {/* venetian-blind light: stripes cast across the wall by the window, drifting slowly (one period per loop) */}
      <div className="absolute inset-x-0 top-0 h-[70%] overflow-hidden" style={{ WebkitMaskImage: 'linear-gradient(#000 40%, transparent)', maskImage: 'linear-gradient(#000 40%, transparent)' }} aria-hidden>
        <div className="absolute inset-x-[-10%] top-[-10vw] h-[130%]" style={{ transform: 'skewY(-14deg)' }}>
          <div className="art-blinds h-full w-full" style={{ background: 'repeating-linear-gradient(180deg, rgba(150, 175, 200, 0.11) 0 1.6vw, transparent 1.6vw 3vw)' }} />
        </div>
      </div>
      <Puffs n={3} size={11} alpha={0.16} className="bottom-[34%] left-[60%] h-[24vw] w-[16vw]" />
      <div className="absolute left-[54%] top-[33%] h-[30%] w-[22%] overflow-hidden" aria-hidden>
        <Rain strength={0.6} />
      </div>
    </>
  );
}
