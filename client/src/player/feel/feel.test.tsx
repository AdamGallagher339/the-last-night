import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RoleId } from '@tln/shared';
import { PlayerGame } from '../PlayerGame';
import { fakeActions, priv, pub } from '../testkit';

const vibrate = vi.fn(() => true);
const release = vi.fn(() => Promise.resolve());
const request = vi.fn(() => Promise.resolve({ release, released: false, addEventListener: () => undefined }));

const nav = navigator as unknown as Record<string, unknown>;
const props = { actions: fakeActions(), error: null, dismissError: () => undefined };
type Phase = ReturnType<typeof pub>['phase'];

const idle: Record<RoleId, Partial<ReturnType<typeof priv>>> = {
  civilian: {},
  mafia: { teammates: [], mafia: { chat: [], picks: [], lockedTargetId: null, options: [], canAct: false } },
  doctor: { doctor: { protectingId: null, options: [], canAct: false } },
  detective: { detective: { casebook: [], result: null, options: [], canAct: false } },
  bodyguard: { bodyguard: { guardingId: null, options: [], canAct: false } },
  mayor: { mayor: { revealed: false, canReveal: false } },
  jester: {},
};

beforeEach(() => {
  vibrate.mockClear();
  request.mockClear();
  release.mockClear();
  nav.vibrate = vibrate;
  nav.wakeLock = { request };
  localStorage.clear();
});
afterEach(() => {
  delete nav.vibrate;
  delete nav.wakeLock;
  vi.useRealTimers();
});

const game = (role: RoleId, phase: Phase, over: Partial<ReturnType<typeof priv>> = {}) => (
  <PlayerGame pub={pub({ phase })} priv={priv(role, { ...idle[role], ...over })} {...props} />
);

describe('phase vibration', () => {
  it('buzzes the same pattern on every role at the same phase change, and not on first mount', () => {
    const patterns: unknown[] = [];
    for (const role of ['civilian', 'doctor', 'detective', 'mafia'] as RoleId[]) {
      vibrate.mockClear();
      const { rerender, unmount } = render(game(role, 'nightfall'));
      expect(vibrate).not.toHaveBeenCalled();
      rerender(game(role, 'mafia'));
      expect(vibrate).toHaveBeenCalledTimes(1);
      patterns.push(vibrate.mock.calls[0]);
      unmount();
    }
    expect(new Set(patterns.map((p) => JSON.stringify(p))).size).toBe(1);
  });

  it('buzzes at every play phase but not for the same phase twice', () => {
    const { rerender } = render(game('civilian', 'nightfall'));
    for (const phase of ['mafia', 'doctor', 'detective', 'morning', 'discussion', 'voting', 'elimination'] as const) rerender(game('civilian', phase));
    expect(vibrate).toHaveBeenCalledTimes(7);
    rerender(game('civilian', 'elimination'));
    expect(vibrate).toHaveBeenCalledTimes(7);
  });

  it('does not buzz the dead', () => {
    const { rerender } = render(game('civilian', 'nightfall', { alive: false }));
    rerender(game('civilian', 'mafia', { alive: false }));
    expect(vibrate).not.toHaveBeenCalled();
  });

  it('stays quiet when switched off, and remembers the choice', () => {
    const { rerender, unmount } = render(game('civilian', 'nightfall'));
    fireEvent.click(screen.getByLabelText(/vibrate on phase changes/i));
    rerender(game('civilian', 'mafia'));
    expect(vibrate).not.toHaveBeenCalled();
    unmount();
    render(game('civilian', 'nightfall'));
    expect((screen.getByLabelText(/vibrate on phase changes/i) as HTMLInputElement).checked).toBe(false);
  });

  it('is silent and shows no toggle when vibration is unsupported', () => {
    delete nav.vibrate;
    const { rerender } = render(game('civilian', 'nightfall'));
    expect(() => rerender(game('civilian', 'mafia'))).not.toThrow();
    expect(screen.queryByLabelText(/vibrate on phase changes/i)).toBeNull();
  });

  it('survives a localStorage that throws', () => {
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const { rerender } = render(game('civilian', 'nightfall'));
    rerender(game('civilian', 'mafia'));
    expect(vibrate).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });
});

