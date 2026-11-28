import type { Server as HttpServer } from 'node:http';
import { Server, type Namespace } from 'socket.io';
import { createHostKey, keysMatch } from './hostKey';
import { createGameWiring } from './game/handlers';
import type { Clock } from './game/clock';
import { guardSocket } from './safe';
import { attachLobby } from './lobby/handlers';
import { RoomManager } from './room/RoomManager';
import { EVENTS, NAMESPACES, type ClientToServer, type DevicesCount, type Rng, type ServerToClient } from '@tln/shared';

export interface Transport {
  io: Server<ClientToServer, ServerToClient>;
  close(): Promise<void>;
}

/** Socket.IO wiring only. Game logic must not live here. */
export interface TransportOptions {
  /** Defaults to a fresh manager using `joinBaseUrl`. */
  manager?: RoomManager;
  joinBaseUrl?: string;
  /** Required `handshake.auth.hostKey` for /host. Defaults to a fresh random key. */
  hostKey?: string;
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

  const hostKey = options.hostKey ?? createHostKey({});
  host.use((socket, next) => {
    if (keysMatch(socket.handshake.auth?.hostKey, hostKey)) next();
    else next(new Error('unauthorized'));
  });

  const manager = options.manager ?? new RoomManager({ joinBaseUrl: options.joinBaseUrl ?? 'http://localhost:3000' });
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

  for (const ns of [host, player]) {
    ns.on('connection', (socket) => {
      broadcast();
      socket.on('disconnect', () => setImmediate(broadcast));
    });
  }

  return {
    io,
    close: () => {
      game.dispose();
      return new Promise((resolve) => void io.close(() => resolve()));
    },
  };
}
