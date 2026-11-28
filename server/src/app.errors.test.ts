import os from 'node:os';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('qrcode', () => ({ default: { toString: () => Promise.reject(new Error('qr exploded')) } }));
const { createApp } = await import('./app');

let server: Server;
let base: string;
beforeAll(async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const app = createApp({ publicHost: 'x', port: 1, clientDir: os.tmpdir(), hostKey: 'k' });
  await new Promise<void>((r) => (server = app.listen(0, r)));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => new Promise((r) => server.close(r)));

describe('http error handling', () => {
  it('a failing route answers 500 JSON without leaking the error, and the server keeps serving', async () => {
    const res = await fetch(`${base}/api/qr?text=hello`);
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: 'Something went wrong.' });
    expect((await fetch(`${base}/api/info`)).status).toBe(200);
  });
  it('a malformed URL does not crash the server', async () => {
    const res = await fetch(`${base}/%E0%A4%A`);
    expect(res.status).toBeLessThan(500);
    expect((await fetch(`${base}/api/info`)).status).toBe(200);
  });
});
