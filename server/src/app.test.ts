import fs from 'node:fs';
import os, { networkInterfaces } from 'node:os';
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
  const app = createApp({ publicHost: '192.168.1.50', port: 4321, clientDir: dist, hostKey: 'test-host-key' });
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
  it('GET /api/qr returns an SVG for the text', async () => {
    const res = await fetch(`${base}/api/qr?text=${encodeURIComponent('http://192.168.1.50:4321/join/ABCDEF')}`);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('image/svg+xml');
    expect(await res.text()).toContain('<svg');
  });
  it('GET /api/qr rejects missing or oversized text', async () => {
    expect((await fetch(`${base}/api/qr`)).status).toBe(400);
    expect((await fetch(`${base}/api/qr?text=${'a'.repeat(600)}`)).status).toBe(400);
  });
  it('GET /api/host-key returns the key to loopback callers', async () => {
    const res = await fetch(`${base}/api/host-key`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ hostKey: 'test-host-key' });
  });
  it('GET /api/host-key is 403 for non-loopback callers and never leaks the key', async () => {
    const lan = Object.values(networkInterfaces())
      .flat()
      .find((i) => i && i.family === 'IPv4' && !i.internal);
    if (!lan) return; // no LAN interface on this machine
    const port = (server.address() as AddressInfo).port;
    const res = await fetch(`http://${lan.address}:${port}/api/host-key`);
    expect(res.status).toBe(403);
    expect(await res.text()).not.toContain('test-host-key');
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
