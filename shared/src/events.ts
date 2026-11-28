/** Socket.IO contract shared by server and client. */

export const NAMESPACES = { host: '/host', player: '/player' } as const;

export const EVENTS = {
  devicesCount: 'devices:count',
} as const;

/** Connected-device counts. Contains no game data, so it is safe for the host/TV. */
export interface DevicesCount {
  devices: number;
  hosts: number;
  players: number;
}

export interface ServerToClient {
  'devices:count': (payload: DevicesCount) => void;
}

/** Client → server events. Later stages add lobby/game events here. */
export interface ClientToServer {}

export interface ServerInfo {
  joinBaseUrl: string;
  port: number;
}
