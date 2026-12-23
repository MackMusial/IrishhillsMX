/* IrishHillsMX — "Ride one lap".

   Scrolling rides the club's real track layout. The map printed in index.html
   (.lap-map) is the content, and it's complete on its own. This file pins that
   section, draws the same map on a canvas and moves a camera round it as the
   page scrolls. The printed map then becomes the small "you are here" map.
   Without JavaScript, or with reduced motion, the printed map simply stays.

   The track is read from the path in the page and used exactly as traced: no
   smoothing. The page still scrolls normally; nothing here takes over the wheel.
   Owners shouldn't need to edit this file. */
(function () {
  'use strict';

  var section = document.querySelector('[data-lap]');
  var source = document.getElementById('lap-line');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!section || !source || reduceMotion) return;
  if (!('IntersectionObserver' in window) || !('ResizeObserver' in window)) return;
  if (!window.CSS || !CSS.supports('height', '100lvh')) return; // the pinned stage is sized in lvh

  var stage = section.querySelector('.lap-stage');
  var canvas = section.querySelector('.lap-canvas');
  var copy = section.querySelector('.lap-copy');
  var ridden = section.querySelector('.lap-ridden');
  var here = section.querySelector('.lap-here');
  var skip = section.querySelector('.lap-skip');
  var ctx = canvas.getContext && canvas.getContext('2d');
  if (!ctx) return;

  /* ---------- small helpers ---------- */
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { t = clamp(t); return t * t * (3 - 2 * t); }
  var tokens = getComputedStyle(document.documentElement);
  function token(name) { return tokens.getPropertyValue(name).trim(); }
  var INK = token('--ink'), PAPER = token('--paper'), DIRT = token('--orange-text');

  /* ---------- the lap ----------
     X, Y: the traced points, closed. S[i]: distance ridden on reaching point i. */
  var X = [], Y = [], S = [0], i;
  source.getAttribute('d').match(/-?\d+(?:\.\d+)?/g).forEach(function (v, k) { (k % 2 ? Y : X).push(+v); });
  X.push(X[0]); Y.push(Y[0]);
  var last = X.length - 1;
  for (i = 0; i < last; i++) S.push(S[i] + Math.hypot(X[i + 1] - X[i], Y[i + 1] - Y[i]));
  var LAP = S[last];
  var left = Math.min.apply(null, X), right = Math.max.apply(null, X);
  var top = Math.min.apply(null, Y), bottom = Math.max.apply(null, Y);
  var midX = (left + right) / 2, midY = (top + bottom) / 2;

  function segment(s) { // the stretch of track that distance s falls on
    var lo = 0, hi = last;
    while (hi - lo > 1) { var m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; }
    return lo;
  }
  function at(s) {
    s = ((s % LAP) + LAP) % LAP;
    var k = segment(s), t = (s - S[k]) / (S[k + 1] - S[k]);
    return { x: mix(X[k], X[k + 1], t), y: mix(Y[k], Y[k + 1], t) };
  }
  // Where the camera looks: the middle of the track just behind and well ahead of
  // the rider. Averaging a stretch keeps the camera calm through the hairpins.
  function lookAhead(s) {
    var x = 0, y = 0, N = 14;
    for (var k = 0; k < N; k++) { var p = at(s - 70 + k * 18); x += p.x; y += p.y; }
    return { x: x / N, y: y / N };
  }

  /* ---------- layout: where the whole map sits, and how close the ride gets ---------- */
  var W = 0, H = 0, dpr = 1, wide = true, zFit = 1, zRide = 2, boxX = 0, boxY = 0, textEdge = 0;
  var seen = 0; // how much of the stage's height is sure to be visible: a phone's address bar can cover the rest
  var dots = [];

  function layout() {
    W = stage.clientWidth; H = stage.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    wide = window.matchMedia('(min-aspect-ratio: 1/1)').matches; // the words sit beside the map, not above it
    var gutter = parseFloat(getComputedStyle(stage).paddingRight) || 20;
    seen = H - (parseFloat(getComputedStyle(stage).paddingBottom) || 0);
    var x0, y0, x1, y1;
    if (wide) {
      textEdge = copy.offsetLeft + copy.offsetWidth;
      x0 = textEdge + gutter; x1 = W - gutter * 1.5; y0 = seen * 0.1; y1 = seen * 0.9;
    } else {
      textEdge = copy.offsetTop + copy.offsetHeight;
      x0 = gutter; x1 = W - gutter; y0 = textEdge + 24; y1 = skip.offsetTop - 12;
    }
    zFit = Math.max(0.1, Math.min((x1 - x0) / (right - left), (y1 - y0) / (bottom - top)));
    zRide = Math.max(1.25, Math.min(2.4, Math.max(W, H) / 640));
    boxX = (x0 + x1) / 2; boxY = (y0 + y1) / 2;
    here.setAttribute('r', W >= 1024 ? 26 : 36); // the corner map is smaller on small screens
    spreadDirt();
  }

  /* The dirt: a halftone screen printed on the ground, a darker pass of the same orange.
     It belongs to the map, so it swells as the camera pushes in, the way a poster's dots
     do up close. It's texture only and claims nothing about the real ground. */
  function hash(a, b) { var h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); }
  function noise(x, y) {
    var a = Math.floor(x), b = Math.floor(y), u = smooth(x - a), v = smooth(y - b);
    return mix(mix(hash(a, b), hash(a + 1, b), u), mix(hash(a, b + 1), hash(a + 1, b + 1), u), v);
  }
  function spreadDirt() {
    dots = [];
    var step = (wide ? 18 : 14) / zFit, reachX = W / zRide * 0.75, reachY = H / zRide * 0.75;
    reachX = Math.max(reachX, boxX / zFit); reachY = Math.max(reachY, boxY / zFit);
    var row = 0;
    for (var y = top - reachY; y < bottom + reachY; y += step / 2, row++) {
      for (var x = left - reachX + (row % 2 ? step / 2 : 0); x < right + reachX; x += step) {
        var tone = noise(x / 150 + 9, y / 150) * 0.7 + noise(x / 52, y / 52 + 4) * 0.3;
        var r = step * 0.36 * smooth((tone - 0.4) / 0.42);
        if (r < step * 0.03) continue;
        var near = 1e9;
        for (var k = 0; k < last; k += 2) { var dx = X[k] - x, dy = Y[k] - y; near = Math.min(near, dx * dx + dy * dy); }
        r *= smooth((Math.sqrt(near) - 9) / 26); // keep the ground beside the track clear
        if (r > step * 0.03) dots.push(x, y, r);
      }
    }
  }

  /* ---------- drawing ---------- */
  var view = { x0: 0, y0: 0, x1: 0, y1: 0 };
  var SOLID = [], TREAD = [3.8, 1.7], PERIOD = 5.5;

  // Strokes the lap between two distances, but only the stretches on screen. Each stretch
  // keeps its own dash offset, so the tyre print stays put on the ground as the camera moves.
  function stroke(from, to, width, colour, dash, shift) {
    ctx.lineWidth = width; ctx.strokeStyle = colour; ctx.setLineDash(dash || SOLID);
    var pad = width, open = false;
    for (var k = segment(from); k < last && S[k] < to; k++) {
      var len = S[k + 1] - S[k], a = clamp((from - S[k]) / len), b = clamp((to - S[k]) / len);
      var ax = mix(X[k], X[k + 1], a), ay = mix(Y[k], Y[k + 1], a), bx = mix(X[k], X[k + 1], b), by = mix(Y[k], Y[k + 1], b);
      var off = Math.max(ax, bx) < view.x0 - pad || Math.min(ax, bx) > view.x1 + pad || Math.max(ay, by) < view.y0 - pad || Math.min(ay, by) > view.y1 + pad;
      if (off) { if (open) ctx.stroke(); open = false; continue; }
      if (!open) { ctx.beginPath(); ctx.lineDashOffset = S[k] + a * len + (shift || 0); ctx.moveTo(ax, ay); open = true; }
      ctx.lineTo(bx, by);
    }
    if (open) ctx.stroke();
  }

  function drawDirt(k, z, ox, oy) {
    ctx.fillStyle = DIRT; ctx.beginPath();
    for (var j = 0; j < dots.length; j += 3) {
      var x = dots[j], y = dots[j + 1], r = dots[j + 2];
      if (x < view.x0 - r || x > view.x1 + r || y < view.y0 - r || y > view.y1 + r) continue;
      // While the words are up, the dots thin out before they reach them.
      // They thin out towards the bottom too, where the next section's halftone edge takes over.
      if (k < 1) {
        var sy = y * z + oy;
        r *= mix((wide ? smooth((x * z + ox - textEdge) / 220) : smooth((sy - textEdge) / 90)) * smooth((H - sy) / 150), 1, k);
      }
      if (r * z < 0.35) continue;
      ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 6.2832);
    }
    ctx.fill();
  }

  // The rider is the reel's knobby wheel, rolling round the lap.
  function drawWheel(x, y, R, turn, px) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.setLineDash(SOLID);
    ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(0, 0, R + 3.5 * px, 0, 6.2832); ctx.fill();
    ctx.fillStyle = INK; ctx.beginPath();
    var knobs = 16;
    for (var k = 0; k < knobs; k++) {
      var a = k / knobs * 6.2832, w = 0.105;
      ctx.moveTo(Math.cos(a - w) * R * 0.8, Math.sin(a - w) * R * 0.8);
      ctx.lineTo(Math.cos(a - w) * R, Math.sin(a - w) * R); ctx.lineTo(Math.cos(a + w) * R, Math.sin(a + w) * R);
      ctx.lineTo(Math.cos(a + w) * R * 0.8, Math.sin(a + w) * R * 0.8); ctx.closePath();
    }
    ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, R * 0.86, 0, 6.2832); ctx.fill();
    ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(0, 0, R * 0.54, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = R * 0.08; ctx.beginPath();
    for (k = 0; k < 4; k++) { a = k / 4 * 3.1416; ctx.moveTo(Math.cos(a) * R * 0.56, Math.sin(a) * R * 0.56); ctx.lineTo(-Math.cos(a) * R * 0.56, -Math.sin(a) * R * 0.56); }
    ctx.stroke();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, 0, R * 0.17, 0, 6.2832); ctx.fill();
    ctx.restore();
  }

  /* Roost: dirt thrown back off the tyre while you're riding forward. */
  var bits = [], owed = 0, lastS = 0;
  function roost(s, r, z, dt) {
    var ds = s - lastS; lastS = s;
    if (ds > 0 && ds < 400) {
      owed = Math.min(owed + ds * z * 0.09, 12);
      var b = at(s - 9), dx = b.x - r.x, dy = b.y - r.y, d = Math.hypot(dx, dy) || 1;
      while (owed >= 1 && bits.length < 160) {
        owed--;
        var spread = (Math.random() - 0.5) * 2, c = Math.cos(spread), n = Math.sin(spread), v = (120 + Math.random() * 380) / z;
        bits.push({ x: r.x, y: r.y, vx: (dx * c - dy * n) / d * v, vy: (dx * n + dy * c) / d * v, r: (1.8 + Math.random() * Math.random() * 6) / z, age: 0, life: 0.4 + Math.random() * 0.5 });
      }
    }
    if (!bits.length) return;
    ctx.fillStyle = INK; ctx.beginPath();
    bits = bits.filter(function (p) {
      p.age += dt; if (p.age > p.life) return false;
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 2.6 * dt; p.vy *= 1 - 2.6 * dt;
      var size = p.r * (1 - p.age / p.life);
      ctx.moveTo(p.x + size, p.y); ctx.arc(p.x, p.y, size, 0, 6.2832);
      return true;
    });
    ctx.fill();
  }

  var pulse = -1; // seconds since the lap closed, or -1
  var phase = '';
  function setPhase(next) {
    if (next === phase) return;
    if (next === 'done' && phase === 'riding') pulse = 0;
    phase = next;
    section.classList.toggle('is-riding', next === 'riding');
    section.classList.toggle('is-done', next === 'done');
  }

  // p: how far through the section the page has scrolled, 0 to 1.
  function draw(p, dt) {
    var k = smooth((p - 0.03) / 0.13) * (1 - smooth((p - 0.84) / 0.13)); // 0: the whole map. 1: on the bike.
    var t = clamp((p - 0.04) / 0.9);
    var s = LAP * mix(t, smooth(t), 0.4);
    var r = at(s), c = lookAhead(s);
    var z = Math.exp(mix(Math.log(zFit), Math.log(zRide), k));
    // Move the rider's place on screen, and grow the map around them.
    var ox = mix(boxX + (r.x - midX) * zFit, W / 2 + (r.x - c.x) * zRide, k) - r.x * z;
    var oy = mix(boxY + (r.y - midY) * zFit, seen / 2 + (r.y - c.y) * zRide, k) - r.y * z;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * ox, dpr * oy);
    view.x0 = -ox / z; view.y0 = -oy / z; view.x1 = (W - ox) / z; view.y1 = (H - oy) / z;

    drawDirt(k, z, ox, oy);

    // The track, in black ink. Line widths have a floor in screen pixels so phones can read the map.
    var band = Math.max(mix(10.5, 15, k), 7.5 / z), tread = Math.max(mix(4.6, 8.6, k), 3.4 / z);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    stroke(0, LAP, band, INK);

    // The ridden line: a tyre print up close, a solid line when the whole map shows.
    if (s > 0) {
      if (k > 0.02) {
        ctx.lineCap = 'butt';
        stroke(0, s, tread, PAPER, TREAD);
        stroke(0, s, tread * 0.46, INK);
        stroke(0, s, tread * 0.3, PAPER, TREAD, PERIOD / 2);
      }
      if (k < 0.98) { ctx.globalAlpha = 1 - k; ctx.lineCap = 'round'; stroke(0, s, tread, PAPER); ctx.globalAlpha = 1; }
    }
    if (pulse >= 0) { // the lap closes: a flash of paper runs once round it
      pulse += dt;
      var head = clamp(pulse / 1.1); head = (1 - Math.pow(1 - head, 3)) * (LAP + 520);
      ctx.lineCap = 'round'; stroke(clamp((head - 520) / LAP) * LAP, clamp(head / LAP) * LAP, band * 1.15, PAPER);
      if (pulse > 1.15) pulse = -1;
    }

    roost(s, r, z, dt);
    drawWheel(r.x, r.y, mix(wide ? 13 : 11, wide ? 24 : 18, k) / z, s * 0.075, 1 / z);

    ridden.style.setProperty('--to-go', (1 - s / LAP).toFixed(5));
    here.setAttribute('transform', 'translate(' + r.x.toFixed(1) + ' ' + r.y.toFixed(1) + ')');
    setPhase(p < 0.045 ? 'start' : p < 0.93 ? 'riding' : 'done');
  }

  /* ---------- the loop: runs only while the section is on screen and something is moving ---------- */
  var goal = 0, pos = 0, raf = 0, clock = 0, onScreen = false, stick = 0;

  function measure() {
    goal = clamp((stick - section.getBoundingClientRect().top) / Math.max(1, section.offsetHeight - stage.offsetHeight));
  }
  function kick() { if (!raf && onScreen) raf = requestAnimationFrame(tick); }
  function tick(now) {
    raf = 0;
    var dt = Math.min((now - clock) / 1000, 0.05); clock = now;
    // Ease after the scroll position, so the steps of a mouse wheel don't show.
    pos += (goal - pos) * (1 - Math.exp(-dt / 0.1));
    if (Math.abs(goal - pos) < 0.0002) pos = goal;
    draw(pos, dt);
    if (pos !== goal || bits.length || pulse >= 0) kick();
  }

  section.classList.add('is-live');
  stick = parseFloat(getComputedStyle(stage).top) || 0;

  var resize = new ResizeObserver(function () { layout(); measure(); if (onScreen) { pos = goal; draw(pos, 0); } });
  resize.observe(stage); resize.observe(copy);

  window.addEventListener('scroll', function () { if (onScreen) { measure(); kick(); } }, { passive: true });
  new IntersectionObserver(function (entries) {
    onScreen = entries[entries.length - 1].isIntersecting;
    if (!onScreen) { if (raf) cancelAnimationFrame(raf); raf = 0; bits = []; return; }
    if (!W) layout();
    measure(); pos = goal; lastS = 1e9; // arriving, not riding: no camera catch-up and no roost
    draw(pos, 0); kick();
  }, { rootMargin: '20% 0px' }).observe(section);
})();
