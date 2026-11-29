# Plan: 1920s music on the TV (ponytail)

Source: `docs/agents/graphs/music.md` (owner: Godfather-style; the film score is copyrighted, so real public-domain records for lobby/day plus original "mob waltz" pieces for night and endings).

## Decisions
1. **Licensing gate (strict):** recording published <= 1925 AND every credited composer/lyricist died before 1956, with an explicit PD template on a Wikimedia Commons file page. Anything with an unknown or late death year is out. Rejected: "Rose Room" (lyricist Harry Williams, death year not established), "Louisville" (lyricist Irving Caesar d. 1996), "Maple Leaf Rag" roll (the audio is a 2009 MIDI re-render by a Commons user), "Hesitating Blues" and "Dixie Jass Band One-Step" (Handy d. 1958, LaRocca d. 1961), "Whispering" (Schonberger d. 1967), "The One I Love" (Isham Jones d. 1956: PD only from 2027).
2. **Kept (4 records):** Hickman "The Japanese Sandman" 1920, Hickman "Avalon" 1920, Golden Gate Orchestra "The Charleston" 1925, Whiteman/Gershwin "Rhapsody in Blue" 1924. All dance band / jazz, no tango found with machine-readable rights, so none shipped. Reasoning per file lives in `docs/ASSETS.md` and in the manifest.
3. **Three original waltzes**, rendered offline from code (`scripts/music/*`): `night` (A minor, 54 bpm), `mafia` (D minor, 48 bpm, darker), `town` (C major, 76 bpm, brighter). Mandolin tremolo lead, musette accordion, pizzicato bass, string pad, small hall reverb. Each loop wraps (tail folded onto the head) so it repeats without a seam. Melodies are written for this project; no borrowed intervals/phrases from any existing piece.
4. **Build:** `npm run music:build` downloads the four sources (HTTPS, scratch `.cache/music-src/`, sha256-checked), decodes them with `ffmpeg` (dev-only tool, not shipped), finds a loop point by onset-envelope self-similarity, cross-fades the seam, normalises gated RMS to one target, encodes mono 22.05 kHz 64 kbps MP3 with `lamejs`, renders the waltzes, writes `client/public/music/*.mp3` + `manifest.json`. Folder budget 8 MB (actual ~5 MB).
5. **Seamless loop in the browser:** one `AudioBufferSourceNode` with `loop = true`, `loopStart/loopEnd` taken from the manifest (compensates the 1105-sample LAME encoder delay; lamejs writes no gapless tag). No timers, so suspend/resume cannot drift.
6. **Cues:** `CueSet` gains optional `music: MusicMood` (`lobby | day | night | town | mafia`). The old `bed` stays on every cue as the fallback. Murder cinematic, voting, elimination keep the synth beds and stings (no `music`). Sunrise, story-ends keep their synth beds.
   - intro -> `lobby` (same record as the lobby, no restart), discussion + murder headline -> `day`, night scenes -> `night` (one track across turns), townVictory -> `town`, mafiaVictory -> `mafia`.
7. **Engine:** `MusicDeck` (own file) owns the track source + gain; engine asks a `MusicLibrary` for `{meta, data}`, decodes, crossfades over the same 2.5 s as beds, falls back to the synth bed when the file or decode fails (failed files are remembered so a bad file is not refetched every scene). Stale loads (scene changed, dispose) are dropped. Lobby (no game view) plays the `lobby` record with no fallback bed. The music bus is shared, so volume, master, mute and Lily's ducking apply unchanged.
8. **Pause:** the game pause already only freezes the narrator and the vote clock, beds keep playing; music follows the same rule (documented, not changed).
9. **Credit:** `engine.nowPlaying` (a manifest entry) -> sound panel line "Now playing: Title - Performer, year". Nothing over the scenes.

## Resolved questions
- MP3 gapless? Measured encoder delay, stored as `loopStart` in the manifest.
- Decoder for sources? `ffmpeg` at build time only (present on the dev machine); outputs are committed so players/Render need nothing.
- Mood -> track choice? Rotation per mood so successive discussions play different records; lobby picks Avalon first.

## Tests first
- `cues.test`: scene -> mood table; every scene keeps a fallback bed; synth scenes carry no mood.
- `musicLibrary.test`: manifest completeness (title, performer, year, source https, licence, reasoning; records: year <= 1925 and composer death < 1956; file exists, <= 8 MB total; every cue mood has a track; every file listed in `docs/ASSETS.md`); rotation; failed manifest/file -> null.
- `engine.test` (mocked AudioContext): track plays on the music bus with loop points; crossfade bed -> track and track -> track; same mood twice does not restart; fetch failure and decode failure fall back to the bed; stale load ignored; stopAll/dispose stop it; ducking and mute still reach the bus; `nowPlaying` set/cleared.
- `AudioControls.test`: Now playing line appears in the panel only.

## Next actions
tests -> cues/library/deck/engine -> render scripts + build -> ASSETS/TODO/DECISIONS -> preview page -> typecheck/test/e2e -> PR.

## Update 2026-11-29 (owner feedback)
The owner liked only "Midnight on Mulberry Street" and "The Long Table" and asked to match the Mulberry style, replacing the rest. Decision: drop the four public-domain records and the old Town waltz; add original waltzes in the same band/mood for lobby ("Back Room Lamplight", E minor), day ("Morning Edition", G minor) and Town win ("Dawn Over the Docks", C major / A minor, brighter). Night and Mafia pieces are unchanged. Tests now require every shipped track to be original (record rules stay enforced if records are ever re-added).
