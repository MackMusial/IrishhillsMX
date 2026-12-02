/* Small math kit. Everything in the reel is a pure function of time, so the
   renderer can jump to any frame (or sub-frame, for motion blur) in any order
   and get the same pixels. That rules out Math.random() and per-frame state:
   randomness comes from seeded hashes, motion from closed-form functions. */

export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, v) => (v - a) / (b - a);
/** Progress of t through [t0, t1], clamped to 0..1. */
export const prog = (t, t0, t1) => clamp((t - t0) / (t1 - t0));
export const remap = (v, a, b, c, d) => lerp(c, d, clamp(invLerp(a, b, v)));
export const smooth = (x) => x * x * (3 - 2 * x);
/** Log-space interpolation: zooms read as constant speed when done this way. */
export const lerpLog = (a, b, t) => a * Math.pow(b / a, t);
export const wrap = (v, m) => ((v % m) + m) % m;

export function lerpAngle(a, b, t) {
  let d = wrap(b - a + Math.PI, TAU) - Math.PI;
  return a + d * t;
}

/* ---------- deterministic randomness ---------- */
function hashInt(x) {
  x |= 0;
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return (x ^ (x >>> 16)) >>> 0;
}
/** Hash an integer (and seed) to [0, 1). */
export const hash = (i, seed = 0) => hashInt((i | 0) * 374761393 + (seed | 0) * 668265263 + 1013904223) / 4294967296;
export const hash2 = (i, j, seed = 0) => hashInt((i | 0) * 374761393 + (j | 0) * 668265263 + (seed | 0) * 362437 + 7) / 4294967296;

/** Seeded PRNG for building data once at setup (particle tables etc). */
export function rng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (lo, hi) => lo + (hi - lo) * next();
  next.pick = (arr) => arr[Math.floor(next() * arr.length) % arr.length];
  next.sign = () => (next() < 0.5 ? -1 : 1);
  return next;
}

/* ---------- value noise (smooth, -1..1) ---------- */
export function noise1(x, seed = 0) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return lerp(hash(i, seed), hash(i + 1, seed), u) * 2 - 1;
}
export function noise2(x, y, seed = 0) {
  const i = Math.floor(x), j = Math.floor(y);
  const fx = x - i, fy = y - j;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash2(i, j, seed), b = hash2(i + 1, j, seed);
  const c = hash2(i, j + 1, seed), d = hash2(i + 1, j + 1, seed);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy) * 2 - 1;
}
export function fbm2(x, y, seed = 0, oct = 4) {
  let s = 0, amp = 0.5, f = 1;
  for (let o = 0; o < oct; o++) { s += amp * noise2(x * f, y * f, seed + o * 17); amp *= 0.5; f *= 2.03; }
  return s;
}

/* ---------- physical-feeling motion in closed form ---------- */
/** Damped spring response to an impulse at t=0: overshoot and settle. */
export function spring(t, freq = 3, decay = 6) {
  return t <= 0 ? 0 : Math.exp(-decay * t) * Math.sin(TAU * freq * t);
}

/** Camera shake from a list of impacts {t, amp}. Smooth noise, exponential decay. */
export function shake(t, impacts, seed = 1, freq = 17, decay = 9) {
  let x = 0, y = 0, r = 0;
  for (let k = 0; k < impacts.length; k++) {
    const im = impacts[k];
    const a = t - im.t;
    if (a < 0 || a > 1.2) continue;
    const env = im.amp * Math.exp(-decay * a);
    x += env * noise1(a * freq + k * 13.1, seed);
    y += env * noise1(a * freq + k * 7.7 + 50, seed + 1);
    r += env * 0.0012 * noise1(a * freq * 0.8 + k * 3.3 + 90, seed + 2);
  }
  return { x, y, r };
}

/** Integrate a rate curve once into a lookup table: tau(t) = ∫ rate dt.
    Used for the speed ramp, so slow-mo is physically consistent: the jump,
    wheels, dirt and parallax all run on the remapped clock. */
export function integrateTable(rate, t0, t1, dt = 1 / 2000) {
  const n = Math.ceil((t1 - t0) / dt) + 1;
  const tab = new Float64Array(n);
  let acc = 0;
  for (let i = 1; i < n; i++) {
    const ta = t0 + (i - 1) * dt, tb = t0 + i * dt;
    acc += 0.5 * (rate(ta) + rate(tb)) * dt;
    tab[i] = acc;
  }
  return (t) => {
    const x = (clamp(t, t0, t1) - t0) / dt;
    const i = Math.min(n - 2, Math.floor(x));
    const v = lerp(tab[i], tab[i + 1], x - i);
    // beyond the ends, extrapolate with the end rates
    if (t < t0) return v - (t0 - t) * rate(t0);
    if (t > t1) return v + (t - t1) * rate(t1);
    return v;
  };
}
