import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { io as connect, type Socket } from 'socket.io-client';
import { afterEach, describe, expect, it } from 'vitest';
import { NAMESPACES, type GamePublicView, type JoinedPayload } from '@tln/shared';
import { RoomManager } from '../room/RoomManager';
import { assertNoSecrets } from '../testing/assertNoSecrets';
import { FakeClock } from '../testing/fakeClock';
import { Client } from '../testing/harness';
import { attachTransport, type Transport } from '../transport';
import { MemoryRoomStore } from './MemoryRoomStore';
import { createPersistence, type Persistence } from './Persistence';

const IDLE = 2 * 60 * 60 * 1000;

/** One server process on a shared store and clock. `stop()` is a clean shutdown; `crash()` skips the final flush. */
class Instance {
  http: Server = createServer();
  manager = new RoomManager({ joinBaseUrl: 'http://10.0.0.5:3000', maxRooms: 10, idleMs: IDLE });
  transport!: Transport;
  persistence!: Persistence;
  url = '';
  sockets: Socket[] = [];

  constructor(
    readonly store: MemoryRoomStore,
    readonly clock: FakeClock,
  ) {}

  async boot(): Promise<this> {
    this.transport = attachTransport(this.http, { manager: this.manager, online: true, clock: this.clock });
    this.persistence = createPersistence({ store: this.store, manager: this.manager, games: this.transport.games, ttlMs: IDLE, now: () => this.clock.now(), log: () => undefined });
    await this.persistence.restore();
    await new Promise<void>((r) => this.http.listen(0, r));
    this.url = `http://127.0.0.1:${(this.http.address() as AddressInfo).port}`;
    return this;
  }
  open(ns: string, auth?: object): Client {
    const s = connect(this.url + ns, { transports: ['websocket'], forceNew: true, reconnection: false, auth });
    this.sockets.push(s);
    return new Client(s);
  }
  async host(room: { code: string; hostToken: string }): Promise<Client> {
    const host = this.open(NAMESPACES.host, { code: room.code, hostToken: room.hostToken });
    await host.until(() => host.count('lobby:view') > 0, 'host lobby view');
    return host;
  }
  async join(code: string, name: string): Promise<Client> {
    const p = this.open(NAMESPACES.player);
    await p.until(() => p.count('devices:count') > 0, 'connected');
    p.socket.emit('lobby:join', { code, name });
    await p.until(() => p.count('lobby:joined') > 0, 'join');
    const j = p.last<JoinedPayload>('lobby:joined');
    Object.assign(p, { playerId: j.playerId, token: j.token, name });
    return p;
  }
  async resume(old: Client): Promise<Client> {
    const p = this.open(NAMESPACES.player);
    await p.until(() => p.count('devices:count') > 0, 'connected');
    p.socket.emit('lobby:resume', { token: old.token });
    await p.until(() => p.count('lobby:joined') > 0, 'resume');
    Object.assign(p, { playerId: old.playerId, token: old.token, name: old.name });
    return p;
  }
  async stop(): Promise<void> {
    await this.persistence.stop();
    await this.crash();
  }
  async crash(): Promise<void> {
    this.persistence.halt();
    this.sockets.forEach((s) => s.close());
    await this.transport.close();
  }
}

let live: Instance[] = [];
afterEach(async () => {
  await Promise.all(live.map((i) => i.crash().catch(() => undefined)));
  live = [];
});
async function boot(store: MemoryRoomStore, clock: FakeClock): Promise<Instance> {
  const i = await new Instance(store, clock).boot();
  live.push(i);
  return i;
}

/** Step the fake clock phase by phase until the host's view shows `target`. */
async function advanceTo(host: Client, clock: FakeClock, target: string): Promise<void> {
  for (let i = 0; i < 40; i++) {
    const view = host.last<GamePublicView>('game:public');
    if (view.phase === target) return;
    const n = host.count('game:public');
    clock.advance(Math.max(0, view.endsAt! - clock.now()));
    await host.until(() => host.count('game:public') > n, `phase after ${view.phase}`);
  }
  throw new Error(`never reached ${target}`);
}

