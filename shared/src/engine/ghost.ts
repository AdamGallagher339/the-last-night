import { getRole } from '../roles/registry';
import { fail, type ActionResult, type GameAction } from './actions';
import { MAFIA_CHAT } from './config';
import { clone, isMafia, livingPlayers, type GamePlayer, type GameState, type Phase } from './state';
import type { GhostPrivate } from './views';

const NIGHT_PHASES: readonly Phase[] = ['nightfall', 'mafia', 'doctor', 'detective', 'watch', 'resolution'];

/**
 * Ghost chat: a dead player talks to the other dead. Server-side rules: the sender must be dead, the game must be
 * running, and the same length cap, cleaning and rate limit as the Mafia chat apply. Never touches the Mafia chat.
 */
export function submitGhostChat(
  state: GameState,
  me: GamePlayer,
  action: Extract<GameAction, { type: 'ghost:chat' }>,
  now: number,
): ActionResult {
  if (me.alive) return fail('forbidden', 'Only the dead can speak here.');
  if (state.phase === 'gameOver' || state.phase === 'lobby') return fail('wrong-phase', 'The game is not running.');
  const text = typeof action.text === 'string' ? action.text.replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/\s+/g, ' ').trim() : '';
  if (!text || [...text].length > MAFIA_CHAT.maxLength) {
    return fail('bad-request', `Messages must be 1–${MAFIA_CHAT.maxLength} characters.`);
  }
  const recent = (state.ghostChat.times[me.id] ?? []).filter((t) => now - t < MAFIA_CHAT.windowMs);
  if (recent.length >= MAFIA_CHAT.maxMessages) return fail('rate-limited', 'Slow down: too many messages.');
  const s = clone(state);
  const chat = s.ghostChat;
  chat.times[me.id] = [...recent, now];
  chat.messages.push({ seq: ++chat.seq, playerId: me.id, name: me.name, text, at: now });
  if (chat.messages.length > MAFIA_CHAT.history) chat.messages.shift();
  return { ok: true, state: s };
}

/** What a ghost sees: everyone's role, the live night, the Detective's casebook and the ghost chat. */
export function ghostView(s: GameState): GhostPrivate {
  const night = s.night;
  return {
    roles: s.players.map((p) => {
      const role = getRole(p.role);
      return { playerId: p.id, roleId: role.id, roleName: role.name, team: role.team };
    }),
    chat: s.ghostChat.messages,
    casebook: s.casebook,
    tonight: NIGHT_PHASES.includes(s.phase)
      ? {
          mafia: {
            picks: livingPlayers(s)
              .filter(isMafia)
              .map((m) => ({ playerId: m.id, targetId: night.picks[m.id] ?? null, confirmed: night.confirmed.includes(m.id) })),
            lockedTargetId: night.lockedTarget,
            chat: night.chat,
          },
          protectingId: night.protect,
          guardingId: night.guard ?? null,
          investigation: night.investigation,
        }
      : null,
  };
}
