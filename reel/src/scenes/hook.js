/* =====================================================================
   0–2 s  HOOK: kinetic type slam
   ---------------------------------------------------------------------
   Three words hit on three beats, each from a different axis so the hits
   feel varied but related:
     Irish  falls from the camera (z), squashes on impact   beat 0
     Hills  skids in from the right (x), leans into the stop  beat 1
     MX     drops from above (y), the heaviest hit            beat 2
   Each impact throws a dirt burst and a decaying camera shake. Before each
   new word lands, the stack shifts up to make room (anticipation, not
   reaction). On beat 2.5 the three words snap together into the one exact
   name, IrishHillsMX (DESIGN.md: the name is never split or uppercased in
   the final read). Then the site's hand-drawn circle is drawn around MX.

   Transition out (motivated): the camera pushes through the circle. Paper
   is pulled across inside it like a squeegee pass, and the track map is
   already printed on that paper, so the ring becomes a window into scene 2.

   Loop seam: the hook's clock starts PRE seconds early. Over the last
   frames of the reel, the first word is already falling toward the held
   lockup, and at t = 0 its impact blows the old lockup apart. The cut from
   15 s to 0 s is therefore a cut on action, with nothing to see as a jump.
   ===================================================================== */
import { C, COPY, CUE, FONT } from '../config.js';
import { gsap, E } from '../engine/ease.js';
import { font, inkBox, textW } from '../engine/draw.js';
import { burst, drawBurst } from '../engine/particles.js';
import { shake, prog, clamp, lerp } from '../engine/math.js';
import { drawLockup, drawRing, makeRing } from './lockup.js';

export const PRE = 0.3;

