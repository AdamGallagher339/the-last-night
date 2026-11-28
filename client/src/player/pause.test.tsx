import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PlayerGame } from './PlayerGame';
import { fakeActions, priv, pub } from './testkit';

const props = { actions: fakeActions(), error: null, dismissError: () => undefined };

describe('phone while paused', () => {
  it('shows the paused overlay and a countdown frozen at the pause moment', () => {
    const now = Date.now();
    const view = pub({ phase: 'discussion', endsAt: now + 90_000, paused: true, pausedAt: now - 30_000 }); // 120 s were left at the pause
    render(<PlayerGame pub={view} priv={priv('civilian')} {...props} />);
    expect(screen.getByTestId('paused-overlay')).toHaveTextContent('THE STORY IS PAUSED');
    expect(screen.getByTestId('countdown')).toHaveTextContent('2:00');
  });
  it('has no overlay while running', () => {
    render(<PlayerGame pub={pub({ phase: 'discussion' })} priv={priv('civilian')} {...props} />);
    expect(screen.queryByTestId('paused-overlay')).not.toBeInTheDocument();
  });
});
