/* Polylines with arc-length parameterisation.

   The racing line, the hand-drawn ring and the morph shapes are all
   polylines. Drawing a line "on" means drawing it up to an arc length,
   following it means sampling a point and heading at an arc length, and
   morphing means resampling two shapes to the same number of points. */
import { lerp, wrap } from './math.js';

export class Polyline {
  constructor(points, closed = false) {
    this.p = points.map((q) => [q[0], q[1]]);
    this.closed = closed;
    if (closed) this.p.push([this.p[0][0], this.p[0][1]]);
    this.cum = [0];
    for (let i = 1; i < this.p.length; i++) {
      const a = this.p[i - 1], b = this.p[i];
      this.cum.push(this.cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    this.length = this.cum[this.cum.length - 1];
  }

  /** Segment index and fraction for arc length s (wraps on closed lines). */
  locate(s) {
    s = this.closed ? wrap(s, this.length) : Math.max(0, Math.min(this.length, s));
    let lo = 0, hi = this.cum.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (this.cum[mid] <= s) lo = mid; else hi = mid;
    }
    const seg = this.cum[hi] - this.cum[lo] || 1;
    return { i: lo, f: (s - this.cum[lo]) / seg };
  }

  at(s) {
    const { i, f } = this.locate(s);
    const a = this.p[i], b = this.p[i + 1] || a;
    return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];
  }

  /** Heading (radians, canvas y-down) at s, averaged over +-win for smoothness. */
  heading(s, win = 12) {
    const a = this.at(s - win), b = this.at(s + win);
    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  }

  /** Points from arc length s0 to s1 (s1 may exceed length on closed lines). */
  slice(s0, s1) {
    if (s1 <= s0) return [];
    const out = [this.at(s0)];
    const L = this.length, n = this.cum.length;
    const k0 = this.closed ? Math.floor(s0 / L) : 0;
    const k1 = this.closed ? Math.floor(s1 / L) : 0;
    // walk the vertices whose arc position lies strictly inside (s0, s1)
    for (let k = k0; k <= k1; k++) {
      for (let i = 0; i < n; i++) {
        const v = k * L + this.cum[i];
        if (v <= s0) continue;
        if (v >= s1) { out.push(this.at(s1)); return out; }
        out.push(this.p[i]);
      }
    }
    out.push(this.at(s1));
    return out;
  }

  /** n evenly spaced points along the whole line. */
  resample(n) {
    const out = [];
    const span = this.closed ? this.length : this.length;
    for (let k = 0; k < n; k++) out.push(this.at((k / (this.closed ? n : n - 1)) * span));
    return out;
  }

  bounds() {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of this.p) {
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  }
}

export function strokePts(ctx, pts) {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
}

/** Minimal SVG path flattener for the commands the site's ring path uses
    (M, C, c, S, s, L, l). Returns a list of points. */
export function flattenSvgPath(d, stepsPerCurve = 28) {
  const tok = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g);
  const pts = [];
  let i = 0, cmd = '', x = 0, y = 0, lcx = 0, lcy = 0;
  const num = () => parseFloat(tok[i++]);
  const cubic = (x1, y1, x2, y2, x3, y3) => {
    for (let k = 1; k <= stepsPerCurve; k++) {
      const t = k / stepsPerCurve, mt = 1 - t;
      pts.push([
        mt * mt * mt * x + 3 * mt * mt * t * x1 + 3 * mt * t * t * x2 + t * t * t * x3,
        mt * mt * mt * y + 3 * mt * mt * t * y1 + 3 * mt * t * t * y2 + t * t * t * y3,
      ]);
    }
    lcx = x2; lcy = y2; x = x3; y = y3;
  };
  while (i < tok.length) {
    if (/[a-zA-Z]/.test(tok[i])) cmd = tok[i++];
    switch (cmd) {
      case 'M': x = num(); y = num(); pts.push([x, y]); cmd = 'L'; break;
      case 'm': x += num(); y += num(); pts.push([x, y]); cmd = 'l'; break;
      case 'L': x = num(); y = num(); pts.push([x, y]); break;
      case 'l': x += num(); y += num(); pts.push([x, y]); break;
      case 'C': { const a = num(), b = num(), c = num(), e = num(), f = num(), g = num(); cubic(a, b, c, e, f, g); break; }
      case 'c': { const a = num(), b = num(), c = num(), e = num(), f = num(), g = num(); cubic(x + a, y + b, x + c, y + e, x + f, y + g); break; }
      case 'S': { const c = num(), e = num(), f = num(), g = num(); cubic(2 * x - lcx, 2 * y - lcy, c, e, f, g); break; }
      case 's': { const c = num(), e = num(), f = num(), g = num(); cubic(2 * x - lcx, 2 * y - lcy, x + c, y + e, x + f, y + g); break; }
      default: i++;
    }
  }
  return pts;
}
