import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Phase } from '@tln/shared';
import { fixture, players } from '../testing/fixtures';
import { AdminMenu, type AdminActions } from './AdminMenu';

const actions = (): AdminActions => ({
  pause: vi.fn(),
  resume: vi.fn(),
  restartPhase: vi.fn(),
  skipCinematic: vi.fn(),
  advancePhase: vi.fn(),
  cancelAction: vi.fn(),
  endGame: vi.fn(),
  restartGame: vi.fn(),
  removePlayer: vi.fn(),
});
const open = () => fireEvent.click(screen.getByTestId('admin-toggle'));

function setup(phase: Phase = 'discussion', extra = {}, a = actions()) {
  render(<AdminMenu view={fixture(phase, 0, extra)} actions={a} error={null} />);
  return a;
}

describe('AdminMenu', () => {
  it('is closed by default; the icon, the A key and Esc open and close it, and the panel shows the shortcut hint', () => {
    setup();
    expect(screen.queryByTestId('admin-menu')).not.toBeInTheDocument();
    open();
    expect(screen.getByTestId('admin-menu')).toBeInTheDocument();
    expect(screen.getByTestId('admin-hint')).toHaveTextContent(/A/);
    expect(screen.getByTestId('admin-hint')).toHaveTextContent(/Esc/);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('admin-menu')).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'a' });
    expect(screen.getByTestId('admin-menu')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'A' });
    expect(screen.queryByTestId('admin-menu')).not.toBeInTheDocument();
  });

  it('ignores the A key while typing in a field or with a modifier', () => {
    setup();
    render(<input data-testid="field" />);
    fireEvent.keyDown(screen.getByTestId('field'), { key: 'a' });
    fireEvent.keyDown(window, { key: 'a', ctrlKey: true });
    expect(screen.queryByTestId('admin-menu')).not.toBeInTheDocument();
  });

  it('pause and resume are one toggle that follows the public paused flag', () => {
    const a = setup();
    open();
    fireEvent.click(screen.getByTestId('admin-pause'));
    expect(a.pause).toHaveBeenCalledOnce();
  });
  it('shows Resume while paused', () => {
    const a = setup('voting', { paused: true, pausedAt: 1 });
    open();
    expect(screen.queryByTestId('admin-pause')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('admin-resume'));
    expect(a.resume).toHaveBeenCalledOnce();
  });

  it('restart phase, advance fire at once; skip and cancel are enabled only where they apply', () => {
    const a = setup('discussion');
    open();
    expect(screen.getByTestId('admin-skip')).toBeDisabled();
    expect(screen.getByTestId('admin-cancel')).toBeDisabled();
    fireEvent.click(screen.getByTestId('admin-restart-phase'));
    expect(a.restartPhase).toHaveBeenCalledOnce();
    expect(screen.queryByTestId('admin-menu')).not.toBeInTheDocument(); // closes so the TV is clear
    open();
    fireEvent.click(screen.getByTestId('admin-advance'));
    expect(a.advancePhase).toHaveBeenCalledOnce();
  });
  it.each(['intro', 'nightfall', 'morning', 'elimination', 'gameOver'] as const)('skip works in %s', (phase) => {
    const a = setup(phase);
    open();
    fireEvent.click(screen.getByTestId('admin-skip'));
    expect(a.skipCinematic).toHaveBeenCalledOnce();
  });
  it.each(['mafia', 'doctor', 'detective'] as const)('cancel works in %s with the same label', (phase) => {
    const a = setup(phase);
    open();
    expect(screen.getByTestId('admin-cancel')).toHaveTextContent('Cancel waiting action');
    fireEvent.click(screen.getByTestId('admin-cancel'));
    expect(a.cancelAction).toHaveBeenCalledOnce();
  });

  it('end game and restart game need a confirmation; "keep playing" backs out', () => {
    const a = setup();
    open();
    fireEvent.click(screen.getByTestId('admin-end'));
    expect(a.endGame).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('admin-cancel-confirm'));
    expect(a.endGame).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('admin-end'));
    fireEvent.click(screen.getByTestId('admin-confirm'));
    expect(a.endGame).toHaveBeenCalledOnce();

    open();
    fireEvent.click(screen.getByTestId('admin-restart-game'));
    expect(a.restartGame).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('admin-confirm'));
    expect(a.restartGame).toHaveBeenCalledOnce();
  });

  it('lists disconnected guests for removal, behind a confirmation, and never mentions roles', () => {
    const list = players().map((p) => (p.id === 'clara' ? { ...p, connected: false } : p));
    const a = actions();
    render(<AdminMenu view={fixture('discussion', 0, { players: list })} actions={a} error={null} />);
    open();
    const menu = screen.getByTestId('admin-menu');
    expect(within(menu).getByTestId('admin-disconnected')).toHaveTextContent('Clara');
    expect(within(menu).queryByText('Bertie')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('admin-remove-clara'));
    expect(a.removePlayer).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('admin-confirm'));
    expect(a.removePlayer).toHaveBeenCalledWith('clara');
    expect(screen.getByTestId('admin-menu').textContent).not.toMatch(/mafia|doctor|detective|civilian|role/i);
  });
  it('says when everyone is here, and shows a server error', () => {
    const a = actions();
    render(<AdminMenu view={fixture('discussion')} actions={a} error="That did not work." />);
    open();
    expect(screen.getByTestId('admin-disconnected')).toHaveTextContent(/everyone is here/i);
    expect(screen.getByRole('alert')).toHaveTextContent('That did not work.');
  });
  it('closes after an action and forgets a half-finished confirmation', () => {
    setup();
    open();
    fireEvent.click(screen.getByTestId('admin-end'));
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('admin-confirm')).not.toBeInTheDocument();
  });
});
