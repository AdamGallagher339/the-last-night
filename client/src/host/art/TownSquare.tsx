import { ClockTower } from './ClockTower';
import { Cobbles } from './Cobbles';
import { FogBank } from './Fog';
import { LampPost } from './LampPost';
import { Clouds, SunDisc } from './Sky';
import { Skyline } from './Skyline';
import { Storefronts } from './Storefronts';

/** Flags strung between rooftops, swaying. */
function Bunting({ className }: { className: string }) {
  const flags = Array.from({ length: 12 }, (_, i) => {
    const x = 20 + i * 62;
    const y = 30 + Math.sin((i / 11) * Math.PI) * 38;
    return { x, y, c: ['#5c1a28', '#ece3cf', '#b89b5e'][i % 3]! };
  });
  return (
    <svg className={`art-bunting absolute ${className}`} viewBox="0 0 780 110" aria-hidden>
      <path d="M0 20Q390 110 780 20" fill="none" stroke="#1c130e" strokeWidth="2.5" />
      {flags.map((f, i) => (
        <path key={i} d={`M${f.x} ${f.y}h30l-15 34z`} fill={f.c} opacity="0.85" />
      ))}
    </svg>
  );
}

/**
 * Blackwood's town square for the daytime scenes: sepia sun, drifting haze, shopfronts, bunting, a cobbled plaza with
 * long shadows and the clock tower whose hands follow the countdown. `dusk` is the voting variant: lamps are lit.
 */
export function TownSquare({ remainingMs, dusk = false }: { remainingMs: number | null; dusk?: boolean }) {
  return (
    <>
      <SunDisc x={dusk ? 78 : 80} y={dusk ? 50 : 26} size={dusk ? 16 : 16} className={dusk ? 'opacity-90' : 'opacity-70'} />
      <Clouds color={dusk ? '90, 40, 40' : '255, 235, 200'} />
      <Skyline tone={dusk ? 'dusk' : 'sepia'} lit={dusk ? 0.4 : 0} train={false} className="!h-[66%] !bottom-[16%]" />
      <Storefronts tone={dusk ? '#2a1a1a' : '#6a4630'} />
      <ClockTower remainingMs={remainingMs} className="bottom-[19%] left-[6%] h-[80%]" />
      <Bunting className="left-[14%] top-[17%] w-[56%]" />
      <Cobbles stone={dusk ? '#3a2a26' : '#8a6a4c'} sheen="255, 232, 190" className="inset-x-0 bottom-0 h-[26%]" />
      <div className="absolute inset-x-0 bottom-0 h-[26%]" style={{ background: 'linear-gradient(100deg, rgba(20, 10, 6, 0.55) 0%, transparent 38%, rgba(20, 10, 6, 0.35) 100%)' }} aria-hidden />
      <LampPost x={27} h={56} bottom={14} lit={dusk} />
      <LampPost x={90} h={52} bottom={14} lit={dusk} flicker="b" />
      <FogBank y={86} height={20} opacity={dusk ? 0.28 : 0.22} color={dusk ? '230, 180, 150' : '255, 235, 205'} />
    </>
  );
}
