import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PORTRAIT_IDS } from '@tln/shared';
import { SceneDirector } from '../host/SceneDirector';
import { fixture, NOW, players } from '../host/testing/fixtures';
import { EliminationScreen } from '../player/day/EliminationScreen';
import { PlayerPicker } from '../player/PlayerPicker';
import { WantedFrame } from './WantedFrame';

const portraitOf = (el: HTMLElement) => [...el.querySelectorAll('[data-portrait]')].map((n) => n.getAttribute('data-portrait'));

describe('TV portraits', () => {
  it('shows each living and fallen player\'s own portrait on the discussion chips', () => {
    render(<SceneDirector view={fixture('discussion', 0, { players: players(['bertie']) })} now={NOW} onReturnToLobby={() => undefined} />);
    expect(portraitOf(screen.getByTestId('player-alice'))).toEqual([PORTRAIT_IDS[0]]);
    expect(portraitOf(screen.getByTestId('player-bertie'))).toEqual([PORTRAIT_IDS[1]]);
  });
  it('puts the eliminated player in a WANTED frame with their name and no role', () => {
    const view = fixture('elimination', 60_000, { elimination: { playerId: 'clara' }, players: players(['clara']) });
    render(<SceneDirector view={view} now={NOW} onReturnToLobby={() => undefined} />);
    const frame = screen.getByTestId('wanted-frame');
    expect(portraitOf(frame)).toEqual([PORTRAIT_IDS[2]]);
    expect(within(frame).getByTestId('wanted-name')).toHaveTextContent('Clara');
    expect(frame.textContent).toMatch(/WANTED/);
    expect(document.body.textContent).not.toMatch(/mafia|detective|doctor|civilian|bodyguard|mayor|jester/i);
  });
  it('shows voter portraits while the ballot is open', () => {
    render(<SceneDirector view={fixture('voting', 0, { voting: { round: 'main', candidates: ['alice'], voted: ['alice'] } })} now={NOW} onReturnToLobby={() => undefined} />);
    expect(portraitOf(screen.getByTestId('voter-alice'))).toEqual([PORTRAIT_IDS[0]]);
  });
});

describe('phone portraits', () => {
  it('shows a portrait on every vote option', () => {
    render(<PlayerPicker options={['alice', 'bertie']} players={players()} selfId="alice" selectedId={null} onSelect={() => undefined} />);
    expect(portraitOf(screen.getByTestId('option-bertie'))).toEqual([PORTRAIT_IDS[1]]);
  });
  it('shows the verdict with the eliminated portrait and no role', () => {
    render(<EliminationScreen elimination={{ playerId: 'dmitri' }} rounds={[]} players={players(['dmitri'])} />);
    expect(portraitOf(screen.getByTestId('wanted-frame'))).toEqual([PORTRAIT_IDS[3]]);
    expect(screen.getByTestId('elimination')).toHaveTextContent('Dmitri has been eliminated');
  });
  it('the frame renders just a name, never a role', () => {
    render(<WantedFrame id="banker" name="Sal" />);
    expect(screen.getByTestId('wanted-frame').textContent).toBe('WANTEDSalVoted out by the town of Blackwood');
  });
});
