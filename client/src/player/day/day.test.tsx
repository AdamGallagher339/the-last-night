import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PlayerGame } from '../PlayerGame';
import { fakeActions, players, priv, pub } from '../testkit';
import { DiscussionScreen } from './DiscussionScreen';
import { EliminationScreen } from './EliminationScreen';
import { MorningScreen } from './MorningScreen';
import { VotePanel } from './VotePanel';
import { VoteResults } from './VoteResults';

const endsAt = Date.now() + 20_000;
const round = {
  round: 'main' as const,
  votes: [
    { voterId: 'ann', votedFor: 'bob' },
    { voterId: 'bob', votedFor: 'cy' },
    { voterId: 'cy', votedFor: 'bob' },
    { voterId: 'dee', votedFor: null },
  ],
  tally: [
    { playerId: 'bob', count: 2 },
    { playerId: 'cy', count: 1 },
  ],
  outcome: { kind: 'eliminated' as const, playerId: 'bob' },
};

describe('morning / discussion', () => {
  it('never tells the phones what happened in the night: same neutral screen for a kill, a save and a quiet night', () => {
    const texts = (['killed', 'saved', 'quiet'] as const).map((kind) => {
      const morning = kind === 'killed' ? { kind, playerId: 'cy' } : { kind };
      const { unmount } = render(
        <PlayerGame pub={pub({ phase: 'morning', endsAt, morning, players: players(kind === 'killed' ? ['cy'] : []) })} priv={priv('civilian')} actions={fakeActions()} error={null} dismissError={() => {}} />,
      );
      const text = screen.getByTestId('morning').textContent ?? '';
      unmount();
      return text.replace(/\d+:\d+/, '');
    });
    expect(new Set(texts).size).toBe(1);
    expect(texts[0]).toContain('Look to the screen');
    expect(texts[0]).not.toMatch(/Cy|dead|alive|quiet|saved|spared/i);
  });
  it('the morning screen has only the neutral line and a timer', () => {
    render(<MorningScreen endsAt={endsAt} />);
    expect(screen.getByTestId('morning')).toHaveTextContent('The sun rises over Blackwood.');
  });
  it('reminds players to talk it over, with the timer', () => {
    render(<DiscussionScreen endsAt={endsAt} />);
    expect(document.body.textContent).toContain('Talk it over. Voting begins soon.');
    expect(screen.getByTestId('countdown').textContent).toMatch(/0:\d\d/);
  });
});

describe('VotePanel', () => {
  const voting = { round: 'main' as const, candidates: ['bob', 'cy'], voted: ['dee'] };
  const vote = (over = {}) => ({ round: 'main' as const, options: ['bob', 'cy'], myVote: null, canVote: true, ...over });

  it('select → confirm dialog → emits the vote; cancel does not', () => {
    const actions = fakeActions();
    render(<VotePanel vote={vote()} voting={voting} players={players()} selfId="ann" endsAt={endsAt} actions={actions} />);
    fireEvent.click(screen.getByTestId('option-bob'));
    expect(actions.vote).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog').textContent).toContain('Bob');
    fireEvent.click(screen.getByTestId('vote-cancel'));
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByTestId('option-bob'));
    fireEvent.click(screen.getByTestId('vote-confirm'));
    expect(actions.vote).toHaveBeenCalledOnce();
    expect(actions.vote).toHaveBeenCalledWith('bob');
  });

  it('shows who has voted and, once cast, a locked state with no options', () => {
    render(
      <VotePanel vote={vote({ options: [], myVote: 'bob', canVote: false })} voting={{ ...voting, voted: ['dee', 'ann'] }} players={players()} selfId="ann" endsAt={endsAt} actions={fakeActions()} />,
    );
    expect(screen.getByTestId('vote-locked').textContent).toContain('Your vote is cast');
    expect(screen.queryByTestId('option-bob')).toBeNull();
    expect(screen.getByTestId('voted-list').textContent).toContain('Dee');
    expect(screen.getByTestId('voted-list').textContent).toContain('Ann');
  });
});

describe('results and elimination', () => {
  it('lists who voted for whom and the tally', () => {
    render(<VoteResults round={round} players={players()} />);
    const text = screen.getByTestId('vote-results').textContent!;
    expect(text).toMatch(/Ann.*Bob/);
    expect(text).toMatch(/Dee.*abstain/i);
    expect(screen.getByTestId('tally').textContent).toMatch(/Bob.*2/);
  });
  it('announces the eliminated player without revealing their role', () => {
    render(<EliminationScreen elimination={{ playerId: 'bob' }} rounds={[round]} players={players()} />);
    expect(screen.getByTestId('elimination').textContent).toContain('Bob');
    expect(document.body.textContent).not.toMatch(/mafia|civilian|detective|doctor/i);
  });
  it('says so when nobody is eliminated', () => {
    render(<EliminationScreen elimination={{ playerId: null }} rounds={[]} players={players()} />);
    expect(screen.getByTestId('elimination').textContent).toMatch(/no one|nobody/i);
  });
});

describe('dead and game over', () => {
  it('dead players see "You are dead", public events and no actions', () => {
    render(
      <PlayerGame
        pub={pub({ phase: 'voting', players: players(['ann']), voting: { round: 'main', candidates: ['bob'], voted: ['cy'] } })}
        priv={priv('civilian', { alive: false })}
        actions={fakeActions()}
        error={null}
        dismissError={() => {}}
      />,
    );
    expect(document.body.textContent).toContain('You are dead');
    expect(screen.getByTestId('voted-list').textContent).toContain('Cy');
    expect(screen.queryByTestId('option-bob')).toBeNull();
    expect(screen.getByRole('button', { name: /my role/i })).toBeTruthy(); // own role still viewable
  });

  it('game over shows the winner, every role, and waits for the host', () => {
    const summary = { players: players().map((p, i) => ({ id: p.id, name: p.name, alive: p.alive, role: (i === 0 ? 'mafia' : 'civilian') as 'mafia' | 'civilian', team: (i === 0 ? 'mafia' : 'town') as 'mafia' | 'town' })), history: [] };
    render(<PlayerGame pub={pub({ phase: 'gameOver', winner: 'town', summary, endsAt: null })} priv={priv('civilian')} actions={fakeActions()} error={null} dismissError={() => {}} />);
    expect(screen.getByTestId('winner').textContent).toMatch(/town/i);
    expect(screen.getByTestId('summary').textContent).toMatch(/Ann.*Mafia/);
    expect(screen.getByTestId('summary').textContent).toMatch(/Bob.*Civilian/);
    expect(document.body.textContent).toContain('Waiting for the host to start a new game');
  });
});

describe('errors', () => {
  it('shows server errors in-theme and dismisses them', () => {
    let dismissed = false;
    render(<PlayerGame pub={pub({ phase: 'discussion' })} priv={priv('civilian')} actions={fakeActions()} error={{ code: 'wrong-phase', message: 'Too late.' }} dismissError={() => (dismissed = true)} />);
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('Too late.');
    fireEvent.click(alert);
    expect(dismissed).toBe(true);
  });
});
