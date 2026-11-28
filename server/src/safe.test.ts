import { EventEmitter } from 'node:events';
import { describe, expect, it, vi } from 'vitest';
import type { Socket } from 'socket.io';
import { guardSocket } from './safe';

function fakeSocket() {
  const bus = new EventEmitter();
  const emitted: unknown[][] = [];
  const socket = { on: (e: string, fn: (...a: unknown[]) => void) => bus.on(e, fn), emit: (...a: unknown[]) => emitted.push(a) };
  return { socket: socket as unknown as Socket, bus, emitted };
}

describe('guardSocket', () => {
  it('turns a throwing handler into a logged bad-request instead of a crash', () => {
    const { socket, bus, emitted } = fakeSocket();
    const log = vi.fn();
    guardSocket(socket, log);
    socket.on('boom', () => {
      throw new Error('kaboom');
    });
    socket.on('fine', (x) => emitted.push(['ran', x]));
    expect(() => bus.emit('boom', 1)).not.toThrow();
    bus.emit('fine', 7);
    expect(log).toHaveBeenCalledTimes(1);
    expect(emitted).toContainEqual(['error', { code: 'bad-request', message: 'Invalid request.' }]);
    expect(emitted).toContainEqual(['ran', 7]);
  });
  it('catches rejected async handlers', async () => {
    const { socket, bus } = fakeSocket();
    const log = vi.fn();
    guardSocket(socket, log);
    socket.on('later', async () => {
      throw new Error('async kaboom');
    });
    bus.emit('later');
    await new Promise((r) => setTimeout(r, 0));
    expect(log).toHaveBeenCalledTimes(1);
  });
});
