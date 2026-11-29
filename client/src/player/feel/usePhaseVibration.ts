import { useEffect, useRef, useState } from 'react';
import type { GamePublicView } from '@tln/shared';
import { canVibrate, loadVibratePref, saveVibratePref } from './prefs';

/** One pattern for everybody. It must never depend on a role or on whose turn it is (decision #39, #99). */
export const PHASE_PULSE = 70;

const BUZZ_PHASES = new Set<GamePublicView['phase']>(['nightfall', 'mafia', 'doctor', 'detective', 'morning', 'discussion', 'voting', 'runoff', 'elimination']);

/**
 * A short, identical pulse on every living phone at each phase change. The hook is given only the public phase and
 * whether the player is alive, so it cannot differ by role. A first render (reload, reconnect) is not a phase change.
 */
export function usePhaseVibration(phase: GamePublicView['phase'] | null, alive: boolean | null, enabled: boolean): void {
  const previous = useRef(phase);
  useEffect(() => {
    const before = previous.current;
    previous.current = phase;
    if (!phase || before === phase || !alive || !enabled || !BUZZ_PHASES.has(phase) || !canVibrate()) return;
    try {
      navigator.vibrate(PHASE_PULSE);
    } catch {
      /* some browsers refuse without a recent tap: skip silently */
    }
  }, [phase, alive, enabled]);
}

/** The "Vibrate on phase changes" switch: default on, remembered per phone. */
export function useVibratePref(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(loadVibratePref);
  return [on, (next) => (setOn(next), saveVibratePref(next))];
}
