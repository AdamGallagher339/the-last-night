import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { GamePublicView, Phase, VoteRound } from '@tln/shared';
import { SceneDirector } from './SceneDirector';
import { fixture, NOW, players } from './testing/fixtures';

function show(phase: Phase, elapsed = 0, extra: Partial<GamePublicView> = {}, props: { summaryDelayMs?: number; onReturnToLobby?: () => void } = {}) {
  return render(<SceneDirector view={fixture(phase, elapsed, extra)} now={NOW} onReturnToLobby={props.onReturnToLobby ?? (() => {})} summaryDelayMs={props.summaryDelayMs} />);
}
const scene = () => screen.getByTestId('scene').getAttribute('data-scene');

const mainRound: VoteRound = {
  round: 'main',
  votes: [
    { voterId: 'alice', votedFor: 'clara' },
    { voterId: 'bertie', votedFor: 'clara' },
    { voterId: 'dmitri', votedFor: 'elsie' },
    { voterId: 'finn', votedFor: null },
  ],
  tally: [
    { playerId: 'clara', count: 2 },
    { playerId: 'elsie', count: 1 },
  ],
  outcome: { kind: 'eliminated', playerId: 'clara' },
};

describe('SceneDirector scenes and narration', () => {
  it('intro shows the current SPEC narration line', () => {
    show('intro', 0);
    expect(scene()).toBe('intro');
    expect(screen.getByText('1927. The town of Blackwood was once a peaceful place.')).toBeInTheDocument();
  });

  it('intro last line', () => {
    show('intro', 23_000);
    expect(screen.getByText('Someone among you is not who they claim to be.')).toBeInTheDocument();
  });

  it('nightfall text in two beats', () => {
    show('nightfall', 100);
    expect(scene()).toBe('nightfall');
    expect(screen.getByText('THE TOWN IS FALLING ASLEEP...')).toBeInTheDocument();
  });

  it('nightfall second beat', () => {
    show('nightfall', 4_000);
    expect(screen.getByText('EVERYONE CLOSE YOUR EYES.')).toBeInTheDocument();
  });

  it.each([
    ['mafia', 'THE MAFIA ARE DECIDING...', '1:00'],
    ['doctor', 'THE DOCTOR IS MAKING THEIR ROUNDS...', '0:30'],
    ['detective', 'THE DETECTIVE IS INVESTIGATING...', '0:30'],
  ] as const)('%s turn narration and a countdown', (phase, text, clock) => {
    show(phase, 0);
    expect(scene()).toBe(phase);
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.getByTestId('countdown')).toHaveTextContent(clock);
  });

  it('night scenes look the same whether or not anyone is dead', () => {
    const a = show('doctor', 0, { players: players() });
    const htmlAlive = a.container.innerHTML;
    a.unmount();
    const b = show('doctor', 0, { players: players(['alice', 'bertie']) });
    expect(b.container.innerHTML).toBe(htmlAlive);
  });

  it('sunrise', () => {
    show('morning', 100, { morning: { kind: 'quiet' } });
    expect(scene()).toBe('sunrise');
    expect(screen.getByText('THE SUN RISES OVER BLACKWOOD...')).toBeInTheDocument();
  });

  it('murder: cinematic first (no name yet), then the headline with the name', () => {
    const killed = { morning: { kind: 'killed', playerId: 'clara' } } as const;
    const first = show('morning', 3_000, killed);
    expect(screen.getByTestId('death-cinematic')).toBeInTheDocument();
    expect(screen.queryByText(/CLARA/)).not.toBeInTheDocument();
    first.unmount();
    show('morning', 7_500, killed);
    expect(scene()).toBe('murder');
    expect(screen.getByText('THE TOWN HAS AWAKENED TO TERRIBLE NEWS.')).toBeInTheDocument();
    expect(screen.getByText('CLARA WAS FOUND DEAD THIS MORNING.')).toBeInTheDocument();
  });

  it('saved and quiet mornings', () => {
    const saved = show('morning', 5_000, { morning: { kind: 'saved' } });
    expect(screen.getByText('LAST NIGHT, SOMEONE WAS TARGETED...')).toBeInTheDocument();
    expect(screen.getByText('...BUT THE TOWN HAS BEEN SPARED.')).toBeInTheDocument();
    expect(screen.queryByTestId('death-cinematic')).not.toBeInTheDocument();
    saved.unmount();
    show('morning', 5_000, { morning: { kind: 'quiet' } });
    expect(screen.getByText('The night passed in unusual silence.')).toBeInTheDocument();
  });

  it('discussion: countdown and living players, dead greyed with a mark', () => {
    show('discussion', 0, { players: players(['dmitri']) });
    expect(scene()).toBe('discussion');
    expect(screen.getByText('THE TOWN IS AWAKE.')).toBeInTheDocument();
    expect(screen.getByTestId('countdown')).toHaveTextContent('3:00');
    expect(screen.getByTestId('player-alice')).toHaveAttribute('data-alive', 'true');
    expect(screen.getByTestId('player-dmitri')).toHaveAttribute('data-alive', 'false');
  });

  it('voting shows who has voted but not for whom', () => {
    show('voting', 5_000, { voting: { round: 'main', candidates: ['alice', 'bertie', 'clara', 'dmitri', 'elsie', 'finn'], voted: ['alice', 'clara'] } });
    expect(scene()).toBe('voting');
    expect(screen.getByTestId('voter-alice')).toHaveAttribute('data-voted', 'true');
    expect(screen.getByTestId('voter-bertie')).toHaveAttribute('data-voted', 'false');
    expect(screen.getByTestId('countdown')).toBeInTheDocument();
  });

  it('elimination: results reveal with who voted for whom and a tally', () => {
    show('elimination', 1_000, { voteRounds: [mainRound], elimination: { playerId: 'clara' } });
    expect(scene()).toBe('voting');
    expect(screen.getByTestId('vote-line-alice')).toHaveTextContent(/Alice.*Clara/);
    expect(screen.getByTestId('vote-line-finn')).toHaveTextContent(/abstain/i);
    expect(screen.getByTestId('tally-clara')).toHaveTextContent('2');
  });

  it('elimination: announces the name and never a role', () => {
    show('elimination', 6_000, { voteRounds: [mainRound], elimination: { playerId: 'clara' } });
    expect(scene()).toBe('elimination');
    expect(screen.getByText('CLARA HAS BEEN ELIMINATED.')).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/mafia|detective|doctor|civilian|role/i);
  });

  it('elimination: nobody variant', () => {
    show('elimination', 6_000, { voteRounds: [{ ...mainRound, outcome: { kind: 'none' } }], elimination: { playerId: null } });
    expect(screen.getByText('NO ONE WAS ELIMINATED.')).toBeInTheDocument();
  });

  it('runoff notice when tied', () => {
    show('runoff', 1_000, {
      voteRounds: [{ ...mainRound, outcome: { kind: 'runoff', candidates: ['clara', 'elsie'] } }],
      voting: { round: 'runoff', candidates: ['clara', 'elsie'], voted: [] },
    });
    expect(screen.getByTestId('runoff-notice')).toHaveTextContent(/tie/i);
  });
});

