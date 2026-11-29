import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, PORTRAIT_IDS, type LobbyPublicView } from '@tln/shared';
import { JoinForm } from '../player/lobby/JoinForm';
import { PlayerLobby } from '../player/lobby/PlayerLobby';
import { Portrait } from './Portrait';
import { PortraitPicker } from './PortraitPicker';
import * as artA from './artA';
import * as artB from './artB';

describe('Portrait art', () => {
  it('draws every allow-listed id, each differently, and a neutral figure for an unknown id', () => {
    const markup = PORTRAIT_IDS.map((id) => render(<Portrait id={id} />).container.innerHTML);
    expect(new Set(markup).size).toBe(PORTRAIT_IDS.length);
    for (const html of markup) expect(html).toContain('<svg');
    expect(render(<Portrait id="detective" />).container.querySelector('[data-portrait]')?.getAttribute('data-portrait')).toBe('unknown');
    expect(render(<Portrait id={undefined} />).container.querySelector('[data-portrait]')?.getAttribute('data-portrait')).toBe('unknown');
  });
  it('is labelled only when a title is given, and no markup mentions a role', () => {
    const html = PORTRAIT_IDS.map((id) => render(<Portrait id={id} title={id} />).container.innerHTML).join('');
    expect(html).not.toMatch(/mafia|detective|doctor|civilian|bodyguard|mayor|jester/i);
    expect(render(<Portrait id="flapper" />).container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });
  it('has one drawing per allow-listed id', () => {
    expect(Object.keys(artA).length + Object.keys(artB).length).toBe(PORTRAIT_IDS.length);
  });
});

describe('PortraitPicker', () => {
  it('offers every portrait, marks the chosen one and reports taps', () => {
    const onChange = vi.fn();
    render(<PortraitPicker value="banker" onChange={onChange} />);
    expect(screen.getAllByRole('button')).toHaveLength(PORTRAIT_IDS.length);
    expect(screen.getByTestId('portrait-option-banker')).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByTestId('portrait-option-nurse'));
    expect(onChange).toHaveBeenCalledWith('nurse');
  });
  it('shows which portraits others already hold, but still allows them', () => {
    const onChange = vi.fn();
    render(<PortraitPicker value={undefined} taken={['sailor']} onChange={onChange} />);
    expect(screen.getByTestId('portrait-option-sailor')).toHaveAttribute('data-taken', 'true');
    expect(screen.getByTestId('portrait-option-nurse')).toHaveAttribute('data-taken', 'false');
    fireEvent.click(screen.getByTestId('portrait-option-sailor'));
    expect(onChange).toHaveBeenCalledWith('sailor');
  });
});

describe('join form', () => {
  const fill = () => {
    fireEvent.change(screen.getByTestId('code-input'), { target: { value: 'ABCDEF' } });
    fireEvent.change(screen.getByTestId('name-input'), { target: { value: 'Ann' } });
  };
  it('joins without a portrait unless one is picked, so the server deals a free one', () => {
    const onJoin = vi.fn();
    render(<JoinForm initialCode="" serverError={null} disabled={false} onJoin={onJoin} />);
    fill();
    fireEvent.click(screen.getByTestId('join-button'));
    expect(onJoin).toHaveBeenCalledWith('ABCDEF', 'Ann', undefined);
  });
  it('sends the picked portrait', () => {
    const onJoin = vi.fn();
    render(<JoinForm initialCode="" serverError={null} disabled={false} onJoin={onJoin} />);
    fill();
    fireEvent.click(screen.getByTestId('portrait-option-docker'));
    fireEvent.click(screen.getByTestId('join-button'));
    expect(onJoin).toHaveBeenCalledWith('ABCDEF', 'Ann', 'docker');
  });
});

describe('phone lobby portraits', () => {
  const view = (): LobbyPublicView => ({
    code: 'ABCDEF', joinUrl: 'x', min: 5, max: 20, difficulty: 'normal', settings: DEFAULT_SETTINGS, locked: false,
    scoreboard: { games: 0, rows: [], highlights: [] }, count: 2,
    players: [{ id: 'a', name: 'Ann', connected: true, portrait: 'flapper' }, { id: 'b', name: 'Bob', connected: true, portrait: 'newsboy' }],
  });
  it('shows every guest portrait, and lets me change mine with the others marked taken', () => {
    const onPortrait = vi.fn();
    render(<PlayerLobby self={{ playerId: 'a', name: 'Ann' }} view={view()} connected onPortrait={onPortrait} />);
    expect(screen.getByTestId('self-portrait').querySelector('[data-portrait]')?.getAttribute('data-portrait')).toBe('flapper');
    expect(screen.getByTestId('others').querySelector('[data-portrait="newsboy"]')).not.toBeNull();
    expect(screen.getByTestId('portrait-option-newsboy')).toHaveAttribute('data-taken', 'true');
    expect(screen.getByTestId('portrait-option-flapper')).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByTestId('portrait-option-banker'));
    expect(onPortrait).toHaveBeenCalledWith('banker');
  });
  it('hides the picker once the doors are closed', () => {
    render(<PlayerLobby self={{ playerId: 'a', name: 'Ann' }} view={{ ...view(), locked: true }} connected onPortrait={vi.fn()} />);
    expect(screen.queryByTestId('portrait-picker')).toBeNull();
  });
});
