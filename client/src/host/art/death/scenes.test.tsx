import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DeathCinematic } from '../../DeathCinematic';
import { Murder } from '../../scenes/Murder';
import { fixture, NOW } from '../../testing/fixtures';
import { IMPACT_AT } from './Shell';
import { CINEMATICS, MORNING_SCENES, pickScene } from './pick';

const props = (extra: object, seed = 'ROOM') => ({ view: fixture('morning', 5_000, extra), step: 1, now: NOW, seed, onReturnToLobby: () => {}, summaryDelayMs: 0 });
const art = (c: HTMLElement) => c.querySelector('[data-art]')!.getAttribute('data-art');

describe('murder cinematics', () => {
  it.each(CINEMATICS)('%s renders with the cinematic test id and animates', (id) => {
    const { container } = render(<DeathCinematic variant={id} />);
    expect(screen.getByTestId('death-cinematic')).toHaveAttribute('data-art', id);
    expect(container.querySelector('svg')).not.toBeNull();
    expect(container.querySelector('[data-still]')).toBeNull();
  });

  it('keeps the strike at the same moment in every cinematic so one murder sting fits all', () => {
    expect(IMPACT_AT).toBeCloseTo(0.77, 2);
    expect(IMPACT_AT * 3500).toBeLessThanOrEqual(3000); // cues.ts MURDER_STING_DELAY_MS
  });
});

describe('Murder scene picks its variant from room code and night', () => {
  const killed = { morning: { kind: 'killed', playerId: 'clara' }, nightNumber: 3 } as const;

  it('step 0 plays the cinematic chosen for this room and night', () => {
    const { container } = render(<Murder {...props(killed)} step={0} />);
    expect(art(container)).toBe(pickScene('killed', 'ROOM', 3));
  });

  it('is the same after a reload and does not depend on who died or who is alive', () => {
    const a = render(<Murder {...props(killed)} step={0} />);
    const first = art(a.container);
    a.unmount();
    const other = { morning: { kind: 'killed', playerId: 'finn' }, nightNumber: 3, players: fixture('morning').players.slice(2) } as const;
    const b = render(<Murder {...props(other)} step={0} />);
    expect(art(b.container)).toBe(first);
  });

  it('differs between consecutive nights', () => {
    const n1 = render(<Murder {...props({ ...killed, nightNumber: 1 })} step={0} />);
    const s1 = art(n1.container);
    n1.unmount();
    const n2 = render(<Murder {...props({ ...killed, nightNumber: 2 })} step={0} />);
    expect(art(n2.container)).not.toBe(s1);
  });

  it.each(['saved', 'quiet'] as const)('%s mornings show one of their scenes behind the headline', (kind) => {
    for (const night of [1, 2]) {
      const { container, unmount } = render(<Murder {...props({ morning: { kind }, nightNumber: night })} />);
      expect(art(container)).toBe(pickScene(kind, 'ROOM', night));
      expect(MORNING_SCENES[kind]).toContain(art(container) as never);
      unmount();
    }
  });
});
