import { FogBank } from '../art/Fog';
import { ART_FOR_SCENE } from '../art/sceneArt';
import { SKY } from '../art/palette';
import { Clouds, Moon, Stars } from '../art/Sky';
import { Skyline } from '../art/Skyline';
import { narrationFor } from '../narration/narrationFor';
import { Narration } from '../Narration';
import { Ending } from './Ending';
import type { SceneProps } from './types';

/** The host ended the game early: no winner, no drama, just a quiet close before the final account. */
export function StoryEnds(props: SceneProps) {
  const [line] = narrationFor({ id: 'storyEnds', step: 0 }, props.view);
  return (
    <Ending
      {...props}
      sky={SKY.mist}
      set={ART_FOR_SCENE.storyEnds}
      art={
        <>
          <Stars count={30} />
          <Moon x={50} y={22} size={8} tint="#d6d2c4" />
          <Clouds />
          <Skyline tone="mist" lit={0.15} />
          <FogBank y={88} height={30} opacity={0.4} />
        </>
      }
    >
      <Narration lineKey="ends" text={line ?? ''} className="tv-head" />
    </Ending>
  );
}
