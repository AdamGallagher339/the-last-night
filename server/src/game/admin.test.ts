import { afterEach, describe, expect, it } from 'vitest';
import type { GamePublicView, LobbyPublicView } from '@tln/shared';
import { assertNoSecrets } from '../testing/assertNoSecrets';
import { createHarness, sleep, type Client, type Harness } from '../testing/harness';

let h: Harness;
afterEach(async () => h?.close());

async function started(n = 5): Promise<Client[]> {
  h = await createHarness();
  for (let i = 0; i < n; i++) await h.join(`Player${i + 1}`);
  await h.start('normal');
  return h.players;
}
/** Emit a host event and wait for the next public view. */
async function hostDo(event: string, payload?: unknown): Promise<GamePublicView> {
  const n = h.host.count('game:public');
  h.host.socket.emit(event, payload);
  await h.host.until(() => h.host.count('game:public') > n, `${event} to publish`);
  return h.host.publicView;
}
async function hostRejected(event: string, payload?: unknown) {
  return h.host.reject(event, payload);
}
const nobodyReceived = (event: string) => [h.host, ...h.players].every((c) => c.count(event) === 0);

describe('host admin events', () => {
  it('pause freezes everyone, rejects player actions, and resume continues', async () => {
    const cs = await started();
    await h.advanceTo('mafia');
    const remaining = h.host.publicView.endsAt! - h.clock.now();
    const paused = await hostDo('host:pause');
    expect(paused).toMatchObject({ paused: true, pausedAt: h.clock.now() });
    await cs[0]!.until(() => cs[0]!.publicView.paused, 'phone sees the pause');
    expect(cs[0]!.publicView.paused).toBe(true);

    h.clock.advance(300_000);
    expect(h.host.publicView.phase).toBe('mafia');
    const mafia = h.byRole('mafia')[0]!;
    expect((await mafia.reject('mafia:pick', { targetId: cs.find((c) => c.role === 'civilian')!.playerId })).code).toBe('paused');
    expect((await mafia.reject('mafia:chat', { text: 'hello' })).code).toBe('paused');
    expect((await hostRejected('host:pause')).code).toBe('wrong-phase'); // double pause

    const resumed = await hostDo('host:resume');
    expect(resumed.paused).toBe(false);
    expect(resumed.endsAt).toBe(h.clock.now() + remaining);
    await mafia.act('mafia:chat', { text: 'back' });
    await h.advanceTo('doctor');
  });

  it('players cannot send host events, and malformed payloads are harmless', async () => {
    const cs = await started();
    for (const e of ['host:pause', 'host:endGame', 'host:restartGame', 'host:skipCinematic', 'host:removePlayer']) cs[0]!.socket.emit(e, { playerId: cs[1]!.playerId });
    await sleep(150);
    expect(h.host.publicView.paused).toBe(false);
    expect(h.host.publicView.phase).toBe('intro');

    for (const bad of [null, 42, 'x', [], { playerId: 5 }, { playerId: 'x'.repeat(500) }]) {
      expect((await hostRejected('host:removePlayer', bad)).code).toBe('bad-request');
    }
    h.host.socket.emit('host:doesNotExist', { a: 1 });
    cs[0]!.socket.emit('mafia:pick', undefined);
    cs[0]!.socket.emit('vote:cast', { targetId: { $ne: 1 } });
    expect((await hostDo('host:pause')).paused).toBe(true);
  });

  it('restartPhase wipes the phase actions and restarts its timer', async () => {
    const cs = await started();
    await h.advanceTo('voting');
    const voter = cs[0]!;
    const target = cs[1]!;
    await voter.act('vote:cast', { targetId: target.playerId });
    expect(h.host.publicView.voting!.voted).toEqual([voter.playerId]);
    h.clock.advance(20_000);
    const v = await hostDo('host:restartPhase');
    expect(v.voting!.voted).toEqual([]);
    expect(v.endsAt).toBe(h.clock.now() + 60_000);
    await voter.act('vote:cast', { targetId: target.playerId }); // can vote again
  });

  it('skipCinematic and advancePhase move on; cancelAction only works in night action phases', async () => {
    await started();
    expect((await hostDo('host:skipCinematic')).phase).toBe('nightfall');
    expect((await hostRejected('host:cancelAction')).message).toBe('There is no waiting action to cancel.');
    expect((await hostDo('host:advancePhase')).phase).toBe('mafia');
    expect((await hostRejected('host:skipCinematic')).code).toBe('wrong-phase');
    const messages = new Set<string>();
    for (const next of ['doctor', 'detective', 'morning']) {
      const v = await hostDo('host:cancelAction');
      expect(v.phase).toBe(next);
      messages.add(JSON.stringify({ ...v, endsAt: 0, phase: '', players: v.players.length }));
    }
    expect((await hostRejected('host:cancelAction')).message).toBe('There is no waiting action to cancel.');
    expect(h.host.publicView.morning).toEqual({ kind: 'quiet' }); // nobody locked a kill
  });

  it('admin events before a game starts answer no-game', async () => {
    h = await createHarness();
    for (const e of ['host:pause', 'host:resume', 'host:restartPhase', 'host:skipCinematic', 'host:advancePhase', 'host:cancelAction', 'host:endGame']) {
      expect((await hostRejected(e)).code).toBe('no-game');
    }
  });
});

