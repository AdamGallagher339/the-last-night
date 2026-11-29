import { afterEach, describe, expect, it } from 'vitest';
import type { GamePublicView, LobbyPublicView } from '@tln/shared';
import { assertNoSecrets } from '../testing/assertNoSecrets';
import { createHarness, type Client, type Harness } from '../testing/harness';

let h: Harness;
afterEach(async () => h?.close());

const board = (c: Client) => c.last<LobbyPublicView>('lobby:view').scoreboard;
const lobbyViews = (c: Client) => c.all<LobbyPublicView>('lobby:view');

async function joinFive() {
  h = await createHarness();
  for (let i = 0; i < 5; i++) await h.join(`Player${i + 1}`);
}

/** The Mafia win by parity on the second night (same script as the Gazette test); ends at gameOver. */
async function mafiaWins() {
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
  await h.advanceTo('gameOver');
  return { mafia, detective };
}

describe('evening scoreboard', () => {
  it('is empty before the first game and changes only when a game ends', async () => {
    await joinFive();
    expect(board(h.host)).toEqual({ games: 0, rows: [], highlights: [] });
    await h.start('normal');
    await h.advanceTo('mafia');
    for (const c of [h.host, ...h.players]) expect(board(c).games).toBe(0);
    const { mafia } = await mafiaWins();
    await h.host.until(() => board(h.host).games === 1, 'board updated at game over');
    const b = board(h.host);
    expect(b.rows).toHaveLength(5);
    expect(b.highlights).toHaveLength(1);
    expect(b.highlights[0]).toMatchObject({ game: 1, winner: 'mafia' });
    expect(b.rows.find((r) => r.id === mafia.playerId)).toMatchObject({ wins: 1, points: 3 });
    for (const p of h.players) await p.until(() => board(p).games === 1, 'phone board');
  });

  it('never leaks the running game: lobby and public views stay secret-free while game two is played', async () => {
    await joinFive();
    await h.start('normal');
    const { mafia, detective } = await mafiaWins();
    await h.host.until(() => board(h.host).games === 1, 'game one scored');
    const before = lobbyViews(h.host).length;
    h.host.socket.emit('host:playAgain');
    await h.host.until(() => h.host.publicView.phase === 'intro' && h.host.count('game:closed') === 1, 'game two');
    await h.advanceTo('mafia');
    const secrets = [mafia.token, detective.token, ...h.players.map((p) => p.token)];
    for (const v of lobbyViews(h.host).slice(before)) {
      expect(v.scoreboard.games, 'the board must not move during a game').toBe(1);
      expect(v.scoreboard.highlights).toHaveLength(1);
    }
    for (const c of [h.host, ...h.players]) {
      for (const r of c.received.filter((x) => x.event === 'lobby:view')) {
        expect(() => assertNoSecrets(r.payload, secrets), `lobby:view for ${c.name || 'host'}`).not.toThrow();
      }
    }
    for (const r of h.host.received.filter((x) => x.event !== 'lobby:view' && !(x.event === 'game:public' && x.payload.phase === 'gameOver'))) {
      expect(() => assertNoSecrets(r.payload, secrets), r.event).not.toThrow();
    }
    expect(h.host.publicView.summary).toBeNull();
  });
});

