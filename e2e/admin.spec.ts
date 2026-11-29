import type { ChildProcess } from 'node:child_process';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { port } from './support/ports';
import { startServer } from './support/qa';

const phone = { viewport: { width: 390, height: 844 } };
const PORT = port(3102);
const BASE = `http://localhost:${PORT}`;

/** Own server (like host-game.spec): a started game cannot be reset by other specs. Real-time timers, so pausing is easy to see. */
let server: ChildProcess;
test.beforeAll(async () => void (server = await startServer(PORT, { TLN_FAST: '0', TLN_TTS: 'off' })));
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
    await expect(host.getByTestId('start')).toBeVisible(); // the lobby (and its connection status) is up before anything is measured
    for (const size of [{ width: 1920, height: 1080 }, { width: 1280, height: 720 }]) {
      await host.setViewportSize(size);
      const start = await box(host, 'start');
      const hint = await box(host, 'min-hint');
      for (const id of ['enable-sound', 'audio-toggle', 'connection']) {
        if (!(await host.getByTestId(id).count())) continue; // the Enable sound button goes away once the browser lets audio start
        const b = await box(host, id);
        expect(overlaps(b, start), `${id} vs start at ${size.width}`).toBe(false);
        expect(overlaps(b, hint), `${id} vs hint at ${size.width}`).toBe(false);
      }
      if (await host.getByTestId('enable-sound').count()) expect(overlaps(await box(host, 'enable-sound'), await box(host, 'connection')), `sound vs status at ${size.width}`).toBe(false);
    }

    // Game settings (P2.1), at every TV size: the rules line and its button clear Difficulty, Start, the hint and the tray and stay inside
    // the frame; the overlay fits and never touches the tray. (Opening it enables sound, so it runs after the sound checks above.)
    for (const size of [{ width: 1920, height: 1080 }, { width: 1280, height: 720 }, { width: 3840, height: 2160 }]) {
      await host.setViewportSize(size);
      const bar = await box(host, 'settings-bar');
      for (const id of ['difficulty', 'start', 'min-hint', 'host-tray', 'connection']) {
        expect(overlaps(bar, await box(host, id)), `settings bar vs ${id} at ${size.width}`).toBe(false);
      }
      expect(bar.x + bar.width, `settings bar inside at ${size.width}`).toBeLessThanOrEqual(size.width);
      expect(bar.y + bar.height, `settings bar inside at ${size.width}`).toBeLessThanOrEqual(size.height);
      expect(await host.evaluate(() => document.documentElement.scrollHeight > innerHeight || document.documentElement.scrollWidth > innerWidth)).toBe(false);
      await host.getByTestId('settings-open').click();
      const panel = await box(host, 'settings-panel');
      expect(panel.y, `panel top at ${size.width}`).toBeGreaterThanOrEqual(0);
      expect(panel.y + panel.height, `panel bottom at ${size.width}`).toBeLessThanOrEqual(size.height);
      expect(panel.x + panel.width, `panel right at ${size.width}`).toBeLessThanOrEqual(size.width);
      expect(overlaps(panel, await box(host, 'host-tray')), `panel vs tray at ${size.width}`).toBe(false);
      await expect(host.getByTestId('settings-close')).toBeVisible();
      await host.getByTestId('settings-close').click();
      await expect(host.getByTestId('settings-panel')).toHaveCount(0);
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
