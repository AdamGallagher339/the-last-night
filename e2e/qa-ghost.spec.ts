import { expect, test } from '@playwright/test';
import { castVotes, goTo, living, mafiaKill, ofRole, setupGame, type Qa } from './support/qa';
import { port } from './support/ports';

test.setTimeout(240_000);
const PORT = () => port(test.info().project.name === 'phone-webkit' ? 3700 : 3750);

/** Everyone alive except `target` votes for `target`; `target` votes for `fallback`. */
const everyoneVotes = (qa: Qa, targetName: string, fallbackName: string) => {
  const votes: Record<string, string> = {};
  for (const m of living(qa)) votes[m.name] = m.name === targetName ? fallbackName : targetName;
  return votes;
};

test('Ghosts see every role and the night, and chat; the living and the TV see none of it', async ({ browser }) => {
  const qa: Qa = await setupGame(browser, PORT(), 6);
  const tv = await (await browser.newContext({ viewport: { width: 1920, height: 1080 }, baseURL: qa.base })).newPage();
  try {
    await tv.goto('/host');
    const mafia = ofRole(qa, 'mafia')[0]!;
    const [first, second] = ofRole(qa, 'civilian');
    const ghost1 = first!;
    const ghost2 = second!;

    // A vote eliminates the first civilian.
    await goTo(qa, 'voting');
    await castVotes(qa, everyoneVotes(qa, ghost1.name, mafia.name));
    await expect.poll(qa.phase).toBe('elimination');
    await expect(ghost1.page.getByTestId('dead-screen')).toBeVisible();
    await expect(ghost1.page.getByText('From the other side')).toBeVisible();
    await expect(ghost1.page.getByText(/no hints out loud/)).toBeVisible();

    // Who's who lists every role, including the Mafia.
    const who = ghost1.page.getByTestId('whos-who');
    await expect(who.locator('li')).toHaveCount(6);
    await expect(who.locator('li', { hasText: mafia.name })).toContainText('Mafia');
    for (const m of qa.members) await expect(who.locator('li', { hasText: m.name })).toBeVisible();

    // The ghost watches the night as it happens.
    await goTo(qa, 'nightfall');
    await goTo(qa, 'mafia');
    await expect(ghost1.page.getByTestId('tonight')).toBeVisible();
    await mafiaKill(qa, ghost2.id);
    await expect(ghost1.page.getByTestId('tonight')).toContainText(`agreed on ${ghost2.name}`);

    // The ghost chats; the second death joins in and hears the history.
    await ghost1.page.getByTestId('ghost-input').fill('I was innocent!');
    await ghost1.page.getByTestId('ghost-send').click();
    await expect(ghost1.page.getByTestId('ghost-chat')).toContainText('I was innocent!');
    await goTo(qa, 'morning');
    await expect(ghost2.page.getByTestId('dead-screen')).toBeVisible();
    await expect(ghost2.page.getByTestId('ghost-chat')).toContainText('I was innocent!');
    await ghost2.page.getByTestId('ghost-input').fill('Welcome to the other side');
    await ghost2.page.getByTestId('ghost-send').click();
    await expect(ghost1.page.getByTestId('ghost-chat')).toContainText('Welcome to the other side');

    // Neither the living phones nor the TV show any of it.
    const rest = living(qa);
    expect(rest.length).toBe(4);
    for (const m of rest) {
      await expect(m.page.getByTestId('dead-screen')).toHaveCount(0);
      await expect(m.page.getByTestId('ghost-chat')).toHaveCount(0);
      await expect(m.page.getByTestId('whos-who')).toHaveCount(0);
      await expect(m.page.locator('body')).not.toContainText('Welcome to the other side');
      await expect(m.page.locator('body')).not.toContainText('I was innocent');
    }
    await expect(tv.locator('body')).not.toContainText('Welcome to the other side');
    await expect(tv.locator('body')).not.toContainText('I was innocent');

    // The ghost screen fits the phone: no horizontal scroll.
    const overflow = await ghost1.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  } finally {
    await tv.context().close();
    await qa.stop();
  }
});
