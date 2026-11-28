import type { ReactNode } from 'react';
import { Countdown } from '../Countdown';
import { Narration } from '../Narration';
import { Frame } from '../layers/Frame';
import type { SceneProps } from './types';

/**
 * Shared shell for the three night turns. It deliberately reads nothing about who is alive, so the TV
 * looks identical whether or not the Doctor/Detective is still in the game.
 */
export function NightTurn({ text, art, view, now }: Pick<SceneProps, 'view' | 'now'> & { text: string; art: ReactNode }) {
  return (
    <Frame sky="linear-gradient(#0b0b12, #040404)" smoke art={art}>
      <Narration lineKey={text} text={text} className="tv-head" />
      <div className="mt-[3vw]">
        <Countdown endsAt={view.endsAt} now={now} className="tv-huge" />
      </div>
    </Frame>
  );
}
