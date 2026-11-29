import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GameOverScreen } from '../GameOverScreen';
import { PlayerGame } from '../PlayerGame';
import { pickScreen } from '../screens';
import { fakeActions, priv, pub } from '../testkit';

const props = { error: null, dismissError: () => undefined };

describe('Bodyguard phone', () => {
  const bg = (canAct: boolean) => priv('bodyguard', { bodyguard: { guardingId: null, options: canAct ? ['bob', 'cy'] : [], canAct } });
  it('gets the guard panel only in the watch phase; everyone else sleeps', () => {
    expect(pickScreen(pub({ phase: 'watch' }), bg(true))).toBe('bodyguard');
    expect(pickScreen(pub({ phase: 'watch' }), priv('civilian'))).toBe('sleep');
    expect(pickScreen(pub({ phase: 'watch' }), priv('doctor', { doctor: { protectingId: null, options: [], canAct: false } }))).toBe('sleep');
    expect(pickScreen(pub({ phase: 'discussion' }), bg(false))).toBe('discussion');
  });
  it('lists only server options, never yourself, and guards on tap', () => {
    const actions = fakeActions();
    render(<PlayerGame pub={pub({ phase: 'watch' })} priv={bg(true)} actions={actions} {...props} />);
    expect(screen.getByTestId('bodyguard-panel')).toBeTruthy();
    expect(screen.queryByTestId('option-ann')).toBeNull();
    fireEvent.click(screen.getByTestId('option-bob'));
    expect(actions.guard).toHaveBeenCalledWith('bob');
  });
});

describe('Mayor phone', () => {
  const mayor = (revealed: boolean, canReveal: boolean) => priv('mayor', { mayor: { revealed, canReveal } });
  it('reveals only after a second tap', () => {
    const actions = fakeActions();
    render(<PlayerGame pub={pub({ phase: 'discussion' })} priv={mayor(false, true)} actions={actions} {...props} />);
    fireEvent.click(screen.getByTestId('mayor-reveal'));
    expect(actions.revealMayor).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('mayor-reveal'));
    expect(actions.revealMayor).toHaveBeenCalledTimes(1);
  });
  it('shows no button at night or once revealed', () => {
    const { unmount } = render(<PlayerGame pub={pub({ phase: 'mafia' })} priv={mayor(false, false)} actions={fakeActions()} {...props} />);
    expect(screen.queryByTestId('mayor-reveal')).toBeNull();
    unmount();
    render(<PlayerGame pub={pub({ phase: 'discussion' })} priv={mayor(true, false)} actions={fakeActions()} {...props} />);
    expect(screen.queryByTestId('mayor-reveal')).toBeNull();
    expect(screen.getByTestId('mayor-revealed')).toBeTruthy();
  });
  it('other roles never see the reveal button', () => {
    render(<PlayerGame pub={pub({ phase: 'discussion' })} priv={priv('civilian')} actions={fakeActions()} {...props} />);
    expect(screen.queryByTestId('mayor-reveal')).toBeNull();
  });
});

describe('game over', () => {
  it('names the Jester as the winner', () => {
    const summary = { players: [{ id: 'ann', name: 'Ann', role: 'jester' as const, team: 'neutral' as const, alive: false }], history: [] };
    render(<GameOverScreen pub={pub({ phase: 'gameOver', winner: 'jester', summary })} selfId="ann" />);
    expect(screen.getByTestId('winner').textContent).toBe('The Jester wins');
  });
});
