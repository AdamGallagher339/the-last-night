import type { Namespace, Socket } from 'socket.io';
import {
  EVENTS,
  type ClientToServer,
  type ErrorCode,
  type GameAction,
  type Rng,
  type ServerToClient,
} from '@tln/shared';
import { broadcastLobby, type LobbyHooks } from '../lobby/handlers';
import { isRecord } from '../lobby/validate';
import type { Room } from '../room/Room';
import type { RoomManager } from '../room/RoomManager';
import { systemClock, type Clock } from './clock';
import { GameService } from './GameService';

type NS = Namespace<ClientToServer, ServerToClient>;
type PlayerSocket = Socket<ClientToServer, ServerToClient>;

export interface GameWiringOptions {
  clock?: Clock;
  rng?: Rng;
}

const channel = (room: Room) => `room:${room.code}`;
const MAX_TEXT = 2000; // raw payload guard; the engine enforces the real chat limit

const parseTarget = (v: unknown): string | null =>
  isRecord(v) && typeof v.targetId === 'string' && v.targetId.length > 0 && v.targetId.length <= 64 ? v.targetId : null;
const parseText = (v: unknown): string | null => (isRecord(v) && typeof v.text === 'string' && v.text.length <= MAX_TEXT ? v.text : null);

/**
 * Connects the pure engine to sockets: one GameService per room, started from `Room.onStart`.
 * Player events live only on the player namespace and host events only on the host namespace; each handler
 * resolves the sender from its socket id (never from the payload) and the engine validates everything else.
 */
export function createGameWiring(host: NS, player: NS, manager: RoomManager, options: GameWiringOptions = {}) {
  const clock = options.clock ?? systemClock;
  const games = new Map<string, GameService>();

  manager.addOnStart((room) => {
    const sink = {
      publishPublic: (view: Parameters<ServerToClient['game:public']>[0]) => {
        host.emit(EVENTS.gamePublic, view);
        player.to(channel(room)).emit(EVENTS.gamePublic, view);
      },
      publishPrivate: (playerId: string, view: Parameters<ServerToClient['game:private']>[0]) => {
        const socketId = room.players.get(playerId)?.socketId;
        if (socketId) player.sockets.get(socketId)?.emit(EVENTS.gamePrivate, view);
      },
    };
    games.set(
      room.code,
      new GameService({
        players: [...room.players.values()].map((p) => ({ id: p.id, name: p.name })),
        difficulty: room.settings.difficulty,
        clock,
        rng: options.rng,
        sink,
      }).start(),
    );
  });

  const sendError = (socket: { emit: (e: 'error', p: { code: ErrorCode; message: string }) => unknown }, code: ErrorCode, message: string) =>
    socket.emit(EVENTS.error, { code, message });

  const locate = (socket: PlayerSocket) => {
    for (const room of manager.all()) {
      const p = room.playerBySocket(socket.id);
      if (p) return { room, playerId: p.id, game: games.get(room.code) };
    }
    return undefined;
  };

  player.on('connection', (socket) => {
    const on = <E extends keyof ClientToServer>(event: E, build: (payload: unknown) => GameAction | null) => {
      (socket as Socket).on(event as string, (payload: unknown) => {
        try {
          const found = locate(socket);
          if (!found?.game) return sendError(socket, 'no-game', 'There is no game in progress.');
          const action = build(payload);
          if (!action) return sendError(socket, 'bad-request', 'Invalid request.');
          const result = found.game.act(found.playerId, action);
          if (!result.ok) sendError(socket, result.code, result.message);
        } catch {
          sendError(socket, 'bad-request', 'Invalid request.');
        }
      });
    };
    on(EVENTS.mafiaChat, (p) => {
      const text = parseText(p);
      return text === null ? null : { type: 'mafia:chat', text };
    });
    on(EVENTS.mafiaPick, (p) => {
      const targetId = parseTarget(p);
      return targetId ? { type: 'mafia:pick', targetId } : null;
    });
    on(EVENTS.mafiaConfirm, () => ({ type: 'mafia:confirm' }));
    on(EVENTS.doctorProtect, (p) => {
      const targetId = parseTarget(p);
      return targetId ? { type: 'doctor:protect', targetId } : null;
    });
    on(EVENTS.detectiveInvestigate, (p) => {
      const targetId = parseTarget(p);
      return targetId ? { type: 'detective:investigate', targetId } : null;
    });
    on(EVENTS.voteCast, (p) => {
      const targetId = parseTarget(p);
      return targetId ? { type: 'vote:cast', targetId } : null;
    });
  });

  host.on('connection', (socket) => {
    const active = manager.active();
    const game = active && games.get(active.code);
    if (game) socket.emit(EVENTS.gamePublic, game.publicView());

    socket.on(EVENTS.hostReturnToLobby, () => {
      const room = manager.active();
      const current = room && games.get(room.code);
      if (!room || !current) return sendError(socket, 'no-game', 'There is no game to leave.');
      if (!current.isOver) return sendError(socket, 'wrong-phase', 'The game is still in progress.');
      current.dispose();
      games.delete(room.code);
      room.reopen();
      host.emit(EVENTS.gameClosed);
      player.to(channel(room)).emit(EVENTS.gameClosed);
      broadcastLobby(host, player, room);
    });
  });

  /** Lobby hooks: keep the public connection flags right and restore a returning player's private view. */
  const lobbyHooks: LobbyHooks = {
    onPlayerAttached(room, playerId, socket) {
      const game = games.get(room.code);
      if (!game) return;
      game.setConnected(playerId, true);
      const view = game.privateView(playerId);
      if (view) socket.emit(EVENTS.gamePrivate, view);
    },
    onPlayerDetached(room, playerId) {
      games.get(room.code)?.setConnected(playerId, false);
    },
  };

  return {
    lobbyHooks,
    dispose() {
      for (const g of games.values()) g.dispose();
      games.clear();
    },
  };
}
