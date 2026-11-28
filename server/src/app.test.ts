import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from './app';

let server: Server;
let base: string;
const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'tln-dist-'));

beforeAll(async () => {
  fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html><title>spa</title>');
  const app = createApp({ publicHost: '192.168.1.50', port: 4321, clientDir: dist });
  await new Promise<void>((r) => (server = app.listen(0, r)));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => new Promise((r) => server.close(r)));

describe('http app', () => {
  it('GET /api/info returns joinBaseUrl and port', async () => {
    const res = await fetch(`${base}/api/info`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ joinBaseUrl: 'http://192.168.1.50:4321', port: 4321 });
  });
  it('serves the SPA index for client routes', async () => {
    const res = await fetch(`${base}/join/ABCD`);
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('<title>spa</title>');
  });
  it('returns 404 JSON for unknown api routes', async () => {
    const res = await fetch(`${base}/api/nope`);
    expect(res.status).toBe(404);
  });
});
