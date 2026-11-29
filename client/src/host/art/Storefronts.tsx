interface Shop { x: number; w: number; h: number; awning: string; lit: boolean }

const LEFT: Shop[] = [
  { x: 0, w: 230, h: 300, awning: '#5c1a28', lit: true },
  { x: 236, w: 190, h: 250, awning: '#2f4a3c', lit: false },
];
const RIGHT: Shop[] = [
  { x: 1172, w: 190, h: 260, awning: '#3b2a1c', lit: true },
  { x: 1368, w: 232, h: 310, awning: '#5c1a28', lit: true },
];

function Building({ s, brick }: { s: Shop; brick: string }) {
  const top = 400 - s.h;
  return (
    <g>
      <rect x={s.x} y={top} width={s.w} height={s.h} fill={brick} />
      <rect x={s.x - 4} y={top - 8} width={s.w + 8} height="12" fill="#070606" />
      <path d={`M${s.x + 10} ${top + 28}h${s.w - 20}v70h-${s.w - 20}z`} fill="#0a0807" />
      {/* upper windows */}
      {[0, 1].map((k) => (
        <rect key={k} x={s.x + 22 + k * (s.w / 2 - 6)} y={top + 38} width={s.w / 2 - 38} height="48" fill={s.lit && k === 0 ? '#e8b35c' : '#14100e'} opacity={s.lit && k === 0 ? 0.78 : 1} />
      ))}
      {/* shopfront */}
      <rect x={s.x + 12} y="316" width={s.w - 24} height="84" fill="#0a0807" />
      <rect x={s.x + 20} y="326" width={s.w * 0.55} height="62" fill={s.lit ? '#f0c06a' : '#1a1512'} opacity={s.lit ? 0.85 : 1} className={s.lit ? 'art-flicker-b' : undefined} />
      <rect x={s.x + s.w * 0.68} y="326" width={s.w * 0.22} height="74" fill="#120d0a" />
      {/* awning stripes */}
      <path d={`M${s.x + 6} 300h${s.w - 12}l-8 22h-${s.w - 28}z`} fill={s.awning} />
      {Array.from({ length: 6 }, (_, k) => (
        <path key={k} d={`M${s.x + 6 + (k * (s.w - 12)) / 6 + 8} 300h${(s.w - 12) / 12}l-2 22h-${(s.w - 12) / 12}z`} fill="#ece3cf" opacity="0.22" />
      ))}
    </g>
  );
}

/** Low brick shopfronts with awnings and warm windows, framing the street on both sides. */
export function Storefronts({ tone = '#16110f' }: { tone?: string }) {
  return (
    <svg className="absolute inset-x-0 bottom-[17%] h-[52%] w-full" viewBox="0 0 1600 400" preserveAspectRatio="xMidYMax slice" aria-hidden>
      {LEFT.map((s) => (
        <Building key={s.x} s={s} brick={tone} />
      ))}
      {RIGHT.map((s) => (
        <Building key={s.x} s={s} brick={tone} />
      ))}
    </svg>
  );
}
