import { afterEach, describe, expect, it } from 'vitest';
import type { GamePrivateView, GamePublicView } from '@tln/shared';
import { MAFIA_CHAT } from '@tln/shared';
import { assertNoSecrets } from '../testing/assertNoSecrets';
import { createHarness, type Client, type Harness } from '../testing/harness';

let h: Harness;
afterEach(async () => h?.close());

const GHOST = 'GHOSTSECRET-the-butler-did-it';
const HOST_EVENTS = new Set(['devices:count', 'lobby:view', 'game:public', 'game:closed', 'game:notice', 'error']);

/** 6 phones; everyone votes out the first civilian (the first ghost), then the Mafia kills the second civilian in night 2. */
async function twoGhosts() {
  h = await createHarness();
  for (let i = 0; i < 6; i++) await h.join(`Player${i + 1}`);
  await h.start('normal');
  const cs = h.players;
  const mafia = h.byRole('mafia')[0]!;
  const [ghost1, ghost2, civ3] = h.byRole('civilian') as [Client, Client, Client];
  const detective = h.byRole('detective')[0]!;
  const doctor = h.byRole('doctor')[0]!;
  await h.advanceTo('voting');
  for (const c of cs) await c.act('vote:cast', { targetId: c === ghost1 ? mafia.playerId : ghost1.playerId });
  await h.host.until(() => h.host.publicView.phase === 'elimination', 'elimination');
  await ghost1.until(() => ghost1.privateView.alive === false, 'first ghost view');
  return { cs, mafia, ghost1, ghost2, civ3, detective, doctor };
}
const lastNotNull = (c: Client) => c.privateView;

describe('ghost view over sockets', () => {
  it('a vote makes the first ghost: roles + night, living players get nothing', async () => {
    const { cs, mafia, ghost1, ghost2, detective } = await twoGhosts();
    await ghost1.until(() => ghost1.privateView.alive === false, 'ghost view');
    const g = ghost1.privateView.ghost!;
    expect(g.roles).toHaveLength(6);
    expect(g.roles.find((r) => r.playerId === mafia.playerId)!.roleId).toBe('mafia');
    expect(g.roles.find((r) => r.playerId === detective.playerId)!.roleId).toBe('detective');
    for (const c of cs.filter((c) => c !== ghost1)) expect(lastNotNull(c).ghost, c.name).toBeNull();
    // The night is watched live, in the ghost's private view only.
    await h.advanceTo('mafia');
    await mafia.act('mafia:chat', { text: 'tonight is Player3' });
    await mafia.act('mafia:pick', { targetId: ghost2.playerId });
    await ghost1.until(() => ghost1.privateView.ghost?.tonight?.mafia.picks[0]?.targetId === ghost2.playerId, 'ghost sees pick');
    expect(ghost1.privateView.ghost!.tonight!.mafia.chat.map((m) => m.text)).toEqual(['tonight is Player3']);
    for (const c of cs.filter((c) => c !== ghost1)) {
      for (const v of c.all<GamePrivateView>('game:private')) expect(v.ghost, c.name).toBeNull();
    }
  });

  it('ghost chat reaches the dead only, never the living, the Mafia or the TV', async () => {
    const { cs, mafia, ghost1, ghost2, civ3, detective, doctor } = await twoGhosts();
    // Living players are refused, privately; nothing is broadcast.
    for (const living of [mafia, civ3, detective, doctor]) {
      expect((await living.reject('ghost:chat', { text: GHOST })).code).toBe('forbidden');
    }
    expect((await ghost1.reject('ghost:chat', { text: 'x'.repeat(5000) })).code).toBe('bad-request');
    expect((await ghost1.reject('ghost:chat', null)).code).toBe('bad-request');
    await ghost1.act('ghost:chat', { text: GHOST }); // allowed during `elimination`
    await ghost1.until(() => ghost1.privateView.ghost!.chat.length === 1, 'own chat echoed');
    expect(ghost1.privateView.ghost!.chat.map((m) => m.text)).toEqual([GHOST]);

    await h.advanceTo('mafia');
    await mafia.act('mafia:pick', { targetId: ghost2.playerId });
    await mafia.act('mafia:confirm');
    await h.advanceTo('morning');
    expect(h.host.publicView.morning).toEqual({ kind: 'killed', playerId: ghost2.playerId });
    await ghost2.until(() => ghost2.privateView.alive === false, 'second ghost');
    expect(ghost2.privateView.ghost!.chat.map((m) => m.text)).toEqual([GHOST]); // catches up on the history
    await ghost2.act('ghost:chat', { text: 'welcome to the other side' });
    await ghost1.until(() => ghost1.privateView.ghost!.chat.length === 2, 'ghost 1 hears ghost 2');

    // Delivery: every living phone's whole stream is free of ghost chat and has no ghost payload at all.
    for (const c of [mafia, civ3, detective, doctor]) {
      const stream = JSON.stringify(c.received);
      expect(stream, c.name).not.toContain(GHOST);
      expect(stream, c.name).not.toContain('welcome to the other side');
      for (const v of c.all<GamePrivateView>('game:private')) expect(v.ghost, c.name).toBeNull();
    }
    // The TV only ever got the allowed events, none carrying ghost data, and no secret before game over.
    for (const r of h.host.received) expect(HOST_EVENTS.has(r.event), r.event).toBe(true);
    const secrets = [...cs.map((c) => c.token), GHOST, 'welcome to the other side', 'tonight'];
    for (const r of h.host.received) {
      if (r.event === 'game:public' && (r.payload as GamePublicView).phase === 'gameOver') continue;
      expect(() => assertNoSecrets(r.payload, secrets), r.event).not.toThrow();
      expect(JSON.stringify(r.payload)).not.toContain('ghost');
    }
  });

  it('is rate limited per ghost', async () => {
    const { ghost1 } = await twoGhosts();
    for (let i = 0; i < MAFIA_CHAT.maxMessages; i++) await ghost1.act('ghost:chat', { text: `m${i}` });
    expect((await ghost1.reject('ghost:chat', { text: 'one too many' })).code).toBe('rate-limited');
  });

  it('a reconnecting ghost gets the ghost view and chat back; return to the lobby clears it', async () => {
    const { ghost1 } = await twoGhosts();
    await ghost1.act('ghost:chat', { text: GHOST });
    await ghost1.until(() => ghost1.privateView.ghost!.chat.length === 1, 'own chat echoed');
    ghost1.socket.close();
    await h.host.until(() => h.host.publicView.players.some((p) => !p.connected), 'disconnect shown');
    const again = await h.connectPlayer();
    again.socket.emit('lobby:resume', { token: ghost1.token });
    await again.until(() => again.count('game:private') > 0, 'private view after resume');
    expect(again.privateView.ghost!.chat.map((m) => m.text)).toEqual([GHOST]);
    expect(again.privateView.ghost!.roles).toHaveLength(6);

    await h.advanceTo('gameOver').catch(() => undefined); // the game may need a few nights; end it from the host instead
    if (h.host.publicView.phase !== 'gameOver') {
      h.host.socket.emit('host:endGame');
      await h.host.until(() => h.host.publicView.phase === 'gameOver', 'game over');
    }
    h.host.socket.emit('host:returnToLobby');
    await h.host.until(() => h.host.count('game:closed') > 0, 'closed');
    // The game (and with it the ghost chat) is gone: the ghost's phone is told to leave the game screen.
    await again.until(() => again.count('game:closed') > 0, 'ghost told');
    expect(h.manager.get(h.code)!.locked).toBe(false);
  });
});