describe('play again', () => {
  it('restarts with the same players and settings, new secret roles, back at the intro; keeps the scoreboard', async () => {
    await joinFive();
    h.host.socket.emit('host:setSettings', { discussionSeconds: 90 });
    await h.host.until(() => h.host.last<LobbyPublicView>('lobby:view').settings.discussionSeconds === 90, 'settings');
    await h.start('difficult');
    await mafiaWins();
    await h.host.until(() => board(h.host).games === 1, 'scored');
    const privateCounts = h.players.map((p) => p.count('game:private'));
    h.host.socket.emit('host:playAgain');
    await h.host.until(() => h.host.publicView.phase === 'intro', 'intro again');
    await Promise.all(h.players.map((p, i) => p.until(() => p.count('game:private') > privateCounts[i]!, 'new private view')));
    const view: GamePublicView = h.host.publicView;
    expect(view.players.map((p) => p.name).sort()).toEqual(['Player1', 'Player2', 'Player3', 'Player4', 'Player5']);
    expect(view.players.every((p) => p.alive)).toBe(true);
    expect(view.settings.discussionSeconds).toBe(90);
    expect(view.difficulty).toBe('difficult');
    expect(view.summary).toBeNull();
    expect(view.winner).toBeNull();
    expect(board(h.host).games).toBe(1);
    expect(h.players.map((p) => p.role).sort()).toEqual(['civilian', 'civilian', 'detective', 'doctor', 'mafia']);
  });

  it('plays a second game to the end and the evening shows two games', async () => {
    await joinFive();
    await h.start('normal');
    await mafiaWins();
    await h.host.until(() => board(h.host).games === 1, 'scored');
    h.host.socket.emit('host:playAgain');
    await h.host.until(() => h.host.publicView.phase === 'intro', 'intro again');
    await Promise.all(h.players.map((p) => p.until(() => p.publicView.phase === 'intro', 'phone intro')));
    await mafiaWins();
    await h.host.until(() => board(h.host).games === 2, 'second game scored');
    const titles = board(h.host).highlights.map((x) => x.title);
    expect(titles).toHaveLength(2);
    expect(titles[0]).not.toBe(titles[1]);
    expect(board(h.host).rows.every((r) => r.games === 2)).toBe(true);
  });

  it('drops players who left and keeps those still here', async () => {
    h = await createHarness();
    for (let i = 0; i < 6; i++) await h.join(`Player${i + 1}`);
    await h.start('normal');
    h.host.socket.emit('host:endGame');
    await h.host.until(() => h.host.publicView.phase === 'gameOver', 'ended');
    expect(board(h.host).games).toBe(0); // an unfinished game is not counted
    h.players[5]!.socket.close();
    await h.host.until(() => h.host.last<LobbyPublicView>('lobby:view').players.some((p) => !p.connected), 'left');
    h.host.socket.emit('host:playAgain');
    await h.host.until(() => h.host.publicView.phase === 'intro', 'restarted');
    expect(h.host.publicView.players.map((p) => p.name).sort()).toEqual(['Player1', 'Player2', 'Player3', 'Player4', 'Player5']);
    expect(h.host.last<LobbyPublicView>('lobby:view').count).toBe(5);
  });

  it('is refused mid-game, with too few players, and for a phone', async () => {
    await joinFive();
    await h.start('normal');
    expect((await h.host.reject('host:playAgain')).code).toBe('wrong-phase');
    const phone = h.players[0]!;
    const phoneViews = phone.count('game:public');
    phone.socket.emit('host:playAgain');
    h.host.socket.emit('host:endGame');
    await h.host.until(() => h.host.publicView.phase === 'gameOver', 'ended');
    await phone.until(() => phone.publicView.phase === 'gameOver', 'phone sees the end'); // its request did nothing
    expect(phone.count('game:public')).toBeGreaterThan(phoneViews);
    h.players[4]!.socket.close();
    await h.host.until(() => h.host.last<LobbyPublicView>('lobby:view').players.some((p) => !p.connected), 'left');
    const err = await h.host.reject('host:playAgain');
    expect(err.code).toBe('not-enough-players');
    expect(h.host.publicView.phase).toBe('gameOver');
    expect(h.host.last<LobbyPublicView>('lobby:view').count).toBe(5);
  });
});

describe('new evening', () => {
  it('clears the board between games, and is refused during a game', async () => {
    await joinFive();
    await h.start('normal');
    expect((await h.host.reject('host:newEvening')).code).toBe('wrong-phase');
    await mafiaWins();
    await h.host.until(() => board(h.host).games === 1, 'scored');
    h.host.socket.emit('host:newEvening');
    await h.host.until(() => board(h.host).games === 0, 'cleared');
    expect(board(h.host)).toEqual({ games: 0, rows: [], highlights: [] });
    h.host.socket.emit('host:returnToLobby');
    await h.host.until(() => h.host.count('game:closed') === 1, 'lobby');
    expect(board(h.host).games).toBe(0);
  });

  it('is allowed in the lobby too', async () => {
    await joinFive();
    await h.start('normal');
    await mafiaWins();
    await h.host.until(() => board(h.host).games === 1, 'scored');
    h.host.socket.emit('host:returnToLobby');
    await h.host.until(() => h.host.count('game:closed') === 1, 'lobby');
    expect(board(h.host).games).toBe(1);
    h.host.socket.emit('host:newEvening');
    await h.host.until(() => board(h.host).games === 0, 'cleared');
  });
});
