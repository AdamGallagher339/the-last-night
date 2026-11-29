import type { Namespace, Socket } from 'socket.io';
import {
  EVENTS,
  LOBBY,
  publicView,
  type ClientToServer,
  type ErrorCode,
  type GameAction,
  type Rng,
  resolveMafiaCount,
  rolesFit,
  type ServerToClient,
} from '@tln/shared';
import { broadcastLobby, type LobbyHooks } from '../lobby/handlers';
import { isRecord } from '../lobby/validate';
import type { GameState } from '@tln/shared';
import type { Room } from '../room/Room';
import type { RoomManager } from '../room/RoomManager';
import { hostChannel, playerChannel } from '../room/channels';
import { systemClock, type Clock } from './clock';
import { GameService, type AdminOutcome } from './GameService';

type NS = Namespace<ClientToServer, ServerToClient>;
type PlayerSocket = Socket<ClientToServer, ServerToClient>;

export interface GameWiringOptions {
  clock?: Clock;
  rng?: Rng;
}

const channel = (room: Room) => playerChannel(room.code);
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

  const sinkFor = (room: Room) => ({
      publishPublic: (view: Parameters<ServerToClient['game:public']>[0]) => {
        host.to(hostChannel(room.code)).emit(EVENTS.gamePublic, view);
        player.to(channel(room)).emit(EVENTS.gamePublic, view);
      },
      publishNotice: (text: string) => {
        host.to(hostChannel(room.code)).emit(EVENTS.gameNotice, { text });
        player.to(channel(room)).emit(EVENTS.gameNotice, { text });
      },
      publishPrivate: (playerId: string, view: Parameters<ServerToClient['game:private']>[0]) => {
        const socketId = room.players.get(playerId)?.socketId;
        if (socketId) player.sockets.get(socketId)?.emit(EVENTS.gamePrivate, view);
      },
  });

  /** At game over the result goes on the evening scoreboard (once) and everyone gets the new lobby view. */
  const onGameOver = (room: Room) => (state: GameState) => {
    const summary = publicView(state).summary;
    if (summary && room.scoreGame(summary, state.winner)) broadcastLobby(host, player, room);
  };

  manager.addOnStart((room) => {
    games.set(
      room.code,
      new GameService({
        players: [...room.players.values()].map((p) => ({ id: p.id, name: p.name, portrait: p.portrait })),
        difficulty: room.settings.difficulty,
        settings: room.gameSettings,
        clock,
        rng: options.rng,
        sink: sinkFor(room),
        onGameOver: onGameOver(room),
      }).start(),
    );
  });

  manager.addOnRemove((room) => {
    games.get(room.code)?.dispose();
    games.delete(room.code);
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
    on(EVENTS.ghostChat, (p) => {
      const text = parseText(p);
      return text === null ? null : { type: 'ghost:chat', text };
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
    on(EVENTS.bodyguardGuard, (p) => {
      const targetId = parseTarget(p);
      return targetId ? { type: 'bodyguard:guard', targetId } : null;
    });
    on(EVENTS.mayorReveal, () => ({ type: 'mayor:reveal' }));
    on(EVENTS.voteCast, (p) => {
      const targetId = parseTarget(p);
      return targetId ? { type: 'vote:cast', targetId } : null;
    });
  });

  host.on('connection', (socket) => {
    /** The room this host socket was authenticated for (set by the transport); undefined if it has since ended. */
    const own = () => manager.get(String(socket.data.roomCode));
    const game = games.get(String(socket.data.roomCode));
    if (game) socket.emit(EVENTS.gamePublic, game.publicView());
    const resumed = own();
    if (game && resumed?.resumedNotice) {
      // After a server restart: one public line for the TV, then it is forgotten.
      resumed.resumedNotice = false;
      socket.emit(EVENTS.gameNotice, { text: 'The story resumes…' });
    }

    /** Back to the lobby with the same players. `onlyWhenOver` is the gentle path; restartGame works from any phase. */
    const closeGame = (onlyWhenOver: boolean) => {
      const room = own();
      const current = room && games.get(room.code);
      if (!room || !current) return sendError(socket, 'no-game', 'There is no game to leave.');
      if (onlyWhenOver && !current.isOver) return sendError(socket, 'wrong-phase', 'The game is still in progress.');
      current.dispose();
      games.delete(room.code);
      room.reopen();
      host.to(hostChannel(room.code)).emit(EVENTS.gameClosed);
      player.to(channel(room)).emit(EVENTS.gameClosed);
      broadcastLobby(host, player, room);
    };
    /** Same players, same settings, new roles, straight to the intro. Nothing changes unless the new game can start. */
    socket.on(EVENTS.hostPlayAgain, () => {
      const room = own();
      const current = room && games.get(room.code);
      if (!room || !current) return sendError(socket, 'no-game', 'There is no game to repeat.');
      if (!current.isOver) return sendError(socket, 'wrong-phase', 'The game is still in progress.');
      const here = [...room.players.values()].filter((p) => p.connected).length;
      if (here < LOBBY.MIN_PLAYERS) {
        return sendError(socket, 'not-enough-players', `At least ${LOBBY.MIN_PLAYERS} connected players are needed (${here} here).`);
      }
      const fit = rolesFit(here, room.gameSettings, resolveMafiaCount(room.gameSettings, here)); // keep the role toggles; refuse before anything changes
      if (!fit.ok) return sendError(socket, 'bad-request', fit.message);
      for (const p of [...room.players.values()]) if (!p.connected) room.remove(p.id); // they left: their seat is gone
      closeGame(true);
      const started = room.start();
      if (!started.ok) sendError(socket, started.code, started.message);
      broadcastLobby(host, player, room);
    });
    /** Forget the evening's results. Never during a game. */
    socket.on(EVENTS.hostNewEvening, () => {
      const room = own();
      const current = room && games.get(room.code);
      if (!room) return sendError(socket, 'no-game', 'This room has ended.');
      if (current && !current.isOver) return sendError(socket, 'wrong-phase', 'Wait for the game to end.');
      room.newEvening();
      broadcastLobby(host, player, room);
    });
    socket.on(EVENTS.hostReturnToLobby, () => closeGame(true));
    socket.on(EVENTS.hostRestartGame, () => closeGame(false));

    /** Admin events: host namespace only (host-key auth), no payload; the engine validates phase and state. */
    const admin = (event: keyof ClientToServer, run: (game: GameService) => AdminOutcome) =>
      (socket as Socket).on(event as string, () => {
        const room = own();
        const current = room && games.get(room.code);
        if (!current) return sendError(socket, 'no-game', 'There is no game in progress.');
        const result = run(current);
        if (!result.ok) sendError(socket, result.code, result.message);
      });
    admin(EVENTS.hostPause, (g) => g.pause());
    admin(EVENTS.hostResume, (g) => g.resume());
    admin(EVENTS.hostRestartPhase, (g) => g.restartPhase());
    admin(EVENTS.hostSkipCinematic, (g) => g.skipCinematic());
    admin(EVENTS.hostAdvancePhase, (g) => g.advancePhase());
    admin(EVENTS.hostCancelAction, (g) => g.cancelAction());
    admin(EVENTS.hostEndGame, (g) => g.endGame());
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
    removeDuringGame(room, playerId) {
      const game = games.get(room.code);
      if (!game) return { ok: false, code: 'wrong-phase', message: 'Players can only be removed in the lobby.' };
      const result = game.removePlayer(playerId);
      if (result.ok) room.remove(playerId); // forget the session too: the token no longer resumes
      return result;
    },
  };

  /** For the persistence layer: read a room's engine state and bring a saved game back after a restart. */
  const access = {
    state: (code: string): GameState | undefined => games.get(code)?.snapshot,
    restore(room: Room, state: GameState): void {
      games.get(room.code)?.dispose();
      games.set(
        room.code,
        new GameService({
          players: [],
          difficulty: state.difficulty,
          clock,
          initialState: state,
          sink: sinkFor(room),
          onGameOver: onGameOver(room),
        }).start(),
      );
      room.resumedNotice = true;
    },
  };

  return {
    games: access,
    lobbyHooks,
    dispose() {
      for (const g of games.values()) g.dispose();
      games.clear();
    },
  };
}
