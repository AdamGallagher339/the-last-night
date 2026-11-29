import type { GameState } from './state';

export type GameAction =
  | { type: 'mafia:chat'; text: string }
  | { type: 'ghost:chat'; text: string }
  | { type: 'mafia:pick'; targetId: string }
  | { type: 'mafia:confirm' }
  | { type: 'doctor:protect'; targetId: string }
  | { type: 'detective:investigate'; targetId: string }
  | { type: 'bodyguard:guard'; targetId: string }
  | { type: 'mayor:reveal' }
  | { type: 'vote:cast'; targetId: string };

export type EngineErrorCode =
  | 'no-such-player'
  | 'dead'
  | 'forbidden'
  | 'wrong-phase'
  | 'bad-target'
  | 'bad-request'
  | 'already-acted'
  | 'rate-limited'
  | 'paused';

export interface EngineFail {
  ok: false;
  code: EngineErrorCode;
  message: string;
}
export type ActionResult = { ok: true; state: GameState } | EngineFail;

export const fail = (code: EngineErrorCode, message: string): EngineFail => ({ ok: false, code, message });
