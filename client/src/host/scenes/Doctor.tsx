import { StreetLamp } from '../layers/Frame';
import { Skyline } from '../layers/Skyline';
import { narrationFor } from '../narration/narrationFor';
import { NightTurn } from './NightTurn';
import type { SceneProps } from './types';

/** A lantern carried through the sleeping streets. */
function Streets() {
  return (
    <>
      <Skyline lit={0.1} />
      <StreetLamp x={80} scale={0.7} />
      <div className="lantern-walk absolute bottom-[16%] left-0">
        <svg width="14vw" height="18vw" viewBox="0 0 100 130" aria-hidden>
          <defs>
            <radialGradient id="lantern-glow">
              <stop offset="0" stopColor="#ffd98a" stopOpacity="0.9" />
              <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle className="lamp-glow" cx="50" cy="70" r="48" fill="url(#lantern-glow)" />
          <path d="M44 50 q6 -14 12 0" fill="none" stroke="#0c0a08" strokeWidth="3" />
          <rect x="40" y="52" width="20" height="26" fill="#ffd98a" stroke="#0c0a08" strokeWidth="3" />
          <path d="M50 78 L38 128 M50 78 L62 128" stroke="#050404" strokeWidth="9" />
        </svg>
      </div>
    </>
  );
}

export function Doctor({ view, now }: SceneProps) {
  return <NightTurn view={view} now={now} text={(narrationFor({ id: 'doctor', step: 0 }, view)[0] ?? '')} art={<Streets />} />;
}
