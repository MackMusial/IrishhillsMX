/* =====================================================================
   The soundtrack: a beat cut to the picture, and real dirt bikes.
   ---------------------------------------------------------------------
   On the beat by construction: every hit is placed from the same cue
   sheet (config.js CUE) the scenes read, at 120 BPM, so the edit and the
   beat are the same grid.

   The bikes are recordings (assets/audio, CC0), never synthesised, and
   they're used like an editor would use them, only where the picture calls
   for one: up the ramp with the throttle cut as the wheels leave it, off
   the landing, and winding up to the last stamp, where the cut IS the hit.
   Each is nudged a few percent in speed so it ends on a note of the bass.
   The drums, bass and chords are made here.

   Everything is mixed sample by sample into buffers that wrap round at
   15 s, so tails run over the loop point and the loop has no seam. It
   needs no browser: `npm run score` renders it in Node in a few seconds.

     0–2   hook: three slams with air around them, a fill
     2–5   track: the beat drops in; a bike in the distance, coming closer
     5–9   speed: up the ramp... silence in the air... the landing
     9–12  montage: double time, one accent per cut
     12–15 resolve: snare roll and a real wind-up into the stamp, then let it ring
   ===================================================================== */
import { CUE, BEAT, DURATION } from '../config.js';

const SR = 48000, N = SR * DURATION, TAU = Math.PI * 2;
const at = (s) => Math.round(s * SR);
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const sweep = (a, b, t) => a * Math.pow(b / a, clamp(t));

const fromServer = async (name) => (await fetch(new URL(`../../assets/audio/${name}.wav`, import.meta.url))).arrayBuffer();

