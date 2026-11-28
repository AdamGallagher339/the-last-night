import { useEffect, useState } from 'react';
import { NAMESPACES } from '@tln/shared';
import { ConnectionStatus } from '../components/ConnectionStatus';
import { DifficultyToggle } from '../components/host/DifficultyToggle';
import { JoinPanel } from '../components/host/JoinPanel';
import { PlayerList } from '../components/host/PlayerList';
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

  if (game) return <SceneDirector view={game} onReturnToLobby={returnToLobby} />;

  return (
    <main className="relative z-10 flex min-h-screen flex-col gap-10 p-16 text-tv-sm">
      <header className="flex items-start justify-between">
        <div>
          <h1 className="font-display text-tv-lg leading-none">THE LAST NIGHT</h1>
          <p className="mt-3 text-tv-sm italic tracking-widest text-gold">Blackwood, 1927</p>
        </div>
        <ConnectionStatus state={socket} className="text-ph-md" />
      </header>

      {!view ? (
        <p className="m-auto text-tv-sm italic text-cream/60">Opening the doors…</p>
      ) : (
        <div className="grid flex-1 grid-cols-[auto_1fr] gap-16">
          <JoinPanel view={view} />
          <section className="flex flex-col gap-8">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-tv-md">The Guests</h2>
              <p className="font-display text-tv-md text-gold" data-testid="player-count">
                {view.count} / {view.max}
              </p>
            </div>
            <PlayerList players={view.players} onRemove={removePlayer} canRemove={!view.locked} />
            <div className="mt-auto flex flex-col gap-6">
              <DifficultyToggle value={view.difficulty} onChange={setDifficulty} disabled={view.locked} />
              {error && (
                <p role="alert" className="text-ph-lg text-blood" data-testid="host-error">
                  {error}
                </p>
              )}
              <div className="flex items-center gap-8">
                <button
                  type="button"
                  disabled={!canStart}
                  onClick={start}
                  data-testid="start"
                  className="border-2 border-gold bg-burgundy px-12 py-5 font-display text-tv-md text-cream transition-opacity enabled:hover:bg-burgundy/80 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {view.locked ? 'Starting…' : 'Begin the Night'}
                </button>
                {!view.locked && needed > 0 && (
                  <p className="text-ph-lg italic text-cream/60" data-testid="min-hint">
                    At least {view.min} guests must be here to begin — {needed} more {needed === 1 ? 'is' : 'are'} needed.
                  </p>
                )}
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
