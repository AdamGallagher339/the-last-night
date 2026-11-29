import { getRole, type RoleId } from '../roles/registry';
import type { Winner } from '../roles/types';
import type { HistoryEvent } from './history';
import type { GameSummary } from './views';

export interface GazetteItem {
  id: string;
  /** "Night 2", "Day 2" or "Notice". */
  label: string;
  text: string;
  kind: 'night' | 'day' | 'note';
}

export interface Gazette {
  masthead: string;
  dateLine: string;
  headline: string;
  items: GazetteItem[];
}

const HEADLINES = { town: 'MAFIA ROUTED', mafia: 'THE FAMILY TAKES BLACKWOOD', jester: 'THE TOWN IS MADE A FOOL', none: 'THE STORY ENDS UNFINISHED' } as const;

type Night = Extract<HistoryEvent, { kind: 'night' }>;
type Day = Extract<HistoryEvent, { kind: 'day' }>;

const votes = (n: number) => `${n} ${n === 1 ? 'vote' : 'votes'}`;

/** The newspaper text for the whole game, built only from the summary (players + history) and the winner. */
export function buildGazette(summary: GameSummary, winner: Winner | null): Gazette {
  const nameOf = (id: string | null) => summary.players.find((p) => p.id === id)?.name ?? 'someone';
  const roleOf = (id: string) => {
    const p = summary.players.find((x) => x.id === id);
    return p ? getRole(p.role as RoleId).name : 'unknown';
  };

  const night = (e: Night): string => {
    if (!e.target) return 'The Family could not agree. The night passed in silence.';
    const victim = nameOf(e.target);
    const parts = [`The Family came for ${victim}.`];
    if (e.outcome.kind === 'killed' && e.outcome.playerId !== e.target) {
      parts.push(`${nameOf(e.outcome.playerId)}, the Bodyguard, stepped into the line of fire and fell in ${victim}'s place.`);
    } else if (e.outcome.kind === 'saved' && e.guard === e.target && e.protect !== e.target) {
      parts.push(`The Bodyguard's guard was matched by the Doctor's care, and nobody was lost.`);
    } else if (e.outcome.kind === 'saved') parts.push(`The Doctor stood guard at the door and ${victim} lived.`);
    else if (e.protect) parts.push(`The Doctor watched over ${nameOf(e.protect)}, but ${victim} did not see the morning.`);
    else parts.push(`${victim} did not see the morning.`);
    return parts.join(' ');
  };
  const detective = (e: Night): string => {
    const r = e.investigation;
    if (!r) return '';
    return r.kind === 'verdict' ? ` The Detective looked into ${r.targetName} and found: ${r.text}.` : ` The Detective looked into ${r.targetName}. ${r.text}`;
  };

  const day = (e: Day): string => {
    const last = e.rounds.at(-1);
    if (!e.eliminatedId || !last) return 'The town could not agree. Nobody was voted out.';
    const top = last.tally[0]?.count ?? 0;
    const second = last.tally[1]?.count ?? 0;
    const who = `${nameOf(e.eliminatedId)} (${roleOf(e.eliminatedId)})`;
    const result = `${who}, ${votes(top)} to ${second}.`;
    const fool = summary.players.find((p) => p.id === e.eliminatedId)?.role === 'jester' ? ' It was the Jester, and the joke was on the town.' : '';
    return (e.rounds.length > 1 ? `A tie sent the town to a runoff, and it voted out ${result}` : `The town voted out ${result}`) + fool;
  };

  const items = summary.history.map((e, i): GazetteItem => {
    const id = `${i}-${e.kind}`;
    switch (e.kind) {
      case 'night':
        return { id, label: `Night ${e.night}`, kind: 'night', text: night(e) + detective(e) };
      case 'day':
        return { id, label: `Day ${e.night}`, kind: 'day', text: day(e) };
      case 'reveal':
        return { id, label: `Day ${e.night}`, kind: 'day', text: `${nameOf(e.playerId)} stood and revealed themselves as the Mayor. Their vote now counts twice.` };
      case 'removed':
        return { id, label: 'Notice', kind: 'note', text: `${e.name} left Blackwood and was struck from the books.` };
      case 'ended':
        return { id, label: 'Notice', kind: 'note', text: 'The host called time. The story ends unfinished.' };
    }
  });

  return { masthead: 'The Blackwood Gazette', dateLine: 'Final Edition', headline: HEADLINES[winner ?? 'none'], items };
}
