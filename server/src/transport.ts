import type { Server as HttpServer } from 'node:http';
import { Server, type Namespace } from 'socket.io';
import { EVENTS, NAMESPACES, type ClientToServer, type DevicesCount, type ServerToClient } from '@tln/shared';

export interface Transport {
  io: Server<ClientToServer, ServerToClient>;
  close(): Promise<void>;
}

/** Socket.IO wiring only. Game logic must not live here. */
export function attachTransport(http: HttpServer): Transport {
  const io = new Server<ClientToServer, ServerToClient>(http);
  const host: Namespace = io.of(NAMESPACES.host);
  const player: Namespace = io.of(NAMESPACES.player);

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

  return { io, close: () => new Promise((resolve) => void io.close(() => resolve())) };
}
