import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, type LobbyPublicView } from '@tln/shared';
import { SettingsSummary } from './SettingsSummary';

const view = (over: Partial<LobbyPublicView> = {}): LobbyPublicView => ({
  code: 'ABCDEF',
  joinUrl: 'http://x/join/ABCDEF',
  players: [],
  count: 8,
  min: 5,
  max: 20,
  difficulty: 'normal',
  settings: DEFAULT_SETTINGS,
  scoreboard: { games: 0, rows: [], highlights: [] },
  locked: false,
  ...over,
});
const open = (v: LobbyPublicView, onChange = vi.fn()) => {
  render(<SettingsSummary view={v} onChange={onChange} />);
  fireEvent.click(screen.getByTestId('settings-open'));
  return onChange;
};

describe('extra role toggles', () => {
  it('are all off by default, with a short rule each, and flip through onChange', () => {
    const onChange = open(view());
    for (const r of ['bodyguard', 'mayor', 'jester']) expect(screen.getByTestId(`toggle-${r}`).getAttribute('aria-checked')).toBe('false');
    const text = screen.getByTestId('role-toggles').textContent!;
    expect(text).toMatch(/dies in their place/);
    expect(text).toMatch(/vote then counts double/);
    expect(text).toMatch(/Wins alone/);
    fireEvent.click(screen.getByTestId('toggle-mayor'));
    expect(onChange).toHaveBeenCalledWith({ mayor: true });
    expect(screen.queryByTestId('settings-roles-fit')).toBeNull();
  });
  it('warns when the table is too small', () => {
    open(view({ settings: { ...DEFAULT_SETTINGS, bodyguard: true, mayor: true, jester: true }, count: 5 }));
    expect(screen.getByTestId('settings-roles-fit').textContent).toMatch(/special roles/i);
    expect(screen.getByTestId('toggle-jester').getAttribute('aria-checked')).toBe('true');
  });
  it('names the enabled roles in the summary and nothing when all are off', () => {
    const { unmount } = render(<SettingsSummary view={view()} onChange={vi.fn()} />);
    expect(screen.queryByTestId('settings-extras')).toBeNull();
    unmount();
    render(<SettingsSummary view={view({ settings: { ...DEFAULT_SETTINGS, bodyguard: true, jester: true } })} onChange={vi.fn()} />);
    expect(screen.getByTestId('settings-extras').textContent).toContain('Bodyguard, Jester');
  });
  it('are disabled once the lobby is locked', () => {
    render(<SettingsSummary view={view({ locked: true })} onChange={vi.fn()} />);
    expect((screen.getByTestId('settings-open') as HTMLButtonElement).disabled).toBe(true);
  });
  it('presets send timers only, so they never switch a role off', () => {
    const onChange = open(view({ settings: { ...DEFAULT_SETTINGS, mayor: true } }));
    fireEvent.click(screen.getByTestId('preset-quick-game'));
    const patch = onChange.mock.calls[0]![0] as Record<string, unknown>;
    expect(patch).not.toHaveProperty('mayor');
    expect(patch).toHaveProperty('familySeconds', 40);
  });
});
