import type { DetectiveResult, GameState, MorningOutcome, VoteRound } from './state';

/**
 * Append-only record of the game, for the end-of-game Blackwood Gazette. It is secret (it names the Mafia's target,
 * the Doctor's choice and the Detective's result), so it reaches a view only as `summary.history` at game over.
 */
export type HistoryEvent =
  | {
      kind: 'night';
      night: number;
      /** The Mafia's locked target; null when they never agreed. */
      target: string | null;
      protect: string | null;
      /** Only present when the Bodyguard guarded someone. */
      guard?: string | null;
      investigation: DetectiveResult | null;
      outcome: MorningOutcome;
    }
  | { kind: 'day'; night: number; rounds: VoteRound[]; eliminatedId: string | null }
  | { kind: 'reveal'; night: number; playerId: string }
  | { kind: 'removed'; night: number; playerId: string; name: string }
  | { kind: 'ended'; night: number };

/** Records tonight's resolved night. Call after `s.morning` is set. */
export function recordNight(s: GameState): void {
  s.history.push({
    kind: 'night',
    night: s.nightNumber,
    target: s.night.lockedTarget,
    protect: s.night.protect,
    ...(s.night.guard ? { guard: s.night.guard } : {}),
    investigation: s.night.investigation ? { ...s.night.investigation } : null,
    outcome: s.morning!,
  });
}

/** Records the day's closed voting rounds and who (if anyone) was eliminated. */
export function recordDay(s: GameState): void {
  s.history.push({ kind: 'day', night: s.nightNumber, rounds: structuredClone(s.voteRounds), eliminatedId: s.eliminatedId });
}

export function recordRemoved(s: GameState, playerId: string, name: string): void {
  s.history.push({ kind: 'removed', night: s.nightNumber, playerId, name });
}

export function recordEnded(s: GameState): void {
  s.history.push({ kind: 'ended', night: s.nightNumber });
}

export function recordReveal(s: GameState, playerId: string): void {
  s.history.push({ kind: 'reveal', night: s.nightNumber, playerId });
}
