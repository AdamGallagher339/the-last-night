import type { PublicPlayer, VoteRound } from '@tln/shared';

/** A closed round: who voted for whom, and the tally. Public by design once the round has ended. */
export function VoteResults({ round, players }: { round: VoteRound; players: PublicPlayer[] }) {
  const name = (id: string) => players.find((p) => p.id === id)?.name ?? '?';
  return (
    <div data-testid="vote-results" className="flex w-full flex-col gap-3">
      <p className="text-center text-ph-sm uppercase tracking-widest text-gold">{round.round === 'runoff' ? 'Runoff results' : 'The votes'}</p>
      <ul className="flex flex-col gap-1">
        {round.votes.map((v) => (
          <li key={v.voterId} className="flex justify-between gap-3 border-b border-gold/20 py-1 text-ph-md">
            <span className="truncate">{name(v.voterId)}</span>
            <span className={`truncate ${v.votedFor ? 'text-cream' : 'italic text-cream/50'}`}>{v.votedFor ? name(v.votedFor) : 'abstained'}</span>
          </li>
        ))}
      </ul>
      <ul data-testid="tally" className="flex flex-col gap-1 text-center font-display text-ph-md text-gold">
        {round.tally.map((t) => (
          <li key={t.playerId}>
            {name(t.playerId)} — {t.count} {t.count === 1 ? 'vote' : 'votes'}
          </li>
        ))}
      </ul>
    </div>
  );
}
