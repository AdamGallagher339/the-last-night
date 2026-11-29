import type { AddressInfo } from 'node:net';
import { createServer, type Server } from 'node:http';
import { io as connect, type Socket } from 'socket.io-client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ErrorPayload, JoinedPayload, LobbyPublicView } from '@tln/shared';
import { NAMESPACES } from '@tln/shared';
import { attachTransport, type Transport } from '../transport';
import { RoomManager } from '../room/RoomManager';
import { assertNoSecrets } from '../testing/assertNoSecrets';

let http: Server;
let transport: Transport;
let manager: RoomManager;
let url: string;
const HOST_KEY = 'k'.repeat(64);
let sockets: Socket[] = [];
const onStart = vi.fn();

beforeEach(async () => {
  onStart.mockClear();
  http = createServer();
  manager = new RoomManager({ joinBaseUrl: 'http://10.0.0.5:3000', hooks: { onStart } });
  transport = attachTransport(http, { manager, hostKey: HOST_KEY });
  await new Promise<void>((r) => http.listen(0, r));
  url = `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
});
afterEach(async () => {
  sockets.forEach((s) => s.close());
  sockets = [];
  await transport.close();
});

/** A socket that records every event it receives, so tests can inspect payloads. */
interface Probe {
  socket: Socket;
  received: { event: string; payload: unknown }[];
  next<T>(event: string, pred?: (p: T) => boolean): Promise<T>;
  last<T>(event: string): T | undefined;
}
function probe(ns: string, auth?: Record<string, unknown>): Probe {
  const socket = connect(url + ns, {
    transports: ['websocket'],
    forceNew: true,
    reconnection: false,
    auth: auth ?? (ns === NAMESPACES.host ? { hostKey: HOST_KEY } : undefined),
  });
  sockets.push(socket);
  const received: Probe['received'] = [];
  const waiters: { event: string; pred: (p: any) => boolean; resolve: (p: any) => void }[] = [];
  socket.onAny((event, payload) => {
    received.push({ event, payload });
    for (const w of [...waiters]) {
      if (w.event === event && w.pred(payload)) {
        waiters.splice(waiters.indexOf(w), 1);
        w.resolve(payload);
      }
    }
  });
  return {
    socket,
    received,
    next: (event, pred = () => true) => new Promise((resolve) => waiters.push({ event, pred, resolve })),
    last: (event) => [...received].reverse().find((r) => r.event === event)?.payload as never,
  };
}

async function openHost() {
  const host = probe(NAMESPACES.host);
  const view = await host.next<LobbyPublicView>('lobby:view');
  return { host, code: view.code };
}
async function join(code: string, name: string) {
  const p = probe(NAMESPACES.player);
  await p.next('devices:count');
  const joined = p.next<JoinedPayload>('lobby:joined');
  p.socket.emit('lobby:join', { code, name });
  return { p, joined: await joined };
}
const nextError = (p: Probe, code?: string) => p.next<ErrorPayload>('error', (e) => !code || e.code === code);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('host authentication', () => {
  it.each([
    ['no key', {}],
    ['a wrong key', { hostKey: 'x'.repeat(64) }],
    ['a non-string key', { hostKey: 123 }],
  ])('refuses a /host socket with %s and it cannot control the game', async (_label, auth) => {
    const { code } = await openHost();
    for (let i = 0; i < 5; i++) await join(code, `P${i}`);
    const intruder = probe(NAMESPACES.host, auth);
    const refused = await new Promise<Error>((r) => intruder.socket.on('connect_error', r));
    expect(refused.message).toMatch(/unauthori[sz]ed/i);
    expect(intruder.socket.connected).toBe(false);
    intruder.socket.emit('host:startGame');
    intruder.socket.emit('host:removePlayer', { playerId: manager.active()!.publicView().players[0]!.id });
    await sleep(100);
    expect(onStart).not.toHaveBeenCalled();
    expect(manager.active()!.players.size).toBe(5);
    expect(intruder.received.filter((r) => r.event === 'lobby:view')).toHaveLength(0);
  });
  it('accepts a /host socket with the right key', async () => {
    const { host } = await openHost();
    expect(host.socket.connected).toBe(true);
  });
});

describe('host connection', () => {
  it('receives the public lobby view with a valid code and join URL', async () => {
    const { host, code } = await openHost();
    const view = host.last<LobbyPublicView>('lobby:view')!;
    expect(code).toMatch(/^[A-HJ-KM-NP-Z2-9]{6}$/);
    expect(view).toMatchObject({ joinUrl: `http://10.0.0.5:3000/join/${code}`, count: 0, min: 5, max: 20, difficulty: 'normal', locked: false });
  });
});

