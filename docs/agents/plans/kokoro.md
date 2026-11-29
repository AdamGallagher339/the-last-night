# Plan: Kokoro narrator (ponytail bundle)

Request: the browser voice "sounds like AI"; owner chose Kokoro-82M (Apache-2.0, local, free). Graph: `docs/agents/graphs/kokoro.md`.

## Decisions
- **Engine**: `kokoro-js` (ONNX, CPU, Node) on the laptop server; `dtype` chosen by measurement (q8 vs fp32, timings in DECISIONS). Default speed 0.9.
- **Lazy load** in the background at start; the server and every Playwright suite work without the model (route answers 503).
- **Model cache**: the transformers.js cache moved into gitignored `.cache/models/` so a first run downloads once and works offline after. WAV cache in `.cache/tts/<voice>/<sha>.wav`, key = model + dtype + voice + speed + text.
- **Route** `GET /api/tts?voice&text`: header `x-host-key` (timing-safe) else 403; voice allow-list and 300-char cap else 400; cache hit served even while loading; otherwise 503 + `Retry-After`. `GET /api/tts/status` (host key) feeds the "narrator voice loading" hint. Synthesis is serial (one promise chain); identical in-flight requests share one job.
- **Warm-up**: once ready, pre-render `STATIC_NARRATION_LINES` (shared; test proves `narrationFor` outputs stay inside it) for the default voice, serially, never throwing.
- **Shared** `shared/src/narration.ts`: `toSpeech`, static lines, `KOKORO_VOICES` (bf_emma default, bf_isabella, af_heart, af_bella), so server allow-list and client picker cannot diverge.
- **Client**: `Narrator` prefers Kokoro when given a `KokoroClient`; per line fetch WAV (all lines of a scene requested up front = prefetch), play via `AudioEngine.playNarration` on a new narrator bus (master-scaled, mute-aware); failed/503/slow (15 s) line falls back to Web Speech for that line. New scene or stop cancels clips and pending fetches (token). Pause stops the clip at its offset and resumes from it.
- **Setting**: `voice` = `kokoro:<id>` or a browser voice name (back-compatible); empty = Kokoro default, or Web Speech auto when Kokoro is unavailable.
- **Privacy**: route is host-key gated, text is public narration only (and a phone cannot learn the key: `/api/host-key` is loopback only). Tests prove 403 without key.

## Resolved questions
- Host key for the client: the Narrator reads `/api/host-key` itself (loopback only), cached.
- Pause with Web Audio: not `ctx.suspend()` (would show "Enable sound", stop music); per-clip offset instead.
- Smoke test gated by `TLN_TTS_SMOKE=1`; skipped otherwise so CI/offline stays green.

## Next actions (tests first)
1. Tests: server service+route (fake engine), shared lines consistency, Narrator Kokoro/fallback/cancel/prefetch, engine `playNarration`.
2. Implement shared, server tts, wiring in `index.ts`/`app.ts`, engine bus, Narrator, controls.
3. Smoke run + timings; README, ASSETS, DECISIONS, TODO, start scripts; full suites once; PR.
