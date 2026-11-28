import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getRole } from '@tln/shared';
import { MyRoleButton } from './MyRoleButton';
import { RoleReveal } from './RoleReveal';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());
const tick = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

describe('RoleReveal', () => {
  it('runs the cinematic sequence and only then shows the role card', () => {
    render(<RoleReveal role={getRole('detective')} />);
    expect(screen.getByText(/THE TOWN HAS FALLEN ASLEEP/i)).toBeTruthy();
    expect(screen.queryByTestId('role-card')).toBeNull();
    tick(2600);
    expect(screen.queryByText(/THE TOWN HAS FALLEN ASLEEP/i)).toBeNull(); // fade to black
    tick(1200);
    expect(screen.getByText(/YOUR ROLE IS/i)).toBeTruthy();
    expect(screen.queryByTestId('role-card')).toBeNull();
    tick(2200);
    const card = screen.getByTestId('role-card');
    expect(card.getAttribute('data-role')).toBe('detective');
    expect(card.textContent).toContain('Detective');
    expect(card.textContent).toContain(getRole('detective').objective);
    expect(card.textContent).toContain(getRole('detective').ability);
    expect(card.textContent).toContain(getRole('detective').instructions);
  });

  it('removes the role from the DOM when tapped (privacy), leaving a neutral screen', () => {
    render(<RoleReveal role={getRole('mafia')} />);
    tick(6500);
    fireEvent.click(screen.getByTestId('role-card'));
    expect(screen.queryByTestId('role-card')).toBeNull();
    expect(document.body.textContent).not.toMatch(/Mafia/);
    expect(screen.getByTestId('role-hidden')).toBeTruthy();
  });

  it('has a distinct design per role', () => {
    const themes = (['mafia', 'detective', 'doctor', 'civilian'] as const).map((id) => {
      const { unmount } = render(<RoleReveal role={getRole(id)} />);
      tick(6500);
      const cls = screen.getByTestId('role-card').className;
      unmount();
      return cls;
    });
    expect(new Set(themes).size).toBe(4);
  });
});

describe('MyRoleButton casebook', () => {
  const entries = [
    { night: 1, targetId: 'bob', targetName: 'Bob', kind: 'verdict' as const, text: 'MAFIA' },
    { night: 2, targetId: 'cy', targetName: 'Cy', kind: 'verdict' as const, text: 'NOT MAFIA' },
  ];
  it('Detective sees every past result behind My role; hidden until tapped', () => {
    render(<MyRoleButton role={getRole('detective')} casebook={entries} />);
    expect(screen.queryByTestId('casebook')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /my role/i }));
    const rows = screen.getAllByTestId('casebook-entry').map((r) => r.textContent);
    expect(rows[0]).toContain('Night 1');
    expect(rows[0]).toContain('MAFIA');
    expect(rows[1]).toContain('Night 2');
    expect(rows[1]).toContain('Cy');
  });
  it('shows an empty state, and other roles get no casebook', () => {
    const { unmount } = render(<MyRoleButton role={getRole('detective')} casebook={[]} />);
    fireEvent.click(screen.getByRole('button', { name: /my role/i }));
    expect(screen.getByTestId('casebook-empty')).toBeTruthy();
    unmount();
    render(<MyRoleButton role={getRole('doctor')} />);
    fireEvent.click(screen.getByRole('button', { name: /my role/i }));
    expect(screen.queryByTestId('casebook')).toBeNull();
  });
});

describe('MyRoleButton', () => {
  it('hides the role by default, reveals on tap, hides on tap and after a timeout', () => {
    render(<MyRoleButton role={getRole('doctor')} />);
    expect(screen.queryByTestId('role-card')).toBeNull();
    expect(document.body.textContent).not.toMatch(/Doctor/);
    fireEvent.click(screen.getByRole('button', { name: /my role/i }));
    expect(screen.getByTestId('role-card').textContent).toContain('Doctor');
    fireEvent.click(screen.getByTestId('role-card'));
    expect(screen.queryByTestId('role-card')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /my role/i }));
    tick(9000);
    expect(screen.queryByTestId('role-card')).toBeNull();
  });
});
