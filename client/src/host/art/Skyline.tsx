import type { CSSProperties } from 'react';
import { TONES, type Tone } from './palette';
import { skylineModel } from './skylineModel';

const MODEL = skylineModel();

/** Elevated train: a trestle across the mid-distance and, now and then, a lit train crossing it. */
function ElTrain({ color, glow }: { color: string; glow: string }) {
  const legs = Array.from({ length: 28 }, (_, i) => `M${i * 60 + 6} 372v228h5v-228z`).join('');
  const cars = [0, 1, 2, 3].map((i) => {
    const x = 60 + i * 150;
    const win = Array.from({ length: 5 }, (_, k) => `M${x + 12 + k * 26} 346h14v14h-14z`).join('');
    return { x, win };
  });
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1600 600" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <path d={`${legs}M0 366h1600v8H0zM0 378h1600v3H0z`} fill={color} />
      <g className="art-train">
        {cars.map((c) => (
          <g key={c.x}>
            <path d={`M${c.x} 372v-34q0 -8 8 -8h128q8 0 8 8v34z`} fill="#0c0a09" />
            <path d={c.win} fill={glow} opacity="0.85" />
          </g>
        ))}
      </g>
    </svg>
  );
}

export interface SkylineProps {
  tone?: Tone;
  /** 0 = every window dark … 1 = all three window groups cycling. */
  lit?: number;
  /** Show the elevated train crossing now and then. */
  train?: boolean;
  className?: string;
}

/**
 * The Blackwood skyline: four silhouette layers drifting at different speeds (parallax), atmospheric haze between
 * them, windows that switch on and off slowly, a water tower, a church spire and the elevated train.
 */
export function Skyline({ tone = 'night', lit = 0.5, train = true, className = '' }: SkylineProps) {
  const t = TONES[tone];
  const groups = lit <= 0 ? 0 : lit < 0.3 ? 1 : lit < 0.65 ? 2 : 3;
  return (
    <div className={`absolute inset-x-[-5%] bottom-0 h-[82%] ${className}`} data-testid="skyline" aria-hidden>
      {MODEL.layers.map((l, i) => (
        <div key={l.depth} className="absolute inset-0">
          <svg
            className="art-par absolute inset-0 h-full w-full"
            style={{ '--secs': `${l.seconds}s`, '--dx': `-${l.dx}%` } as CSSProperties}
            viewBox="0 0 1600 600"
            preserveAspectRatio="xMidYMax slice"
          >
            <path d={l.d} fill={t.fills[i]} />
            {l.windowCount > 0 && groups > 0 && (
              <g fill={t.window} opacity={0.55 + i * 0.12}>
                {l.windowGroups.slice(0, groups).map((d, g) => (
                  <path key={g} className={`art-win-${g}`} d={d} />
                ))}
              </g>
            )}
          </svg>
          {i === 1 && train && <ElTrain color={t.fills[1]} glow={t.window} />}
          {i < 3 && <div className="absolute inset-x-0 bottom-0 h-[55%]" style={{ background: `linear-gradient(transparent, ${t.haze}${i === 0 ? 'cc' : '88'})` }} />}
        </div>
      ))}
    </div>
  );
}
