import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SceneDirector } from './SceneDirector';
import { fixture, NOW } from './testing/fixtures';

const noop = () => undefined;

describe('SceneDirector while paused', () => {
  it('shows the in-theme overlay with the frozen time left, whatever the wall clock says', () => {
    // The vote had 42 s left when it was paused; the wall clock has since run 10 minutes on.
    const view = fixture('voting', 18_000, { paused: true, pausedAt: NOW });
    render(<SceneDirector view={view} now={NOW + 600_000} onReturnToLobby={noop} />);
    expect(screen.getByTestId('paused-overlay')).toHaveTextContent('THE STORY IS PAUSED');
    expect(screen.getByTestId('paused-remaining')).toHaveTextContent('0:42');
    expect(screen.getByTestId('countdown')).toHaveTextContent('0:42');
  });
  it('freezes the beat inside a scene (nightfall stays on its first line)', () => {
    const view = fixture('nightfall', 100, { paused: true, pausedAt: NOW });
    render(<SceneDirector view={view} now={NOW + 60_000} onReturnToLobby={noop} />);
    expect(screen.getByText('THE TOWN IS FALLING ASLEEP...')).toBeInTheDocument();
  });
  it('has no overlay when running', () => {
    render(<SceneDirector view={fixture('discussion')} now={NOW} onReturnToLobby={noop} />);
    expect(screen.queryByTestId('paused-overlay')).not.toBeInTheDocument();
  });
  it('shows "The story ends here." when the game is ended with no winner, and then the summary', async () => {
    const view = fixture('gameOver', 0, {
      winner: null,
      summary: { players: [{ id: 'alice', name: 'Alice', role: 'civilian', team: 'town', alive: true }] },
    });
    render(<SceneDirector view={view} now={NOW} onReturnToLobby={noop} summaryDelayMs={0} />);
    expect(screen.getByTestId('scene').getAttribute('data-scene')).toBe('storyEnds');
    expect(screen.getByText('The story ends here.')).toBeInTheDocument();
    expect(await screen.findByTestId('summary')).toBeInTheDocument();
  });
});
