// Audio helpers for the music build: decode (ffmpeg), loop-point search, seamless loop, loudness, MP3 encode (lamejs).
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { SR } from './dsp.mjs';

const require = createRequire(import.meta.url);
// lamejs (LGPL-3.0, devDependency only, not shipped) is a browser-global script: evaluate it and take the global.
const lamejs = new Function(`${readFileSync(require.resolve('lamejs/lame.all.js'), 'utf8')}
;return lamejs;`)();

/** Any audio file -> mono Float32Array at SR. Needs `ffmpeg` on PATH (dev machine only; players never need it). */
export function decode(file) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
  if (r.status !== 0) throw new Error(`ffmpeg could not decode ${file}: ${r.stderr?.toString() ?? r.error}`);
  const b = r.stdout;
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
}

const HOP = 220; // samples per onset frame (about 10 ms)
const FPS = SR / HOP;

/** Onset strength per frame: how much louder each slice is than the one before. */
function onsets(a) {
  const hop = HOP;
  const e = [];
  for (let s = 0; s + hop <= a.length; s += hop) {
    let p = 0;
    for (let i = s; i < s + hop; i++) p += a[i] * a[i];
    e.push(Math.sqrt(p / hop));
  }
  return e.map((v, i) => Math.max(0, v - (e[i - 1] ?? v)));
}

/**
 * The loop length (seconds) near `nominal` where the music after `start + L` best repeats the music at `start`,
 * judged by rhythm (onset correlation over 8 s). A dance band keeps steady time, so this lands on a whole number of bars.
 */
export function findLoopLength(a, start, nominal, spread = 6) {
  const env = onsets(a);
  const s0 = Math.round(start * FPS);
  const W = Math.round(8 * FPS);
  let best = { L: nominal, score: -Infinity };
  for (let l = Math.round((nominal - spread) * FPS); l <= Math.round((nominal + spread) * FPS); l++) {
    let dot = 0, na = 0, nb = 0;
    for (let i = 0; i < W; i++) {
      const x = env[s0 + i] ?? 0;
      const y = env[s0 + l + i] ?? 0;
      dot += x * y; na += x * x; nb += y * y;
    }
    const score = dot / Math.sqrt(na * nb + 1e-12);
    if (score > best.score) best = { L: (l * HOP) / SR, score };
  }
  return best;
}

/** `a[start .. start+L)` with its first `xf` seconds cross-faded (equal power) with the audio that follows the end, so end -> start has no seam. */
export function makeLoop(a, start, L, xf = 1.5) {
  const s0 = Math.round(start * SR);
  const len = Math.round(L * SR);
  const X = Math.round(xf * SR);
  if (s0 + len + X > a.length) throw new Error('not enough audio after the loop section');
  const out = new Float32Array(len);
  for (let i = 0; i < len; i++) out[i] = a[s0 + i];
  for (let i = 0; i < X; i++) {
    const w = i / X;
    out[i] = a[s0 + i] * Math.sin((w * Math.PI) / 2) + a[s0 + len + i] * Math.cos((w * Math.PI) / 2);
  }
  return out;
}

/** Gated RMS in dBFS: 400 ms blocks, silence and fades below 20 dB under the loudest block are ignored. */
export function loudnessDb(a) {
  const blk = Math.round(0.4 * SR);
  const p = [];
  for (let s = 0; s + blk <= a.length; s += blk) {
    let e = 0;
    for (let i = s; i < s + blk; i++) e += a[i] * a[i];
    p.push(e / blk);
  }
  const top = Math.max(...p);
  const kept = p.filter((v) => v > top / 100);
  return 10 * Math.log10(kept.reduce((x, y) => x + y, 0) / kept.length + 1e-12);
}

/** Scale to the target loudness, then soft-limit so peaks stay under about -1 dBFS. */
export function normalise(a, targetDb) {
  const g = 10 ** ((targetDb - loudnessDb(a)) / 20);
  const out = new Float32Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = Math.tanh(a[i] * g * 0.9) / Math.tanh(0.9) * 0.89;
  return out;
}

export function peakDb(a) {
  let m = 0;
  for (const v of a) m = Math.max(m, Math.abs(v));
  return 20 * Math.log10(m + 1e-12);
}

export function toMp3(samples, kbps) {
  const pcm = Int16Array.from(samples, (v) => Math.max(-32768, Math.min(32767, Math.round(v * 32767))));
  const enc = new lamejs.Mp3Encoder(1, SR, kbps);
  const parts = [];
  for (let i = 0; i < pcm.length; i += 1152) {
    const b = enc.encodeBuffer(pcm.subarray(i, i + 1152));
    if (b.length) parts.push(Buffer.from(b));
  }
  const end = enc.flush();
  if (end.length) parts.push(Buffer.from(end));
  return Buffer.concat(parts);
}

/** How many samples the encoder + decoder add before the music starts: found by decoding the MP3 and aligning it to the source. */
export function measureDelay(mp3Path, source) {
  const dec = decode(mp3Path);
  const N = Math.min(SR * 4, source.length);
  let best = { lag: 0, score: -Infinity };
  for (let lag = 0; lag < 4000; lag++) {
    let d = 0;
    for (let i = 0; i < N; i += 3) d += dec[i + lag] * source[i];
    if (d > best.score) best = { lag, score: d };
  }
  return best.lag;
}
