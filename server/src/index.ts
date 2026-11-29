import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app';
import { createHostKey } from './hostKey';
import { loadConfig } from './config';
import { systemClock } from './game/clock';
import { scaledClock } from './game/fastClock';
import { createRateLimiter } from './online/rateLimit';
import { createPersistence } from './persist/Persistence';
import { createStore } from './persist/createStore';
import { RoomManager } from './room/RoomManager';
import { installProcessGuards } from './safe';
import { startTts } from './tts';
import { attachTransport } from './transport';

installProcessGuards();
const config = loadConfig();
const online = config.mode === 'online';
const clientDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');

const MAX_ROOMS = 50;
const IDLE_ROOM_MS = 2 * 60 * 60 * 1000;
const hostKey = createHostKey();
const manager = new RoomManager({
  joinBaseUrl: config.joinBaseUrl,
  ...(online ? { maxRooms: MAX_ROOMS, idleMs: IDLE_ROOM_MS } : {}),
});
const limiter = createRateLimiter({ max: 5, windowMs: 10 * 60 * 1000 });
const http = createServer(
  createApp({
    ...config,
    clientDir,
    hostKey,
    tts: startTts(config.ttsEnabled),
    online: online ? { manager, limiter, baseUrl: config.joinBaseUrl } : undefined,
  }),
);
const transport = attachTransport(http, {
  manager,
  hostKey,
  online,
  clock: config.fast > 1 ? scaledClock(systemClock, config.fast) : undefined,
});
if (online) manager.startSweeper();

// Optional: with REDIS_URL set (online only) rooms and games are saved, and restored here before anyone connects.
const store = createStore(process.env, online);
if (store) {
  const persistence = createPersistence({ store, manager, games: transport.games, ttlMs: IDLE_ROOM_MS });
  await persistence.restore();
  persistence.start();
  console.log('[persist] Room store enabled: games survive restarts.');
  process.once('SIGTERM', () => {
    const grace = new Promise((resolve) => setTimeout(resolve, 3000));
    void Promise.race([persistence.stop(), grace]).finally(() => process.exit(0));
  });
}
if (config.fast > 1) console.warn(`TLN_FAST: game timers run ${config.fast}x faster (testing only).`);

http.listen(config.port, config.host, () => {
  const line = '='.repeat(52);
  console.log(`\n${line}\n  THE LAST NIGHT${online ? ' (online)' : ''}\n${line}`);
  if (online) {
    console.log(`  Host screen: ${config.joinBaseUrl}/host`);
    console.log('  Players join by scanning the QR code on the host screen.');
  } else {
    console.log(`  Host screen (this laptop):  http://localhost:${config.port}/host`);
    console.log(`  Players join on their phones: ${config.joinBaseUrl}/join`);
  }
  console.log(`${line}\n`);
});