describe('screen wake lock', () => {
  it('is held during a game, re-acquired when the tab returns, and released at game over', async () => {
    const { rerender, unmount } = render(game('civilian', 'discussion'));
    await act(async () => {});
    expect(request).toHaveBeenCalledWith('screen');
    expect(request).toHaveBeenCalledTimes(1);
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(request).toHaveBeenCalledTimes(2);
    rerender(game('civilian', 'gameOver'));
    await act(async () => {});
    expect(release).toHaveBeenCalled();
    unmount();
  });

  it('is released when the game screen goes away', async () => {
    const { unmount } = render(game('civilian', 'discussion'));
    await act(async () => {});
    unmount();
    await act(async () => {});
    expect(release).toHaveBeenCalled();
  });

  it('shows nothing and does not throw when unsupported', () => {
    delete nav.wakeLock;
    expect(() => render(game('civilian', 'discussion'))).not.toThrow();
  });
});

describe('turn cue', () => {
  const acting: Record<'mafia' | 'doctor' | 'detective', { phase: Phase; over: Partial<ReturnType<typeof priv>> }> = {
    mafia: { phase: 'mafia', over: { teammates: [], mafia: { chat: [], picks: [], lockedTargetId: null, options: ['bob'], canAct: true } } },
    doctor: { phase: 'doctor', over: { doctor: { protectingId: null, options: ['bob'], canAct: true } } },
    detective: { phase: 'detective', over: { detective: { casebook: [], result: null, options: ['bob'], canAct: true } } },
  };
  it.each(['mafia', 'doctor', 'detective'] as const)('shows "Your turn" on the acting %s', (role) => {
    render(game(role, acting[role].phase, acting[role].over));
    expect(screen.getByTestId('turn-cue')).toHaveTextContent('Your turn');
  });
  it('shows nothing on the sleep screen, for any role', () => {
    for (const role of ['civilian', 'doctor', 'detective', 'mafia'] as RoleId[]) {
      const { unmount } = render(game(role, 'mafia'));
      expect(screen.queryByTestId('turn-cue')).toBeNull();
      expect(screen.getByTestId('sleep-screen')).toBeTruthy();
      unmount();
    }
  });
  it('is not shown once the Detective is only reading a result', () => {
    const result = { targetId: 'bob', targetName: 'Bob', kind: 'clue' as const, text: 'x' };
    render(game('detective', 'detective', { detective: { casebook: [], result, options: [], canAct: false } }));
    expect(screen.queryByTestId('turn-cue')).toBeNull();
  });
});

describe('confirm toasts', () => {
  it('confirms a protection on that phone and clears when an error arrives', () => {
    const actions = fakeActions();
    const doctor = { doctor: { protectingId: null, options: ['bob'], canAct: true } };
    const view = (error: { code: string; message: string } | null) => (
      <PlayerGame pub={pub({ phase: 'doctor' })} priv={priv('doctor', doctor)} actions={actions} error={error as never} dismissError={() => undefined} />
    );
    const { rerender } = render(view(null));
    expect(screen.queryByTestId('action-toast')).toBeNull();
    fireEvent.click(screen.getByTestId('option-bob'));
    expect(actions.protect).toHaveBeenCalledWith('bob');
    expect(screen.getByTestId('action-toast')).toHaveTextContent('Protection set');
    rerender(view({ code: 'bad-target', message: 'No.' }));
    expect(screen.queryByTestId('action-toast')).toBeNull();
  });

  it('confirms a cast vote', () => {
    const actions = fakeActions();
    const vote = { round: 'main' as const, options: ['bob'], myVote: null, canVote: true };
    const voting = { round: 'main' as const, candidates: ['bob'], voted: [] };
    render(<PlayerGame pub={pub({ phase: 'voting', voting })} priv={priv('civilian', { vote })} actions={actions} error={null} dismissError={() => undefined} />);
    fireEvent.click(screen.getByTestId('option-bob'));
    fireEvent.click(screen.getByTestId('vote-confirm'));
    expect(actions.vote).toHaveBeenCalledWith('bob');
    expect(screen.getByTestId('action-toast')).toHaveTextContent('Vote cast');
  });
});

describe('hold to peek', () => {
  const open = () => render(game('civilian', 'discussion'));
  it('still opens on tap and stays open', () => {
    open();
    const btn = screen.getByRole('button', { name: /my role/i });
    fireEvent.pointerDown(btn);
    fireEvent.pointerUp(btn);
    fireEvent.click(btn);
    expect(screen.getByTestId('role-card')).toBeTruthy();
  });
  it('peeks while held and hides on release', () => {
    vi.useFakeTimers();
    open();
    const btn = screen.getByRole('button', { name: /my role/i });
    fireEvent.pointerDown(btn);
    act(() => void vi.advanceTimersByTime(500));
    expect(screen.getByTestId('role-card')).toBeTruthy();
    fireEvent.pointerUp(btn);
    fireEvent.click(btn);
    expect(screen.queryByTestId('role-card')).toBeNull();
  });
});
