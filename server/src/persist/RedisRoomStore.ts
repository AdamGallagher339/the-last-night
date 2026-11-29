import type { Redis } from 'ioredis';
import { parseSnapshot, type RoomSnapshot, type RoomStore } from './types';

/** The few commands we use, so a fake can stand in for a real client. */
export type RedisLike = Pick<Redis, 'set' | 'get' | 'del' | 'scan'> & { quit?: () => Promise<unknown> };

/** Redis-compatible store (Render Key Value, Upstash, a local Redis). One key per room, with a TTL. */
export class RedisRoomStore implements RoomStore {
  constructor(
    private readonly redis: RedisLike,
    private readonly prefix = 'tln:room:',
  ) {}

  async save(code: string, snapshot: RoomSnapshot, ttlMs: number): Promise<void> {
    await this.redis.set(this.prefix + code, JSON.stringify(snapshot), 'PX', Math.max(1, Math.floor(ttlMs)));
  }

  async loadAll(): Promise<RoomSnapshot[]> {
    const keys: string[] = [];
    let cursor = '0';
    do {
      const [next, batch] = await this.redis.scan(cursor, 'MATCH', `${this.prefix}*`, 'COUNT', 100);
      cursor = next;
      keys.push(...batch);
    } while (cursor !== '0');
    const out: RoomSnapshot[] = [];
    for (const key of new Set(keys)) {
      const snapshot = parseSnapshot(await this.redis.get(key));
      if (snapshot) out.push(snapshot);
    }
    return out;
  }

  async delete(code: string): Promise<void> {
    await this.redis.del(this.prefix + code);
  }

  async close(): Promise<void> {
    await this.redis.quit?.();
  }
}
