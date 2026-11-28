import type { AddressInfo } from 'node:net';
import { createServer, type Server } from 'node:http';
import { io as connect, type Socket } from 'socket.io-client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { EVENTS, NAMESPACES } from '@tln/shared';
import { attachTransport, type Transport } from './transport';

let http: Server;
let transport: Transport;
let url: string;
let sockets: Socket[] = [];

beforeEach(async () => {
  http = createServer();
  transport = attachTransport(http, { hostKey: 'test-key' });
  await new Promise<void>((r) => http.listen(0, r));
  url = `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
});
afterEach(async () => {
  sockets.forEach((s) => s.close());
  sockets = [];
  await transport.close();
});

const open = (ns: string) => {
  const s = connect(url + ns, { transports: ['websocket'], auth: ns === NAMESPACES.host ? { hostKey: 'test-key' } : undefined });
  sockets.push(s);
  return s;
};
const waitCount = (s: Socket, devices: number) =>
  new Promise<{ devices: number; hosts: number; players: number }>((resolve) => {
    s.on(EVENTS.devicesCount, (p) => p.devices === devices && resolve(p));
  });

describe('transport', () => {
  it('shows both a host and a player the same connected count', async () => {
    const host = open(NAMESPACES.host);
    const hostSees = waitCount(host, 2);
    const player = open(NAMESPACES.player);
    const playerSees = waitCount(player, 2);
    expect(await hostSees).toEqual({ devices: 2, hosts: 1, players: 1 });
    expect(await playerSees).toEqual({ devices: 2, hosts: 1, players: 1 });
  });
  it('two players see each other and the count drops on disconnect', async () => {
    const a = open(NAMESPACES.player);
    const b = open(NAMESPACES.player);
    await Promise.all([waitCount(a, 2), waitCount(b, 2)]);
    const dropped = waitCount(a, 1);
    b.close();
    expect((await dropped).players).toBe(1);
  });
});
