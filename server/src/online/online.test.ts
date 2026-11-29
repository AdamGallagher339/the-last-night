import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { createServer, type Server } from 'node:http';
import { io as connect, type Socket } from 'socket.io-client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { NAMESPACES, type GamePublicView, type LobbyPublicView } from '@tln/shared';
import { createApp } from '../app';
import { RoomManager } from '../room/RoomManager';
import { attachTransport, type Transport } from '../transport';
import { assertNoSecrets } from '../testing/assertNoSecrets';
import { FakeClock } from '../testing/fakeClock';
import { createRateLimiter } from './rateLimit';

let http: Server;
let transport: Transport;
let manager: RoomManager;
let clock: FakeClock;
let base: string;
let sockets: Socket[] = [];
const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'tln-online-'));

async function boot(opts: { maxRooms?: number; perWindow?: number } = {}) {
  fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html><title>spa</title>');
  clock = new FakeClock();
  manager = new RoomManager({ joinBaseUrl: 'https://tln.example', maxRooms: opts.maxRooms ?? 50 });
  const limiter = createRateLimiter({ max: opts.perWindow ?? 100, windowMs: 600_000 });
  const app = createApp({
    publicHost: 'x',
    port: 1,
    clientDir: dist,
    hostKey: 'unused-online',
    online: { manager, limiter, baseUrl: 'https://tln.example' },
  });
  http = createServer(app);
  transport = attachTransport(http, { manager, online: true, clock });
  await new Promise<void>((r) => http.listen(0, r));
  base = `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
}
beforeEach(() => boot());
afterEach(async () => {
  sockets.forEach((s) => s.close());
  sockets = [];
  await transport.close();
});

interface Rec {
  socket: Socket;
  got: { event: string; payload: any }[];
  last<T>(event: string): T;
  until(check: () => boolean, label: string): Promise<void>;
}
function rec(ns: string, auth?: object): Rec {
  const socket = connect(base + ns, { transports: ['websocket'], forceNew: true, reconnection: false, auth });
  sockets.push(socket);
  const got: Rec['got'] = [];
  const waiters: (() => void)[] = [];
  socket.onAny((event, payload) => {
    got.push({ event, payload });
    waiters.forEach((w) => w());
  });
  return {
    socket,
    got,
    last: (event) => [...got].reverse().find((g) => g.event === event)?.payload,
    until: (check, label) =>
      new Promise<void>((resolve, reject) => {
        const t = setTimeout(() => reject(new Error(`timed out: ${label}`)), 3000);
        const w = () => check() && (clearTimeout(t), resolve());
        waiters.push(w);
        w();
      }),
  };
}
const createRoom = async () => {
  const res = await fetch(`${base}/api/rooms`, { method: 'POST' });
  return { res, body: res.ok ? ((await res.json()) as { code: string; hostToken: string }) : undefined };
};
async function hostOf(room: { code: string; hostToken: string }) {
  const h = rec(NAMESPACES.host, { code: room.code, hostToken: room.hostToken });
  await h.until(() => !!h.last('lobby:view'), 'host lobby view');
  return h;
}
async function join(code: string, name: string) {
  const p = rec(NAMESPACES.player);
  await p.until(() => p.got.some((g) => g.event === 'devices:count'), 'connected');
  p.socket.emit('lobby:join', { code, name });
  await p.until(() => !!p.last('lobby:joined'), `joined ${name}`);
  return p;
}
const refused = (ns: string, auth?: object) =>
  new Promise<string>((resolve) => {
    const s = connect(base + ns, { transports: ['websocket'], forceNew: true, reconnection: false, auth });
    sockets.push(s);
    s.on('connect_error', (e) => resolve(e.message));
    s.on('connect', () => resolve('connected'));
  });

describe('POST /api/rooms', () => {
  it('creates a room with a code and a private host token; GET is not allowed', async () => {
    const { res, body } = await createRoom();
    expect(res.status).toBe(201);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(body!.code).toMatch(/^[A-Z0-9]{4,8}$/);
    expect(body!.hostToken).toMatch(/^[0-9a-f]{64}$/);
    expect(manager.get(body!.code)).toBeDefined();
    expect((await fetch(`${base}/api/rooms`)).status).toBe(404);
  });
  it('/api/info reports online mode and the public base URL; /api/host-key is closed', async () => {
    expect(await (await fetch(`${base}/api/info`)).json()).toEqual({ joinBaseUrl: 'https://tln.example', port: 1, mode: 'online' });
    expect((await fetch(`${base}/api/host-key`)).status).toBe(403);
  });
  it('rate limits per IP with 429 and Retry-After', async () => {
    await transport.close();
    await boot({ perWindow: 2 });
    expect((await createRoom()).res.status).toBe(201);
    expect((await createRoom()).res.status).toBe(201);
    const third = await createRoom();
    expect(third.res.status).toBe(429);
    expect(Number(third.res.headers.get('retry-after'))).toBeGreaterThan(0);
    expect(manager.all()).toHaveLength(2);
  });
  it('answers 503 when the room cap is reached', async () => {
    await transport.close();
    await boot({ maxRooms: 1 });
    expect((await createRoom()).res.status).toBe(201);
    expect((await createRoom()).res.status).toBe(503);
  });
});

describe('host socket auth (online)', () => {
  it('accepts the room token and refuses wrong code, wrong token, missing and loopback-key auth', async () => {
    const a = (await createRoom()).body!;
    const b = (await createRoom()).body!;
    const ok = await hostOf(a);
    expect(ok.last<LobbyPublicView>('lobby:view').code).toBe(a.code);
    expect(await refused(NAMESPACES.host, { code: a.code, hostToken: b.hostToken })).toBe('unauthorized');
    expect(await refused(NAMESPACES.host, { code: 'ZZZZZZ', hostToken: a.hostToken })).toBe('unauthorized');
    expect(await refused(NAMESPACES.host, { code: a.code, hostToken: 5 })).toBe('unauthorized');
    expect(await refused(NAMESPACES.host, { code: a.code })).toBe('unauthorized');
    expect(await refused(NAMESPACES.host)).toBe('unauthorized');
    expect(await refused(NAMESPACES.host, { hostKey: 'anything' })).toBe('unauthorized');
  });
  it('a reload with the same token resumes the same room', async () => {
    const a = (await createRoom()).body!;
    const h1 = await hostOf(a);
    await join(a.code, 'Ada');
    h1.socket.close();
    const h2 = await hostOf(a);
    expect(h2.last<LobbyPublicView>('lobby:view').players.map((x) => x.name)).toEqual(['Ada']);
  });
  it('host A cannot act on room B', async () => {
    const a = (await createRoom()).body!;
    const b = (await createRoom()).body!;
    const ha = await hostOf(a);
    const hb = await hostOf(b);
    const pb = await join(b.code, 'Bea');
    await hb.until(() => hb.last<LobbyPublicView>('lobby:view').players.length === 1, 'B lobby');
    const target = hb.last<LobbyPublicView>('lobby:view').players[0]!.id;
    ha.socket.emit('host:removePlayer', { playerId: target });
    ha.socket.emit('host:setDifficulty', { difficulty: 'difficult' });
    await ha.until(() => ha.got.some((g) => g.event === 'error') && ha.last<LobbyPublicView>('lobby:view').difficulty === 'difficult', 'A reply');
    expect(manager.get(b.code)!.players.size).toBe(1);
    expect(manager.get(b.code)!.settings.difficulty).toBe('normal');
    expect(manager.get(a.code)!.settings.difficulty).toBe('difficult');
    expect(pb.socket.connected).toBe(true);
    expect(hb.last<LobbyPublicView>('lobby:view').difficulty).toBe('normal');
  });
  it('a host token never appears in any payload a player or the host receives', async () => {
    const a = (await createRoom()).body!;
    const h = await hostOf(a);
    const p = await join(a.code, 'Ada');
    const all = JSON.stringify([...h.got, ...p.got]);
    expect(all).not.toContain(a.hostToken);
    expect(all.toLowerCase()).not.toContain('hosttoken');
  });
});

describe('two rooms in parallel', () => {
  it('stay isolated: counts, lobby views, games and the host streams carry no secrets', async () => {
    const ra = (await createRoom()).body!;
    const rb = (await createRoom()).body!;
    const ha = await hostOf(ra);
    const hb = await hostOf(rb);
    const A = await Promise.all(['Aa1', 'Aa2', 'Aa3', 'Aa4', 'Aa5'].map((n) => join(ra.code, n)));
    const B = await Promise.all(['Bb1', 'Bb2', 'Bb3', 'Bb4', 'Bb5', 'Bb6'].map((n) => join(rb.code, n)));
    await ha.until(() => ha.last<LobbyPublicView>('lobby:view').players.length === 5, 'A lobby');
    await hb.until(() => hb.last<LobbyPublicView>('lobby:view').players.length === 6, 'B lobby');
    // Device counts are per room: host + that room's phones.
    await ha.until(() => ha.last<{ devices: number }>('devices:count')?.devices === 6, 'A count');
    await hb.until(() => hb.last<{ devices: number }>('devices:count')?.devices === 7, 'B count');

    ha.socket.emit('host:startGame');
    await ha.until(() => !!ha.last('game:public'), 'A game');
    await Promise.all(A.map((p) => p.until(() => !!p.last('game:private'), 'A private')));
    expect(hb.last('game:public')).toBeUndefined();
    expect(B.every((p) => !p.last('game:private'))).toBe(true);

    hb.socket.emit('host:startGame');
    await hb.until(() => !!hb.last('game:public'), 'B game');
    await Promise.all(B.map((p) => p.until(() => !!p.last('game:private'), 'B private')));

    const text = (r: Rec[]) => JSON.stringify(r.flatMap((x) => x.got));
    expect(text(A)).not.toMatch(/Bb\d/);
    expect(text(A)).not.toContain(rb.code);
    expect(text(B)).not.toMatch(/Aa\d/);
    expect(text(B)).not.toContain(ra.code);
    expect(JSON.stringify(ha.got)).not.toMatch(/Bb\d/);
    expect(JSON.stringify(hb.got)).not.toMatch(/Aa\d/);
    const allowed = ['devices:count', 'lobby:view', 'game:public', 'game:closed', 'game:notice', 'error'];
    for (const h of [ha, hb]) {
      for (const g of h.got) {
        expect(allowed).toContain(g.event);
        if (g.event === 'lobby:view' || g.event === 'game:public') assertNoSecrets(g.payload);
      }
    }
    // Admin events act on the host's own game only.
    const bPhase = hb.last<GamePublicView>('game:public').phase;
    ha.socket.emit('host:endGame');
    await ha.until(() => ha.last<GamePublicView>('game:public').phase === 'gameOver', 'A over');
    expect(hb.last<GamePublicView>('game:public').phase).toBe(bPhase);
    expect(B.every((p) => p.last<GamePublicView>('game:public').phase !== 'gameOver')).toBe(true);
  });
});

describe('idle expiry wiring', () => {
  it('removing a room disposes its game timers', async () => {
    const r = (await createRoom()).body!;
    const h = await hostOf(r);
    await Promise.all(['a1', 'a2', 'a3', 'a4', 'a5'].map((n) => join(r.code, n)));
    await h.until(() => h.last<LobbyPublicView>('lobby:view').players.length === 5, 'lobby');
    h.socket.emit('host:startGame');
    await h.until(() => !!h.last('game:public'), 'game');
    expect(clock.pending()).toBeGreaterThan(0);
    manager.remove(r.code);
    expect(clock.pending()).toBe(0);
    expect(manager.get(r.code)).toBeUndefined();
  });
});
