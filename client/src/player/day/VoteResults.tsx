import type { PublicPlayer, VoteRound } from '@tln/shared';
import { PortraitThumb } from '../../portraits/PortraitThumb';

/** A closed round: who voted for whom, and the tally. Public by design once the round has ended. */
export function VoteResults({ round, players }: { round: VoteRound; players: PublicPlayer[] }) {
  const name = (id: string) => players.find((p) => p.id === id)?.name ?? '?';
  const face = (id: string) => <PortraitThumb id={players.find((p) => p.id === id)?.portrait} className="h-7 w-6" />;
  return (
    <div data-testid="vote-results" className="flex w-full flex-col gap-3">
      <p className="text-center text-ph-sm uppercase tracking-widest text-gold">{round.round === 'runoff' ? 'Runoff results' : 'The votes'}</p>
      <ul className="flex flex-col gap-1">
        {round.votes.map((v) => (
          <li key={v.voterId} className="flex justify-between gap-3 border-b border-gold/20 py-1 text-ph-md">
            <span className="flex min-w-0 items-center gap-2">{face(v.voterId)}<span className="truncate">{name(v.voterId)}</span></span>
            <span className={`flex min-w-0 items-center gap-2 ${v.votedFor ? 'text-cream' : 'italic text-cream/50'}`}>{v.votedFor && face(v.votedFor)}<span className="truncate">{v.votedFor ? name(v.votedFor) : 'abstained'}</span></span>
          </li>
        ))}
      </ul>
      <ul data-testid="tally" className="flex flex-col gap-1 text-center font-display text-ph-md text-gold">
        {round.tally.map((t) => (
          <li key={t.playerId} className="flex items-center justify-center gap-2">
            {face(t.playerId)}
            {name(t.playerId)} — {t.count} {t.count === 1 ? 'vote' : 'votes'}
          </li>
        ))}
      </ul>
    </div>
  );
}
