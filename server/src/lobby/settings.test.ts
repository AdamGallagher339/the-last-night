import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, type ErrorPayload, type LobbyPublicView } from '@tln/shared';
import { Room } from '../room/Room';
import { RoomManager } from '../room/RoomManager';
import { assertNoSecrets } from '../testing/assertNoSecrets';
import { createHarness, type Client, type Harness } from '../testing/harness';

let h: Harness;
afterEach(async () => h?.close());

const lobby = (c: Client) => c.last<LobbyPublicView>('lobby:view');
async function setSettings(client: Client, payload: unknown) {
  client.socket.emit('host:setSettings', payload);
  const want = Object.entries(payload as Record<string, unknown>);
  await client.until(() => want.every(([k, v]) => (lobby(client)?.settings as unknown as Record<string, unknown>)[k] === v), 'lobby view after settings');
}
async function rejected(client: Client, payload: unknown): Promise<ErrorPayload> {
  return client.reject('host:setSettings', payload);
}

describe('Room.setGameSettings', () => {
  const make = () => new Room('ABCDEF', { joinBaseUrl: 'http://10.0.0.5:3000' });
  it('starts with the defaults, in the public view', () => {
    expect(make().publicView().settings).toEqual(DEFAULT_SETTINGS);
  });
  it('merges a validated patch and clamps', () => {
    const room = make();
    expect(room.setGameSettings({ discussionSeconds: 90, voteSeconds: 9999 })).toEqual({ ok: true });
    expect(room.gameSettings).toEqual({ ...DEFAULT_SETTINGS, discussionSeconds: 90, voteSeconds: 120 });
  });
  it('rejects unknown keys and leaves everything unchanged', () => {
    const room = make();
    expect(room.setGameSettings({ discussionSeconds: 90, sneaky: 1 })).toMatchObject({ ok: false, code: 'bad-request' });
    expect(room.gameSettings).toEqual(DEFAULT_SETTINGS);
  });
  it('is lobby only', () => {
    const room = make();
    for (let i = 0; i < 5; i++) room.join(`P${i}`, `s${i}`);
    expect(room.start()).toEqual({ ok: true });
    expect(room.setGameSettings({ discussionSeconds: 90 })).toMatchObject({ ok: false, code: 'wrong-phase' });
    room.reopen();
    expect(room.setGameSettings({ discussionSeconds: 90 })).toEqual({ ok: true });
  });
  it('every room has its own settings (online)', () => {
    const manager = new RoomManager({ joinBaseUrl: 'https://tln.example', maxRooms: 5 });
    const a = manager.create();
    const b = manager.create();
    a.setGameSettings({ discussionSeconds: 600 });
    expect(b.gameSettings.discussionSeconds).toBe(DEFAULT_SETTINGS.discussionSeconds);
    expect(a.publicView().settings.discussionSeconds).toBe(600);
  });
});

describe('host:setSettings over sockets', () => {
  it('the host changes settings; the host and every player see them', async () => {
    h = await createHarness();
    const p = await h.join('Alice');
    const n = p.count('lobby:view');
    await setSettings(h.host, { discussionSeconds: 120, familySize: 2 });
    expect(lobby(h.host).settings).toEqual({ ...DEFAULT_SETTINGS, discussionSeconds: 120, familySize: 2 });
    await p.until(() => p.count('lobby:view') > n, 'player sees the update');
    expect(lobby(p).settings.discussionSeconds).toBe(120);
  });
  it('an empty patch is accepted and changes nothing', async () => {
    h = await createHarness();
    await setSettings(h.host, {});
    expect(lobby(h.host).settings).toEqual(DEFAULT_SETTINGS);
  });
  it.each([
    [{ discussionSeconds: 90, godMode: true }],
    [{ voteSeconds: 'soon' }],
    [{ familySize: 'many' }],
    ['text'],
    [null],
    [[1, 2]],
  ])('rejects the bad payload %j', async (payload) => {
    h = await createHarness();
    const err = await rejected(h.host, payload);
    expect(err.code).toBe('bad-request');
    expect(lobby(h.host).settings).toEqual(DEFAULT_SETTINGS);
  });
  it('a player cannot change them (host namespace only)', async () => {
    h = await createHarness();
    const p = await h.join('Alice');
    p.socket.emit('host:setSettings', { discussionSeconds: 60 });
    await new Promise((r) => setTimeout(r, 150));
    h.host.socket.emit('host:setSettings', {});
    await h.host.until(() => h.host.count('lobby:view') > 1, 'round trip');
    expect(lobby(h.host).settings.discussionSeconds).toBe(DEFAULT_SETTINGS.discussionSeconds);
  });
  it('is refused once the game has started', async () => {
    h = await createHarness();
    for (let i = 0; i < 5; i++) await h.join(`P${i}`);
    await h.start();
    const err = await rejected(h.host, { discussionSeconds: 60 });
    expect(err.code).toBe('wrong-phase');
    expect(h.host.publicView.settings).toEqual(DEFAULT_SETTINGS);
  });
});

