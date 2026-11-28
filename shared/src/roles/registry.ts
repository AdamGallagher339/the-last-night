import { civilian } from './civilian';
import { detective } from './detective';
import { doctor } from './doctor';
import { mafia } from './mafia';
import type { RoleDefinition } from './types';

/**
 * The only place roles are registered. Adding a role = a new file in this folder + one entry here
 * (`RoleId` is derived from this list). Only these four roles exist for now.
 */
const ROLE_LIST = [mafia, detective, doctor, civilian] as const;

export type RoleId = (typeof ROLE_LIST)[number]['id'];

export const ROLES: Readonly<Record<RoleId, RoleDefinition>> = Object.fromEntries(
  ROLE_LIST.map((r) => [r.id, r]),
) as Record<RoleId, RoleDefinition>;

export const ROLE_IDS: readonly RoleId[] = ROLE_LIST.map((r) => r.id);

export const getRole = (id: RoleId): RoleDefinition => ROLES[id];
export const isRoleId = (v: unknown): v is RoleId => typeof v === 'string' && v in ROLES;
