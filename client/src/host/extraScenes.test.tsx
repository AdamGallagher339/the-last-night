import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { cuesFor } from '../audio/cues';
import { narrationFor } from './narration/narrationFor';
import { SceneDirector } from './SceneDirector';
import { sceneFor } from './sceneFor';
import { fixture, NOW } from './testing/fixtures';

describe('TV stays role-blind for the new roles', () => {
  it('the watch phase is a generic scene with generic text and a countdown', () => {
    const view = fixture('watch', 1000);
    expect(sceneFor(view, NOW)).toEqual({ id: 'watch', step: 0 });
    expect(narrationFor({ id: 'watch', step: 0 }, view)).toEqual(['THE TOWN SLEEPS...']);
    expect(cuesFor({ id: 'watch', step: 0 }).bed).toBe('night');
    render(<SceneDirector view={view} now={NOW} onReturnToLobby={() => undefined} />);
    expect(screen.getByTestId('scene').getAttribute('data-scene')).toBe('watch');
    expect(document.body.textContent).not.toMatch(/guard/i);
  });
  it('a Jester win has its own ending', () => {
    const view = fixture('gameOver', 0, { winner: 'jester' });
    expect(sceneFor(view, NOW).id).toBe('jesterVictory');
    expect(narrationFor({ id: 'jesterVictory', step: 0 }, view)[0]).toBe('THE JESTER HAS WON.');
  });
  it('shows the Mayor plaque only after the public reveal', () => {
    const { unmount } = render(<SceneDirector view={fixture('discussion', 0)} now={NOW} onReturnToLobby={() => undefined} />);
    expect(screen.queryByTestId('mayor-banner')).toBeNull();
    unmount();
    render(<SceneDirector view={fixture('discussion', 0, { revealedMayorId: 'clara' })} now={NOW} onReturnToLobby={() => undefined} />);
    expect(screen.getByTestId('mayor-banner').textContent).toContain('Clara');
  });
});
