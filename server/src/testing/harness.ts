import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { io as connect, type Socket } from 'socket.io-client';
import type { Difficulty, ErrorPayload, GamePrivateView, GamePublicView, JoinedPayload, LobbyPublicView, RoleId } from '@tln/shared';
import { NAMESPACES } from '@tln/shared';
import { RoomManager } from '../room/RoomManager';
import { attachTransport, type Transport } from '../transport';
import { FakeClock } from './fakeClock';

const HOST_KEY = 'k'.repeat(64);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** A socket that records every event, with helpers to wait for one. */
export class Client {
  readonly received: { event: string; payload: any }[] = [];
  private waiters: (() => void)[] = [];
  playerId = '';
  token = '';
  name = '';

  constructor(readonly socket: Socket) {
    socket.onAny((event, payload) => {
      this.received.push({ event, payload });
      for (const w of [...this.waiters]) w();
    });
  }

  count(event: string): number {
    return this.received.filter((r) => r.event === event).length;
  }
  last<T>(event: string): T {
    return [...this.received].reverse().find((r) => r.event === event)?.payload as T;
  }
  all<T = any>(event: string): T[] {
    return this.received.filter((r) => r.event === event).map((r) => r.payload);
  }
  async until(check: () => boolean, label: string, ms = 3000): Promise<void> {
    if (check()) return;
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`timed out waiting for ${label}`)), ms);
      const waiter = () => {
        if (!check()) return;
        clearTimeout(timer);
        this.waiters = this.waiters.filter((w) => w !== waiter);
        resolve();
      };
      this.waiters.push(waiter);
    });
  }
  get publicView() {
    return this.last<GamePublicView>('game:public');
  }
  get privateView() {
    return this.last<GamePrivateView>('game:private');
  }
  get role(): RoleId {
    return this.privateView.role.id as RoleId;
  }
  /** Emit and wait for this socket's next `game:private` (the service publishes one after every change). */
  async act(event: string, payload?: unknown): Promise<void> {
    const n = this.count('game:private');
    this.socket.emit(event, payload);
    await this.until(() => this.count('game:private') > n, `${event} to take effect`);
  }
  /** Emit something that must be rejected, and return the error. */
  async reject(event: string, payload?: unknown): Promise<ErrorPayload> {
    const n = this.count('error');
    this.socket.emit(event, payload);
    await this.until(() => this.count('error') > n, `${event} to be rejected`);
    return this.last<ErrorPayload>('error');
  }
}

export interface Harness {
  http: Server;
  transport: Transport;
  clock: FakeClock;
  manager: RoomManager;
  host: Client;
  code: string;
  players: Client[];
  url: string;
  connectPlayer(): Promise<Client>;
  join(name: string): Promise<Client>;
  /** Advance fake time phase by phase until the host's public view shows `target`. */
  advanceTo(target: string): Promise<void>;
  start(difficulty?: Difficulty): Promise<void>;
  close(): Promise<void>;
  byRole(role: RoleId): Client[];
}

export async function createHarness(): Promise<Harness> {
  const http = createServer();
  const clock = new FakeClock();
  const manager = new RoomManager({ joinBaseUrl: 'http://10.0.0.5:3000' });
  const transport = attachTransport(http, { manager, hostKey: HOST_KEY, clock });
  await new Promise<void>((r) => http.listen(0, r));
  const url = `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
  const sockets: Socket[] = [];
  const open = (ns: string, auth?: object) => {
    const s = connect(url + ns, { transports: ['websocket'], forceNew: true, reconnection: false, auth });
    sockets.push(s);
    return new Client(s);
  };

  const host = open(NAMESPACES.host, { hostKey: HOST_KEY });
  await host.until(() => host.count('lobby:view') > 0, 'host lobby view');
  const code = host.last<LobbyPublicView>('lobby:view').code;
  const players: Client[] = [];

  const h: Harness = {
    http,
    transport,
    clock,
    manager,
    host,
    code,
    players,
    url,
    async connectPlayer() {
      const p = open(NAMESPACES.player);
      await p.until(() => p.count('devices:count') > 0, 'player connected');
      return p;
    },
    async join(name) {
      const p = await h.connectPlayer();
      p.socket.emit('lobby:join', { code, name });
      await p.until(() => p.count('lobby:joined') > 0, 'join');
      const joined = p.last<JoinedPayload>('lobby:joined');
      Object.assign(p, { playerId: joined.playerId, token: joined.token, name });
      players.push(p);
      return p;
    },
    async advanceTo(target) {
      for (let i = 0; i < 40; i++) {
        const view = host.publicView;
        if (view?.phase === target) return;
        if (view?.endsAt == null) throw new Error(`cannot advance past ${view?.phase}`);
        const n = host.count('game:public');
        const live = players.filter((p) => p.socket.connected);
        const before = live.map((p) => p.count('game:private'));
        clock.advance(Math.max(0, view.endsAt - clock.now()));
        await host.until(() => host.count('game:public') > n, `phase after ${view.phase}`);
        // Every phone has the new private view too, so later `act()` waits cannot match a stale one.
        await Promise.all(live.map((p, i) => p.until(() => p.count('game:private') > before[i]!, 'private view')));
      }
      throw new Error(`never reached ${target}`);
    },
    async start(difficulty) {
      if (difficulty) host.socket.emit('host:setDifficulty', { difficulty });
      const before = players.map((p) => p.count('game:private'));
      const pub = host.count('game:public');
      host.socket.emit('host:startGame');
      await Promise.all(players.map((p, i) => p.until(() => p.count('game:private') > before[i]!, 'first private view')));
      await host.until(() => host.count('game:public') > pub, 'first public view');
    },
    byRole: (role) => players.filter((p) => p.role === role),
    async close() {
      sockets.forEach((s) => s.close());
      await transport.close();
    },
  };
  return h;
}

export { sleep };
