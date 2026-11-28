import { Frame, StreetLamp } from '../layers/Frame';
import { Skyline } from '../layers/Skyline';

/** Ambient night: a quiet town between turns. Also the fallback backdrop. */
export function Sleeping() {
  return (
    <Frame
      sky="linear-gradient(#0e0d12, #050505)"
      smoke
      art={
        <>
          <Skyline lit={0.08} />
          <StreetLamp x={22} />
          <StreetLamp x={70} scale={0.8} />
        </>
      }
    >
      <p className="tv-body tv-glow italic text-cream/60">Blackwood sleeps.</p>
    </Frame>
  );
}
