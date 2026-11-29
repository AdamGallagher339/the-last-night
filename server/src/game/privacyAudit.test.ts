import { afterEach, describe, expect, it } from 'vitest';
import type { GamePublicView } from '@tln/shared';
import { assertNoSecrets } from '../testing/assertNoSecrets';
import { createHarness, type Harness } from '../testing/harness';

let h: Harness;
afterEach(async () => h?.close());

/** Events a host socket may ever receive. Anything else (game:private, lobby:joined, …) is a leak by construction. */
const HOST_EVENTS = new Set(['devices:count', 'lobby:view', 'game:public', 'game:closed', 'game:notice', 'error']);
const CHAT = 'SECRETPLAN-meet-at-the-docks';

async function hostDo(event: string): Promise<GamePublicView> {
  const n = h.host.count('game:public');
  h.host.socket.emit(event);
  await h.host.until(() => h.host.count('game:public') > n, `${event} to publish`);
  return h.host.publicView;
}

describe('privacy audit: admin actions never leak to the host', () => {
  it('plays a whole game with pause, restart phase, cancel, skip, remove player and end game', async () => {
    h = await createHarness();
    for (let i = 0; i < 7; i++) await h.join(`Player${i + 1}`);
    await h.start('normal');
    const cs = h.players;
    const mafia = h.byRole('mafia')[0]!;
    const detective = h.byRole('detective')[0]!;
    const [victim, leaver] = h.byRole('civilian') as [(typeof cs)[number], (typeof cs)[number]];

    await hostDo('host:skipCinematic'); // intro → nightfall
    await hostDo('host:advancePhase'); // → mafia
    await mafia.act('mafia:chat', { text: CHAT });
    await mafia.act('mafia:pick', { targetId: victim.playerId });
    await hostDo('host:pause');
    await mafia.reject('mafia:confirm');
    await hostDo('host:resume');
    await hostDo('host:restartPhase'); // wipes the pick and the chat
    await mafia.until(() => mafia.privateView.mafia!.chat.length === 0, 'chat wiped');
    await mafia.act('mafia:chat', { text: CHAT });
    await mafia.act('mafia:pick', { targetId: victim.playerId });
    await mafia.act('mafia:confirm'); // locks; the clock is cut to 10 s
    expect(h.host.publicView.phase).toBe('mafia');
    await hostDo('host:cancelAction'); // mafia → doctor (the locked kill stands)
    await h.host.until(() => h.host.publicView.phase === 'doctor', 'doctor turn');
    await hostDo('host:cancelAction'); // doctor → detective
    await detective.until(() => !!detective.privateView.detective?.canAct, 'detective turn');
    await detective.act('detective:investigate', { targetId: mafia.playerId });
    await detective.until(() => !!detective.privateView.detective?.result, 'clue');
    const clue = detective.privateView.detective!.result!.text;
    expect(detective.privateView.detective!.casebook.map((e) => e.text)).toEqual([clue]);
    for (const c of cs) if (c !== detective) expect(JSON.stringify(c.privateView)).not.toContain('casebook');
    await hostDo('host:cancelAction'); // detective → morning
    expect(h.host.publicView.morning).toEqual({ kind: 'killed', playerId: victim.playerId });

    await hostDo('host:advancePhase'); // → discussion
    leaver.socket.close();
    await h.host.until(() => !h.host.publicView.players.find((p) => p.id === leaver.playerId)!.connected, 'disconnect');
    const n = h.host.count('game:notice');
    h.host.socket.emit('host:removePlayer', { playerId: leaver.playerId });
    await h.host.until(() => h.host.count('game:notice') > n, 'notice');
    await hostDo('host:advancePhase'); // → voting
    await hostDo('host:pause');
    await hostDo('host:resume');
    await hostDo('host:restartPhase');
    const over = await hostDo('host:endGame');
    expect(over.phase).toBe('gameOver');

    const secrets = [...cs.map((c) => c.token), CHAT, clue];
    const beforeOver = h.host.received.filter((r) => !(r.event === 'game:public' && (r.payload as GamePublicView).phase === 'gameOver'));
    expect(beforeOver.length).toBeGreaterThan(15);
    for (const r of h.host.received) expect(HOST_EVENTS.has(r.event), `host received ${r.event}`).toBe(true);
    for (const r of beforeOver) expect(() => assertNoSecrets(r.payload, secrets), r.event).not.toThrow();
    // No role name leaks before game over, in any host payload (the summary at gameOver is the only place roles appear;
    // phase names are public: the TV announces whose turn it is).
    const leaked = JSON.stringify(beforeOver).replace(/"phase":"\w+"/g, '').match(/.{40}(mafia|detective|doctor|civilian).{20}/i);
    expect(leaked?.[0]).toBeUndefined();
    // The public stream every phone sees is just as clean.
    for (const p of cs) {
      for (const v of p.all<GamePublicView>('game:public').filter((x) => x.phase !== 'gameOver')) assertNoSecrets(v, secrets);
      for (const note of p.all('game:notice')) assertNoSecrets(note, secrets);
    }
  });
});
