import { Car } from './Car';
import { Cobbles } from './Cobbles';
import { FogBank, Puffs } from './Fog';
import { LampPost, LampReflection } from './LampPost';
import type { Tone } from './palette';
import { Rain } from './Rain';
import { Skyline } from './Skyline';
import { Moon, Clouds, Stars } from './Sky';
import { Storefronts } from './Storefronts';

/** An iron grate in the road with steam rolling out of it. */
export function SteamGrate({ x = 36, bottom = 5 }: { x?: number; bottom?: number }) {
  return (
    <div className="absolute" style={{ left: `${x}%`, bottom: `${bottom}%`, width: '9vw' }} aria-hidden>
      <svg viewBox="0 0 120 30" className="w-full">
        <ellipse cx="60" cy="16" rx="56" ry="11" fill="#050404" />
        {Array.from({ length: 7 }, (_, i) => (
          <path key={i} d={`M${14 + i * 15} 10 L${10 + i * 15} 22`} stroke="#3a2f27" strokeWidth="2" />
        ))}
      </svg>
      <Puffs n={4} size={9} rate="steam" alpha={0.32} className="bottom-[40%] left-0 h-[20vw] w-full" />
    </div>
  );
}

export interface StreetSetProps {
  tone?: Tone;
  /** Night rain. */
  rain?: boolean;
  moon?: boolean;
  /** The parked car and the steam grate. */
  props?: boolean;
  /** Lamp light on or off (off by day). */
  lit?: boolean;
  fog?: number;
}

/**
 * The Blackwood street: skyline behind shopfronts, wet cobbles with lamp reflections, two cast-iron lamps, a parked
 * car, a steaming grate, ground fog and (optionally) light rain and a moon.
 */
export function StreetSet({ tone = 'night', rain = true, moon = true, props = true, lit = true, fog = 0.4 }: StreetSetProps) {
  return (
    <>
      {moon && (
        <>
          <Stars count={50} />
          <Moon x={72} y={16} size={8} />
          <Clouds />
        </>
      )}
      <Skyline tone={tone} lit={lit ? 0.5 : 0.1} className="!h-[72%] !bottom-[14%]" />
      <Storefronts />
      <Cobbles />
      {lit && (
        <>
          <LampReflection x={24} y={84} />
          <LampReflection x={73} y={88} w={8} />
        </>
      )}
      <LampPost x={24} h={66} bottom={13} lit={lit} />
      <LampPost x={73} h={56} bottom={13} lit={lit} flicker="b" />
      {props && (
        <>
          <Car left={40} bottom={9} width={23} />
          <SteamGrate x={60} bottom={3} />
        </>
      )}
      <FogBank y={88} height={24} opacity={fog} />
      {rain && <Rain />}
    </>
  );
}
