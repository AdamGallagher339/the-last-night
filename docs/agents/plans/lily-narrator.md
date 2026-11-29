# Plan: pre-recorded 1920s "Lily" narrator (ponytail)

Source: `docs/agents/graphs/lily-narrator.md` (owner picked Kokoro `bf_lily`, speed 0.85, "clean but old-fashioned").

## Decisions
1. **Spoken text is separate from screen text.** `shared/src/spoken.ts` holds `SPOKEN` (display line -> line written for the ear: years spelled out, `...` pauses, sentence case) and `NAME_FREE` variants. `client/.../spokenFor.ts` = `narrationFor` lines -> spoken lines, per mode. `narrationFor` (the screen) is untouched.
2. **Names:** laptop keeps saying the name (live Kokoro); online uses a name-free variant ("One of our own was found dead this morning.") so every spoken line online is a fixed, recordable string.
3. **Clip key** = FNV-1a-based hash of `voice|speed|text` (`clipKey` in shared, sync, so Node script and browser agree). Manifest: `client/public/narration/manifest.json` `{voice, speed, clips:{key:file}}`.
4. **Encoder:** `lamejs` (pure JS MP3, devDependency, no system install), 24 kHz mono, 48 kbps; target well under 10 MB. Vite copies `client/public` into `dist`; Express already serves `dist`, so Render needs no TTS.
5. **Narrator source order per line:** pre-recorded clip (only when the effective voice is Lily) -> live Kokoro (laptop) -> browser voice. A browser voice picked by the user is honoured as-is. Clips play through `AudioEngine.playNarration` (volume, mute, pause, ducking, cancel all unchanged).
6. **Default voice** becomes `bf_lily`, `KOKORO_SPEED` 0.85 (live and recorded sound the same).
7. **Mode:** `Host` already reads `/api/info`; it passes `online` to `AudioHost`, which then never builds the Kokoro client online (no more `/api/host-key` 403s).
8. **Silent browser-voice fallback online** - hypothesis (cannot run the owner's Chrome voices here): every online scene runs `stop()` (`speechSynthesis.cancel()`) and then `speak()` in the same tick; Chrome silently drops an utterance spoken immediately after `cancel()`. Also the utterance had no strong reference (Chrome GC bug) and a stuck-paused synth was never resumed. Fix: a short gap after cancel, hold utterances until they end, `resume()` before speaking. A test with a Chrome-like fake synth (drops same-tick speak-after-cancel) reproduces it first.

## Resolved questions
- Hash in the browser? Sync FNV-1a (no `crypto.subtle`, which is missing on plain http LAN origins).
- Do clips cover non-Lily voices? No; other voices use live Kokoro/browser as before.
- Narrator panel online with no browser voices? Shows when clips exist.

## Tests first
- `shared`: `clipKey` stable/changes with voice, speed, text; every `SPOKEN` key is a static narration line.
- client: `spokenFor` (laptop keeps names, online name-free, years spelled out, screen text unchanged); manifest coverage (every static spoken + name-free line has a clip in the committed manifest); Narrator source selection both modes; silent-fallback regression; Kokoro client does not hit `/api/host-key` online (not constructed).
- Real check: online server + host + 5 players, assert `/narration/*.mp3` fetched and `playNarration` called.

## Next actions
tests -> shared/spoken -> spokenFor -> render script + clips -> Narrator/AudioHost/Host/controls -> README/TODO/DECISIONS/ASSETS -> online check -> typecheck/test/e2e -> PR.

## Results
- 31 clips (26 static spoken + 5 name-free), MP3 48 kbps mono, 0.59 MB total (limit 10 MB). `lamejs` chosen: pure JS, no system install, works offline on Windows.
- Unit: shared 96, server 136 (+1 skipped), client 239 passing; typecheck clean. E2E `online-narrator.spec.ts` (own hosted-mode server on :3102, 5 phones, intro -> night -> morning -> discussion): >= 8 clips fetched from `/narration/`, >= 8 decoded for playback, 0 browser-voice utterances, no `/api/host-key` or `/api/tts` requests. Full `npm run e2e`: 29/30 passed; the one failure (`host-game`) was caused by my first attempt to give the shared online server `TLN_FAST`, reverted; it passes again.
- Not verifiable here: the silent browser-voice cause in the owner's real Chrome (reproduced with a Chrome-like fake), and how Lily sounds on TV speakers.
