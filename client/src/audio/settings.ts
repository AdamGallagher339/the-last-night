/** Host sound settings: three volumes and a mute switch, persisted in localStorage (never required to work). */
export interface AudioSettings {
  master: number;
  music: number;
  sfx: number;
  muted: boolean;
  /** Host narrator: on/off, its own volume, and the chosen voice: `kokoro:<id>` or a browser voice name (null = automatic). */
  narrator: boolean;
  narratorVolume: number;
  voice: string | null;
}

export const STORAGE_KEY = 'tln.audio.v1';

/** Quiet by default: the party is in one room and the TV is usually close to people. */
export const DEFAULT_SETTINGS: AudioSettings = { master: 0.7, music: 0.6, sfx: 0.8, muted: false, narrator: true, narratorVolume: 0.9, voice: null };

type ReadStore = Pick<Storage, 'getItem'>;
type WriteStore = Pick<Storage, 'setItem'>;

function browserStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null; // blocked or private mode
  }
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const volume = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? clamp01(v) : fallback);

/** `storage === undefined` means the browser's localStorage; `null` means none. */
export function loadSettings(storage?: ReadStore | null): AudioSettings {
  try {
    const store = storage === undefined ? browserStorage() : storage;
    const raw = store?.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const data: unknown = JSON.parse(raw);
    if (typeof data !== 'object' || data === null) return { ...DEFAULT_SETTINGS };
    const o = data as Record<string, unknown>;
    return {
      master: volume(o.master, DEFAULT_SETTINGS.master),
      music: volume(o.music, DEFAULT_SETTINGS.music),
      sfx: volume(o.sfx, DEFAULT_SETTINGS.sfx),
      muted: typeof o.muted === 'boolean' ? o.muted : DEFAULT_SETTINGS.muted,
      narrator: typeof o.narrator === 'boolean' ? o.narrator : DEFAULT_SETTINGS.narrator,
      narratorVolume: volume(o.narratorVolume, DEFAULT_SETTINGS.narratorVolume),
      voice: typeof o.voice === 'string' && o.voice ? o.voice : null,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: AudioSettings, storage?: WriteStore | null): void {
  try {
    const store = storage === undefined ? browserStorage() : storage;
    store?.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    /* storage unavailable: the settings simply do not persist */
  }
}

/** Per-bus trims keep music underneath effects. Slider value is squared so the low end is usable. */
const TRIM = { master: 1, music: 0.5, sfx: 0.9 } as const;

export function busLevels(s: AudioSettings): { master: number; music: number; sfx: number; narrator: number } {
  return {
    master: s.muted ? 0 : s.master * s.master * TRIM.master,
    music: s.music * s.music * TRIM.music,
    sfx: s.sfx * s.sfx * TRIM.sfx,
    narrator: s.narratorVolume,
  };
}

/** While the narrator speaks, the music bus drops to this share of its level. */
export const DUCK_LEVEL = 0.35;
