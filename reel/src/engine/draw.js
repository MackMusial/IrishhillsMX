/* Canvas helpers shared by the scenes: type measuring, halftone tone,
   simple shapes. Canvas 2D is the whole renderer: flat inks, vector paths,
   and halftone dots in place of gradients (DESIGN.md forbids gradients and
   blur; a screenprint makes tone out of dots, so the reel does too). */
import { FONT } from '../config.js';
import { TAU } from './math.js';

export function font(ctx, size, family = FONT.display, weight = 900) {
  ctx.font = `${weight} ${size}px ${family}`;
}

/** Width of a string at the current font (includes kerning). */
export const textW = (ctx, s) => ctx.measureText(s).width;

/** Left offset of every character in s, measured as prefix widths so kerning
    pairs are kept when letters are animated one by one. */
export function charOffsets(ctx, s) {
  const out = [];
  for (let i = 0; i < s.length; i++) out.push(ctx.measureText(s.slice(0, i)).width);
  return out;
}

/** Real ink bounds of a string (relative to the alphabetic baseline at x=0). */
export function inkBox(ctx, s) {
  const m = ctx.measureText(s);
  return {
    left: -m.actualBoundingBoxLeft,
    right: m.actualBoundingBoxRight,
    top: -m.actualBoundingBoxAscent,
    bottom: m.actualBoundingBoxDescent,
    width: m.width,
  };
}

/** Largest font size (px) at which s fits in maxW (and maxH, by ink height). */
export function fitSize(ctx, s, maxW, maxH = Infinity, family = FONT.display, weight = 900) {
  font(ctx, 100, family, weight);
  const b = inkBox(ctx, s);
  const w = Math.max(b.width, b.right - b.left);
  const h = b.bottom - b.top;
  return Math.min((maxW / w) * 100, (maxH / h) * 100);
}

/** Halftone: a grid of dots (rotated screen) whose radius comes from r(x, y).
    All dots go into one path and one fill: thousands of dots stay cheap. */
export function halftone(ctx, x0, y0, x1, y1, step, r, angle = 0.26) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const half = Math.hypot(x1 - x0, y1 - y0) / 2 + step;
  const ca = Math.cos(angle), sa = Math.sin(angle);
  ctx.beginPath();
  for (let v = -half; v <= half; v += step) {
    for (let u = -half; u <= half; u += step) {
      const x = cx + u * ca - v * sa, y = cy + u * sa + v * ca;
      if (x < x0 - step || x > x1 + step || y < y0 - step || y > y1 + step) continue;
      const rad = r(x, y);
      if (rad <= 0.15) continue;
      ctx.moveTo(x + rad, y);
      ctx.arc(x, y, rad, 0, TAU);
    }
  }
  ctx.fill();
}

export function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, TAU);
}

export function poly(ctx, pts, close = true) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  if (close) ctx.closePath();
}

/** Rounded rectangle path (2px "print" corners by default, per DESIGN.md). */
export function rrect(ctx, x, y, w, h, r = 2) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Stadium / pill: used for the letter O's outer shape and counter. */
export function stadiumPts(cx, cy, w, h, n = 120) {
  const r = Math.min(w, h) / 2;
  const straight = Math.max(0, h - 2 * r);
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU - Math.PI / 2;
    const x = Math.cos(a) * r, yUnit = Math.sin(a);
    const y = yUnit * r + Math.sign(yUnit) * straight / 2;
    pts.push([cx + x, cy + y]);
  }
  return pts;
}

/** Offscreen canvas (layer) of the same size as the frame. */
export function layer(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext('2d') };
}
