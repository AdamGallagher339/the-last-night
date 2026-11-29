import type { Server as HttpServer } from 'node:http';
import { Server, type Namespace } from 'socket.io';
import { createHostKey, keysMatch } from './hostKey';
import { createGameWiring } from './game/handlers';
import type { Clock } from './game/clock';
import { guardSocket } from './safe';
import { attachLobby } from './lobby/handlers';
import { RoomManager } from './room/RoomManager';
import { hostChannel, playerChannel } from './room/channels';
import { EVENTS, NAMESPACES, normalizeCode, type ClientToServer, type DevicesCount, type Rng, type ServerToClient } from '@tln/shared';

export interface Transport {
  io: Server<ClientToServer, ServerToClient>;
  /** Engine state access for the persistence layer (read a room's state, restore a saved game). */
  games: ReturnType<typeof createGameWiring>['games'];
  close(): Promise<void>;
}

/** Socket.IO wiring only. Game logic must not live here. */
export interface TransportOptions {
  /** Defaults to a fresh manager using `joinBaseUrl`. */
  manager?: RoomManager;
  joinBaseUrl?: string;
  /** Local mode: required `handshake.auth.hostKey` for /host. Defaults to a fresh random key. */
  hostKey?: string;
  /**
   * Online mode: /host authenticates with `auth: { code, hostToken }` against that room's own token, every host is
   * bound to its own room, and device counts are per room. Local mode (default) keeps the single host key and room.
   */
  online?: boolean;
  /** Game timers; tests inject a fake clock. */
  clock?: Clock;
  /** Role distribution randomness; tests may inject a seeded one. */
  rng?: Rng;
}

export function attachTransport(http: HttpServer, options: TransportOptions = {}): Transport {
  const io = new Server<ClientToServer, ServerToClient>(http);
  const host: Namespace = io.of(NAMESPACES.host);
  const player: Namespace = io.of(NAMESPACES.player);

  for (const ns of [host, player]) ns.use((socket, next) => (guardSocket(socket), next()));

  const online = options.online === true;
  const hostKey = options.hostKey ?? createHostKey({});
  const manager = options.manager ?? new RoomManager({ joinBaseUrl: options.joinBaseUrl ?? 'http://localhost:3000' });
  // Auth also binds the host socket to its room (`socket.data.roomCode`); handlers never look anywhere else.
  host.use((socket, next) => {
    const auth = socket.handshake.auth;
    if (online) {
      const code = normalizeCode(auth?.code);
      const room = code ? manager.get(code) : undefined;
      if (room && room.checkHostToken(auth?.hostToken)) {
        socket.data.roomCode = room.code;
        return next();
      }
    } else if (keysMatch(auth?.hostKey, hostKey)) {
      socket.data.roomCode = manager.ensureActive().code;
      return next();
    }
    next(new Error('unauthorized'));
  });
  if (online) {
    manager.setOccupancy(
      (room) => (host.adapter.rooms.get(hostChannel(room.code))?.size ?? 0) > 0 || [...room.players.values()].some((p) => p.connected),
    );
  }
  const game = createGameWiring(host, player, manager, { clock: options.clock, rng: options.rng });
  attachLobby(host, player, manager, game.lobbyHooks);

  const counts = (): DevicesCount => {
    const hosts = host.sockets.size;
    const players = player.sockets.size;
    return { devices: hosts + players, hosts, players };
  };
  const broadcast = () => {
    const payload = counts();
    host.emit(EVENTS.devicesCount, payload);
    player.emit(EVENTS.devicesCount, payload);
  };

  /** Online: a room's count is its host sockets plus its joined phones, sent only to that room. */
  const roomCounts = (code: string): DevicesCount => {
    const hosts = host.adapter.rooms.get(hostChannel(code))?.size ?? 0;
    const players = player.adapter.rooms.get(playerChannel(code))?.size ?? 0;
    return { devices: hosts + players, hosts, players };
  };
  const broadcastRoom = (code: string) => {
    if (!manager.get(code)) return;
    const payload = roomCounts(code);
    host.to(hostChannel(code)).emit(EVENTS.devicesCount, payload);
    player.to(playerChannel(code)).emit(EVENTS.devicesCount, payload);
  };

  if (online) {
    for (const ns of [host, player]) {
      const changed = (channel: string) => {
        const code = /^(?:host|room):(.+)$/.exec(channel)?.[1];
        if (code) setImmediate(() => broadcastRoom(code));
      };
      ns.adapter.on('join-room', changed);
      ns.adapter.on('leave-room', changed);
    }
    // A phone that has not joined a room yet only knows about itself.
    player.on('connection', (socket) => socket.emit(EVENTS.devicesCount, { devices: 1, hosts: 0, players: 1 }));
  } else {
    for (const ns of [host, player]) {
      ns.on('connection', (socket) => {
        broadcast();
        socket.on('disconnect', () => setImmediate(broadcast));
      });
    }
  }

  return {
    io,
    games: game.games,
    close: () => {
      game.dispose();
      return new Promise((resolve) => void io.close(() => resolve()));
    },
  };
}
