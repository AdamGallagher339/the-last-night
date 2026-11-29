import { clipKey } from '@tln/shared';

/** The pre-recorded narrator clips (`client/public/narration`), shipped with the page so no TTS server is needed. */
export interface ClipLibrary {
  /** True once the manifest has loaded and lists clips (the sound panel uses it to show the narrator controls). */
  readonly hasRecorded: boolean;
  /** Settles when the manifest has been read (so the sound panel can update). */
  readonly loaded?: Promise<unknown>;
  /** The audio for exactly this spoken text in this voice, or null when it was not recorded (or cannot be fetched). Never throws. */
  fetch(text: string, voice: string, signal?: AbortSignal): Promise<ArrayBuffer | null>;
}

interface Manifest {
  voice: string;
  speed: number;
  clips: Record<string, string>;
}

export class HttpClipLibrary implements ClipLibrary {
  private manifest: Promise<Manifest | null>;
  readonly loaded: Promise<unknown>;
  private hasClips = false;

  constructor(private readonly doFetch: typeof fetch = (...a) => fetch(...a)) {
    this.manifest = this.doFetch('/narration/manifest.json', {})
      .then(async (r) => (r.ok ? ((await r.json()) as Manifest) : null))
      .catch(() => null)
      .then((m) => {
        this.hasClips = !!m && Object.keys(m.clips ?? {}).length > 0;
        return this.hasClips ? m : null;
      });
    this.loaded = this.manifest;
  }

  get hasRecorded(): boolean {
    return this.hasClips;
  }

  async fetch(text: string, voice: string, signal?: AbortSignal): Promise<ArrayBuffer | null> {
    try {
      const m = await this.manifest;
      if (!m || m.voice !== voice) return null;
      const file = m.clips[clipKey(m.voice, m.speed, text)];
      if (!file) return null;
      const r = await this.doFetch(`/narration/${file}`, { signal });
      return r.ok ? await r.arrayBuffer() : null;
    } catch {
      return null;
    }
  }
}
