import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import express from 'express';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { STATIC_NARRATION_LINES, toSpeech } from '@tln/shared';
import { createTtsService } from './service';
import { ttsRouter } from './route';
import { warmUp } from './warmup';
import type { TtsEngine } from './types';

class FakeEngine implements TtsEngine {
  id = 'fake-q8';
  state: 'loading' | 'ready' | 'failed' = 'ready';
  calls: Array<{ text: string; voice: string }> = [];
  active = 0;
  maxActive = 0;
  status() {
    return this.state;
  }
  async synthesize(text: string, voice: string) {
    this.calls.push({ text, voice });
    this.active++;
    this.maxActive = Math.max(this.maxActive, this.active);
    await new Promise((r) => setTimeout(r, 15));
    this.active--;
    return Buffer.from(`RIFF-${voice}-${text}`);
  }
}

let engine: FakeEngine;
let server: Server;
let base: string;
let dir: string;
const KEY = 'host-key-123';

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tln-tts-'));
  engine = new FakeEngine();
  const service = createTtsService({ engine, cacheDir: dir });
  const app = express();
  app.use('/api/tts', ttsRouter({ service, hostKey: KEY }));
  await new Promise<void>((r) => (server = app.listen(0, r)));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/tts`;
});
afterAll(() => new Promise((r) => server.close(r)));
beforeEach(() => {
  engine.state = 'ready';
  engine.calls = [];
  engine.maxActive = 0;
  fs.rmSync(dir, { recursive: true, force: true });
});

const get = (q: string, key: string | null = KEY) => fetch(`${base}${q}`, { headers: key ? { 'x-host-key': key } : {} });
const url = (text: string, voice = 'bf_emma') => `?voice=${voice}&text=${encodeURIComponent(text)}`;

describe('GET /api/tts', () => {
  it('rejects a missing or wrong host key with 403 and never synthesises', async () => {
    expect((await get(url('Hello.'), null)).status).toBe(403);
    expect((await get(url('Hello.'), 'nope')).status).toBe(403);
    expect((await get('/status', null)).status).toBe(403);
    expect(engine.calls).toHaveLength(0);
  });

  it('returns audio/wav for a valid request', async () => {
    const res = await get(url('Hello there.'));
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('audio/wav');
    expect(Buffer.from(await res.arrayBuffer()).toString()).toBe('RIFF-bf_emma-Hello there.');
  });

  it('rejects unknown voices, empty text and over-long text with 400', async () => {
    expect((await get(url('Hi.', '../../etc'))).status).toBe(400);
    expect((await get(url('Hi.', 'am_adam'))).status).toBe(400);
    expect((await get(url(''))).status).toBe(400);
    expect((await get('?voice=bf_emma')).status).toBe(400);
    expect((await get(url('x'.repeat(301)))).status).toBe(400);
    expect((await get(url('x'.repeat(300)))).status).toBe(200);
    expect(engine.calls).toHaveLength(1);
  });

  it('answers 503 with Retry-After while the model loads or has failed', async () => {
    engine.state = 'loading';
    const res = await get(url('Hi.'));
    expect(res.status).toBe(503);
    expect(Number(res.headers.get('retry-after'))).toBeGreaterThan(0);
    engine.state = 'failed';
    expect((await get(url('Hi.'))).status).toBe(503);
    expect((await (await get('/status')).json()).state).toBe('failed');
  });

  it('serves repeated lines from the disk cache, even while the model is loading', async () => {
    await get(url('Same line.'));
    engine.state = 'loading';
    const res = await get(url('Same line.'));
    expect(res.status).toBe(200);
    expect(engine.calls).toHaveLength(1);
    expect((await get(url('Same line.', 'af_heart'))).status).toBe(503); // other voice is not cached
  });

  it('shares one synthesis between identical concurrent requests and runs jobs one at a time', async () => {
    const same = await Promise.all([get(url('Twice.')), get(url('Twice.')), get(url('Twice.'))]);
    expect(same.map((r) => r.status)).toEqual([200, 200, 200]);
    expect(engine.calls).toHaveLength(1);
    engine.calls = [];
    await Promise.all(['a one.', 'a two.', 'a three.'].map((t) => get(url(t))));
    expect(engine.calls).toHaveLength(3);
    expect(engine.maxActive).toBe(1);
  });

  it('rejects when synthesis throws (the route turns that into 503)', async () => {
    const bad: TtsEngine = { id: 'x', status: () => 'ready', synthesize: () => Promise.reject(new Error('boom')) };
    const svc = createTtsService({ engine: bad, cacheDir: dir });
    await expect(svc.render('bf_emma', 'Hi.')).rejects.toThrow();
  });
});

describe('warm-up', () => {
  it('renders each static line once for the default voice and skips cached ones', async () => {
    const svc = createTtsService({ engine, cacheDir: dir });
    await warmUp(svc, 'bf_emma');
    const spoken = new Set(STATIC_NARRATION_LINES.map(toSpeech));
    expect(engine.calls.map((c) => c.text).sort()).toEqual([...spoken].sort());
    engine.calls = [];
    await warmUp(svc, 'bf_emma');
    expect(engine.calls).toHaveLength(0);
  });

  it('never throws when synthesis fails', async () => {
    engine.state = 'failed';
    await expect(warmUp(createTtsService({ engine, cacheDir: dir }), 'bf_emma')).resolves.toBeUndefined();
  });
});
