/* =====================================================================
   12–15 s  RESOLVE: the lockup builds from the particles, holds, loops
   ---------------------------------------------------------------------
   The type grid's letters break into dots at 11.5 s. Each dot is assigned
   a home inside the final lockup (both point sets are sorted left to right
   and matched by rank, so the flow never crosses itself), and flies there
   on its own cubic Bezier: it bursts away from the grid first, then curves
   in from above. Arrivals sweep left to right (staggered by the home's x)
   and overshoot a touch before settling.

   Dot gain: once every dot is home, the dots grow, clipped to the letter
   shapes. Dots on a regular grid close up into solid ink exactly when their
   radius passes spacing/√2, so the swap to real type at 13.0 s is seamless.
   It is how ink spreads on uncoated paper, which is the site's material.

   Then, as on the site: the orange plate slides into near-registration, the
   hand-drawn circle draws around MX, the tagline rises letter by letter,
   the URL is pulled on. The hold is the poster frame. In the last 0.28 s
   the first word of the hook is already falling toward the lockup, so the
   loop point is a cut on action.
   ===================================================================== */
import { C, CUE } from '../config.js';
import { E } from '../engine/ease.js';
import { samplePoints } from '../engine/text.js';
import { layer, font } from '../engine/draw.js';
import { clamp, prog, lerp, hash, shake, TAU } from '../engine/math.js';
import { drawLockup, drawLockupMask } from './lockup.js';

export function createResolve(ctx, L, LK, montage, hook) {
  const { W, H, u } = L;
  const TS = Math.max(5, Math.round(6.5 * u));         // target spacing (px)
  const src = samplePoints(W, H, (c2) => montage.gridMask(c2), Math.max(4, Math.round(7 * u)));
  const dst = samplePoints(W, H, (c2) => drawLockupMask(c2, LK), TS);
  const byX = (a, b) => a.x + a.y * 0.15 - (b.x + b.y * 0.15);
  src.sort(byX);
  dst.sort(byX);
  const n = dst.length;
  const x0 = Math.min(...dst.map((d) => d.x)), x1 = Math.max(...dst.map((d) => d.x));

  // one particle per home in the lockup
  const P = new Array(n);
  for (let j = 0; j < n; j++) {
    const s = src[Math.floor((j * src.length) / n)] || { x: L.cx, y: L.cy };
    const g = dst[j];
    const h1 = hash(j, 1), h2 = hash(j, 2), h3 = hash(j, 3), h4 = hash(j, 4);
    const ang = h1 * TAU;
    const burst = (60 + 220 * h2) * u;
    P[j] = {
      sx: s.x, sy: s.y, gx: g.x, gy: g.y,
      c1x: s.x + Math.cos(ang) * burst, c1y: s.y + Math.sin(ang) * burst - 60 * u,
      c2x: g.x + (h3 - 0.5) * 260 * u, c2y: g.y - (90 + 220 * h4) * u,
      t0: CUE.dissolve + 0.12 * h2,
      t1: 12.22 + 0.55 * ((g.x - x0) / (x1 - x0 || 1)) + 0.1 * h3,
      color: g.cls === 2 ? C.orangeLit : C.paper,
    };
  }
  const dots = layer(W, H);
  const solidMask = layer(W, H);
  {
    const m = solidMask.ctx;
    font(m, LK.S);
    m.fillStyle = '#fff';
    m.fillText('IrishHills', LK.x0, LK.base1);
    m.fillText('MX', LK.x0, LK.base2);
  }

  /** Draw the particles at time t (also called by the montage from 11.5 s). */
  function drawParticles(t, target = ctx) {
    const gain = E.p2InOut(prog(t, 12.86, CUE.stamp));
    const paths = new Map([[C.paper, new Path2D()], [C.orangeLit, new Path2D()]]);
    for (const p of P) {
      let x, y, r;
      if (t <= p.t0) { x = p.sx; y = p.sy; r = 2.9 * u; }
      else {
        const q = clamp((t - p.t0) / (p.t1 - p.t0), 0, 1.2);
        const e = E.settle(Math.min(1, q));
        const m = 1 - e;
        // cubic Bezier source -> burst -> above home -> home (e > 1 overshoots along the arrival)
        x = m * m * m * p.sx + 3 * m * m * e * p.c1x + 3 * m * e * e * p.c2x + e * e * e * p.gx;
        y = m * m * m * p.sy + 3 * m * m * e * p.c1y + 3 * m * e * e * p.c2y + e * e * e * p.gy;
        r = lerp(lerp(2.9, 2.1, clamp(q * 3)) * u, TS * 0.36, clamp((q - 0.8) / 0.2));
      }
      r = lerp(r, TS * 0.76, gain);
      const path = paths.get(p.color);
      path.moveTo(x + r, y);
      path.arc(x, y, r, 0, TAU);
    }
    const tc = target;
    for (const [c, path] of paths) { tc.fillStyle = c; tc.fill(path); }
  }

  function draw(t) {
    ctx.fillStyle = C.ink;
    ctx.fillRect(0, 0, W, H);
    // the stamp: a small push and shake as the type goes solid
    const sh = shake(t, [{ t: CUE.stamp, amp: 9 * u }], 21);
    const stamp = 1 + 0.035 * (1 - E.settle(prog(t, CUE.stamp, CUE.stamp + 0.35))) * (t >= CUE.stamp ? 1 : 0);
    ctx.save();
    ctx.translate(L.cx + sh.x, L.cy + sh.y);
    ctx.scale(stamp, stamp);
    ctx.translate(-L.cx, -L.cy);

    if (t < CUE.stamp) {
      if (t < 12.9) {
        drawParticles(t);
      } else {
        // dot gain, clipped to the letters
        const d = dots.ctx;
        d.setTransform(1, 0, 0, 1, 0, 0);
        d.globalCompositeOperation = 'source-over';
        d.clearRect(0, 0, W, H);
        drawParticles(t, d);
        d.globalCompositeOperation = 'destination-in';
        d.drawImage(solidMask.c, 0, 0);
        d.globalCompositeOperation = 'source-over';
        ctx.drawImage(dots.c, 0, 0);
      }
    } else {
      drawLockup(ctx, LK, L, {
        type: 1,
        reg: E.inkPull(prog(t, CUE.stamp, CUE.stamp + 0.6)),
        ring: E.inkPull(prog(t, CUE.ringEnd[0], CUE.ringEnd[1])),
        tag: prog(t, CUE.tagline, CUE.tagline + 0.5),
        url: E.inkPull(prog(t, CUE.url, CUE.url + 0.35)),
      });
    }
    ctx.restore();
    // the next loop's first slam, already falling (cut on action at 15 -> 0)
    if (t >= CUE.preroll) hook.draw(t - 15, { preroll: true });
  }

  return { draw, drawParticles };
}
