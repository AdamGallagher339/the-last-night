import { expect, test } from '@playwright/test';
import { castVotes, goTo, mafiaKill, ofRole, setupGame, type Qa } from './support/qa';
import { port } from './support/ports';

test.setTimeout(240_000);
const PORT = () => port(test.info().project.name === 'phone-webkit' ? 3400 : 3450);

/** Everyone alive except `target` votes for `target`; `target` votes for `fallback`. */
const everyoneVotes = (qa: Qa, targetName: string, fallbackName: string) => {
  const votes: Record<string, string> = {};
  for (const m of qa.members) if (qa.view().players.find((p: any) => p.id === m.id).alive) votes[m.name] = m.name === targetName ? fallbackName : targetName;
  return votes;
};

test('Town victory: the five phones vote out the Mafia and everyone sees the roles', async ({ browser }) => {
  const qa: Qa = await setupGame(browser, PORT(), 5);
  const tv = await (await browser.newContext({ viewport: { width: 1920, height: 1080 }, baseURL: qa.base })).newPage();
  try {
    await tv.goto('/host');
    const mafia = ofRole(qa, 'mafia')[0]!;
    const other = qa.members.find((m) => m !== mafia)!;
    await goTo(qa, 'voting');
    await castVotes(qa, everyoneVotes(qa, mafia.name, other.name));
    await expect.poll(qa.phase).toBe('elimination');
    await goTo(qa, 'gameOver');
    for (const m of qa.members) {
      await expect(m.page.getByTestId('winner')).toHaveText('The Town wins');
      await expect(m.page.getByTestId('summary')).toContainText('Mafia');
    }
    expect(qa.view().summary.players).toHaveLength(5);
    await expect(tv.locator('body')).toContainText(/town|victory/i);
  } finally {
    await tv.context().close();
    await qa.stop();
  }
});

test('Mafia victory: a night kill, a wrong vote, a second kill brings parity', async ({ browser }) => {
  const qa: Qa = await setupGame(browser, PORT() + 1, 5);
  try {
    const mafia = ofRole(qa, 'mafia')[0]!;
    const [c1, c2] = ofRole(qa, 'civilian');
    await goTo(qa, 'mafia');
    await mafiaKill(qa, c1!.id);
    await goTo(qa, 'morning');
    await goTo(qa, 'voting');
    await castVotes(qa, everyoneVotes(qa, c2!.name, mafia.name)); // the Town votes out an innocent
    await expect.poll(qa.phase).toBe('elimination');
    await goTo(qa, 'nightfall');
    await goTo(qa, 'mafia');
    const target = qa.members.find((m) => m.role === 'doctor')!;
    await mafiaKill(qa, target.id);
    await goTo(qa, 'morning');
    await goTo(qa, 'gameOver');
    for (const m of qa.members) await expect(m.page.getByTestId('winner')).toHaveText('The Mafia wins');
  } finally {
    await qa.stop();
  }
});
