import { spawn, type ChildProcess } from 'node:child_process';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { io, type Socket } from 'socket.io-client';

/** QA harness: a private server per spec file (own port, own room), real phone contexts, and a host socket for admin steps. */
export interface Member {
  id: string;
  name: string;
  page: Page;
  role: string;
}

export interface Qa {
  base: string;
  host: Socket;
  members: Member[];
  code: string;
  phase: () => string;
  /** Latest public view (what the TV gets). */
  view: () => any;
  stop: () => Promise<void>;
}

export const NAMES = ['Alice', 'Bertie', 'Clara', 'Dmitri', 'Elsie', 'Freddie', 'Gloria', 'Harvey', 'Ivy', 'Jasper', 'Kitty', 'Leo', 'Maude', 'Nigel', 'Opal', 'Percy', 'Queenie', 'Rufus', 'Sadie', 'Tommy'];

/** QA servers advertise a neutral join address, so committed screenshots never show the machine's LAN IP. */
export async function startServer(port: number, env: Record<string, string> = {}): Promise<ChildProcess> {
  // A stray server on this port (e.g. a manual smoke test left running) would answer /api/info and silently replace ours.
  if (await fetch(`http://localhost:${port}/api/info`).then((r) => r.ok, () => false)) {
    throw new Error(`Port ${port} is already in use by another server; stop it, or run with a different E2E_PORT (at least 1000 apart from any other running suite).`);
  }
  const server = spawn(process.execPath, ['--import', 'tsx', 'src/index.ts'], { cwd: 'server', env: { ...process.env, PORT: String(port), TLN_FAST: '2', PUBLIC_HOST: 'blackwood.local', ...env }, stdio: 'ignore' });
  for (let i = 0; i < 60; i++) {
    if (await fetch(`http://localhost:${port}/api/info`).then((r) => r.ok, () => false)) return server;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('QA server did not start');
}

/** Opens a phone context with the current project's device settings (iPhone/WebKit or Pixel/Chromium). */
export async function newPhone(browser: Browser, base: string): Promise<Page> {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = test.info().project.use;
  const ctx = await browser.newContext({ baseURL: base, viewport, userAgent, deviceScaleFactor, isMobile, hasTouch });
  return ctx.newPage();
}

export async function join(browser: Browser, base: string, code: string, name: string): Promise<Page> {
  const page = await newPhone(browser, base);
  await page.goto(`/join/${code}`);
  await page.getByTestId('name-input').fill(name);
  await page.getByTestId('join-button').click();
  await expect(page.getByTestId('self-name')).toHaveText(name);
  return page;
}

/** Boots a server + host socket, joins `n` phones and starts a game; returns once every phone has its private view. */
export async function setupGame(browser: Browser, port: number, n: number, difficulty: 'normal' | 'difficult' = 'normal', start = true, fast = '2'): Promise<Qa & { server: ChildProcess }> {
  const server = await startServer(port, { TLN_FAST: fast });
  const base = `http://localhost:${port}`;
  const { hostKey } = await (await fetch(`${base}/api/host-key`)).json();
  const host: Socket = io(`${base}/host`, { auth: { hostKey } });
  const state = { code: '', players: [] as { id: string; name: string }[], pub: null as any };
  host.on('lobby:view', (v: any) => ((state.code = v.code), (state.players = v.players)));
  host.on('game:public', (v: any) => (state.pub = v));
  await expect.poll(() => state.code, { timeout: 10_000 }).not.toBe('');
  const members: Member[] = [];
  for (let i = 0; i < n; i++) {
    const name = NAMES[i]!;
    const page = await join(browser, base, state.code, name);
    await expect.poll(() => state.players.some((p) => p.name === name)).toBe(true);
    members.push({ id: state.players.find((p) => p.name === name)!.id, name, page, role: '' });
  }
  host.emit('host:setDifficulty', { difficulty });
  const qa: Qa & { server: ChildProcess } = {
    base,
    host,
    members,
    code: state.code,
    server,
    phase: () => state.pub?.phase ?? 'lobby',
    view: () => state.pub,
    stop: async () => {
      host.close();
      await Promise.all(members.map((m) => m.page.context().close()));
      server.kill();
    },
  };
  if (start) await startAndDiscover(qa);
  return qa;
}

export async function startAndDiscover(qa: Qa): Promise<void> {
  qa.host.emit('host:startGame');
  await expect.poll(qa.phase, { timeout: 10_000 }).toBe('intro');
  await goTo(qa, 'nightfall');
  for (const m of qa.members) m.role = await readRole(m.page);
}

/** Taps "My role", reads the role card, and hides it again. */
export async function readRole(page: Page): Promise<string> {
  await page.getByRole('button', { name: /my role/i }).click();
  const role = (await page.getByTestId('role-card').getAttribute('data-role'))!;
  await page.getByTestId('role-card').click();
  return role;
}

export const ofRole = (qa: Qa, role: string) => qa.members.filter((m) => m.role === role);
export const byName = (qa: Qa, name: string) => qa.members.find((m) => m.name === name)!;
export const living = (qa: Qa) => qa.members.filter((m) => qa.view().players.find((p: any) => p.id === m.id)?.alive);

/** Force-advances (host admin) until the TV's phase is `target`. */
export async function goTo(qa: Qa, target: string): Promise<void> {
  for (let i = 0; i < 30 && qa.phase() !== target; i++) {
    const from = qa.phase();
    qa.host.emit('host:advancePhase');
    await expect.poll(() => qa.phase() !== from || qa.view()?.endsAt, { timeout: 10_000 }).toBeTruthy();
    await new Promise((r) => setTimeout(r, 120));
  }
  expect(qa.phase()).toBe(target);
}

export async function pick(page: Page, id: string): Promise<void> {
  await page.getByTestId(`option-${id}`).click();
}

/** Each living Mafia picks `targetId` and confirms. Agreement locks the kill and cuts the clock to 10 s (decision #84). */
export async function mafiaKill(qa: Qa, targetId: string): Promise<void> {
  for (const m of living(qa).filter((x) => x.role === 'mafia')) {
    await m.page.getByTestId('mafia-panel').waitFor();
    await pick(m.page, targetId);
    await m.page.getByTestId('confirm').click();
  }
  await expect.poll(qa.phase, { timeout: 30_000 }).not.toBe('mafia'); // the lock ends the phase 10 s later; never race the host advance
}

/** Advances to the next night's Mafia phase: through morning, day, an empty vote, and the elimination. */
export async function nextNight(qa: Qa): Promise<void> {
  for (const phase of ['discussion', 'voting']) await goTo(qa, phase);
  await goTo(qa, 'elimination');
  await goTo(qa, 'nightfall');
  await goTo(qa, 'mafia');
}

/** Everyone alive casts the given votes: map name → target name (omit a voter to abstain). */
export async function castVotes(qa: Qa, votes: Record<string, string>): Promise<void> {
  for (const [voter, target] of Object.entries(votes)) {
    const page = byName(qa, voter).page;
    const id = byName(qa, voter).id;
    // The phone may still show the previous round (stale "vote cast"); wait until this round is open for this voter.
    await expect.poll(() => qa.view().voting && !qa.view().voting.voted.includes(id), { timeout: 15_000 }).toBeTruthy();
    await page.getByTestId('vote-panel').waitFor();
    await expect(page.getByTestId('vote-locked')).toHaveCount(0);
    await pick(page, byName(qa, target).id);
    const round = qa.view().voting.round;
    await page.getByTestId('vote-confirm').click();
    // Wait until the server has counted it, so a following host advance cannot overtake the click.
    await expect.poll(() => (v => !v || v.round !== round || v.voted.includes(id))(qa.view().voting), { timeout: 10_000 }).toBe(true);
  }
}

/** The Doctor protects `id` and waits for the server to confirm (the phone shows "You will watch over…"). */
export async function protect(page: Page, id: string): Promise<void> {
  await pick(page, id);
  await expect(page.getByTestId('protecting')).toContainText('You will watch over');
}
