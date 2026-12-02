/* Physics and clock for the speed section, kept free of drawing so the
   soundtrack can read the same numbers (engine pitch follows the speed
   ramp; the landing hit is the landing).

   SPEED RAMP. Real time t runs the reel; world time tau runs the bike.
   rate(t) = dtau/dt is 1 on the approach, eases down to 0.1 just after
   takeoff (hang time), snaps back up past 1 (to 1.25) and settles. tau(t)
   is the integral, tabulated once. Everything in the scene (the jump arc,
   wheel spin, roost, parallax, speed lines) runs on tau, so the slow-mo is
   physically consistent instead of a playback-speed effect.

   THE JUMP is solved backwards from the edit: takeoff and landing are
   fixed on the cue sheet (5.9 s and 8.0 s, the landing on a downbeat), so
   air time in world time is tau(8.0) - tau(5.9), and gravity and launch
   speed are chosen to give that air time with a ~2.9 m peak above the
   takeoff. Units are centimetres and seconds; y is up here (h), the
   renderer flips it. */
import { CUE } from '../config.js';
import { E } from '../engine/ease.js';
import { integrateTable, prog, lerp, clamp, spring, smooth } from '../engine/math.js';

export const T0 = 5.0, T1 = 9.0;
export const WHEEL = 35;
export const HALF_WB = 74;
export const V = 1604;                 // cm/s on the approach (≈58 km/h)

export function rate(t) {
  if (t < CUE.slowDown[0]) return 1;
  if (t < CUE.slowDown[1]) return lerp(1, 0.1, E.p2InOut(prog(t, CUE.slowDown[0], CUE.slowDown[1])));
  if (t < CUE.slowUp[0]) return 0.1;
  if (t < CUE.slowUp[1]) return lerp(0.1, 1.25, E.expoIn(prog(t, CUE.slowUp[0], CUE.slowUp[1])));
  if (t < CUE.land) return lerp(1.25, 1, E.sineInOut(prog(t, CUE.slowUp[1], CUE.land)));
  return 1;
}
export const tau = integrateTable(rate, T0, T1);

export const TAU_TO = tau(CUE.takeoff);
export const TAU_LAND = tau(CUE.land);
export const T_AIR = TAU_LAND - TAU_TO;
export const X_TO = V * TAU_TO;              // bike reference x at takeoff
export const LIP_X = X_TO - 62;              // the top of the take-off face
export const LIP_H = 170;
export const SLOPE_TO = 0.55;                // tan(29°): a ~2.4 m peak above the takeoff
export const VY0 = V * SLOPE_TO;
export const G = (2 * VY0) / T_AIR;          // symmetric arc: lands at take-off height
export const H_TO = LIP_H + 77;              // reference height at takeoff (axle midpoint)
export const X_LAND = X_TO + V * T_AIR;
const LAND_SLOPE = 0.6;
const RAMP_AT_LAND = H_TO - WHEEL / Math.cos(Math.atan(LAND_SLOPE));
const CREST_X = X_LAND - 130;
const CREST_H = RAMP_AT_LAND + LAND_SLOPE * 130;
const FACE_LEN = 330;
const FACE_P = (SLOPE_TO * FACE_LEN) / LIP_H;
const ACCEL = 620;                           // cm/s² after landing: full gas

const bump = (x, c, w, h) => (Math.abs(x - c) < w / 2 ? h * Math.cos((Math.PI * (x - c)) / w) ** 2 : 0);
const softMin = (a, b, k) => {
  const hh = clamp(0.5 + (0.5 * (b - a)) / k);
  return lerp(b, a, hh) - k * hh * (1 - hh);
};

