/* =====================================================================
   The soundtrack, synthesised in code (Web Audio, OfflineAudioContext).
   ---------------------------------------------------------------------
   Royalty-free by construction: every sound is generated here from
   oscillators and noise, nothing is sampled.

   In sync by construction: hits are scheduled from the same cue sheet
   (config.js CUE) the visuals use, at 120 BPM so the grid and the edit
   agree. The engine reads the speed section's physics (speed-physics.js):
   its pitch follows the throttle and drops with the slow-mo time ramp
   (pitch x rate^0.75, like slowed tape), then screams back on the snap.

   Seamless loop: the score is rendered twice in a row (30 s) and the
   second pass is kept, so reverb tails and the riser into the first slam
   wrap around the loop point instead of being cut off.

   Arrangement (bars of 2 s)
     0–2   hook: three slams (beats 0, 1, 2), skid, drop whistle, lock click
     2–5   track: groove in; pen scribble follows the pen's speed
     5–9   speed: engine; drums drop out for the hang time, riser, landing hit
     9–12  montage: one sound per technique, on the beat
     12–15 resolve: riser into the stamp, chord, hold, whoosh into the loop
   ===================================================================== */
import { CUE, BEAT, DURATION } from '../config.js';
import * as P from '../scenes/speed-physics.js';
import { clamp, rng } from '../engine/math.js';

const SR = 48000;

