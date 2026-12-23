/* IrishHillsMX — the Donate jump. FOR LOOKS ONLY: the button takes no money, sends nothing
   and links nowhere. It's an idea to show the owners, and visitors don't see it: showDonateButton
   in js/site-data.js is false, and ?preview=donate on the address shows it privately.

   The Donate button is the flat top of a tabletop jump. A rider waits beside it. Point at the
   button and they rev; press it and loose change pops out while they hit the ramp and clear it.
   Press again for a backflip, and again for a double.

   The button, the ramps and the words are in index.html (DONATE) and work without this file.
   With reduced motion the rider is simply parked there. To remove the idea, delete that
   section and this file. */
(function () {
  'use strict';

  var section = document.querySelector('[data-donate]');
  if (!section || section.hidden || !('IntersectionObserver' in window) || !('ResizeObserver' in window)) return;
  var btn = section.querySelector('.donate-btn');
  var ramps = section.querySelectorAll('.donate-ramp');
  var ground = section.querySelector('.donate-ground');
  var canvas = section.querySelector('.donate-canvas');
  var ctx = canvas.getContext && canvas.getContext('2d');
  if (!ctx) return;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- small helpers ---------- */
  var TAU = Math.PI * 2;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function toward(from, to, dt, time) { return to + (from - to) * Math.exp(-dt / time); }
  var tokens = getComputedStyle(document.documentElement);
  function token(name) { return tokens.getPropertyValue(name).trim(); }
  var INK = token('--ink'), ORANGE = token('--orange');

  /* ---------- layout ----------
     Measured from the page, so the rider always fits the ramps. Heights are in pixels above
     the ground. `size` is pixels per centimetre of bike. */
  var W = 0, H = 0, dpr = 1, size = 1, base = 0, x0 = 0, x1 = 0, x2 = 0, x3 = 0, rise = 0, park = 0;
  var AXLE = 74, WHEEL = 35; // centimetres: half the wheelbase, and a wheel's radius

  function layout() {
    var o = section.getBoundingClientRect(), a = ramps[0].getBoundingClientRect(), b = ramps[1].getBoundingClientRect();
    W = section.clientWidth; H = section.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    base = ground.getBoundingClientRect().top - o.top;
    x0 = a.left - o.left; x1 = a.right - o.left; x2 = b.left - o.left; x3 = b.right - o.left;
    rise = a.height;
    size = clamp(W / 930, 0.36, 0.95);
    park = Math.max(126 * size + 6, x0 - (AXLE + 130) * size);
  }
  // The ground under a point: flat, up the ramp, across the button, down the other side.
  // The ramps are the same curve as the ones drawn in index.html.
  function height(x) {
    var k = x < x0 || x > x3 ? 0 : x < x1 ? (x - x0) / (x1 - x0) : x > x2 ? (x3 - x) / (x3 - x2) : 1;
    return rise * k * k;
  }
  // Both wheels on the ground at x: how high the bike sits and how far its nose is up.
  function stand(x) {
    var p = 0, rear = 0, front = 0;
    for (var i = 0; i < 3; i++) {
      rear = height(x - Math.cos(p) * AXLE * size); front = height(x + Math.cos(p) * AXLE * size);
      p = Math.asin(clamp((front - rear) / (2 * AXLE * size), -0.95, 0.95));
    }
    return { y: (rear + front) / 2 + WHEEL * size, p: p };
  }

  /* ---------- the bike ----------
     The reel's bike and rider (reel/src/scenes/bike.js), in centimetres around the midpoint
     between the axles: printed once in orange, a touch toward the light, then in ink on top. */
  function poly(p) {
    ctx.moveTo(p[0], p[1]);
    for (var i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
    ctx.closePath();
  }
  function limb(a, b, w) { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }

  function wheel(cx, r, turn, disc) {
    var k, a, c, s, w = 2.6, r0 = r - 1.5, r1 = r + 3.2;
    ctx.beginPath(); ctx.arc(cx, 0, r - 0.5, 0, TAU); ctx.arc(cx, 0, r - 9, 0, TAU, true); ctx.fill();
    ctx.beginPath();
    for (k = 0; k < 22; k++) { // knobs
      a = turn + k / 22 * TAU; c = Math.cos(a); s = Math.sin(a);
      poly([cx + c * r0 - s * w, s * r0 + c * w, cx + c * r1 - s * w * 0.8, s * r1 + c * w * 0.8,
        cx + c * r1 + s * w * 0.8, s * r1 - c * w * 0.8, cx + c * r0 + s * w, s * r0 - c * w]);
    }
    ctx.fill();
    ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(cx, 0, r - 11, 0, TAU); ctx.stroke();
    ctx.lineWidth = 1.1; ctx.beginPath();
    for (k = 0; k < 16; k++) { // spokes
      a = turn + k / 16 * TAU; s = a + (k % 2 ? 0.35 : -0.35);
      ctx.moveTo(cx + Math.cos(a) * 4.5, Math.sin(a) * 4.5);
      ctx.lineTo(cx + Math.cos(s) * (r - 11.5), Math.sin(s) * (r - 11.5));
    }
    ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, 0, disc ? 11 : 6, 0, TAU); ctx.fill();
  }

  // comp: suspension squash. crouch: above 0 the rider folds up, below 0 they stand tall.
  function body(comp, c, plates) {
    var ankle = [-6, -26], knee = [18 + 4 * c, -62 + 4 * c], hip = [-22 - 4 * c, -86 + 11 * c];
    var shoulder = [14 - 3 * c, -130 + 13 * c], elbow = [5 - 2 * c, -108 + 8 * c], grip = [34, -90];
    var hx = 29 - 3 * c, hy = -146 + 13 * c;
    ctx.beginPath(); poly([-79, -5, -16, -31 + comp, -12, -19 + comp, -79, 6]); ctx.fill(); // swingarm
    limb([74, 0], [47, -70 + comp], 8.5); // fork
    ctx.save(); ctx.translate(0, comp);
    ctx.beginPath();
    poly([46, -48, 70, -54, 96, -50, 113, -38, 106, -37, 88, -43, 64, -46, 50, -43]);   // front fender
    poly([46, -66, 30, -73, 4, -71, -12, -61, -6, -42, 24, -40, 44, -52]);              // tank and shrouds
    poly([-14, -40, 24, -42, 35, -24, 24, -9, 0, -5, -14, -16]);                        // engine
    poly([22, -68, -20, -67, -84, -61, -91, -56, -86, -52, -20, -56, 14, -60]);         // seat
    poly([-80, -60, -104, -63, -125, -67, -126, -62, -104, -56, -84, -52]);             // rear fender
    poly([-16, -30, -44, -57, -80, -53, -72, -34, -40, -27]);                           // airbox
    poly([-58, -45, -108, -55, -111, -47, -60, -34]);                                   // silencer
    ctx.fill();
    ctx.lineWidth = 4.5; ctx.beginPath(); // header pipe, bars, frame
    ctx.moveTo(28, -34); ctx.quadraticCurveTo(36, -12, 8, -12); ctx.quadraticCurveTo(-30, -14, -58, -39);
    ctx.moveTo(44, -74); ctx.lineTo(grip[0], grip[1]); ctx.moveTo(42, -66); ctx.lineTo(14, -32); ctx.stroke();
    ctx.lineWidth = 1.6; ctx.beginPath(); // chain
    ctx.moveTo(-2, -21); ctx.lineTo(-74, -9 - comp); ctx.moveTo(-2, -11); ctx.lineTo(-74, 9 - comp); ctx.stroke();
    ctx.beginPath(); poly([-17, -25, 8, -24, 11, -16, -15, -15]); ctx.fill(); // boot
    limb(ankle, knee, 13); limb(knee, hip, 18); limb(hip, shoulder, 29); limb(shoulder, elbow, 11.5); limb(elbow, grip, 10);
    ctx.beginPath(); ctx.arc(hx, hy, 14.5, 0, TAU); // helmet
    poly([hx - 2, hy - 13, hx + 24, hy - 15, hx + 26, hy - 9, hx + 8, hy - 8]);
    poly([hx + 7, hy + 4, hx + 18, hy + 9, hx + 15, hy + 15, hx + 3, hy + 13]);
    ctx.fill();
    if (plates) {
      ctx.fillStyle = ctx.strokeStyle = ORANGE;
      ctx.beginPath(); poly([52, -58, 57, -85, 67, -84, 64, -57]); poly([-44, -55, -79, -52, -75, -36, -47, -37]); ctx.fill();
      ctx.lineWidth = 3.2; ctx.beginPath(); ctx.arc(hx, hy, 9.5, -2.6, -0.9); ctx.stroke();
    }
    ctx.restore();
  }

  function drawBike() {
    var nose = bike.p + bike.lift, c = Math.cos(nose), s = Math.sin(nose);
    ctx.save();
    ctx.translate(bike.x, base - bike.y);
    ctx.rotate(-bike.p);
    ctx.translate(-AXLE * size, 0); ctx.rotate(-bike.lift); ctx.translate(AXLE * size, 0); // a wheelie turns on the back axle
    ctx.scale(size, size);
    ctx.lineCap = ctx.lineJoin = 'round';
    for (var pass = 0; pass < 2; pass++) {
      ctx.save();
      if (!pass) ctx.translate(2.4 * (-0.62 * c + 0.78 * s), 2.4 * (-0.78 * c - 0.62 * s)); // toward the upper left, whichever way up
      ctx.fillStyle = ctx.strokeStyle = pass ? INK : ORANGE;
      wheel(-AXLE, WHEEL, bike.spin, false); wheel(AXLE, WHEEL + 1, bike.roll + 0.4, true);
      body(bike.comp + bike.buzz, bike.crouch, pass);
      ctx.restore();
    }
    ctx.restore();
  }

  /* ---------- dirt and loose change ---------- */
  var dirt = [], coins = [], owed = 0;

  function kickUp(x, y, n, from, to, power) { // from, to: the spread of directions, in turns
    for (; n > 0 && dirt.length < 220; n--) {
      var a = rand(from, to) * TAU, v = rand(0.25, 1) * power * (0.4 + size * 0.6);
      dirt.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: (1.4 + Math.random() * Math.random() * 6) * (0.45 + size * 0.55), age: 0, life: rand(0.35, 0.95), hot: Math.random() < 0.22 });
    }
  }
  function roost(dt, rate, power) {
    owed = Math.min(owed + dt * rate, 14);
    var back = bike.x - Math.cos(bike.p) * AXLE * size;
    for (; owed >= 1; owed--) kickUp(back, height(back) + 2, 1, 0.34, 0.47, power);
  }
  function popCoins() {
    for (var n = 9; n > 0 && coins.length < 54; n--) {
      coins.push({ x: rand(mix(x1, x2, 0.1), mix(x1, x2, 0.9)), y: rise, vx: rand(-170, 170) * (0.4 + size * 0.6), vy: rand(430, 760) * (0.45 + size * 0.55),
        r: 9 + 6 * size, turn: rand(0, TAU), flip: rand(9, 19), tilt: rand(-0.35, 0.35), age: 0, life: rand(1.7, 2.6) });
    }
  }
  function moveBits(dt) {
    dirt = dirt.filter(function (d) {
      d.age += dt; d.vy -= 1150 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
      return d.age < d.life && d.y > height(d.x) - 1;
    });
    coins = coins.filter(function (c) {
      c.age += dt; c.vy -= 1500 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.turn += c.flip * dt;
      var floor = height(c.x) + c.r;
      if (c.y < floor && c.vy < 0) {
        c.y = floor;
        if (c.vy < -90) { c.vy *= -0.42; c.vx *= 0.88; c.flip *= 0.7; } // bounce
        else { // then stand up on its edge and roll, down a ramp if it gets there
          c.vy = 0; c.flip = 0; c.turn = toward(c.turn, Math.round(c.turn / Math.PI) * Math.PI, dt, 0.07);
          c.vx -= (height(c.x + 3) - height(c.x - 3)) * 140 * dt; c.tilt += c.vx / c.r * dt;
        }
      }
      return c.age < c.life;
    });
  }
  function drawBits() {
    [INK, ORANGE].forEach(function (colour, hot) {
      ctx.fillStyle = colour; ctx.beginPath();
      dirt.forEach(function (d) {
        if (+d.hot !== hot) return;
        var r = d.r * (1 - d.age / d.life * 0.7);
        ctx.moveTo(d.x + r, base - d.y); ctx.arc(d.x, base - d.y, r, 0, TAU);
      });
      ctx.fill();
    });
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    coins.forEach(function (c) {
      var show = Math.min(1, (c.life - c.age) / 0.18), face = Math.cos(c.turn);
      ctx.save(); ctx.translate(c.x, base - c.y); ctx.rotate(c.tilt); ctx.scale(show, show);
      ctx.save(); ctx.scale(Math.max(0.16, Math.abs(face)), 1); // turning edge-on as it spins
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, 0, c.r, 0, TAU); ctx.fill();
      ctx.fillStyle = ORANGE; ctx.beginPath(); ctx.arc(0, 0, c.r * 0.82, 0, TAU); ctx.fill();
      if (Math.abs(face) > 0.3) { ctx.fillStyle = INK; ctx.font = '900 ' + (c.r * 1.45).toFixed(1) + 'px "Big Shoulders Display", sans-serif'; ctx.fillText('$', 0, c.r * 0.06); }
      ctx.restore(); ctx.restore();
    });
  }

  /* ---------- the ride ----------
     off: not here yet. in: rolling up. wait: parked. go: on the gas. air. out: riding away.
     gap: out of sight, coming back round. */
  var AIR = [{ time: 1.05, high: 1 }, { time: 1.3, high: 1.3 }, { time: 1.6, high: 1.6 }]; // straight, backflip, double
  var HANG = 0.55; // how much time slows down at the top of the jump
  var phase = 'off', clock = 0, sent = 0, again = false, rev = 0, flight = null, V = 0;
  var bike = { x: 0, y: 0, p: 0, v: 0, spin: 0, roll: 0, comp: 0, sink: 0, crouch: 0, lift: 0, buzz: 0 };

  function enter(next) { phase = next; clock = 0; }
  function settle() { // parked, straight away
    enter('wait'); var s = stand(park);
    bike.x = park; bike.y = s.y; bike.p = s.p;
    bike.v = bike.comp = bike.sink = bike.crouch = bike.lift = bike.buzz = 0;
    dirt = []; coins = []; again = false; rev = 0;
  }
  // The weight sits above the axles, and in the air the bike turns around that.
  function weight(x, y, p) { return { x: x - Math.sin(p) * 55 * size, y: y + Math.cos(p) * 55 * size }; }

  function takeOff() {
    var turns = sent++ % AIR.length, xl = (x2 + x3) / 2, land = stand(xl);
    flight = { from: weight(bike.x, bike.y, bike.p), to: weight(xl, land.y, land.p), p0: bike.p, p1: land.p, xl: xl, turns: turns, time: AIR[turns].time, high: 150 * size * AIR[turns].high };
    enter('air');
  }
  function touchDown() {
    var s = stand(flight.xl);
    bike.x = flight.xl; bike.y = s.y; bike.p = s.p; bike.v = V;
    bike.sink = 330; bike.crouch = 1.1;
    [-1, 1].forEach(function (side) {
      var x = bike.x + side * AXLE * size;
      kickUp(x, height(x) + 2, 16, 0.02, 0.48, 330);
    });
    jolt(5);
    enter('out');
  }
  function jolt(by) { // the button takes the hit
    if (btn.animate) btn.animate([{ transform: 'none' }, { transform: 'translateY(' + by + 'px)', offset: 0.2 }, { transform: 'none', offset: 0.45 }, { transform: 'translateY(' + by * 0.35 + 'px)', offset: 0.65 }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
  }

  function step(dt) {
    clock += dt;
    var folded = 0, up = 0, s, x;
    bike.buzz = 0;
    V = ((x2 + x3) / 2 - x1 + AXLE * size) * (1 + HANG) / AIR[0].time; // the speed that just clears the button

    if (phase === 'in') {
      var room = park + 130 * size, left = park - bike.x;
      bike.v = V * clamp(room / (520 * size), 1, 2.4) * Math.min(1, Math.sqrt(Math.max(left, 0) / (room * 0.8))) + 10; // wide screens: further to come, so quicker
      folded = 0.35;
      if (left < 1) { bike.x = park; bike.v = 0; bike.sink = 130; rev = 0.7; enter('wait'); }
    } else if (phase === 'wait') {
      rev = Math.max(0, rev - dt);
      if (rev) { // back wheel lit up, front wheel hopping
        up = 0.2 + 0.09 * Math.sin(clock * 15); folded = 0.3;
        bike.buzz = Math.sin(clock * 90) * 0.9; bike.spin += 24 * dt; roost(dt, 85, 430);
      }
    } else if (phase === 'go') {
      if (bike.v < V && clock < 0.13) { folded = 1; bike.buzz = Math.sin(clock * 90); bike.spin += 34 * dt; roost(dt, 120, 480); }
      else {
        var run = Math.max(x1 - park - AXLE * size, 40);
        bike.v = Math.min(V, Math.max(bike.v, V * 0.3) + V * V / (0.9 * run) * dt);
        up = 0.3 * clamp((x0 - bike.x - AXLE * size) / (150 * size), 0, 1);
        folded = 0.75; roost(dt, 95, 520);
      }
    } else if (phase === 'out') {
      bike.v += V * 1.3 * dt; roost(dt, 40, 380);
      if (bike.x > W + 140 * size) enter('gap');
    } else if (phase === 'gap' && clock > 0.4) {
      bike.x = -130 * size;
      if (again) { again = false; bike.v = V; enter('go'); clock = 1; } else enter('in');
    }

    if (phase === 'air') {
      var f = flight, t = Math.min(clock / f.time, 1);
      var u = t + HANG * Math.sin(TAU * t) / TAU; // quick off the lip, slow over the top, quick down
      bike.p = mix(f.p0, f.p1, smooth(u)) + (f.turns ? f.turns * TAU * smooth((t - 0.06) / 0.84) : 0.2 * Math.sin(Math.PI * t));
      s = { x: mix(f.from.x, f.to.x, u), y: mix(f.from.y, f.to.y, u) + 4 * f.high * u * (1 - u) };
      x = weight(0, 0, bike.p);
      bike.x = s.x - x.x; bike.y = s.y - x.y;
      folded = t > 0.85 ? 0 : f.turns ? 1 : -0.7; // tuck to flip, stand tall otherwise
      bike.spin += V / (WHEEL * size) * dt; bike.roll += V * 0.8 / (WHEEL * size) * dt;
      if (t >= 1) touchDown();
    } else if (phase !== 'gap' && phase !== 'off') {
      bike.x += bike.v * dt;
      bike.spin += bike.v / (WHEEL * size) * dt; bike.roll += bike.v / (WHEEL * size) * dt;
      s = stand(bike.x); bike.y = s.y; bike.p = s.p;
      if (phase === 'go' && bike.x + Math.cos(bike.p) * AXLE * size >= x1) takeOff();
    }

    bike.sink += (-420 * bike.comp - 20 * bike.sink) * dt; bike.comp = clamp(bike.comp + bike.sink * dt, -5, 15);
    bike.crouch = toward(bike.crouch, folded, dt, 0.08);
    bike.lift = toward(bike.lift, up, dt, 0.06);
    moveBits(dt);
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawBits();
    if (phase !== 'off' && phase !== 'gap') drawBike();
  }

  /* ---------- the loop: runs only while the section is on screen and something is moving ---------- */
  var raf = 0, last = 0, onScreen = false;
  function resting() { return phase === 'off' || (phase === 'wait' && !rev && !dirt.length && !coins.length && Math.abs(bike.comp) + Math.abs(bike.sink) / 20 + bike.lift * 20 + bike.crouch < 0.05); }
  function kick() { if (!raf && onScreen && !resting()) { last = 0; raf = requestAnimationFrame(tick); } }
  function tick(now) {
    raf = 0;
    var dt = last ? Math.min((now - last) / 1000, 0.04) : 0.016; last = now;
    step(dt / 2); step(dt / 2); // two half steps keep the springs steady on slow phones
    draw();
    if (!resting()) raf = requestAnimationFrame(tick);
  }

  new ResizeObserver(function () {
    layout();
    if (still || phase !== 'off') settle(); // the ramps may have moved, so start from parked
    draw();
  }).observe(section);
  if (still) return;

  function revUp() { if (phase === 'wait') { rev = Math.max(rev, 2.2); kick(); } }
  btn.addEventListener('pointerenter', revUp);
  btn.addEventListener('focus', function () { if (btn.matches(':focus-visible')) revUp(); });
  btn.addEventListener('pointerleave', function () { rev = Math.min(rev, 0.15); });
  btn.addEventListener('blur', function () { rev = Math.min(rev, 0.15); });

  // Looks only. Nothing is sent, opened or saved.
  btn.addEventListener('click', function () {
    popCoins(); jolt(6);
    if (phase === 'off') { bike.x = -130 * size; bike.v = V; enter('go'); clock = 1; }
    else if (phase === 'wait' || phase === 'in') { rev = 0; enter('go'); }
    else again = true; // they're mid-run: straight round for another
    kick();
  });

  new IntersectionObserver(function (entries) {
    onScreen = entries[entries.length - 1].isIntersecting;
    if (onScreen) { kick(); return; }
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (phase !== 'off') { settle(); draw(); }
  }).observe(section);

  var arrive = new IntersectionObserver(function (entries) {
    if (!entries[entries.length - 1].isIntersecting) return;
    arrive.disconnect();
    onScreen = true;
    if (phase === 'off') { bike.x = -130 * size; enter('in'); kick(); }
  }, { threshold: 0.6, rootMargin: '0px 0px -8% 0px' });
  arrive.observe(btn);
})();
