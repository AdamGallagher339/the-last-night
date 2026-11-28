import { afterEach, describe, expect, it } from 'vitest';
import { createHarness, type Harness } from '../testing/harness';

let h: Harness;
afterEach(() => h?.close());

/** Role counts on game start, seen through each player's own private view (the only place roles reach a client). */
describe('role counts at start', () => {
  it.each([
    [5, { mafia: 1, detective: 1, doctor: 1, civilian: 2 }],
    [8, { mafia: 2, detective: 1, doctor: 1, civilian: 4 }],
    [12, { mafia: 3, detective: 1, doctor: 1, civilian: 7 }],
    [20, { mafia: 5, detective: 1, doctor: 1, civilian: 13 }],
  ])('%i players', async (n, expected) => {
    h = await createHarness();
    for (let i = 0; i < n; i++) await h.join(`P${i}`);
    await h.start();
    const counts: Record<string, number> = {};
    for (const p of h.players) counts[p.role] = (counts[p.role] ?? 0) + 1;
    expect(counts).toEqual(expected);
    // Mafia know exactly their teammates; nobody else gets a teammate list.
    for (const p of h.players) expect(p.privateView.teammates?.length ?? 0).toBe(p.role === 'mafia' ? expected.mafia - 1 : 0);
  }, 30_000);
});
