import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app';
import { loadConfig } from './config';
import { attachTransport } from './transport';

const config = loadConfig();
const clientDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');

const http = createServer(createApp({ ...config, clientDir }));
attachTransport(http, { joinBaseUrl: `http://${config.publicHost}:${config.port}` });

http.listen(config.port, config.host, () => {
  const line = '='.repeat(52);
  console.log(`\n${line}\n  THE LAST NIGHT\n${line}`);
  console.log(`  Host screen (this laptop):  http://localhost:${config.port}/host`);
  console.log(`  Players join on their phones: http://${config.publicHost}:${config.port}/join`);
  console.log(`${line}\n`);
});