export async function renderScore({ load = fromServer, bikes = true } = {}) {
  let seed = 7;
  const rand = () => { // seeded, so every render is the same
    seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  const hiss = () => rand() * 2 - 1;

  /* ---------- making sounds: plain arrays of samples ---------- */
  const make = (dur, fn) => { // fades its own last 15 ms, so nothing ends in a click
    const x = new Float32Array(at(dur)), out = at(0.015);
    for (let i = 0; i < x.length; i++) x[i] = fn(i / SR) * Math.min(1, (x.length - i) / out);
    return x;
  };
  const mix = (...parts) => { // [sound, gain] pairs, laid on top of each other
    const x = new Float32Array(Math.max(...parts.map(([p]) => p.length)));
    for (const [p, g] of parts) for (let i = 0; i < p.length; i++) x[i] += p[i] * g;
    return x;
  };
  function filter(x, type, f, q = 0.707) {
    const w = TAU * f / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al;
    const b = type === 'low' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : type === 'high' ? [(1 + c) / 2, -1 - c, (1 + c) / 2] : [al, 0, -al];
    const [b0, b1, b2] = b.map((v) => v / a0), a1 = -2 * c / a0, a2 = (1 - al) / a0;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < x.length; i++) {
      const y = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = x[i]; y2 = y1; y1 = y; x[i] = y;
    }
    return x;
  }
  const drive = (x, k) => { for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * k) / Math.tanh(k); return x; };
  const glide = (dur, freq, amp) => { let ph = 0; return make(dur, (t) => { ph += freq(t) / SR; return Math.sin(TAU * ph) * amp(t); }); };
  const reversed = (x) => x.slice().reverse();

  /* ---------- the kit ---------- */
  const kick = mix(
    [drive(glide(0.36, (t) => 47 + 165 * Math.exp(-t / 0.011) + 38 * Math.exp(-t / 0.05), (t) => Math.min(1, t / 0.0008) * Math.exp(-t / 0.13)), 1.9), 1],
    [filter(make(0.012, (t) => hiss() * Math.exp(-t / 0.002)), 'low', 4200), 0.45]);
  const clap = filter(filter(make(0.2, (t) => hiss() * (Math.exp(-t / 0.003) + (t > 0.011 ? Math.exp(-(t - 0.011) / 0.003) : 0) + (t > 0.022 ? Math.exp(-(t - 0.022) / 0.055) : 0))), 'band', 1500, 0.8), 'high', 600);
  const snare = mix(
    [glide(0.16, (t) => 182 + 90 * Math.exp(-t / 0.01), (t) => Math.exp(-t / 0.05)), 0.6],
    [glide(0.09, () => 331, (t) => Math.exp(-t / 0.028)), 0.22],
    [filter(filter(make(0.22, (t) => hiss() * Math.exp(-t / 0.06)), 'high', 1400), 'low', 9000), 0.62],
    [clap, 0.75]);
  const hatOf = (dur, ring) => filter(filter(make(dur, (t) => hiss() * Math.exp(-t / ring)), 'high', 7200), 'low', 12500);
  const hat = hatOf(0.06, 0.014), openHat = hatOf(0.2, 0.06);
  const rim = mix([glide(0.05, () => 1720, (t) => Math.exp(-t / 0.007)), 0.6], [glide(0.05, () => 455, (t) => Math.exp(-t / 0.012)), 0.6]);
  const wash = filter(filter(make(1.6, (t) => hiss() * Math.min(1, t / 0.004) * Math.exp(-t / 0.42)), 'high', 3800), 'low', 10500);
  const slam = mix( // the big one: a kick with a room's worth of weight under it
    [kick, 1],
    [drive(glide(1.3, (t) => 38 + 62 * Math.exp(-t / 0.05), (t) => Math.min(1, t / 0.003) * Math.exp(-t / 0.36)), 1.8), 0.5],
    [filter(make(0.4, (t) => hiss() * Math.exp(-t / 0.08)), 'low', 480), 1.1],
    [snare, 1]);

  /* ---------- the notes ---------- */
  const HZ = { E1: 41.2, G1: 49, A1: 55, B1: 61.74, C2: 65.41, D2: 73.42, E2: 82.41 };
  const EM = [164.8, 196, 246.9, 293.7], CM = [130.8, 164.8, 196, 246.9], DM = [146.8, 185, 220, 293.7];
  // 808: a sine pushed until it grows a few harmonics, so phones can hear it too
  const sub = (note, dur, to = note) => {
    const f = HZ[note], g = HZ[to];
    const env = (t) => Math.min(1, t / 0.004) * Math.exp(-t / (dur * 1.1)) * Math.min(1, (dur - t) / 0.03);
    const low = glide(dur, (t) => sweep(f, g, (t - dur * 0.35) / (dur * 0.4)) * (1 + 0.7 * Math.exp(-t / 0.012)), env);
    const up = glide(dur, (t) => 2 * sweep(f, g, (t - dur * 0.35) / (dur * 0.4)), env);
    return filter(drive(mix([low, 1], [up, 0.5]), 3), 'low', 1300);
  };
  // a chord stab: each note is a stack of harmonics, and the high ones die first
  const chord = (notes, dur, ring) => {
    const x = new Float32Array(at(dur));
    for (const f of notes) for (const detune of [0.9965, 1.0035]) for (let k = 1; k <= 9 && f * k < 3200; k++) {
      const part = glide(dur, () => f * detune * k, (t) => Math.min(1, t / 0.004) * Math.exp(-t / ring) * Math.exp(-k * (0.21 + t / (ring * 1.4))) * 1.3);
      for (let i = 0; i < x.length; i++) x[i] += part[i] / notes.length;
    }
    return x;
  };
  const pluck = (f) => mix([glide(0.5, () => f, (t) => Math.min(1, t / 0.002) * Math.exp(-t / 0.13)), 1], [glide(0.3, () => 2 * f, (t) => Math.exp(-t / 0.05)), 0.3], [glide(0.1, () => 5 * f, (t) => Math.exp(-t / 0.012)), 0.12]);
  // the pull into a big hit: a chord and a wash of air, played backwards
  const pull = (notes, dur) => reversed(mix([chord(notes, dur, dur * 0.4), 0.8], [filter(make(dur, (t) => hiss() * Math.exp(-t / (dur * 0.3))), 'band', 2400, 0.5), 0.5]));

  /* ---------- the bikes ---------- */
  const clips = {};
  if (bikes) for (const name of ['ramp', 'land', 'far', 'windup', 'blips']) clips[name] = readWav(await load(`bike-${name}`));
  function bike(name, speed) { // speed also moves the pitch
    const s = clips[name], x = new Float32Array(Math.floor((s.length - 2) / speed)), edge = at(0.006);
    for (let i = 0; i < x.length; i++) {
      const p = i * speed, k = Math.floor(p);
      x[i] = s[k] + (s[k + 1] - s[k]) * (p - k);
    }
    filter(filter(x, 'high', 90), 'low', 6800);
    let e = 0; for (const v of x) e += v * v;
    const g = 0.2 / Math.sqrt(e / x.length); // every clip at the same loudness, then rounded off gently
    for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * g * 1.2) / 1.2 * Math.min(1, i / edge, (x.length - i) / edge);
    return x;
  }

  /* ---------- the desk: stereo buses that wrap round at the loop ---------- */
  const bus = () => [new Float32Array(N), new Float32Array(N)];
  const drums = bus(), bass = bus(), music = bus(), moto = bus(), hits = bus();
  const room = new Float32Array(N); // what the reverb hears
  const kicks = [];
  function put(b, x, t, gain = 1, { pan = 0, send = 0 } = {}) { // pan: a number, or a function of 0..1 through the sound
    const start = at(t);
    for (let i = 0; i < x.length; i++) {
      const j = (((start + i) % N) + N) % N, a = (typeof pan === 'function' ? pan(i / x.length) : pan) * Math.PI / 4 + Math.PI / 4;
      b[0][j] += x[i] * gain * Math.cos(a) * Math.SQRT2; b[1][j] += x[i] * gain * Math.sin(a) * Math.SQRT2;
      room[j] += x[i] * gain * send;
    }
  }
  const K = (t, v = 1) => { put(drums, kick, t, 0.7 * v); kicks.push([t, v]); };
  const S = (t, v = 1) => put(drums, snare, t, 0.8 * v, { send: 0.12 });
  const H = (t, v = 1) => put(drums, hat, t, 0.62 * v * (0.9 + 0.2 * rand()), { pan: 0.18 });
  const O = (t, v = 1) => put(drums, openHat, t, 0.5 * v, { pan: -0.12, send: 0.03 });
  const R = (t, v = 1, pan = 0) => put(hits, rim, t, 0.4 * v, { pan, send: 0.18 });
  const B = (t, note, dur, v = 1, to) => put(bass, sub(note, dur, to), t, 0.27 * v);
  const C = (t, notes, v = 1, dur = 0.34) => put(music, chord(notes, dur, dur * 0.42), t, 0.8 * v, { send: 0.28 });
  const SLAM = (t, v = 1, air = 0.5) => { put(hits, slam, t, 0.66 * v, { send: 0.18 }); put(hits, wash, t, 0.42 * air, { send: 0.12 }); kicks.push([t, 1.15 * v]); };
  const SWING = 0.012; // the sixteenths between the eighths land a hair late

  /** The beat: a kick on every beat, a snare on the second and fourth, hats between. */
  function groove(from, to, { snares = 'back', hats = 1 } = {}) {
    for (let b = Math.round(from / BEAT); b * BEAT < to - 0.01; b++) {
      const t = b * BEAT;
      K(t);
      if (snares === 'back') { if (b % 2) S(t); } else S(t + BEAT / 2, b % 2 ? 1 : 0.8); // or double time
      H(t, 0.55 * hats); H(t + BEAT / 4 + SWING, 0.8 * hats); O(t + BEAT / 2, hats); H(t + (3 * BEAT) / 4 + SWING, 0.7 * hats);
    }
  }

  /* ---------- 0–2 hook ---------- */
  SLAM(CUE.slamIrish, 1); B(CUE.slamIrish, 'E1', 0.36);
  SLAM(CUE.slamHills, 0.88, 0.2); B(CUE.slamHills, 'E1', 0.36);
  SLAM(CUE.slamMX, 1.08); B(CUE.slamMX, 'G1', 0.5, 1, 'E1');
  C(CUE.slamIrish, EM, 1.1); C(CUE.slamHills, EM, 0.9); C(CUE.slamMX, CM, 1.2, 0.5);
  R(0.375, 0.5, -0.3); R(0.875, 0.6, 0.3);
  [0, 1, 2].forEach((i) => R(CUE.snap[0] + 0.18 + i * 0.03, 0.55 + 0.15 * i, (i - 1) * 0.5)); // the letters lock together
  [1.5, 1.625, 1.75, 1.875].forEach((t, i) => S(t, 0.5 + 0.13 * i));
  put(music, pull(EM, 0.5), 1.5, 0.3, { send: 0.2 });

  /* ---------- 2–5 track ---------- */
  groove(2, 5);
  [[2, 'E1', 0.4], [2.75, 'E1', 0.2], [3, 'G1', 0.4], [3.5, 'A1', 0.22], [3.75, 'G1', 0.2], [4, 'C2', 0.4], [4.5, 'C2', 0.2], [4.75, 'B1', 0.2]].forEach(([t, n, d]) => B(t, n, d));
  [2.25, 2.625, 3.25, 3.625].forEach((t) => C(t, EM)); [4.25, 4.625].forEach((t) => C(t, CM));
  // the lap draws itself: a line of soft notes climbing with it, and one bright one when it closes
  [329.6, 392, 440, 493.9, 587.3, 659.3].forEach((f, i) => put(music, pluck(f), 2 + i * 0.25 + (i % 2 ? SWING : 0), 0.13 + 0.012 * i, { pan: -0.5 + i * 0.2, send: 0.4 }));
  put(music, pluck(987.8), CUE.pulse[0] + 0.08, 0.24, { send: 0.7 });

  /* ---------- 5–9 speed ---------- */
  groove(5, 6.2);
  [[5, 'D2', 0.4], [5.5, 'D2', 0.2], [5.75, 'B1', 0.2], [6, 'E1', 0.5]].forEach(([t, n, d]) => B(t, n, d));
  [5.25, 5.625].forEach((t) => C(t, DM));
  [6.5, 7, 7.5].forEach((t, i) => { put(drums, kick, t, 0.26 - 0.03 * i); put(drums, kick, t + 0.16, 0.15); }); // a heartbeat, heard from underwater
  put(music, chord([82.4, 123.5, 164.8, 246.9], 1.7, 0.9), 6.2, 0.2, { send: 0.5 });
  put(hits, pull(EM, 0.62), CUE.land - 0.65, 0.62, { send: 0.12 });
  SLAM(CUE.land, 1.15, 0.8); B(CUE.land, 'E1', 0.4);
  groove(8, 9);
  [[8.5, 'G1', 0.22], [8.75, 'A1', 0.22]].forEach(([t, n, d]) => B(t, n, d));
  C(8, EM, 1.2); C(8.25, EM); C(8.625, EM);
  for (let i = 0; i < 46; i++) { // the roost: clods of dirt hitting the lens
    const p = Math.pow(rand(), 0.6), f = 260 + 900 * rand();
    put(hits, filter(make(0.03, (t) => hiss() * Math.exp(-t / 0.006)), 'band', f, 1.4), CUE.roostWall[0] + 0.42 * p, 0.5 * (0.3 + 0.7 * p), { pan: hiss() * 0.8, send: 0.06 });
  }

  /* ---------- 9–12 montage: double time, an accent for every cut ---------- */
  groove(9, 11.5, { snares: 'double' });
  SLAM(CUE.morph, 0.8, 0.4);
  B(9, 'E1', 0.46, 1, 'E2'); // the tyre turns into a sprocket: the bass slides up with it
  [0, 0.0625, 0.125].forEach((d) => K(CUE.mask + d, 0.75)); B(CUE.mask, 'E1', 0.4);
  put(hits, pull(CM, 0.3), 9.72, 0.5);
  SLAM(CUE.flip, 0.7, 0.3); B(CUE.flip, 'C2', 0.3); R(10.27, 1, 0.4); R(10.42, 0.8, -0.4);
  B(CUE.wipe, 'C2', 0.46, 1, 'G1'); // the ink floods down: so does the bass
  for (let i = 0; i < 8; i++) R(10.75 + i * 0.03125, 0.35 + 0.06 * i, -0.7 + i * 0.2); // the grid stamps in
  SLAM(CUE.grid, 0.75, 0.3); B(CUE.grid, 'D2', 0.3); B(11.375, 'D2', 0.1);
  K(CUE.dissolve); B(CUE.dissolve, 'B1', 0.45); S(11.75, 1);
  [9.25, 9.625].forEach((t) => C(t, EM)); [10.25, 10.625].forEach((t) => C(t, CM)); [11.25, 11.625].forEach((t) => C(t, DM));

  /* ---------- 12–15 resolve ---------- */
  for (let t = CUE.converge[0], k = 0; t < CUE.stamp - 0.1; k++) { // eighths, sixteenths, thirty-seconds, then a gap
    const p = (t - 12) / 0.9;
    S(t, 0.3 + 0.5 * p); if (k % 2 === 0) H(t, 0.5 + 0.4 * p);
    t += p < 0.5 ? 0.125 : p < 0.82 ? 0.0625 : 0.03125;
  }
  K(12); K(12.5);
  put(hits, pull(EM, 0.9), CUE.stamp - 0.93, 0.45, { send: 0.1 });
  SLAM(CUE.stamp, 1.25, 1); B(CUE.stamp, 'E1', 1.5, 1.05);
  put(music, chord([82.4, 164.8, 196, 246.9, 370, 493.9], 2.2, 0.95), CUE.stamp, 1.3, { send: 0.6 });
  [493.9, 587.3, 659.3, 740, 880, 987.8].forEach((f, i) => put(music, pluck(f), CUE.tagline + i * 0.0625, 0.1, { pan: -0.4 + i * 0.16, send: 0.5 })); // the tagline, letter by letter
  put(hits, kick, CUE.url, 0.35, { send: 0.2 });
  put(hits, pull(EM, 0.3), DURATION - 0.3, 0.5); // the next slam, already falling

  if (bikes) {
    put(moto, bike('blips', 0.99), 1.47, 0.42, { pan: (p) => -0.6 + p * 0.5, send: 0.3 });
    // far off, coming closer as the camera pushes along the track, shifting exactly on the cut
    const far = bike('far', 0.945), dull = filter(filter(far.slice(), 'low', 900), 'low', 900);
    for (let i = 0; i < far.length; i++) { const p = i / far.length; far[i] = (dull[i] * (1 - p * p) + far[i] * p * p) * (0.12 + 0.6 * p * p); }
    put(moto, far, 5 - far.length / SR, 1, { pan: (p) => 0.5 - 0.5 * p, send: 0.35 });
    // up the ramp; the throttle closes as the wheels leave it, and only the echo carries on
    const ramp = bike('ramp', 1.045);
    put(moto, ramp, CUE.takeoff + 0.03 - ramp.length / SR, 1, { pan: (p) => -0.25 + p * 0.3, send: 0.22 });
    const tail = ramp.slice(-at(0.16));
    for (let i = 0; i < tail.length; i++) room[at(CUE.takeoff - 0.13) + i] += tail[i] * 1.6 * Math.min(1, i / 1500);
    put(moto, bike('land', 1.03), CUE.land + 0.02, 1.05, { pan: (p) => 0.05 + p * 0.35, send: 0.2 });
    // the wind-up: the throttle cuts and the stamp hits in the same instant
    const up = bike('windup', 0.985);
    for (let i = 0; i < up.length; i++) up[i] *= 0.45 + 0.65 * (i / up.length);
    put(moto, up, CUE.stamp - 0.012 - up.length / SR, 1, { pan: (p) => -0.3 + p * 0.3, send: 0.18 });
  }

  /* ---------- mixing ---------- */
  // everything else ducks out of the kick's way, which is what makes it pump
  const dip = new Float32Array(N).fill(1);
  for (const [t, v] of kicks) for (let i = 0, s = at(t); i < at(0.3); i++) { const j = (s + i) % N; dip[j] = Math.min(dip[j], 1 - Math.min(0.85, 0.8 * v) * Math.exp(-i / SR / 0.075)); }
  const duck = (b, depth) => b.forEach((c) => { for (let i = 0; i < N; i++) c[i] *= 1 - depth * (1 - dip[i]); });
  duck(bass, 0.95); duck(music, 0.7); duck(moto, 0.4);

  // in the air the beat goes underwater, and comes back up for the landing
  const open = (t) => (t < CUE.slowDown[0] || t >= CUE.land ? 20000 : t < CUE.slowUp[0]
    ? sweep(16000, 260, (t - CUE.slowDown[0]) / (CUE.slowDown[1] - CUE.slowDown[0]))
    : sweep(260, 9000, Math.pow((t - CUE.slowUp[0]) / (CUE.land - CUE.slowUp[0]), 2)));
  for (const b of [drums, bass, music]) for (const c of b) {
    let s1 = 0, s2 = 0;
    for (let i = at(CUE.slowDown[0]); i < at(CUE.land); i++) { // a filter that can move without clicking
      const g = Math.tan(Math.PI * Math.min(open(i / SR), 20000) / SR), k = 1.2, h = 1 / (1 + g * (g + k));
      const hp = (c[i] - (g + k) * s1 - s2) * h, bp = g * hp + s1, lp = g * bp + s2;
      s1 = g * hp + bp; s2 = g * bp + lp; c[i] = lp;
    }
  }

  const wet = reverb(filter(filter(room, 'high', 220), 'low', 5200));
  const out = bus();
  for (let c = 0; c < 2; c++) {
    for (let i = 0; i < N; i++) out[c][i] = drums[c][i] + bass[c][i] * 0.95 + music[c][i] + moto[c][i] * 1.15 + hits[c][i] + wet[c][i] * 0.9;
    for (let i = 0; i < N; i++) out[c][i] *= 0.6;
  }
  return master(out);

  /** A small dark room: eight delay lines feeding each other. Two laps, so the tail wraps too. */
  function reverb(x) {
    const lines = [1423, 1777, 1973, 2099, 2557, 2879, 3251, 3511].map((n) => ({ d: new Float32Array(n), i: 0, lp: 0, g: Math.pow(10, -3 * n / SR / 1.5) }));
    const y = bus();
    for (let lap = 0; lap < 2; lap++) for (let i = 0; i < N; i++) {
      let sum = 0, l = 0, r = 0;
      lines.forEach((d, k) => { d.lp += 0.45 * (d.d[d.i] - d.lp); d.o = d.lp * d.g; sum += d.o; if (k % 2) r += d.o * (k % 4 === 1 ? 1 : -1); else l += d.o * (k % 4 ? -1 : 1); });
      for (const d of lines) { d.d[d.i] = x[i] * 0.5 + d.o - sum / 4; d.i = (d.i + 1) % d.d.length; }
      if (lap) { y[0][i] = l; y[1][i] = r; }
    }
    return y;
  }

  /** Glue, a little warmth, and a ceiling. Two laps again, so the level doesn't jump at the loop. */
  function master([L, R]) {
    filter(L, 'high', 32); filter(R, 'high', 32);
    let e = 0, hold = 1;
    const ahead = at(0.004), oL = new Float32Array(N), oR = new Float32Array(N);
    for (let lap = 0; lap < 2; lap++) for (let i = 0; i < N; i++) {
      const p = Math.max(Math.abs(L[i]), Math.abs(R[i]));
      e += (p - e) * (p > e ? 0.0025 : 0.00016);
      const g = e > 0.4 ? Math.pow(e / 0.4, -0.3) : 1;
      if (lap) { oL[i] = Math.tanh(L[i] * g * 1.05); oR[i] = Math.tanh(R[i] * g * 1.05); }
    }
    const y = bus();
    for (let lap = 0; lap < 2; lap++) for (let i = 0; i < N; i++) {
      const j = (i + ahead) % N, need = Math.min(1, 0.86 / Math.max(1e-6, Math.abs(oL[j]), Math.abs(oR[j])));
      hold = need < hold ? hold + (need - hold) * 0.03 : hold + (1 - hold) * 0.0002;
      if (lap) { y[0][i] = oL[i] * hold; y[1][i] = oR[i] * hold; }
    }
    return y;
  }
}

/** A mono 16-bit WAV, as samples from -1 to 1. */
function readWav(ab) {
  const v = new DataView(ab);
  for (let i = 12; i < v.byteLength - 8;) {
    const id = v.getUint32(i), n = v.getUint32(i + 4, true);
    if (id === 0x64617461) return Float32Array.from({ length: n / 2 }, (_, k) => v.getInt16(i + 8 + k * 2, true) / 32768); // "data"
    i += 8 + n + (n & 1);
  }
  throw new Error('not a WAV file');
}

/** 16-bit PCM WAV, base64 (to hand to Node through the page). */
export function wavBase64(chans) {
  const n = chans[0].length, ch = chans.length;
  const buf = new ArrayBuffer(44 + n * ch * 2);
  const v = new DataView(buf);
  const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + n * ch * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
  v.setUint32(24, SR, true); v.setUint32(28, SR * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true);
  w(36, 'data'); v.setUint32(40, n * ch * 2, true);
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) {
    const s = Math.max(-1, Math.min(1, chans[c][i] + (Math.random() - Math.random()) / 65536));
    v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true); o += 2;
  }
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
