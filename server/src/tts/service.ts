import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { KOKORO_SPEED } from '@tln/shared';
import type { TtsEngine, TtsState } from './types';

/** The model is not ready (still loading, or failed) and the line is not cached. */
export class NotReadyError extends Error {}

export interface TtsService {
  status(): TtsState;
  /** Cached audio for the line, or null. Works even while the model loads. */
  cached(voice: string, text: string): Buffer | null;
  /** Cached or freshly synthesised WAV. One synthesis at a time; identical requests share one job. */
  render(voice: string, text: string): Promise<Buffer>;
}

export function createTtsService({ engine, cacheDir }: { engine: TtsEngine; cacheDir: string }): TtsService {
  const inflight = new Map<string, Promise<Buffer>>();
  let queue: Promise<unknown> = Promise.resolve();

  const fileFor = (voice: string, text: string) => {
    const hash = createHash('sha256').update(`${engine.id}\0${KOKORO_SPEED}\0${voice}\0${text}`).digest('hex').slice(0, 40);
    return path.join(cacheDir, voice, `${hash}.wav`);
  };
  const cached = (voice: string, text: string): Buffer | null => {
    try {
      return fs.readFileSync(fileFor(voice, text));
    } catch {
      return null;
    }
  };

  return {
    status: () => engine.status(),
    cached,
    render(voice, text) {
      const hit = cached(voice, text);
      if (hit) return Promise.resolve(hit);
      if (engine.status() !== 'ready') return Promise.reject(new NotReadyError(engine.status()));
      const key = `${voice}\0${text}`;
      const running = inflight.get(key);
      if (running) return running;
      const job = queue.then(async () => {
        const again = cached(voice, text);
        if (again) return again;
        const wav = await engine.synthesize(text, voice);
        try {
          const file = fileFor(voice, text);
          fs.mkdirSync(path.dirname(file), { recursive: true });
          fs.writeFileSync(file, wav);
        } catch {
          /* a read-only disk just means no caching */
        }
        return wav;
      });
      queue = job.catch(() => undefined);
      inflight.set(key, job);
      const clear = () => void inflight.delete(key);
      job.then(clear, clear);
      return job;
    },
  };
}
