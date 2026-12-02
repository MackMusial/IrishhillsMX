/* =====================================================================
   5–9 s  SPEED: ride, jump, hang time, snap back, land, roost the lens
   ---------------------------------------------------------------------
   Side view through the Irish Hills, built as parallax layers like a
   multiplane camera: sun, far hills (green halftone), wooded mid hills,
   the dirt track, the bike, roost, foreground stakes and tape, and speed
   lines. Far layers move slower than near ones, so depth comes from motion
   rather than from blur or gradients.

   Speed ramp: everything runs on world time (speed-physics.js). The bike
   takes off at full speed, time eases down to 0.1x so it hangs in front of
   the sun (the camera leans in 14%), then time snaps back to 1.25x with an
   overshoot on the zoom, and the landing hits the downbeat at 8.0 s.

   Light: one sun at the upper left. The bike's rim light, the hill shading
   and the bike's shadow on the ground (thrown to the lower right, further
   the higher it flies) all agree with it.

   In: the rider dot from scene 2 becomes the rear wheel (same place, size
   and screen speed). Out: the rider pins it and roosts the camera; dirt
   fills the lens, which motivates the montage's goggle tear-off.
   ===================================================================== */
import { C, CUE, LIGHT } from '../config.js';
import { E } from '../engine/ease.js';
import { halftone } from '../engine/draw.js';
import { pos } from '../engine/particles.js';
import { clamp, prog, lerp, noise1, hash, rng, shake, TAU, wrap } from '../engine/math.js';
import { drawBike, rimOffset } from './bike.js';
import { MATCH } from './track.js';
import * as P from './speed-physics.js';

