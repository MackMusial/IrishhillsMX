/* =====================================================================
   9–12 s  TECHNIQUE MONTAGE: one technique per beat, each cut motivated
   ---------------------------------------------------------------------
   9.0  Tear-off.  Scene 3 ended with dirt on the lens; a goggle tear-off
        peels the mud away (an MX-specific masked transition).
   9.0  Shape morph. Knobby tyre -> sprocket -> the letter O. Shapes are
        polar functions r(θ) sampled at the same angles, so the morph has
        no twisting; a travelling wave staggers the morph around the rim.
   9.5  Masked type. The O is the first O of MOTO; the other letters stamp
        in around it (the site's "stamp" move: scale 1.35, -4°). The letters
        are windows onto the hang-time shot from scene 3, still playing.
        Then the camera dives through the last O's counter...
  10.0  3D card flip. ...into a green field where a card flips from MAIN
        TRACK to KIDS TRACK. Real perspective (each vertical strip of the
        card is projected separately), a hard shadow and halftone shading
        that both follow the reel's upper-left light.
  10.5  Liquid ink wipe. An orange flood with a wobbling, dripping front
        and splatter ahead of it, pulled across like a screen-print pass.
  11.0  Type grid. Cells stamp in from the centre out (grid stagger), then
        rows slide in alternate directions.
  11.5  Dissolve. Cell inks pull away and the letters break into dots that
        fly into the end lockup (the dots are drawn by resolve.js).
   ===================================================================== */
import { C, COPY, CUE, FONT, LIGHT } from '../config.js';
import { E, ease } from '../engine/ease.js';
import { font, inkBox, textW, fitSize, halftone, layer, charOffsets } from '../engine/draw.js';
import { Polyline } from '../engine/path.js';
import { TRACK } from '../data/track.js';
import { clamp, prog, lerp, noise1, noise2, hash, rng, TAU } from '../engine/math.js';