describe('joining', () => {
  it('returns id and token to the joining socket only; host and others never get the token', async () => {
    const { host, code } = await openHost();
    const a = await join(code, 'Alice');
    const b = await join(code, 'Bob');
    expect(a.joined.token).toMatch(/^[0-9a-f]{64}$/);
    expect(a.joined.name).toBe('Alice');
    await host.next<LobbyPublicView>('lobby:view', (v) => v.count === 2);
    await sleep(50);
    const secrets = [a.joined.token, b.joined.token];
    for (const r of host.received) assertNoSecrets(r.payload, secrets);
    // b never sees a's token or a's joined event
    expect(b.p.received.filter((r) => r.event === 'lobby:joined')).toHaveLength(1);
    for (const r of b.p.received.filter((r) => r.event !== 'lobby:joined')) assertNoSecrets(r.payload, [a.joined.token]);
    expect(host.received.some((r) => r.event === 'lobby:joined')).toBe(false);
  });
  it('accepts lower-case codes and trims names', async () => {
    const { code } = await openHost();
    const { joined } = await join(code.toLowerCase(), '  Zed  ');
    expect(joined.name).toBe('Zed');
  });
  it('rejects a wrong code, a bad name and a duplicate name with clear errors', async () => {
    const { code } = await openHost();
    await join(code, 'Alice');
    const p = probe(NAMESPACES.player);
    await p.next('devices:count');
    p.socket.emit('lobby:join', { code: 'ZZZZZZ', name: 'X' });
    expect((await nextError(p, 'bad-code')).message).toMatch(/room/i);
    p.socket.emit('lobby:join', { code, name: '   ' });
    await nextError(p, 'bad-name');
    p.socket.emit('lobby:join', { code, name: 'ALICE' });
    expect((await nextError(p, 'name-taken')).message).toMatch(/taken|already/i);
  });
  it('refuses a second join from the same socket', async () => {
    const { code } = await openHost();
    const { p } = await join(code, 'Alice');
    p.socket.emit('lobby:join', { code, name: 'Alice2' });
    await nextError(p, 'already-joined');
  });
  it('does not crash on malformed payloads', async () => {
    const { code } = await openHost();
    const p = probe(NAMESPACES.player);
    await p.next('devices:count');
    for (const bad of [undefined, null, 5, 'x', [], { code }, { code: 5, name: 'a' }, { name: {} }]) {
      p.socket.emit('lobby:join', bad as never);
      await nextError(p);
    }
    p.socket.emit('lobby:resume', 7 as never);
    await nextError(p, 'bad-request');
    const { joined } = await join(code, 'StillWorks');
    expect(joined.name).toBe('StillWorks');
  });
  it('refuses the 21st player', async () => {
    const { code } = await openHost();
    for (let i = 0; i < 20; i++) await join(code, `P${i}`);
    const p = probe(NAMESPACES.player);
    await p.next('devices:count');
    p.socket.emit('lobby:join', { code, name: 'TooMany' });
    await nextError(p, 'full');
  });
});

