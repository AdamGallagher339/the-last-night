import { useCallback, useEffect, useState } from 'react';
import { EVENTS, type Difficulty,
  type GameSettings, type ErrorPayload, type LobbyPublicView } from '@tln/shared';
import type { AppSocket } from './useSocket';

/** Host/TV side of the lobby: the latest public view plus the three host actions. */
export function useHostLobby(socket: AppSocket | null) {
  const [view, setView] = useState<LobbyPublicView | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!socket) return;
    const onView = (v: LobbyPublicView) => setView(v);
    const onError = (e: ErrorPayload) => setError(e.message);
    const onGame = () => setError(null);
    socket.on(EVENTS.gamePublic, onGame);
    socket.on(EVENTS.lobbyView, onView);
    socket.on(EVENTS.error, onError);
    return () => {
      socket.off(EVENTS.gamePublic, onGame);
      socket.off(EVENTS.lobbyView, onView);
      socket.off(EVENTS.error, onError);
    };
  }, [socket]);

  const setDifficulty = useCallback(
    (difficulty: Difficulty) => {
      setError(null);
      socket?.emit(EVENTS.hostSetDifficulty, { difficulty });
    },
    [socket],
  );
  const setSettings = useCallback(
    (patch: Partial<GameSettings>) => {
      setError(null);
      socket?.emit(EVENTS.hostSetSettings, patch);
    },
    [socket],
  );
  const start = useCallback(() => {
    setError(null);
    socket?.emit(EVENTS.hostStartGame);
  }, [socket]);
  const removePlayer = useCallback((playerId: string) => socket?.emit(EVENTS.hostRemovePlayer, { playerId }), [socket]);

  return { view, error, setDifficulty, setSettings, start, removePlayer };
}
