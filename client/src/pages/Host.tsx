import { useEffect, useState } from 'react';
import { NAMESPACES } from '@tln/shared';
import { AudioHost } from '../audio/AudioHost';
import { LobbyScreen } from '../components/host/LobbyScreen';
import { SceneDirector } from '../host/SceneDirector';
import { useHostGame } from '../hooks/useHostGame';
import { useHostLobby } from '../hooks/useHostLobby';
import { useSocket } from '../hooks/useSocket';

type KeyState = { status: 'loading' } | { status: 'forbidden' } | { status: 'ready'; hostKey: string };

/** The server hands the host key only to the laptop itself (loopback); phones get 403. */
function useHostKey(): KeyState {
  const [state, setState] = useState<KeyState>({ status: 'loading' });
  useEffect(() => {
    fetch('/api/host-key')
      .then(async (r) => setState(r.ok ? { status: 'ready', hostKey: (await r.json()).hostKey } : { status: 'forbidden' }))
      .catch(() => setState({ status: 'forbidden' }));
  }, []);
  return state;
}

export function Host() {
  const key = useHostKey();
  if (key.status === 'forbidden') return <LaptopOnly />;
  return <HostLobby hostKey={key.status === 'ready' ? key.hostKey : null} />;
}

function LaptopOnly() {
  const port = window.location.port ? `:${window.location.port}` : '';
  return (
    <main className="relative z-10 flex min-h-screen flex-col items-center justify-center gap-6 p-10 text-center">
      <h1 className="font-display text-ph-xl">THE LAST NIGHT</h1>
      <p role="alert" className="panel max-w-md p-6 text-ph-md italic text-blood" data-testid="laptop-only">
        Open the host screen on the laptop running the game (http://localhost{port}/host).
      </p>
    </main>
  );
}

function HostLobby({ hostKey }: { hostKey: string | null }) {
  const socket = useSocket(NAMESPACES.host, { auth: hostKey ? { hostKey } : undefined, enabled: hostKey !== null });
  const { view, error, setDifficulty, start, removePlayer } = useHostLobby(socket.socket);
  const { game, returnToLobby } = useHostGame(socket.socket);

  const connectedCount = view?.players.filter((p) => p.connected).length ?? 0;
  const canStart = !!view && !view.locked && connectedCount >= view.min && connectedCount <= view.max;
  const needed = view ? Math.max(0, view.min - connectedCount) : 0;

  return (
    <>
      {/* Subscribed before SceneDirector mounts, so the first scene's cues are heard. */}
      <AudioHost view={game} />
      {game ? (
        <SceneDirector view={game} onReturnToLobby={returnToLobby} />
      ) : (
        <LobbyScreen
          view={view}
          connection={socket}
          error={error}
          canStart={canStart}
          needed={needed}
          onDifficulty={setDifficulty}
          onStart={start}
          onRemove={removePlayer}
        />
      )}
    </>
  );
}
