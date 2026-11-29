import { expect, test } from '@playwright/test';
import { goTo, readRole, setupGame } from './support/qa';
import { port } from './support/ports';

test.setTimeout(150_000);

/**
 * P3.1: the host switches on Bodyguard, Mayor and Jester in the lobby (through the TV UI). Each is dealt once, the
 * night gets a generic "town sleeps" watch the TV never explains, only the Bodyguard's phone acts in it, and the
 * Mayor's public reveal puts a plaque on the TV.
 */
test('optional roles: toggles, night watch, Mayor reveal', async ({ browser }) => {
  const qa = await setupGame(browser, port(3960), 8, 'normal', false, '0');
  const tv = await (await browser.newContext({ viewport: { width: 1920, height: 1080 }, baseURL: qa.base })).newPage();
  try {
    await tv.goto('/host');
    await expect(tv.getByTestId('room-code')).toBeVisible();
    await expect(tv.getByTestId('settings-extras')).toHaveCount(0);

    await tv.getByTestId('settings-open').click();
    for (const r of ['bodyguard', 'mayor', 'jester']) {
      await expect(tv.getByTestId(`toggle-${r}`)).toHaveAttribute('aria-checked', 'false');
      await tv.getByTestId(`toggle-${r}`).click();
      await expect(tv.getByTestId(`toggle-${r}`)).toHaveAttribute('aria-checked', 'true');
    }
    await tv.getByTestId('settings-close').click();
    await expect(tv.getByTestId('settings-extras')).toContainText('Bodyguard, Mayor, Jester');

    qa.host.emit('host:startGame');
    await expect.poll(qa.phase, { timeout: 10_000 }).toBe('intro');
    await goTo(qa, 'nightfall');
    for (const m of qa.members) m.role = await readRole(m.page);
    for (const r of ['bodyguard', 'mayor', 'jester']) expect(qa.members.filter((m) => m.role === r)).toHaveLength(1);

    // The night watch: generic TV scene, only the Bodyguard's phone has anything to do.
    await goTo(qa, 'watch');
    await expect(tv.locator('[data-scene="watch"]')).toBeVisible();
    await expect(tv.locator('[data-scene="watch"]')).not.toContainText(/guard/i);
    const bodyguard = qa.members.find((m) => m.role === 'bodyguard')!;
    await expect(bodyguard.page.getByTestId('bodyguard-panel')).toBeVisible();
    for (const m of qa.members.filter((x) => x !== bodyguard)) await expect(m.page.getByTestId('sleep-screen')).toBeVisible();

    // The Mayor reveals by day: two taps, then a public plaque on the TV.
    await goTo(qa, 'discussion');
    await expect(tv.getByTestId('mayor-banner')).toHaveCount(0);
    const mayor = qa.members.find((m) => m.role === 'mayor')!;
    if (!qa.view().players.find((p: any) => p.id === mayor.id).alive) return; // the random night may have claimed the Mayor
    await mayor.page.getByTestId('mayor-reveal').click();
    await mayor.page.getByTestId('mayor-reveal').click();
    await expect(tv.getByTestId('mayor-banner')).toContainText(mayor.name);
    await expect(mayor.page.getByTestId('mayor-revealed')).toBeVisible();
  } finally {
    await tv.context().close();
    await qa.stop();
  }
});
