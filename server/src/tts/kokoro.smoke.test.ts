import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { KokoroEngine } from './kokoroEngine';

/** Loads the real Kokoro model (downloads ~330 MB (fp32; q8 is ~90 MB) on first run). Opt in with TLN_TTS_SMOKE=1. */
describe.skipIf(process.env.TLN_TTS_SMOKE !== '1')('Kokoro smoke', () => {
  it('synthesises a short line to a real WAV and logs timings', async () => {
    const dtype = (process.env.TLN_TTS_DTYPE as 'q8' | 'fp32') || 'fp32';
    const engine = new KokoroEngine(path.resolve(__dirname, '../../../.cache/models'), dtype);
    const t0 = Date.now();
    await engine.start();
    const load = Date.now() - t0;
    expect(engine.status()).toBe('ready');
    const lines = ['The town is awake.', 'Behind its quiet streets and beautiful storefronts, something sinister has taken hold.'];
    const times: number[] = [];
    let wav: Buffer = Buffer.alloc(0);
    for (const l of lines) {
      const t = Date.now();
      wav = await engine.synthesize(l, 'bf_lily');
      times.push(Date.now() - t);
    }
    expect(wav.subarray(0, 4).toString()).toBe('RIFF');
    expect(wav.subarray(8, 12).toString()).toBe('WAVE');
    const out = path.join(process.env.TLN_TTS_OUT || os.tmpdir(), `kokoro-smoke-${dtype}.wav`);
    fs.writeFileSync(out, wav);
    console.log(`[smoke] dtype=${dtype} load=${load}ms synth=${times.join('ms, ')}ms lastWav=${wav.length}B -> ${out}`);
  }, 600_000);
});
