import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from './ErrorBoundary';

function Boom(): never {
  throw new Error('render failed');
}

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  sessionStorage.clear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('ErrorBoundary', () => {
  it('renders children when nothing is wrong', () => {
    render(
      <ErrorBoundary reload={() => undefined}>
        <p>fine</p>
      </ErrorBoundary>,
    );
    expect(screen.getByText('fine')).toBeInTheDocument();
  });
  it('shows the in-theme recovery screen and reloads once automatically', () => {
    vi.useFakeTimers();
    const reload = vi.fn();
    render(
      <ErrorBoundary reload={reload} delayMs={500}>
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByTestId('error-boundary')).toHaveTextContent('Something went wrong');
    expect(reload).not.toHaveBeenCalled();
    vi.advanceTimersByTime(600);
    expect(reload).toHaveBeenCalledTimes(1);
  });
  it('does not reload in a loop: a second crash right after a reload waits for the user', () => {
    vi.useFakeTimers();
    const reload = vi.fn();
    const ui = (
      <ErrorBoundary reload={reload} delayMs={500}>
        <Boom />
      </ErrorBoundary>
    );
    const first = render(ui);
    vi.advanceTimersByTime(600);
    expect(reload).toHaveBeenCalledTimes(1);
    first.unmount();
    render(ui);
    vi.advanceTimersByTime(5_000);
    expect(reload).toHaveBeenCalledTimes(1);
    screen.getByTestId('error-reload').click();
    expect(reload).toHaveBeenCalledTimes(2);
  });
});
