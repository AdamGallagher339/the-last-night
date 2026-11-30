import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import { expect, test } from '@playwright/test';
import { MORNING_SCENES } from '../client/src/host/art/death/pick';

test.setTimeout(240_000);
const SIZES = [
  { name: '1280x720', width: 1280, height: 720 },
  { name: '1920x1080', width: 1920, height: 1080 },
  { name: '3840x2160', width: 3840, height: 2160 },
];
const OUT = 'docs/testing/tv/scenes';
const PORT = Number(process.env.E2E_PORT ?? 3100) + 40;
const ALL = [...MORNING_SCENES.killed, ...MORNING_SCENES.saved, ...MORNING_SCENES.quiet];

/**
 * Every murder, saved and quiet morning scene at the three TV sizes: nothing scrolls or clips, the scene is what was asked
 * for, and a still frame (reduced motion, the moment of the strike) is saved. Served by Vite's dev server from the dev-only
 * `art-preview.html`, so no game, phones or luck are needed to see each variant.
 */
test('every death, saved and quiet scene fits the TV at three sizes', async ({ browser }) => {
  mkdirSync(OUT, { recursive: true });
  const vite = spawn(process.execPath, [join(dirname(createRequire(`${process.cwd()}/client/`).resolve('vite/package.json')), 'bin', 'vite.js'), '--port', String(PORT), '--strictPort'], { cwd: 'client', stdio: 'ignore', env: { ...process.env, PORT: '1' } });
  try {
    for (let i = 0; i < 60 && !(await fetch(`http://localhost:${PORT}/art-preview.html`).then((r) => r.ok, () => false)); i++) await new Promise((r) => setTimeout(r, 500));
    for (const size of SIZES) {
      const ctx = await browser.newContext({ viewport: { width: size.width, height: size.height }, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      for (const scene of ALL) {
        await page.goto(`http://localhost:${PORT}/art-preview.html?scene=${scene}`);
        await page.locator(`[data-art="${scene}"]`).first().waitFor();
        await page.waitForTimeout(500);
        const overflow = await page.evaluate(() => ({ x: document.documentElement.scrollWidth > innerWidth, y: document.documentElement.scrollHeight > innerHeight }));
        expect(overflow, `${scene} at ${size.name} must not scroll`).toEqual({ x: false, y: false });
        if ((MORNING_SCENES.killed as readonly string[]).includes(scene)) expect(await page.locator('[data-testid="death-cinematic"]').count()).toBe(1);
        else await expect(page.locator('body')).toContainText(/\S/);
        await page.screenshot({ path: `${OUT}/${size.name}-${scene}.jpg`, type: 'jpeg', quality: 72 });
      }
      await ctx.close();
    }
    // moving versions too: a murder cinematic mid-run and a morning scene after a few seconds must also fit
    const live = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    const page = await live.newPage();
    for (const scene of ALL) {
      await page.goto(`http://localhost:${PORT}/art-preview.html?scene=${scene}`);
      await page.waitForTimeout(2600);
      expect(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight), scene).toBe(false);
    }
    await live.close();
  } finally {
    vite.kill();
  }
});
