import type { PublicPlayer, VoteRound } from '@tln/shared';
import { WantedFrame } from '../../portraits/WantedFrame';
import { VoteResults } from './VoteResults';

interface Props {
  elimination: { playerId: string | null };
  rounds: VoteRound[];
  players: PublicPlayer[];
}

/** The town's verdict. Roles are never revealed here (only at game over). */
export function EliminationScreen({ elimination, rounds, players }: Props) {
  const eliminated = players.find((p) => p.id === elimination.playerId);
  const who = eliminated?.name;
  const last = rounds[rounds.length - 1];
  return (
    <div className="tln-fadein flex flex-1 flex-col items-center gap-6 py-4 text-center">
      {eliminated && <WantedFrame id={eliminated.portrait} name={eliminated.name} className="w-44 text-[0.95rem]" />}
      <p data-testid="elimination" className="font-display text-ph-lg text-cream">
        {who ? `${who} has been eliminated.` : 'The town could not decide. No one is eliminated.'}
      </p>
      {last && <VoteResults round={last} players={players} />}
    </div>
  );
}
