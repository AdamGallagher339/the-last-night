import { NAMESPACES } from '@tln/shared';
import { ConnectionStatus } from '../components/ConnectionStatus';
import { DifficultyToggle } from '../components/host/DifficultyToggle';
import { JoinPanel } from '../components/host/JoinPanel';
import { PlayerList } from '../components/host/PlayerList';
import { useHostLobby } from '../hooks/useHostLobby';
import { useSocket } from '../hooks/useSocket';

export function Host() {
  const socket = useSocket(NAMESPACES.host);
  const { view, error, setDifficulty, start, removePlayer } = useHostLobby(socket.socket);

  const connectedCount = view?.players.filter((p) => p.connected).length ?? 0;
  const canStart = !!view && !view.locked && connectedCount >= view.min && connectedCount <= view.max;
  const needed = view ? Math.max(0, view.min - connectedCount) : 0;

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
