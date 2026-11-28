import type { RoleDefinition } from './types';

export const doctor = {
  id: 'doctor',
  team: 'town',
  name: 'Doctor',
  objective: 'Keep the town alive and help it root out the Mafia.',
  ability: 'Each night you protect one living player, yourself included. If the Mafia target them, they survive.',
  instructions: 'Choose who to protect tonight. You will never be told who the Mafia chose.',
  nightAction: 'protect',
} as const satisfies RoleDefinition;
