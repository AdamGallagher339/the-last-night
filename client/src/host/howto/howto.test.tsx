import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS } from '@tln/shared';
import { AttractLoop } from './AttractLoop';
import { HowToOverlay } from './HowToOverlay';
import { buildHowTo } from '@tln/shared';

const view = (over = {}) => ({ settings: DEFAULT_SETTINGS, difficulty: 'normal' as const, locked: false, ...over });
const tick = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('AttractLoop', () => {
  it('stays quiet until the host has been idle, then cycles the cards', () => {
    render(<AttractLoop view={view()} paused={false} idleMs={1000} cardMs={500} />);
    expect(screen.queryByTestId('howto-loop')).not.toBeInTheDocument();
    tick(1000);
    expect(screen.getByTestId('howto-card')).toHaveAttribute('data-card', 'roles');
    tick(500);
    expect(screen.getByTestId('howto-card')).toHaveAttribute('data-card', 'night');
  });

  it('any interaction hides it and restarts the idle clock', () => {
    render(<AttractLoop view={view()} paused={false} idleMs={1000} cardMs={500} />);
    tick(1000);
    fireEvent.pointerMove(window);
    expect(screen.queryByTestId('howto-loop')).not.toBeInTheDocument();
    tick(999);
    expect(screen.queryByTestId('howto-loop')).not.toBeInTheDocument();
    tick(1);
    expect(screen.getByTestId('howto-loop')).toBeInTheDocument();
  });

  it('pauses while settings are open and never renders once the room is locked', () => {
    const { rerender } = render(<AttractLoop view={view()} paused={false} idleMs={1000} />);
    tick(1000);
    rerender(<AttractLoop view={view()} paused idleMs={1000} />);
    expect(screen.queryByTestId('howto-loop')).not.toBeInTheDocument();
    rerender(<AttractLoop view={view({ locked: true })} paused={false} idleMs={1000} />);
    tick(5000);
    expect(screen.queryByTestId('howto-loop')).not.toBeInTheDocument();
  });

  it('shows cards for the toggled roles and the current timers', () => {
    const settings = { ...DEFAULT_SETTINGS, mayor: true, discussionSeconds: 300 };
    render(<AttractLoop view={view({ settings })} paused={false} idleMs={10} cardMs={100} />);
    tick(10);
    const seen = new Set<string>();
    for (let n = 0; n < buildHowTo(settings, 'normal').length; n++) {
      seen.add(screen.getByTestId('howto-card').getAttribute('data-card')!);
      tick(100);
    }
    expect(seen).toContain('role-mayor');
    expect(seen).toContain('timers');
  });

  it('without motion the card is not animated', () => {
    window.matchMedia = ((q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })) as never;
    render(<AttractLoop view={view()} paused={false} idleMs={10} />);
    tick(10);
    expect(screen.getByTestId('howto-loop').className).not.toMatch(/howto-in/);
  });
});

describe('HowToOverlay', () => {
  const cards = buildHowTo(DEFAULT_SETTINGS, 'normal');
  it('pages with the arrows and closes on Esc or a backdrop click', () => {
    const onClose = vi.fn();
    render(<HowToOverlay cards={cards} onClose={onClose} />);
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByTestId('howto-card')).toHaveAttribute('data-card', 'night');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTestId('howto-overlay'));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
