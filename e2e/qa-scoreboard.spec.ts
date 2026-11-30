import { expect, test, type Browser } from '@playwright/test';
import { castVotes, goTo, mafiaKill, ofRole, setupGame, type Qa } from './support/qa';
import { port } from './support/ports';

test.setTimeout(240_000);
const PORT = () => port(test.info().project.name === 'phone-webkit' ? 3801 : 3851);

/** Town wins in one night and one vote; leaves the room at gameOver with the TV on the summary. */
async function townWinsOnTv(browser: Browser) {
  const qa: Qa = await setupGame(browser, PORT(), 5);
  const tv = await (await browser.newContext({ viewport: { width: 1920, height: 1080 }, baseURL: qa.base })).newPage();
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
  await expect(tv.getByTestId('gazette-masthead')).toBeVisible({ timeout: 60_000 });
  return { qa, tv };
}

test('Play again starts a fresh game for the same players, and the TV shows the evening scoreboard', async ({ browser }) => {
  const { qa, tv } = await townWinsOnTv(browser);
  try {
    await expect(tv.getByTestId('summary').getByTestId('scoreboard')).toContainText('1 game');
    await expect(tv.getByTestId('summary').getByTestId('score-row')).toHaveCount(5);
    await expect(tv.getByTestId('summary').getByTestId('score-highlight')).toBeVisible();
    await expect(tv.getByRole('button', { name: 'Return to lobby' })).toBeVisible();
    await tv.getByRole('button', { name: 'Play again' }).click();
    await expect.poll(qa.phase, { timeout: 30_000 }).toBe('intro');
    await expect(tv.getByTestId('summary')).toHaveCount(0, { timeout: 15_000 });
    expect(qa.view().players).toHaveLength(5);
  } finally {
    await tv.context().close();
    await qa.stop();
  }
});

test('the scoreboard shows in the lobby on the TV and compactly on phones, and New evening clears it', async ({ browser }) => {
  const { qa, tv } = await townWinsOnTv(browser);
  try {
    await tv.getByRole('button', { name: 'Return to lobby' }).click();
    await expect(tv.getByTestId('scoreboard')).toContainText('1 game', { timeout: 30_000 });
    for (const m of qa.members) {
      await expect(m.page.getByTestId('phone-scoreboard')).toContainText('1 game');
      await expect(m.page.getByTestId('phone-score-row')).toHaveCount(5);
    }
    await tv.getByTestId('new-evening').click();
    await expect(tv.getByTestId('scoreboard')).toHaveCount(0);
    await expect(qa.members[0]!.page.getByTestId('phone-scoreboard')).toHaveCount(0);
  } finally {
    await tv.context().close();
    await qa.stop();
  }
});
