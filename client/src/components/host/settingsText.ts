import { DEFAULT_SETTINGS, formatSeconds, maxFixedMafia, resolveMafiaCount, type GameSettings } from '@tln/shared';

/** Guests the Mafia count is judged against: who is here now, or the minimum table before anyone has arrived. */
export const tableSize = (guests: number, min: number): number => Math.max(guests, min);

/** "Auto (2 for 8 guests)", "3", or "2 (4 would reach parity)". Only the headcount: never who is Mafia. */
export function mafiaText(settings: GameSettings, guests: number, min: number): string {
  const n = tableSize(guests, min);
  const dealt = resolveMafiaCount(settings, n);
  if (settings.familySize === 'auto') return `Auto (${dealt} for ${n} guests)`;
  return settings.familySize > dealt ? `${dealt} (${settings.familySize} would reach parity)` : String(dealt);
}

/** Two short lines for the lobby: nights, then day and Mafia. Every figure the players will get. */
export function summaryLines(settings: GameSettings, guests: number, min: number): [string, string] {
  return [
    `Nights: Mafia ${formatSeconds(settings.familySeconds)} · Doctor & Detective ${formatSeconds(settings.nightSeconds)}`,
    `Day: discussion ${formatSeconds(settings.discussionSeconds)} · vote ${formatSeconds(settings.voteSeconds)} · Mafia: ${mafiaText(settings, guests, min)}`,
  ];
}

export const isDefault = (s: GameSettings): boolean => JSON.stringify(s) === JSON.stringify(DEFAULT_SETTINGS);

/** Options for the Mafia stepper at this table: Auto, then 1 … the most that stays below parity. */
export const familyOptions = (guests: number, min: number): ('auto' | number)[] => [
  'auto',
  ...Array.from({ length: maxFixedMafia(tableSize(guests, min)) }, (_, i) => i + 1),
];
