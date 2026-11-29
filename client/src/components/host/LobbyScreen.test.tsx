import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, type LobbyPublicView } from '@tln/shared';
import { JoinPanel, splitJoinUrl } from './JoinPanel';
import { LobbyScreen } from './LobbyScreen';

const view = (over: Partial<LobbyPublicView> = {}): LobbyPublicView =>
  ({
    code: '6DAYHD',
    joinUrl: 'http://192.168.100.100:3000/join/6DAYHD',
    players: [{ id: 'a', name: 'Alice', connected: true }],
    count: 1,
    min: 5,
    max: 20,
    difficulty: 'normal',
    settings: DEFAULT_SETTINGS,
    scoreboard: { games: 0, rows: [], highlights: [] },
    locked: false,
    ...over,
  }) as LobbyPublicView;

const connection = { status: 'connected', counts: { devices: 1, hosts: 1, players: 0 }, socket: null } as never;

describe('join URL', () => {
  it('splits before /join/ so the room code can never break across lines', () => {
    expect(splitJoinUrl('http://192.168.1.5:3000/join/6DAYHD')).toEqual({ origin: 'http://192.168.1.5:3000', path: '/join/6DAYHD' });
    expect(splitJoinUrl('weird')).toEqual({ origin: '', path: 'weird' });
  });

  it('renders the whole URL text with the code in an unbreakable span', () => {
    render(<JoinPanel view={view()} />);
    expect(screen.getByTestId('join-url')).toHaveTextContent('http://192.168.100.100:3000/join/6DAYHD');
    const part = screen.getByText('/join/6DAYHD');
    expect(part.className).toMatch(/whitespace-nowrap/);
    expect(screen.getByTestId('room-code')).toHaveTextContent('6DAYHD');
  });
});

describe('LobbyScreen', () => {
  const props = { connection, error: null, canStart: true, needed: 0, onDifficulty: vi.fn(), onSettings: vi.fn(), onStart: vi.fn(), onRemove: vi.fn() };

  it('shows an in-theme loading state until the first lobby view arrives', () => {
    render(<LobbyScreen {...props} view={null} />);
    expect(screen.getByTestId('lobby-loading')).toBeInTheDocument();
    expect(screen.queryByTestId('start')).not.toBeInTheDocument();
  });

  it('shows guests large (TV scale) and the difficulty hint', () => {
    render(<LobbyScreen {...props} view={view()} />);
    expect(screen.getByTestId('player').className).toMatch(/text-\[2\.[4-9]vw\]|text-\[[3-9]/);
    expect(screen.getByTestId('player-count')).toHaveTextContent('1 / 20');
    expect(screen.getByTestId('difficulty')).toHaveTextContent(/detective/i);
    expect(screen.getByTestId('start')).toBeEnabled();
  });
});

describe('LobbyScreen how to play', () => {
  const props = { connection, error: null, canStart: true, needed: 0, onDifficulty: vi.fn(), onSettings: vi.fn(), onStart: vi.fn(), onRemove: vi.fn() };

  it('opens the rules full-screen from the button and closes on Esc', () => {
    render(<LobbyScreen {...props} view={view()} />);
    expect(screen.queryByTestId('howto-overlay')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('howto-open'));
    expect(screen.getByTestId('howto-overlay')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('howto-overlay')).not.toBeInTheDocument();
  });

  it('offers no rules button once the doors are closed (the game has started)', () => {
    render(<LobbyScreen {...props} view={view({ locked: true })} />);
    expect(screen.queryByTestId('howto-open')).not.toBeInTheDocument();
    expect(screen.queryByTestId('howto-loop')).not.toBeInTheDocument();
  });
});
