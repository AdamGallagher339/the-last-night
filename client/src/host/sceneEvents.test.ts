import { describe, expect, it, vi } from 'vitest';
import { emitSceneEnter, onSceneEnter } from './sceneEvents';

describe('sceneEvents', () => {
  it('delivers scene entries to subscribers until they unsubscribe', () => {
    const cb = vi.fn();
    const off = onSceneEnter(cb);
    emitSceneEnter({ id: 'mafia', step: 0 });
    off();
    emitSceneEnter({ id: 'doctor', step: 0 });
    expect(cb).toHaveBeenCalledTimes(1);
    expect(cb).toHaveBeenCalledWith({ id: 'mafia', step: 0 });
  });
});
