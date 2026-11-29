/**
 * The evening scoreboard: games played, wins and points per player, and one superlative per finished game.
 * Pure data and pure functions, shared by the server (authoritative) and the screens. It is public by design:
 * it is only ever built from a game that is over, so it can say what happened in games already revealed
 * and nothing about the game now being played.
 */
import type { GameSummary } from './engine/views';
import type { Winner } from './roles/types';

/** Points: a win for your team, plus a bonus when you are still alive at the end. Losers get nothing. */
export const POINTS = { win: 2, survivor: 1 } as const;
const MAX_HIGHLIGHTS = 10;
const MAX_ROWS = 40;
const MAX_TEXT = 60;

export interface ScoreRow {
  id: string;
  name: string;
  games: number;
  wins: number;
  points: number;
}

export interface Highlight {
  /** 1-based game number within the evening. */
  game: number;
  winner: Winner;
  title: string;
  name: string;
  detail: string;
}

export interface Scoreboard {
  /** Finished games with a winner. */
  games: number;
  rows: ScoreRow[];
  /** The latest few games, oldest first. */
  highlights: Highlight[];
}

export const EMPTY_SCOREBOARD: Scoreboard = { games: 0, rows: [], highlights: [] };

type Night = Extract<GameSummary['history'][number], { kind: 'night' }>;
type Candidate = Omit<Highlight, 'game' | 'winner'>;

const nights = (s: GameSummary): Night[] => s.history.filter((e): e is Night => e.kind === 'night');
const nameOf = (s: GameSummary, id: string | null) => s.players.find((p) => p.id === id)?.name ?? 'someone';
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function candidates(s: GameSummary, winner: Winner): Candidate[] {
  const out: Candidate[] = [];
  const detective = s.players.find((p) => p.role === 'detective');
  const doctor = s.players.find((p) => p.role === 'doctor');

  const jester = s.players.find((p) => p.role === 'jester');
  if (winner === 'jester' && jester) out.push({ title: 'Fool of Blackwood', name: jester.name, detail: 'Talked the town into voting them out.' });

  const sacrifice = nights(s).find((n) => n.outcome.kind === 'killed' && n.target && n.outcome.playerId !== n.target);
  if (sacrifice && sacrifice.outcome.kind === 'killed') {
    out.push({ title: 'Ultimate Sacrifice', name: nameOf(s, sacrifice.outcome.playerId), detail: `Took the bullet for ${nameOf(s, sacrifice.target)} on Night ${sacrifice.night}.` });
  }

  const reveal = s.history.find((e) => e.kind === 'reveal');
  if (reveal && reveal.kind === 'reveal') out.push({ title: 'Voice of the Town', name: nameOf(s, reveal.playerId), detail: 'Revealed themselves as Mayor, and their vote counted twice.' });

  const found = nights(s).filter((n) => {
    const r = n.investigation;
    return r?.kind === 'verdict' && s.players.find((p) => p.id === r.targetId)?.team === 'mafia';
  }).length;
  if (detective && found > 0) out.push({ title: 'Sharpest Detective', name: detective.name, detail: `Unmasked ${plural(found, 'Mafioso', 'of the Family')}.` });

  const saves = nights(s).filter((n) => n.outcome.kind === 'saved').length;
  if (doctor && saves > 0) out.push({ title: 'Guardian Angel', name: doctor.name, detail: `Saved ${plural(saves, 'life', 'lives')}.` });

  const received = new Map<string, number>();
  for (const e of s.history) {
    if (e.kind !== 'day') continue;
    for (const round of e.rounds) for (const v of round.votes) if (v.votedFor) received.set(v.votedFor, (received.get(v.votedFor) ?? 0) + 1);
  }
  const [topId, topVotes] = [...received.entries()].sort((a, b) => b[1] - a[1])[0] ?? [];
  if (topId && topVotes! >= 2) out.push({ title: 'Most Suspected', name: nameOf(s, topId), detail: `Drew ${plural(topVotes!, 'vote', 'votes')} over the evening.` });

  const first = nights(s).find((n) => n.outcome.kind === 'killed');
  if (first && first.outcome.kind === 'killed') out.push({ title: 'First to Fall', name: nameOf(s, first.outcome.playerId), detail: `The first victim, on Night ${first.night}.` });

  const standing = s.players.find((p) => p.alive) ?? s.players[0];
  out.push({ title: 'Last One Standing', name: standing?.name ?? '', detail: 'Saw the story through to the end.' });
  return out;
}

