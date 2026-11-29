import { rand } from './rand';

const H = 320;
const W = 1600;

/** Rows of paving stones in perspective: one path per row (stones), one for the mortar-lit tops. */
const ROWS = Array.from({ length: 10 }, (_, i) => {
  const y = H * Math.pow(i / 10, 1.55);
  const y2 = H * Math.pow((i + 1) / 10, 1.55);
  const sw = 26 + i * 14;
  const stones: string[] = [];
  const tops: string[] = [];
  for (let x = -(i % 2 ? sw / 2 : 0); x < W; x += sw) {
    const j = rand(i * 41 + x) * 5;
    stones.push(`M${(x + 2).toFixed(0)} ${(y + 1).toFixed(0)}h${(sw - 4 + j).toFixed(0)}v${(y2 - y - 2).toFixed(0)}h-${(sw - 4 + j).toFixed(0)}z`);
    tops.push(`M${(x + 4).toFixed(0)} ${(y + 2).toFixed(0)}h${((sw - 8) * 0.7).toFixed(0)}`);
  }
  return { stones: stones.join(''), tops: tops.join(''), shade: 0.9 - i * 0.05 };
});

/**
 * Wet cobblestone ground. Draws only the ground; lamp light on it is added by the caller (`LampReflection`).
 * `tone` is the stone colour, `sheen` the colour of the wet shine near the horizon.
 */
export function Cobbles({ stone = '#241c19', sheen = '255, 214, 140', className = 'inset-x-0 bottom-0 h-[30%]' }: { stone?: string; sheen?: string; className?: string }) {
  return (
    <div className={`absolute ${className}`} aria-hidden>
      <svg className="h-full w-full" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
        <defs>
          <linearGradient id="cobble-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#000" stopOpacity="0.7" />
            <stop offset="0.5" stopColor="#000" stopOpacity="0.1" />
            <stop offset="1" stopColor="#000" stopOpacity="0.45" />
          </linearGradient>
        </defs>
        <rect width={W} height={H} fill="#0a0807" />
        {ROWS.map((r, i) => (
          <g key={i}>
            <path d={r.stones} fill={stone} opacity={r.shade} />
            <path d={r.tops} stroke={`rgba(${sheen}, 0.16)`} strokeWidth={1 + i * 0.3} fill="none" />
          </g>
        ))}
        <rect width={W} height={H} fill="url(#cobble-fade)" />
      </svg>
      <div className="absolute inset-x-0 top-0 h-[35%]" style={{ background: `linear-gradient(rgba(${sheen}, 0.12), transparent)` }} />
    </div>
  );
}
