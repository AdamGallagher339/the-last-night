import '../death.css';
import { Silhouette } from './Silhouette';

const VIEW = { className: 'h-full w-full', viewBox: '0 0 160 90', preserveAspectRatio: 'xMidYMid slice' } as const;
const ROOFS = 'M0 62V52H8V46L14 41L20 46V52H30V44H38V52H50V48H60V56H74V47L80 42L86 47V54H98V45H108V52H122V43H130V50H142V46L148 41L154 46V52H160V62Z';

function DawnSky({ id, sunY }: { id: string; sunY: number }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2d2338" /><stop offset="0.45" stopColor="#c46a46" /><stop offset="0.8" stopColor="#f6c776" /><stop offset="1" stopColor="#fbe0a0" /></linearGradient>
        <radialGradient id={`${id}-sun`}><stop offset="0" stopColor="#fff2c8" stopOpacity="1" /><stop offset="0.3" stopColor="#ffd98a" stopOpacity="0.7" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="160" height="62" fill={`url(#${id}-sky)`} />
      <g className="art-sunpulse"><circle cx="80" cy={sunY} r="38" fill={`url(#${id}-sun)`} /></g>
      <circle cx="80" cy={sunY} r="7.5" fill="#fff6d8" />
      <path d="M0 62V50H12V56H26V46H34V54H48V50H60V56H70V48H82V56H96V47H106V55H120V49H132V56H146V48H160V62Z" fill="#8a4a3a" opacity="0.55" />
    </>
  );
}

/** Quiet morning: a milk cart rolling up a cobbled street at dawn. */
export function MilkCartScene() {
  return (
    <svg {...VIEW}>
      <DawnSky id="mk" sunY={48} />
      <path d={ROOFS} fill="#4c2b26" /><path d={ROOFS} fill="#1e1311" opacity="0.35" />
      {[[14, 49], [38, 50], [80, 50], [108, 50], [148, 49]].map(([x, y]) => <rect key={x} x={x} y={y} width="2.6" height="3.4" fill="#ffe2a0" opacity="0.6" />)}
      <rect y="62" width="160" height="28" fill="#2a1d18" />
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M0 ${64 + i * 3.2}H160`} stroke="#0e0907" strokeWidth="0.35" opacity="0.7" />)}
      <ellipse cx="80" cy="63" rx="70" ry="1.6" fill="#ffd98a" opacity="0.18" />
      <g className="art-roll"><g transform="translate(0 9)">
        <ellipse cx="86" cy="82.5" rx="38" ry="2.2" fill="#000" opacity="0.45" />
        {/* the cart: a deck, crates of bottles, a churn and a canopy */}
        <rect x="64" y="64" width="42" height="3" fill="#120b08" />
        <rect x="66" y="52" width="38" height="12" fill="#2a1a12" /><path d="M66 58H104" stroke="#0a0604" strokeWidth="0.5" />
        {Array.from({ length: 8 }, (_, i) => <g key={i}><rect x={68 + i * 4.6} y="46" width="2.4" height="6.4" rx="0.6" fill="#f2ecdc" /><rect x={68.4 + i * 4.6} y="44.8" width="1.6" height="1.6" fill="#3a2a22" /></g>)}
        <rect x="94" y="42" width="8" height="10" rx="1" fill="#9a9a9a" opacity="0.85" /><rect x="95" y="40" width="6" height="2" fill="#7a7a7a" />
        <path d="M60 52H66M60 52L56 68" stroke="#120b08" strokeWidth="1.1" fill="none" />
        {[74, 98].map((x) => (
          <g key={x}><circle cx={x} cy="73" r="8.5" fill="#0a0604" /><g className="art-wheel"><circle cx={x} cy="73" r="6.4" fill="none" stroke="#7a5a3a" strokeWidth="0.7" /><path d={`M${x - 6.4} 73H${x + 6.4}M${x} 66.6V79.4M${x - 4.5} 68.5L${x + 4.5} 77.5M${x + 4.5} 68.5L${x - 4.5} 77.5`} stroke="#7a5a3a" strokeWidth="0.5" /></g></g>
        ))}
        <g transform="translate(46 14) scale(0.72)"><Silhouette fill="#080504" hat /></g>
      </g></g>
    </svg>
  );
}

/** Quiet morning: a cat on a garden fence, the sun coming up behind the roofs. */
export function CatFenceScene() {
  return (
    <svg {...VIEW}>
      <DawnSky id="cf" sunY={50} />
      <path d={ROOFS} fill="#3a211e" /><path d="M0 62H160V90H0Z" fill="#1a110e" />
      <path d="M0 62H160" stroke="#f6c776" strokeWidth="0.4" opacity="0.4" />
      <g transform="translate(0 12)">
      {/* the fence in the foreground */}
      <rect y="64" width="160" height="2.2" fill="#0d0807" /><rect y="76" width="160" height="2.2" fill="#0d0807" />
      {Array.from({ length: 17 }, (_, i) => <path key={i} d={`M${i * 10 - 3} 90V60.5L${i * 10 - 0.5} 56.5L${i * 10 + 2} 60.5V90Z`} fill="#150d0a" stroke="#f6c776" strokeOpacity="0.18" strokeWidth="0.3" />)}
      {/* the cat, sitting on a post with its tail curling */}
      <g transform="translate(79 0)">
        <path d="M-5 56.5C-6 48 -5 42 -1 41.5C-1 38 -1 36.5 -2.4 34.4L-0.4 35.6L0.8 36.4L2 35.6L3.6 34.6L3.4 38.4C4.6 39 6 44 5 56.5Z" fill="#050403" />
        <g className="art-tail"><path d="M5 56C12 56 14 48 11 43C10.5 42 10 41.5 9.2 42C10.6 46 9 52 4 53Z" fill="#050403" /></g>
        <circle cx="-0.6" cy="38.4" r="0.45" fill="#f6e08a" /><circle cx="2" cy="38.4" r="0.45" fill="#f6e08a" />
      </g>
      </g>
      <g stroke="#050403" strokeWidth="0.5" fill="none" opacity="0.9"><path d="M20 30L30 28L40 31" /><path d="M118 22L126 20L134 23" /></g>
    </svg>
  );
}
