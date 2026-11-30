import { expect, test } from '@playwright/test';
import { goTo, join, mafiaKill, ofRole, protect, setupGame, type Qa } from './support/qa';
import { port } from './support/ports';

test.setTimeout(240_000);
const PORT = () => port(test.info().project.name === 'phone-webkit' ? 3500 : 3550);

test('disconnect mid-night restores role and lets the player act; a duplicate tab replaces the old one; joining after start is refused', async ({ browser }) => {
  const qa: Qa = await setupGame(browser, PORT(), 5, 'normal', true, '0');
  try {
    const mafia = ofRole(qa, 'mafia')[0]!;
    const victim = ofRole(qa, 'civilian')[0]!;
    await goTo(qa, 'mafia');
    await expect(mafia.page.getByTestId('mafia-panel')).toBeVisible();

    // The Mafia phone drops off mid-night (tab closed), shows as disconnected, then comes back in a new tab.
    const ctx = mafia.page.context();
    await mafia.page.close();
    await expect.poll(() => qa.view().players.find((p: any) => p.id === mafia.id).connected, { timeout: 20_000 }).toBe(false);
    const back = await ctx.newPage();
    await back.goto('/join');
    await expect(back.getByTestId('mafia-panel')).toBeVisible({ timeout: 20_000 });
    await expect.poll(() => qa.view().players.find((p: any) => p.id === mafia.id).connected).toBe(true);
    mafia.page = back;
    // Same role, and the phone can still act: the kill locks and the night moves on to the Doctor.
    await mafiaKill(qa, victim.id);
    await expect.poll(qa.phase).toBe('doctor');

    // A duplicate tab (same browser profile) takes over; the old tab is told it was replaced.
    const dup = await ctx.newPage();
    await dup.goto('/join');
    await expect(dup.getByTestId('player-game')).toBeVisible({ timeout: 15_000 });
    await expect(back.getByText(/another device or tab/i)).toBeVisible({ timeout: 15_000 });

    // Joining after the game has started is refused.
    const late = await join(browser, qa.base, qa.code, 'Latecomer').then(
      () => null,
      (e: Error) => e,
    );
    expect(late).not.toBeNull(); // the join form never reached the lobby
  } finally {
    await qa.stop();
  }
});

test('host pause freezes the phones, resume continues; restart game returns everyone to the lobby', async ({ browser }) => {
  const qa: Qa = await setupGame(browser, PORT() + 1, 5, 'normal', true, '0');
  try {
    const doctor = ofRole(qa, 'doctor')[0]!;
    await goTo(qa, 'doctor');
    qa.host.emit('host:pause');
    await expect.poll(() => qa.view().paused).toBe(true);
    await expect(doctor.page.getByTestId('paused-overlay')).toBeVisible();
    qa.host.emit('host:resume');
    await expect.poll(() => qa.view().paused).toBe(false);
    await protect(doctor.page, doctor.id);
    await expect(doctor.page.getByTestId('protecting')).toBeVisible();

    qa.host.emit('host:restartGame');
    // Everyone is back in the lobby with their seat (no game screen left).
    for (const m of qa.members) await expect(m.page.getByTestId('self-name')).toBeVisible({ timeout: 15_000 });
  } finally {
    await qa.stop();
  }
});