describe('starting the game', () => {
  it('allows start with 5 players, locks the lobby and calls the engine hook', async () => {
    const { host, code } = await openHost();
    const players = [];
    for (let i = 0; i < 5; i++) players.push(await join(code, `P${i}`));
    host.socket.emit('host:startGame');
    const view = await host.next<LobbyPublicView>('lobby:view', (v) => v.locked);
    expect(view.count).toBe(5);
    expect(onStart).toHaveBeenCalledTimes(1);
    // late joiner refused
    const late = probe(NAMESPACES.player);
    await late.next('devices:count');
    late.socket.emit('lobby:join', { code, name: 'Late' });
    await nextError(late, 'locked');
  });
  it('refuses to start with only 4 players', async () => {
    const { host, code } = await openHost();
    for (let i = 0; i < 4; i++) await join(code, `P${i}`);
    host.socket.emit('host:startGame');
    await nextError(host, 'not-enough-players');
    expect(onStart).not.toHaveBeenCalled();
  });
  it('does not count disconnected players toward the minimum', async () => {
    const { host, code } = await openHost();
    const players = [];
    for (let i = 0; i < 5; i++) players.push(await join(code, `P${i}`));
    players[0]!.p.socket.close();
    await host.next<LobbyPublicView>('lobby:view', (v) => v.players.some((p) => !p.connected));
    host.socket.emit('host:startGame');
    await nextError(host, 'not-enough-players');
  });
  it('lets a player resume after the lobby is locked', async () => {
    const { host, code } = await openHost();
    const players = [];
    for (let i = 0; i < 5; i++) players.push(await join(code, `P${i}`));
    host.socket.emit('host:startGame');
    await host.next<LobbyPublicView>('lobby:view', (v) => v.locked);
    players[2]!.p.socket.close();
    const again = probe(NAMESPACES.player);
    await again.next('devices:count');
    again.socket.emit('lobby:resume', { token: players[2]!.joined.token });
    const back = await again.next<JoinedPayload>('lobby:joined');
    expect(back.playerId).toBe(players[2]!.joined.playerId);
  });
});

describe('difficulty', () => {
  it('host can set it and everyone sees it', async () => {
    const { host, code } = await openHost();
    const { p } = await join(code, 'Alice');
    host.socket.emit('host:setDifficulty', { difficulty: 'difficult' });
    expect((await host.next<LobbyPublicView>('lobby:view', (v) => v.difficulty === 'difficult')).difficulty).toBe('difficult');
    await p.next<LobbyPublicView>('lobby:view', (v) => v.difficulty === 'difficult');
    host.socket.emit('host:setDifficulty', { difficulty: 'impossible' } as never);
    await nextError(host, 'bad-request');
  });
});

describe('permissions', () => {
  it('players cannot use host events (they are not registered on the player namespace)', async () => {
    const { host, code } = await openHost();
    const players = [];
    for (let i = 0; i < 5; i++) players.push(await join(code, `P${i}`));
    const p = players[0]!.p;
    p.socket.emit('host:startGame');
    p.socket.emit('host:setDifficulty', { difficulty: 'difficult' });
    p.socket.emit('host:removePlayer', { playerId: players[1]!.joined.playerId });
    await sleep(100);
    expect(onStart).not.toHaveBeenCalled();
    expect(manager.active()!.settings.difficulty).toBe('normal');
    expect(manager.active()!.players.size).toBe(5);
    expect(host.last<LobbyPublicView>('lobby:view')!.locked).toBe(false);
  });
  it('the host cannot join or resume as a player', async () => {
    const { host, code } = await openHost();
    host.socket.emit('lobby:join', { code, name: 'Sneaky' });
    await sleep(100);
    expect(manager.active()!.players.size).toBe(0);
  });
});

