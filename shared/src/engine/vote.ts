import { fail, type EngineFail, type GameAction } from './actions';
import { recordDay } from './history';
import { enterPhase, findPlayer, livingPlayers, type GamePlayer, type GameState, type VoteOutcome } from './state';

export const isVotingPhase = (s: GameState) => s.phase === 'voting' || s.phase === 'runoff';

export function startVoting(s: GameState, now: number): void {
  s.ballots = {};
  s.voteCandidates = livingPlayers(s).map((p) => p.id);
  s.voteRounds = [];
  s.eliminatedId = null;
  enterPhase(s, 'voting', now);
}

/**
 * Who `me` may vote for. Everyone living may vote; nobody may vote for themselves. In a runoff only the tied
 * players are candidates, so a tied player can vote for the *other* tied players but not for themselves.
 */
export const voteOptions = (s: GameState, me: GamePlayer): string[] =>
  s.voteCandidates.filter((id) => id !== me.id && findPlayer(s, id)?.alive);

export function castVote(s: GameState, me: GamePlayer, a: Extract<GameAction, { type: 'vote:cast' }>): EngineFail | undefined {
  if (!isVotingPhase(s)) return fail('wrong-phase', 'Voting is not open.');
  if (s.ballots[me.id]) return fail('already-acted', 'Your vote is already in.');
  if (typeof a.targetId !== 'string' || !voteOptions(s, me).includes(a.targetId)) {
    return fail('bad-target', 'You cannot vote for that player.');
  }
  s.ballots[me.id] = a.targetId;
  return undefined;
}

/** A revealed Mayor's ballot counts double; everyone else's counts once. */
export const ballotWeight = (s: GameState, voterId: string): number => (s.mayorRevealed === voterId ? 2 : 1);

export const allLivingVoted = (s: GameState) => livingPlayers(s).every((p) => s.ballots[p.id]);

/** Closes the round in progress: tally, record the public result, then runoff / elimination / nothing. */
export function closeVoting(s: GameState, now: number): void {
  const round = s.phase === 'runoff' ? 'runoff' : 'main';
  const counts = new Map<string, number>();
  for (const [voter, target] of Object.entries(s.ballots)) counts.set(target, (counts.get(target) ?? 0) + ballotWeight(s, voter));
  const tally = [...counts].map(([playerId, count]) => ({ playerId, count })).sort((a, b) => b.count - a.count);
  const votes = livingPlayers(s).map((p) => ({
    voterId: p.id,
    votedFor: s.ballots[p.id] ?? null,
    ...(ballotWeight(s, p.id) > 1 ? { weight: ballotWeight(s, p.id) } : {}),
  }));

  const top = tally[0]?.count ?? 0;
  const leaders = tally.filter((t) => t.count === top).map((t) => t.playerId);
  let outcome: VoteOutcome;
  if (top === 0) outcome = { kind: 'none' }; // everybody abstained
  else if (leaders.length === 1) outcome = { kind: 'eliminated', playerId: leaders[0]! };
  else if (round === 'main') outcome = { kind: 'runoff', candidates: leaders };
  else outcome = { kind: 'none' }; // still tied after the runoff
  s.voteRounds.push({ round, votes, tally, outcome });

  if (outcome.kind === 'runoff') {
    s.ballots = {};
    s.voteCandidates = outcome.candidates;
    enterPhase(s, 'runoff', now);
    return;
  }
  s.eliminatedId = null;
  if (outcome.kind === 'eliminated') {
    s.eliminatedId = outcome.playerId;
    const p = findPlayer(s, outcome.playerId);
    if (p) p.alive = false;
  }
  recordDay(s);
  enterPhase(s, 'elimination', now);
}
