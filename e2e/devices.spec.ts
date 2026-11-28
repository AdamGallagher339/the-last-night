import { expect, test } from '@playwright/test';

test('host and two phones all see the connected-device count update', async ({ browser }) => {
  const hostCtx = await browser.newContext();
  const host = await hostCtx.newPage();
  await host.goto('/host');
  await expect(host.getByTestId('device-count')).toHaveText('1 device connected');
  await expect(host.getByTestId('join-url')).toContainText('/join');

  const phoneA = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await phoneA.goto('/join/ABCD');
  await expect(phoneA.getByTestId('code-input')).toHaveValue('ABCD');
  await expect(phoneA.getByTestId('device-count')).toHaveText('2 devices connected');

  const phoneB = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await phoneB.goto('/join');

  for (const page of [host, phoneA, phoneB]) {
    await expect(page.getByTestId('device-count')).toHaveText('3 devices connected');
  }

  await phoneB.context().close();
  await expect(host.getByTestId('device-count')).toHaveText('2 devices connected');
  await expect(phoneA.getByTestId('device-count')).toHaveText('2 devices connected');
});
