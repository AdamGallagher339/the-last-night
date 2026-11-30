import { expect, test, type Page } from '@playwright/test';
import { goTo, ofRole, setupGame, type Qa } from './support/qa';
import { port } from './support/ports';

test.setTimeout(180_000);
const PORT = () => port(test.info().project.name === 'phone-webkit' ? 3800 : 3850);

const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test('turn cue only on the acting phone; sleeping phones stay identical; no horizontal scroll at 360 px', async ({ browser }) => {
  const qa: Qa = await setupGame(browser, PORT(), 6);
  try {
    const mafia = ofRole(qa, 'mafia');
    const doctor = ofRole(qa, 'doctor')[0]!;
    await goTo(qa, 'mafia');
    for (const m of mafia) await expect(m.page.getByTestId('turn-cue')).toContainText('Your turn');
    for (const m of qa.members.filter((x) => x.role !== 'mafia')) {
      await expect(m.page.getByTestId('sleep-screen')).toBeVisible();
      await expect(m.page.getByTestId('turn-cue')).toHaveCount(0);
    }
    await goTo(qa, 'doctor');
    await expect(doctor.page.getByTestId('turn-cue')).toContainText('Your turn');
    for (const m of mafia) await expect(m.page.getByTestId('turn-cue')).toHaveCount(0);

    // Confirmation is shown on the acting phone only.
    await doctor.page.getByTestId(`option-${doctor.id}`).click();
    await expect(doctor.page.getByTestId('action-toast')).toContainText('Protection set');
    for (const m of qa.members.filter((x) => x !== doctor)) await expect(m.page.getByTestId('action-toast')).toHaveCount(0);

    // 360 px wide: the acting screen and a sleeping screen both fit.
    for (const m of [doctor, mafia[0]!]) {
      await m.page.setViewportSize({ width: 360, height: 740 });
      expect(await noSideScroll(m.page)).toBe(true);
    }
  } finally {
    await qa.stop();
  }
});
