import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, getRole, type GameSettings } from '@tln/shared';
import { RoleReveal } from './RoleReveal';
import { spoken, timerLines } from './timers';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());
const tick = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const custom: GameSettings = { familySeconds: 45, nightSeconds: 20, discussionSeconds: 150, voteSeconds: 60, familySize: 'auto', bodyguard: false, mayor: false, jester: false };

describe('timer wording', () => {
  it('speaks seconds and minutes', () => {
    expect([spoken(45), spoken(60), spoken(180), spoken(150), spoken(1)]).toEqual(['45 seconds', '1 minute', '3 minutes', '2 minutes 30 seconds', '1 second']);
  });
  it('each role hears only its own night turn', () => {
    expect(timerLines('mafia', custom)[0]).toBe('You have 45 seconds each night.');
    expect(timerLines('doctor', custom)[0]).toBe('You have 20 seconds each night.');
    expect(timerLines('detective', custom)[0]).toBe('You have 20 seconds each night.');
    expect(timerLines('civilian', custom)).toHaveLength(1);
    expect(timerLines('civilian', custom)[0]).toBe('Discussion lasts 2 minutes 30 seconds; each vote 1 minute.');
  });
});

describe('role reveal shows the timers', () => {
  it('under the role card, and not once the card is hidden', () => {
    render(<RoleReveal role={getRole('mafia')} settings={custom} />);
    tick(6500);
    expect(screen.getByTestId('timer-note').textContent).toContain('You have 45 seconds each night.');
    fireEvent.click(screen.getByTestId('role-card'));
    expect(screen.queryByTestId('timer-note')).toBeNull();
  });
  it('works with the defaults', () => {
    render(<RoleReveal role={getRole('doctor')} settings={DEFAULT_SETTINGS} />);
    tick(6500);
    expect(screen.getByTestId('timer-note').textContent).toContain('You have 30 seconds each night.');
  });
});
