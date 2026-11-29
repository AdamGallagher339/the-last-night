import { afterEach, describe, expect, it } from 'vitest';
import { buildGazette, type GamePublicView } from '@tln/shared';
import { assertNoSecrets } from '../testing/assertNoSecrets';
import { createHarness, type Client, type Harness } from '../testing/harness';

let h: Harness;
afterEach(async () => h?.close());

describe('Gazette history over sockets', () => {
  it('reaches nobody before game over, then arrives in the summary for the TV and every phone', async () => {
    h = await createHarness();
    for (let i = 0; i < 5; i++) await h.join(`Player${i + 1}`);
    await h.start('normal');
    const by = (r: string) => h.players.filter((c) => c.role === r);
    const mafia = by('mafia')[0]!;
    const detective = by('detective')[0]!;
    const doctor = by('doctor')[0]!;
    const [first, second] = by('civilian') as [Client, Client];

    await h.advanceTo('mafia');
    await mafia.act('mafia:pick', { targetId: first.playerId });
    await mafia.act('mafia:confirm');
    await h.advanceTo('detective');
    await detective.act('detective:investigate', { targetId: mafia.playerId });
    await h.advanceTo('voting');
    for (const c of [detective, doctor, mafia]) await c.act('vote:cast', { targetId: second.playerId });
    await second.act('vote:cast', { targetId: doctor.playerId });
    await h.host.until(() => h.host.publicView.phase === 'elimination', 'elimination');
    await h.advanceTo('mafia');
    await mafia.act('mafia:pick', { targetId: doctor.playerId });
    await mafia.act('mafia:confirm');
    await h.advanceTo('morning');

    // Before game over: no payload to the TV or any phone mentions history, and the summary is empty.
    const beforeOver = (r: { event: string; payload: any }) => !(r.event === 'game:public' && r.payload.phase === 'gameOver');
    for (const r of [h.host, ...h.players].flatMap((c) => c.received).filter(beforeOver)) {
      expect(JSON.stringify(r.payload), r.event).not.toContain('"history"');
    }
    expect(h.host.publicView.summary).toBeNull();
    for (const r of h.host.received.filter(beforeOver)) {
      expect(() => assertNoSecrets(r.payload, [mafia.token, detective.token]), r.event).not.toThrow();
    }

    await h.advanceTo('gameOver');
    const view: GamePublicView = h.host.publicView;
    expect(view.winner).toBe('mafia');
    expect(view.summary!.history.map((e) => e.kind)).toEqual(['night', 'day', 'night']);
    const g = buildGazette(view.summary!, view.winner);
    expect(g.headline).toBe('THE FAMILY TAKES BLACKWOOD');
    expect(g.items[0]!.text).toContain(`The Family came for ${first.name}`);
    expect(g.items[0]!.text).toContain('found: MAFIA');
    for (const c of h.players) {
      const last = c.all<GamePublicView>('game:public').at(-1)!;
      expect(last.summary!.history).toHaveLength(3);
      for (const p of c.all<{ role: unknown }>('game:private')) expect(JSON.stringify(p)).not.toContain('"history"');
    }
  });
});
