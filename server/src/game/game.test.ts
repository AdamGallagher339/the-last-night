import { afterEach, describe, expect, it } from 'vitest';
import type { GamePublicView } from '@tln/shared';
import { createHarness, type Client, type Harness } from '../testing/harness';
import { assertNoSecrets } from '../testing/assertNoSecrets';

let h: Harness;
afterEach(async () => h?.close());

const CHAT = 'SECRETPLAN-meet-at-the-docks';

async function lobbyOf(n: number): Promise<Client[]> {
  h = await createHarness();
  for (let i = 0; i < n; i++) await h.join(`Player${i + 1}`);
  return h.players;
}
const roles = (cs: Client[]) => {
  const pick = (r: string) => cs.filter((c) => c.role === r);
  return { mafia: pick('mafia')[0]!, detective: pick('detective')[0]!, doctor: pick('doctor')[0]!, civs: pick('civilian') };
};

/** Every payload the host socket got before gameOver must be secret-free (tokens, chat, clues included). */
function expectHostSecretFree(secrets: string[]) {
  const before = h.host.received.filter((r) => !(r.event === 'game:public' && (r.payload as GamePublicView).phase === 'gameOver'));
  expect(before.length).toBeGreaterThan(10);
  for (const r of before) {
    expect(() => assertNoSecrets(r.payload, secrets), r.event).not.toThrow();
  }
  for (const pub of h.players.flatMap((p) => p.all<GamePublicView>('game:public')).filter((v) => v.phase !== 'gameOver')) {
    assertNoSecrets(pub, secrets);
  }
}

describe('full game over sockets', () => {
  it('town wins by voting out the mafia (difficult mode), and secrets stay private', async () => {
    const cs = await lobbyOf(5);
    await h.start('difficult');
    const { mafia, detective, doctor, civs } = roles(cs);
    const [victim, other] = civs as [Client, Client];
    const secrets = [...cs.map((c) => c.token), CHAT, 'not home'];

    await h.advanceTo('mafia');
    await mafia.act('mafia:chat', { text: CHAT });
    expect(mafia.privateView.mafia!.chat[0]!.text).toBe(CHAT);
    expect((await victim.reject('mafia:chat', { text: 'let me in' })).code).toBe('forbidden');
    await mafia.act('mafia:pick', { targetId: victim.playerId });
    expect((await mafia.reject('mafia:pick', { targetId: mafia.playerId })).code).toBe('bad-target');
    await mafia.act('mafia:confirm');
    expect(h.host.publicView.phase).toBe('mafia'); // locked → clock cut to 10 s, not ended
    await h.advanceTo('doctor');

    await h.advanceTo('detective');
    await detective.act('detective:investigate', { targetId: mafia.playerId });
    expect(detective.privateView.detective!.result!.text).toBe(`${mafia.name} was not home when the detective searched their house.`);
    await h.advanceTo('morning');
    expect(h.host.publicView.morning).toEqual({ kind: 'killed', playerId: victim.playerId });

    await h.advanceTo('voting');
    expect((await victim.reject('vote:cast', { targetId: other.playerId })).code).toBe('dead');
    expect((await detective.reject('vote:cast', { targetId: detective.playerId })).code).toBe('bad-target');
    await detective.act('vote:cast', { targetId: mafia.playerId });
    expect((await detective.reject('vote:cast', { targetId: other.playerId })).code).toBe('already-acted');
    expect(h.host.publicView.voting!.voted).toEqual([detective.playerId]);
    await doctor.act('vote:cast', { targetId: mafia.playerId });
    await other.act('vote:cast', { targetId: mafia.playerId });
    await mafia.act('vote:cast', { targetId: other.playerId });
    await h.host.until(() => h.host.publicView.phase === 'elimination', 'elimination');
    expect(h.host.publicView.elimination).toEqual({ playerId: mafia.playerId });
    expect(h.host.publicView.voteRounds[0]!.tally[0]).toEqual({ playerId: mafia.playerId, count: 3 });

    // Nothing secret reached the host or any public channel, and civilians never saw others' roles or the chat.
    expectHostSecretFree(secrets);
    for (const civ of civs) {
      for (const r of civ.all<{ role: { id: string }; teammates: unknown; mafia: unknown }>('game:private')) {
        expect(r.role.id).toBe('civilian');
        expect(r.teammates).toBeNull();
        expect(r.mafia).toBeNull();
      }
      expect(JSON.stringify(civ.received)).not.toContain(CHAT);
    }
    expect(JSON.stringify(doctor.received)).not.toContain('not home');
    // Only the Detective and the ghost (the dead victim and the voted-out Mafia, decision #98) ever saw the result.
    expect(JSON.stringify(h.players.filter((p) => p !== detective && p !== victim && p !== mafia).map((p) => p.received))).not.toContain('not home when');

    await h.advanceTo('gameOver');
    const over = h.host.publicView;
    expect(over.winner).toBe('town');
    expect(over.summary!.players.find((p) => p.id === mafia.playerId)!.role).toBe('mafia');
    expect(h.host.publicView.endsAt).toBeNull();
    expect(h.clock.pending()).toBe(0);

    // Back to the lobby: same players, unlocked, a fresh game can begin.
    h.host.socket.emit('host:returnToLobby');
    await h.host.until(() => h.host.count('game:closed') > 0, 'game closed');
    await cs[0]!.until(() => cs[0]!.count('game:closed') > 0, 'players told');
    expect(h.host.last<{ locked: boolean; count: number }>('lobby:view')).toMatchObject({ locked: false, count: 5 });
    await h.start();
    expect(h.host.publicView.phase).toBe('intro');
  });

  it('mafia wins by reaching parity at night (normal mode)', async () => {
    const cs = await lobbyOf(5);
    await h.start('normal');
    const { mafia, detective, doctor, civs } = roles(cs);
    const [first, second] = civs as [Client, Client];

    await h.advanceTo('mafia');
    await mafia.act('mafia:pick', { targetId: first.playerId });
    await mafia.act('mafia:confirm');
    await h.advanceTo('detective');
    await detective.act('detective:investigate', { targetId: mafia.playerId });
    expect(detective.privateView.detective!.result!.text).toBe('MAFIA');
    await h.advanceTo('voting');
    await detective.act('vote:cast', { targetId: second.playerId });
    await doctor.act('vote:cast', { targetId: second.playerId });
    await mafia.act('vote:cast', { targetId: second.playerId });
    await second.act('vote:cast', { targetId: doctor.playerId });
    await h.host.until(() => h.host.publicView.phase === 'elimination', 'elimination');
    expect(h.host.publicView.elimination).toEqual({ playerId: second.playerId });

    await h.advanceTo('mafia'); // night 2: mafia 1 vs detective + doctor
    await mafia.act('mafia:pick', { targetId: doctor.playerId });
    await mafia.act('mafia:confirm');
    await h.advanceTo('doctor');
    await doctor.act('doctor:protect', { targetId: detective.playerId });
    await h.advanceTo('morning');
    expect(h.host.publicView.morning).toEqual({ kind: 'killed', playerId: doctor.playerId });
    expectHostSecretFree(cs.map((c) => c.token));
    await h.advanceTo('gameOver');
    expect(h.host.publicView.winner).toBe('mafia');
    expect(h.host.publicView.summary!.players).toHaveLength(5);
  });
});