/** One superlative for a finished game: the first candidate in priority order that differs from the previous title. */
export function pickHighlight(summary: GameSummary, winner: Winner, game: number, previousTitle?: string): Highlight {
  const list = candidates(summary, winner);
  const pick = list.find((c) => c.title !== previousTitle) ?? list[0]!;
  return { game, winner, ...pick };
}

/**
 * Adds a finished game. Games without a winner (host ended them) change nothing. `present`, when given, limits
 * scoring to players still in the room, so a guest who left does not collect points.
 */
export function recordGame(board: Scoreboard, summary: GameSummary, winner: Winner | null, present?: ReadonlySet<string>): Scoreboard {
  if (!winner) return board;
  const rows = new Map(board.rows.map((r) => [r.id, { ...r }]));
  for (const p of summary.players) {
    if (present && !present.has(p.id)) continue;
    const row = rows.get(p.id) ?? { id: p.id, name: p.name, games: 0, wins: 0, points: 0 };
    row.name = p.name;
    row.games += 1;
    // The Jester wins alone: a Jester win scores for the Jester only, and every other player is a loser.
    if (winner === 'jester' ? p.role === 'jester' : p.team === winner) {
      row.wins += 1;
      row.points += POINTS.win + (p.alive ? POINTS.survivor : 0);
    }
    rows.set(p.id, row);
  }
  const game = board.games + 1;
  const highlight = pickHighlight(summary, winner, game, board.highlights.at(-1)?.title);
  return {
    games: game,
    rows: [...rows.values()].sort(compareRows).slice(0, MAX_ROWS),
    highlights: [...board.highlights, highlight].slice(-MAX_HIGHLIGHTS),
  };
}

const compareRows = (a: ScoreRow, b: ScoreRow) => b.points - a.points || b.wins - a.wins || a.name.localeCompare(b.name);

/** Rows best first (points, then wins, then name). */
export const rankedRows = (board: Scoreboard): ScoreRow[] => [...board.rows].sort(compareRows);

const count = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < 100_000;
const text = (v: unknown): v is string => typeof v === 'string' && v.length <= MAX_TEXT;

/** Re-validates a stored board (a damaged or hand-edited snapshot must not smuggle odd values into views). */
export function parseScoreboard(raw: unknown): Scoreboard {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return { ...EMPTY_SCOREBOARD, rows: [], highlights: [] };
  const r = raw as Record<string, unknown>;
  const rows = (Array.isArray(r.rows) ? r.rows : []).flatMap((x): ScoreRow[] => {
    const row = x as Partial<ScoreRow> | null;
    return row && text(row.id) && row.id && text(row.name) && count(row.games) && count(row.wins) && count(row.points)
      ? [{ id: row.id, name: row.name, games: row.games, wins: row.wins, points: row.points }]
      : [];
  });
  const highlights = (Array.isArray(r.highlights) ? r.highlights : []).flatMap((x): Highlight[] => {
    const h = x as Partial<Highlight> | null;
    return h && count(h.game) && (h.winner === 'town' || h.winner === 'mafia' || h.winner === 'jester') && text(h.title) && text(h.name) && text(h.detail)
      ? [{ game: h.game, winner: h.winner, title: h.title, name: h.name, detail: h.detail }]
      : [];
  });
  return { games: count(r.games) ? r.games : 0, rows: rows.slice(0, MAX_ROWS), highlights: highlights.slice(-MAX_HIGHLIGHTS) };
}
