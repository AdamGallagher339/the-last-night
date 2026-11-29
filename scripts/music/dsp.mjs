// Tiny offline synthesiser for the original "mob waltz" pieces (pure JS, no dependencies).
// Every instrument returns a Float32Array for one note; `Mix` overlap-adds notes into a looping buffer.
export const SR = 22050;
export const mtof = (m) => 440 * 2 ** ((m - 69) / 12);

/** Small seeded generator so every build renders the exact same waltz. */
export function rng(seed) {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}

/** A buffer that wraps: anything that rings past the end is folded back onto the start, so the piece loops cleanly. */
export class Mix {
  constructor(len) {
    this.len = len;
    this.buf = new Float32Array(len);
  }
  add(startSample, samples, gain = 1) {
    const s0 = Math.round(startSample);
    for (let i = 0; i < samples.length; i++) this.buf[(((s0 + i) % this.len) + this.len) % this.len] += samples[i] * gain;
  }
}

const TAU = Math.PI * 2;
const n = (sec) => Math.max(1, Math.round(sec * SR));

/** One pick of a doubled mandolin string: decaying partials, brighter and shorter in the highs. */
function pick(freq, len, amp, detuneCents) {
  const out = new Float32Array(len);
  const f = freq * 2 ** (detuneCents / 1200);
  for (let k = 1; k <= 9 && f * k < SR / 2.2; k++) {
    const tau = 0.16 / (1 + 0.5 * k); // seconds: the highs die first
    const a = amp / k ** 1.15;
    const w = (TAU * f * k) / SR;
    for (let i = 0; i < len; i++) out[i] += a * Math.sin(w * i) * Math.exp(-i / SR / tau);
  }
  return out;
}

/** Mandolin: a single pluck for short notes, rapid alternate-picking tremolo for held ones. */
export function mandolin(freq, dur, vel, rand) {
  const out = new Float32Array(n(dur + 0.3));
  const place = (t, amp) => {
    const len = n(0.45);
    const a = pick(freq, len, amp, -2);
    const b = pick(freq, len, amp, 2.5);
    const s0 = Math.round(t * SR);
    for (let i = 0; i < len && s0 + i < out.length; i++) out[s0 + i] += (a[i] + b[i]) * 0.5;
  };
  if (dur < 0.4) {
    place(0, vel);
  } else {
    let t = 0;
    let down = true;
    while (t < dur) {
      const fade = Math.min(1, (dur - t) / 0.25 + 0.2); // tremolo eases off at the end of the note
      place(t, vel * (down ? 1 : 0.78) * (0.9 + 0.2 * rand()) * fade);
      t += (1 / 13) * (0.9 + 0.2 * rand());
      down = !down;
    }
  }
  return out;
}

/** Musette accordion: three slightly detuned reeds (one an octave down), a slow bellows swell and a little breath. */
export function accordion(freq, dur, vel, rand) {
  const len = n(dur + 0.35);
  const out = new Float32Array(len);
  const reeds = [[1, 1], [1.0035, 0.8], [0.9965, 0.8], [0.5, 0.35]];
  for (const [mult, level] of reeds) {
    const f = freq * mult;
    for (let k = 1; k <= 12 && f * k < 4200; k++) {
      const a = (level * vel) / (k ** 1.05 * (k % 2 ? 1 : 1.5));
      const w = (TAU * f * k) / SR;
      for (let i = 0; i < len; i++) out[i] += a * Math.sin(w * i);
    }
  }
  const phase = rand() * TAU;
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const env = Math.min(1, t / 0.09) * Math.min(1, Math.max(0, (dur + 0.3 - t) / 0.3)) * (1 + 0.13 * Math.sin(TAU * 0.4 * t + phase));
    lp += 0.38 * (out[i] * env + (rand() - 0.5) * 0.004 * vel - lp); // gentle low-pass: reeds are not harsh
    out[i] = lp;
  }
  return out;
}

/** Plucked bass or guitar-like chord tone with a short decay. */
export function pluck(freq, dur, vel, bright = 0.5) {
  const len = n(dur);
  const out = new Float32Array(len);
  for (let k = 1; k <= 6 && freq * k < SR / 2.2; k++) {
    const tau = (0.5 * dur) / (1 + bright * k);
    const a = vel / k ** 1.3;
    const w = (TAU * freq * k) / SR;
    for (let i = 0; i < len; i++) out[i] += a * Math.sin(w * i) * Math.exp(-i / SR / tau);
  }
  for (let i = 0; i < Math.min(len, 90); i++) out[i] *= i / 90;
  return out;
}

/** Bowed-string pad: stacked detuned saws, low-passed, slow swell in and out. */
export function strings(freq, dur, vel, rand) {
  const len = n(dur);
  const out = new Float32Array(len);
  for (const cents of [-7, 0, 6]) {
    const f = freq * 2 ** (cents / 1200);
    const ph = rand() * TAU;
    for (let k = 1; k <= 8 && f * k < 3000; k++) {
      const a = vel / k;
      const w = (TAU * f * k) / SR;
      for (let i = 0; i < len; i++) out[i] += a * Math.sin(w * i + ph * k);
    }
  }
  let lp = 0;
  const swell = dur * 0.45;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const env = Math.min(1, t / swell) * Math.min(1, (dur - t) / (dur * 0.4));
    lp += 0.18 * (out[i] * env - lp);
    out[i] = lp;
  }
  return out;
}

/** Schroeder reverb. To keep a loop seamless the dry loop is tiled three times and the middle copy is returned. */
export function loopReverb(dry, wet = 0.28) {
  const L = dry.length;
  const x = new Float32Array(L * 3);
  for (let r = 0; r < 3; r++) x.set(dry, r * L);
  const combs = [0.0297, 0.0371, 0.0411, 0.0437, 0.0533, 0.0617].map((s) => ({ d: n(s), fb: 0.8, buf: null, lp: 0 }));
  const acc = new Float32Array(x.length);
  for (const c of combs) {
    c.buf = new Float32Array(c.d);
    let p = 0;
    for (let i = 0; i < x.length; i++) {
      const y = c.buf[p];
      c.lp += 0.45 * (y - c.lp); // damping: the tail darkens
      c.buf[p] = x[i] + c.lp * c.fb;
      acc[i] += y / combs.length;
      p = (p + 1) % c.d;
    }
  }
  for (const d of [n(0.0051), n(0.0017)]) {
    const buf = new Float32Array(d);
    let p = 0;
    for (let i = 0; i < acc.length; i++) {
      const bo = buf[p];
      const v = acc[i] + 0.5 * bo;
      buf[p] = v;
      acc[i] = bo - 0.5 * v;
      p = (p + 1) % d;
    }
  }
  const out = new Float32Array(L);
  for (let i = 0; i < L; i++) out[i] = dry[i] + wet * acc[L + i] * 3;
  return out;
}
