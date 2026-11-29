# Assets and licences

| Asset | Source | Licence | Used for |
|-------|--------|---------|----------|
| Limelight (font) | `@fontsource/limelight` (Google Fonts, Eduardo Tunni) | SIL OFL 1.1 | Art Deco display headings |
| Cormorant Garamond (font) | `@fontsource/cormorant-garamond` (Google Fonts, Christian Thalmann) | SIL OFL 1.1 | Body text |
| Film grain | Generated in CSS via SVG `feTurbulence` (original) | n/a | Grain overlay |
| Fog | Generated in CSS gradients (original) | n/a | Fog layer |

The `@fontsource` packages are MIT-licensed wrappers; the fonts themselves are OFL 1.1 (the licence file ships in each package).

| `qrcode` (npm) | https://github.com/soldair/node-qrcode | MIT | Server-side QR SVG for the join URL |

## Audio (Stage 6)
No audio files are used. Every sound is synthesised at runtime with the Web Audio API (`client/src/audio/synth/*`), original to this project, so there is nothing to licence.

## Narrator voice
**Kokoro-82M** (default): model `onnx-community/Kokoro-82M-v1.0-ONNX` (the ONNX port of `hexgrad/Kokoro-82M`), weights licensed **Apache-2.0** (model card, checked 2026-11-28); runtime npm package `kokoro-js` 1.2.1, **Apache-2.0** (its `package.json` and `LICENSE`); it runs on `@huggingface/transformers` and `onnxruntime-node` (Apache-2.0 and MIT). The voice packs we offer (`bf_emma`, `bf_isabella`, `af_heart`, `af_bella`) ship inside that same Apache-2.0 release. The model is NOT in the repo: it downloads once on first start into the gitignored `.cache/models/` and the rendered lines are cached in `.cache/tts/`. The narrator audio is generated speech; no recorded voice is redistributed.

Fallback: the host narrator uses the browser's built-in **Web Speech API** (`speechSynthesis`) and the voices already installed on the host computer (for example Microsoft Natural voices in Edge, or Google/system voices). No voice files, models or services ship with the game and nothing is sent anywhere by the game; voice licences are those of the operating system or browser vendor.

## TV scene art (visuals upgrade)
All TV illustration is original to this project: hand-written inline SVG and CSS in `client/src/host/art/` (skyline, street, alley, interiors, clock tower, courthouse, newspaper, lobby door, figures). No image files, stock art, AI image services or new fonts; the film grain is a generated `feTurbulence` tile. Nothing to licence.
