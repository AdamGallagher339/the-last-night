import type { Socket } from 'socket.io';

type Logger = (message: string, error: unknown) => void;
const defaultLogger: Logger = (message, error) => console.error(`[server] ${message}:`, error);

/**
 * Makes every listener registered with `socket.on` crash-proof: a throwing (or rejecting) handler is logged and the
 * sender gets a generic `bad-request`; the process keeps running. Called from a namespace middleware, so it runs
 * before any feature registers its handlers.
 */
export function guardSocket(socket: Socket, log: Logger = defaultLogger): void {
  const original = socket.on.bind(socket) as (event: string, listener: (...args: unknown[]) => unknown) => Socket;
  const fail = (event: string, error: unknown) => {
    log(`handler for "${event}" failed`, error);
    try {
      socket.emit('error', { code: 'bad-request', message: 'Invalid request.' });
    } catch {
      /* the socket is already gone */
    }
  };
  (socket as unknown as { on: typeof original }).on = (event, listener) =>
    original(event, (...args) => {
      try {
        const result = listener(...args);
        if (result && typeof (result as Promise<unknown>).catch === 'function') (result as Promise<unknown>).catch((e) => fail(event, e));
      } catch (error) {
        fail(event, error);
      }
    });
}

/** Last line of defence: log instead of dying. A party game should survive one bad moment. */
export function installProcessGuards(log: Logger = defaultLogger): void {
  process.on('unhandledRejection', (reason) => log('unhandled promise rejection', reason));
  process.on('uncaughtException', (error) => log('uncaught exception', error));
}
