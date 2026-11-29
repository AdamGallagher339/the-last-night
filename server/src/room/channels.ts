/** Socket.IO channel names. A room's host sockets and its joined phones are separate channels, so emits stay per room. */
export const hostChannel = (code: string) => `host:${code}`;
export const playerChannel = (code: string) => `room:${code}`;
