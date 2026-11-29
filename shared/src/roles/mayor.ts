import type { RoleDefinition } from './types';

export const mayor = {
  id: 'mayor',
  team: 'town',
  name: 'Mayor',
  objective: 'Survive, and help the town vote out every Mafia member.',
  ability: 'Once, by day, you may reveal yourself to the whole town. From then on your vote counts double.',
  instructions: 'You have no night ability. Reveal only when the extra weight is worth the target on your back: everyone will see it, the Mafia too.',
  nightAction: 'none',
  dayAction: 'reveal',
} as const satisfies RoleDefinition;