export function createHook(ctx, L, LK) {
  const { W, H, u } = L;
  /* ---------- layout ---------- */
  font(ctx, 100);
  const box = COPY.words.map((w) => inkBox(ctx, w));
  const capH = -inkBox(ctx, 'IH').top;          // cap height at 100px
  const lineStep = 84;                          // stacked baseline step at 100px
  const S1 = Math.min(
    (L.safe.w * 0.92) / Math.max(...box.map((b) => b.width)),
    (L.safe.h * 0.94) / (capH + 2 * lineStep),
  ) * 100;
  const k1 = S1 / 100;
  const ww = box.map((b) => b.width * k1);       // word widths at S1
  const wholeW = textW(ctx, 'IrishHillsMX');
  const S2 = ((L.safe.w * (L.portrait ? 0.94 : 0.78)) / wholeW) * 100;
  const k2 = S2 / 100;
  const prefix = [0, textW(ctx, 'Irish'), textW(ctx, 'IrishHills')];
  const left2 = L.cx - (wholeW * k2) / 2;
  const yC = L.safeCy;
  const step = lineStep * k1;

  // one-line targets (centre of each word at S2) and the ring around MX
  const one = COPY.words.map((w, i) => ({
    cx: left2 + prefix[i] * k2 + (box[i].width * k2) / 2,
    cy: yC,
  }));
  const mxL = left2 + prefix[2] * k2, mxW = box[2].width * k2;
  const ringBox = { x: mxL - 0.2 * S2, y: yC - (capH * k2) / 2 - 0.15 * S2, w: mxW + 0.4 * S2, h: capH * k2 + 0.28 * S2 };
  const ring = { ring: makeRing(ringBox.x, ringBox.y, ringBox.w, ringBox.h), ringWidth: Math.max(4, 0.05 * S2) };
  const ringC = { x: ringBox.x + ringBox.w / 2, y: ringBox.y + ringBox.h / 2 };

  /* ---------- state animated by the timeline ---------- */
  const words = COPY.words.map((text, i) => ({
    text, i, w: ww[i], color: i === 2 ? C.orangeLit : C.paper,
    cx: L.cx, cy: yC, s: 1, sx: 1, sy: 1, rot: 0, on: 0,
  }));
  const [wI, wH, wM] = words;
  const st = { ring: 0, pull: 0, zoom: 1, shockP: 0 };

  /* ---------- choreography (hook clock = t + PRE) ---------- */
  const T = (t) => t + PRE;
  // immediateRender off: a fromTo must not write its start values at build time,
  // or a later tween's "from" leaks into frames before it starts when seeking.
  // Each property's chain of tweens starts from the state object's initial value.
  const tl = gsap.timeline({ paused: true, defaults: { immediateRender: false } });
  // Irish: falls from the camera
  tl.set(wI, { on: 1 }, T(-0.26))
    .fromTo(wI, { s: 3.8 }, { s: 1, duration: 0.26, ease: 'slam' }, T(-0.26))
    .fromTo(wI, { sx: 1.18, sy: 0.78 }, { sx: 1, sy: 1, duration: 0.42, ease: 'elastic.out(1, 0.38)' }, T(0))
    // make room for Hills before it lands (anticipation)
    .fromTo(wI, { cy: yC }, { cy: yC - step / 2, duration: 0.24, ease: 'settle' }, T(0.32));
  // Hills: skids in from the right
  tl.set(wH, { on: 1, cy: yC + step / 2 }, T(0.33))
    .fromTo(wH, { cx: W + ww[1] * 0.7, rot: 0.1 }, { cx: L.cx, rot: 0, duration: 0.17, ease: 'slam' }, T(0.33))
    .fromTo(wH, { sx: 0.82, sy: 1.12, rot: -0.07 }, { sx: 1, sy: 1, rot: 0, duration: 0.4, ease: 'elastic.out(1, 0.42)' }, T(0.5))
    // make room for MX, staggered so the stack ripples upward
    .fromTo(wI, { cy: yC - step / 2 }, { cy: yC - step, duration: 0.22, ease: 'settle' }, T(0.8))
    .fromTo(wH, { cy: yC + step / 2 }, { cy: yC, duration: 0.22, ease: 'settle' }, T(0.83));
  // MX: drops from above, the big one
  tl.set(wM, { on: 1, cx: L.cx }, T(0.83))
    .fromTo(wM, { cy: -0.5 * H }, { cy: yC + step, duration: 0.17, ease: 'slam' }, T(0.83))
    .fromTo(wM, { sx: 1.22, sy: 0.74 }, { sx: 1, sy: 1, duration: 0.45, ease: 'elastic.out(1, 0.36)' }, T(1.0))
    .fromTo(st, { shockP: 0 }, { shockP: 1, duration: 0.5, ease: 'expo.out' }, T(1.0));
  // snap: the three words lock into one name, staggered left to right
  const snapStart = [yC - step, yC, yC + step];
  words.forEach((w, i) => {
    tl.fromTo(w, { cx: L.cx, cy: snapStart[i], s: 1 }, { cx: one[i].cx, cy: one[i].cy, s: k2 / k1, duration: 0.22, ease: 'snap' }, T(CUE.snap[0] + i * 0.03));
  });
  // the site's circle draws around MX
  tl.fromTo(st, { ring: 0 }, { ring: 1, duration: CUE.ring[1] - CUE.ring[0], ease: 'inkPull' }, T(CUE.ring[0]));
  // push through the ring: paper pulls across inside it, camera dives in
  tl.fromTo(st, { pull: 0 }, { pull: 1, duration: 0.16, ease: 'inkPull' }, T(CUE.iris[0] - 0.02))
    .fromTo(st, { zoom: 1 }, { zoom: 18, duration: CUE.iris[1] - CUE.iris[0], ease: 'expo.in' }, T(CUE.iris[0]));

  /* ---------- dirt ---------- */
  const dirt = [C.orange, C.orange, C.orangeLit, C.paper, C.paperDeep];
  const base1 = yC + (capH * k1) / 2;
  const bursts = [
    burst({
      seed: 11, t0: T(0), count: 150, spread: 0.04,
      at: (r) => [L.cx + r.range(-0.5, 0.5) * ww[0], base1 + r.range(-4, 4) * u],
      angle: [-Math.PI * 0.95, -Math.PI * 0.05], speed: [700 * u, 2300 * u], size: [2 * u, 7 * u],
      life: [0.5, 1.1], gravity: 3600 * u, drag: 1.7, colors: dirt,
    }),
    burst({
      seed: 23, t0: T(0.5), count: 120, spread: 0.05,
      at: (r) => [L.cx - ww[1] * r.range(0.3, 0.55), yC + step / 2 + (capH * k1) / 2 + r.range(-6, 2) * u],
      angle: [-Math.PI * 0.98, -Math.PI * 0.62], speed: [800 * u, 2400 * u], size: [2 * u, 6.5 * u],
      life: [0.45, 0.95], gravity: 3600 * u, drag: 1.9, colors: dirt,
    }),
    burst({
      seed: 37, t0: T(1.0), count: 220, spread: 0.05,
      at: (r) => [L.cx + r.range(-0.55, 0.55) * ww[2], yC + step + (capH * k1) / 2 + r.range(-4, 4) * u],
      angle: [-Math.PI * 1.0, 0], speed: [900 * u, 2900 * u], size: [2.2 * u, 8 * u],
      life: [0.55, 1.2], gravity: 3600 * u, drag: 1.5, colors: dirt, clods: 0.25,
    }),
    burst({
      seed: 41, t0: T(CUE.snap[1]), count: 46, spread: 0.03,
      at: (r) => [r() < 0.5 ? left2 + prefix[1] * k2 : left2 + prefix[2] * k2, yC + (capH * k2) / 2],
      angle: [-Math.PI * 0.85, -Math.PI * 0.15], speed: [300 * u, 1100 * u], size: [1.6 * u, 4.5 * u],
      life: [0.35, 0.7], gravity: 3000 * u, drag: 2.2, colors: [C.orangeLit, C.paper], clods: 0.1,
    }),
  ];
  const impacts = [
    { t: T(0), amp: 17 * u }, { t: T(0.5), amp: 11 * u }, { t: T(1.0), amp: 26 * u }, { t: T(CUE.snap[1]), amp: 6 * u },
  ];

  function drawWord(w) {
    if (!w.on) return;
    ctx.save();
    ctx.translate(w.cx, w.cy);
    ctx.rotate(w.rot);
    ctx.scale(w.s * w.sx, w.s * w.sy);
    font(ctx, S1);
    ctx.textBaseline = 'alphabetic';
    // second ink plate, offset away from the upper-left light: a hard print
    // shadow, so the type sits in the same light as the bike and the hills
    const off = (5 * u) / (w.s * Math.max(w.sx, w.sy));
    ctx.fillStyle = w.i === 2 ? C.orangeText : C.orange;
    ctx.fillText(w.text, -w.w / 2 + off, (capH * k1) / 2 + off);
    ctx.fillStyle = w.color;
    ctx.fillText(w.text, -w.w / 2, (capH * k1) / 2);
    ctx.restore();
  }

  /**
   * Draw the hook at global time t (t may be up to PRE before 0, for the
   * pre-roll over the end lockup). opts.inside(ctx) draws scene 2 inside the
   * ring; opts.preroll draws only the falling word (the lockup is behind it).
   */
  function draw(t, opts = {}) {
    const ht = t + PRE;
    tl.seek(clamp(ht, 0, tl.duration()), true);
    if (!opts.preroll) {
      ctx.fillStyle = C.ink;
      ctx.fillRect(0, 0, W, H);
    }
    const sh = shake(ht, impacts, 3);
    ctx.save();
    // camera: shake, then the push through the ring (zoom about its centre)
    ctx.translate(ringC.x + sh.x, ringC.y + sh.y);
    ctx.rotate(sh.r);
    ctx.scale(st.zoom, st.zoom);
    ctx.translate(-ringC.x, -ringC.y);

    if (!opts.preroll && t >= 0 && t < 0.45) {
      // the held lockup from the end of the reel, blown apart by the first impact
      drawLockup(ctx, LK, L, { type: 1, reg: 1, ring: 1, tag: 1, url: 1, blast: E.expoOut(prog(t, 0, 0.42)) });
    }
    // shockwave from the MX impact
    if (st.shockP > 0 && st.shockP < 1) {
      ctx.strokeStyle = C.orangeLit;
      ctx.lineWidth = lerp(30, 1, st.shockP) * u;
      ctx.beginPath();
      ctx.arc(L.cx, yC + step, st.shockP * L.diag * 0.8, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const b of bursts) drawBurst(ctx, b, ht);
    for (const w of words) drawWord(w);
    if (opts.preroll) { ctx.restore(); return; }

    if (st.ring > 0) drawRing(ctx, ring, st.ring, C.orangeLit);

    // inside the ring: paper pulled across left to right, with scene 2 printed on it
    if (st.pull > 0 && opts.inside) {
      const pts = ring.ring.p;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
      ctx.clip();
      ctx.beginPath();
      ctx.rect(ringBox.x - 20, ringBox.y - 20, (ringBox.w + 40) * st.pull, ringBox.h + 40);
      ctx.clip();
      // undo the hook camera: scene 2 has its own camera behind the window
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      opts.inside(ctx);
      ctx.restore();
      drawRing(ctx, ring, 1, C.orangeLit);
    }
    ctx.restore();
  }

  return { draw, PRE, ring, ringC };
}
