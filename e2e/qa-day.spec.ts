import { expect, test } from '@playwright/test';
import { byName, castVotes, goTo, setupGame, type Qa } from './support/qa';
import { port } from './support/ports';

test.setTimeout(240_000);
const PORT = () => port(test.info().project.name === 'phone-webkit' ? 3300 : 3350);
// The TV page runs in the same browser as the project; a WebKit TV on a busy CI box can miss the 5-second elimination beat,
// so the TV scene text is asserted in the Chromium project only (role-word absence is asserted everywhere).
const tvBeat = () => test.info().project.name !== 'phone-webkit';
const ROLE_WORDS = /mafia|civilian|detective|doctor/i;

test('vote: tie → runoff, runoff tie → no elimination, abstentions, no role reveal on the TV', async ({ browser }) => {
  const qa: Qa = await setupGame(browser, PORT(), 8, 'normal', true, '0'); // real-time timers so the TV beats play out
  const tv = await (await browser.newContext({ viewport: { width: 1920, height: 1080 }, baseURL: qa.base })).newPage();
  try {
    await tv.goto('/host');
    await goTo(qa, 'voting');

    // Round 1: 4 votes each for Alice and Bertie → a tie → runoff between exactly those two.
    await castVotes(qa, {
      Alice: 'Bertie', Bertie: 'Alice',
      Clara: 'Alice', Dmitri: 'Alice', Elsie: 'Alice',
      Freddie: 'Bertie', Gloria: 'Bertie', Harvey: 'Bertie',
    });
    await expect.poll(qa.phase).toBe('runoff');
    expect(qa.view().voting.candidates.sort()).toEqual([byName(qa, 'Alice').id, byName(qa, 'Bertie').id].sort());
    await expect(byName(qa, 'Clara').page.getByTestId('vote-panel')).toContainText('Runoff');
    // Runoff: tied players may only vote for the other tied player; a 3–3 split ties again → nobody is eliminated.
    await castVotes(qa, {
      Alice: 'Bertie', Bertie: 'Alice',
      Clara: 'Alice', Dmitri: 'Alice', Elsie: 'Alice',
      Freddie: 'Bertie', Gloria: 'Bertie', Harvey: 'Bertie',
    });
    await expect.poll(qa.phase).toBe('elimination');
    expect(qa.view().elimination).toEqual({ playerId: null });
    expect(qa.view().players.every((p: any) => p.alive)).toBe(true);
    await expect(tv.locator('body')).not.toContainText(ROLE_WORDS);
    if (tvBeat()) {
      await expect(tv.locator('[data-scene="elimination"]')).toBeVisible({ timeout: 20_000 });
      await expect(tv.locator('body')).toContainText(/no one was eliminated/i);
    }
    await expect(tv.locator('body')).not.toContainText(ROLE_WORDS);
    await expect(byName(qa, 'Clara').page.getByTestId('elimination')).toBeVisible();

    // Night 2 → day 2: only three players vote (the rest abstain); Dmitri is eliminated with no role reveal.
    for (const p of ['nightfall', 'mafia', 'doctor', 'detective', 'morning', 'discussion', 'voting']) await goTo(qa, p);
    await castVotes(qa, { Alice: 'Dmitri', Bertie: 'Dmitri', Clara: 'Dmitri' });
    await goTo(qa, 'elimination');
    const round = qa.view().voteRounds[0];
    expect(round.votes.filter((v: any) => v.votedFor === null)).toHaveLength(5); // five abstentions are public, not secret
    expect(qa.view().elimination).toEqual({ playerId: byName(qa, 'Dmitri').id });
    await expect(byName(qa, 'Dmitri').page.getByTestId('dead-screen')).toBeVisible({ timeout: 15_000 });
    await expect(tv.locator('body')).not.toContainText(ROLE_WORDS);
    if (tvBeat()) {
      await expect(tv.locator('[data-scene="elimination"]')).toBeVisible({ timeout: 20_000 });
      await expect(tv.locator('body')).toContainText(/dmitri has been eliminated/i);
    }
    await expect(tv.locator('body')).not.toContainText(ROLE_WORDS);
    // The public view never carries roles until the game is over.
    expect(JSON.stringify(qa.view())).not.toMatch(/"role"|"summary":\{/);
  } finally {
    await tv.context().close();
    await qa.stop();
  }
});
