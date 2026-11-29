import { FogBank } from './Fog';
import { LampPost, LampReflection } from './LampPost';
import { Skyline } from './Skyline';

const COLUMNS = [0, 1, 2, 3, 4, 5];

/** The courthouse: a pediment on six fluted columns above wide steps, lit from a single spot. */
export function Courthouse() {
  return (
    <>
      <Skyline tone="dusk" lit={0.2} train={false} className="!h-[58%] !bottom-[26%]" />
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden>
        <defs>
          <linearGradient id="ch-stone" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#1b1413" />
            <stop offset="0.5" stopColor="#4a3a34" />
            <stop offset="1" stopColor="#1b1413" />
          </linearGradient>
          <linearGradient id="ch-col" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#2a201d" />
            <stop offset="0.35" stopColor="#6a574d" />
            <stop offset="1" stopColor="#1c1513" />
          </linearGradient>
          <linearGradient id="ch-spot" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffe3a8" stopOpacity="0" />
            <stop offset="0.25" stopColor="#ffe3a8" stopOpacity="0.4" />
            <stop offset="1" stopColor="#ffe3a8" stopOpacity="0.04" />
          </linearGradient>
        </defs>
        <rect y="700" width="1600" height="200" fill="#100b0a" />
        {/* building */}
        <path d="M250 320L800 130L1350 320Z" fill="url(#ch-stone)" />
        <path d="M310 316L800 160L1290 316Z" fill="#120d0c" opacity="0.5" />
        <circle cx="800" cy="256" r="38" fill="#0c0807" stroke="#b89b5e" strokeOpacity="0.5" strokeWidth="4" />
        <path d="M800 232V280M776 256H824M780 240H820M780 272H820" stroke="#b89b5e" strokeOpacity="0.6" strokeWidth="3" />
        <rect x="240" y="320" width="1120" height="40" fill="url(#ch-stone)" />
        <rect x="240" y="360" width="1120" height="28" fill="#120d0c" />
        <rect x="270" y="388" width="1060" height="360" fill="#0c0807" />
        {COLUMNS.map((i) => (
          <g key={i}>
            <rect x={290 + i * 200} y="388" width="70" height="360" fill="url(#ch-col)" />
            <rect x={282 + i * 200} y="388" width="86" height="18" fill="#3a2e29" />
            <rect x={282 + i * 200} y="730" width="86" height="18" fill="#3a2e29" />
            <path d={`M${302 + i * 200} 406V730M${315 + i * 200} 406V730M${328 + i * 200} 406V730M${341 + i * 200} 406V730`} stroke="#000" strokeOpacity="0.35" strokeWidth="2" />
          </g>
        ))}
        {/* doors */}
        <rect x="738" y="540" width="124" height="208" fill="#050302" />
        <path d="M738 540Q800 480 862 540" fill="#050302" />
        <rect x="796" y="540" width="8" height="208" fill="#2a1d14" />
        <rect x="738" y="540" width="124" height="208" fill="#ffd98a" opacity="0.1" />
        {/* steps */}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <g key={i}>
            <rect x={200 - i * 36} y={748 + i * 26} width={1200 + i * 72} height="26" fill="url(#ch-stone)" />
            <rect x={200 - i * 36} y={748 + i * 26} width={1200 + i * 72} height="4" fill="#d8c9a8" opacity={0.28 - i * 0.03} />
          </g>
        ))}
        <path d="M640 130L420 900H1180L960 130Z" fill="url(#ch-spot)" />
        <path d="M200 748V600M1400 748V600" stroke="#000" strokeWidth="5" />
      </svg>
      <LampReflection x={16} y={88} />
      <LampReflection x={84} y={88} />
      <LampPost x={16} h={54} bottom={7} />
      <LampPost x={84} h={54} bottom={7} flicker="b" />
      <FogBank y={90} height={22} opacity={0.4} color="215, 190, 175" />
    </>
  );
}
