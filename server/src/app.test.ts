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