describe('SceneDirector game over', () => {
  const summary = {
    players: [
      { id: 'alice', name: 'Alice', role: 'mafia', team: 'mafia', alive: true },
      { id: 'bertie', name: 'Bertie', role: 'civilian', team: 'town', alive: false },
    ],
  } as const;

  it('town and mafia endings are distinct', () => {
    const town = show('gameOver', 0, { winner: 'town' });
    expect(scene()).toBe('townVictory');
    town.unmount();
    show('gameOver', 0, { winner: 'mafia' });
    expect(scene()).toBe('mafiaVictory');
  });

  it('summary with roles appears only at gameOver, after the ending, with a return button', () => {
    const onReturn = vi.fn();
    show('gameOver', 0, { winner: 'town', summary: summary as unknown as GamePublicView['summary'] }, { summaryDelayMs: 0, onReturnToLobby: onReturn });
    return screen.findByTestId('summary').then(() => {
      expect(screen.getByTestId('summary-bertie')).toHaveTextContent(/civilian/i);
      fireEvent.click(screen.getByRole('button', { name: /return to lobby/i }));
      expect(onReturn).toHaveBeenCalled();
    });
  });

  it('never renders a summary or roles before gameOver even if the view carried one', () => {
    for (const phase of ['discussion', 'elimination', 'morning', 'voting'] as const) {
      const r = show(phase, 6_000, { summary: summary as unknown as GamePublicView['summary'], morning: { kind: 'quiet' } });
      expect(screen.queryByTestId('summary')).not.toBeInTheDocument();
      expect(document.body.textContent).not.toMatch(/civilian/i);
      r.unmount();
    }
  });

  it('host chrome renders no role words in any pre-gameOver scene', () => {
    const phases: Phase[] = ['intro', 'nightfall', 'resolution', 'discussion', 'voting', 'runoff'];
    for (const phase of phases) {
      const r = show(phase, 0);
      expect(r.container.textContent).not.toMatch(/civilian|role is|roles/i);
      r.unmount();
    }
  });
});

describe('SceneDirector audio seam', () => {
  it('announces each scene and beat once through onSceneEnter', async () => {
    const { onSceneEnter } = await import('./sceneEvents');
    const seen: string[] = [];
    const off = onSceneEnter((s) => seen.push(`${s.id}:${s.step}`));
    const r = show('mafia');
    r.rerender(<SceneDirector view={fixture('mafia', 1000)} now={NOW} onReturnToLobby={() => {}} />);
    off();
    expect(seen).toEqual(['mafia:0']);
  });
});

describe('SceneDirector cross-fades', () => {
  it('fades the outgoing scene fully out before the next one mounts: never two scenes (or headlines) at once', () => {
    const r = show('mafia');
    expect(screen.getByText('THE MAFIA ARE DECIDING...')).toBeInTheDocument();
    r.rerender(<SceneDirector view={fixture('doctor', 0)} now={NOW} onReturnToLobby={() => {}} />);
    expect(screen.getAllByTestId('scene')).toHaveLength(1);
    const text = document.body.textContent ?? '';
    expect(text.includes('MAFIA ARE DECIDING') && text.includes('MAKING THEIR ROUNDS')).toBe(false);
  });
});
