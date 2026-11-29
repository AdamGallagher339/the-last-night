import type { RoleDefinition } from './types';

export const bodyguard = {
  id: 'bodyguard',
  team: 'town',
  name: 'Bodyguard',
  objective: 'Keep the town alive and help it vote out every Mafia member.',
  ability: 'Each night you guard one other living player. If the Mafia strike them, you die in their place and they live.',
  instructions: 'Choose who to guard tonight. A Doctor protecting that player saves you both. You may not guard yourself.',
  nightAction: 'guard',
} as const satisfies RoleDefinition;
