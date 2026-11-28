import { useParams } from 'react-router-dom';
import { NAMESPACES } from '@tln/shared';
import { ConnectionStatus } from '../components/ConnectionStatus';
import { JoinForm } from '../components/player/JoinForm';
import { PlayerLobby } from '../components/player/PlayerLobby';
import { usePlayerLobby } from '../hooks/usePlayerLobby';
import { useSocket } from '../hooks/useSocket';

export function Join() {
  const { code = '' } = useParams();
  const socket = useSocket(NAMESPACES.player);
  const lobby = usePlayerLobby(socket.socket);

  // Errors that belong to the join form; resume errors are handled by clearing the token.
  const formError = lobby.error && lobby.error.code !== 'bad-token' ? lobby.error.message : null;

  return (
    <main className="relative z-10 flex min-h-screen flex-col items-center justify-center gap-6 px-6 py-10 text-center">
      <div>
        <h1 className="font-display text-ph-xl">THE LAST NIGHT</h1>
        <p className="text-ph-md italic tracking-widest text-gold">Blackwood, 1927</p>
      </div>

      {lobby.removed ? (
        <p role="alert" className="panel max-w-sm p-6 text-ph-md italic text-blood" data-testid="removed">
          The host has shown you the door.
        </p>
      ) : lobby.self ? (
        <PlayerLobby self={lobby.self} view={lobby.view} connected={lobby.connected} />
      ) : lobby.resuming ? (
        <p className="italic text-cream/70" data-testid="resuming">
          Finding your seat…
        </p>
      ) : (
        <JoinForm
          initialCode={code}
          serverError={formError}
          disabled={socket.status !== 'connected'}
          onJoin={lobby.join}
        />
      )}

      <ConnectionStatus state={socket} className="items-center text-ph-md" />
    </main>
  );
}
