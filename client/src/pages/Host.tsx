import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { NAMESPACES } from '@tln/shared';
import { AudioHost } from '../audio/AudioHost';
import { LobbyScreen } from '../components/host/LobbyScreen';
import { AdminMenu } from '../host/admin/AdminMenu';
import { SceneDirector } from '../host/SceneDirector';
import { useHostGame } from '../hooks/useHostGame';
import { useHostLobby } from '../hooks/useHostLobby';
import { useOnlineRoom } from '../hooks/useOnlineRoom';
import { useSocket } from '../hooks/useSocket';
import { OnlineRoomMenu } from '../host/OnlineRoomMenu';
import { ReconnectBanner } from '../player/ReconnectBanner';

type KeyState = { status: 'loading' } | { status: 'forbidden' } | { status: 'ready'; hostKey: string };

const KEY_RETRY_MS = 2000;

/**
 * The server hands the host key only to the laptop itself (loopback); phones get 403. `refresh` fetches it again:
 * after a server restart the old key is no longer valid, so the host page asks for the new one and reconnects.
 */
function useHostKey(): { key: KeyState; refresh: () => void } {
  const [key, setKey] = useState<KeyState>({ status: 'loading' });
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    fetch('/api/host-key')
      .then(async (r) => setKey(r.ok ? { status: 'ready', hostKey: (await r.json()).hostKey } : { status: 'forbidden' }))
      .catch(() => setKey({ status: 'forbidden' }));
    return () => clearTimeout(timer.current);
  }, []);
  const refresh = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      fetch('/api/host-key')
        .then(async (r) => {
          if (!r.ok) return refresh();
          const { hostKey } = await r.json();
          setKey((cur) => (cur.status === 'ready' && cur.hostKey === hostKey ? cur : { status: 'ready', hostKey }));
        })
        .catch(refresh); // the server may still be starting: try again
    }, KEY_RETRY_MS);
  }, []);
  return { key, refresh };
}

/** `/api/info` says `online` on a hosted server; anything else (including an unreachable server) is the laptop flow. */
export function Host() {
  const [online, setOnline] = useState<boolean | null>(null);
  useEffect(() => {
    fetch('/api/info')
      .then((r) => r.json())
      .then((info: { mode?: string }) => setOnline(info.mode === 'online'))
      .catch(() => setOnline(false));
  }, []);
  if (online === null) return null;
  return online ? <OnlineHost /> : <LocalHost />;
}

function LocalHost() {
  const { key, refresh } = useHostKey();
  if (key.status === 'forbidden') return <LaptopOnly />;
  return <HostLobby auth={key.status === 'ready' ? { hostKey: key.hostKey } : null} onUnauthorized={refresh} />;
}

/** Hosted: each TV owns one room (its token is kept in this browser); a stale token means the room is gone, so start another. */
function OnlineHost() {
  const { state, fresh } = useOnlineRoom();
  if (state.status === 'error') {
    return (
      <main className="relative z-10 flex min-h-screen flex-col items-center justify-center gap-6 p-10 text-center">
        <h1 className="font-display text-ph-xl">THE LAST NIGHT</h1>
        <p role="alert" className="panel max-w-md p-6 text-ph-md italic text-blood" data-testid="room-error">
          {state.message}
        </p>
        <button type="button" className="border-2 border-gold bg-burgundy px-6 py-3 font-display text-cream" onClick={fresh}>
          Try again
        </button>
      </main>
    );
  }
  const room = state.status === 'ready' ? state.room : null;
  return (
    <HostLobby
      online
      key={room?.code}
      auth={room ? { code: room.code, hostToken: room.hostToken } : null}
      onUnauthorized={fresh}
      tray={room && <OnlineRoomMenu room={room} onNewRoom={fresh} />}
    />
  );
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

function HostLobby({ auth, onUnauthorized, tray, online = false }: { auth: Record<string, string> | null; onUnauthorized: () => void; tray?: ReactNode; online?: boolean }) {
  const socket = useSocket(NAMESPACES.host, {
    auth: auth ?? undefined,
    enabled: auth !== null,
    onConnectError: (error) => error.message === 'unauthorized' && onUnauthorized(),
  });
  const { view, error, setDifficulty, setSettings, start, removePlayer } = useHostLobby(socket.socket);
  const { game, returnToLobby, playAgain, newEvening, admin, notice } = useHostGame(socket.socket);
  // The ending beat is a local timer; "skip" jumps straight to the final account.
  const [endingSkipped, setEndingSkipped] = useState(false);
  useEffect(() => setEndingSkipped(false), [game?.phase !== 'gameOver']);

  const connectedCount = view?.players.filter((p) => p.connected).length ?? 0;
  const canStart = !!view && !view.locked && connectedCount >= view.min && connectedCount <= view.max;
  const needed = view ? Math.max(0, view.min - connectedCount) : 0;

  const actions = {
    ...admin,
    skipCinematic: () => (game?.phase === 'gameOver' ? setEndingSkipped(true) : admin.skipCinematic()),
  };

  return (
    <>
      <ReconnectBanner status={socket.status} tv message="Connection to the server lost. Reconnecting…" />
      {/* Sound and admin icons share one tray, top-right, clear of the lobby's start button and the scenes. */}
      <div className="fixed right-[1.2vw] top-[1.2vw] z-50 flex items-start gap-[0.8vw]" data-testid="host-tray">
        {/* Subscribed before SceneDirector mounts, so the first scene's cues are heard. */}
        <AudioHost view={game} online={online} />
        {tray}
        {game && <AdminMenu view={game} actions={actions} error={error} />}
      </div>
      {notice && (
        <p role="status" data-testid="host-notice" className="panel tv-small fixed bottom-[3vw] left-1/2 z-50 -translate-x-1/2 px-[2vw] py-[0.8vw] italic text-cream">
          {notice}
        </p>
      )}
      {game ? (
        <SceneDirector
          view={game}
          seed={auth?.code}
          onReturnToLobby={returnToLobby}
          ending={view ? { scoreboard: view.scoreboard, onPlayAgain: playAgain, onNewEvening: newEvening, error } : undefined}
          summaryDelayMs={endingSkipped ? 0 : undefined}
        />
      ) : (
        <LobbyScreen
          view={view}
          connection={socket}
          error={error}
          canStart={canStart}
          needed={needed}
          onDifficulty={setDifficulty}
          onSettings={setSettings}
          onStart={start}
          onRemove={removePlayer}
          onNewEvening={newEvening}
        />
      )}
    </>
  );
}
