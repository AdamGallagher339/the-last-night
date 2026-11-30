import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { castVotes, goTo, mafiaKill, ofRole, setupGame } from './support/qa';
import { port } from './support/ports';

test.setTimeout(300_000);
const SIZES = [
  { name: '1280x720', width: 1280, height: 720 },
  { name: '1920x1080', width: 1920, height: 1080 },
  { name: '3840x2160', width: 3840, height: 2160 },
];
const OUT = 'docs/testing/tv';

/** Screenshots of the host screen at three TV sizes through a whole game; also asserts nothing scrolls or clips. */
for (const size of SIZES) {
  test(`TV ${size.name}: every scene fits the screen`, async ({ browser }) => {
    mkdirSync(OUT, { recursive: true });
    const qa = await setupGame(browser, port(3700) + SIZES.indexOf(size), 5, 'normal', false, '0');
    const tv = await (await browser.newContext({ viewport: { width: size.width, height: size.height }, baseURL: qa.base })).newPage();
    const shot = async (label: string, scene?: string) => {
      if (scene) await tv.locator(`[data-scene="${scene}"]`).waitFor(); // the right scene, not the outgoing one
      await tv.waitForTimeout(3500); // cross-fade (~1.5 s) plus the text fade-in, fully settled
      const overflow = await tv.evaluate(() => ({ x: document.documentElement.scrollWidth > innerWidth, y: document.documentElement.scrollHeight > innerHeight }));
      expect(overflow, `${label} must not scroll`).toEqual({ x: false, y: false });
      await tv.screenshot({ path: `${OUT}/${size.name}-${label}.jpg`, type: 'jpeg', quality: 72 });
    };
    try {
      await tv.goto('/host');
      await expect(tv.getByTestId('room-code')).toBeVisible();
      await shot('1-lobby');
      qa.host.emit('host:startGame');
      await expect.poll(qa.phase).toBe('intro');
      await shot('2-intro');
      await goTo(qa, 'nightfall');
      await expect(tv.locator('body')).not.toContainText(/mafia|civilian|detective|doctor/i);
      await shot('3-nightfall');
      for (const m of qa.members) m.role = await (async () => {
        await m.page.getByRole('button', { name: /my role/i }).click();
        const r = (await m.page.getByTestId('role-card').getAttribute('data-role'))!;
        await m.page.getByTestId('role-card').click();
        return r;
      })();
      await goTo(qa, 'mafia');
      await shot('4-mafia-turn');
      await mafiaKill(qa, ofRole(qa, 'civilian')[0]!.id);
      await goTo(qa, 'doctor');
      await shot('4b-doctor-turn');
      await goTo(qa, 'detective');
      await shot('4c-detective-turn');
      await goTo(qa, 'morning');
      await shot('5-morning');
      await goTo(qa, 'discussion');
      await shot('6-discussion');
      await goTo(qa, 'voting');
      const voters = qa.members.filter((m) => m.id !== ofRole(qa, 'civilian')[0]!.id);
      const target = ofRole(qa, 'mafia')[0]!; // voting out the Mafia ends the game, so the ending and summary are captured every time
      const votes: Record<string, string> = {};
      for (const v of voters) votes[v.name] = v.name === target.name ? voters.find((o) => o !== v)!.name : target.name;
      await castVotes(qa, votes);
      await expect.poll(qa.phase).toBe('elimination');
      await shot('7-vote-results');
      await shot('8-elimination', 'elimination');
      await goTo(qa, 'gameOver');
      {
        await shot('9-ending', 'townVictory');
        await tv.waitForTimeout(9500); // the summary appears after the victory scene
        await shot('10-summary');
      }
    } finally {
      await tv.context().close();
      await qa.stop();
    }
  });
}

/** Twenty guests is the worst case for portraits: lobby, discussion chips and the open ballot must still fit, at the smallest and largest TV. */
test('TV: twenty portraits fit in the lobby, the discussion and the vote', async ({ browser }) => {
  const qa = await setupGame(browser, 3720, 20, 'normal', false, '0');
  const tv = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, baseURL: qa.base })).newPage();
  const fits = async (label: string) => {
    await tv.waitForTimeout(3500);
    const overflow = await tv.evaluate(() => ({ x: document.documentElement.scrollWidth > innerWidth, y: document.documentElement.scrollHeight > innerHeight }));
    expect(overflow, `${label} must not scroll`).toEqual({ x: false, y: false });
  };
  try {
    await tv.goto('/host');
    await expect(tv.getByTestId('player')).toHaveCount(20);
    await expect(tv.locator('[data-testid="player"] [data-portrait]')).toHaveCount(20);
    for (const size of [{ width: 1280, height: 720 }, { width: 3840, height: 2160 }]) {
      await tv.setViewportSize(size);
      await fits(`lobby ${size.width}`);
    }
    await tv.setViewportSize({ width: 1280, height: 720 });
    qa.host.emit('host:startGame');
    await expect.poll(qa.phase).toBe('intro');
    await goTo(qa, 'discussion');
    await tv.locator('[data-scene="discussion"]').waitFor();
    await expect(tv.locator('[data-testid^="player-"] [data-portrait]')).toHaveCount(20);
    for (const size of [{ width: 1280, height: 720 }, { width: 3840, height: 2160 }]) {
      await tv.setViewportSize(size);
      await fits(`discussion ${size.width}`);
    }
    await goTo(qa, 'voting');
    await tv.locator('[data-scene="voting"]').waitFor();
    await expect(tv.locator('[data-testid^="voter-"] [data-portrait]')).toHaveCount(20);
    for (const size of [{ width: 1280, height: 720 }, { width: 3840, height: 2160 }]) {
      await tv.setViewportSize(size);
      await fits(`voting ${size.width}`);
    }
  } finally {
    await tv.context().close();
    await qa.stop();
  }
});
