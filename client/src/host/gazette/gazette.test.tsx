import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { GamePublicView, GameSummary } from '@tln/shared';
import { GameOverScreen } from '../../player/GameOverScreen';
import { pub } from '../../player/testkit';
import { Summary } from '../Summary';

const summary: GameSummary = {
  players: [
    { id: 'ann', name: 'Ann', role: 'civilian', team: 'town', alive: true },
    { id: 'bob', name: 'Bob', role: 'mafia', team: 'mafia', alive: false },
    { id: 'cy', name: 'Cy', role: 'doctor', team: 'town', alive: true },
    { id: 'dee', name: 'Dee', role: 'detective', team: 'town', alive: true },
    { id: 'eve', name: 'Eve', role: 'civilian', team: 'town', alive: true },
  ],
  history: [
    { kind: 'night', night: 1, target: 'eve', protect: 'eve', investigation: { targetId: 'bob', targetName: 'Bob', kind: 'verdict', text: 'MAFIA' }, outcome: { kind: 'saved' } },
    {
      kind: 'day',
      night: 1,
      rounds: [{ round: 'main', votes: [], tally: [{ playerId: 'bob', count: 3 }, { playerId: 'cy', count: 1 }], outcome: { kind: 'eliminated', playerId: 'bob' } }],
      eliminatedId: 'bob',
    },
  ],
};
const over = (): GamePublicView => pub({ phase: 'gameOver', endsAt: null, winner: 'town', summary });

describe('TV Gazette', () => {
  it('shows masthead, date line, winner headline and one item per night and day', () => {
    render(<Summary view={over()} onReturnToLobby={() => {}} />);
    expect(screen.getByTestId('gazette-masthead')).toHaveTextContent('The Blackwood Gazette');
    expect(screen.getByTestId('gazette-dateline')).toHaveTextContent('Final Edition');
    expect(screen.getByTestId('gazette-headline')).toHaveTextContent('MAFIA ROUTED');
    const items = screen.getAllByTestId('gazette-item');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('Night 1The Family came for Eve. The Doctor stood guard at the door and Eve lived.');
    expect(items[1]).toHaveTextContent('Day 1The town voted out Bob (Mafia), 3 votes to 1.');
  });

  it('still lists every role and keeps Return to lobby reachable', () => {
    const back = vi.fn();
    render(<Summary view={over()} onReturnToLobby={back} />);
    expect(within(screen.getByTestId('summary-bob')).getByText('Mafia')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Return to lobby' }));
    expect(back).toHaveBeenCalled();
  });

  it('refuses to render before game over', () => {
    const { container } = render(<Summary view={{ ...over(), phase: 'discussion' }} onReturnToLobby={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('headlines a Mafia win', () => {
    render(<Summary view={{ ...over(), winner: 'mafia' }} onReturnToLobby={() => {}} />);
    expect(screen.getByTestId('gazette-headline')).toHaveTextContent('THE FAMILY TAKES BLACKWOOD');
  });
});

describe('phone recap', () => {
  it('shows the same items on the game-over screen', () => {
    render(<GameOverScreen pub={over()} selfId="ann" />);
    expect(screen.getAllByTestId('gazette-item')).toHaveLength(2);
    expect(screen.getByTestId('gazette-headline')).toHaveTextContent('MAFIA ROUTED');
    expect(screen.getByTestId('winner')).toHaveTextContent('The Town wins');
  });
});
