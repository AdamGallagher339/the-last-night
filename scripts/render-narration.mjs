// Renders every fixed narrator line with Kokoro (voice bf_lily) into client/public/narration/*.mp3 + manifest.json.
// Run after changing narration text:  npm run narration:render   (first run downloads the ~330 MB model, then it works offline)
// Env: KOKORO_CACHE (model cache dir, default .cache/models), NARRATION_FORCE=1 (re-render everything).
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { DEFAULT_KOKORO_VOICE, KOKORO_SPEED, STATIC_SPOKEN_LINES, clipKey } from '@tln/shared';

const require = createRequire(import.meta.url);
// Pure-JS MP3 encoder (lamejs, LGPL-3.0, devDependency only: the output clips are not covered by it). No system install.
// lame.all.js is a browser-global script, so evaluate it and take the global it defines.
const lamejs = new Function(`${readFileSync(require.resolve('lamejs/lame.all.js'), 'utf8')}
;return lamejs;`)();
const BITRATE_KBPS = 48;

const outDir = path.resolve('client/public/narration');
const manifestPath = path.join(outDir, 'manifest.json');
mkdirSync(outDir, { recursive: true });

function toMp3(samples, rate) {
  const pcm = Int16Array.from(samples, (v) => Math.max(-32768, Math.min(32767, Math.round(v * 32767))));
  const enc = new lamejs.Mp3Encoder(1, rate, BITRATE_KBPS);
  const parts = [];
  for (let i = 0; i < pcm.length; i += 1152) {
    const b = enc.encodeBuffer(pcm.subarray(i, i + 1152));
    if (b.length) parts.push(Buffer.from(b));
  }
  const end = enc.flush();
  if (end.length) parts.push(Buffer.from(end));
  return Buffer.concat(parts);
}

const voice = DEFAULT_KOKORO_VOICE;
const speed = KOKORO_SPEED;
const old = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : { clips: {} };
const clips = {};
let tts = null;
let rendered = 0;

for (const text of STATIC_SPOKEN_LINES) {
  const key = clipKey(voice, speed, text);
  const file = `${key}.mp3`;
  clips[key] = file;
  if (!process.env.NARRATION_FORCE && old.clips?.[key] && existsSync(path.join(outDir, file))) continue;
  if (!tts) {
    const { KokoroTTS, env } = await import('kokoro-js');
    env.cacheDir = path.resolve(process.env.KOKORO_CACHE ?? '.cache/models');
    tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' });
  }
  const audio = await tts.generate(text, { voice, speed });
  writeFileSync(path.join(outDir, file), toMp3(audio.audio, audio.sampling_rate));
  rendered++;
  console.log(`rendered ${file}  ${text}`);
}

// Drop clips whose text no longer exists, then write the manifest (sorted, so diffs stay small).
for (const f of readdirSync(outDir)) if (f.endsWith('.mp3') && !Object.values(clips).includes(f)) rmSync(path.join(outDir, f));
const sorted = Object.fromEntries(Object.entries(clips).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(manifestPath, JSON.stringify({ voice, speed, clips: sorted }, null, 2) + '\n');

const bytes = Object.values(sorted).reduce((n, f) => n + statSync(path.join(outDir, f)).size, 0);
console.log(`${Object.keys(sorted).length} clips (${rendered} newly rendered), MP3 ${BITRATE_KBPS} kbps mono, ${(bytes / 1024 / 1024).toFixed(2)} MB total in ${path.relative('.', outDir)}`);
