import { useState } from 'react';
import type { PublicPlayer, VotePrivate } from '@tln/shared';
import type { PlayerActions } from '../../hooks/usePlayerGame';
import { Countdown } from '../Countdown';
import { PlayerPicker } from '../PlayerPicker';
import { VotedList } from './VotedList';

interface Props {
  vote: VotePrivate;
  voting: { round: 'main' | 'runoff'; candidates: string[]; voted: string[] };
  players: PublicPlayer[];
  selfId: string;
  endsAt: number | null;
  actions: PlayerActions;
}

/** Vote: select → confirm dialog → locked. The server refuses a second vote, so the UI never offers one. */
export function VotePanel({ vote, voting, players, selfId, endsAt, actions }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const nameOf = (id: string | null) => players.find((p) => p.id === id)?.name ?? 'someone';

  const cast = () => {
    if (selected) actions.vote(selected);
    setSelected(null);
  };

  return (
    <section data-testid="vote-panel" className="flex w-full flex-1 flex-col gap-4">
      <header className="flex items-center justify-between">
        <h2 className="font-display text-ph-lg text-cream">{vote.round === 'runoff' ? 'Runoff' : 'The Vote'}</h2>
        <Countdown endsAt={endsAt} className="text-ph-lg" />
      </header>

      {vote.myVote ? (
        <p data-testid="vote-locked" className="tln-fadein border border-gold/60 bg-burgundy/40 p-4 text-center text-ph-md text-cream">
          Your vote is cast. You chose {nameOf(vote.myVote)}.
        </p>
      ) : vote.options.length ? (
        <>
          <p className="text-ph-md italic text-cream/70">{vote.round === 'runoff' ? 'A tie. The town must choose again.' : 'Who should the town send away?'}</p>
          <PlayerPicker options={vote.options} players={players} selfId={selfId} selectedId={selected} onSelect={setSelected} />
        </>
      ) : (
        <p className="text-center text-ph-md italic text-cream/60">There is no one you may vote for.</p>
      )}

      <VotedList voted={voting.voted} players={players} />

      {selected && !vote.myVote && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-noir/80 p-4 sm:items-center" role="presentation">
          <div role="dialog" aria-modal="true" aria-label="Confirm your vote" className="panel tln-fadein flex w-full max-w-sm flex-col gap-4 p-6 text-center">
            <p className="font-display text-ph-lg text-cream">Cast your vote against {nameOf(selected)}?</p>
            <p className="text-ph-sm italic text-cream/60">You cannot change it afterwards.</p>
            <button type="button" data-testid="vote-confirm" onClick={cast} className="min-h-[56px] border-2 border-gold bg-burgundy font-display text-ph-lg text-cream">
              Cast vote
            </button>
            <button type="button" data-testid="vote-cancel" onClick={() => setSelected(null)} className="min-h-[48px] border border-cream/30 text-ph-md text-cream/80">
              Not yet
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
