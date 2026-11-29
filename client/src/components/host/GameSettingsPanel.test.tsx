import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, type LobbyPublicView } from '@tln/shared';
import { LobbyScreen } from './LobbyScreen';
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

describe('settings summary', () => {
  it('shows every figure the players will get', () => {
    render(<SettingsSummary view={view()} onChange={vi.fn()} />);
    const text = screen.getByTestId('settings-summary').textContent!;
    expect(text).toContain('Mafia 60 s');
    expect(text).toContain('Doctor & Detective 30 s');
    expect(text).toContain('discussion 3 min');
    expect(text).toContain('vote 60 s');
    expect(text).toContain('Auto (2 for 8 guests)');
  });
  it('reflects a changed value and a fixed count, and the dealt number never reaches parity', () => {
    const settings = { ...DEFAULT_SETTINGS, discussionSeconds: 90, familySize: 4 };
    render(<SettingsSummary view={view({ settings, count: 8 })} onChange={vi.fn()} />);
    const text = screen.getByTestId('settings-summary').textContent!;
    expect(text).toContain('discussion 1:30 min');
    expect(text).toContain('3 (4 would reach parity)');
  });
});

describe('settings panel', () => {
  it('opens as a dialog and closes with Done or Escape', () => {
    open(view());
    expect(screen.getByRole('dialog', { name: 'Game settings' })).toBeTruthy();
    fireEvent.click(screen.getByTestId('settings-close'));
    expect(screen.queryByTestId('settings-panel')).toBeNull();
    fireEvent.click(screen.getByTestId('settings-open'));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('settings-panel')).toBeNull();
  });
  it('steppers send one clamped change at a time', () => {
    const onChange = open(view());
    fireEvent.click(screen.getByTestId('setting-discussionSeconds-up'));
    expect(onChange).toHaveBeenLastCalledWith({ discussionSeconds: 210 });
    fireEvent.click(screen.getByTestId('setting-nightSeconds-down'));
    expect(onChange).toHaveBeenLastCalledWith({ nightSeconds: 25 });
    fireEvent.click(screen.getByTestId('setting-voteSeconds-up'));
    expect(onChange).toHaveBeenLastCalledWith({ voteSeconds: 65 });
    fireEvent.click(screen.getByTestId('setting-familySeconds-down'));
    expect(onChange).toHaveBeenLastCalledWith({ familySeconds: 55 });
  });
  it('a stepper stops at the ends of its range', () => {
    open(view({ settings: { ...DEFAULT_SETTINGS, discussionSeconds: 60, nightSeconds: 60 } }));
    expect(screen.getByTestId('setting-discussionSeconds-down')).toBeDisabled();
    expect(screen.getByTestId('setting-nightSeconds-up')).toBeDisabled();
  });
  it('the Mafia stepper runs Auto, 1 and up to the parity limit', () => {
    const onChange = open(view());
    expect(screen.getByTestId('setting-familySize-value').textContent).toBe('Auto');
    expect(screen.getByTestId('setting-familySize-down')).toBeDisabled();
    fireEvent.click(screen.getByTestId('setting-familySize-up'));
    expect(onChange).toHaveBeenLastCalledWith({ familySize: 1 });
  });
  it('the Mafia limit follows the table: 5 guests allow 2, 20 allow 9', () => {
    const { unmount } = render(<SettingsSummary view={view({ count: 5, settings: { ...DEFAULT_SETTINGS, familySize: 2 } })} onChange={vi.fn()} />);
    fireEvent.click(screen.getByTestId('settings-open'));
    expect(screen.getByTestId('setting-familySize-up')).toBeDisabled();
    unmount();
    render(<SettingsSummary view={view({ count: 20, settings: { ...DEFAULT_SETTINGS, familySize: 9 } })} onChange={vi.fn()} />);
    fireEvent.click(screen.getByTestId('settings-open'));
    expect(screen.getByTestId('setting-familySize-up')).toBeDisabled();
  });
  it('presets and reset send complete, valid settings', () => {
    const onChange = open(view());
    fireEvent.click(screen.getByTestId('preset-quick-game'));
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ discussionSeconds: 90, familySize: 'auto' }));
    fireEvent.click(screen.getByTestId('preset-long-nights'));
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ discussionSeconds: 300 }));
    fireEvent.click(screen.getByTestId('settings-reset'));
    expect(onChange).toHaveBeenLastCalledWith(DEFAULT_SETTINGS);
    expect(screen.getByTestId('preset-standard').getAttribute('aria-pressed')).toBe('true');
  });
  it('is read-only once the doors are locked', () => {
    render(<SettingsSummary view={view({ locked: true })} onChange={vi.fn()} />);
    expect(screen.getByTestId('settings-open')).toBeDisabled();
  });
});

describe('lobby wiring', () => {
  it('the lobby shows the summary beside Difficulty', () => {
    const connection = { status: 'connected', counts: { devices: 1, hosts: 1, players: 0 }, socket: null } as never;
    render(<LobbyScreen view={view()} connection={connection} error={null} canStart needed={0} onDifficulty={vi.fn()} onSettings={vi.fn()} onStart={vi.fn()} onRemove={vi.fn()} />);
    expect(screen.getByTestId('difficulty')).toBeTruthy();
    expect(screen.getByTestId('settings-summary')).toBeTruthy();
  });
});
