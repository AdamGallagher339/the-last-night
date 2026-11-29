/** Test fixtures for the phone UI: builders for the public/private views the server sends. */
import { DEFAULT_SETTINGS, getRole, type GamePrivateView, type GamePublicView, type PublicPlayer, type RoleId } from '@tln/shared';
import { vi } from 'vitest';
import type { PlayerActions } from '../hooks/usePlayerGame';

export const NAMES = ['Ann', 'Bob', 'Cy', 'Dee', 'Eve'];

export const players = (dead: string[] = []): PublicPlayer[] =>
  NAMES.map((name) => ({ id: name.toLowerCase(), name, alive: !dead.includes(name.toLowerCase()), connected: true }));

export const pub = (over: Partial<GamePublicView> = {}): GamePublicView => ({
  phase: 'intro',
  endsAt: Date.now() + 30_000,
  paused: false,
  pausedAt: null,
  nightNumber: 1,
  difficulty: 'normal',
  settings: DEFAULT_SETTINGS,
  players: players(),
  morning: null,
  voting: null,
  voteRounds: [],
  elimination: null,
  winner: null,
  revealedMayorId: null,
  summary: null,
  ...over,
});

export const priv = (role: RoleId, over: Partial<GamePrivateView> = {}): GamePrivateView => ({
  playerId: 'ann',
  alive: true,
  role: getRole(role),
  teammates: null,
  mafia: null,
  doctor: null,
  detective: null,
  bodyguard: null,
  mayor: null,
  vote: null,
  ghost: null,
  ...over,
});

export const fakeActions = (): PlayerActions => ({
  chat: vi.fn(),
  ghostChat: vi.fn(),
  pick: vi.fn(),
  confirm: vi.fn(),
  protect: vi.fn(),
  investigate: vi.fn(),
  guard: vi.fn(),
  revealMayor: vi.fn(),
  vote: vi.fn(),
});
