import { afterEach, describe, expect, it } from 'vitest';
import type { GamePublicView } from '@tln/shared';
import { assertNoSecrets } from '../testing/assertNoSecrets';
import { createHarness, type Harness } from '../testing/harness';

let h: Harness;
afterEach(async () => h?.close());

const HOST_EVENTS = new Set(['devices:count', 'lobby:view', 'game:public', 'game:closed', 'game:notice', 'error']);
const ALL_ON = { bodyguard: true, mayor: true, jester: true };

async function setup(players: number, settings: object = ALL_ON) {
  h = await createHarness();
  for (let i = 0; i < players; i++) await h.join(`Player${i + 1}`);
  const n = h.host.count('lobby:view');
  h.host.socket.emit('host:setSettings', settings);
  await h.host.until(() => h.host.count('lobby:view') > n, 'settings applied');
}

describe('optional roles over the wire', () => {
  it('refuses to start when the extras do not fit the player count', async () => {
    await setup(5);
    const n = h.host.count('error');
    h.host.socket.emit('host:startGame');
    await h.host.until(() => h.host.count('error') > n, 'start refused');
    expect(h.host.last<{ message: string }>('error').message).toMatch(/special roles/i);
    expect(h.host.publicView).toBeUndefined();
  });

  it('rejects non-boolean toggles and keeps them off by default', async () => {
    h = await createHarness();
    const n = h.host.count('error');
    h.host.socket.emit('host:setSettings', { jester: 'yes' });
    await h.host.until(() => h.host.count('error') > n, 'bad toggle rejected');
    expect(h.host.last<{ settings: object }>('lobby:view').settings).toMatchObject({ bodyguard: false, mayor: false, jester: false });
  });

  it('classic settings deal no extras and have no watch phase', async () => {
    await setup(8, {});
    await h.start();
    expect(h.players.map((p) => p.role)).not.toEqual(expect.arrayContaining(['bodyguard']));
    for (const r of ['bodyguard', 'mayor', 'jester'] as const) expect(h.byRole(r)).toHaveLength(0);
    await h.advanceTo('detective');
    await h.advanceTo('morning');
  });

  it('plays a night watch, a Mayor reveal and a Jester win without leaking to the host', async () => {
    await setup(8);
    await h.start();
    const [bodyguard] = h.byRole('bodyguard');
    const [mayor] = h.byRole('mayor');
    const [jester] = h.byRole('jester');
    expect([bodyguard, mayor, jester].every(Boolean)).toBe(true);
    const guarded = h.byRole('civilian')[0]!;

    await h.advanceTo('watch');
    expect(bodyguard!.privateView.bodyguard).toMatchObject({ canAct: true });
    await mayor!.reject('bodyguard:guard', { targetId: guarded.playerId }).then((e) => expect(e.code).toBe('forbidden'));
    await bodyguard!.reject('bodyguard:guard', { targetId: bodyguard!.playerId }).then((e) => expect(e.code).toBe('bad-target'));
    await bodyguard!.act('bodyguard:guard', { targetId: guarded.playerId });
    expect(bodyguard!.privateView.bodyguard!.guardingId).toBe(guarded.playerId);
    expect(h.host.publicView.phase).toBe('watch'); // never ends early

    await h.advanceTo('discussion');
    expect(h.host.publicView.revealedMayorId).toBe(null);
    const before = h.host.count('game:public');
    await mayor!.act('mayor:reveal');
    await h.host.until(() => h.host.count('game:public') > before, 'reveal published');
    expect(h.host.publicView.revealedMayorId).toBe(mayor!.playerId);
    const err = await guarded.reject('mayor:reveal');
    expect(err.code).toBe('forbidden');

    await h.advanceTo('voting');
    for (const p of h.players) {
      if (!p.privateView.alive) continue;
      await p.act('vote:cast', { targetId: p === jester ? h.players.find((x) => x !== jester && x.privateView.alive)!.playerId : jester!.playerId });
    }
    await h.host.until(() => h.host.publicView.phase === 'elimination', 'the last ballot closes the vote');
    await h.advanceTo('gameOver');
    expect(h.host.publicView.winner).toBe('jester');

    // The host stream before game over carries no role names, no guard choice, nothing private.
    const secrets = [...h.players.map((p) => p.token)];
    const overAt = h.host.received.findIndex((r) => r.event === 'game:public' && (r.payload as GamePublicView).phase === 'gameOver');
    const beforeOver = h.host.received.slice(0, overAt); // the scoreboard and summary may name roles once the game is over
    for (const r of h.host.received) expect(HOST_EVENTS.has(r.event), `host received ${r.event}`).toBe(true);
    for (const r of beforeOver) {
      expect(() => assertNoSecrets(r.payload, secrets), r.event).not.toThrow();
      const copy = JSON.parse(JSON.stringify(r.payload)) as Record<string, unknown>;
      delete copy.settings; // the toggles are public by design
      delete copy.revealedMayorId; // the Mayor's reveal is public by design
      delete copy.phase;
      const leaked = JSON.stringify(copy).match(/.{30}(mafia|detective|doctor|civilian|bodyguard|jester|mayor|guard).{20}/i);
      expect(leaked?.[0], r.event).toBeUndefined();
    }
    // Phones get the same clean public stream.
    for (const p of h.players) for (const v of p.all<GamePublicView>('game:public').filter((x) => x.phase !== 'gameOver')) assertNoSecrets(v, secrets);
  });
});
