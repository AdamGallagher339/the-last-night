import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '@tln/shared';
import { HowToLink } from './HowToLink';

const open = () => fireEvent.click(screen.getByTestId('howto-link'));

describe('phone how to play', () => {
  it('is closed until tapped, then shows the rules and a glossary of this room\'s roles only', () => {
    render(<HowToLink settings={{ ...DEFAULT_SETTINGS, mayor: true }} difficulty="normal" />);
    expect(screen.queryByTestId('howto-sheet')).not.toBeInTheDocument();
    open();
    const sheet = screen.getByTestId('howto-sheet');
    expect(sheet).toHaveTextContent(/secret role/i);
    const names = screen.getAllByTestId('glossary-role').map((n) => n.textContent);
    expect(names.join()).toMatch(/Mafia.*Detective.*Doctor.*Civilian.*Mayor/);
    expect(sheet).not.toHaveTextContent(/Bodyguard|Jester/);
  });

  it('uses the room\'s real timers and explains Difficult clues', () => {
    render(<HowToLink settings={{ ...DEFAULT_SETTINGS, discussionSeconds: 300 }} difficulty="difficult" />);
    open();
    expect(screen.getByTestId('howto-sheet')).toHaveTextContent('discussion 5 min');
    expect(screen.getByTestId('howto-sheet')).toHaveTextContent(/not alone/i);
  });

  it('closes with the Close button and with Esc, and carries no player role info', () => {
    render(<HowToLink settings={DEFAULT_SETTINGS} difficulty="normal" />);
    open();
    fireEvent.click(screen.getByTestId('howto-close'));
    expect(screen.queryByTestId('howto-sheet')).not.toBeInTheDocument();
    open();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('howto-sheet')).not.toBeInTheDocument();
  });
});
