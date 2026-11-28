import { spawn, type ChildProcess } from 'node:child_process';
import { expect, test, type Browser, type Page } from '@playwright/test';

const phone = { viewport: { width: 390, height: 844 } };
const PORT = 3102;
const BASE = `http://localhost:${PORT}`;

/** Own server (like host-game.spec): a started game cannot be reset by other specs. Real-time timers, so pausing is easy to see. */
let server: ChildProcess;
test.beforeAll(async () => {
  server = spawn(process.execPath, ['--import', 'tsx', 'src/index.ts'], { cwd: 'server', env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
  for (let i = 0; i < 60; i++) {
    if (await fetch(`${BASE}/api/info`).then((r) => r.ok, () => false)) return;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('e2e server did not start');
});
test.afterAll(() => void server?.kill());

async function joinAs(browser: Browser, code: string, name: string): Promise<Page> {
  const page = await (await browser.newContext({ ...phone, baseURL: BASE })).newPage();
  await page.goto(`/join/${code}`);
  await page.getByTestId('name-input').fill(name);
  await page.getByTestId('join-button').click();
  await expect(page.getByTestId('self-name')).toHaveText(name);
  return page;
}

const box = async (page: Page, testId: string) => (await page.getByTestId(testId).boundingBox())!;
const overlaps = (a: { x: number; y: number; width: number; height: number }, b: typeof a) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

test.describe.serial('host administration', () => {
  let host: Page;
  let phones: Page[] = [];

  test('lobby: the sound controls never overlap the start button at 1920x1080 or 1280x720', async ({ browser }) => {
    host = await (await browser.newContext({ viewport: { width: 1920, height: 1080 }, baseURL: BASE })).newPage();
    await host.goto('/host');
    await expect(host.getByTestId('enable-sound')).toBeVisible();
    for (const size of [{ width: 1920, height: 1080 }, { width: 1280, height: 720 }]) {
      await host.setViewportSize(size);
      const start = await box(host, 'start');
      const hint = await box(host, 'min-hint');
      for (const id of ['enable-sound', 'audio-toggle', 'connection']) {
        const b = await box(host, id);
        expect(overlaps(b, start), `${id} vs start at ${size.width}`).toBe(false);
        expect(overlaps(b, hint), `${id} vs hint at ${size.width}`).toBe(false);
      }
      expect(overlaps(await box(host, 'enable-sound'), await box(host, 'connection')), `sound vs status at ${size.width}`).toBe(false);
    }
    await host.setViewportSize({ width: 1920, height: 1080 });
  });

  test('the admin menu opens by icon and by key, and pause/resume show on the TV and a phone', async ({ browser }) => {
    const code = (await host.getByTestId('room-code').textContent())!.trim();
    for (const name of ['Alice', 'Bertie', 'Clara', 'Dmitri', 'Elsie']) phones.push(await joinAs(browser, code, name));
    await host.getByTestId('start').click();
    await expect(host.locator('[data-testid="scene"][data-scene="intro"]')).toBeVisible();

    // The admin menu is not in the lobby, appears in game, and shows the shortcut hint.
    await expect(host.getByTestId('admin-menu')).toHaveCount(0);
    await host.getByTestId('admin-toggle').click();
    await expect(host.getByTestId('admin-menu')).toBeVisible();
    await expect(host.getByTestId('admin-hint')).toContainText('A');
    await expect(host.getByTestId('admin-menu')).not.toContainText(/mafia|detective|doctor|civilian/i);
    await host.keyboard.press('Escape');
    await expect(host.getByTestId('admin-menu')).toHaveCount(0);
    await host.keyboard.press('a');
    await expect(host.getByTestId('admin-menu')).toBeVisible();

    await host.getByTestId('admin-pause').click();
    await expect(host.getByTestId('paused-overlay')).toContainText('THE STORY IS PAUSED');
    await expect(phones[0]!.getByTestId('paused-overlay')).toContainText('THE STORY IS PAUSED');
    const frozen = await host.getByTestId('paused-remaining').textContent();
    await host.waitForTimeout(2500);
    expect(await host.getByTestId('paused-remaining').textContent()).toBe(frozen);
    expect(await phones[0]!.getByTestId('paused-overlay').textContent()).toContain(frozen!);

    await host.getByTestId('admin-resume').click();
    await expect(host.getByTestId('paused-overlay')).toHaveCount(0);
    await expect(phones[0]!.getByTestId('paused-overlay')).toHaveCount(0);
  });

  test('skip scene moves the story on; restart game returns everyone to the lobby', async () => {
    await host.keyboard.press('a');
    await host.getByTestId('admin-skip').click();
    await expect(host.getByText('THE TOWN IS FALLING ASLEEP...')).toBeVisible({ timeout: 10_000 });

    await host.keyboard.press('a');
    await host.getByTestId('admin-restart-game').click();
    await host.getByTestId('admin-confirm').click();

    await expect(host.getByTestId('start')).toBeEnabled({ timeout: 10_000 });
    await expect(host.getByTestId('player')).toHaveCount(5);
    for (const p of phones) await expect(p.getByTestId('self-name')).toBeVisible();
    await expect(host.getByTestId('admin-toggle')).toHaveCount(0);
  });
});
