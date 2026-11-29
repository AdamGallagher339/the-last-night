const KEY = 'tln.vibrate';

/** Vibration is a per-phone convenience: default on, saved in localStorage, which can throw (private mode, blocked data). */
export function loadVibratePref(): boolean {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
}

export function saveVibratePref(on: boolean): void {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    /* not persisted: the choice still holds for this session */
  }
}

/** iOS Safari has no `navigator.vibrate`; everything vibration-related is skipped (and hidden) there. */
export const canVibrate = (): boolean => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