describe('removing players mid-game', () => {
  it('removes a disconnected living player silently, with only a "has left" line', async () => {
    const cs = await started(6);
    await h.advanceTo('discussion');
    const gone = cs.find((c) => c.role === 'civilian')!;
    expect((await hostRejected('host:removePlayer', { playerId: gone.playerId })).code).toBe('forbidden'); // still connected
    gone.socket.close();
    await h.host.until(() => !h.host.publicView.players.find((p) => p.id === gone.playerId)!.connected, 'disconnect shown');

    const survivor = cs.find((c) => c !== gone)!;
    const noticeCount = h.host.count('game:notice');
    const n = h.host.count('game:public');
    h.host.socket.emit('host:removePlayer', { playerId: gone.playerId });
    await h.host.until(() => h.host.count('game:notice') > noticeCount, 'notice');
    await h.host.until(() => h.host.count('game:public') > n, 'public view');

    expect(h.host.last<{ text: string }>('game:notice').text).toBe(`${gone.name} has left Blackwood.`);
    await survivor.until(() => survivor.count('game:notice') > 0, 'players told too');
    const view = h.host.publicView;
    expect(view.players.find((p) => p.id === gone.playerId)).toMatchObject({ alive: false });
    expect(view.morning).toEqual(h.host.all<GamePublicView>('game:public').find((v) => v.phase === 'discussion')!.morning);
    expect(view.summary).toBeNull();
    expect(view.phase).toBe('discussion');
    expect(h.host.last<LobbyPublicView>('lobby:view').players.map((p) => p.id)).not.toContain(gone.playerId);
    assertNoSecrets(h.host.last('game:notice'), cs.map((c) => c.token));

    // The removed player's session is gone: resuming with their token is refused.
    const back = await h.connectPlayer();
    back.socket.emit('lobby:resume', { token: gone.token });
    await back.until(() => back.count('error') > 0, 'refused');
    expect(back.last<{ code: string }>('error').code).toBe('bad-token');
  });

  it('removing the last living Mafia hands the town the win', async () => {
    const cs = await started(5);
    await h.advanceTo('discussion');
    const mafia = h.byRole('mafia')[0]!;
    mafia.socket.close();
    await h.host.until(() => !h.host.publicView.players.find((p) => p.id === mafia.playerId)!.connected, 'disconnect');
    const v = await hostDo('host:removePlayer', { playerId: mafia.playerId });
    expect(v).toMatchObject({ phase: 'gameOver', winner: 'town' });
    expect(v.summary!.players.find((p) => p.id === mafia.playerId)!.role).toBe('mafia'); // revealed only now
    expect(cs.length).toBe(5);
  });

  it('removal during a night phase keeps the night going', async () => {
    const cs = await started(6);
    await h.advanceTo('doctor');
    const civ = cs.find((c) => c.role === 'civilian')!;
    civ.socket.close();
    await h.host.until(() => !h.host.publicView.players.find((p) => p.id === civ.playerId)!.connected, 'disconnect');
    const v = await hostDo('host:removePlayer', { playerId: civ.playerId });
    expect(v.phase).toBe('doctor');
    expect(v.players.find((p) => p.id === civ.playerId)!.alive).toBe(false);
  });

  it('lobby removal still works', async () => {
    h = await createHarness();
    const a = await h.join('Alice');
    h.host.socket.emit('host:removePlayer', { playerId: a.playerId });
    await h.host.until(() => h.host.last<LobbyPublicView>('lobby:view').count === 0, 'removed');
  });
});

describe('ending and restarting', () => {
  it('endGame ends with no winner, shows the summary, and the host can return to the lobby', async () => {
    const cs = await started();
    await h.advanceTo('mafia');
    const v = await hostDo('host:endGame');
    expect(v).toMatchObject({ phase: 'gameOver', winner: null, endsAt: null });
    expect(v.summary!.players).toHaveLength(5);
    expect(h.clock.pending()).toBe(0);
    expect((await hostRejected('host:endGame')).code).toBe('wrong-phase'); // after the end
    expect((await hostRejected('host:pause')).code).toBe('wrong-phase');
    expect((await cs[0]!.reject('vote:cast', { targetId: cs[1]!.playerId })).code).toBeTruthy();

    h.host.socket.emit('host:returnToLobby');
    await h.host.until(() => h.host.count('game:closed') > 0, 'closed');
    expect(h.host.last<LobbyPublicView>('lobby:view')).toMatchObject({ locked: false, count: 5 });
  });

  it('restartGame from any phase (even paused) returns everyone to an unlocked lobby, and a new game can start', async () => {
    const cs = await started();
    await h.advanceTo('voting');
    await hostDo('host:pause');
    h.host.socket.emit('host:restartGame');
    await h.host.until(() => h.host.count('game:closed') > 0, 'host told');
    await Promise.all(cs.map((c) => c.until(() => c.count('game:closed') > 0, 'phone told')));
    expect(h.host.last<LobbyPublicView>('lobby:view')).toMatchObject({ locked: false, count: 5 });
    expect(h.clock.pending()).toBe(0);
    await h.start();
    expect(h.host.publicView).toMatchObject({ phase: 'intro', paused: false });
  });

  it('restartGame with no game answers no-game', async () => {
    h = await createHarness();
    expect((await hostRejected('host:restartGame')).code).toBe('no-game');
  });
});
