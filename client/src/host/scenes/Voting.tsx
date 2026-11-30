import { PortraitThumb } from '../../portraits/PortraitThumb';
import { Countdown } from '../Countdown';
import { narrationFor } from '../narration/narrationFor';
import { Narration } from '../Narration';
import { isDense, VoteResults } from '../VoteResults';
import { SKY } from '../art/palette';
import { ART_FOR_SCENE } from '../art/sceneArt';
import { TownSquare } from '../art/TownSquare';
import { Frame } from '../layers/Frame';
import type { SceneProps } from './types';

/** Live ballot (who has voted, never for whom) or, once a round closes, the results reveal. */
export function Voting({ view, step, now }: SceneProps) {
  const round = view.voteRounds[view.voteRounds.length - 1];
  const live = view.voting;
  const results = step === 0 && round;
  const voters = view.players.filter((p) => p.alive);
  const voted = new Set(live?.voted ?? []);
  const runoff = live?.round === 'runoff';
  const lines = narrationFor({ id: 'voting', step: results ? 0 : 1 }, view);

  return (
    <Frame sky={SKY.dusk} set={ART_FOR_SCENE.voting} drift="pan" scrim={0.62} art={<TownSquare dusk remainingMs={view.endsAt === null ? null : Math.max(0, view.endsAt - now)} />}>
      {results ? (
        <>
          <Narration lineKey="results" text={lines[0] ?? ''} className={isDense(round) ? 'text-[4.2vw] font-display leading-tight' : 'tv-head'} />
          <div className={isDense(round) ? 'mt-[1vw]' : 'mt-[2vw]'}>
            <VoteResults view={view} round={round} />
          </div>
        </>
      ) : (
        <>
          <Narration lineKey={runoff ? 'runoff' : 'vote'} text={lines[0] ?? ''} className="tv-head" />
          {runoff && live && (
            <p className="tv-body text-gold">{lines[1] ?? ''}</p>
          )}
          <Countdown endsAt={view.endsAt} now={now} className="tv-huge" />
          <ul className="mt-[1.5vw] flex max-w-[90vw] flex-wrap justify-center gap-[1vw]">
            {voters.map((p) => (
              <li
                key={p.id}
                data-testid={`voter-${p.id}`}
                data-voted={voted.has(p.id)}
                className={`tv-body flex items-center gap-[0.8vw] border px-[1.4vw] py-[0.6vw] ${voted.has(p.id) ? 'border-gold bg-burgundy/70 text-cream' : 'border-cream/20 bg-charcoal/60 text-cream/50'}`}
              >
                <PortraitThumb id={p.portrait} className="h-[3.4vw] w-[2.8vw]" />
                <span>{p.name} {voted.has(p.id) ? '✓' : '…'}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Frame>
  );
}