/** Terrain height (cm, up) along the track. */
export function ground(x) {
  let h = bump(x, 420, 280, 26) + bump(x, 760, 300, 30);
  if (x > LIP_X - FACE_LEN && x <= LIP_X) h = Math.max(h, LIP_H * Math.pow((x - (LIP_X - FACE_LEN)) / FACE_LEN, FACE_P));
  if (x > LIP_X && x < LIP_X + 70) h = Math.max(h, LIP_H * (1 - Math.pow((x - LIP_X) / 70, 0.55)));
  const back0 = CREST_X - 210;
  if (x > back0) {
    const rise = CREST_H * smooth(clamp((x - back0) / 210));
    const fall = CREST_H - LAND_SLOPE * (x - CREST_X);
    h = Math.max(h, Math.max(0, softMin(rise, fall, 45)));
  }
  const after = X_LAND + 900;
  h += bump(x, after, 320, 24) + bump(x, after + 520, 300, 22);
  return h;
}

/** What the wheels ride on before takeoff: the face, extended past the lip. */
function rideSurface(x) {
  if (x > LIP_X && x < LIP_X + 400) return LIP_H + SLOPE_TO * (x - LIP_X);
  return ground(x);
}

function xAt(ta) {
  if (ta <= TAU_LAND) return V * ta;
  const d = ta - TAU_LAND;
  return X_LAND + V * d + 0.5 * ACCEL * d * d;
}

/** Bike state at world time ta (seconds since 5.0 s on the world clock). */
export function bike(ta) {
  const x = xAt(ta);
  let h, pitch, air = false;
  if (ta < TAU_TO || ta >= TAU_LAND) {
    const surf = ta < TAU_TO ? rideSurface : ground;
    let c = 1;
    for (let k = 0; k < 2; k++) {
      const hr = surf(x - HALF_WB * c) + WHEEL, hf = surf(x + HALF_WB * c) + WHEEL;
      pitch = Math.atan2(hf - hr, 2 * HALF_WB);
      c = Math.cos(pitch);
      h = (hr + hf) / 2;
    }
  } else {
    air = true;
    const a = ta - TAU_TO;
    h = H_TO + VY0 * a - 0.5 * G * a * a;
    const q = a / T_AIR;
    // nose-up off the lip, level-ish at the top (with a little style), nose-down to match the landing
    pitch = lerp(Math.atan(SLOPE_TO), -Math.atan(LAND_SLOPE), smooth(q)) + 0.14 * Math.sin(Math.PI * q);
  }
  // suspension and rider: preload on the face, pop at the lip, absorb the landing
  const onFace = prog(x, LIP_X - FACE_LEN, LIP_X);
  let compress = 6 * onFace;
  let crouch = 0.15 + 0.5 * onFace;
  if (air) {
    const a = ta - TAU_TO;
    compress = -6 * clamp(a / 0.08) * (1 - clamp((a - 0.2) / 0.3));
    crouch = lerp(-0.25, -0.05, clamp(a / 0.4)) - 0.15 * clamp((a - T_AIR + 0.25) / 0.25);
  }
  if (ta >= TAU_LAND) {
    const d = ta - TAU_LAND;
    compress = 30 * spring(d, 2.1, 4.2);
    crouch = 0.2 + 0.85 * spring(d, 1.7, 3.6) + 0.15 * clamp(d / 0.4);
  }
  const lean = air ? 0.3 * Math.sin(Math.PI * clamp((ta - TAU_TO) / T_AIR)) : 0;
  const wheelAngle = x / WHEEL + (air ? 9 * (ta - TAU_TO) : ta > TAU_LAND ? 9 * T_AIR : 0);
  return { x, h, pitch, air, compress, crouch, lean, wheelAngle };
}

/** Throttle 0..1 for the engine sound: on the gas, chop off the lip, blip, full gas after landing. */
export function throttle(ta) {
  if (ta < TAU_TO - 0.05) return 0.9;
  if (ta < TAU_LAND) {
    const a = ta - TAU_TO;
    return 0.35 + 0.5 * Math.exp(-Math.pow((a - T_AIR * 0.55) / 0.08, 2));
  }
  return 1;
}
