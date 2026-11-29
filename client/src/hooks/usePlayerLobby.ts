import { useCallback, useEffect, useState } from 'react';
import { EVENTS, type ErrorPayload, type PortraitId, type JoinedPayload, type LobbyPublicView, type PlayerSelfView } from '@tln/shared';
import type { AppSocket } from './useSocket';

const TOKEN_KEY = 'tln.session';

/** localStorage may be blocked (private mode); the game still works, only auto-resume is lost. */
const readToken = (): string | null => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};
const writeToken = (token: string | null) => {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
};

/** Phone side: join with a name, auto-resume with the stored token, track the public lobby view. */
export function usePlayerLobby(socket: AppSocket | null) {
  const [self, setSelf] = useState<PlayerSelfView | null>(null);
  const [view, setView] = useState<LobbyPublicView | null>(null);
  const [error, setError] = useState<ErrorPayload | null>(null);
  const [removed, setRemoved] = useState(false);
  const [connected, setConnected] = useState(false);
  // True when a stored session was refused: the server restarted (or forgot us), so the player must join again.
  const [restarted, setRestarted] = useState(false);
  // True while we are trying a stored token, so the UI does not flash the join form.
  const [resuming, setResuming] = useState(() => readToken() !== null);

  useEffect(() => {
    if (!socket) return;
    const tryResume = () => {
      const token = readToken();
      setConnected(true);
      if (token) socket.emit(EVENTS.lobbyResume, { token });
      else setResuming(false);
    };
    const onJoined = (p: JoinedPayload) => {
      writeToken(p.token);
      setSelf({ playerId: p.playerId, name: p.name });
      setRestarted(false);
      setError(null);
      setResuming(false);
    };
    const onError = (e: ErrorPayload) => {
      setResuming(false);
      if (e.code === 'bad-token') {
        writeToken(null); // stale token: forget it so the join form shows
        setSelf(null);
        setRestarted(true);
      }
      if (e.code === 'replaced') setSelf(null);
      setError(e);
    };
    const onRemoved = () => {
      writeToken(null);
      setSelf(null);
      setRemoved(true);
    };
    const onDisconnect = () => setConnected(false);
    if (socket.connected) tryResume();
    socket.on('connect', tryResume);
    socket.on('disconnect', onDisconnect);
    socket.on(EVENTS.lobbyJoined, onJoined);
    socket.on(EVENTS.lobbyView, setView);
    socket.on(EVENTS.error, onError);
    socket.on(EVENTS.lobbyRemoved, onRemoved);
    return () => {
      socket.off('connect', tryResume);
      socket.off('disconnect', onDisconnect);
      socket.off(EVENTS.lobbyJoined, onJoined);
      socket.off(EVENTS.lobbyView, setView);
      socket.off(EVENTS.error, onError);
      socket.off(EVENTS.lobbyRemoved, onRemoved);
    };
  }, [socket]);

  const join = useCallback(
    (code: string, name: string, portrait?: PortraitId) => {
      setError(null);
      socket?.emit(EVENTS.lobbyJoin, portrait ? { code, name, portrait } : { code, name });
    },
    [socket],
  );

  const setPortrait = useCallback(
    (portrait: PortraitId) => {
      setError(null);
      socket?.emit(EVENTS.lobbySetPortrait, { portrait });
    },
    [socket],
  );

  return { self, view, error, removed, connected, resuming, restarted, join, setPortrait };
}
