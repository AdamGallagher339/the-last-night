import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app';
import { createHostKey } from './hostKey';
import { loadConfig } from './config';
import { systemClock } from './game/clock';
import { scaledClock } from './game/fastClock';
import { installProcessGuards } from './safe';
import { startTts } from './tts';
import { attachTransport } from './transport';

installProcessGuards();
const config = loadConfig();
const clientDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');

const hostKey = createHostKey();
const http = createServer(createApp({ ...config, clientDir, hostKey, tts: startTts() }));
attachTransport(http, {
  joinBaseUrl: `http://${config.publicHost}:${config.port}`,
  hostKey,
  clock: config.fast > 1 ? scaledClock(systemClock, config.fast) : undefined,
});
if (config.fast > 1) console.warn(`TLN_FAST: game timers run ${config.fast}x faster (testing only).`);

http.listen(config.port, config.host, () => {
  const line = '='.repeat(52);
  console.log(`\n${line}\n  THE LAST NIGHT\n${line}`);
  console.log(`  Host screen (this laptop):  http://localhost:${config.port}/host`);
  console.log(`  Players join on their phones: http://${config.publicHost}:${config.port}/join`);
  console.log(`${line}\n`);
});
