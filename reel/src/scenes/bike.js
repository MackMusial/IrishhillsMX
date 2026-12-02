/* Stylised motocross bike and rider, side view, facing right.

   Built from simple vector parts in centimetres around the midpoint between
   the axles (y down). It reads as a silhouette first: tall knobby wheels,
   the high beaked front fender, the kicked-up rear fender, a number plate,
   and a rider standing in the attack position, elbows up.

   Lighting: the reel's one light sits at the upper left (config LIGHT). The
   whole silhouette is printed once in orange a couple of pixels toward the
   light, then in ink on top, so a thin orange rim shows on every upper-left
   edge, including through the spokes. It reads as backlight, and it is also
   just a misregistered second ink, which is the site's print idea. */
import { C, LIGHT } from '../config.js';
import { TAU } from '../engine/math.js';

const R_AXLE = [-74, 0];
const F_AXLE = [74, 0];
export const WHEEL_R = 35;          // rear tyre radius (cm); front is 36
export const WHEELBASE = 148;

function poly(ctx, pts) {
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
}

function limb(ctx, a, b, w) {
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.stroke();
}

function wheel(ctx, cx, cy, r, angle, color, disc) {
  // tyre: a thick ring
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 0.5, 0, TAU);
  ctx.arc(cx, cy, r - 9, 0, TAU, true);
  ctx.fill();
  // knobs, turning with the wheel
  ctx.beginPath();
  const n = 22;
  for (let k = 0; k < n; k++) {
    const a = angle + (k / n) * TAU;
    const ca = Math.cos(a), sa = Math.sin(a);
    const w = 2.6;
    const r0 = r - 1.5, r1 = r + 3.2;
    ctx.moveTo(cx + ca * r0 - sa * w, cy + sa * r0 + ca * w);
    ctx.lineTo(cx + ca * r1 - sa * w * 0.8, cy + sa * r1 + ca * w * 0.8);
    ctx.lineTo(cx + ca * r1 + sa * w * 0.8, cy + sa * r1 - ca * w * 0.8);
    ctx.lineTo(cx + ca * r0 + sa * w, cy + sa * r0 - ca * w);
  }
  ctx.fill();
  // rim, spokes and hub
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 11, 0, TAU);
  ctx.stroke();
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  for (let k = 0; k < 16; k++) {
    const a = angle * 1 + (k / 16) * TAU;
    const a2 = a + (k % 2 ? 0.35 : -0.35);
    ctx.moveTo(cx + Math.cos(a) * 4.5, cy + Math.sin(a) * 4.5);
    ctx.lineTo(cx + Math.cos(a2) * (r - 11.5), cy + Math.sin(a2) * (r - 11.5));
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, disc ? 11 : 6, 0, TAU);
  ctx.fill();
  if (disc) {
    // brake disc holes so the disc reads as a disc at speed
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = angle + (k / 6) * TAU;
      ctx.moveTo(cx + Math.cos(a) * 7.5 + 1.6, cy + Math.sin(a) * 7.5);
      ctx.arc(cx + Math.cos(a) * 7.5, cy + Math.sin(a) * 7.5, 1.6, 0, TAU);
    }
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Pose of the rider. crouch > 0 absorbs (hips drop, elbows bend),
 * crouch < 0 extends (standing tall in the air).
 */
function riderJoints(crouch, lean) {
  const c = crouch;
  return {
    ankle: [-6, -26],
    knee: [18 + 4 * c, -62 + 4 * c],
    hip: [-22 - 4 * c + lean * 6, -86 + 11 * c],
    shoulder: [14 - 3 * c + lean * 10, -130 + 13 * c],
    elbow: [5 - 2 * c + lean * 4, -108 + 8 * c],
    grip: [34, -90],
    head: [29 - 3 * c + lean * 11, -146 + 13 * c],
  };
}

