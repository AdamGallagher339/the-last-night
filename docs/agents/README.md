# Manager workflow

The coordinating session ("manager") does not write feature code. For each stage in `ROADMAP.md`:
1. Check usage (`get_usage`); hold new sessions above ~75% of the 5-hour window.
2. Write a graph of only the code the stage needs (graphify style, Mermaid) to `docs/agents/graphs/stage-N.md`.
3. Start a visible session (`start_session`, own worktree) with a fitting model and a brief: the stage's spec section, the graph, done-criteria.
4. The session uses the ponytail skill for its plan (decisions, open questions, next actions) and TDD (tests first), then opens a PR per `CLAUDE.md`.
5. Manager reviews the PR (diff + runs tests), asks for fixes in the same session if needed, then squash-merges and archives the session.
6. Update `ROADMAP.md` / `TODO.md`, move to the next stage.

The owner authorised fully autonomous development (2026-11-28): merge after review without asking.
