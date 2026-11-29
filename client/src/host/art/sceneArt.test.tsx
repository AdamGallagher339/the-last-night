import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Phase } from '@tln/shared';
import { SceneDirector } from '../SceneDirector';
const SCENE_IDS = ['intro','nightfall','sleeping','mafia','doctor','detective','sunrise','murder','discussion','voting','elimination','townVictory','mafiaVictory','storyEnds'] as const;
import { fixture, NOW, players } from '../testing/fixtures';
import { ART_FOR_SCENE } from './sceneArt';

const show = (phase: Phase, extra = {}) => render(<SceneDirector view={fixture(phase, 0, extra)} now={NOW} onReturnToLobby={() => {}} summaryDelayMs={99_999} />);

describe('every TV scene is wrapped in the art kit', () => {
  it('maps every scene id to an art set', () => {
    for (const id of SCENE_IDS) expect(ART_FOR_SCENE[id], id).toBeTruthy();
  });

  const phases: [Phase, string, object][] = [
    ['intro', 'intro', {}],
    ['nightfall', 'nightfall', {}],
    ['mafia', 'mafia', {}],
    ['doctor', 'doctor', {}],
    ['detective', 'detective', {}],
    ['morning', 'sunrise', {}],
    ['discussion', 'discussion', {}],
    ['voting', 'voting', {}],
    ['gameOver', 'townVictory', { winner: 'town' }],
    ['gameOver', 'mafiaVictory', { winner: 'mafia' }],
  ];
  it.each(phases)('%s renders .tv-art with its art set (%s)', (phase, id, extra) => {
    show(phase, extra);
    const art = document.querySelector('.tv-art')!;
    expect(art).not.toBeNull();
    expect(screen.getByTestId('scene').getAttribute('data-scene')).toBe(id);
    expect(art.getAttribute('data-art')).toBe(ART_FOR_SCENE[id as keyof typeof ART_FOR_SCENE]);
  });

  it.each(['mafia', 'doctor', 'detective'] as const)('%s night scene looks identical whether or not the Doctor/Detective are alive', (phase) => {
    const a = show(phase, { players: players() });
    const before = a.container.innerHTML;
    a.unmount();
    const b = show(phase, { players: players(['bertie', 'dmitri']) });
    expect(b.container.innerHTML).toBe(before);
  });

  it.each(phases)('%s art carries no role data', (phase, _id, extra) => {
    const { container } = show(phase, extra);
    expect(container.innerHTML).not.toMatch(/data-role|civilian/i);
  });

  it('the discussion clock tower hands follow the countdown', () => {
    const hand = () => document.querySelector('[data-testid="minute-hand"]')?.getAttribute('style');
    const a = render(<SceneDirector view={fixture('discussion', 0)} now={NOW} onReturnToLobby={() => {}} />);
    const early = hand();
    a.unmount();
    render(<SceneDirector view={fixture('discussion', 100_000)} now={NOW} onReturnToLobby={() => {}} />);
    expect(early).toBeTruthy();
    expect(hand()).not.toBe(early);
  });
});
