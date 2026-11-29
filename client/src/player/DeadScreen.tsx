import type { GamePrivateView, GamePublicView } from '@tln/shared';
import type { PlayerActions } from '../hooks/usePlayerGame';
import { DiscussionScreen } from './day/DiscussionScreen';
import { EliminationScreen } from './day/EliminationScreen';
import { MorningScreen } from './day/MorningScreen';
import { VotedList } from './day/VotedList';
import { GhostChat } from './ghost/GhostChat';
import { TonightPanel } from './ghost/TonightPanel';
import { WhosWho } from './ghost/WhosWho';

/**
 * "From the other side": the public phase and timer as before, plus what only ghosts know (decision #98): every role,
 * the live night and the ghost chat. All of it comes from `priv.ghost`, which the server sends to dead players only.
 */
export function DeadScreen({ pub, priv, actions }: { pub: GamePublicView; priv: GamePrivateView; actions: PlayerActions }) {
  const ghost = priv.ghost;
  return (
    <div data-testid="dead-screen" className="flex min-w-0 flex-1 flex-col gap-5">
      <header className="border-b border-blood/60 pb-3 text-center">
        <p className="font-display text-ph-lg text-blood">From the other side</p>
        <p className="text-ph-sm italic text-cream/60">You are dead. The living can't hear you — no hints out loud.</p>
      </header>
      <PublicEvents pub={pub} />
      {ghost?.tonight && <TonightPanel tonight={ghost.tonight} players={pub.players} />}
      {ghost && <WhosWho roles={ghost.roles} players={pub.players} selfId={priv.playerId} />}
      {ghost && <GhostChat chat={ghost.chat} selfId={priv.playerId} send={actions.ghostChat} />}
    </div>
  );
}

function PublicEvents({ pub }: { pub: GamePublicView }) {
  switch (pub.phase) {
    case 'morning':
      return <MorningScreen endsAt={pub.endsAt} />;
    case 'discussion':
      return <DiscussionScreen endsAt={pub.endsAt} spectator />;
    case 'voting':
    case 'runoff':
      return (
        <div className="flex flex-col items-center justify-center gap-4 py-4 text-center">
          <p className="font-display text-ph-lg text-cream">The living are voting.</p>
          {pub.voting && <VotedList voted={pub.voting.voted} players={pub.players} />}
        </div>
      );
    case 'elimination':
      return <EliminationScreen elimination={pub.elimination ?? { playerId: null }} rounds={pub.voteRounds} players={pub.players} />;
    default:
      return <p className="py-4 text-center text-ph-md italic text-cream/60">The night goes on without you.</p>;
  }
}