describe('settings reach the game', () => {
  const cfg = { familySeconds: 45, nightSeconds: 20, discussionSeconds: 90, voteSeconds: 40, familySize: 'auto' as const, bodyguard: false, mayor: false, jester: false };

  it('the engine uses the room durations (fake clock)', async () => {
    h = await createHarness();
    for (let i = 0; i < 5; i++) await h.join(`P${i}`);
    await setSettings(h.host, cfg);
    await h.start();
    const left = (phase: string) => h.host.publicView.phase === phase ? (h.host.publicView.endsAt! - h.clock.now()) / 1000 : NaN;
    for (const [phase, secs] of [['mafia', 45], ['doctor', 20], ['detective', 20], ['discussion', 90], ['voting', 40]] as const) {
      await h.advanceTo(phase);
      expect(left(phase)).toBe(secs);
    }
    expect(h.host.publicView.settings).toEqual(cfg);
  }, 30_000);

  it.each([
    [5, 'auto', 1],
    [8, 'auto', 2],
    [12, 'auto', 3],
    [20, 'auto', 5],
    [5, 2, 2],
    [8, 3, 3],
    [12, 5, 5],
    [20, 9, 9],
    [5, 9, 2], // fixed count larger than parity allows: clamped at start
    [8, 6, 3],
  ] as const)('%i players, familySize %s → %i Mafia, and never half or more', async (n, size, want) => {
    h = await createHarness();
    for (let i = 0; i < n; i++) await h.join(`P${i}`);
    await setSettings(h.host, { familySize: size });
    await h.start();
    const mafia = h.players.filter((p) => p.role === 'mafia').length;
    expect(mafia).toBe(want);
    expect(mafia * 2).toBeLessThan(n);
  }, 30_000);

  it('settings survive a return to the lobby', async () => {
    h = await createHarness();
    for (let i = 0; i < 5; i++) await h.join(`P${i}`);
    await setSettings(h.host, { discussionSeconds: 60 });
    await h.start();
    h.host.socket.emit('host:restartGame');
    await h.host.until(() => h.host.count('game:closed') > 0, 'lobby again');
    await setSettings(h.host, {});
    expect(lobby(h.host).settings.discussionSeconds).toBe(60);
  });
});

describe('privacy', () => {
  it('settings are public and carry no secrets; the TV still gets none', async () => {
    h = await createHarness();
    for (let i = 0; i < 5; i++) await h.join(`P${i}`);
    await setSettings(h.host, { discussionSeconds: 120, familySize: 2 });
    await h.start();
    await h.advanceTo('discussion');
    const secrets = h.players.map((p) => p.token);
    for (const r of h.host.received.filter((r) => r.event !== 'game:public' || r.payload.phase !== 'gameOver')) {
      expect(() => assertNoSecrets(r.payload, secrets), r.event).not.toThrow();
    }
    expect(h.host.received.some((r) => r.event === 'lobby:view' && r.payload.settings.familySize === 2)).toBe(true);
  }, 30_000);
});
