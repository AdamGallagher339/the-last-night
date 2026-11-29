import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { KokoroEngine, type Dtype } from './kokoroEngine';
import { createTtsService, type TtsService } from './service';

export { ttsRouter } from './route';
export type { TtsService } from './service';

/** Project-local, gitignored: model files (first-run download) and rendered lines. */
const CACHE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../.cache');

/**
 * Builds the narrator service. `enabled` is false for `TLN_TTS=off` (and by default online, see `loadConfig`) (the route then answers 503 and the TV uses the
 * browser voice). Loading happens in the background; this returns immediately.
 */
export function startTts(enabled = true, env: NodeJS.ProcessEnv = process.env): TtsService {
  const engine = new KokoroEngine(path.join(CACHE_ROOT, 'models'), (env.TLN_TTS_DTYPE as Dtype) || 'fp32');
  const service = createTtsService({ engine, cacheDir: path.join(CACHE_ROOT, 'tts') });
  if (enabled) {
    console.log('  Narrator voice: loading in the background (the first start downloads it once, about 330 MB)...');
    void engine.start().then(() => engine.status() === 'ready' && console.log('  Narrator voice: ready.'));
  }
  return service;
}
