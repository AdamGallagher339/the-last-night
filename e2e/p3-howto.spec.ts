import { expect, test } from '@playwright/test';
import { setupGame } from './support/qa';

test.setTimeout(180_000);

const SIZES = [
  { width: 1280, height: 720 },
  { width: 1920, height: 1080 },
  { width: 3840, height: 2160 },
];
const LOBBY_CONTROLS = ['qr', 'room-code', 'join-url', 'player-list', 'settings-bar', 'difficulty', 'start', 'howto-open'];

/**
 * P3.5: the TV attract loop starts after ~20 s of no interaction, cycles rule cards in the spare band, and never
 * overlaps the QR, room code, guest list or Start button at 720p, 1080p and 4K. The phone rules sheet fits at 360 px.
 */
test('how to play: TV attract loop never overlaps lobby controls; phone sheet fits 360 px', async ({ browser }) => {
  const qa = await setupGame(browser, 3900, 5, 'difficult', false, '0');
  const tv = await (await browser.newContext({ viewport: SIZES[0]!, baseURL: qa.base })).newPage();
  try {
    await tv.goto('/host');
    await expect(tv.getByTestId('room-code')).toBeVisible();
    await expect(tv.getByTestId('howto-loop')).toHaveCount(0); // quiet at first

    await expect(tv.getByTestId('howto-loop')).toBeVisible({ timeout: 30_000 }); // after ~20 s idle
    await expect(tv.getByTestId('howto-card')).toContainText(/secret role/i);

    for (const size of SIZES) {
      await tv.setViewportSize(size);
      await expect(tv.getByTestId('howto-loop'), `loop visible at ${size.width}`).toBeVisible();
      const card = (await tv.getByTestId('howto-card').boundingBox())!;
      for (const id of LOBBY_CONTROLS) {
        const box = await tv.getByTestId(id).boundingBox();
        if (!box) continue;
        const apart = card.x + card.width <= box.x + 1 || box.x + box.width <= card.x + 1 || card.y + card.height <= box.y + 1 || box.y + box.height <= card.y + 1;
        expect(apart, `${id} must not overlap the card at ${size.width}x${size.height}`).toBe(true);
      }
      expect(card.x + card.width).toBeLessThanOrEqual(size.width);
      expect(card.y + card.height).toBeLessThanOrEqual(size.height);
      const overflow = await tv.evaluate(() => ({ x: document.documentElement.scrollWidth > innerWidth, y: document.documentElement.scrollHeight > innerHeight }));
      expect(overflow).toEqual({ x: false, y: false });
    }

    // Any interaction hides it; the button opens it full-screen and Esc closes.
    await tv.mouse.move(10, 10);
    await expect(tv.getByTestId('howto-loop')).toHaveCount(0);
    await tv.getByTestId('howto-open').click();
    await expect(tv.getByTestId('howto-overlay')).toContainText(/secret role/i);
    await tv.keyboard.press('Escape');
    await expect(tv.getByTestId('howto-overlay')).toHaveCount(0);

    // Phone: the sheet in the lobby, at 360 px, with Difficult's clue rules and only this room's roles.
    const phone = qa.members[0]!.page;
    await phone.setViewportSize({ width: 360, height: 740 });
    await phone.getByTestId('howto-link').click();
    const sheet = phone.getByTestId('howto-sheet');
    await expect(sheet).toContainText(/not alone/i);
    await expect(sheet).not.toContainText(/Bodyguard|Mayor|Jester/);
    expect(await sheet.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await phone.getByTestId('howto-close').click();
    await expect(sheet).toHaveCount(0);

    // Off once the game starts.
    qa.host.emit('host:startGame');
    await expect.poll(qa.phase, { timeout: 10_000 }).toBe('intro');
    await expect(tv.getByTestId('howto-loop')).toHaveCount(0);
    await expect(tv.getByTestId('howto-open')).toHaveCount(0);
  } finally {
    await qa.stop();
  }
});
