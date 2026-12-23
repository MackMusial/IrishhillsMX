/* =====================================================================
   2–5 s  TRACK REVEAL: the real layout draws itself, then the camera
          pushes in to the infield hairpin
   ---------------------------------------------------------------------
   Geometry: Mack's traced lap (assets/irish-hills-mx-track-points.json via
   src/data/track.js), 700 points in race order, used exactly as given and
   scaled uniformly. North stays up in every format: no rotation, no skew.
   The map is fitted to the safe area and centred, with margins.

   Print logic, like everything else in the reel:
   - The line prints in two passes, in point order: ink first, then the
     orange core a beat behind it, like two screens pulled one after the other.
   - The track is a stroke only. When the lap closes, a short paper-coloured
     pulse runs once around the stroke as the payoff.
   - Contour lines are stylised terrain for the Irish Hills; they are
     decoration on the paper, so no heights or labels are claimed.

   Camera: one continuous move. It enters through the ring from scene 1
   (still zooming in), drifts while the pen draws, then a rider marker drops
   onto the line and the camera pushes after it, up the infield, round the
   infield hairpin and out onto the straight. The push stops at a zoom that
   keeps the whole hairpin in frame, so the final view is a recognisable
   piece of the track. Zoom is interpolated in log space so it reads as one
   steady push rather than a lurch at the end.

   Match cut out: at 5.0 s the marker sits at MATCH (shared with scene 3),
   heading right at the same screen speed as the ground in scene 3, and has
   grown to the size of the bike's rear wheel. The marker becomes the wheel.
   ===================================================================== */
import { C, CUE, FONT, COPY } from '../config.js';
import { E } from '../engine/ease.js';
import { TRACK } from '../data/track.js';
import { Polyline, strokePts } from '../engine/path.js';
import { font } from '../engine/draw.js';
import { clamp, prog, lerp, lerpLog, fbm2, integrateTable, TAU } from '../engine/math.js';

/* The match cut into scene 3, shared with speed.js: where the rider dot ends
   (fractions of the frame), its radius in 1080p px (= the rear wheel's radius
   on screen at 5.0 s), and its screen speed (= the ground's speed under the
   bike: 1604 cm/s x 72/35 px per cm). */
export const MATCH = { x: 0.34, y: 0.62, r: 72 };
export const MATCH_SPEED = 3300;

const OUTLINE_W = 13;   // world units (= pixels of the owners' layout image)
const CORE_W = 7;
const DOT_R = 7;
// In the points file's own units: where the push ends (the bottom of the dip
// after the infield hairpin, where the line runs level, heading east) and the hairpin's box, kept in frame.
const END_AT = [636, 356.2];
const HAIRPIN = { x0: 505, y0: 262, x1: 572, y1: 357 };

/** Marching squares: iso-lines of f over a grid, as one Path2D in world units. */
function contourPath(x0, y0, x1, y1, cell, f, levels) {
  const nx = Math.ceil((x1 - x0) / cell) + 1, ny = Math.ceil((y1 - y0) / cell) + 1;
  const v = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = f(x0 + i * cell, y0 + j * cell);
  // edges: 0 top (a-b), 1 right (b-c), 2 bottom (d-c), 3 left (a-d); corners a=8 b=4 c=2 d=1
  const CASES = [[], [[2, 3]], [[1, 2]], [[1, 3]], [[0, 1]], [[0, 3], [1, 2]], [[0, 2]], [[0, 3]],
    [[0, 3]], [[0, 2]], [[0, 1], [2, 3]], [[0, 1]], [[1, 3]], [[1, 2]], [[2, 3]], []];
  const path = new Path2D();
  for (const L of levels) {
    for (let j = 0; j < ny - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        const a = v[j * nx + i], b = v[j * nx + i + 1], c = v[(j + 1) * nx + i + 1], d = v[(j + 1) * nx + i];
        const idx = (a > L ? 8 : 0) | (b > L ? 4 : 0) | (c > L ? 2 : 0) | (d > L ? 1 : 0);
        const segs = CASES[idx];
        if (!segs.length) continue;
        const x = x0 + i * cell, y = y0 + j * cell;
        const pt = (e) => {
          switch (e) {
            case 0: return [x + cell * (L - a) / (b - a), y];
            case 1: return [x + cell, y + cell * (L - b) / (c - b)];
            case 2: return [x + cell * (L - d) / (c - d), y + cell];
            default: return [x, y + cell * (L - a) / (d - a)];
          }
        };
        for (const [e0, e1] of segs) {
          const p = pt(e0), q = pt(e1);
          path.moveTo(p[0], p[1]);
          path.lineTo(q[0], q[1]);
        }
      }
    }
  }
  return path;
}

