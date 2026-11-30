import { expect, test } from '@playwright/test';
import { goTo, setupGame } from './support/qa';
import { port } from './support/ports';

test.setTimeout(120_000);

/**
 * P2.1: the host changes the discussion timer and the Mafia count in the lobby (through the TV UI), starts, and the TV
 * countdown, the role distribution and the phones' role cards all reflect them. Own server on its own port, real-time clock.
 */
test('lobby settings: discussion 1:30 and two Mafia reach the game, the TV countdown and the phones', async ({ browser }) => {
  const qa = await setupGame(browser, port(3800), 5, 'normal', false, '0');
  const tv = await (await browser.newContext({ viewport: { width: 1920, height: 1080 }, baseURL: qa.base })).newPage();
  try {
    await tv.goto('/host');
    await expect(tv.getByTestId('room-code')).toBeVisible();
    await expect(tv.getByTestId('settings-summary')).toContainText('discussion 3 min');

    await tv.getByTestId('settings-open').click();
    for (let i = 0; i < 3; i++) await tv.getByTestId('setting-discussionSeconds-down').click(); // 180 → 90
    await expect(tv.getByTestId('setting-discussionSeconds-value')).toHaveText('1:30 min');
    await tv.getByTestId('setting-familySize-up').click(); // Auto → 1
    await tv.getByTestId('setting-familySize-up').click(); // → 2
    await expect(tv.getByTestId('setting-familySize-value')).toHaveText('2');
    await expect(tv.getByTestId('settings-mafia-effect')).toContainText('2');
    await tv.getByTestId('settings-close').click();

    // The lobby tells everyone the rules, and a phone sees the same numbers.
    await expect(tv.getByTestId('settings-summary')).toContainText('discussion 1:30 min');
    await expect(tv.getByTestId('settings-summary')).toContainText('Mafia: 2');

    qa.host.emit('host:startGame');
    await expect.poll(qa.phase, { timeout: 10_000 }).toBe('intro');
    expect(qa.view().settings).toMatchObject({ discussionSeconds: 90, familySize: 2 });

    // Role reveal: two Mafia among five; the Mafia phones tell their own night turn and everyone the day timers.
    const roles: string[] = [];
    for (const m of qa.members) {
      const card = m.page.getByTestId('role-card');
      await card.waitFor({ timeout: 15_000 });
      roles.push((await card.getAttribute('data-role'))!);
      await expect(m.page.getByTestId('timer-note')).toContainText('Discussion lasts 1 minute 30 seconds');
    }
    expect(roles.filter((r) => r === 'mafia')).toHaveLength(2);
    expect(roles.filter((r) => r === 'detective' || r === 'doctor')).toHaveLength(2);
    const mafiaPhone = qa.members[roles.indexOf('mafia')]!;
    await expect(mafiaPhone.page.getByTestId('timer-note')).toContainText('You have 1 minute each night.');

    // The TV countdown in the day uses the chosen length.
    await goTo(qa, 'discussion');
    await expect(tv.locator('[data-scene="discussion"]')).toBeVisible();
    const label = (await tv.getByTestId('countdown').getAttribute('aria-label'))!;
    const seconds = Number(label.match(/\d+/)![0]);
    expect(seconds).toBeLessThanOrEqual(92);
    expect(seconds).toBeGreaterThan(75);
  } finally {
    await tv.context().close();
    await qa.stop();
  }
});

test('the settings can no longer be changed once the game has started', async ({ browser }) => {
  const qa = await setupGame(browser, port(3801), 5, 'normal', false, '0');
  try {
    qa.host.emit('host:startGame');
    await expect.poll(qa.phase, { timeout: 10_000 }).toBe('intro');
    const errors: string[] = [];
    qa.host.on('error', (e: { code: string }) => errors.push(e.code));
    qa.host.emit('host:setSettings', { discussionSeconds: 60 });
    await expect.poll(() => errors).toContain('wrong-phase');
    expect(qa.view().settings.discussionSeconds).toBe(180);
  } finally {
    await qa.stop();
  }
});
