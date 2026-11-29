import { FogBank } from '../art/Fog';
import { SKY } from '../art/palette';
import { ART_FOR_SCENE } from '../art/sceneArt';
import { Clouds, Moon, Stars } from '../art/Sky';
import { Skyline } from '../art/Skyline';
import { narrationFor } from '../narration/narrationFor';
import { Narration } from '../Narration';
import { Ending } from './Ending';
import type { SceneProps } from './types';

/** The town voted out the Jester, and the Jester wins alone. Roles are public now that the game is over. */
export function JesterVictory(props: SceneProps) {
  const [headline, subline] = narrationFor({ id: 'jesterVictory', step: 0 }, props.view);
  return (
    <Ending
      {...props}
      sky={SKY.mist}
      set={ART_FOR_SCENE.jesterVictory}
      art={
        <>
          <Stars count={40} />
          <Moon x={50} y={22} size={8} tint="#d6d2c4" />
          <Clouds />
          <Skyline tone="mist" lit={0.4} />
          <FogBank y={88} height={30} opacity={0.4} />
        </>
      }
    >
      <div data-testid="jester-victory">
        <Narration lineKey="jester" text={headline ?? ''} className="tv-head" />
        <p className="tv-body tv-glow mt-[2vw] italic">{subline}</p>
      </div>
    </Ending>
  );
}
