import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DeadScreen } from '../DeadScreen';
import { DiscussionScreen } from './DiscussionScreen';
import { fakeActions, priv, pub } from '../testkit';

describe('dead players during the day', () => {
  it('discussion tells a dead player they are only watching, with the timer', () => {
    render(<DeadScreen pub={pub({ phase: 'discussion' })} priv={priv('civilian', { alive: false })} actions={fakeActions()} />);
    expect(screen.getByText(/You watch from the shadows/)).toBeInTheDocument();
    expect(screen.queryByText(/Talk it over/)).not.toBeInTheDocument();
    expect(screen.getByTestId('countdown')).toBeInTheDocument();
  });

  it('living players still get the talk-it-over prompt', () => {
    render(<DiscussionScreen endsAt={Date.now() + 60_000} />);
    expect(screen.getByText(/Talk it over/)).toBeInTheDocument();
  });
});
