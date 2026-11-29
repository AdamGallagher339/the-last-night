import type { ReactNode } from 'react';
import { Countdown } from '../Countdown';
import { Narration } from '../Narration';
import { ART_FOR_SCENE } from '../art/sceneArt';
import { SKY } from '../art/palette';
import { Frame } from '../layers/Frame';
import type { SceneProps } from './types';

type NightScene = 'mafia' | 'doctor' | 'detective' | 'watch';

/**
 * Shared shell for the night turns. It deliberately reads nothing about who is alive, so the TV
 * looks identical whether or not the Doctor/Detective is still in the game.
 */
export function NightTurn({ scene, text, art, view, now, sky = SKY.indoor }: Pick<SceneProps, 'view' | 'now'> & { scene: NightScene; text: string; art: ReactNode; sky?: string }) {
  return (
    <Frame sky={sky} set={ART_FOR_SCENE[scene]} scrim={0.55} art={art}>
      {/* Lifted so the countdown clears the silhouettes at the bottom of the frame (found in the 4K screenshot review). */}
      <div className="flex -translate-y-[12vh] flex-col items-center">
        <Narration lineKey={text} text={text} className="tv-head" />
        <div className="mt-[2vw]">
          <Countdown endsAt={view.endsAt} now={now} className="tv-huge" />
        </div>
      </div>
    </Frame>
  );
}
