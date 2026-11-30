import { useParams } from 'react-router-dom';
import { NAMESPACES } from '@tln/shared';
import { Loading } from '../components/Loading';
import { ConnectionStatus } from '../components/ConnectionStatus';
import { usePlayerGame } from '../hooks/usePlayerGame';
import { usePlayerLobby } from '../hooks/usePlayerLobby';
import { useSocket } from '../hooks/useSocket';
import { JoinForm } from '../player/lobby/JoinForm';
import { PlayerLobby } from '../player/lobby/PlayerLobby';
import { PlayerGame } from '../player/PlayerGame';
import { ReconnectBanner } from '../player/ReconnectBanner';

export function Join() {
  const { code = '' } = useParams();
  const socket = useSocket(NAMESPACES.player);
  const lobby = usePlayerLobby(socket.socket);
  const game = usePlayerGame(socket.socket);

  // Errors that belong to the join form; resume errors are handled by clearing the token.
  const formError = lobby.error && lobby.error.code !== 'bad-token' ? lobby.error.message : null;

  // A joined player whose game has started sees the game; `game:closed` clears it and the lobby returns.
  if (lobby.self && game.pub && !lobby.removed) {
    return (
      <>
        <ReconnectBanner status={socket.status} />
        <PlayerGame pub={game.pub} priv={game.priv} actions={game.actions} error={game.error} dismissError={game.dismissError} notice={game.notice} />
      </>
    );
  }

  return (
    <main className="relative z-10 flex min-h-screen flex-col items-center justify-center gap-6 px-6 py-10 text-center">
      <ReconnectBanner status={socket.status} />
      <div>
        <h1 className="font-display text-ph-xl">THE LAST NIGHT</h1>
        <p className="text-ph-md italic tracking-widest text-gold">Blackwood, 1927</p>
      </div>

      {lobby.removed ? (
        <p role="alert" className="panel max-w-sm p-6 text-ph-md italic text-blood" data-testid="removed">
          The host has shown you the door.
        </p>
      ) : lobby.self ? (
        <PlayerLobby self={lobby.self} view={lobby.view} connected={lobby.connected} onPortrait={lobby.setPortrait} />
      ) : lobby.resuming ? (
        <Loading testId="resuming" text="Finding your seat…" className="min-h-[8rem]" />
      ) : (
        <>
          {lobby.restarted && (
            <p role="alert" className="panel max-w-sm p-4 text-ph-md italic text-blood" data-testid="restarted">
              The game was restarted — please join again.
            </p>
          )}
          <JoinForm
          initialCode={code}
          serverError={formError}
          disabled={socket.status !== 'connected'}
          onJoin={lobby.join}
          />
        </>
      )}

      <ConnectionStatus state={socket} className="items-center text-ph-md" />
    </main>
  );
}
