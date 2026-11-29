import { useEffect } from 'react';

/**
 * Keeps the phone's screen awake while `active` (a game is running). Feature-detected: unsupported means nothing happens
 * and nothing is shown. Browsers drop the lock when the tab is hidden, so it is requested again on return.
 */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || typeof navigator === 'undefined' || !navigator.wakeLock) return;
    let sentinel: WakeLockSentinel | null = null;
    let stopped = false;
    const drop = () => {
      const old = sentinel;
      sentinel = null;
      old?.release().catch(() => undefined);
    };
    const acquire = async () => {
      try {
        const next = await navigator.wakeLock.request('screen');
        if (stopped) next.release().catch(() => undefined);
        else (drop(), (sentinel = next));
      } catch {
        /* denied (low battery, no gesture): the phone just locks as usual */
      }
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') void acquire();
    };
    void acquire();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      stopped = true;
      document.removeEventListener('visibilitychange', onVisible);
      drop();
    };
  }, [active]);
}
