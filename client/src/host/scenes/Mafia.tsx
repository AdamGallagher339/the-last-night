import { narrationFor } from '../narration/narrationFor';
import { NightTurn } from './NightTurn';
import type { SceneProps } from './types';

const SEATS = [0, 1, 2, 3, 4];

/** Shadowy figures in fedoras around a table lamp. */
function Table() {
  return (
    <svg className="absolute inset-x-0 bottom-0 h-[44%] w-full" viewBox="0 0 800 300" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <defs>
        <radialGradient id="table-lamp">
          <stop offset="0" stopColor="#f0cf7a" stopOpacity="0.8" />
          <stop offset="1" stopColor="#f0cf7a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse className="lamp-glow" cx="400" cy="170" rx="330" ry="120" fill="url(#table-lamp)" />
      {SEATS.map((i) => {
        const cx = 120 + i * 140;
        return (
          <g key={i} className="figure-sway" style={{ animationDelay: `${i * -0.7}s` }} fill="#050404">
            <path d={`M${cx - 38} 300 Q${cx - 40} 190 ${cx} 180 Q${cx + 40} 190 ${cx + 38} 300 Z`} />
            <circle cx={cx} cy="150" r="22" />
            <path d={`M${cx - 36} 142 h72 l-6 -10 h-60 Z M${cx - 22} 134 q22 -34 44 0 Z`} />
          </g>
        );
      })}
      <ellipse cx="400" cy="235" rx="260" ry="34" fill="#2a1d14" />
      <rect x="396" y="185" width="8" height="46" fill="#0c0a08" />
      <path d="M380 188 h40 l-8 -26 h-24 Z" fill="#f0cf7a" className="lamp-glow" />
    </svg>
  );
}

export function Mafia({ view, now }: SceneProps) {
  return <NightTurn view={view} now={now} text={(narrationFor({ id: 'mafia', step: 0 }, view)[0] ?? '')} art={<Table />} />;
}
