import { Redis } from 'ioredis';
import { RedisRoomStore } from './RedisRoomStore';
import type { RoomStore } from './types';

/** Env vars that may hold the Redis connection string (Render Key Value is wired as `REDIS_URL`). */
export function redisUrlFrom(env: NodeJS.ProcessEnv): string | undefined {
  return env.REDIS_URL?.trim() || env.KEY_VALUE_URL?.trim() || undefined;
}

/**
 * The store for this process, or undefined to stay purely in memory (laptop mode, or online without Redis).
 * The client never throws into the game: bounded timeouts, and a single log line per outage.
 */
export function createStore(env: NodeJS.ProcessEnv, online: boolean, log: (message: string) => void = console.warn): RoomStore | undefined {
  const url = online ? redisUrlFrom(env) : undefined;
  if (!url) return undefined;
  const redis = new Redis(url, {
    lazyConnect: false,
    maxRetriesPerRequest: 1,
    connectTimeout: 5000,
    commandTimeout: 5000,
    retryStrategy: (attempt) => Math.min(30_000, 500 * 2 ** Math.min(attempt, 6)),
  });
  let down = false;
  redis.on('error', (error: Error) => {
    if (down) return;
    down = true;
    log(`[persist] Redis unavailable (${error.message}); games stay in memory until it returns.`);
  });
  redis.on('ready', () => {
    if (down) log('[persist] Redis is back.');
    down = false;
  });
  return new RedisRoomStore(redis);
}
