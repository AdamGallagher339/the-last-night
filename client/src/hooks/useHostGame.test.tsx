import { act, renderHook } from '@testing-library/react';
import { EventEmitter } from 'node:events';
import { describe, expect, it, vi } from 'vitest';
import { EVENTS } from '@tln/shared';
import { fixture } from '../host/testing/fixtures';
import { useHostGame } from './useHostGame';
import type { AppSocket } from './useSocket';

describe('useHostGame', () => {
  it('tracks game:public and clears on game:closed', () => {
    const s = new EventEmitter();
    const { result } = renderHook(() => useHostGame(s as unknown as AppSocket));
    expect(result.current.game).toBeNull();
    act(() => void s.emit(EVENTS.gamePublic, fixture('intro')));
    expect(result.current.game?.phase).toBe('intro');
    act(() => void s.emit(EVENTS.gamePublic, fixture('mafia')));
    expect(result.current.game?.phase).toBe('mafia');
    act(() => void s.emit(EVENTS.gameClosed));
    expect(result.current.game).toBeNull();
  });

  it('returnToLobby emits host:returnToLobby', () => {
    const emitted: string[] = [];
    const s = Object.assign(new EventEmitter(), { emit: (e: string) => emitted.push(e) });
    const { result } = renderHook(() => useHostGame(s as unknown as AppSocket));
    result.current.returnToLobby();
    expect(emitted).toEqual([EVENTS.hostReturnToLobby]);
  });
});

describe('useHostGame admin', () => {
  it('each admin action emits exactly its host event; removePlayer carries the id', () => {
    const emitted: unknown[][] = [];
    const s = Object.assign(new EventEmitter(), { emit: (...a: unknown[]) => emitted.push(a) });
    const { result } = renderHook(() => useHostGame(s as unknown as AppSocket));
    const a = result.current.admin;
    a.pause();
    a.resume();
    a.restartPhase();
    a.skipCinematic();
    a.advancePhase();
    a.cancelAction();
    a.endGame();
    a.restartGame();
    a.removePlayer('p1');
    expect(emitted).toEqual([
      [EVENTS.hostPause],
      [EVENTS.hostResume],
      [EVENTS.hostRestartPhase],
      [EVENTS.hostSkipCinematic],
      [EVENTS.hostAdvancePhase],
      [EVENTS.hostCancelAction],
      [EVENTS.hostEndGame],
      [EVENTS.hostRestartGame],
      [EVENTS.hostRemovePlayer, { playerId: 'p1' }],
    ]);
  });
  it('shows a game:notice for a few seconds', () => {
    vi.useFakeTimers();
    const s = new EventEmitter();
    const { result } = renderHook(() => useHostGame(s as unknown as AppSocket));
    act(() => void s.emit(EVENTS.gameNotice, { text: 'Ann has left Blackwood.' }));
    expect(result.current.notice).toBe('Ann has left Blackwood.');
    act(() => void vi.advanceTimersByTime(8_000));
    expect(result.current.notice).toBeNull();
    vi.useRealTimers();
  });
  it('forgets the game on (re)connect so a restarted server shows its new lobby', () => {
    const s = new EventEmitter();
    const { result } = renderHook(() => useHostGame(s as unknown as AppSocket));
    act(() => void s.emit(EVENTS.gamePublic, fixture('mafia')));
    expect(result.current.game).not.toBeNull();
    act(() => void s.emit('connect'));
    expect(result.current.game).toBeNull();
  });
});
