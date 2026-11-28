import { useCallback, useEffect, useState } from 'react';
import { EVENTS, type GamePublicView } from '@tln/shared';
import type { AppSocket } from './useSocket';

/** Host/TV side of a running game: the latest public view (null = lobby) and the one game-level host action. */
export function useHostGame(socket: AppSocket | null) {
  const [game, setGame] = useState<GamePublicView | null>(null);

  useEffect(() => {
    if (!socket) return;
    const onPublic = (view: GamePublicView) => setGame(view);
    const onClosed = () => setGame(null);
    socket.on(EVENTS.gamePublic, onPublic);
    socket.on(EVENTS.gameClosed, onClosed);
    return () => {
      socket.off(EVENTS.gamePublic, onPublic);
      socket.off(EVENTS.gameClosed, onClosed);
    };
  }, [socket]);

  const returnToLobby = useCallback(() => void socket?.emit(EVENTS.hostReturnToLobby), [socket]);

  return { game, returnToLobby };
}
