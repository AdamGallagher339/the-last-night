import { expect, test, type Browser, type Page } from '@playwright/test';
import { port } from './support/ports';

const phone = { viewport: { width: 390, height: 844 } };

async function newHost(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
  await page.goto('/host');
  await expect(page.getByTestId('room-code')).toBeVisible();
  return page;
}
async function joinAs(browser: Browser, code: string, name: string): Promise<Page> {
  const page = await (await browser.newContext(phone)).newPage();
  await page.goto(`/join/${code}`);
  await page.getByTestId('name-input').fill(name);
  await page.getByTestId('join-button').click();
  await expect(page.getByTestId('self-name')).toHaveText(name);
  return page;
}

test('online: two TVs get separate rooms, phones stay in their own room, reload and host link resume', async ({ browser }) => {
  const a = await newHost(browser);
  const b = await newHost(browser);
  const codeA = (await a.getByTestId('room-code').textContent())!.trim();
  const codeB = (await b.getByTestId('room-code').textContent())!.trim();
  expect(codeA).not.toBe(codeB);
  await expect(a.getByTestId('join-url')).toContainText(`http://localhost:${port(3101)}/join/${codeA}`);

  await joinAs(browser, codeA, 'Alice');
  await joinAs(browser, codeB, 'Bertie');
  await expect(a.getByTestId('player').filter({ hasText: 'Alice' })).toBeVisible();
  await expect(a.getByTestId('player')).toHaveCount(1);
  await expect(b.getByTestId('player').filter({ hasText: 'Bertie' })).toBeVisible();
  await expect(b.getByTestId('player')).toHaveCount(1);
  await expect(a.getByTestId('device-count')).toContainText('2 devices');

  // A reload resumes the same room (token kept in this browser).
  await a.reload();
  await expect(a.getByTestId('room-code')).toHaveText(codeA);
  await expect(a.getByTestId('player').filter({ hasText: 'Alice' })).toBeVisible();

  // The host link opens the same room on another device, and the token leaves the address bar.
  await a.getByTestId('online-room-menu').getByRole('button', { name: 'Room' }).click();
  await a.getByRole('button', { name: 'Show' }).click();
  const link = (await a.getByTestId('host-link').textContent())!.trim();
  expect(new URL(link).search).toBe('');
  const other = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  await other.goto(link);
  await expect(other.getByTestId('room-code')).toHaveText(codeA);
  expect(other.url()).not.toContain('#host=');

  // New game room abandons the old one.
  await a.getByTestId('new-room').click();
  await a.getByTestId('new-room-confirm').click();
  await expect(a.getByTestId('room-code')).not.toHaveText(codeA);
  await expect(a.getByTestId('player')).toHaveCount(0);
});
