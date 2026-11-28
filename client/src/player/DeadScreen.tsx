import type { GamePublicView } from '@tln/shared';
import { DiscussionScreen } from './day/DiscussionScreen';
import { EliminationScreen } from './day/EliminationScreen';
import { MorningScreen } from './day/MorningScreen';
import { VotedList } from './day/VotedList';

/** Spectator view: a "you are dead" banner plus the public events only. No actions are offered. */
export function DeadScreen({ pub }: { pub: GamePublicView }) {
  return (
    <div data-testid="dead-screen" className="flex flex-1 flex-col gap-6">
      <p className="border-b border-blood/60 pb-3 text-center font-display text-ph-lg text-blood">You are dead</p>
      <PublicEvents pub={pub} />
    </div>
  );
}

function PublicEvents({ pub }: { pub: GamePublicView }) {
  switch (pub.phase) {
    case 'morning':
      return <MorningScreen morning={pub.morning} players={pub.players} endsAt={pub.endsAt} />;
    case 'discussion':
      return <DiscussionScreen endsAt={pub.endsAt} spectator />;
    case 'voting':
    case 'runoff':
      return (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <p className="font-display text-ph-lg text-cream">The living are voting.</p>
          {pub.voting && <VotedList voted={pub.voting.voted} players={pub.players} />}
        </div>
      );
    case 'elimination':
      return <EliminationScreen elimination={pub.elimination ?? { playerId: null }} rounds={pub.voteRounds} players={pub.players} />;
    default:
      return <p className="flex flex-1 items-center justify-center text-center text-ph-md italic text-cream/60">The night goes on without you.</p>;
  }
}
