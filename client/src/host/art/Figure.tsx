/**
 * A man in a fedora and overcoat, seen from the chest up, as an SVG group centred at 0,0 (feet/chest line at y=0,
 * hat at about y=-130). Pure silhouette with a rim of light on the shoulders and hat brim.
 */
export function FedoraBust({ fill = '#060505', rim = '#f3d98b', rimOpacity = 0.35, collar = true, tilt = 0 }: { fill?: string; rim?: string; rimOpacity?: number; collar?: boolean; tilt?: number }) {
  return (
    <g fill={fill}>
      <path d="M-50 40 L-50 -4 Q-48 -52 -24 -66 L-11 -72 H11 L24 -66 Q48 -52 50 -4 L50 40 Z" />
      <g transform={`rotate(${tilt} 0 -72)`}>
        <rect x="-8" y="-86" width="16" height="18" />
        <ellipse cx="0" cy="-92" rx="15" ry="19" />
        <path d="M-34 -104 Q-32 -111 -10 -111 H10 Q32 -111 34 -104 Q30 -97 0 -97 Q-30 -97 -34 -104 Z" />
        <path d="M-18 -106 Q-19 -134 -4 -136 Q0 -131 4 -136 Q19 -134 18 -106 Z" />
        <path d="M-18 -108 H18" stroke="#2a1d14" strokeWidth="4" fill="none" />
      </g>
      {collar && <path d="M-11 -72 L0 -50 L11 -72 L5 -74 L0 -64 L-5 -74 Z" fill="#ece3cf" opacity="0.22" />}
      <path d="M-48 -8 Q-47 -52 -24 -65 M24 -65 Q47 -52 48 -8" fill="none" stroke={rim} strokeWidth="2" strokeOpacity={rimOpacity} />
      <path d="M-34 -104 Q-32 -111 -10 -111" fill="none" stroke={rim} strokeWidth="1.6" strokeOpacity={rimOpacity} transform={`rotate(${tilt} 0 -72)`} />
    </g>
  );
}

/** A coat-and-hat figure for walking scenes: full body with swinging legs; the caller adds a lantern or bag. */
export function Walker({ fill = '#050404', rim = '#ffd98a' }: { fill?: string; rim?: string }) {
  return (
    <g fill={fill}>
      <g className="art-leg-a"><path d="M-12 120 L-6 184 H-18 L-22 184 L-20 120 Z" /></g>
      <g className="art-leg-b"><path d="M2 120 L6 184 H16 L18 184 L10 120 Z" /></g>
      <g className="art-bob">
        <path d="M-30 124 L-34 60 Q-34 34 -16 28 H16 Q34 34 34 60 L32 124 Z" />
        <rect x="-6" y="14" width="12" height="16" />
        <ellipse cx="0" cy="8" rx="12" ry="14" />
        <path d="M-26 -2 Q-24 -8 -8 -8 H8 Q24 -8 26 -2 Q22 4 0 4 Q-22 4 -26 -2 Z" />
        <path d="M-14 -4 Q-15 -26 -3 -28 Q0 -24 3 -28 Q15 -26 14 -4 Z" />
        <path d="M-32 54 Q-33 34 -16 28 M16 28 Q33 34 32 54" fill="none" stroke={rim} strokeWidth="1.6" strokeOpacity="0.4" />
      </g>
    </g>
  );
}
