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
