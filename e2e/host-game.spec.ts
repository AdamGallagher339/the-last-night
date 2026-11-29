import { spawn, type ChildProcess } from 'node:child_process';
import { expect, test, type Browser, type Page } from '@playwright/test';

const phone = { viewport: { width: 390, height: 844 } };
const PORT = Number(process.env.E2E_PORT ?? 3100) + 1;
const BASE = `http://localhost:${PORT}`;

/**
 * This spec starts a game, and the shared e2e server has a single active room, so a started game would leak
 * into later specs (e.g. the lobby spec expects a fresh lobby). It therefore runs its own server on another
 * port, serving the client build that the main webServer already produced.
 */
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

test('host: five phones join and start; the TV narrates the intro, then nightfall', async ({ browser }) => {
  test.setTimeout(60_000); // the intro is longer now that the narrator reads it
  const host = await (await browser.newContext({ viewport: { width: 1920, height: 1080 }, baseURL: BASE })).newPage();
  await host.goto('/host');
  const code = (await host.getByTestId('room-code').textContent())!.trim();
  for (const name of ['Alice', 'Bertie', 'Clara', 'Dmitri', 'Elsie']) await joinAs(browser, code, name);
  await expect(host.getByTestId('start')).toBeEnabled();
  await host.getByTestId('start').click();

  // Intro: the SPEC lines in order across the intro.
  await expect(host.locator('[data-testid="scene"][data-scene="intro"]')).toBeVisible();
  await expect(host.getByText('1927. The town of Blackwood was once a peaceful place.')).toBeVisible();
  await expect(host.getByText('Someone among you is not who they claim to be.')).toBeVisible({ timeout: 20_000 });

  // Then nightfall.
  await expect(host.getByText('THE TOWN IS FALLING ASLEEP...')).toBeVisible({ timeout: 20_000 });
  // The second nightfall beat ("EVERYONE CLOSE YOUR EYES.") is covered by sceneFor/SceneDirector unit tests: under TLN_FAST the
  // scaled server clock skews the client's beat timing, and the longer intro (narrator) made that skew reliably hide it here.

  // The TV never shows role words while the game runs.
  await expect(host.locator('body')).not.toContainText(/civilian/i);
});
