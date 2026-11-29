import { Countdown } from '../Countdown';
import { SKY } from '../art/palette';
import { ART_FOR_SCENE } from '../art/sceneArt';
import { TownSquare } from '../art/TownSquare';
import { narrationFor } from '../narration/narrationFor';
import { Narration } from '../Narration';
import { PlayerChip } from '../PlayerChip';
import { Frame } from '../layers/Frame';
import type { SceneProps } from './types';

export function Discussion({ view, now }: SceneProps) {
  const remaining = view.endsAt === null ? null : Math.max(0, view.endsAt - now);
  return (
    <Frame sky={SKY.sepia} set={ART_FOR_SCENE.discussion} drift="pan" scrim={0.55} art={<TownSquare remainingMs={remaining} />}>
      <Narration lineKey="awake" text={narrationFor({ id: 'discussion', step: 0 }, view)[0] ?? ''} className="tv-head" />
      <Countdown endsAt={view.endsAt} now={now} />
      <ul className="mt-[2vw] flex max-w-[90vw] flex-wrap justify-center gap-[1vw]">
        {view.players.map((p) => (
          <PlayerChip key={p.id} player={p} />
        ))}
      </ul>
    </Frame>
  );
}
