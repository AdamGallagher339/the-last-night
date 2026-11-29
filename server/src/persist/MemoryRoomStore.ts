import { parseSnapshot, type RoomSnapshot, type RoomStore } from './types';

/** In-process store: the default fake for tests and for running without Redis. Entries expire like Redis keys. */
export class MemoryRoomStore implements RoomStore {
  private readonly entries = new Map<string, { json: string; expiresAt: number }>();

  constructor(private readonly now: () => number = Date.now) {}

  async save(code: string, snapshot: RoomSnapshot, ttlMs: number): Promise<void> {
    this.entries.set(code, { json: JSON.stringify(snapshot), expiresAt: this.now() + ttlMs });
  }

  async loadAll(): Promise<RoomSnapshot[]> {
    const out: RoomSnapshot[] = [];
    for (const [code, entry] of this.entries) {
      if (entry.expiresAt <= this.now()) {
        this.entries.delete(code);
        continue;
      }
      const snapshot = parseSnapshot(entry.json);
      if (snapshot) out.push(snapshot);
    }
    return out;
  }

  async delete(code: string): Promise<void> {
    this.entries.delete(code);
  }

  /** The stored JSON text, for tests that check what is (not) written. */
  raw(code: string): string | undefined {
    return this.entries.get(code)?.json;
  }
}
