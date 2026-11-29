import { afterEach, describe, expect, it } from 'vitest';
import type { LobbyPublicView } from '@tln/shared';
import { createHarness, type Harness } from '../testing/harness';

let h: Harness;
afterEach(async () => h?.close());

const ALL_ON = { bodyguard: true, mayor: true, jester: true };

async function setup(n: number) {
  h = await createHarness();
  for (let i = 0; i < n; i++) await h.join(`Player${i + 1}`);
  const seen = h.host.count('lobby:view');
  h.host.socket.emit('host:setSettings', ALL_ON);
  await h.host.until(() => h.host.count('lobby:view') > seen, 'settings applied');
  await h.start('normal');
}

async function endGame() {
  const n = h.host.count('game:public');
  h.host.socket.emit('host:endGame');
  await h.host.until(() => h.host.publicView.phase === 'gameOver' && h.host.count('game:public') > n, 'game over');
}

describe('Play again keeps the optional roles', () => {
  it('deals the same toggles again: every extra role once, settings unchanged', async () => {
    await setup(8);
    await endGame();
    const n = h.host.count('game:public');
    h.host.socket.emit('host:playAgain');
    await h.host.until(() => h.host.count('game:public') > n && h.host.publicView.phase === 'intro', 'second game');
    expect(h.host.publicView.settings).toMatchObject(ALL_ON);
    await Promise.all(h.players.map((p) => p.until(() => p.privateView?.role !== undefined && p.all('game:private').length > 1, 'new role')));
    const roles = h.players.map((p) => p.privateView.role.id);
    for (const r of ['bodyguard', 'mayor', 'jester']) expect(roles.filter((x) => x === r)).toHaveLength(1);
  });

  it('refuses, changing nothing, when the guests left are too few for the enabled roles', async () => {
    await setup(7);
    await endGame();
    h.players[5]!.socket.close();
    h.players[6]!.socket.close();
    await h.host.until(() => h.host.publicView.players.filter((p) => p.connected).length === 5, 'two left');
    const errors = h.host.count('error');
    h.host.socket.emit('host:playAgain');
    await h.host.until(() => h.host.count('error') > errors, 'refused');
    expect(h.host.last<{ message: string }>('error').message).toMatch(/special roles/i);
    expect(h.host.publicView.phase).toBe('gameOver'); // still showing the finished game
    expect(h.host.all<LobbyPublicView>('lobby:view').at(-1)!.players).toHaveLength(7); // nobody was removed
  });
});
