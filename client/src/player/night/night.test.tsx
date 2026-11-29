import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { MafiaPrivate } from '@tln/shared';
import { PlayerGame } from '../PlayerGame';
import { fakeActions, players, priv, pub } from '../testkit';
import { DetectivePanel } from './DetectivePanel';
import { DoctorPanel } from './DoctorPanel';
import { MafiaPanel } from './MafiaPanel';

const endsAt = Date.now() + 25_000;

describe('MafiaPanel', () => {
  const mafia: MafiaPrivate = {
    chat: [{ seq: 1, playerId: 'bob', name: 'Bob', text: 'Go for Cy', at: 1 }],
    picks: [
      { playerId: 'ann', targetId: null, confirmed: false },
      { playerId: 'bob', targetId: 'cy', confirmed: true },
    ],
    lockedTargetId: null,
    options: ['cy', 'dee'],
    canAct: true,
  };
  const teammates = [{ id: 'bob', name: 'Bob', alive: true }];
  const setup = (m = mafia) => {
    const actions = fakeActions();
    render(<MafiaPanel mafia={m} teammates={teammates} players={players()} selfId="ann" endsAt={endsAt} actions={actions} />);
    return actions;
  };

  it('lists teammates, chat, options and each teammate pick with confirmed state', () => {
    setup();
    expect(screen.getByTestId('mafia-team').textContent).toContain('Bob');
    expect(screen.getByTestId('mafia-chat').textContent).toContain('Go for Cy');
    expect(screen.getByTestId('option-cy').textContent).toContain('Bob'); // Bob picked Cy
    expect(screen.getByTestId('option-cy').textContent).toMatch(/confirmed/i);
    expect(screen.queryByTestId('option-ann')).toBeNull(); // only server-provided options
    expect(screen.getByTestId('countdown')).toBeTruthy();
  });

  it('picks, confirms (only after a pick) and sends chat', () => {
    const actions = setup();
    expect((screen.getByTestId('confirm') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByTestId('option-dee'));
    expect(actions.pick).toHaveBeenCalledWith('dee');
  });

  it('confirm is enabled once I have a pick and sends mafia:confirm', () => {
    const actions = setup({ ...mafia, picks: [{ playerId: 'ann', targetId: 'dee', confirmed: false }] });
    fireEvent.click(screen.getByTestId('confirm'));
    expect(actions.confirm).toHaveBeenCalled();
  });

  it('shows a locked state once my pick is confirmed, and when the kill is locked', () => {
    setup({ ...mafia, picks: [{ playerId: 'ann', targetId: 'dee', confirmed: true }], lockedTargetId: 'dee' });
    expect(screen.getByTestId('locked').textContent).toContain('Dee');
    expect(screen.queryByTestId('confirm')).toBeNull();
  });

  it('sends chat and clears the input', () => {
    const actions = setup();
    const input = screen.getByTestId('chat-input') as HTMLInputElement;
    fireEvent.change(input, { target: { value: ' Quiet now ' } });
    fireEvent.submit(input.closest('form')!);
    expect(actions.chat).toHaveBeenCalledWith('Quiet now');
    expect(input.value).toBe('');
  });
});

describe('DoctorPanel', () => {
  const doctor = (protectingId: string | null) => ({ protectingId, options: ['ann', 'bob', 'cy'], canAct: true });
  it('protects immediately on tap (self allowed) and confirms privately', () => {
    const actions = fakeActions();
    const { rerender } = render(<DoctorPanel doctor={doctor(null)} players={players()} selfId="ann" endsAt={endsAt} actions={actions} />);
    fireEvent.click(screen.getByTestId('option-ann'));
    expect(actions.protect).toHaveBeenCalledWith('ann');
    rerender(<DoctorPanel doctor={doctor('bob')} players={players()} selfId="ann" endsAt={endsAt} actions={actions} />);
    expect(screen.getByTestId('protecting').textContent).toContain('You will watch over Bob tonight.');
    fireEvent.click(screen.getByTestId('option-cy')); // changeable
    expect(actions.protect).toHaveBeenLastCalledWith('cy');
  });
});

describe('DetectivePanel', () => {
  it('selects, then investigates on confirm', () => {
    const actions = fakeActions();
    render(<DetectivePanel detective={{ casebook: [], result: null, options: ['bob', 'cy'], canAct: true }} players={players()} endsAt={endsAt} actions={actions} />);
    expect((screen.getByTestId('investigate') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByTestId('option-bob'));
    fireEvent.click(screen.getByTestId('investigate'));
    expect(actions.investigate).toHaveBeenCalledWith('bob');
  });
  it('shows the result on a noir card', () => {
    render(
      <DetectivePanel
        detective={{ casebook: [], result: { targetId: 'bob', targetName: 'Bob', kind: 'clue', text: 'Bob was seen near the docks.' }, options: [], canAct: false }}
        players={players()}
        endsAt={endsAt}
        actions={fakeActions()}
      />,
    );
    expect(screen.getByTestId('detective-result').textContent).toContain('Bob was seen near the docks.');
    expect(screen.queryByTestId('investigate')).toBeNull();
  });
});

describe('night privacy', () => {
  it('a civilian, an idle doctor and an idle detective see byte-identical sleep screens during the Mafia phase', () => {
    const night = pub({ phase: 'mafia' });
    const html = (p: ReturnType<typeof priv>) => {
      const { container, unmount } = render(<PlayerGame pub={night} priv={p} actions={fakeActions()} error={null} dismissError={() => {}} />);
      const out = container.innerHTML;
      unmount();
      return out;
    };
    const mafia = html(priv('mafia', { teammates: [], mafia: { chat: [], picks: [], lockedTargetId: null, options: [], canAct: false } }));
    const civilian = html(priv('civilian'));
    const doctor = html(priv('doctor', { doctor: { protectingId: null, options: [], canAct: false } }));
    const detective = html(priv('detective', { detective: { casebook: [], result: null, options: [], canAct: false } }));
    expect(civilian).toContain('sleep-screen');
    expect(doctor).toBe(civilian);
    expect(detective).toBe(civilian);
    expect(mafia).toBe(civilian); // a Mafia member whose turn it is not (e.g. during the Doctor phase) looks the same too
    expect(civilian).not.toMatch(/mafia|doctor|detective|civilian/i);
  });
});
