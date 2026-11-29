/** A man in coat and fedora, feet at y=82, shoulders ±9 wide. Shared by every cinematic; scale it with a transform. */
export function Silhouette({ x = 0, hat, fill }: { x?: number; hat?: boolean; fill: string }) {
  return (
    <g fill={fill} transform={`translate(${x} 0)`}>
      <ellipse cx="0" cy="43.2" rx="3.3" ry="3.9" />
      <rect x="-1.6" y="45.5" width="3.2" height="3" />
      <path d="M-9 50.5 Q-9 48.4 -5 47.8 L-1.8 47.2 H1.8 L5 47.8 Q9 48.4 9 50.5 L9.2 66 L10 82 H-10 L-9.2 66 Z" />
      <path d="M-6.4 52 L-7.2 74 M6.4 52 L7.2 74" stroke="#1c1612" strokeWidth="0.5" fill="none" />
      <path d="M-9 41 Q0 38.6 9 41 Q0 43.4 -9 41 Z M-4.8 40.6 Q-5 34.2 0 33.6 Q5 34.2 4.8 40.6 Z" />
      <path d="M-4.7 39.6 H4.7" stroke="#3a2a22" strokeWidth="1" />
      {hat && <path d="M-9 50.5 Q-9 48.4 -5 47.8 M9 50.5 Q9 48.4 5 47.8" stroke="#f3d98b" strokeOpacity="0.35" strokeWidth="0.5" fill="none" />}
    </g>
  );
}
