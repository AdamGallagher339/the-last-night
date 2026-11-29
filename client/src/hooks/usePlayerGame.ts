import { useCallback, useEffect, useMemo, useState } from 'react';
import { EVENTS, type ErrorPayload, type GamePrivateView, type GamePublicView } from '@tln/shared';
import { useNotice } from './useNotice';
import type { AppSocket } from './useSocket';

/** Everything a phone can do during a game. Each maps to exactly one socket event; the server validates it. */
export interface PlayerActions {
  chat(text: string): void;
  /** Dead players only; the server refuses it from the living. */
  ghostChat(text: string): void;
  pick(targetId: string): void;
  confirm(): void;
  protect(targetId: string): void;
  investigate(targetId: string): void;
  /** Bodyguard only. */
  guard(targetId: string): void;
  /** Mayor only: the one-time public reveal. */
  revealMayor(): void;
  vote(targetId: string): void;
}

/** Lobby-flow errors are handled by `usePlayerLobby`; these never belong in the game UI. */
const LOBBY_ERRORS = new Set(['bad-token', 'replaced', 'bad-code', 'bad-name', 'name-taken', 'full', 'locked', 'already-joined']);

/**
 * Phone side of the game: the two views the server pushes, plus action emitters.
 * `game:public` carries no secrets; `game:private` is this player's own view only. `game:closed` returns to the lobby.
 */
export function usePlayerGame(socket: AppSocket | null) {
  const [pub, setPub] = useState<GamePublicView | null>(null);
  const [priv, setPriv] = useState<GamePrivateView | null>(null);
  const [error, setError] = useState<ErrorPayload | null>(null);
  const notice = useNotice(socket);

  useEffect(() => {
    if (!socket) return;
    const onClosed = () => {
      setPub(null);
      setPriv(null);
      setError(null);
    };
    const onError = (e: ErrorPayload) => {
      if (e.code === 'bad-token') {
        // The server no longer knows us (restart or removal): drop the stale game so a fresh join starts clean.
        setPub(null);
        setPriv(null);
      }
      if (!LOBBY_ERRORS.has(e.code)) setError(e);
    };
    socket.on(EVENTS.gamePublic, setPub);
    socket.on(EVENTS.gamePrivate, setPriv);
    socket.on(EVENTS.gameClosed, onClosed);
    socket.on(EVENTS.error, onError);
    return () => {
      socket.off(EVENTS.gamePublic, setPub);
      socket.off(EVENTS.gamePrivate, setPriv);
      socket.off(EVENTS.gameClosed, onClosed);
      socket.off(EVENTS.error, onError);
    };
  }, [socket]);

  const actions = useMemo<PlayerActions>(
    () => ({
      chat: (text) => socket?.emit(EVENTS.mafiaChat, { text }),
      ghostChat: (text) => socket?.emit(EVENTS.ghostChat, { text }),
      pick: (targetId) => socket?.emit(EVENTS.mafiaPick, { targetId }),
      confirm: () => socket?.emit(EVENTS.mafiaConfirm),
      protect: (targetId) => socket?.emit(EVENTS.doctorProtect, { targetId }),
      investigate: (targetId) => socket?.emit(EVENTS.detectiveInvestigate, { targetId }),
      guard: (targetId) => socket?.emit(EVENTS.bodyguardGuard, { targetId }),
      revealMayor: () => socket?.emit(EVENTS.mayorReveal),
      vote: (targetId) => socket?.emit(EVENTS.voteCast, { targetId }),
    }),
    [socket],
  );
  const dismissError = useCallback(() => setError(null), []);

  return { pub, priv, error, dismissError, actions, notice };
}
