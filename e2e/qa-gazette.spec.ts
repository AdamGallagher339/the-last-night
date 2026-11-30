import { expect, test } from '@playwright/test';
import { castVotes, goTo, mafiaKill, ofRole, setupGame, type Qa } from './support/qa';
import { port } from './support/ports';

test.setTimeout(240_000);
const PORT = () => port(test.info().project.name === 'phone-webkit' ? 3800 : 3850);

test('the Blackwood Gazette recaps the night and the vote on the TV and on every phone', async ({ browser }) => {
  const qa: Qa = await setupGame(browser, PORT(), 5);
  const tv = await (await browser.newContext({ viewport: { width: 1920, height: 1080 }, baseURL: qa.base })).newPage();
  try {
    await tv.goto('/host');
    const mafia = ofRole(qa, 'mafia')[0]!;
    const victim = ofRole(qa, 'civilian')[0]!;
    const other = qa.members.find((m) => m !== mafia && m !== victim)!;
    await goTo(qa, 'mafia');
    await mafiaKill(qa, victim.id);
    await goTo(qa, 'morning');
    await goTo(qa, 'voting');
    const votes: Record<string, string> = {};
    for (const m of qa.members) if (m !== victim) votes[m.name] = m === mafia ? other.name : mafia.name;
    await castVotes(qa, votes);
    await expect.poll(qa.phase).toBe('elimination');
    await goTo(qa, 'gameOver');

    // TV: masthead, headline and one item per night and day, with Return to lobby still on screen.
    await expect(tv.getByTestId('gazette-masthead')).toHaveText('The Blackwood Gazette', { timeout: 60_000 });
    await expect(tv.getByTestId('gazette-dateline')).toHaveText('Final Edition');
    await expect(tv.getByTestId('gazette-headline')).toHaveText('MAFIA ROUTED');
    const items = tv.getByTestId('gazette-item');
    await expect(items).toHaveCount(2);
    await expect(items.nth(0)).toContainText(`Night 1`);
    await expect(items.nth(0)).toContainText(`The Family came for ${victim.name}.`);
    await expect(items.nth(1)).toContainText(`The town voted out ${mafia.name} (Mafia), 3 votes to 1.`);
    await expect(tv.getByRole('button', { name: 'Return to lobby' })).toBeVisible();

    // Phones: the same recap, compact.
    for (const m of qa.members) {
      await expect(m.page.getByTestId('gazette-headline')).toHaveText('MAFIA ROUTED');
      await expect(m.page.getByTestId('gazette-item')).toHaveCount(2);
      await expect(m.page.getByTestId('gazette-item').nth(1)).toContainText(`The town voted out ${mafia.name} (Mafia)`);
    }
  } finally {
    await tv.context().close();
    await qa.stop();
  }
});