describe('disconnect, resume and duplicates', () => {
  it('marks a disconnected player and keeps them; resume restores the same id', async () => {
    const { host, code } = await openHost();
    const a = await join(code, 'Alice');
    a.p.socket.close();
    const view = await host.next<LobbyPublicView>('lobby:view', (v) => v.players.length === 1 && !v.players[0]!.connected);
    expect(view.players[0]!.id).toBe(a.joined.playerId);
    const again = probe(NAMESPACES.player);
    await again.next('devices:count');
    again.socket.emit('lobby:resume', { token: a.joined.token });
    const back = await again.next<JoinedPayload>('lobby:joined');
    expect(back).toMatchObject({ playerId: a.joined.playerId, name: 'Alice', token: a.joined.token });
    const v2 = await host.next<LobbyPublicView>('lobby:view', (v) => v.players[0]!?.connected === true);
    expect(v2.count).toBe(1);
  });
  it('a second connection with the same token replaces and disconnects the first', async () => {
    const { host, code } = await openHost();
    const a = await join(code, 'Alice');
    const closed = new Promise<string>((r) => a.p.socket.on('disconnect', r));
    const second = probe(NAMESPACES.player);
    await second.next('devices:count');
    second.socket.emit('lobby:resume', { token: a.joined.token });
    await second.next<JoinedPayload>('lobby:joined');
    await closed;
    await sleep(100);
    const view = host.last<LobbyPublicView>('lobby:view')!;
    expect(view.count).toBe(1);
    expect(view.players[0]!.connected).toBe(true);
  });
  it('rejects an unknown or malformed token so the client can clear it', async () => {
    await openHost();
    const p = probe(NAMESPACES.player);
    await p.next('devices:count');
    p.socket.emit('lobby:resume', { token: 'f'.repeat(64) });
    await nextError(p, 'bad-token');
    p.socket.emit('lobby:resume', { token: '' });
    await nextError(p);
  });
  it('rejects a token for a removed player', async () => {
    const { host, code } = await openHost();
    const a = await join(code, 'Alice');
    const removed = a.p.next('lobby:removed');
    host.socket.emit('host:removePlayer', { playerId: a.joined.playerId });
    await removed;
    await host.next<LobbyPublicView>('lobby:view', (v) => v.count === 0);
    const again = probe(NAMESPACES.player);
    await again.next('devices:count');
    again.socket.emit('lobby:resume', { token: a.joined.token });
    await nextError(again, 'bad-token');
  });
  it('lets the host remove any player in the lobby, but mid-game only disconnected ones, and rejects unknown ids', async () => {
    const { host, code } = await openHost();
    host.socket.emit('host:removePlayer', { playerId: 'nobody' });
    await nextError(host, 'no-such-player');
    for (let i = 0; i < 5; i++) await join(code, `P${i}`);
    const id = manager.active()!.publicView().players[0]!.id;
    host.socket.emit('host:startGame');
    await host.next<LobbyPublicView>('lobby:view', (v) => v.locked);
    host.socket.emit('host:removePlayer', { playerId: id });
    await nextError(host, 'forbidden'); // mid-game (Stage 7): only a disconnected player can be removed
  });
});

describe('portraits over the socket', () => {
  const join2 = async (code: string, name: string, portrait?: unknown) => {
    const p = probe(NAMESPACES.player);
    await p.next('devices:count');
    p.socket.emit('lobby:join', { code, name, portrait });
    return p;
  };

  it('join with a chosen portrait shows it in the public lobby view to host and phones', async () => {
    const { host, code } = await openHost();
    const a = await join2(code, 'Alice', 'sailor');
    const view = await host.next<LobbyPublicView>('lobby:view', (v) => v.count === 1);
    expect(view.players[0]!.portrait).toBe('sailor');
    await sleep(50);
    const seen = a.last<LobbyPublicView>('lobby:view')!;
    expect(seen.players[0]!.portrait).toBe('sailor');
  });

  it('rejects an unknown portrait id and joins nobody', async () => {
    const { code } = await openHost();
    const p = await join2(code, 'Alice', 'detective');
    expect((await nextError(p)).code).toBe('bad-request');
    expect(manager.active()!.players.size).toBe(0);
  });

  it('lets a joined player change theirs in the lobby; strangers and bad ids are refused', async () => {
    const { host, code } = await openHost();
    const a = await join(code, 'Alice');
    a.p.socket.emit('lobby:setPortrait', { portrait: 'nurse' });
    const view = await host.next<LobbyPublicView>('lobby:view', (v) => v.players[0]?.portrait === 'nurse');
    expect(view.players).toHaveLength(1);
    a.p.socket.emit('lobby:setPortrait', { portrait: 'mafia' });
    expect((await nextError(a.p, 'bad-request')).code).toBe('bad-request');
    const stranger = probe(NAMESPACES.player);
    await stranger.next('devices:count');
    stranger.socket.emit('lobby:setPortrait', { portrait: 'banker' });
    expect((await nextError(stranger, 'forbidden')).code).toBe('forbidden');
    expect(manager.active()!.publicView().players[0]!.portrait).toBe('nurse');
  });

  it('portrait ids never leak anything secret to the host', async () => {
    const { host, code } = await openHost();
    const a = await join(code, 'Alice');
    await sleep(50);
    for (const r of host.received) assertNoSecrets(r.payload, [a.joined.token]);
  });
});
