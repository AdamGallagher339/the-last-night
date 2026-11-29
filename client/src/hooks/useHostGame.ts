import { useCallback, useEffect, useMemo, useState } from 'react';
import { EVENTS, type GamePublicView } from '@tln/shared';
import { useNotice } from './useNotice';
import type { AppSocket } from './useSocket';

/** Every host admin control. Each maps to exactly one socket event; the server validates phase and state. */
export interface AdminActions {
  pause(): void;
  resume(): void;
  restartPhase(): void;
  skipCinematic(): void;
  advancePhase(): void;
  cancelAction(): void;
  endGame(): void;
  restartGame(): void;
  removePlayer(playerId: string): void;
}

/** Host/TV side of a running game: the latest public view (null = lobby), the admin controls and the latest notice. */
export function useHostGame(socket: AppSocket | null) {
  const [game, setGame] = useState<GamePublicView | null>(null);
  const notice = useNotice(socket);

  useEffect(() => {
    if (!socket) return;
    const onPublic = (view: GamePublicView) => setGame(view);
    const onClosed = () => setGame(null);
    // A (re)connect starts from nothing: the server re-sends the running game, or its (possibly restarted) lobby.
    const onConnect = () => setGame(null);
    socket.on(EVENTS.gamePublic, onPublic);
    socket.on(EVENTS.gameClosed, onClosed);
    socket.on('connect', onConnect);
    return () => {
      socket.off(EVENTS.gamePublic, onPublic);
      socket.off(EVENTS.gameClosed, onClosed);
      socket.off('connect', onConnect);
    };
  }, [socket]);

  const returnToLobby = useCallback(() => void socket?.emit(EVENTS.hostReturnToLobby), [socket]);
  const playAgain = useCallback(() => void socket?.emit(EVENTS.hostPlayAgain), [socket]);
  const newEvening = useCallback(() => void socket?.emit(EVENTS.hostNewEvening), [socket]);
  const admin = useMemo<AdminActions>(
    () => ({
      pause: () => void socket?.emit(EVENTS.hostPause),
      resume: () => void socket?.emit(EVENTS.hostResume),
      restartPhase: () => void socket?.emit(EVENTS.hostRestartPhase),
      skipCinematic: () => void socket?.emit(EVENTS.hostSkipCinematic),
      advancePhase: () => void socket?.emit(EVENTS.hostAdvancePhase),
      cancelAction: () => void socket?.emit(EVENTS.hostCancelAction),
      endGame: () => void socket?.emit(EVENTS.hostEndGame),
      restartGame: () => void socket?.emit(EVENTS.hostRestartGame),
      removePlayer: (playerId) => void socket?.emit(EVENTS.hostRemovePlayer, { playerId }),
    }),
    [socket],
  );

  return { game, returnToLobby, playAgain, newEvening, admin, notice };
}
