import type { Namespace, Socket } from 'socket.io';
import {
  EVENTS,
  normalizeCode,
  type ClientToServer,
  type ErrorCode,
  type JoinedPayload,
  type ServerToClient,
} from '@tln/shared';
import type { Room } from '../room/Room';
import type { RoomManager } from '../room/RoomManager';
import { hostChannel, playerChannel } from '../room/channels';
import { parseDifficulty, parseJoin, parsePlayerId, parsePortraitChoice, parseToken } from './validate';

type PlayerSocket = Socket<ClientToServer, ServerToClient>;
type NS = Namespace<ClientToServer, ServerToClient>;

const roomChannel = (room: Room) => playerChannel(room.code);

function sendError(socket: PlayerSocket, code: ErrorCode, message: string) {
  socket.emit(EVENTS.error, { code, message });
}

/** Public lobby view to the host and to every *joined* player of that room. Never contains secrets. */
export function broadcastLobby(host: NS, player: NS, room: Room) {
  const view = room.publicView();
  host.to(hostChannel(room.code)).emit(EVENTS.lobbyView, view);
  player.to(roomChannel(room)).emit(EVENTS.lobbyView, view);
}

/** Lets the game layer follow players as sockets attach (join/resume) and detach (disconnect). */
export interface LobbyHooks {
  onPlayerAttached?(room: Room, playerId: string, socket: PlayerSocket): void;
  onPlayerDetached?(room: Room, playerId: string): void;
  /** A player changed their portrait in the lobby (nothing to do unless a game object caches it). */

  /** Mid-game removal of a (disconnected) player; the game layer decides and returns the verdict. */
  removeDuringGame?(room: Room, playerId: string): { ok: true } | { ok: false; code: ErrorCode; message: string };
}

/**
 * Lobby wiring. Each handler validates payload shape, then delegates every rule to `Room`.
 * Host events are registered only on the host namespace and player events only on the player namespace,
 * so the namespace itself is the permission check.
 */
export function attachLobby(host: NS, player: NS, manager: RoomManager, hooks: LobbyHooks = {}): void {
  const broadcast = (room: Room) => broadcastLobby(host, player, room);

  host.on('connection', (socket) => {
    // The transport's auth middleware bound this host socket to exactly one room; every event acts on that room only.
    const own = () => manager.get(String(socket.data.roomCode));
    const first = own();
    if (!first) return void socket.disconnect(true);
    void socket.join(hostChannel(first.code));
    socket.emit(EVENTS.lobbyView, first.publicView());

    const act = (fn: (room: Room) => { ok: true } | { ok: false; code: ErrorCode; message: string }) => {
      const room = own();
      if (!room) return void socket.emit(EVENTS.error, { code: 'no-game', message: 'This room has ended.' });
      const result = fn(room);
      if (result.ok) broadcast(room);
      else socket.emit(EVENTS.error, { code: result.code, message: result.message });
    };

    socket.on(EVENTS.hostSetDifficulty, (payload) => {
      const difficulty = parseDifficulty(payload);
      if (!difficulty) return void socket.emit(EVENTS.error, { code: 'bad-request', message: 'Invalid difficulty.' });
      act((room) => room.setDifficulty(difficulty));
    });

    socket.on(EVENTS.hostSetSettings, (payload) => act((room) => room.setGameSettings(payload)));

    socket.on(EVENTS.hostStartGame, () => act((room) => room.start()));

    socket.on(EVENTS.hostRemovePlayer, (payload) => {
      const playerId = parsePlayerId(payload);
      if (!playerId) return void socket.emit(EVENTS.error, { code: 'bad-request', message: 'Invalid player.' });
      act((room) => {
        if (room.status !== 'lobby') {
          if (!hooks.removeDuringGame) return { ok: false, code: 'wrong-phase', message: 'Players can only be removed in the lobby.' };
          return hooks.removeDuringGame(room, playerId);
        }
        const removed = room.remove(playerId);
        if (!removed) return { ok: false, code: 'no-such-player', message: 'That player is not in the room.' };
        const target = removed.socketId ? player.sockets.get(removed.socketId) : undefined;
        target?.emit(EVENTS.lobbyRemoved);
        target?.disconnect(true);
        return { ok: true };
      });
    });
  });

  player.on('connection', (socket) => {
    let room: Room | undefined;

    const attach = (r: Room, joined: JoinedPayload) => {
      room = r;
      void socket.join(roomChannel(r));
      socket.emit(EVENTS.lobbyJoined, joined);
      broadcast(r);
      hooks.onPlayerAttached?.(r, joined.playerId, socket);
    };

    socket.on(EVENTS.lobbyJoin, (payload) => {
      const input = parseJoin(payload);
      if (!input) return sendError(socket, 'bad-request', 'Invalid join request.');
      if (room) return sendError(socket, 'already-joined', 'You have already joined.');
      const code = normalizeCode(input.code);
      const target = code ? manager.get(code) : undefined;
      if (!target) return sendError(socket, 'bad-code', 'No room with that code. Check the TV and try again.');
      const result = target.join(input.name, socket.id, input.portrait);
      if (!result.ok) return sendError(socket, result.code, result.message);
      const { player: p } = result;
      attach(target, { playerId: p.id, name: p.name, token: p.token });
    });

    socket.on(EVENTS.lobbySetPortrait, (payload) => {
      const me = room?.playerBySocket(socket.id);
      if (!room || !me) return sendError(socket, 'forbidden', 'Join the room first.');
      const result = room.setPortrait(me.id, parsePortraitChoice(payload));
      if (!result.ok) return sendError(socket, result.code, result.message);
      broadcast(room);
    });

    socket.on(EVENTS.lobbyResume, (payload) => {
      const token = parseToken(payload);
      if (!token) return sendError(socket, 'bad-request', 'Invalid session.');
      if (room) return sendError(socket, 'already-joined', 'You have already joined.');
      for (const candidate of manager.all()) {
        const result = candidate.resume(token, socket.id);
        if (!result.ok) continue;
        if (result.previousSocketId) {
          // Duplicate connection: the newest socket wins; tell the old one why it is being dropped.
          const old = player.sockets.get(result.previousSocketId);
          old?.emit(EVENTS.error, { code: 'replaced', message: 'You joined from another device or tab.' });
          old?.disconnect(true);
        }
        const p = result.player;
        return attach(candidate, { playerId: p.id, name: p.name, token: p.token });
      }
      sendError(socket, 'bad-token', 'Your session has expired. Please join again.');
    });

    socket.on('disconnect', () => {
      const gone = room?.disconnect(socket.id);
      if (room && gone) {
        broadcast(room);
        hooks.onPlayerDetached?.(room, gone.id);
      }
    });
  });
}
