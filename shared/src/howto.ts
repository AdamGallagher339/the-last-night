/**
 * The one source of the rules text shown on the TV attract loop and the phone rules sheet.
 * Built from the role registry and the room's public settings, so it cannot drift from the real game.
 * Rules only: never who holds a role.
 */
import type { Difficulty } from './views';
import { getRole, type RoleDefinition, type RoleId } from './roles';
import { ROLE_TOGGLES, formatSeconds, type GameSettings } from './settings';

export interface HowToCard {
  id: string;
  title: string;
  text: string;
}

/** The roles in this room: the four always dealt, then each switched-on extra. */
export function roleGlossary(settings: GameSettings): RoleDefinition[] {
  const ids: RoleId[] = ['mafia', 'detective', 'doctor', 'civilian', ...ROLE_TOGGLES.filter((r) => settings[r])];
  return ids.map(getRole);
}

export function buildHowTo(settings: GameSettings, difficulty: Difficulty): HowToCard[] {
  const extras = ROLE_TOGGLES.filter((r) => settings[r]).map(getRole);
  const cards: HowToCard[] = [
    { id: 'roles', title: 'Your secret role', text: 'Everyone gets a secret role on their phone. Peek at it any time with “My role”.' },
    { id: 'night', title: 'Night: the Mafia strike', text: 'At night the Mafia choose a victim in secret — all must agree, or nobody dies.' },
    { id: 'helpers', title: 'Night: Doctor and Detective', text: 'The Doctor protects one player. The Detective investigates one player.' },
    { id: 'day', title: 'Day: the vote', text: 'By day, argue it out and vote someone out. A tie goes to a runoff; a second tie spares everyone.' },
    { id: 'win', title: 'How the game ends', text: `Town wins when the Mafia are gone. The Mafia win when they equal everyone else left.${settings.jester ? ' The Jester wins alone if the town votes them out.' : ''}` },
    ...extras.map((r) => ({ id: `role-${r.id}`, title: `${r.name} (optional role)`, text: `${r.objective} ${r.ability}` })),
    {
      id: 'timers',
      title: 'The clock',
      text: `Mafia ${formatSeconds(settings.familySeconds)}, Doctor and Detective ${formatSeconds(settings.nightSeconds)}, discussion ${formatSeconds(settings.discussionSeconds)}, each vote ${formatSeconds(settings.voteSeconds)}.`,
    },
  ];
  if (difficulty === 'difficult') {
    cards.push({
      id: 'difficult',
      title: 'Difficult mode',
      text: 'The Detective gets clues, not verdicts: “not alone” means that person was the Mafia’s victim or the Doctor’s patient; “not home” means Mafia or Doctor; “a quiet night” means anyone else.',
    });
  }
  return cards;
}
