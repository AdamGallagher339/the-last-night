import { Countdown } from '../Countdown';
import { narrationFor } from '../narration/narrationFor';
import { Narration } from '../Narration';
import { PlayerChip } from '../PlayerChip';
import { Frame, StreetLamp } from '../layers/Frame';
import { Skyline } from '../layers/Skyline';
import type { SceneProps } from './types';

export function Discussion({ view, now }: SceneProps) {
  return (
    <Frame sky="linear-gradient(#c88a4c 0%, #5a3a24 35%, #1a1410 100%)" art={<><Skyline lit={0} /><StreetLamp x={8} scale={0.8} /></>}>
      <Narration lineKey="awake" text={(narrationFor({ id: 'discussion', step: 0 }, view)[0] ?? '')} className="tv-head" />
      <Countdown endsAt={view.endsAt} now={now} />
      <ul className="mt-[2vw] flex max-w-[90vw] flex-wrap justify-center gap-[1vw]">
        {view.players.map((p) => (
          <PlayerChip key={p.id} player={p} />
        ))}
      </ul>
    </Frame>
  );
}
