import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { GhostPrivate } from '@tln/shared';
import { DeadScreen } from '../DeadScreen';
import { fakeActions, players, priv, pub } from '../testkit';

const ghost = (over: Partial<GhostPrivate> = {}): GhostPrivate => ({
  roles: [
    { playerId: 'ann', roleId: 'civilian', roleName: 'Civilian', team: 'town' },
    { playerId: 'bob', roleId: 'mafia', roleName: 'Mafia', team: 'mafia' },
    { playerId: 'cy', roleId: 'doctor', roleName: 'Doctor', team: 'town' },
    { playerId: 'dee', roleId: 'detective', roleName: 'Detective', team: 'town' },
    { playerId: 'eve', roleId: 'civilian', roleName: 'Civilian', team: 'town' },
  ],
  chat: [],
  casebook: [],
  tonight: null,
  ...over,
});
const night = (): GhostPrivate['tonight'] => ({
  mafia: { picks: [{ playerId: 'bob', targetId: 'cy', confirmed: true }], lockedTargetId: 'cy', chat: [{ seq: 1, playerId: 'bob', name: 'Bob', text: 'the doctor', at: 1 }] },
  protectingId: 'eve',
  guardingId: null,
  investigation: { targetId: 'bob', targetName: 'Bob', kind: 'verdict', text: 'MAFIA' },
});

const view = (g: GhostPrivate, actions = fakeActions(), phase: 'discussion' | 'mafia' = 'discussion') =>
  render(<DeadScreen pub={pub({ phase, players: players(['ann']) })} priv={priv('civilian', { alive: false, ghost: g })} actions={actions} />);

describe('ghost screen', () => {
  it('shows the other-side heading, the no-hints reminder, the phase timer', () => {
    view(ghost());
    expect(screen.getByText('From the other side')).toBeInTheDocument();
    expect(screen.getByText(/The living can't hear you — no hints out loud/)).toBeInTheDocument();
    expect(screen.getByTestId('countdown')).toBeInTheDocument();
  });

  it("lists everyone's role in a who's who", () => {
    view(ghost());
    const list = screen.getByTestId('whos-who');
    expect(within(list).getByText('Bob').closest('li')!.textContent).toContain('Mafia');
    expect(within(list).getByText('Cy').closest('li')!.textContent).toContain('Doctor');
    expect(within(list).getByText('Ann').closest('li')!.textContent).toMatch(/dead/i);
  });

  it('shows the live night only when the server sends it', () => {
    view(ghost());
    expect(screen.queryByTestId('tonight')).toBeNull();
  });

  it('shows the Mafia target, the Doctor, the Detective and the Mafia chat during the night', () => {
    view(ghost({ tonight: night() }), fakeActions(), 'mafia');
    const t = screen.getByTestId('tonight').textContent!;
    expect(t).toContain('Bob'); // picked by
    expect(t).toMatch(/Cy/);
    expect(t).toMatch(/agreed/i);
    expect(t).toMatch(/Eve/); // protected
    expect(t).toContain('MAFIA');
    expect(t).toContain('the doctor');
    expect(screen.getAllByRole('textbox')).toHaveLength(1);
  });

  it('renders the ghost chat and sends through the ghost action only', () => {
    const actions = fakeActions();
    view(ghost({ chat: [{ seq: 1, playerId: 'cy', name: 'Cy', text: 'boo', at: 1 }] }), actions);
    expect(screen.getByTestId('ghost-chat').textContent).toContain('boo');
    fireEvent.change(screen.getByTestId('ghost-input'), { target: { value: '  hello  ' } });
    fireEvent.click(screen.getByTestId('ghost-send'));
    expect(actions.ghostChat).toHaveBeenCalledWith('hello');
    expect(actions.chat).not.toHaveBeenCalled();
    expect(screen.getByTestId('ghost-input')).toHaveValue('');
  });

  it('does not send empty messages', () => {
    const actions = fakeActions();
    view(ghost(), actions);
    fireEvent.click(screen.getByTestId('ghost-send'));
    expect(actions.ghostChat).not.toHaveBeenCalled();
  });
});