async function lobbyOfFive(a: Instance) {
  const room = a.manager.createHosted();
  const host = await a.host(room);
  const players: Client[] = [];
  for (let i = 1; i <= 5; i++) players.push(await a.join(room.code, `Player${i}`));
  return { room, host, players };
}

async function startGame(host: Client, players: Client[]) {
  const before = players.map((p) => p.count('game:private'));
  host.socket.emit('host:startGame');
  await Promise.all(players.map((p, i) => p.until(() => p.count('game:private') > before[i]!, 'first private view')));
}

const roleOf = (c: Client) => c.privateView.role.id;
const withRole = (cs: Client[], r: string) => cs.filter((c) => roleOf(c) === r);

describe('restart with a store', () => {
  it('restores a lobby: host link and phone tokens keep working', async () => {
    const store = new MemoryRoomStore(() => clock.now());
    const clock = new FakeClock();
    const a = await boot(store, clock);
    const { room, players } = await lobbyOfFive(a);
    await a.stop();

    const b = await boot(store, clock);
    const host = await b.host(room);
    expect(host.last<{ players: unknown[] }>('lobby:view').players).toHaveLength(5);
    const back = await b.resume(players[2]!);
    expect(back.last<JoinedPayload>('lobby:joined').name).toBe('Player3');
    // A player who was never in the room, or a wrong host token, still gets nowhere.
    const stranger = b.open(NAMESPACES.host, { code: room.code, hostToken: 'f'.repeat(64) });
    await new Promise((r) => stranger.socket.once('connect_error', r));
    expect(stranger.count('lobby:view')).toBe(0);
  });

  it('resumes mid-night: picks and chat survive, timers carry on, the night finishes', async () => {
    const store = new MemoryRoomStore(() => clock.now());
    const clock = new FakeClock();
    const a = await boot(store, clock);
    const { room, host, players } = await lobbyOfFive(a);
    await startGame(host, players);
    await advanceTo(host, clock, 'mafia');
    const mafia = withRole(players, 'mafia')[0]!;
    const victim = withRole(players, 'civilian')[0]!;
    await mafia.act('mafia:chat', { text: 'quietly now' });
    await mafia.act('mafia:pick', { targetId: victim.playerId });
    const endsAt = host.last<GamePublicView>('game:public').endsAt;
    const roles = players.map(roleOf);
    await a.stop();

    clock.advance(5_000); // down for five seconds, still inside the Mafia phase
    const b = await boot(store, clock);
    const host2 = await b.host(room);
    expect(host2.last<GamePublicView>('game:public')).toMatchObject({ phase: 'mafia', endsAt });
    expect(host2.all<{ text: string }>('game:notice').map((n) => n.text)).toContain('The story resumes…');
    const back = await Promise.all(players.map((p) => b.resume(p)));
    await Promise.all(back.map((p) => p.until(() => p.count('game:private') > 0, 'private view')));
    expect(back.map(roleOf)).toEqual(roles);
    const m2 = back[players.indexOf(mafia)]!;
    expect(m2.privateView.mafia!.chat[0]!.text).toBe('quietly now');

    // The restored timer fires at `endsAt`, and the night runs through to the morning as normal.
    await advanceTo(host2, clock, 'morning');
    expect(host2.last<GamePublicView>('game:public').phase).toBe('morning');
  });

  it('keeps a cast vote across a restart', async () => {
    const store = new MemoryRoomStore(() => clock.now());
    const clock = new FakeClock();
    const a = await boot(store, clock);
    const { room, host, players } = await lobbyOfFive(a);
    await startGame(host, players);
    await advanceTo(host, clock, 'voting');
    const alive = (c: Client) => host.last<GamePublicView>('game:public').players.find((x) => x.id === c.playerId)!.alive;
    const living = players.filter(alive);
    const [voter, target] = [living[0]!, living[1]!];
    await voter.act('vote:cast', { targetId: target.playerId });
    await host.until(() => host.last<GamePublicView>('game:public').voting?.voted.length === 1, 'vote shown on the TV');
    const votedBefore = host.last<GamePublicView>('game:public').voting!.voted;
    expect(votedBefore).toEqual([voter.playerId]);
    await a.stop();

    const b = await boot(store, clock);
    const host2 = await b.host(room);
    const view = host2.last<GamePublicView>('game:public');
    expect(view.phase).toBe('voting');
    expect(view.voting!.voted).toEqual(votedBefore);
    const back = await b.resume(voter);
    await back.until(() => back.count('game:private') > 0, 'private view');
    expect(back.privateView.vote).toMatchObject({ myVote: target.playerId, canVote: false });
  });

  it('advances at once when the phase deadline passed while the server was down', async () => {
    const store = new MemoryRoomStore(() => clock.now());
    const clock = new FakeClock();
    const a = await boot(store, clock);
    const { room, host, players } = await lobbyOfFive(a);
    await startGame(host, players);
    await advanceTo(host, clock, 'mafia');
    await a.stop();

    clock.advance(10 * 60 * 1000); // ten minutes of downtime
    const b = await boot(store, clock);
    clock.advance(0); // the restored timer is due now; the engine advances it the normal way
    const host2 = await b.host(room);
    const phase = host2.last<GamePublicView>('game:public').phase;
    expect(phase).not.toBe('mafia');
    expect(host2.last<GamePublicView>('game:public').endsAt).toBeGreaterThan(clock.now());
  });

  it('a crash loses at most the last second; the final flush is not required for earlier state', async () => {
    const store = new MemoryRoomStore(() => clock.now());
    const clock = new FakeClock();
    const a = await boot(store, clock);
    const { room, host, players } = await lobbyOfFive(a);
    await startGame(host, players);
    await a.persistence.flush();
    await a.crash(); // no final flush

    const b = await boot(store, clock);
    const host2 = await b.host(room);
    expect(host2.last<GamePublicView>('game:public').phase).toBe('intro');
  });

  it('never sends secrets to the TV after a restore, and the store holds no plain tokens', async () => {
    const store = new MemoryRoomStore(() => clock.now());
    const clock = new FakeClock();
    const a = await boot(store, clock);
    const { room, host, players } = await lobbyOfFive(a);
    await startGame(host, players);
    await advanceTo(host, clock, 'mafia');
    const tokens = players.map((p) => p.token);
    await a.stop();
    const raw = store.raw(room.code)!;
    for (const t of [...tokens, room.hostToken]) expect(raw).not.toContain(t);

    const b = await boot(store, clock);
    const host2 = await b.host(room);
    await Promise.all(players.map((p) => b.resume(p)));
    const secrets = [...tokens, room.hostToken];
    for (const r of host2.received) assertNoSecrets(r.payload, secrets);
    expect(JSON.stringify(host2.received.map((r) => r.payload))).not.toMatch(/"role"/);
  });

  it('a room restored for a finished game or after a return to the lobby comes back as a lobby', async () => {
    const store = new MemoryRoomStore(() => clock.now());
    const clock = new FakeClock();
    const a = await boot(store, clock);
    const { room, host, players } = await lobbyOfFive(a);
    await startGame(host, players);
    host.socket.emit('host:restartGame');
    await host.until(() => host.count('game:closed') > 0, 'game closed');
    await a.stop();
    const b = await boot(store, clock);
    const host2 = await b.host(room);
    expect(host2.last<{ locked: boolean }>('lobby:view').locked).toBe(false);
    expect(host2.count('game:public')).toBe(0);
  });
});
