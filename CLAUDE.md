# The Last Night — agent rules

Cinematic 1920s Mafia party game: laptop runs the server and the TV host screen; 5–20 phones join over local Wi-Fi.
Requirements: `docs/SPEC.md`. Decisions: `docs/DECISIONS.md`. Stages: `ROADMAP.md`. Open work: `TODO.md`. Manager workflow: `docs/agents/README.md`.

## Hard rules
- The host/TV socket must never receive secret data (roles, Mafia ids, night actions, detective results, Mafia chat) before game over. Every new socket event needs a test proving this.
- Server is authoritative. Validate phase, alive status, permission and target on every client event.
- Mafia, Detective, Doctor, Civilian are always dealt. Extra roles (Bodyguard, Mayor, Jester so far) are opt-in lobby toggles, off by default, so a game with every toggle off is the classic game. Role behaviour lives in `shared/src/roles/*`, one file per role, registered in a registry. A new role must keep the TV role-blind and have privacy tests.
- No placeholder features, dead buttons, simulated players or hardcoded player counts.
- Keep files small (aim < 300 lines). No giant components.
- Free assets only; log every asset and its licence in `docs/ASSETS.md`.

## TDD
Write the failing test first (Vitest for `shared`/`server`, Playwright for browser flows), run it and see it fail, implement, see it pass. Run the whole suite before opening a PR: `npm test` (and `npm run e2e` when UI changed).

## Finishing a task: open a PR
1. Work on your own branch (your worktree already has one).
2. `npm run typecheck && npm test` must pass (plus `npm run e2e` if the UI changed).
3. Update `TODO.md` (tick your stage items, add anything left over) and `docs/DECISIONS.md` for new decisions.
4. Commit with a clear message, `git push -u origin HEAD`, then `gh pr create --fill --base main` with a body listing: what was built, how it was tested (paste test counts), what is not done.
5. Report the PR URL as your final message.

Fresh shells may lack git/gh on PATH: `export PATH="$PATH:/c/Program Files/Git/cmd:/c/Program Files/GitHub CLI"`.
