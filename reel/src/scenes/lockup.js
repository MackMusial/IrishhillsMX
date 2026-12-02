/* The end lockup: the poster the reel resolves into and holds on.

        IrishHills
        (MX)  SEE YOU AT THE GATE.
              IrishHillsMX.com

   It is the site's hero title (IrishHills over MX, MX in orange, line
   height 0.82) with the site's hand-drawn date circle around MX, and the
   Contact headline as the tagline. Shared by two scenes: resolve builds it
   from particles; hook blows it apart across the loop point. */
import { C, FONT, COPY } from '../config.js';
import { font, inkBox, textW, charOffsets } from '../engine/draw.js';
import { flattenSvgPath, Polyline } from '../engine/path.js';
import { clamp, lerp } from '../engine/math.js';
import { E } from '../engine/ease.js';

// The circle the site draws around the next ride date (js/main.js, run-circle).
const RING_D = 'M66 8C34 6 9 22 8 48c-1 27 25 44 57 43 31-1 49-19 48-43C112 22 92 7 58 9 44 10 31 15 22 22';
const RING_BOX = { w: 120, h: 100 };
const RING_PTS = flattenSvgPath(RING_D);

/** The site's circle stretched over a box, like the SVG's preserveAspectRatio="none". */
export function makeRing(x, y, w, h) {
  return new Polyline(RING_PTS.map(([px, py]) => [x + (px / RING_BOX.w) * w, y + (py / RING_BOX.h) * h]));
}

export function lockupLayout(ctx, L) {
  const { W, H, safe } = L;
  // measure at 100px and scale
  font(ctx, 100);
  const w1 = textW(ctx, 'IrishHills');
  const bMX = inkBox(ctx, 'MX');
  const b1 = inkBox(ctx, 'IrishHills');
  font(ctx, 100, FONT.display, 900);
  const tagW = textW(ctx, COPY.tagline.toUpperCase());
  // Landscape: the tagline block sits beside MX, under "ishHills".
  // Portrait: there is no room beside MX, so it stacks under the wordmark, full width.
  const P = L.portrait;
  const gap = 34;                          // MX -> tagline, at S = 100
  const room = w1 - bMX.width - gap;
  const tagSize = P ? Math.min(44, ((w1 * 0.98) / tagW) * 100) : Math.min(27, (room / tagW) * 100); // % of S
  const blockW = w1;
  const capH = -b1.top;                    // ascender height of line 1
  const lineGap = 96;                      // the site's 0.82, opened up so the circle has room
  const below = P ? 18 + tagSize * 0.74 + 10 + tagSize * 0.6 * 1.1 : 0;
  const blockH = capH + lineGap + below;
  const S = Math.min((safe.w * (P ? 0.96 : 0.86)) / blockW, (safe.h * 0.8) / blockH) * 100;
  const k = S / 100;

  const x0 = L.cx - (blockW * k) / 2;
  const top = L.safeCy - (blockH * k) / 2;
  const base1 = top + capH * k;
  const base2 = base1 + lineGap * k;

  const tag = {
    text: COPY.tagline.toUpperCase(),
    size: (tagSize / 100) * S,
    x: P ? x0 : x0 + (bMX.width + gap) * k,
    y: P ? base2 + (18 + tagSize * 0.74) * k : base2 - 0.36 * S,
  };
  font(ctx, tag.size);
  tag.offsets = charOffsets(ctx, tag.text);
  tag.width = textW(ctx, tag.text);
  const url = {
    text: COPY.url,
    size: Math.max(tag.size * 0.6, 26 * L.u),
    x: tag.x,
    y: P ? tag.y + (10 + tagSize * 0.6 * 1.1) * k : base2,
  };

  // ring: the site's circle path fitted around MX's ink box, like .run-circle
  const mx = { x: x0, y: base2, w: bMX.right * k, top: base2 + bMX.top * k, bottom: base2 + bMX.bottom * k };
  const padX = 0.24 * S, padT = 0.14 * S, padB = 0.12 * S;
  const rx = mx.x - padX, ry = mx.top - padT;
  const rw = mx.w + 2 * padX, rh = mx.bottom - mx.top + padT + padB;
  const ring = makeRing(rx, ry, rw, rh);

  return {
    S, x0, base1, base2, tag, url, ring,
    ringWidth: Math.max(3, 0.034 * S),
    mxBox: { x: rx, y: ry, w: rw, h: rh, cx: rx + rw / 2, cy: ry + rh / 2 },
    box: { x: x0, y: top, w: blockW * k, h: blockH * k },
  };
}