describe('game wiring', () => {
  it('blocks start while a lobby player is disconnected', async () => {
    await lobbyOf(6);
    h.players[5]!.socket.close();
    await h.host.until(() => h.host.last<{ players: { connected: boolean }[] }>('lobby:view').players.some((p) => !p.connected), 'disconnect');
    const n = h.host.count('error');
    h.host.socket.emit('host:startGame');
    await h.host.until(() => h.host.count('error') > n, 'error');
    expect(h.host.last<{ code: string; message: string }>('error')).toMatchObject({ code: 'disconnected-players' });
    expect(h.host.count('game:public')).toBe(0);
  });

  it('rejects wrong-phase, malformed and pre-game actions without crashing', async () => {
    const cs = await lobbyOf(5);
    expect((await cs[0]!.reject('vote:cast', { targetId: 'x' })).code).toBe('no-game');
    await h.start();
    const { mafia } = roles(cs);
    expect((await mafia.reject('mafia:pick', { targetId: cs[0]!.playerId })).code).toBe('wrong-phase');
    for (const bad of [null, 5, 'x', {}, { targetId: 7 }, { targetId: 'a'.repeat(500) }]) {
      expect((await mafia.reject('mafia:pick', bad)).code).toBe('bad-request');
    }
    expect((await mafia.reject('mafia:chat', { text: 'x'.repeat(5000) })).code).toBe('bad-request');
    await h.advanceTo('mafia'); // server still alive and phases still advance
  });

  it('a reconnecting player gets their own private view back, and the public list shows them connected again', async () => {
    const cs = await lobbyOf(5);
    await h.start();
    const { detective } = roles(cs);
    const role = detective.privateView.role.id;
    detective.socket.close();
    await h.host.until(() => h.host.publicView.players.some((p) => !p.connected), 'disconnect shown');
    const again = await h.connectPlayer();
    again.socket.emit('lobby:resume', { token: detective.token });
    await again.until(() => again.count('game:private') > 0, 'private view after resume');
    expect(again.privateView.role.id).toBe(role);
    expect(again.privateView.playerId).toBe(detective.playerId);
    await h.host.until(() => h.host.publicView.players.every((p) => p.connected), 'reconnected shown');
  });
});
