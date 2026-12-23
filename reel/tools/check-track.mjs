/* Check the reel's track against the owners' layout image.

     node tools/check-track.mjs [--format wide] [--t 3.5] [--out .cache/track-overlay.png]

   Renders the fully drawn track from the reel (stroke only), maps that frame
   back into the layout image's pixel space with the inverse of the scene's
   camera, and lays it over assets/track-layout-source.png at 50% opacity.
   Below the full overlay: 3x crops of the two tightest hairpins. Also tests
   every point of the lap against the image: each should land on the red line. */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { startServer } from './serve.mjs';
import { launch, openReel } from './browser.mjs';

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const format = arg('format', 'wide');
const t = +arg('t', 3.5);
const out = resolve(arg('out', '.cache/track-overlay.png'));

const server = await startServer();
const browser = await launch();
try {
  const page = await openReel(browser, server.url, format);
  const res = await page.evaluate(async (t) => {
    const r = window.__reel;
    const { TRACK } = await import('./src/data/track.js');
    const img = new Image();
    img.src = './assets/track-layout-source.png';
    await img.decode();
    const IW = img.width, IH = img.height;

    // the fully drawn track, alone, as the reel renders it
    r.track.draw(t, { still: true });
    const cam = r.track.camera(t);
    const frame = document.getElementById('reel');

    // 1. full overlay in the image's pixel space: image + reel frame at 50%
    const ov = document.createElement('canvas');
    ov.width = IW; ov.height = IH;
    const g = ov.getContext('2d');
    g.drawImage(img, 0, 0);
    g.globalAlpha = 0.5;
    // frame px f = anchor + (p - focus) * z  ->  p = f / z + focus - anchor / z
    g.setTransform(1 / cam.z, 0, 0, 1 / cam.z, cam.focus[0] - cam.anchor[0] / cam.z, cam.focus[1] - cam.anchor[1] / cam.z);
    g.drawImage(frame, 0, 0);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;

    // 2. sheet: overlay on top, two 3x crops below (top-left hairpin, infield hairpin)
    const crops = [[245, 207, 110, 110], [622, 300, 110, 110]].map(([x, y, w, h]) => ({ x, y, w, h }));
    const cw = Math.floor(IW / 2), ch = cw;
    const sheet = document.createElement('canvas');
    sheet.width = IW; sheet.height = IH + ch + 8;
    const s = sheet.getContext('2d');
    s.fillStyle = '#777'; s.fillRect(0, 0, sheet.width, sheet.height);
    s.drawImage(ov, 0, 0);
    s.imageSmoothingEnabled = false;
    crops.forEach((c, i) => {
      s.drawImage(ov, c.x, c.y, c.w, c.h, i * (cw + 8), IH + 8, cw - 4, ch);
      s.strokeStyle = '#f0773a'; s.lineWidth = 3;
      s.strokeRect(c.x, c.y, c.w, c.h);
    });

    // 3. every point of the lap should land on the image's red line
    const ic = document.createElement('canvas');
    ic.width = IW; ic.height = IH;
    const ig = ic.getContext('2d');
    ig.drawImage(img, 0, 0);
    const data = ig.getImageData(0, 0, IW, IH).data;
    let onBand = 0;
    for (const [x, y] of TRACK.points) {
      const i = (Math.round(y) * IW + Math.round(x)) * 4;
      const [R, G, B] = [data[i], data[i + 1], data[i + 2]];
      if (R > 120 && R > G + 60 && R > B + 60) onBand++;   // red (#e82b2b), and its soft edge
    }
    return { png: sheet.toDataURL('image/png').split(',')[1], points: TRACK.points.length, onBand, z: cam.z };
  }, t);
  writeFileSync(out, Buffer.from(res.png, 'base64'));
  console.log(`${res.onBand}/${res.points} lap points land on the image's red line · camera zoom ${res.z.toFixed(3)} · ${out}`);
} finally {
  await browser.close();
  await server.close();
}
