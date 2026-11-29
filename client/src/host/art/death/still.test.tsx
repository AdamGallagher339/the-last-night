import { render } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';
import { DeathCinematic } from '../../DeathCinematic';
import { Murder } from '../../scenes/Murder';
import { fixture, NOW } from '../../testing/fixtures';
import { MORNING_SCENES } from './pick';

// Set before the first render: framer reads the preference lazily and remembers it.
beforeAll(() => {
  window.matchMedia = ((q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as never;
});

describe('prefers-reduced-motion', () => {
  it.each(MORNING_SCENES.killed)('%s is a still frame: no SMIL, no blackout, flagged data-still', (id) => {
    const { container } = render(<DeathCinematic variant={id} />);
    expect(container.querySelector('[data-still="true"]')).not.toBeNull();
    expect(container.querySelector('animate, animateTransform, animateMotion')).toBeNull();
    expect(container.querySelector('[data-testid="blackout"]')).toBeNull();
  });

  it.each([...MORNING_SCENES.saved, ...MORNING_SCENES.quiet])('%s has no script-driven animation', (id) => {
    const kind = (MORNING_SCENES.saved as readonly string[]).includes(id) ? 'saved' : 'quiet';
    for (let night = 1; night <= 4; night++) {
      const { container, unmount } = render(<Murder view={fixture('morning', 5_000, { morning: { kind }, nightNumber: night })} step={1} now={NOW} seed="S" onReturnToLobby={() => {}} summaryDelayMs={0} />);
      expect(container.querySelector('animate, animateTransform')).toBeNull();
      unmount();
    }
  });
});
