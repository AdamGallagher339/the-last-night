import { Countdown } from '../Countdown';
import { Narration } from '../Narration';
import { isDense, VoteResults } from '../VoteResults';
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

  return (
    <Frame sky="radial-gradient(ellipse at 50% 30%, #3a2216, #0a0807 75%)" smoke>
      {results ? (
        <>
          <Narration lineKey="results" text="THE TOWN HAS SPOKEN." className={isDense(round) ? 'text-[4.2vw] font-display leading-tight' : 'tv-head'} />
          <div className={isDense(round) ? 'mt-[1vw]' : 'mt-[2vw]'}>
            <VoteResults view={view} round={round} />
          </div>
        </>
      ) : (
        <>
          <Narration lineKey={runoff ? 'runoff' : 'vote'} text={runoff ? 'A TIE. VOTE AGAIN.' : 'CAST YOUR VOTES.'} className="tv-head" />
          {runoff && live && (
            <p className="tv-body text-gold">{live.candidates.map((id) => view.players.find((p) => p.id === id)?.name ?? '').join(' or ')}</p>
          )}
          <Countdown endsAt={view.endsAt} now={now} className="tv-huge" />
          <ul className="mt-[1.5vw] flex max-w-[90vw] flex-wrap justify-center gap-[1vw]">
            {voters.map((p) => (
              <li
                key={p.id}
                data-testid={`voter-${p.id}`}
                data-voted={voted.has(p.id)}
                className={`tv-body border px-[1.4vw] py-[0.6vw] ${voted.has(p.id) ? 'border-gold bg-burgundy/70 text-cream' : 'border-cream/20 bg-charcoal/60 text-cream/50'}`}
              >
                {p.name} {voted.has(p.id) ? '✓' : '…'}
              </li>
            ))}
          </ul>
        </>
      )}
    </Frame>
  );
}
