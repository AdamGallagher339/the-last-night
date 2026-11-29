// Builds client/public/music/*.mp3 + manifest.json:  npm run music:build
//  1. downloads the public-domain records listed in scripts/music/records.json (HTTPS, sha256-checked) into .cache/music-src/
//  2. cuts a loop from each (rhythm-matched loop point, equal-power seam), normalises loudness, encodes mono MP3 (lamejs)
//  3. renders the three original waltzes from code (scripts/music/pieces.mjs)
//  4. writes the manifest the game loads (credits, licence reasoning, loop points)
// Needs `ffmpeg` on PATH to decode the source records (dev machine only). Env: MUSIC_SRC (source cache dir).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { SR } from './music/dsp.mjs';
import { decode, findLoopLength, loudnessDb, makeLoop, measureDelay, normalise, peakDb, toMp3 } from './music/audio.mjs';
import { PIECES } from './music/pieces.mjs';
import { renderPiece } from './music/waltz.mjs';

const KBPS = 64;
const TARGET_DB = -19; // gated RMS of every track, so the records and the waltzes sit at the same level
const BUDGET = 8 * 1024 * 1024;
const outDir = path.resolve('client/public/music');
const srcDir = path.resolve(process.env.MUSIC_SRC ?? '.cache/music-src');
mkdirSync(outDir, { recursive: true });
mkdirSync(srcDir, { recursive: true });

const { records } = JSON.parse(readFileSync('scripts/music/records.json', 'utf8'));
const sha = (buf) => createHash('sha256').update(buf).digest('hex');

async function fetchSource(r) {
  const file = path.join(srcDir, r.scratch);
  if (!existsSync(file) || sha(readFileSync(file)) !== r.sha256) {
    if (!r.url.startsWith('https://')) throw new Error(`refusing non-HTTPS source ${r.url}`);
    console.log(`downloading ${r.scratch}`);
    const res = await fetch(r.url, { headers: { 'User-Agent': 'the-last-night-music-build/1.0 (open-source game)' } });
    if (!res.ok) throw new Error(`${r.url}: HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (sha(buf) !== r.sha256) throw new Error(`${r.scratch}: sha256 mismatch (source changed?)`);
    writeFileSync(file, buf);
  }
  return file;
}

/** Encode, then decode again to measure the padding the MP3 adds, so the player can loop between exact points. */
function finish(id, loop) {
  const mp3 = toMp3(loop, KBPS);
  const file = path.join(outDir, `${id}.mp3`);
  writeFileSync(file, mp3);
  const delay = measureDelay(file, loop) / SR;
  const dur = loop.length / SR;
  console.log(`  ${id}.mp3  ${(mp3.length / 1024).toFixed(0)} KB  ${dur.toFixed(1)} s  loudness ${loudnessDb(loop).toFixed(1)} dB  peak ${peakDb(loop).toFixed(1)} dB  encoder delay ${(delay * 1000).toFixed(0)} ms`);
  return { loopStart: +delay.toFixed(4), loopEnd: +(delay + dur).toFixed(4) };
}

const tracks = [];
const wanted = new Set();

for (const r of records) {
  const audio = decode(await fetchSource(r));
  const { L, score } = findLoopLength(audio, r.start, r.nominal);
  console.log(`${r.id}: loop ${L.toFixed(2)} s from ${r.start} s (rhythm match ${score.toFixed(2)})`);
  const loop = normalise(makeLoop(audio, r.start, L), TARGET_DB);
  wanted.add(`${r.id}.mp3`);
  tracks.push({
    id: r.id, file: `${r.id}.mp3`, title: r.title, performer: r.performer, year: r.year, kind: 'record', moods: r.moods,
    composers: r.composers, source: r.source, licence: r.licence, reasoning: r.reasoning, ...finish(r.id, loop),
  });
}

for (const p of PIECES) {
  console.log(`${p.id}: rendering "${p.title}"`);
  const loop = normalise(renderPiece(p), TARGET_DB);
  const id = `waltz-${p.id}`;
  wanted.add(`${id}.mp3`);
  tracks.push({
    id, file: `${id}.mp3`, title: p.title, performer: 'The Last Night house band (original, synthesised)', year: 2026, kind: 'original', moods: p.moods,
    composers: [{ name: 'Original composition for The Last Night', died: null }],
    source: 'https://github.com/AdamGallagher339/the-last-night/blob/main/scripts/music/pieces.mjs',
    licence: 'Original work for this project (no third-party material); score in scripts/music/pieces.mjs',
    reasoning: 'Written and rendered from code for this game (mandolin, accordion, bass and strings built from sine partials in scripts/music/dsp.mjs). No sample, recording or melody of any other work is used or quoted.',
    ...finish(id, loop),
  });
}

for (const f of readdirSync(outDir)) if (f.endsWith('.mp3') && !wanted.has(f)) rmSync(path.join(outDir, f));
writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify({ version: 1, tracks }, null, 2) + '\n');
const total = readdirSync(outDir).reduce((n, f) => n + statSync(path.join(outDir, f)).size, 0);
console.log(`\n${tracks.length} tracks, ${(total / 1048576).toFixed(2)} MB (budget ${BUDGET / 1048576} MB)`);
if (total > BUDGET) throw new Error('music folder is over budget');
