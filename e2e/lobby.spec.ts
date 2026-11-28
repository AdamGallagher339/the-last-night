import { expect, test, type Browser, type Page } from '@playwright/test';

const phone = { viewport: { width: 390, height: 844 } };

async function joinAs(browser: Browser, code: string, name: string): Promise<Page> {
  const page = await (await browser.newContext(phone)).newPage();
  await page.goto(`/join/${code}`);
  await expect(page.getByTestId('code-input')).toHaveValue(code);
  await page.getByTestId('name-input').fill(name);
  await page.getByTestId('join-button').click();
  await expect(page.getByTestId('self-name')).toHaveText(name);
  return page;
}

test('host lobby: five phones join, Start enables, reload resumes, absent player can be removed', async ({ browser }) => {
  const host = await (await browser.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
  await host.goto('/host');
  await expect(host.getByRole('heading', { name: 'THE LAST NIGHT' })).toBeVisible();
  await expect(host.getByText('Blackwood, 1927')).toBeVisible();
  const code = (await host.getByTestId('room-code').textContent())!.trim();
  expect(code).toMatch(/^[A-HJ-KM-NP-Z2-9]{6}$/);
  await expect(host.getByTestId('join-url')).toContainText(`/join/${code}`);
  await expect(host.getByTestId('player-count')).toHaveText('0 / 20');
  await expect(host.getByTestId('qr')).toBeVisible();
  expect(await host.getByTestId('qr').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(host.getByTestId('start')).toBeDisabled();

  const names = ['Alice', 'Bertie', 'Clara', 'Dmitri', 'Elsie'];
  const pages: Page[] = [];
  for (const [i, name] of names.entries()) {
    pages.push(await joinAs(browser, code, name));
    await expect(host.getByTestId('player').filter({ hasText: name })).toBeVisible();
    await expect(host.getByTestId('player-count')).toHaveText(`${i + 1} / 20`);
    if (i < 4) await expect(host.getByTestId('start')).toBeDisabled();
  }
  await expect(host.getByTestId('start')).toBeEnabled();

  // A phone sees the others and the waiting message.
  await expect(pages[0]!.getByTestId('others')).toContainText('Elsie');
  await expect(pages[0]!.getByTestId('waiting')).toHaveText('The host will begin when everyone has arrived.');

  // Duplicate name is refused with a clear message.
  const dup = await (await browser.newContext(phone)).newPage();
  await dup.goto(`/join/${code}`);
  await dup.getByTestId('name-input').fill('alice');
  await dup.getByTestId('join-button').click();
  await expect(dup.getByTestId('join-error')).toContainText(/taken/i);
  await dup.context().close();

  // Difficulty toggle is visible and reflected.
  await host.getByRole('radio', { name: 'Difficult' }).click();
  await expect(host.getByRole('radio', { name: 'Difficult' })).toHaveAttribute('aria-checked', 'true');
  await expect(host.getByRole('radio', { name: 'Normal' })).toHaveAttribute('aria-checked', 'false');

  // Reload resumes as the same player; the host count does not change.
  await pages[2]!.reload();
  await expect(pages[2]!.getByTestId('self-name')).toHaveText('Clara');
  await expect(host.getByTestId('player-count')).toHaveText('5 / 20');
  await expect(host.getByTestId('player')).toHaveCount(5);
  await expect(host.getByTestId('player').filter({ hasText: 'Clara' })).toHaveAttribute('data-connected', 'true');

  // A player drops: Start disables, host can remove them.
  await pages[4]!.context().close();
  const elsie = host.getByTestId('player').filter({ hasText: 'Elsie' });
  await expect(elsie).toHaveAttribute('data-connected', 'false');
  await expect(host.getByTestId('start')).toBeDisabled();
  await elsie.getByRole('button', { name: 'Remove Elsie' }).click();
  await expect(host.getByTestId('player-count')).toHaveText('4 / 20');
});
