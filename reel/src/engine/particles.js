/* Dirt that obeys physics, in closed form.

   Every particle is ballistic with linear air drag, and its position is an
   exact formula of its age:
       x(a) = x0 + vx (1 - e^-ka) / k
       y(a) = y0 + (vy + g/k)(1 - e^-ka) / k - g a / k
   (from dv/da = g - k v: v = g/k + (v0 - g/k) e^-ka, integrated once.)
   No simulation loop means no accumulated state: a frame renders the same
   whether it is the first frame rendered or the five-hundredth, and the
   motion-blur sub-frames are exact. Slow-mo works by feeding in remapped time. */
import { rng, TAU, clamp } from './math.js';

/**
 * Build a burst once, at setup.
 * @param {object} o
 *   seed, t0 (emission time), count,
 *   at(r) -> [x, y]       emission point (r is the seeded rng)
 *   angle: [lo, hi]       launch angle in radians (canvas y-down: -PI/2 is up)
 *   speed: [lo, hi], size: [lo, hi], life: [lo, hi]
 *   gravity, drag, spread (seconds over which particles are emitted)
 *   colors: [...], clods (fraction drawn as tumbling clods), ground (y clamp)
 */
export function burst(o) {
  const r = rng(o.seed || 1);
  const parts = [];
  for (let i = 0; i < o.count; i++) {
    const [x0, y0] = o.at(r, i);
    const ang = r.range(o.angle[0], o.angle[1]);
    const sp = r.range(o.speed[0], o.speed[1]) * (0.6 + 0.4 * r() * r() + 0.4 * r());
    const clod = r() < (o.clods ?? 0.18);
    const verts = [];
    if (clod) {
      const n = 5 + Math.floor(r() * 3);
      for (let k = 0; k < n; k++) verts.push(0.6 + r() * 0.55);
    }
    parts.push({
      x0, y0,
      vx: Math.cos(ang) * sp,
      vy: Math.sin(ang) * sp,
      delay: r() * (o.spread ?? 0.06),
      size: r.range(o.size[0], o.size[1]) * (clod ? 1.9 : 1),
      life: r.range(o.life[0], o.life[1]),
      color: r.pick(o.colors),
      clod, verts,
      spin: r.range(-18, 18),
      rot0: r() * TAU,
    });
  }
  return {
    t0: o.t0,
    g: o.gravity ?? 2600,
    k: o.drag ?? 1.6,
    ground: o.ground ?? Infinity,
    parts,
  };
}

/** Position of one particle at age a. */
export function pos(b, p, a) {
  const k = b.k, g = b.g;
  const e = (1 - Math.exp(-k * a)) / k;
  let x = p.x0 + p.vx * e;
  let y = p.y0 + (p.vy - g / k) * e + (g * a) / k;
  if (y > b.ground) y = b.ground;
  return [x, y];
}

/**
 * Draw a burst at time t. scale multiplies sizes (camera zoom); dots are
 * batched into one path per colour, clods are drawn one by one so they tumble.
 */
export function drawBurst(ctx, b, t, scale = 1) {
  const byColor = new Map();
  for (const p of b.parts) {
    const a = t - b.t0 - p.delay;
    if (a <= 0 || a >= p.life) continue;
    const life = a / p.life;
    // pop in fast, shrink away at the end of life (no opacity fades: print has none)
    const s = p.size * scale * clamp(a / 0.025) * (1 - life * life * life);
    if (s < 0.25) continue;
    const [x, y] = pos(b, p, a);
    if (p.clod) {
      const rot = p.rot0 + p.spin * a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      const n = p.verts.length;
      for (let k = 0; k < n; k++) {
        const ang = rot + (k / n) * TAU;
        const rr = s * p.verts[k];
        const px = x + Math.cos(ang) * rr, py = y + Math.sin(ang) * rr;
        k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    } else {
      let path = byColor.get(p.color);
      if (!path) { path = new Path2D(); byColor.set(p.color, path); }
      path.moveTo(x + s, y);
      path.arc(x, y, s, 0, TAU);
    }
  }
  for (const [color, path] of byColor) {
    ctx.fillStyle = color;
    ctx.fill(path);
  }
}
