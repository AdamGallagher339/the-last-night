import type { GameSettings, RoleId } from '@tln/shared';

/** "45 seconds", "3 minutes", "2 minutes 30 seconds". */
export function spoken(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  const part = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`;
  if (m === 0) return part(s, 'second');
  return s === 0 ? part(m, 'minute') : `${part(m, 'minute')} ${part(s, 'second')}`;
}

/** The timers this role will get: its own night turn (if it has one), then the shared day timers. */
export function timerLines(role: RoleId, settings: GameSettings): string[] {
  const lines: string[] = [];
  if (role === 'mafia') lines.push(`You have ${spoken(settings.familySeconds)} each night.`);
  if (role === 'doctor' || role === 'detective' || role === 'bodyguard') lines.push(`You have ${spoken(settings.nightSeconds)} each night.`);
  lines.push(`Discussion lasts ${spoken(settings.discussionSeconds)}; each vote ${spoken(settings.voteSeconds)}.`);
  return lines;
}

/** Private to the phone that shows it (the role reveal), so it may name the role's own turn. */
export function TimerNote({ role, settings }: { role: RoleId; settings: GameSettings }) {
  return (
    <div data-testid="timer-note" className="mt-3 text-ph-sm italic text-cream/70">
      {timerLines(role, settings).map((l) => (
        <p key={l}>{l}</p>
      ))}
    </div>
  );
}