export async function renderScore() {
  const passes = 2;
  const ctx = new OfflineAudioContext(2, SR * DURATION * passes, SR);
  const r = rng(2026);

  /* ---------- buses: music, sfx, reverb send, master glue ---------- */
  const master = ctx.createGain();
  master.gain.value = 0.9;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 4;
  comp.attack.value = 0.003; comp.release.value = 0.12;
  master.connect(comp).connect(ctx.destination);
  const music = ctx.createGain(); music.gain.value = 0.8;
  const musicLP = ctx.createBiquadFilter(); musicLP.type = 'lowpass'; musicLP.frequency.value = 18000;
  music.connect(musicLP).connect(master);
  const sfx = ctx.createGain(); sfx.gain.value = 0.85; sfx.connect(master);
  const verb = ctx.createConvolver();
  {
    const len = SR * 1.6, ir = ctx.createBuffer(2, len, SR);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (r() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    verb.buffer = ir;
  }
  const verbIn = ctx.createGain(); verbIn.gain.value = 0.22;
  verbIn.connect(verb).connect(master);

  /* ---------- building blocks ---------- */
  const noiseBuf = ctx.createBuffer(1, SR * 2, SR);
  { const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; }
  function noise(t, dur) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf; s.loop = true;
    s.start(t, r() * 1.5); s.stop(t + dur + 0.05);
    return s;
  }
  function env(g, t, a, peak, d, end = 0.0001) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(end, t + a + d);
  }
  function filt(type, f, q = 0.7) {
    const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b;
  }
  const out = (node, bus, send = 0) => {
    node.connect(bus);
    if (send) { const s = ctx.createGain(); s.gain.value = send; node.connect(s).connect(verbIn); }
  };

  function kick(t, v = 1, bus = music) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(165, t);
    o.frequency.exponentialRampToValueAtTime(47, t + 0.09);
    env(g, t, 0.002, 0.95 * v, 0.42);
    o.connect(g); out(g, bus);
    o.start(t); o.stop(t + 0.5);
    const c = noise(t, 0.01), cg = ctx.createGain(), hp = filt('highpass', 2500);
    env(cg, t, 0.0005, 0.3 * v, 0.012);
    c.connect(hp).connect(cg); out(cg, bus);
  }
  function snare(t, v = 1) {
    const n = noise(t, 0.25), g = ctx.createGain(), bp = filt('bandpass', 1900, 0.8), hp = filt('highpass', 500);
    env(g, t, 0.001, 0.55 * v, 0.17);
    n.connect(hp).connect(bp).connect(g); out(g, music, 0.5);
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(205, t); o.frequency.exponentialRampToValueAtTime(150, t + 0.08);
    env(og, t, 0.001, 0.4 * v, 0.09);
    o.connect(og); out(og, music); o.start(t); o.stop(t + 0.15);
  }
  function hat(t, open = false, v = 1) {
    const n = noise(t, open ? 0.3 : 0.06), g = ctx.createGain(), hp = filt('highpass', 7500);
    env(g, t, 0.001, 0.16 * v, open ? 0.22 : 0.035);
    n.connect(hp).connect(g); out(g, music, 0.15);
  }
  function crash(t, v = 1) {
    const n = noise(t, 2.2), g = ctx.createGain(), hp = filt('highpass', 4200);
    env(g, t, 0.002, 0.3 * v, 1.9);
    n.connect(hp).connect(g); out(g, music, 0.4);
    for (const f of [2710, 3930, 5210, 6330, 7810]) {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = 'square'; o.frequency.value = f;
      env(og, t, 0.002, 0.012 * v, 1.2);
      o.connect(filt('bandpass', 8000, 1)).connect(og); out(og, music);
      o.start(t); o.stop(t + 1.4);
    }
  }
  function impact(t, v = 1, boom = 42) {
    kick(t, v, sfx);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(boom * 1.6, t); o.frequency.exponentialRampToValueAtTime(boom, t + 0.25);
    env(g, t, 0.003, 0.75 * v, 1.0);
    o.connect(g); out(g, sfx); o.start(t); o.stop(t + 1.2);
    const n = noise(t, 0.4), ng = ctx.createGain(), lp = filt('lowpass', 1400);
    env(ng, t, 0.001, 0.55 * v, 0.28);
    n.connect(lp).connect(ng); out(ng, sfx, 0.6);
  }
  function whoosh(t, dur, f0, f1, v = 1, q = 1.2) {
    const n = noise(t, dur), g = ctx.createGain(), bp = filt('bandpass', f0, q);
    bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5 * v, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(bp).connect(g); out(g, sfx, 0.35);
  }
  function tick(t, f = 2400, v = 1) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'square'; o.frequency.value = f;
    env(g, t, 0.0005, 0.08 * v, 0.03);
    o.connect(filt('bandpass', f, 4)).connect(g); out(g, sfx, 0.3);
    o.start(t); o.stop(t + 0.05);
  }
  function bass(t, freq, dur, v = 1) {
    const o = ctx.createOscillator(), s = ctx.createOscillator(), g = ctx.createGain(), lp = filt('lowpass', 900, 6);
    o.type = 'sawtooth'; o.frequency.value = freq;
    s.type = 'sine'; s.frequency.value = freq / 2;
    lp.frequency.setValueAtTime(1100, t); lp.frequency.exponentialRampToValueAtTime(170, t + dur * 0.9);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.32 * v, t + 0.006);
    g.gain.setValueAtTime(0.32 * v, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp).connect(g); s.connect(g); out(g, music);
    o.start(t); s.start(t); o.stop(t + dur + 0.02); s.stop(t + dur + 0.02);
  }
  function scribble(t0, t1, speed) {
    // pen on paper: band-passed noise whose level follows how fast the pen moves
    const n = noise(t0, t1 - t0), g = ctx.createGain(), bp = filt('bandpass', 2600, 1.4);
    const steps = Math.ceil((t1 - t0) * 100);
    const curve = new Float32Array(steps);
    for (let i = 0; i < steps; i++) {
      const tt = t0 + (i / steps) * (t1 - t0);
      curve[i] = 0.0001 + 0.12 * clamp(speed(tt)) * (0.75 + 0.25 * Math.sin(tt * 90));
    }
    g.gain.setValueCurveAtTime(curve, t0, t1 - t0);
    n.connect(bp).connect(g); out(g, sfx, 0.2);
  }
  function pad(t, dur, freqs, v = 1) {
    const g = ctx.createGain(), lp = filt('lowpass', 1600, 0.5);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.07 * v, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.03 * v, t + dur * 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    for (const f of freqs) for (const d of [-6, 6]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d;
      o.connect(lp); o.start(t); o.stop(t + dur + 0.05);
    }
    lp.connect(g); out(g, music, 0.6);
  }

  /* ---------- the engine: follows the bike ---------- */
  function engine(offset, a, b) {
    // a, b are reel times; the physics is read in reel time, scheduled at offset + t
    const t0 = offset + a, t1 = offset + b;
    const steps = Math.ceil((b - a) * 200);
    const fr = new Float32Array(steps), am = new Float32Array(steps), vol = new Float32Array(steps);
    for (let i = 0; i < steps; i++) {
      const t = a + (i / steps) * (b - a);
      let f, v;
      if (t < P.T0) {
        // the rider dot on the map: far off, getting closer as the camera pushes in
        const q = clamp((t - CUE.push[0]) / (P.T0 - CUE.push[0]));
        f = 70 + 60 * q; v = 0.05 + 0.4 * q * q;
      } else {
        const ta = P.tau(t), thr = P.throttle(ta), rate = P.rate(t);
        const after = ta > P.TAU_LAND ? Math.min(1, (ta - P.TAU_LAND) * 1.2) : 0;
        f = (78 + 70 * thr + 30 * after) * Math.pow(rate, 0.75);
        // slowed tape also gets quieter: the hang time is the hush before the landing
        v = (0.45 + 0.25 * thr) * (0.3 + 0.7 * Math.min(1, rate))
          * (t > CUE.roostWall[1] - 0.05 ? clamp((CUE.roostWall[1] + 0.1 - t) / 0.15) : 1);
      }
      fr[i] = f; am[i] = f / 2; vol[i] = Math.max(0.0001, v);
    }
    const dur = t1 - t0;
    const shaper = ctx.createWaveShaper();
    const k = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = (i / 1023) * 2 - 1; k[i] = Math.tanh(3.2 * x); }
    shaper.curve = k;
    const g = ctx.createGain(), lp = filt('lowpass', 2300, 0.9), trem = ctx.createGain();
    g.gain.setValueCurveAtTime(vol, t0, dur);
    for (const [type, mul, lvl] of [['sawtooth', 1, 0.5], ['square', 2.005, 0.22], ['sawtooth', 0.5, 0.4]]) {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = type; og.gain.value = lvl;
      o.frequency.setValueCurveAtTime(fr.map((f) => f * mul), t0, dur);
      o.connect(og).connect(trem); o.start(t0); o.stop(t1 + 0.05);
    }
    // the "braap": amplitude chopped at the firing rate
    const lfo = ctx.createOscillator(), lfoG = ctx.createGain();
    lfo.type = 'square'; lfo.frequency.setValueCurveAtTime(am, t0, dur);
    lfoG.gain.value = 0.35; trem.gain.value = 0.65;
    lfo.connect(lfoG).connect(trem.gain); lfo.start(t0); lfo.stop(t1 + 0.05);
    trem.connect(shaper).connect(lp).connect(g); out(g, sfx, 0.15);
  }

  /* ---------- the score, scheduled twice ---------- */
  const E2 = 82.41, G2 = 98.0, A2 = 110.0, D2 = 73.42, B1 = 61.74, C2 = 65.41;
  for (let pass = 0; pass < passes; pass++) {
    const o = pass * DURATION;
    const at = (t) => o + t;

    // 0–2 hook
    impact(at(CUE.slamIrish), 1, 44); crash(at(CUE.slamIrish), 0.8);
    impact(at(CUE.slamHills), 0.8, 50);
    whoosh(at(0.33), 0.19, 900, 3800, 0.6, 2);           // the skid
    whoosh(at(0.83), 0.17, 4000, 700, 0.5, 3);           // MX dropping in
    impact(at(CUE.slamMX), 1.15, 38); crash(at(CUE.slamMX), 0.6);
    for (let i = 0; i < 3; i++) tick(at(CUE.snap[0] + i * 0.03 + 0.18), 1800 + i * 500, 1.2);
    kick(at(CUE.snap[1]), 0.5, sfx);
    scribble(at(CUE.ring[0]), at(CUE.ring[1]), () => 0.9);
    whoosh(at(CUE.iris[0]), CUE.iris[1] - CUE.iris[0] + 0.1, 300, 5000, 0.9, 0.8);
    snare(at(1.5), 0.5); snare(at(1.625), 0.6); snare(at(1.75), 0.75); snare(at(1.875), 0.9);
    for (const [t, f] of [[0, E2], [0.5, E2], [1.0, E2]]) bass(at(t), f, 0.45, 1.1);

    // 2–5 track: groove in, pen scribble, engine creeping in
    for (let b = 4; b < 10; b++) {
      const t = b * BEAT;
      kick(at(t));
      hat(at(t + BEAT / 2), true, 0.8);
      hat(at(t + BEAT / 4), false, 0.6); hat(at(t + (3 * BEAT) / 4), false, 0.6);
      if (b % 2 === 1) snare(at(t), 0.85);
    }
    const riff = [E2, E2, G2, E2, A2, G2, E2, D2];
    for (let i = 0; i < 12; i++) bass(at(2 + i * 0.25), riff[i % 8], 0.22);
    const drawSpeed = (t) => {
      const p = (t - o - CUE.draw[0]) / (CUE.draw[1] - CUE.draw[0]);
      return Math.sin(Math.PI * clamp(p)) * 1.1;
    };
    scribble(at(CUE.draw[0]), at(CUE.draw[1]), drawSpeed);
    whoosh(at(CUE.push[0] + 0.6), 0.85, 200, 2600, 0.7, 0.9);
    engine(o, CUE.push[0], CUE.roostWall[1] + 0.1);

    // 5–9 speed
    for (let b = 10; b < 13; b++) {
      const t = b * BEAT;
      kick(at(t)); hat(at(t + BEAT / 2), true, 0.7); hat(at(t + BEAT / 4), false, 0.5); hat(at(t + 0.375), false, 0.5);
      if (b % 2 === 1) snare(at(t), 0.85);
    }
    for (let i = 0; i < 5; i++) bass(at(5 + i * 0.25), [E2, E2, G2, A2, B1][i], 0.22);
    kick(at(CUE.takeoff), 0.5, sfx);
    whoosh(at(CUE.takeoff), 0.4, 600, 200, 0.5);
    // hang time: the music falls away (filter closes), wind, a low drone, a riser to the landing
    musicLP.frequency.setValueAtTime(18000, at(CUE.slowDown[0]));
    musicLP.frequency.exponentialRampToValueAtTime(260, at(CUE.slowDown[1] + 0.1));
    musicLP.frequency.setValueAtTime(260, at(CUE.slowUp[0]));
    musicLP.frequency.exponentialRampToValueAtTime(18000, at(CUE.land));
    whoosh(at(CUE.slowDown[0]), 1.3, 400, 900, 0.35, 0.5);
    pad(at(CUE.slowDown[0]), 1.4, [E2, B1 * 2], 1.2);
    whoosh(at(CUE.slowUp[0] - 0.35), CUE.land - CUE.slowUp[0] + 0.35, 200, 8000, 1.0, 0.7);
    impact(at(CUE.land), 1.2, 40); crash(at(CUE.land), 0.9);
    for (let b = 16; b < 18; b++) {
      const t = b * BEAT;
      kick(at(t)); hat(at(t + BEAT / 2), true, 0.8); hat(at(t + BEAT / 4), false, 0.6); hat(at(t + 0.375), false, 0.6);
      if (b % 2 === 1) snare(at(t), 0.9);
    }
    for (let i = 0; i < 4; i++) bass(at(8 + i * 0.25), [E2, G2, A2, B1 * 2][i], 0.22);
    whoosh(at(CUE.roostWall[0]), CUE.roostWall[1] - CUE.roostWall[0], 1500, 300, 0.9, 0.6);

    // 9–12 montage, one sound per technique
    impact(at(CUE.morph), 0.9, 46); crash(at(CUE.morph), 0.5);
    whoosh(at(CUE.morph), 0.2, 5000, 1500, 0.6, 1);                 // tear-off
    { const os = ctx.createOscillator(), g = ctx.createGain();       // the morph: a rising sine "bwomp"
      os.frequency.setValueAtTime(110, at(9.1)); os.frequency.exponentialRampToValueAtTime(330, at(9.47));
      env(g, at(9.1), 0.03, 0.18, 0.36); os.connect(g); out(g, sfx, 0.3); os.start(at(9.1)); os.stop(at(9.5)); }
    for (let i = 0; i < 3; i++) { kick(at(CUE.mask + i * 0.045), 0.45, sfx); tick(at(CUE.mask + i * 0.045), 900, 1.2); }
    whoosh(at(9.78), 0.24, 300, 6000, 0.8, 0.9);                     // through the O
    tick(at(10.27), 3200, 1.6); whoosh(at(10.12), 0.22, 2500, 900, 0.45, 2); kick(at(10.42), 0.4, sfx); // card flip
    whoosh(at(CUE.wipe), 0.34, 250, 1200, 0.9, 0.5);                 // ink flood
    for (let i = 0; i < 12; i++) tick(at(10.78 + (i / 12) * 0.16), 1500 + 140 * i, 0.9); // grid stamps
    whoosh(at(11.04), 0.32, 800, 3000, 0.5, 1.5);
    whoosh(at(CUE.dissolve), 0.5, 6000, 9000, 0.5, 1.5);             // dissolve sizzle
    for (let b = 18; b < 24; b++) {
      const t = b * BEAT;
      kick(at(t)); hat(at(t + BEAT / 2), true, 0.8); hat(at(t + BEAT / 4), false, 0.6); hat(at(t + 0.375), false, 0.6);
      snare(at(t + BEAT / 2), b % 2 ? 0.9 : 0.6);
    }
    for (let i = 0; i < 12; i++) bass(at(9 + i * 0.25), [E2, E2, G2, E2, A2, G2, C2 * 2, D2][i % 8], 0.22);

    // 12–15 resolve: a build while the dots fly home (snare roll 8ths -> 16ths -> 32nds, rising)
    whoosh(at(CUE.converge[0]), CUE.stamp - CUE.converge[0], 150, 7000, 1.0, 0.6);
    for (let k = 0, t = 12.0; t < CUE.stamp - 0.01; k++) {
      const p = (t - 12) / (CUE.stamp - 12);
      snare(at(t), 0.25 + 0.6 * p);
      if (k % 2 === 0) hat(at(t), false, 0.5 + 0.5 * p);
      t += p < 0.5 ? 0.125 : p < 0.8 ? 0.0625 : 0.03125;
    }
    { const os = ctx.createOscillator(), g = ctx.createGain();     // rising tone under the roll
      os.type = 'triangle'; os.frequency.setValueAtTime(165, at(12.0)); os.frequency.exponentialRampToValueAtTime(660, at(CUE.stamp));
      g.gain.setValueAtTime(0.0001, at(12.0)); g.gain.exponentialRampToValueAtTime(0.09, at(CUE.stamp - 0.02)); g.gain.setValueAtTime(0.0001, at(CUE.stamp));
      os.connect(g); out(g, music, 0.3); os.start(at(12.0)); os.stop(at(CUE.stamp)); }
    impact(at(CUE.stamp), 1.2, 41); crash(at(CUE.stamp), 1);
    bass(at(CUE.stamp), E2, 1.6, 1.2);
    pad(at(CUE.stamp), 1.7, [E2 * 2, G2 * 2, B1 * 4, E2 * 4], 1.4);
    scribble(at(CUE.ringEnd[0]), at(CUE.ringEnd[1]), () => 0.9);
    for (let i = 0; i < 6; i++) tick(at(CUE.tagline + i * 0.07), 2600 + 200 * i, 0.5);
    whoosh(at(CUE.preroll - 0.05), DURATION - CUE.preroll + 0.05, 7000, 300, 0.9, 0.9); // the first word falling in
  }

  const buf = await ctx.startRendering();
  // keep the second pass: its start already contains the tails of the first
  const start = SR * DURATION, n = SR * DURATION;
  return [0, 1].map((c) => buf.getChannelData(c).slice(start, start + n));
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