export function createSpeed(ctx, L) {
  const { W, H, u } = L;
  const Zs = (MATCH.r * u) / P.WHEEL / 1.12;          // px per cm at rest framing
  const groundY = MATCH.y * H + MATCH.r * u;          // screen y of h = 0 at rest
  const frameX = (L.portrait ? 0.44 : 0.41) * W;      // where the bike sits once framed

  /* ---------- camera ---------- */
  function slowAmt(t) {
    // 0 -> 1 as time slows, snaps back with a small overshoot on the way out
    const a = E.p2InOut(prog(t, CUE.slowDown[0], CUE.slowDown[1] + 0.25));
    const b = E.settle(prog(t, CUE.slowUp[0] + 0.05, CUE.slowUp[1] + 0.25));
    return a * (1 - b);
  }
  function liftAt(ta) {
    // the camera rises with the bike, partially, with a little world-time lag
    let s = 0;
    for (let k = 0; k < 6; k++) s += P.bike(ta - k * 0.03).h - P.WHEEL;
    return 0.84 * (s / 6);
  }
  function camera(t) {
    const ta = P.tau(t);
    const b = P.bike(ta);
    const zIn = lerp(1.12, 1, E.expoOut(prog(t, P.T0, P.T0 + 0.7)));
    const slow = slowAmt(t);
    const Z = Zs * zIn * (1 + 0.16 * slow);
    const startX = MATCH.x * W + P.HALF_WB * Zs * 1.12;
    let ax = lerp(startX, frameX, E.p2InOut(prog(t, P.T0, P.T0 + 0.8)));
    ax = lerp(ax, 0.66 * W, E.p2In(prog(t, CUE.land + 0.15, CUE.roostWall[1])));
    const lift = liftAt(ta);
    const sh = shake(t, [{ t: CUE.land, amp: 22 * u }, { t: CUE.takeoff, amp: 5 * u }], 9);
    // during the hang time the camera also leans into a slight dutch angle
    return { ta, b, Z, ax, lift, sh, rel: Z / Zs, roll: -0.035 * slow };
  }
  /** World (x cm, h cm up) -> screen, for the camera at this moment. */
  const toScreen = (cam, x, h) => [cam.ax + (x - cam.b.x) * cam.Z + cam.sh.x, groundY + (cam.lift - h) * cam.Z + cam.sh.y];

  // the sun sits exactly where the bike will be at the top of the jump
  const apexT = (() => {
    let best = CUE.apex, hb = -1;
    for (let t = 6.3; t < 7.7; t += 0.01) { const h = P.bike(P.tau(t)).h; if (h > hb) { hb = h; best = t; } }
    return best;
  })();
  const apexCam = camera(apexT);
  const sunAt = toScreen(apexCam, apexCam.b.x, apexCam.b.h + 80);
  const sunR = 0.25 * Math.min(W, H);

  /* ---------- parallax layers (in px at rest zoom) ---------- */
  const scaleFor = (cam, p) => 1 + (cam.rel - 1) * p;
  function ridgeLayer(cam, p, fill, ridge, step = 6) {
    const sc = scaleFor(cam, p);
    const off = cam.b.x * Zs * p;                 // horizontal scroll in layer px
    const yOff = cam.lift * Zs * p * 0.6;         // vertical parallax
    const cx = cam.ax, cy = groundY;
    const M = 160 * u;   // reach past the frame edges so the camera roll never shows a corner
    ctx.beginPath();
    ctx.moveTo(-M, H + M);
    for (let sx = -M; sx <= W + M; sx += step) {
      const X = (sx - cx) / sc + cx + off;
      const y = (ridge(X) + yOff - cy) * sc + cy + cam.sh.y * p;
      ctx.lineTo(sx, y);
    }
    ctx.lineTo(W + M, H + M);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  }
  const farRidge = (X) => groundY - 250 * u - 70 * u * noise1(X / (520 * u), 3) - 26 * u * noise1(X / (150 * u), 5);
  const treeAt = (X) => {
    // a wooded ridge: round canopies on a jittered grid
    const cell = 64 * u;
    const k = Math.floor(X / cell);
    let best = 0;
    for (let j = k - 1; j <= k + 1; j++) {
      const cxT = (j + 0.2 + 0.6 * hash(j, 41)) * cell;
      const r = (20 + 22 * hash(j, 42)) * u;
      const d = Math.abs(X - cxT);
      if (d < r) best = Math.max(best, Math.sqrt(r * r - d * d) * (0.7 + 0.5 * hash(j, 43)));
    }
    return best;
  };
  const midRidge = (X) => groundY - 118 * u - 48 * u * noise1(X / (400 * u), 8) - treeAt(X);

  /* ---------- roost: continuous emission from the rear tyre ---------- */
  const roost = [];
  {
    const r = rng(77);
    const dt = 0.011;
    for (let te = 0; te < 4.2; te += dt) {
      const onGround = te < P.TAU_TO - 0.02 || te > P.TAU_LAND;
      if (!onGround) continue;
      const b = P.bike(te);
      const x = b.x - P.HALF_WB - 18;
      roost.push({
        te,
        x0: x + r.range(-6, 6), y0: P.ground(x) + r.range(0, 6),
        vx: -r.range(300, 1300) + b.x * 0, vy: r.range(180, 900),
        size: r.range(2.2, 6.5) * (r() < 0.12 ? 2.2 : 1),
        life: r.range(0.35, 0.8),
        color: r.pick([C.orange, C.orange, C.ink, C.orangeText]),
      });
    }
  }
  // h-up world, so gravity is negative; the ground clamp is done against the terrain in drawRoost
  const roostB = { g: -P.G, k: 1.3, ground: Infinity };
  // dirt kicked off the lip that flies with the bike and hangs around it in slow-mo
  const floatB = { g: -P.G, k: 0.45, ground: Infinity };
  {
    const r = rng(81);
    const b = P.bike(P.TAU_TO - 0.01);
    for (let i = 0; i < 34; i++) {
      roost.push({
        b: floatB, te: P.TAU_TO - 0.02 + r() * 0.05,
        x0: b.x - P.HALF_WB + r.range(-25, 30), y0: P.LIP_H + r.range(0, 20),
        vx: P.V * r.range(0.78, 0.97), vy: P.VY0 * r.range(0.72, 1.08),
        size: r.range(2, 5.5) * (r() < 0.2 ? 1.9 : 1), life: r.range(1.0, 1.5),
        color: r.pick([C.orange, C.ink, C.orangeText]),
      });
    }
  }
  for (const [ta0, n, seed, spread] of [[P.TAU_TO, 40, 5, 0.7], [P.TAU_LAND, 110, 6, 1.6]]) {
    const r = rng(seed);
    const b = P.bike(ta0);
    for (let i = 0; i < n; i++) {
      const side = r() < 0.6 ? -1 : 1;
      roost.push({
        te: ta0 + r() * 0.03,
        x0: b.x + side * r.range(10, 90), y0: P.ground(b.x) + 4,
        vx: side * r.range(150, 700) * spread, vy: r.range(250, 1000) * spread * 0.8,
        size: r.range(2.4, 7.5) * (r() < 0.2 ? 2 : 1),
        life: r.range(0.4, 0.9),
        color: r.pick([C.orange, C.ink, C.orangeText, C.orange]),
      });
    }
  }
  function drawRoost(cam) {
    const paths = new Map();
    for (const p of roost) {
      const a = cam.ta - p.te;
      if (a <= 0 || a >= p.life) continue;
      const [x, h] = pos(p.b || roostB, p, a);
      const gh = P.ground(x);
      const hh = Math.max(h, gh);
      const s = p.size * cam.Z * 0.55 * (1 - Math.pow(a / p.life, 3)) * clamp(a / 0.02);
      if (s < 0.3) continue;
      const [sx, sy] = toScreen(cam, x, hh);
      let path = paths.get(p.color);
      if (!path) paths.set(p.color, (path = new Path2D()));
      path.moveTo(sx + s, sy);
      path.arc(sx, sy, s, 0, TAU);
    }
    for (const [c, path] of paths) { ctx.fillStyle = c; ctx.fill(path); }
  }

  /* ---------- speed lines and stakes ---------- */
  const lines = Array.from({ length: 26 }, (_, i) => ({
    x: hash(i, 90) * 1.4, y: lerp(0.1, 0.62, hash(i, 91)), len: lerp(90, 340, hash(i, 92)), p: lerp(1.7, 2.8, hash(i, 93)),
    paper: hash(i, 94) < 0.25,
  }));
  function drawSpeedLines(cam, t) {
    const speed = P.rate(t) * (cam.ta > P.TAU_LAND ? 1 + 0.4 * (cam.ta - P.TAU_LAND) : 1);
    // below about a third of full speed the lines are gone: the hang time reads as stillness
    const streak = clamp((speed - 0.3) / 0.7, 0, 1.6);
    for (const ln of lines) {
      const span = W * 1.6;
      const X = wrap(ln.x * span - cam.b.x * Zs * ln.p * 0.9, span) - W * 0.3;
      const y = ln.paper ? groundY + (0.08 + ln.y * 0.25) * H * 0.5 : ln.y * groundY;
      const len = ln.len * u * streak * cam.rel;
      if (len < 2) continue;
      ctx.fillStyle = ln.paper ? C.paper : C.ink;
      ctx.beginPath();
      ctx.moveTo(X, y - 1.6 * u);
      ctx.lineTo(X + len, y);
      ctx.lineTo(X, y + 1.6 * u);
      ctx.closePath();
      ctx.fill();
    }
  }
  function drawStakes(cam) {
    const p = 1.7, sc = scaleFor(cam, p);
    const spacing = 560 * u;
    const off = cam.b.x * Zs * p;
    const base = H + 10 * u, topY = H - 150 * u * sc;
    const first = Math.floor((off - W) / spacing) - 1;
    const posts = [];
    for (let k = first; k < first + Math.ceil((W * 2.5) / spacing) + 3; k++) {
      const X = k * spacing + 90 * u * hash(k, 60);
      const sx = (X - off - cam.ax) * sc + cam.ax + cam.sh.x * p;
      if (sx < -spacing || sx > W + spacing) continue;
      posts.push(sx);
    }
    ctx.fillStyle = C.ink;
    for (const sx of posts) ctx.fillRect(sx - 5 * u * sc, topY, 10 * u * sc, base - topY);
    ctx.strokeStyle = C.orange;
    ctx.lineWidth = 6 * u * sc;
    ctx.beginPath();
    for (let i = 0; i < posts.length - 1; i++) {
      const a = posts[i], b = posts[i + 1];
      ctx.moveTo(a, topY + 10 * u);
      ctx.quadraticCurveTo((a + b) / 2, topY + 40 * u * sc, b, topY + 10 * u);
    }
    ctx.stroke();
  }

  /* ---------- the roost hits the lens ---------- */
  const wall = Array.from({ length: 70 }, (_, i) => {
    const r = rng(500 + i);
    return {
      t0: lerp(CUE.roostWall[0], CUE.roostWall[1] - 0.12, Math.pow(r(), 0.8)),
      ang: r.range(-Math.PI * 0.95, Math.PI * 0.15), spread: r.range(0.1, 1),
      size: r.range(26, 70), color: r() < 0.82 ? C.ink : C.orangeText,
      verts: Array.from({ length: 7 }, () => r.range(0.65, 1.15)), spin: r.range(-3, 3),
    };
  });
  function drawWall(t, cam) {
    if (t < CUE.roostWall[0]) return;
    const [ox, oy] = toScreen(cam, cam.b.x - P.HALF_WB, P.ground(cam.b.x - P.HALF_WB) + 20);
    for (const w of wall) {
      const a = t - w.t0;
      if (a <= 0) continue;
      const z = Math.max(0.02, 1 - a / 0.26);         // flies at the lens
      const k = (1 / z - 1);
      const x = ox + Math.cos(w.ang) * w.spread * k * 160 * u;
      const y = oy + Math.sin(w.ang) * w.spread * k * 120 * u - k * 30 * u;
      const s = (w.size * u) / z * 0.5;
      ctx.fillStyle = w.color;
      ctx.beginPath();
      for (let i = 0; i < w.verts.length; i++) {
        const an = (i / w.verts.length) * TAU + w.spin * a;
        const px = x + Math.cos(an) * s * w.verts[i], py = y + Math.sin(an) * s * w.verts[i];
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
    // the last, biggest clod covers the lens completely on the cut
    const q = E.expoIn(prog(t, CUE.roostWall[1] - 0.17, CUE.roostWall[1]));
    if (q > 0) {
      const s = q * L.diag * 0.9;
      ctx.fillStyle = C.ink;
      ctx.beginPath();
      for (let i = 0; i < 24; i++) {
        const an = (i / 24) * TAU;
        const rr = s * (0.82 + 0.22 * noise1(i * 0.9, 12));
        const px = ox + Math.cos(an) * rr, py = oy + Math.sin(an) * rr;
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
  }

  /* ---------- draw ---------- */
  function draw(t) {
    const cam = camera(t);
    ctx.fillStyle = C.paper;
    ctx.fillRect(0, 0, W, H);
    const [rbx, rby] = toScreen(cam, cam.b.x, cam.b.h);
    ctx.save();
    ctx.translate(rbx, rby);
    ctx.rotate(cam.roll);
    ctx.translate(-rbx, -rby);

    // sun: barely moves (it's far away), scales a little with the lean-in
    const sunS = 1 + (cam.rel - 1) * 0.35;
    const sx = sunAt[0] - (cam.b.x - apexCam.b.x) * Zs * 0.015;
    ctx.fillStyle = C.orange;
    ctx.beginPath();
    ctx.arc(sx, sunAt[1] + (cam.lift - apexCam.lift) * Zs * 0.08, sunR * sunS, 0, TAU);
    ctx.fill();

    // far hills: green halftone on a screen that stays put, like ink on paper
    ctx.save();
    ridgeLayer(cam, 0.12, null, farRidge, 10);
    ctx.clip();
    ctx.fillStyle = C.green;
    // only the band the far hills can occupy (the mid hills cover everything below it)
    const hTop = groundY - 420 * u + Math.min(0, (cam.lift * Zs * 0.12 * 0.6)), hBot = groundY - 60 * u + cam.lift * Zs * 0.3;
    halftone(ctx, -160 * u, Math.max(-160 * u, hTop), W + 160 * u, Math.min(H + 160 * u, hBot), 10 * u, (x, y) => (y > groundY - 120 * u ? 3.4 * u : 2.5 * u), 0.26);
    ctx.restore();
    // wooded mid hills
    ridgeLayer(cam, 0.3, C.green, midRidge, 4);

    // the track: ink earth with a mud-orange riding surface
    const step = 6, M = 160 * u;
    const pts = [];
    for (let sxp = -M; sxp <= W + M; sxp += step) {
      const x = cam.b.x + (sxp - cam.ax - cam.sh.x) / cam.Z;
      pts.push([sxp, groundY + (cam.lift - P.ground(x)) * cam.Z + cam.sh.y]);
    }
    const band = 30 * u * cam.rel;
    ctx.fillStyle = C.orange;
    ctx.beginPath();
    ctx.moveTo(-M, H + M);
    for (const [x, y] of pts) ctx.lineTo(x, y);
    ctx.lineTo(W + M, H + M);
    ctx.fill();
    ctx.fillStyle = C.ink;
    ctx.beginPath();
    ctx.moveTo(-M, H + M);
    for (const [x, y] of pts) ctx.lineTo(x, y + band);
    ctx.lineTo(W + M, H + M);
    ctx.fill();

    // the bike's shadow: thrown away from the upper-left sun, further when higher
    const b = cam.b;
    const hAbove = b.h - P.WHEEL - P.ground(b.x);
    const shX = b.x + hAbove * (-LIGHT.x / -LIGHT.y);
    const [shx, shy] = toScreen(cam, shX, P.ground(shX));
    const shW = 115 * cam.Z * clamp(1 - hAbove / 900, 0.3, 1);
    ctx.fillStyle = C.ink;
    ctx.beginPath();
    ctx.ellipse(shx, shy + 6 * u, shW, 7 * u * cam.rel, -Math.atan(0), 0, TAU);
    ctx.fill();

    drawRoost(cam);

    // the bike
    const [bx, by] = toScreen(cam, b.x, b.h);
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(-b.pitch + cam.sh.r);
    ctx.scale(cam.Z, cam.Z);
    drawBike(ctx, {
      wheelAngle: b.wheelAngle, compress: b.compress, crouch: b.crouch, lean: b.lean,
      rimOffset: rimOffset(-b.pitch + cam.roll, cam.Z, 3.2 * u),
    });
    ctx.restore();

    drawSpeedLines(cam, t);
    drawStakes(cam);
    ctx.restore();
    drawWall(t, cam);
  }

  return { draw, apexT, sunAt };
}
