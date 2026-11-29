export type KokoroStatus = 'unknown' | 'loading' | 'ready' | 'unavailable';

/** What the Narrator needs from the server's Kokoro voice. */
export interface KokoroClient {
  status(): KokoroStatus;
  subscribe(cb: () => void): () => void;
  /** The WAV for one line, or null when the server cannot render it right now (loading, failed, offline). Never throws. */
  fetchWav(text: string, voice: string, signal?: AbortSignal): Promise<ArrayBuffer | null>;
  dispose(): void;
}

const POLL_MS = 3000;

/**
 * Talks to `/api/tts` with the host key (read once from the loopback-only `/api/host-key`).
 * Polls `/api/tts/status` until the model is ready so the sound panel can show "narrator voice loading".
 */
export class HttpKokoroClient implements KokoroClient {
  private state: KokoroStatus = 'unknown';
  private listeners = new Set<() => void>();
  private key: Promise<string | null> | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private disposed = false;

  constructor(private readonly doFetch: typeof fetch = (...a) => fetch(...a)) {
    this.poll();
  }

  status(): KokoroStatus {
    return this.state;
  }

  subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => void this.listeners.delete(cb);
  }

  private hostKey(): Promise<string | null> {
    this.key ??= this.doFetch('/api/host-key')
      .then(async (r) => (r.ok ? ((await r.json()) as { hostKey: string }).hostKey : null))
      .catch(() => null);
    return this.key;
  }

  private set(next: KokoroStatus): void {
    if (next === this.state) return;
    this.state = next;
    for (const cb of [...this.listeners]) cb();
  }

  private poll = async (): Promise<void> => {
    if (this.disposed) return;
    try {
      const key = await this.hostKey();
      if (!key) return this.set('unavailable');
      const r = await this.doFetch('/api/tts/status', { headers: { 'x-host-key': key } });
      const s = r.ok ? ((await r.json()) as { state: string }).state : 'failed';
      this.set(s === 'ready' ? 'ready' : s === 'loading' ? 'loading' : 'unavailable');
    } catch {
      this.set('unavailable');
    }
    if (!this.disposed && this.state !== 'ready' && this.state !== 'unavailable') this.timer = setTimeout(this.poll, POLL_MS);
  };

  async fetchWav(text: string, voice: string, signal?: AbortSignal): Promise<ArrayBuffer | null> {
    try {
      const key = await this.hostKey();
      if (!key) return null;
      const r = await this.doFetch(`/api/tts?voice=${encodeURIComponent(voice)}&text=${encodeURIComponent(text)}`, { headers: { 'x-host-key': key }, signal });
      if (!r.ok) return null;
      return await r.arrayBuffer();
    } catch {
      return null;
    }
  }

  dispose(): void {
    this.disposed = true;
    if (this.timer) clearTimeout(this.timer);
    this.listeners.clear();
  }
}
