import { useEffect, useState } from 'react';
import type { GameSettings, RoleDefinition, RoleId } from '@tln/shared';
import { RoleCard } from './RoleCard';
import { TimerNote } from './timers';

type Stage = 'asleep' | 'black' | 'is' | 'card' | 'hidden';

/** Cumulative milliseconds at which each stage begins. The card stays until the player hides it. */
const SCHEDULE: [number, Stage][] = [
  [2500, 'black'],
  [3600, 'is'],
  [5600, 'card'],
];

/** Private cinematic reveal at game start. Phones are visible to neighbours, so the card is tap-to-hide. */
export function RoleReveal({ role, settings }: { role: RoleDefinition; settings?: GameSettings }) {
  const [stage, setStage] = useState<Stage>('asleep');
  useEffect(() => {
    const ids = SCHEDULE.map(([ms, next]) => setTimeout(() => setStage((cur) => (cur === 'hidden' ? cur : next)), ms));
    return () => ids.forEach(clearTimeout);
  }, []);

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center" data-testid="role-reveal" data-stage={stage}>
      {stage === 'asleep' && <p className="tln-fadein font-display text-ph-lg text-gold">THE TOWN HAS FALLEN ASLEEP...</p>}
      {stage === 'black' && <div aria-hidden className="h-24" />}
      {stage === 'is' && <p className="tln-fadein font-display text-ph-lg text-cream">YOUR ROLE IS...</p>}
      {stage === 'card' && <RoleCard role={role} onHide={() => setStage('hidden')} />}
      {stage === 'card' && settings && <TimerNote role={role.id as RoleId} settings={settings} />}
      {stage === 'hidden' && (
        <p data-testid="role-hidden" className="tln-fadein max-w-xs text-ph-md italic text-cream/70">
          Your secret is safe. Keep it close, and watch the host's screen.
        </p>
      )}
    </div>
  );
}
