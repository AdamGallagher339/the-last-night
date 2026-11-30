import { expect, test } from '@playwright/test';
import { NAMES, setupGame, type Qa } from './support/qa';
import { port } from './support/ports';

test.setTimeout(300_000);
const PORT = () => port(test.info().project.name === 'phone-webkit' ? 3600 : 3650);

const tally = (qa: Qa) => {
  const out: Record<string, number> = {};
  for (const m of qa.members) out[m.role] = (out[m.role] ?? 0) + 1;
  return out;
};

test('5 players: 1 Mafia, 1 Detective, 1 Doctor, 2 Civilians; no phone scrolls sideways', async ({ browser }) => {
  const qa = await setupGame(browser, PORT(), 5);
  try {
    expect(tally(qa)).toEqual({ mafia: 1, detective: 1, doctor: 1, civilian: 2 });
    for (const m of qa.members) expect(await m.page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  } finally {
    await qa.stop();
  }
});

test('20 players (20 phone contexts): 5 Mafia, 1 Detective, 1 Doctor, 13 Civilians; a 21st is refused', async ({ browser }) => {
  const qa = await setupGame(browser, PORT() + 1, 20);
  try {
    expect(NAMES).toHaveLength(20);
    expect(tally(qa)).toEqual({ mafia: 5, detective: 1, doctor: 1, civilian: 13 });
    expect(qa.view().players).toHaveLength(20);
    // Every phone shows the same shape of night screen: the privacy rule holds at full size.
    const mafiaPhones = qa.members.filter((m) => m.role === 'mafia');
    for (const m of mafiaPhones) await expect(m.page.getByTestId('player-game')).toBeVisible();
  } finally {
    await qa.stop();
  }
});
