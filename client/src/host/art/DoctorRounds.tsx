import { Cobbles } from './Cobbles';
import { Walker } from './Figure';
import { FogBank } from './Fog';
import { LampPost, LampReflection } from './LampPost';
import { Moon, Stars } from './Sky';
import { Skyline } from './Skyline';
import { Storefronts } from './Storefronts';

/** The round doctor's bag: black leather with a clasp and handle, as a silhouette in the walker's hand. */
function Bag() {
  return (
    <g transform="translate(34 118)">
      <path d="M-2 -8 Q10 -22 22 -8" fill="none" stroke="#050404" strokeWidth="4" />
      <path d="M-8 -8 H28 L34 28 H-14 Z" fill="#050404" />
      <path d="M-10 4 H30" stroke="#ffd98a" strokeOpacity="0.4" strokeWidth="1.5" />
      <rect x="9" y="0" width="4" height="7" fill="#ffd98a" opacity="0.6" />
    </g>
  );
}

/** The Doctor's rounds: a lantern and a medical bag walking the sleeping, foggy streets. Identical whoever is alive. */
export function DoctorRounds() {
  return (
    <>
      <Stars count={40} />
      <Moon x={22} y={15} size={6} tint="#d8d2c0" />
      <Skyline tone="night" lit={0.25} className="!h-[70%] !bottom-[15%]" />
      <Storefronts tone="#12100f" />
      <Cobbles />
      <LampReflection x={82} y={88} />
      <LampPost x={82} h={50} bottom={14} />
      <LampPost x={12} h={44} bottom={15} flicker="b" />
      <FogBank y={70} height={34} opacity={0.4} color="170, 175, 190" />
      {/* the doctor walks left to right across the street */}
      <div className="art-walk absolute bottom-[12%] left-0 w-[11vw]">
        <svg viewBox="-70 -60 180 280" className="w-full overflow-visible" aria-hidden>
          <defs>
            <radialGradient id="dr-lantern">
              <stop offset="0" stopColor="#ffd98a" stopOpacity="0.95" />
              <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="30" cy="190" rx="110" ry="12" fill="url(#dr-lantern)" opacity="0.5" />
          <Walker />
          <Bag />
          <g transform="translate(-36 66)">
            <g className="art-lantern">
              <path d="M0 0 V14" stroke="#050404" strokeWidth="3" />
              <circle className="art-flicker" cx="0" cy="34" r="74" fill="url(#dr-lantern)" opacity="0.8" />
              <rect x="-9" y="14" width="18" height="26" fill="#ffe29a" stroke="#050404" strokeWidth="3" />
              <path d="M-11 14 H11 L5 6 H-5 Z" fill="#050404" />
            </g>
          </g>
        </svg>
      </div>
      <FogBank y={92} height={30} opacity={0.5} color="190, 192, 205" slow />
    </>
  );
}
