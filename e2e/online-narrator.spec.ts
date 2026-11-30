import type { ChildProcess } from 'node:child_process';
import { expect, test, type Page } from '@playwright/test';
import { port } from './support/ports';
import { startServer } from './support/qa';

const phone = { viewport: { width: 390, height: 844 } };
const PORT = port(3104);
const BASE = `http://localhost:${PORT}`;
const NAMES = ['Alice', 'Bertie', 'Clara', 'Dmitri', 'Elsie'];

/** Its own hosted-mode server (the shared ones are laptop mode, or run at real speed), timers 4x faster. */
let server: ChildProcess;
test.beforeAll(async () => void (server = await startServer(PORT, { TLN_MODE: 'online', PUBLIC_URL: BASE, TLN_FAST: '4' })));
test.afterAll(() => void server?.kill());

/** Counts what the host page really does: clips decoded for playback and browser-voice utterances. */
const SPY = () => {
  const w = window as unknown as { __decoded: number; __webSpoken: number };
  w.__decoded = 0;
  w.__webSpoken = 0;
  const decode = AudioContext.prototype.decodeAudioData;
  AudioContext.prototype.decodeAudioData = function (this: AudioContext, ...args: Parameters<typeof decode>) {
    w.__decoded++;
    return decode.apply(this, args);
  } as typeof decode;
  const speak = speechSynthesis.speak.bind(speechSynthesis);
  speechSynthesis.speak = (u) => (w.__webSpoken++, speak(u));
};

const count = (page: Page, key: '__decoded' | '__webSpoken') => page.evaluate((k) => (window as unknown as Record<string, number>)[k]!, key);

test('online: the pre-recorded Lily clips are fetched from /narration and played through the intro, the night and the morning', async ({ browser }) => {
  test.setTimeout(150_000);
  const host = await (await browser.newContext({ viewport: { width: 1920, height: 1080 }, baseURL: BASE })).newPage();
  const requests: string[] = [];
  host.on('request', (r) => requests.push(new URL(r.url()).pathname));
  await host.addInitScript(SPY);
  await host.goto('/host');
  await expect(host.getByTestId('room-code')).toBeVisible();
  const code = (await host.getByTestId('room-code').textContent())!.trim();
  for (const name of NAMES) {
    const p = await (await browser.newContext({ ...phone, baseURL: BASE })).newPage();
    await p.goto(`/join/${code}`);
    await p.getByTestId('name-input').fill(name);
    await p.getByTestId('join-button').click();
    await expect(p.getByTestId('self-name')).toHaveText(name);
  }
  // Sound is enabled by a click when the browser starts the audio context suspended.
  const enable = host.getByTestId('enable-sound');
  if (await enable.isVisible()) await enable.click();
  await expect(host.getByTestId('start')).toBeEnabled();
  await host.getByTestId('start').click();

  // Intro: the first lines are spoken from clips.
  await expect(host.locator('[data-testid="scene"][data-scene="intro"]')).toBeVisible();
  await expect.poll(() => count(host, '__decoded'), { timeout: 20_000 }).toBeGreaterThan(0);
  // ...through the night and the morning, until the town is awake (discussion): every line on the way is a clip.
  await expect(host.locator('[data-testid="scene"][data-scene="discussion"]')).toBeVisible({ timeout: 120_000 });
  const clipRequests = requests.filter((p) => /^\/narration\/[0-9a-f]{16}\.mp3$/.test(p));
  expect(requests).toContain('/narration/manifest.json');
  expect(clipRequests.length).toBeGreaterThanOrEqual(8);
  await expect.poll(() => count(host, '__decoded')).toBeGreaterThanOrEqual(8);
  expect(await count(host, '__webSpoken')).toBe(0); // no browser voice needed
  expect(requests.some((p) => p.includes('host-key') || p.startsWith('/api/tts'))).toBe(false); // online never asks for the laptop's key or live TTS
});
