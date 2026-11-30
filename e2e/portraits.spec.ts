import { expect, test, type Browser, type Page } from '@playwright/test';

const phone = { viewport: { width: 360, height: 740 } };

async function joinAs(browser: Browser, code: string, name: string, portrait?: string): Promise<Page> {
  const page = await (await browser.newContext(phone)).newPage();
  await page.goto(`/join/${code}`);
  await page.getByTestId('name-input').fill(name);
  if (portrait) await page.getByTestId(`portrait-option-${portrait}`).click();
  await page.getByTestId('join-button').click();
  await expect(page.getByTestId('self-name')).toHaveText(name);
  return page;
}
const faceOn = (scope: ReturnType<Page['getByTestId']>) => scope.locator('[data-portrait]').first().getAttribute('data-portrait');

test('portraits: chosen at the door, dealt when skipped, changeable in the lobby, shown on the TV', async ({ browser }) => {
  const tv = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  await tv.goto('/host');
  const code = (await tv.getByTestId('room-code').textContent())!.trim();

  const ann = await joinAs(browser, code, 'Ann', 'sailor');
  const bob = await joinAs(browser, code, 'Bob'); // skips the picker: the server deals a free one
  await expect(tv.getByTestId('player').filter({ hasText: 'Ann' }).locator('[data-portrait="sailor"]')).toBeVisible();
  const bobFace = await faceOn(tv.getByTestId('player').filter({ hasText: 'Bob' }));
  expect(bobFace).not.toBe('sailor');
  expect(bobFace).not.toBe('unknown');

  // The phone shows my own portrait and the guest list faces; changing is validated by the server and reaches the TV.
  await expect(ann.getByTestId('self-portrait').locator('[data-portrait="sailor"]')).toBeVisible();
  await expect(ann.getByTestId('others').locator(`[data-portrait="${bobFace}"]`)).toBeVisible();
  await ann.getByTestId('portrait-option-banker').click();
  await expect(tv.getByTestId('player').filter({ hasText: 'Ann' }).locator('[data-portrait="banker"]')).toBeVisible();
  await expect(bob.getByTestId('others').locator('[data-portrait="banker"]')).toBeVisible();
  // Another guest may pick the same look (duplicates allowed); it is marked "taken" as a hint.
  await expect(bob.getByTestId('portrait-option-banker')).toHaveAttribute('data-taken', 'true');
  await bob.getByTestId('portrait-option-banker').click();
  await expect(tv.getByTestId('player').filter({ hasText: 'Bob' }).locator('[data-portrait="banker"]')).toBeVisible();

  // The art itself never mentions a role.
  const svgs = await tv.locator('[data-portrait]').evaluateAll((els) => els.map((e) => e.outerHTML).join(''));
  expect(svgs).not.toMatch(/mafia|detective|doctor|civilian/i);
  // 360 px phone: the picker scrolls sideways inside itself; the page does not.
  const overflow = await ann.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  expect(overflow).toBe(false);
});
