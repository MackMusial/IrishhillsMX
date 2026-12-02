/* =====================================================================
   The compositor: builds every scene for one output format and decides
   which scene (or which transition) draws at time t.

   Rendering model
   - drawAt(t) is a pure function of t: no state carries between frames.
   - renderFrame(f, samples) adds motion blur by temporal supersampling:
     it renders `samples` sub-frames across a 180° shutter (half a frame,
     forward from the frame's time) and averages them. Forward-only so a
     shutter never straddles a cut, which all sit on frame boundaries.
   - Each format gets its own layout (safe area, unit size) and every scene
     composes itself for that frame shape.
   ===================================================================== */
import { DURATION, FORMATS, FPS, SCENES, CUE } from './config.js';
import { wrap } from './engine/math.js';
import { layer } from './engine/draw.js';
import { lockupLayout } from './scenes/lockup.js';
import { createHook } from './scenes/hook.js';
import { createTrack } from './scenes/track.js';
import { createSpeed } from './scenes/speed.js';
import { createMontage } from './scenes/montage.js';
import { createResolve } from './scenes/resolve.js';

export function layout(W, H) {
  const portrait = H > W;
  const u = Math.min(W, H) / 1080;
  // Portrait keeps key content clear of social app UI (top bar, captions, buttons).
  const safe = portrait
    ? { x: W * 0.07, y: H * 0.14, w: W * 0.86, h: H * 0.62 }
    : { x: W * 0.07, y: H * 0.09, w: W * 0.86, h: H * 0.82 };
  return {
    W, H, u, portrait, aspect: W / H, cx: W / 2, cy: H / 2, safe,
    safeCy: safe.y + safe.h / 2, diag: Math.hypot(W, H),
  };
}

export function sceneAt(t) {
  t = wrap(t, DURATION);
  for (const [name, [a, b]] of Object.entries(SCENES)) if (t >= a && t < b) return name;
  return 'resolve';
}

export function createReel(canvas, formatName = 'wide', { render = false } = {}) {
  const fmt = FORMATS[formatName];
  const W = fmt.w, H = fmt.h;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: render });
  const L = layout(W, H);

  const LK = lockupLayout(ctx, L);
  const hook = createHook(ctx, L, LK);
  const track = createTrack(ctx, L);
  const speed = createSpeed(ctx, L);
  const layerA = layer(W, H), layerB = layer(W, H);
  const footage = createSpeed(layerA.ctx, L);          // the hang-time shot, for the masked type
  const montage = createMontage(ctx, L, { layerA, layerB, footage });
  const resolve = createResolve(ctx, L, LK, montage, hook);
  const particles = (t) => resolve.drawParticles(t);

  function drawAt(t) {
    t = wrap(t, DURATION);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    if (t < CUE.iris[1]) hook.draw(t, { inside: () => track.draw(t) });
    else if (t < SCENES.speed[0]) track.draw(t);
    else if (t < SCENES.montage[0]) speed.draw(t);
    else if (t < SCENES.resolve[0]) montage.draw(t, { particles });
    else resolve.draw(t);
  }

  const loopStart = fmt.loopStart || 0;
  const timeOf = (f) => wrap(f / FPS + loopStart, DURATION);
  let acc = null, img = null;

  /** Render frame f (0..FRAMES-1) with `samples` motion-blur sub-frames. */
  function renderFrame(f, samples = 1, shutter = 0.5) {
    const t0 = timeOf(f);
    if (samples <= 1) { drawAt(t0); return; }
    const n = W * H * 4;
    if (!acc) { acc = new Uint16Array(n); img = ctx.createImageData(W, H); }
    acc.fill(0);
    for (let i = 0; i < samples; i++) {
      drawAt(t0 + (i / samples) * (shutter / FPS));
      const d = ctx.getImageData(0, 0, W, H).data;
      for (let j = 0; j < n; j += 4) {
        acc[j] += d[j];
        acc[j + 1] += d[j + 1];
        acc[j + 2] += d[j + 2];
      }
    }
    const out = img.data, half = samples >> 1;
    for (let j = 0; j < n; j += 4) {
      out[j] = (acc[j] + half) / samples;
      out[j + 1] = (acc[j + 1] + half) / samples;
      out[j + 2] = (acc[j + 2] + half) / samples;
      out[j + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }

  return { W, H, format: formatName, fmt, ctx, drawAt, renderFrame, timeOf, speed, footage, layerA, track, L };
}