export function createTrack(ctx, L) {
  const { W, H, u } = L;
  const loop = new Polyline(TRACK.points, true);
  const bb = loop.bounds();
  const k = TRACK.scale;

  // fit the whole lap, north up, centred in the safe area with margins
  const Zw = Math.min(L.safe.w / bb.w, L.safe.h / bb.h) * 0.9;

  // where the push ends: the point nearest END_AT, on the straight out of the hairpin
  let iEnd = 0, best = Infinity;
  TRACK.points.forEach(([x, y], i) => {
    const d = Math.hypot(x - END_AT[0] * k, y - END_AT[1] * k);
    if (d < best) { best = d; iEnd = i; }
  });
  const sMatch = loop.cum[iEnd];
  const D = loop.at(sMatch);

  // the end zoom: as close as possible with the whole hairpin still in frame,
  // the marker sitting at MATCH
  const Zend = (() => {
    const m = 0.05 * Math.min(W, H), pad = OUTLINE_W;
    const ax = MATCH.x * W, ay = MATCH.y * H, top = Math.max(m, L.safe.y);
    let z = Infinity;
    for (const [cx, cy] of [[HAIRPIN.x0, HAIRPIN.y0], [HAIRPIN.x1, HAIRPIN.y0], [HAIRPIN.x0, HAIRPIN.y1], [HAIRPIN.x1, HAIRPIN.y1]]) {
      const dx = cx * k + Math.sign(cx * k - D[0]) * pad - D[0];
      const dy = cy * k + Math.sign(cy * k - D[1]) * pad - D[1];
      if (dx < 0) z = Math.min(z, (ax - m) / -dx); else if (dx > 0) z = Math.min(z, (W - m - ax) / dx);
      if (dy < 0) z = Math.min(z, (ay - top) / -dy); else if (dy > 0) z = Math.min(z, (H - m - ay) / dy);
    }
    return Math.max(z, Zw * 1.6);
  })();

  // terrain decoration
  const M = 520;
  // few, smooth contours: thin busy lines shimmer under a zoom and cost bitrate
  const contours = contourPath(bb.x0 - M, bb.y0 - M, bb.x1 + M, bb.y1 + M, 12,
    (x, y) => fbm2(x / 340, y / 340, 7, 2) + 0.25 * Math.sin((x + y) / 560),
    [-0.42, -0.21, 0, 0.21, 0.42]);

  /* ---------- camera ---------- */
  const tPush0 = CUE.push[0], tPush1 = CUE.push[1];
  function zoomAt(t) {
    if (t < tPush0) {
      // arriving through the ring: still zooming in, decelerating, then a slow drift
      const arrive = lerpLog(0.4, 1, E.expoOut(prog(t, CUE.iris[0], 2.35)));
      return Zw * arrive * lerp(1, 1.08, E.sineInOut(prog(t, 2.35, tPush0)));
    }
    return lerpLog(Zw * 1.08, Zend, E.p3In(prog(t, tPush0, tPush1)));
  }
  // marker speed: screen speed ramps up to the ground speed of scene 3; world speed = screen / zoom
  const screenSpeed = (t) => lerp(520, MATCH_SPEED, E.p2In(prog(t, tPush0, tPush1))) * u;
  const travelled = integrateTable((t) => screenSpeed(t) / zoomAt(t), tPush0, tPush1);
  const total = travelled(tPush1);
  const sDot = (t) => sMatch - (total - travelled(t));

  function camera(t) {
    const z = zoomAt(t);
    const drawS = sDraw(t);
    const pen = loop.at(Math.min(drawS, loop.length - 0.01));
    const drift = [bb.cx + (pen[0] - bb.cx) * 0.05, bb.cy + (pen[1] - bb.cy) * 0.05];
    const fp = E.p2InOut(prog(t, tPush0, tPush0 + 0.95));
    const dot = loop.at(sDot(Math.max(t, tPush0)));
    const focus = [lerp(drift[0], dot[0], fp), lerp(drift[1], dot[1], fp)];
    const ap = E.p2InOut(prog(t, tPush0 + 0.3, tPush1 - 0.05));
    const anchor = [lerp(L.cx, MATCH.x * W, ap), lerp(L.safeCy, MATCH.y * H, ap)];
    return { z, focus, anchor, rot: 0 };   // north up: never rotated
  }
  function applyCam(cam) {
    ctx.translate(cam.anchor[0], cam.anchor[1]);
    ctx.scale(cam.z, cam.z);
    ctx.translate(-cam.focus[0], -cam.focus[1]);
  }

  /* ---------- the line ---------- */
  function sDraw(t) {
    // sine in-out: the pen gets going quickly, then slows to close the loop neatly
    return loop.length * E.sineInOut(prog(t, CUE.draw[0], CUE.draw[1]));
  }
  function strokeLine(s, width, color) {
    if (s <= 0) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    if (s >= loop.length - 0.5) {
      ctx.beginPath();
      TRACK.points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.stroke();
    } else {
      strokePts(ctx, loop.slice(0, s));
    }
  }

  /* ---------- overlay type ---------- */
  function overlay(t) {
    const pin = E.inkPull(prog(t, CUE.labels[0], CUE.labels[0] + 0.5));
    const pout = E.inkPull(prog(t, CUE.labels[1] - 0.15, CUE.labels[1] + 0.25));
    if (pin <= 0 || pout >= 1) return;
    const x = L.safe.x + 6 * u, y = L.safe.y + 48 * u;
    ctx.save();
    ctx.beginPath();
    const fullW = 760 * u;
    ctx.rect(x - 10 * u + fullW * pout, y - 60 * u, fullW * (pin - pout) + 20 * u, 160 * u);
    ctx.clip();
    ctx.fillStyle = C.ink;
    font(ctx, 46 * u, FONT.label, 700);
    ctx.letterSpacing = `${(4 * u).toFixed(1)}px`;
    ctx.fillText(COPY.mapLabel.toUpperCase(), x, y);
    ctx.fillRect(x, y + 18 * u, 360 * u, 4 * u);
    ctx.letterSpacing = '0px';
    ctx.fillStyle = C.inkSoft;
    font(ctx, 34 * u, FONT.text, 600);
    ctx.fillText(COPY.address, x, y + 68 * u);
    ctx.restore();
  }
  function northArrow(t) {
    const p = E.pop(prog(t, CUE.labels[0] + 0.15, CUE.labels[0] + 0.55));
    const q = E.inkPull(prog(t, CUE.labels[1] - 0.1, CUE.labels[1] + 0.2));
    const s = p * (1 - q);
    if (s <= 0.01) return;
    const x = L.safe.x + 28 * u, y = L.safe.y + L.safe.h - 60 * u;   // bottom left: the lap fills the top right
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = C.ink;
    ctx.beginPath();
    ctx.moveTo(0, -34 * u); ctx.lineTo(13 * u, 18 * u); ctx.lineTo(0, 9 * u); ctx.lineTo(-13 * u, 18 * u);
    ctx.closePath();
    ctx.fill();
    font(ctx, 24 * u, FONT.label, 700);
    ctx.textAlign = 'center';
    ctx.fillText('N', 0, 48 * u);
    ctx.textAlign = 'left';
    ctx.restore();
  }

  /** opts.still: the drawn track alone (no terrain, pulse, pen, marker or type),
      used by tools/check-track.mjs to lay a frame over the owners' layout image. */
  function draw(t, opts = {}) {
    ctx.fillStyle = C.paper;
    ctx.fillRect(0, 0, W, H);
    const cam = camera(t);
    ctx.save();
    applyCam(cam);
    const px = 1 / cam.z; // one screen pixel in world units

    // terrain contours, constant hairline width on screen
    if (!opts.still) {
      ctx.strokeStyle = C.green;
      ctx.lineWidth = 2.2 * u * px;
      ctx.lineCap = 'round';
      ctx.stroke(contours);
    }

    // the racing line, ink pass then orange pass a beat behind, in point order
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const sInk = sDraw(t), sCore = sDraw(t - 0.07);
    strokeLine(sInk, OUTLINE_W, C.ink);
    strokeLine(sCore, CORE_W, C.orange);
    if (opts.still) { ctx.restore(); return; }

    // payoff when the lap closes: a paper pulse runs once around the stroke
    const pp = prog(t, CUE.pulse[0], CUE.pulse[1]);
    if (pp > 0 && pp < 1) {
      const seg = loop.length * 0.16;
      const head = (loop.length + seg) * E.p2InOut(pp);
      const a = clamp(head - seg, 0, loop.length), b = clamp(head, 0, loop.length);
      if (b - a > 0.5) {
        ctx.strokeStyle = C.paper;
        ctx.lineWidth = CORE_W * 0.5;
        strokePts(ctx, loop.slice(a, b));
      }
    }

    // the pen while drawing
    if (t >= CUE.draw[0] && t < CUE.draw[1] + 0.05) {
      const [x, y] = loop.at(Math.min(sInk, loop.length - 0.01));
      ctx.fillStyle = C.ink;
      ctx.beginPath(); ctx.arc(x, y, 8.5, 0, TAU); ctx.fill();
      ctx.fillStyle = C.orange;
      ctx.beginPath(); ctx.arc(x, y, 4.5, 0, TAU); ctx.fill();
    }
    // the rider marker: pops on, runs the line through the hairpin, and in the
    // last moments swells to the size of the rear wheel it cuts to
    if (t >= tPush0) {
      const pop = E.pop(prog(t, tPush0, tPush0 + 0.22));
      const rScreen = lerp(DOT_R * cam.z, MATCH.r * u, E.p3In(prog(t, tPush1 - 0.28, tPush1)));
      const r = (rScreen / cam.z) * pop;
      const [x, y] = loop.at(sDot(t));
      ctx.fillStyle = C.ink;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      ctx.fillStyle = C.orange;
      ctx.beginPath(); ctx.arc(x, y, r * 0.62, 0, TAU); ctx.fill();
    }
    ctx.restore();

    overlay(t);
    northArrow(t);
  }

  return { draw, loop, camera };
}
