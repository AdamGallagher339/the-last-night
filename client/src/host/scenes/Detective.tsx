import { Skyline } from '../layers/Skyline';
import { narrationFor } from '../narration/narrationFor';
import { NightTurn } from './NightTurn';
import type { SceneProps } from './types';

/** A flashlight sweeping a wall, a magnifier in the beam. */
function Sweep() {
  return (
    <>
      <Skyline lit={0.12} />
      <div className="beam-sweep absolute left-1/2 top-[8%] h-[80%] w-[40%] -translate-x-1/2" aria-hidden>
        <svg viewBox="0 0 200 300" className="h-full w-full" preserveAspectRatio="none">
          <defs>
            <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#f6e6b0" stopOpacity="0.55" />
              <stop offset="1" stopColor="#f6e6b0" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M90 0 H110 L200 300 H0 Z" fill="url(#beam)" />
        </svg>
      </div>
      <svg className="absolute bottom-[12%] right-[10%] w-[14vw]" viewBox="0 0 120 120" aria-hidden>
        <circle cx="50" cy="50" r="34" fill="rgba(240,220,160,0.12)" stroke="#b89b5e" strokeWidth="6" />
        <path d="M76 76 L108 108" stroke="#b89b5e" strokeWidth="10" strokeLinecap="round" />
      </svg>
    </>
  );
}

export function Detective({ view, now }: SceneProps) {
  return <NightTurn view={view} now={now} text={(narrationFor({ id: 'detective', step: 0 }, view)[0] ?? '')} art={<Sweep />} />;
}