/** Classes for particle sampling: 1 = IrishHills (paper), 2 = MX (orange). */
export function drawLockupMask(ctx, LK) {
  font(ctx, LK.S);
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgb(1,0,0)';
  ctx.fillText('IrishHills', LK.x0, LK.base1);
  ctx.fillStyle = 'rgb(2,0,0)';
  ctx.fillText('MX', LK.x0, LK.base2);
}

/**
 * Draw the lockup.
 * s: { type 0..1 (solid wordmark on/off), reg 0..1 (registration shift settles),
 *      ring 0..1 (draw-on), tag 0..1, url 0..1, blast 0..1, u }
 */
export function drawLockup(ctx, LK, L, s) {
  const blast = s.blast || 0;
  const piece = (x, y, fn) => {
    // the blast throws each piece away from the frame centre and toward camera
    if (blast <= 0) return fn();
    const dx = x - L.cx, dy = y - L.cy;
    const d = Math.hypot(dx, dy) || 1;
    const push = blast * blast * (L.diag * 0.9);
    const sc = 1 + blast * 1.6;
    ctx.save();
    ctx.translate(x + (dx / d) * push, y + (dy / d) * push);
    ctx.scale(sc, sc);
    ctx.rotate(blast * 0.4 * Math.sign(dx || 1));
    ctx.translate(-x, -y);
    fn();
    ctx.restore();
  };

  ctx.textBaseline = 'alphabetic';
  if (s.type > 0) {
    piece(LK.x0 + LK.box.w * 0.5, LK.base1, () => {
      font(ctx, LK.S);
      // second ink: an orange plate that slides into near-registration (the
      // move the site's hero photo makes on load). It rests a few px toward
      // the lower right, away from the reel's upper-left light.
      const reg = s.reg ?? 1;
      const ox = lerp(20, 5, reg) * L.u, oy = lerp(15, 5, reg) * L.u;
      ctx.fillStyle = C.orange;
      ctx.fillText('IrishHills', LK.x0 + ox, LK.base1 + oy);
      ctx.fillStyle = C.paper;
      ctx.fillText('IrishHills', LK.x0, LK.base1);
    });
    piece(LK.mxBox.cx, LK.mxBox.cy, () => {
      font(ctx, LK.S);
      ctx.fillStyle = C.orangeLit;
      ctx.fillText('MX', LK.x0, LK.base2);
    });
  }
  if (s.ring > 0) {
    piece(LK.mxBox.cx, LK.mxBox.cy, () => drawRing(ctx, LK, s.ring));
  }
  if (s.tag > 0) {
    piece(LK.tag.x + LK.tag.width / 2, LK.tag.y, () => drawTagline(ctx, LK, L, s.tag));
  }
  if (s.url > 0) {
    piece(LK.url.x, LK.url.y, () => {
      font(ctx, LK.url.size, FONT.label, 700);
      ctx.letterSpacing = `${(0.08 * LK.url.size).toFixed(2)}px`;
      const w = textW(ctx, LK.url.text);
      ctx.save();
      // an ink pull: clipped wipe from the left
      ctx.beginPath();
      ctx.rect(LK.url.x - 4, LK.url.y - LK.url.size * 1.2, (w + 8) * clamp(s.url), LK.url.size * 1.6);
      ctx.clip();
      ctx.fillStyle = C.onInkSoft;
      ctx.fillText(LK.url.text, LK.url.x, LK.url.y);
      ctx.restore();
      ctx.letterSpacing = '0px';
    });
  }
}

/** The hand-drawn circle around MX, drawn on to progress p. */
export function drawRing(ctx, LK, p, color = C.orangeLit) {
  const pts = LK.ring.slice(0, LK.ring.length * clamp(p));
  if (pts.length < 2) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = LK.ringWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
}

/** Tagline letters rise in one by one (staggered), each overshooting a touch. */
function drawTagline(ctx, LK, L, p) {
  const t = LK.tag;
  font(ctx, t.size);
  ctx.fillStyle = C.paper;
  const n = t.text.length;
  for (let i = 0; i < n; i++) {
    // stagger: each letter starts 1/(n*1.6) later and takes 40% of the span
    const start = (i / n) * 0.6;
    const q = clamp((p - start) / 0.4);
    if (q <= 0) continue;
    const y = t.y + (1 - E.backOut(q)) * t.size * 0.55;
    ctx.save();
    ctx.beginPath();
    ctx.rect(t.x + t.offsets[i] - 2, t.y - t.size * 1.05, t.size, t.size * 1.15);
    ctx.clip();
    ctx.fillText(t.text[i], t.x + t.offsets[i], y);
    ctx.restore();
  }
}
