import { act, renderHook } from '@testing-library/react';
import { EventEmitter } from 'node:events';
import { beforeEach, describe, expect, it } from 'vitest';
import { EVENTS } from '@tln/shared';
import { usePlayerLobby } from './usePlayerLobby';
import type { AppSocket } from './useSocket';

/** `emit` from the app is recorded; the test drives the hook by calling `trigger` (server → client). */
class FakeSocket extends EventEmitter {
  connected = true;
  sent: unknown[][] = [];
  trigger(event: string, ...args: unknown[]) {
    super.emit(event, ...args);
  }
  override emit(event: string, ...args: unknown[]) {
    this.sent.push([event, ...args]);
    return true;
  }
}

beforeEach(() => localStorage.clear());

describe('usePlayerLobby after a server restart', () => {
  it('a stale token is cleared, the player is sent back to the join form, and told the game was restarted', () => {
    localStorage.setItem('tln.session', 'stale-token');
    const s = new FakeSocket();
    const { result } = renderHook(() => usePlayerLobby(s as unknown as AppSocket));
    expect(s.sent[0]).toEqual([EVENTS.lobbyResume, { token: 'stale-token' }]);
    act(() => s.trigger(EVENTS.lobbyJoined, { playerId: 'a', name: 'Ann', token: 'stale-token' })); // an earlier session was live
    expect(result.current.self).not.toBeNull();
    act(() => s.trigger(EVENTS.error, { code: 'bad-token', message: 'Your session has expired. Please join again.' }));
    expect(localStorage.getItem('tln.session')).toBeNull();
    expect(result.current.self).toBeNull();
    expect(result.current.restarted).toBe(true);
    expect(result.current.resuming).toBe(false);
  });
  it('a fresh visitor without a token is not told anything', () => {
    const s = new FakeSocket();
    const { result } = renderHook(() => usePlayerLobby(s as unknown as AppSocket));
    expect(result.current.restarted).toBe(false);
  });
  it('joining again clears the notice', () => {
    localStorage.setItem('tln.session', 'stale');
    const s = new FakeSocket();
    const { result } = renderHook(() => usePlayerLobby(s as unknown as AppSocket));
    act(() => s.trigger(EVENTS.error, { code: 'bad-token', message: 'x' }));
    expect(result.current.restarted).toBe(true);
    act(() => s.trigger(EVENTS.lobbyJoined, { playerId: 'a', name: 'Ann', token: 't' }));
    expect(result.current.restarted).toBe(false);
  });
});
