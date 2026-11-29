import { Moon, Stars, Clouds } from '../art/Sky';
import { FogBank } from '../art/Fog';
import { ART_FOR_SCENE } from '../art/sceneArt';
import { SKY } from '../art/palette';
import { Skyline } from '../art/Skyline';
import { narrationFor } from '../narration/narrationFor';
import { Narration } from '../Narration';
import { Frame } from '../layers/Frame';
import type { SceneProps } from './types';

export function Intro({ view, step }: SceneProps) {
  return (
    <Frame
      sky={SKY.night}
      set={ART_FOR_SCENE.intro}
      drift="pan"
      art={
        <>
          <Stars />
          <Moon x={74} y={20} size={9} />
          <Clouds />
          <Skyline tone="night" lit={0.7} />
          <FogBank y={92} height={22} opacity={0.35} />
        </>
      }
    >
      <Narration lineKey={step} text={narrationFor({ id: 'intro', step }, view)[0] ?? ''} className="tv-head" />
    </Frame>
  );
}
