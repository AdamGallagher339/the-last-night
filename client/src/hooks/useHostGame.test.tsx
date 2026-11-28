import { act, renderHook } from '@testing-library/react';
import { EventEmitter } from 'node:events';
import { describe, expect, it } from 'vitest';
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