/** Measure the letter O: outer ink box and the counter (hole), by scanning a render. */
function measureO(S) {
  const pad = Math.ceil(S * 0.3);
  const w = Math.ceil(S * 1.2), h = Math.ceil(S * 1.4);
  const { ctx } = layer(w, h);
  font(ctx, S);
  const base = pad + S;
  ctx.fillStyle = '#000';
  ctx.fillText('O', pad, base);
  const d = ctx.getImageData(0, 0, w, h).data;
  const ink = (x, y) => d[(y * w + x) * 4 + 3] > 127;
  let x0 = w, x1 = 0, y0 = h, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (ink(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const mx = Math.round((x0 + x1) / 2), my = Math.round((y0 + y1) / 2);
  let cx0 = mx, cx1 = mx, cy0 = my, cy1 = my;
  while (cx0 > x0 && !ink(cx0 - 1, my)) cx0--;
  while (cx1 < x1 && !ink(cx1 + 1, my)) cx1++;
  while (cy0 > y0 && !ink(mx, cy0 - 1)) cy0--;
  while (cy1 < y1 && !ink(mx, cy1 + 1)) cy1++;
  return {
    // relative to the glyph's pen position (x at fillText, baseline)
    left: x0 - pad, top: y0 - base, w: x1 - x0 + 1, h: y1 - y0 + 1,
    cw: cx1 - cx0 + 1, ch: cy1 - cy0 + 1,
  };
}

/** Distance from centre to a stadium's edge along angle a (tall stadium w x h). */
function stadiumR(a, w, h) {
  const ax = w / 2, s = Math.max(0, h / 2 - ax);
  const dx = Math.cos(a), dy = Math.sin(a);
  if (Math.abs(dx) > 1e-6) {
    const t = ax / Math.abs(dx);
    if (Math.abs(t * dy) <= s) return t;
  }
  const cy = Math.sign(dy || 1) * s;
  const dc = dy * cy;
  return dc + Math.sqrt(Math.max(0, dc * dc - cy * cy + ax * ax));
}

export function createMontage(ctx, L, deps) {
  const { W, H, u } = L;
  const N = 360;

  /* ---------- MOTO layout (needed first: the morph ends on its first O) ---------- */
  font(ctx, 100);
  const motoW = textW(ctx, 'MOTO');
  const motoBox = inkBox(ctx, 'MOTO');
  const S = Math.min((L.safe.w * (L.portrait ? 0.9 : 0.74)) / motoW, (L.safe.h * 0.62) / (motoBox.bottom - motoBox.top)) * 100;
  font(ctx, S);
  const offs = charOffsets(ctx, 'MOTO');
  const mW = textW(ctx, 'MOTO');
  const mx0 = L.cx - mW / 2;
  const O = measureO(S);
  const base = L.safeCy - (O.top + O.h / 2);       // baseline that centres the O vertically
  const oC = (i) => ({ x: mx0 + offs[i] + O.left + O.w / 2, y: base + O.top + O.h / 2 });
  const o1 = oC(1), o3 = oC(3);

  /* ---------- 9.0 shape morph ---------- */
  const tyre = { out: [], inn: [] }, sprk = { out: [], inn: [] }, letter = { out: [], inn: [] };
  const Rt = O.h * 0.47, Rs = O.h * 0.45;
  for (let k = 0; k < N; k++) {
    const a = (k / N) * TAU;
    const knob = (a * 26) / TAU % 1;
    tyre.out.push(Rt * (knob < 0.55 ? 1 : 0.9));
    tyre.inn.push(Rt * 0.6);
    const tooth = (a * 34) / TAU % 1;
    const tp = tooth < 0.18 ? tooth / 0.18 : tooth < 0.5 ? 1 : tooth < 0.68 ? 1 - (tooth - 0.5) / 0.18 : 0;
    sprk.out.push(Rs * (0.86 + 0.14 * tp));
    sprk.inn.push(Rs * 0.32);
    letter.out.push(stadiumR(a, O.w, O.h));
    letter.inn.push(stadiumR(a, O.cw, O.ch));
  }
  function morphShape(A, B, p, k, which) {
    // travelling wave: each angle starts its morph a little later than the last
    const delay = 0.3 * (0.5 + 0.5 * Math.sin((k / N) * TAU + 1.2));
    const q = E.expoInOut(clamp((p - delay) / 0.7));
    return lerp(A[which][k], B[which][k], q);
  }
  function drawMorph(t) {
    ctx.fillStyle = C.orange;
    ctx.fillRect(0, 0, W, H);
    const appear = E.pop(prog(t, 9.0, 9.14));
    const p1 = prog(t, 9.1, 9.27), p2 = prog(t, 9.3, 9.48);
    const spin = (t - 9.0) * 7 * (1 - E.p3InOut(prog(t, 9.28, 9.48)));
    const ring = (which) => {
      for (let k = 0; k <= N; k++) {
        const kk = k % N;
        let r = p2 > 0 ? morphShape(sprk, letter, p2, kk, which) : morphShape(tyre, sprk, p1, kk, which);
        r *= lerp(0.5, 1, appear);
        const a = (kk / N) * TAU + spin;
        const x = o1.x + Math.cos(a) * r, y = o1.y + Math.sin(a) * r;
        if (which === 'inn') {
          k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        } else {
          k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
      }
      ctx.closePath();
    };
    for (const [dx, dy, col] of [[7 * u, 8 * u, C.orangeText], [0, 0, C.ink]]) {
      ctx.save();
      ctx.translate(dx, dy);
      ctx.beginPath();
      ring('out');
      ring('inn');
      ctx.fillStyle = col;
      ctx.fill('evenodd');
      ctx.restore();
    }
  }

  /* ---------- 9.0 goggle tear-off over the mud ---------- */
  function drawTearOff(t) {
    const p = E.expoIn(prog(t, 9.0, 9.2));
    if (p >= 1) return;
    ctx.save();
    ctx.translate(-W * 1.25 * p, -H * 0.35 * p);
    ctx.rotate(-0.22 * p);
    ctx.fillStyle = C.ink;
    ctx.beginPath();
    ctx.moveTo(-W, -H);
    ctx.lineTo(W * 2, -H);
    for (let i = 0; i <= 30; i++) {
      const y = -H + (i / 30) * H * 3;
      ctx.lineTo(W * 1.02 + 26 * u * noise1(i * 0.7, 4), y);
    }
    ctx.lineTo(-W, H * 2);
    ctx.closePath();
    ctx.fill();
    // the tear-off's clear film edge catching the light
    ctx.strokeStyle = C.paper;
    ctx.lineWidth = 4 * u;
    ctx.beginPath();
    for (let i = 0; i <= 30; i++) {
      const y = -H + (i / 30) * H * 3;
      const x = W * 1.02 + 26 * u * noise1(i * 0.7, 4);
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  /* ---------- 9.5 masked type: MOTO with footage inside, then through the O ---------- */
  const A = deps.layerA, B = deps.layerB;
  function motoTransform(c2, t) {
    // dive through the last O's counter
    const z = Math.exp(E.expoIn(prog(t, 9.8, 10.0)) * Math.log(26));
    c2.translate(o3.x, o3.y);
    c2.scale(z, z);
    c2.translate(-o3.x, -o3.y);
    return z;
  }
  function letterState(i, t) {
    if (i === 1) return { s: 1, r: 0, on: 1 };
    const order = [0, 0, 1, 2][i];
    const p = prog(t, 9.5 + order * 0.045, 9.5 + order * 0.045 + 0.16);
    if (p <= 0) return { on: 0 };
    return { s: lerp(1.35, 1, E.settle(p)), r: lerp(-0.07, 0, E.settle(p)), on: 1 };
  }
  function drawLetters(c2, t, color) {
    font(c2, S);
    c2.fillStyle = color;
    const word = 'MOTO';
    for (let i = 0; i < 4; i++) {
      const s = letterState(i, t);
      if (!s.on) continue;
      const lx = mx0 + offs[i], gw = (offs[i + 1] ?? mW) - offs[i];
      c2.save();
      c2.translate(lx + gw / 2, base - O.h * 0.4);
      c2.rotate(s.r);
      c2.scale(s.s, s.s);
      c2.fillText(word[i], -gw / 2, O.h * 0.4);
      c2.restore();
    }
  }
  function drawMoto(t) {
    ctx.fillStyle = C.ink;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    const z = motoTransform(ctx, t);
    // inside the last O's counter: the next shot, already running
    if (t > 9.75) {
      ctx.save();
      ctx.beginPath();
      const cw = O.cw * 1.06, ch = O.ch * 1.04;
      for (let k = 0; k <= 64; k++) {
        const a = (k / 64) * TAU, r = stadiumR(a, cw, ch);
        const x = o3.x + Math.cos(a) * r, y = o3.y + Math.sin(a) * r;
        k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.clip();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      drawCard(t);
      ctx.restore();
    }
    // hard print shadow away from the light
    ctx.save();
    ctx.translate(8 * u, 9 * u);
    drawLetters(ctx, t, C.orange);
    ctx.restore();
    ctx.restore();

    // letters as windows: the hang-time shot plays inside the type, framed so
    // the sun and the bike sit right behind the word
    A.ctx.setTransform(1, 0, 0, 1, 0, 0);
    A.ctx.globalCompositeOperation = 'source-over';
    A.ctx.fillStyle = C.paper;
    A.ctx.fillRect(0, 0, W, H);
    A.ctx.setTransform(1, 0, 0, 1, L.cx - deps.footage.sunAt[0], o1.y - deps.footage.sunAt[1] - O.h * 0.12);
    deps.footage.draw(lerp(6.75, 7.2, prog(t, 9.5, 10.0)));
    A.ctx.setTransform(1, 0, 0, 1, 0, 0);
    // all four letters go into one mask first: destination-in per letter would
    // intersect the letters with each other and leave nothing
    B.ctx.setTransform(1, 0, 0, 1, 0, 0);
    B.ctx.clearRect(0, 0, W, H);
    B.ctx.save();
    motoTransform(B.ctx, t);
    drawLetters(B.ctx, t, '#000');
    B.ctx.restore();
    A.ctx.globalCompositeOperation = 'destination-in';
    A.ctx.drawImage(B.c, 0, 0);
    A.ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(A.c, 0, 0);
    return z;
  }

  /* ---------- 10.0 card flip ---------- */
  const cardW = Math.round(L.portrait ? L.safe.w * 0.86 : Math.min(L.safe.w * 0.5, L.safe.h * 0.95)) | 0;
  const cardH = Math.round(cardW * (L.portrait ? 1.1 : 0.72)) | 0;
  const faces = [layer(cardW, cardH), layer(cardW, cardH)];
  {
    // front: paper, ink rule, the real track in miniature, MAIN TRACK
    const f = faces[0].ctx;
    f.fillStyle = C.paper; f.fillRect(0, 0, cardW, cardH);
    f.strokeStyle = C.ink; f.lineWidth = 6 * u; f.strokeRect(14 * u, 14 * u, cardW - 28 * u, cardH - 28 * u);
    const loop = new Polyline(TRACK.points, true), bb = loop.bounds();
    const areaH = cardH * 0.56, areaW = cardW * 0.8;
    const k = Math.min(areaW / bb.w, areaH / bb.h);
    f.save();
    f.translate(cardW / 2 - bb.cx * k, cardH * 0.36 - bb.cy * k);
    f.scale(k, k);
    f.lineJoin = 'round'; f.lineCap = 'round';
    for (const [w, c] of [[13, C.ink], [6.5, C.orange]]) {
      f.strokeStyle = c; f.lineWidth = w;
      f.beginPath();
      TRACK.points.forEach(([x, y], i) => (i ? f.lineTo(x, y) : f.moveTo(x, y)));
      f.closePath(); f.stroke();
    }
    f.restore();
    const txt = COPY.cardFront.toUpperCase();
    const fs = fitSize(f, txt, cardW * 0.78, cardH * 0.2);
    font(f, fs); f.fillStyle = C.ink; f.textAlign = 'center';
    f.fillText(txt, cardW / 2, cardH * 0.86);
    // back: orange, KIDS TRACK
    const b = faces[1].ctx;
    b.fillStyle = C.orange; b.fillRect(0, 0, cardW, cardH);
    b.strokeStyle = C.ink; b.lineWidth = 6 * u; b.strokeRect(14 * u, 14 * u, cardW - 28 * u, cardH - 28 * u);
    const words = COPY.cardBack.toUpperCase().split(' ');
    const bs = Math.min(...words.map((w) => fitSize(b, w, cardW * 0.74, cardH * 0.36)));
    font(b, bs); b.fillStyle = C.ink; b.textAlign = 'center';
    b.fillText(words[0], cardW / 2, cardH * 0.5);
    b.fillText(words[1], cardW / 2, cardH * 0.5 + bs * 0.86);
  }
  const STRIPS = 72;
  const flipEase = ease('back.inOut(1.6)');
  function cardAngle(t) {
    // anticipation (tips back a few degrees first), the flip, then overshoot and settle
    return Math.PI * flipEase(prog(t, 10.1, 10.44));
  }
  function projectCard(phi, cx, cy, scale) {
    const f = cardW * 2.4;
    const pts = [];
    for (let i = 0; i <= STRIPS; i++) {
      const x = (i / STRIPS - 0.5) * cardW;
      const X = x * Math.cos(phi), Z = x * Math.sin(phi);
      const s = (f / (f + Z)) * scale;
      pts.push({ x: cx + X * s, s });
    }
    return pts;
  }
  function drawCard(t) {
    ctx.fillStyle = C.green;
    ctx.fillRect(0, 0, W, H);
    const phi = cardAngle(t);
    const enter = E.settle(prog(t, 9.86, 10.1));
    const scale = lerp(0.78, 1, enter);
    const cx = L.cx, cy = L.safeCy;
    const pts = projectCard(phi, cx, cy, scale);
    const back = Math.cos(phi) < 0;
    const tex = faces[back ? 1 : 0].c;
    const quad = () => {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, cy - (cardH / 2) * pts[0].s);
      ctx.lineTo(pts[STRIPS].x, cy - (cardH / 2) * pts[STRIPS].s);
      ctx.lineTo(pts[STRIPS].x, cy + (cardH / 2) * pts[STRIPS].s);
      ctx.lineTo(pts[0].x, cy + (cardH / 2) * pts[0].s);
      ctx.closePath();
    };
    // hard shadow on the field, away from the light
    ctx.save();
    ctx.translate(-LIGHT.x * 26 * u, -LIGHT.y * 26 * u);
    ctx.fillStyle = C.greenDeep;
    quad(); ctx.fill();
    ctx.restore();
    // card thickness, visible near edge-on
    const edge = Math.abs(Math.sin(phi));
    if (edge > 0.02) {
      const ex = (pts[0].x + pts[STRIPS].x) / 2;
      ctx.fillStyle = C.ink;
      ctx.fillRect(Math.min(pts[0].x, pts[STRIPS].x) - 3 * u, cy - (cardH / 2) * scale, Math.abs(pts[STRIPS].x - pts[0].x) + 6 * u, cardH * scale);
      void ex;
    }
    // the face, strip by strip (piecewise-affine perspective)
    for (let i = 0; i < STRIPS; i++) {
      const a = pts[i], b = pts[i + 1];
      const srcI = back ? STRIPS - 1 - i : i;
      const sx = (srcI / STRIPS) * cardW, sw = cardW / STRIPS;
      const s = (a.s + b.s) / 2;
      const x0 = Math.min(a.x, b.x), w = Math.abs(b.x - a.x) + 0.6;
      if (w < 0.2) continue;
      ctx.drawImage(tex, sx, 0, sw, cardH, x0, cy - (cardH / 2) * s, w, cardH * s);
    }
    // halftone shading: darker as the face turns away from the upper-left light
    const turn = Math.sin(phi);
    const dark = clamp(0.75 * Math.abs(turn) * (turn > 0 ? 1 : 0.55));
    if (dark > 0.04) {
      ctx.save();
      quad(); ctx.clip();
      ctx.fillStyle = C.ink;
      halftone(ctx, Math.min(pts[0].x, pts[STRIPS].x), cy - cardH * 0.6, Math.max(pts[0].x, pts[STRIPS].x), cy + cardH * 0.6, 9 * u, () => 4.6 * u * Math.sqrt(dark), 0.26);
      ctx.restore();
    }
  }

  /* ---------- 10.5 liquid ink wipe ---------- */
  const drops = Array.from({ length: 46 }, (_, i) => {
    const r = rng(900 + i);
    return { y: r(), lead: r.range(20, 220), size: r.range(5, 22), t: r.range(0, 0.6) };
  });
  function wipeEdge(p, y) {
    // front position: base sweep + wobbling liquid lobes + long drips
    const lobes = 60 * u * noise1(y / (150 * u) + p * 3, 21) + 32 * u * noise1(y / (55 * u) - p * 5, 22);
    const drip = 150 * u * Math.pow(Math.max(0, noise1(y / (36 * u), 23)), 3) * Math.min(1, p * 3);
    return lerp(-260 * u, W + 360 * u, E.p2InOut(p)) + lobes + drip;
  }
  function drawWipe(t) {
    const p = prog(t, 10.5, 10.82);
    if (p <= 0) return;
    ctx.fillStyle = C.orange;
    ctx.beginPath();
    ctx.moveTo(-10, -10);
    const n = 90;
    for (let i = 0; i <= n; i++) {
      const y = -10 + (i / n) * (H + 20);
      ctx.lineTo(wipeEdge(p, y), y);
    }
    ctx.lineTo(-10, H + 10);
    ctx.closePath();
    ctx.fill();
    // splatter flung ahead of the front
    ctx.beginPath();
    for (const d of drops) {
      const q = clamp((p - d.t * 0.5) / 0.5);
      if (q <= 0 || q >= 1) continue;
      const y = d.y * H;
      const x = wipeEdge(p, y) + d.lead * u * Math.sin(q * Math.PI);
      const r = d.size * u * Math.sin(q * Math.PI);
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, TAU);
    }
    ctx.fill();
  }

  /* ---------- 11.0 type grid ---------- */
  const cols = L.portrait ? 2 : L.aspect < 1.5 ? 3 : 4;
  const rows = Math.ceil(COPY.grid.length / cols);
  const gx = L.safe.x, gy = L.safe.y + (L.portrait ? 0 : L.safe.h * 0.02);
  const gw = L.safe.w, gh = L.safe.h * (L.portrait ? 1 : 0.96);
  const cw = gw / cols, ch = gh / rows;
  const styles = [
    { fill: C.ink, text: C.paper }, { fill: null, text: C.ink },
    { fill: C.green, text: C.paper }, { fill: C.paper, text: C.ink },
  ];
  const cells = COPY.grid.map((word, i) => {
    const r = Math.floor(i / cols), c = i % cols;
    const text = word.toUpperCase();
    const size = fitSize(ctx, text, cw * 0.84, ch * 0.5);
    const dist = Math.hypot(c - (cols - 1) / 2, r - (rows - 1) / 2) / Math.hypot((cols - 1) / 2, (rows - 1) / 2);
    return { text, r, c, size, style: styles[(r + c * 3) % 4], delay: dist * 0.15 };
  });
  function cellOrigin(cell, t) {
    // rows slide one cell in alternate directions, staggered by row, wrapping
    const dir = cell.r % 2 ? 1 : -1;
    const sp = E.expoInOut(prog(t, 11.04 + cell.r * 0.03, 11.32 + cell.r * 0.03));
    let c = cell.c + dir * sp;
    c = ((c % cols) + cols) % cols;
    return [gx + c * cw, gy + cell.r * ch];
  }
  function drawCellAt(c2, cell, x, y, s, rot, textOnly, color) {
    c2.save();
    c2.translate(x + cw / 2, y + ch / 2);
    c2.rotate(rot);
    c2.scale(s, s);
    if (!textOnly && cell.style.fill) {
      c2.fillStyle = cell.style.fill;
      c2.fillRect(-cw / 2, -ch / 2, cw, ch);
    }
    font(c2, cell.size);
    c2.textAlign = 'center';
    c2.textBaseline = 'middle';
    c2.fillStyle = color || cell.style.text;
    c2.fillText(cell.text, 0, cell.size * 0.04);
    c2.restore();
  }
  function forEachCell(t, fn) {
    for (const cell of cells) {
      const [x, y] = cellOrigin(cell, t);
      fn(cell, x, y);
      // the copy that wraps around from the other side while a row slides
      if (x + cw > gx + gw + 0.5) fn(cell, x - gw, y);
    }
  }
  function drawGrid(t, opts = {}) {
    ctx.fillStyle = C.orange;
    ctx.fillRect(0, 0, W, H);
    const clear = E.inkPull(prog(t, CUE.dissolve, CUE.dissolve + 0.3));
    ctx.save();
    ctx.beginPath();
    ctx.rect(gx, gy, gw, gh);
    ctx.clip();
    forEachCell(t, (cell, x, y) => {
      const p = prog(t, 10.78 + cell.delay, 10.78 + cell.delay + 0.16);
      if (p <= 0) return;
      const s = lerp(1.35, 1, E.settle(p)), rot = lerp(-0.07, 0, E.settle(p));
      drawCellAt(ctx, cell, x, y, s, rot, false, opts.noText ? 'rgba(0,0,0,0)' : null);
    });
    ctx.restore();
    // 2px-style rules between cells (scaled up for video)
    if (t > 10.9) {
      ctx.fillStyle = C.ink;
      const rw = 4 * u;
      for (let c = 0; c <= cols; c++) ctx.fillRect(gx + c * cw - rw / 2, gy, rw, gh * E.inkPull(prog(t, 10.86, 11.1)));
      for (let r = 0; r <= rows; r++) ctx.fillRect(gx, gy + r * ch - rw / 2, gw * E.inkPull(prog(t, 10.9, 11.14)), rw);
    }
    // dissolve: the ink field pulls back over everything, left to right
    if (clear > 0) {
      ctx.fillStyle = C.ink;
      ctx.fillRect(0, 0, W * clear, H);
    }
  }
  /** The grid's letters at the moment they dissolve, as a class mask (for particles). */
  function gridMask(c2) {
    const t = CUE.dissolve;
    c2.save();
    c2.beginPath(); c2.rect(gx, gy, gw, gh); c2.clip();
    forEachCell(t, (cell, x, y) => drawCellAt(c2, cell, x, y, 1, 0, true, 'rgb(1,0,0)'));
    c2.restore();
  }

  function draw(t, opts = {}) {
    if (t < CUE.mask) {
      drawMorph(t);
      drawTearOff(t);
    } else if (t < CUE.flip) {
      drawMoto(t);
    } else if (t < CUE.grid - 0.22) {
      drawCard(t);
      drawWipe(t);
    } else {
      drawGrid(t, { noText: t >= CUE.dissolve });
      if (t < 10.84) drawWipe(t);
    }
    if (t >= CUE.dissolve && opts.particles) opts.particles(t);
  }

  return { draw, gridMask };
}
