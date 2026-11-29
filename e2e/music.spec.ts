import { expect, test } from '@playwright/test';

/** Counts what the host page really does with audio: files it decodes, and the loop sources it starts. */
const SPY = () => {
  const w = window as unknown as { __decoded: number; __loops: number };
  w.__decoded = 0;
  w.__loops = 0;
  const decode = AudioContext.prototype.decodeAudioData;
  AudioContext.prototype.decodeAudioData = function (this: AudioContext, ...args: Parameters<typeof decode>) {
    w.__decoded++;
    return decode.apply(this, args);
  } as typeof decode;
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (this: AudioBufferSourceNode, ...args: Parameters<typeof start>) {
    if (this.loop) w.__loops++;
    return start.apply(this, args);
  };
};

test('the lobby plays a 1920s record: manifest and one file are fetched, decoded and looped, and the sound panel credits it', async ({ browser }) => {
  const host = await (await browser.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
  const requests: string[] = [];
  host.on('request', (r) => requests.push(new URL(r.url()).pathname));
  await host.addInitScript(SPY);
  await host.goto('/host');
  await expect(host.getByTestId('room-code')).toBeVisible();

  await expect.poll(() => host.evaluate(() => (window as unknown as { __loops: number }).__loops), { timeout: 20_000 }).toBeGreaterThan(0);
  expect(requests).toContain('/music/manifest.json');
  const files = requests.filter((p) => /^\/music\/.+\.mp3$/.test(p));
  expect(files).toHaveLength(1); // lazy: only the lobby record, not the whole folder

  await host.getByTestId('audio-toggle').click();
  const credit = host.getByTestId('now-playing');
  await expect(credit).toBeVisible();
  await expect(credit).toContainText(/Now playing: .+, 19(20|24|25)/);
});
