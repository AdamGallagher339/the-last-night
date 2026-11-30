import { expect, test } from '@playwright/test';
import { goTo, mafiaKill, nextNight, ofRole, pick, protect, setupGame, type Qa } from './support/qa';
import { port } from './support/ports';

test.setTimeout(240_000);
// Each browser project gets its own ports so a straggling server never collides.
const PORT = () => port(test.info().project.name === 'phone-webkit' ? 3200 : 3250);

test('8 players, Normal: mafia chat, disagreement → no kill, unanimity → kill, saved, failed protection, verdict, casebook', async ({ browser }) => {
  const qa: Qa = await setupGame(browser, PORT(), 8);
  try {
    const [m1, m2] = ofRole(qa, 'mafia');
    const doctor = ofRole(qa, 'doctor')[0]!;
    const detective = ofRole(qa, 'detective')[0]!;
    const civs = ofRole(qa, 'civilian');
    expect([ofRole(qa, 'mafia').length, civs.length]).toEqual([2, 4]);

    // Night 1. Mafia chat reaches the teammate; two different picks never lock, so nobody dies.
    await goTo(qa, 'mafia');
    await m1!.page.getByTestId('chat-input').fill('Quietly now.');
    await m1!.page.getByTestId('send').click();
    await expect(m2!.page.getByTestId('mafia-chat')).toContainText('Quietly now.');
    await pick(m1!.page, civs[0]!.id);
    await pick(m2!.page, civs[1]!.id);
    await m1!.page.getByTestId('confirm').click();
    await m2!.page.getByTestId('confirm').click();
    await goTo(qa, 'doctor');
    // The Doctor protects themselves (allowed). The Detective investigates a Mafia member: NORMAL verdict.
    await protect(doctor.page, doctor.id);
    await expect(doctor.page.getByTestId('protecting')).toContainText('You will watch over');
    await goTo(qa, 'detective');
    await pick(detective.page, m1!.id);
    await detective.page.getByTestId('investigate').click();
    await expect(detective.page.getByTestId('detective-result')).toContainText('MAFIA');
    await goTo(qa, 'morning');
    expect(qa.view().morning).toEqual({ kind: 'quiet' }); // the TV announces it…
    for (const m of qa.members) await expect(m.page.getByTestId('morning')).toContainText('Look to the screen'); // …phones never do

    // Night 2: Mafia agree on a civilian, the Doctor protects someone else → the civilian dies.
    await nextNight(qa);
    const victim = civs[0]!;
    await mafiaKill(qa, victim.id);
    await goTo(qa, 'doctor');
    await protect(doctor.page, civs[1]!.id);
    await goTo(qa, 'detective');
    await pick(detective.page, civs[2]!.id);
    await detective.page.getByTestId('investigate').click();
    await expect(detective.page.getByTestId('detective-result')).toContainText('NOT MAFIA');
    await goTo(qa, 'morning');
    await expect(victim.page.getByTestId('dead-screen')).toBeVisible();
    expect(qa.view().morning).toEqual({ kind: 'killed', playerId: victim.id });
    await expect(doctor.page.getByTestId('morning')).not.toContainText(victim.name);

    // Casebook: both nights, only on the Detective's phone, only after tapping My role.
    await expect(detective.page.getByTestId('casebook')).toHaveCount(0);
    await detective.page.getByRole('button', { name: /my role/i }).click();
    await expect(detective.page.getByTestId('casebook-entry')).toHaveCount(2);
    await expect(detective.page.getByTestId('casebook')).toContainText('Night 1');
    await expect(detective.page.getByTestId('casebook')).toContainText('MAFIA');
    await expect(detective.page.getByTestId('casebook')).toContainText('Night 2');
    await detective.page.getByTestId('role-card').click();
    await doctor.page.getByRole('button', { name: /my role/i }).click();
    await expect(doctor.page.getByTestId('casebook')).toHaveCount(0);
    await doctor.page.getByTestId('role-card').click();

    // Night 3: the Doctor guesses right and the shot is saved.
    await nextNight(qa);
    await mafiaKill(qa, civs[1]!.id);
    await goTo(qa, 'doctor');
    await protect(doctor.page, civs[1]!.id);
    await goTo(qa, 'morning');
    expect(qa.view().morning).toEqual({ kind: 'saved' });
    await expect(civs[1]!.page.getByTestId('morning')).toContainText('Look to the screen');
  } finally {
    await qa.stop();
  }
});

test('Difficult: every clue condition and the priority overlap through the Detective phone', async ({ browser }) => {
  const qa: Qa = await setupGame(browser, PORT() + 1, 8, 'difficult');
  try {
    const mafia = ofRole(qa, 'mafia');
    const doctor = ofRole(qa, 'doctor')[0]!;
    const detective = ofRole(qa, 'detective')[0]!;
    const [c1, c2, c3] = ofRole(qa, 'civilian');
    const investigate = async (targetId: string) => {
      await goTo(qa, 'detective');
      await pick(detective.page, targetId);
      await detective.page.getByTestId('investigate').click();
      return detective.page.getByTestId('detective-result');
    };

    // Not home: a Mafia member with no kill and no protection.
    await goTo(qa, 'mafia');
    await expect(await investigate(mafia[0]!.id)).toContainText(`${mafia[0]!.name} was not home when the detective searched their house.`);
    // Quiet night: a civilian on a night with nothing happening.
    await nextNight(qa);
    await expect(await investigate(c3!.id)).toContainText(`${c3!.name} appeared to have spent a quiet night at home.`);
    // Not alone: the Doctor's protected player (who is not the victim).
    await nextNight(qa);
    await mafiaKill(qa, c1!.id);
    await goTo(qa, 'doctor');
    await protect(doctor.page, c2!.id);
    await expect(await investigate(c2!.id)).toContainText(`${c2!.name} was not alone and you did not want to disturb them.`);
    // Priority overlap: the Doctor is targeted AND protected AND a "not home" role → "not alone" wins.
    await nextNight(qa);
    await mafiaKill(qa, doctor.id);
    await goTo(qa, 'doctor');
    await protect(doctor.page, doctor.id);
    await expect(await investigate(doctor.id)).toContainText(`${doctor.name} was not alone`);
    await goTo(qa, 'morning');
    expect(qa.view().morning).toEqual({ kind: 'saved' });
    // The whole game's results stay in the Detective's casebook (4 nights).
    await detective.page.getByRole('button', { name: /my role/i }).click();
    await expect(detective.page.getByTestId('casebook-entry')).toHaveCount(4);
  } finally {
    await qa.stop();
  }
});
