import { EventEmitter } from 'node:events';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EVENTS } from '@tln/shared';
import { priv, pub } from '../player/testkit';
import { usePlayerGame } from './usePlayerGame';

/** Minimal socket double: real EventEmitter for server→client, a recorder for client→server. */
function fakeSocket() {
  const ee = new EventEmitter();
  const receive = ee.emit.bind(ee);
  const sent: unknown[][] = [];
  const socket = Object.assign(ee, { connected: true, emit: (...a: unknown[]) => void sent.push(a) });
  const fire = (event: string, ...args: unknown[]) => act(() => void receive(event, ...args));
  return { socket: socket as never, fire, sent };
}

describe('usePlayerGame', () => {
  it('stores public and private views and clears them on game:closed', () => {
    const s = fakeSocket();
    const { result } = renderHook(() => usePlayerGame(s.socket));
    expect(result.current.pub).toBeNull();
    s.fire(EVENTS.gamePublic, pub({ phase: 'mafia' }));
    s.fire(EVENTS.gamePrivate, priv('mafia'));
    expect(result.current.pub?.phase).toBe('mafia');
    expect(result.current.priv?.role.id).toBe('mafia');
    s.fire(EVENTS.gameClosed);
    expect(result.current.pub).toBeNull();
    expect(result.current.priv).toBeNull();
  });

  it('emits the right event for every action', () => {
    const s = fakeSocket();
    const { result } = renderHook(() => usePlayerGame(s.socket));
    act(() => {
      result.current.actions.chat('hello');
      result.current.actions.pick('bob');
      result.current.actions.confirm();
      result.current.actions.protect('cy');
      result.current.actions.investigate('dee');
      result.current.actions.vote('eve');
    });
    expect(s.sent).toEqual([
      [EVENTS.mafiaChat, { text: 'hello' }],
      [EVENTS.mafiaPick, { targetId: 'bob' }],
      [EVENTS.mafiaConfirm],
      [EVENTS.doctorProtect, { targetId: 'cy' }],
      [EVENTS.detectiveInvestigate, { targetId: 'dee' }],
      [EVENTS.voteCast, { targetId: 'eve' }],
    ]);
  });

  it('surfaces in-game server errors and lets the player dismiss them', () => {
    const s = fakeSocket();
    const { result } = renderHook(() => usePlayerGame(s.socket));
    s.fire(EVENTS.error, { code: 'wrong-phase', message: 'Too late.' });
    expect(result.current.error?.message).toBe('Too late.');
    act(() => result.current.dismissError());
    expect(result.current.error).toBeNull();
  });
});