/** Everything except the wheels, in one colour. */
function body(ctx, color, accent, o) {
  const comp = o.compress || 0;
  const J = riderJoints(o.crouch || 0, o.lean || 0);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // swingarm from the rear axle (fixed) to the pivot (moves with the body)
  ctx.beginPath();
  poly(ctx, [[-79, -5], [-16, -31 + comp], [-12, -19 + comp], [-79, 6]]);
  ctx.fill();
  // fork from the front axle (fixed) to the steering head (moves with the body)
  limb(ctx, [74, 0], [47, -70 + comp], 8.5);

  ctx.save();
  ctx.translate(0, comp);
  ctx.beginPath();
  // front fender, high and beaked
  poly(ctx, [[46, -48], [70, -54], [96, -50], [113, -38], [106, -37], [88, -43], [64, -46], [50, -43]]);
  // shrouds / tank
  poly(ctx, [[46, -66], [30, -73], [4, -71], [-12, -61], [-6, -42], [24, -40], [44, -52]]);
  // engine
  poly(ctx, [[-14, -40], [24, -42], [35, -24], [24, -9], [0, -5], [-14, -16]]);
  // seat
  poly(ctx, [[22, -68], [-20, -67], [-84, -61], [-91, -56], [-86, -52], [-20, -56], [14, -60]]);
  // rear fender kicks up
  poly(ctx, [[-80, -60], [-104, -63], [-125, -67], [-126, -62], [-104, -56], [-84, -52]]);
  // airbox / subframe
  poly(ctx, [[-16, -30], [-44, -57], [-80, -53], [-72, -34], [-40, -27]]);
  // silencer
  poly(ctx, [[-58, -45], [-108, -55], [-111, -47], [-60, -34]]);
  ctx.fill();
  // header pipe, bars, frame rails, chain
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(28, -34); ctx.quadraticCurveTo(36, -12, 8, -12); ctx.quadraticCurveTo(-30, -14, -58, -39);
  ctx.moveTo(44, -74); ctx.lineTo(J.grip[0], J.grip[1]);
  ctx.moveTo(42, -66); ctx.lineTo(14, -32);
  ctx.stroke();
  // chain: front sprocket rides with the body, rear sprocket stays on the axle
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-2, -21); ctx.lineTo(-74, -9 - comp);
  ctx.moveTo(-2, -11); ctx.lineTo(-74, 9 - comp);
  ctx.stroke();

  // rider
  ctx.beginPath();
  poly(ctx, [[-17, -25], [8, -24], [11, -16], [-15, -15]]); // boot on the peg
  ctx.fill();
  limb(ctx, J.ankle, J.knee, 13);
  limb(ctx, J.knee, J.hip, 18);
  limb(ctx, J.hip, J.shoulder, 29);
  limb(ctx, J.shoulder, J.elbow, 11.5);
  limb(ctx, J.elbow, J.grip, 10);
  // helmet with peak and chin bar
  const [hx, hy] = J.head;
  ctx.beginPath();
  ctx.arc(hx, hy, 14.5, 0, TAU);
  poly(ctx, [[hx - 2, hy - 13], [hx + 24, hy - 15], [hx + 26, hy - 9], [hx + 8, hy - 8]]);
  poly(ctx, [[hx + 7, hy + 4], [hx + 18, hy + 9], [hx + 15, hy + 15], [hx + 3, hy + 13]]);
  ctx.fill();

  // spot-ink accents: number plates and a helmet stripe (skipped on the rim pass)
  if (accent) {
    ctx.fillStyle = accent;
    ctx.beginPath();
    poly(ctx, [[52, -58], [57, -85], [67, -84], [64, -57]]);        // front plate
    poly(ctx, [[-44, -55], [-79, -52], [-75, -36], [-47, -37]]);    // side plate
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = accent;
    ctx.beginPath();
    ctx.arc(hx, hy, 9.5, -2.6, -0.9);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draw the bike. The caller has already moved the origin to the midpoint
 * between the axles and rotated for pitch; `screenRim` is the rim offset in
 * this local space (computed by the caller from the screen-space light).
 * o: { wheelAngle, compress, crouch, lean, rimOffset:[dx,dy] | null, ink, accent, rim }
 */
export function drawBike(ctx, o) {
  const ink = o.ink || C.ink;
  const rimColor = o.rim || C.orange;
  const passes = [];
  if (o.rimOffset) passes.push({ color: rimColor, accent: null, off: o.rimOffset });
  passes.push({ color: ink, accent: o.accent === undefined ? C.orange : o.accent, off: [0, 0] });
  for (const p of passes) {
    ctx.save();
    ctx.translate(p.off[0], p.off[1]);
    wheel(ctx, R_AXLE[0], R_AXLE[1], WHEEL_R, o.wheelAngle || 0, p.color, false);
    wheel(ctx, F_AXLE[0], F_AXLE[1], 36, (o.wheelAngle || 0) * (35 / 36) + 0.4, p.color, true);
    body(ctx, p.color, p.accent, o);
    ctx.restore();
  }
}

/** Rim offset in bike-local units for a given world rotation and pixel scale. */
export function rimOffset(rotation, pxPerUnit, px = 2.4) {
  // light comes from the upper left, so the orange copy shifts toward it
  const lx = LIGHT.x * px / pxPerUnit, ly = LIGHT.y * px / pxPerUnit;
  const c = Math.cos(-rotation), s = Math.sin(-rotation);
  return [lx * c - ly * s, lx * s + ly * c];
}
