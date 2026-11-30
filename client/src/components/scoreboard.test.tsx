import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, type GamePublicView, type GameSummary, type LobbyPublicView, type Scoreboard } from '@tln/shared';
import { Summary } from '../host/Summary';
import { pub } from '../player/testkit';
import { PlayerLobby } from '../player/lobby/PlayerLobby';
import { LobbyScreen } from './host/LobbyScreen';
import { ScoreboardPanel } from './host/ScoreboardPanel';

const board: Scoreboard = {
  games: 2,
  rows: [
    { id: 'a', name: 'Ann', games: 2, wins: 2, points: 5 },
    { id: 'b', name: 'Bob', games: 2, wins: 1, points: 2 },
    { id: 'c', name: 'Cy', games: 2, wins: 0, points: 0 },
  ],
  highlights: [
    { game: 1, winner: 'town', title: 'Sharpest Detective', name: 'Ann', detail: 'Unmasked 1 Mafioso.' },
    { game: 2, winner: 'mafia', title: 'Most Suspected', name: 'Cy', detail: 'Drew 3 votes over the evening.' },
  ],
};
const empty: Scoreboard = { games: 0, rows: [], highlights: [] };

const lobby = (scoreboard: Scoreboard, over: Partial<LobbyPublicView> = {}): LobbyPublicView => ({
  code: 'ABCDEF', joinUrl: 'http://x/join/ABCDEF', min: 5, max: 20, difficulty: 'normal', settings: DEFAULT_SETTINGS, locked: false, scoreboard,
  players: [{ id: 'a', name: 'Ann', connected: true, portrait: 'flapper' }, { id: 'b', name: 'Bob', connected: true, portrait: 'newsboy' }], count: 2, ...over,
});

describe('ScoreboardPanel (TV)', () => {
  it('ranks players and shows games, wins, points and the latest superlative', () => {
    render(<ScoreboardPanel board={board} />);
    const rows = screen.getAllByTestId('score-row');
    expect(rows.map((r) => r.getAttribute('data-name'))).toEqual(['Ann', 'Bob', 'Cy']);
    expect(rows[0]).toHaveTextContent('Ann');
    expect(rows[0]).toHaveTextContent('5');
    expect(screen.getByTestId('score-games')).toHaveTextContent('2 games');
    expect(screen.getByTestId('score-highlight')).toHaveTextContent('Most Suspected');
    expect(screen.getByTestId('score-highlight')).toHaveTextContent('Cy');
  });
  it('renders nothing before a game has been played', () => {
    const { container } = render(<ScoreboardPanel board={empty} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('TV lobby', () => {
  const props = { connection: { status: 'connected', counts: { devices: 1, hosts: 1, players: 0 }, socket: null } as never, error: null, canStart: true, needed: 0, onDifficulty: vi.fn(), onSettings: vi.fn(), onStart: vi.fn(), onRemove: vi.fn() };
  it('shows the evening scoreboard and a New evening button that asks the host', () => {
    const onNewEvening = vi.fn();
    render(<LobbyScreen {...props} view={lobby(board)} onNewEvening={onNewEvening} />);
    expect(screen.getByTestId('scoreboard')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('new-evening'));
    expect(onNewEvening).toHaveBeenCalled();
  });
  it('shows no scoreboard or New evening button on a fresh evening', () => {
    render(<LobbyScreen {...props} view={lobby(empty)} onNewEvening={vi.fn()} />);
    expect(screen.queryByTestId('scoreboard')).toBeNull();
    expect(screen.queryByTestId('new-evening')).toBeNull();
  });
});

describe('TV summary', () => {
  const summary: GameSummary = { players: [{ id: 'a', name: 'Ann', role: 'civilian', team: 'town', alive: true }], history: [] };
  const over = (): GamePublicView => pub({ phase: 'gameOver', endsAt: null, winner: 'town', summary });
  it('offers Play again beside Return to lobby, plus the scoreboard', () => {
    const again = vi.fn();
    const back = vi.fn();
    render(<Summary view={over()} onReturnToLobby={back} ending={{ scoreboard: board, onPlayAgain: again, onNewEvening: vi.fn(), error: null }} />);
    expect(within(screen.getByTestId('summary')).getByTestId('scoreboard')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Play again' }));
    expect(again).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Return to lobby' }));
    expect(back).toHaveBeenCalled();
  });
  it('shows a refusal from the server', () => {
    render(<Summary view={over()} onReturnToLobby={() => {}} ending={{ scoreboard: empty, onPlayAgain: vi.fn(), onNewEvening: vi.fn(), error: 'At least 5 connected players are needed (4 here).' }} />);
    expect(screen.getByTestId('host-error')).toHaveTextContent('At least 5');
  });
});

describe('phone lobby', () => {
  const self = { playerId: 'b', name: 'Bob' };
  it('shows a compact scoreboard with your own line marked', () => {
    render(<PlayerLobby self={self} view={lobby(board)} connected onPortrait={() => {}} />);
    const rows = screen.getAllByTestId('phone-score-row');
    expect(rows).toHaveLength(3);
    expect(screen.getByTestId('phone-scoreboard')).toHaveTextContent('2 games');
    expect(rows[1]).toHaveTextContent('Bob');
    expect(rows[1]).toHaveTextContent('you');
  });
  it('hides it until a game has been played', () => {
    render(<PlayerLobby self={self} view={lobby(empty)} connected onPortrait={() => {}} />);
    expect(screen.queryByTestId('phone-scoreboard')).toBeNull();
  });
});
