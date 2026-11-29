import { devices, expect, test, type Browser, type Locator, type Page } from '@playwright/test';
import { port } from './support/ports';
import { io, type Socket } from 'socket.io-client';

// Phones: iPhone 13 geometry/touch, run on the installed Chromium (the descriptor's default browser is WebKit).
const { defaultBrowserType: _ignored, ...iphone } = devices['iPhone 13'];
const BASE = `http://localhost:${port(3100)}`;

/** A host socket authenticated with the loopback-only host key; collects every public view it is sent. */
async function connectHost(request: import('@playwright/test').APIRequestContext) {
  const { hostKey } = await (await request.get('/api/host-key')).json();
  const socket: Socket = io(`${BASE}/host`, { auth: { hostKey } });
  const publicViews: unknown[] = [];
  const state = { code: '', players: [] as { id: string }[] };
  socket.on('lobby:view', (v: { code: string; players: { id: string }[] }) => ((state.code = v.code), (state.players = v.players)));
  socket.on('game:public', (v: unknown) => publicViews.push(v));
  await expect.poll(() => state.code, { timeout: 10_000 }).not.toBe('');
  // Specs share one server and one active room: clear anyone an earlier spec left behind.
  for (const p of [...state.players]) socket.emit('host:removePlayer', { playerId: p.id });
  await expect.poll(() => state.players.length, { timeout: 10_000 }).toBe(0);
  return { socket, state, publicViews };
}

async function joinPhone(browser: Browser, code: string, name: string): Promise<Page> {
  const page = await (await browser.newContext(iphone)).newPage();
  await page.goto(`/join/${code}`);
  await page.getByTestId('name-input').fill(name);
  await page.getByTestId('join-button').click();
  await expect(page.getByTestId('self-name')).toHaveText(name);
  return page;
}

/** Resolves with the first page for which `locator(page)` becomes visible. */
async function firstWith(pages: Page[], locator: (p: Page) => Locator, timeout = 20_000): Promise<Page> {
  return Promise.any(pages.map(async (p) => (await locator(p).waitFor({ state: 'visible', timeout }), p)));
}

const noHorizontalScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test('player game: reveal, night panels, sleep-screen privacy, morning, discussion, vote', async ({ browser, request }) => {
  test.setTimeout(120_000);
  const host = await connectHost(request);
  const names = ['Alice', 'Bertie', 'Clara', 'Dmitri', 'Elsie'];
  const phones: Page[] = [];
  try {
    for (const n of names) phones.push(await joinPhone(browser, host.state.code, n));
    await expect.poll(() => host.publicViews.length).toBe(0);

    host.socket.emit('host:startGame');

    // Every phone starts the private cinematic reveal.
    await Promise.all(phones.map((p) => expect(p.getByTestId('role-reveal')).toBeVisible()));

    // Night, Mafia phase: exactly one phone shows the Mafia panel; the other four show the same sleep screen.
    const mafia = await firstWith(phones, (p) => p.getByTestId('mafia-panel'));
    const others = phones.filter((p) => p !== mafia);
    expect(await noHorizontalScroll(mafia)).toBe(true);
    const sleepers = await Promise.all(others.map(async (p) => (await p.getByTestId('sleep-screen').waitFor({ state: 'visible' }), p)));
    const sleepHtml = await Promise.all(sleepers.map((p) => p.getByTestId('sleep-screen').evaluate((el) => el.outerHTML)));
    expect(new Set(sleepHtml).size).toBe(1); // identical for civilians, doctor and detective
    const boxes = await Promise.all(sleepers.map((p) => p.getByTestId('sleep-screen').boundingBox()));
    expect(new Set(boxes.map((b) => `${b!.width}x${b!.height}`)).size).toBe(1);
    expect(await noHorizontalScroll(sleepers[0]!)).toBe(true);

    // The Mafia pick a victim and confirm; the clock is cut to 10 s.
    await mafia.getByTestId('chat-input').fill('Not tonight, boys. Tonight.');
    await mafia.getByTestId('send').click();
    await expect(mafia.getByTestId('mafia-chat')).toContainText('Not tonight');
    await mafia.locator('[data-testid^="option-"]').first().click();
    await mafia.getByTestId('confirm').click();
    // A lone Mafia's confirm locks the kill: the panel shows the agreed deed, then the phase ends 10 s later.
    await expect(mafia.getByTestId('locked')).toContainText('The deed is agreed');
    await expect(mafia.getByTestId('mafia-panel')).toBeHidden({ timeout: 15_000 });

    // Doctor phase, then Detective phase: each acting role gets its own panel.
    const doctor = await firstWith(phones, (p) => p.getByTestId('doctor-panel'));
    await doctor.locator('[data-testid^="option-"]').first().click();
    await expect(doctor.getByTestId('protecting')).toContainText('You will watch over');
    const detective = await firstWith(phones, (p) => p.getByTestId('detective-panel'));
    await detective.locator('[data-testid^="option-"]').first().click();
    await detective.getByTestId('investigate').click();
    await expect(detective.getByTestId('detective-result')).toBeVisible();

    // The host (TV) socket never saw a role, a night action or a result before game over.
    const hostJson = JSON.stringify(host.publicViews);
    expect(hostJson).not.toMatch(/"role"|"summary":\{|detective-result|lockedTarget|"picks"/);

    // Morning: the TV announces the outcome; living phones only say "Look to the screen"; a victim sees the dead screen.
    await firstWith(phones, (p) => p.getByTestId('morning'));
    const dead = phones.filter(() => true);
    await expect
      .poll(async () => (await Promise.all(dead.map((p) => p.getByTestId('dead-screen').count()))).reduce((a, b) => a + b, 0), { timeout: 10_000 })
      .toBeLessThanOrEqual(1);

    // Discussion: reminder and timer; reloading a phone restores the game (resume).
    const talker = await firstWith(phones, (p) => p.getByTestId('discussion'));
    await expect(talker.getByText('Talk it over. Voting begins soon.')).toBeVisible();
    await expect(talker.getByTestId('countdown')).toBeVisible();
    await talker.reload();
    await expect(talker.getByTestId('player-game')).toBeVisible({ timeout: 10_000 });

    // Voting: every living phone votes through the confirm dialog; the round closes with public results.
    const voters = await Promise.all(phones.map(async (p) => ((await p.getByTestId('dead-screen').count()) === 0 ? p : null)));
    const living = voters.filter((p): p is Page => p !== null);
    await Promise.all(living.map((p) => p.getByTestId('vote-panel').waitFor({ state: 'visible', timeout: 40_000 })));
    for (const [i, p] of living.entries()) {
      await p.locator('[data-testid^="option-"]').first().click();
      await expect(p.getByRole('dialog')).toBeVisible();
      await p.getByTestId('vote-confirm').click();
      // The last vote closes the round at once, so only earlier voters see the locked state.
      if (i < living.length - 1) await expect(p.getByTestId('vote-locked')).toContainText('Your vote is cast');
    }
    // After the (possibly tied → runoff) vote closes, the elimination screen shows who voted for whom.
    const result = await firstWith(phones, (p) => p.getByTestId('vote-results'), 40_000);
    await expect(result.getByTestId('tally')).toBeVisible();
  } finally {
    host.socket.close();
    await Promise.all(phones.map((p) => p.context().close()));
  }
});
