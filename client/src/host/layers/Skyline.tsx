/** Deterministic pseudo-random so the skyline never changes between renders. */
function rand(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

interface Row {
  fill: string;
  min: number;
  max: number;
  count: number;
  seed: number;
  windows: boolean;
  drift: number;
}

const ROWS: Row[] = [
  { fill: '#16130f', min: 90, max: 200, count: 14, seed: 1, windows: false, drift: 0.4 },
  { fill: '#100e0b', min: 120, max: 260, count: 10, seed: 7, windows: true, drift: 0.8 },
  { fill: '#080706', min: 150, max: 330, count: 7, seed: 13, windows: true, drift: 1.4 },
];

/** The Blackwood skyline: three silhouette rows moving at different speeds (parallax) with lit windows. */
export function Skyline({ lit = 0.35 }: { lit?: number }) {
  return (
    <div className="absolute inset-x-[-6%] bottom-0 h-[70%]" aria-hidden>
      {ROWS.map((row, r) => {
        const w = 1200 / row.count;
        return (
          <svg key={r} className="parallax-layer absolute inset-0 h-full w-full" style={{ animationDuration: `${60 / row.drift}s` }} viewBox="0 0 1200 400" preserveAspectRatio="none">
            {Array.from({ length: row.count }, (_, i) => {
              const h = row.min + rand(row.seed + i) * (row.max - row.min);
              const x = i * w;
              return (
                <g key={i}>
                  <rect x={x} y={400 - h} width={w + 1} height={h} fill={row.fill} />
                  {i % 3 === 1 && <path d={`M${x + w * 0.5 - 3} ${400 - h} h6 v-${24 + rand(i) * 20} h-6 Z`} fill={row.fill} />}
                  {row.windows &&
                    Array.from({ length: 5 }, (_, wy) =>
                      Array.from({ length: Math.max(1, Math.floor(w / 26)) }, (_, wx) => {
                        const on = rand(row.seed * 100 + i * 17 + wy * 5 + wx) < lit;
                        return on ? <rect key={`${wy}-${wx}`} x={x + 10 + wx * 24} y={400 - h + 18 + wy * 34} width="9" height="14" fill="#e6c97a" opacity="0.7" /> : null;
                      }),
                    )}
                </g>
              );
            })}
          </svg>
        );
      })}
    </div>
  );
}
