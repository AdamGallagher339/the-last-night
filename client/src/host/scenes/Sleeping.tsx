import { ART_FOR_SCENE } from '../art/sceneArt';
import { SKY } from '../art/palette';
import { StreetSet } from '../art/StreetSet';
import { Frame } from '../layers/Frame';

/** Ambient night: a quiet, rainy street between turns. Also the fallback backdrop. */
export function Sleeping() {
  return (
    <Frame sky={SKY.deepNight} set={ART_FOR_SCENE.sleeping} drift="push" art={<StreetSet />}>
      <p className="tv-body tv-glow italic text-cream/70">Blackwood sleeps.</p>
    </Frame>
  );
}
