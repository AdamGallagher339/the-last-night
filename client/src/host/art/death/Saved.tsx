import '../death.css';
import { Silhouette } from './Silhouette';

const VIEW = { className: 'h-full w-full', viewBox: '0 0 160 90', preserveAspectRatio: 'xMidYMid slice' } as const;

/** Saved morning: a lantern-lit doorway, the shadow that came for someone slipping away down the street. */
export function DoorwayScene() {
  return (
    <svg {...VIEW}>
      <defs>
        <linearGradient id="dw-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#10131b" /><stop offset="1" stopColor="#252028" /></linearGradient>
        <radialGradient id="dw-glow"><stop offset="0" stopColor="#ffd98a" stopOpacity="0.8" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></radialGradient>
        <linearGradient id="dw-spill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd98a" stopOpacity="0.45" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></linearGradient>
      </defs>
      <rect width="160" height="90" fill="url(#dw-wall)" />
      {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M0 ${4 + i * 6}H160`} stroke="#050509" strokeWidth="0.3" opacity="0.5" />)}
      <rect x="18" y="26" width="22" height="30" fill="#07080c" /><path d="M29 26V56M18 41H40" stroke="#1c1f29" strokeWidth="0.8" />
      <rect x="120" y="26" width="22" height="30" fill="#07080c" /><path d="M131 26V56M120 41H142" stroke="#1c1f29" strokeWidth="0.8" />
      {/* the door with its fanlight */}
      <path d="M60 80V34Q60 20 80 20Q100 20 100 34V80Z" fill="#2a1a12" />
      <path d="M66 80V36Q66 26 80 26Q94 26 94 36V80Z" fill="#33201a" stroke="#07050a" strokeWidth="0.6" />
      <path d="M80 26V80M66 50H94" stroke="#07050a" strokeWidth="0.5" /><circle cx="88" cy="56" r="1.1" fill="#d8b46a" />
      <rect x="54" y="80" width="52" height="3.5" fill="#3a3430" /><rect x="50" y="83.5" width="60" height="3.5" fill="#2e2a27" /><rect x="46" y="87" width="68" height="3" fill="#25221f" />
      {/* the lantern, swinging a little, and the light it throws on the steps */}
      <path d="M108 28H118" stroke="#050403" strokeWidth="0.8" />
      <path d="M96 82H132L142 90H88Z" fill="url(#dw-spill)" />
      <g className="art-lantern" style={{ transformOrigin: '116px 28px' }}>
        <path d="M116 28V31" stroke="#050403" strokeWidth="0.5" />
        <circle cx="116" cy="36" r="17" fill="url(#dw-glow)" className="art-flicker" />
        <path d="M113 31H119L120 41H112Z" fill="#ffe29a" stroke="#050403" strokeWidth="0.7" /><path d="M112.4 41H119.6V42.4H112.4Z" fill="#050403" />
      </g>
      {/* the shadow retreats up the street */}
      <g className="art-retreat">
        <path d="M40 83L8 86.5L10 88.4L44 85Z" fill="#000" opacity="0.5" />
        <g transform="translate(34 14) scale(0.8)"><Silhouette fill="#030304" hat /></g>
      </g>
    </svg>
  );
}

/** Saved morning: a doctor's bag set down beside a sleeper, the lamp still on. */
export function DoctorBagScene() {
  return (
    <svg {...VIEW}>
      <defs>
        <linearGradient id="db-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a1d14" /><stop offset="1" stopColor="#140d09" /></linearGradient>
        <linearGradient id="db-dawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a4a6c" /><stop offset="1" stopColor="#e6a060" /></linearGradient>
        <radialGradient id="db-lamp"><stop offset="0" stopColor="#ffd98a" stopOpacity="0.75" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></radialGradient>
        <linearGradient id="db-beam" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f0b062" stopOpacity="0.35" /><stop offset="1" stopColor="#f0b062" stopOpacity="0" /></linearGradient>
      </defs>
      <rect width="160" height="90" fill="url(#db-wall)" />
      <rect y="70" width="160" height="20" fill="#1c130d" />
      {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${i * 30 - 10} 70L${i * 34 - 20} 90`} stroke="#0a0705" strokeWidth="0.4" />)}
      {/* a window with the first of the dawn, and a bar of light across the floor */}
      <rect x="14" y="14" width="30" height="36" fill="url(#db-dawn)" /><path d="M29 14V50M14 32H44" stroke="#0a0705" strokeWidth="1.3" /><rect x="11" y="12" width="36" height="3" fill="#0a0705" />
      <path d="M14 50H44L70 88H20Z" fill="url(#db-beam)" />
      <path d="M8 12Q12 30 10 52M50 12Q46 30 48 52" stroke="#5c1a28" strokeWidth="4" fill="none" opacity="0.8" />
      {/* the bed and its sleeper: a head on the pillow, the blanket gently rising */}
      <rect x="64" y="38" width="4" height="40" fill="#120c08" /><rect x="64" y="38" width="76" height="3" fill="#120c08" /><rect x="136" y="46" width="4" height="32" fill="#120c08" />
      <rect x="66" y="54" width="72" height="20" rx="2" fill="#3a2a22" />
      <ellipse cx="78" cy="52" rx="10" ry="4.6" fill="#d8cdb5" />
      <circle cx="79" cy="49" r="4.4" fill="#cdb69b" /><path d="M74.6 47Q79 42.6 83.4 47Q81 45 79 45Q76.6 45 74.6 47Z" fill="#2c1d14" />
      <g className="art-breathe"><path d="M70 74V58Q72 52 90 54Q112 52 136 58V74Z" fill="#7a6a58" /><path d="M72 60Q100 54 134 62" stroke="#4a3d32" strokeWidth="0.7" fill="none" /></g>
      <rect x="62" y="74" width="80" height="6" fill="#120c08" />
      {/* the bedside lamp */}
      <rect x="144" y="56" width="12" height="24" fill="#120c08" /><circle cx="150" cy="44" r="16" fill="url(#db-lamp)" className="art-flicker" />
      <path d="M147 56H153L155 48H145Z" fill="#e8c882" /><path d="M150 56V60" stroke="#050403" strokeWidth="0.8" />
      {/* the doctor's bag, set down beside the bed with its clasp shut */}
      <ellipse cx="52" cy="82" rx="14" ry="2.4" fill="#000" opacity="0.5" />
      <path d="M44 66Q52 58 60 66" fill="none" stroke="#2a1a10" strokeWidth="1.4" />
      <path d="M38 68H66L69 82H35Z" fill="#4a2c1a" stroke="#1c1008" strokeWidth="0.6" />
      <path d="M38 68Q52 71 66 68" fill="none" stroke="#1c1008" strokeWidth="0.7" /><path d="M35 82H69" stroke="#2a1a10" strokeWidth="1" />
      <rect x="49.5" y="69" width="5" height="4" rx="0.6" fill="#d8b46a" /><path d="M42 70.5V80M62 70.5V80" stroke="#7a4a2a" strokeWidth="0.5" opacity="0.7" />
    </svg>
  );
}
