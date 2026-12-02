/* Contact sheet of chosen moments, for checking frames quickly.

     node tools/snap.mjs --format wide --times 0,0.5,1,2.5 [--cols 4] [--w 480]
                         [--samples 1] [--out .cache/sheet.png]
     node tools/snap.mjs --format hero --times 6.95 --w 1440 --cols 1   (full-size still) */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { startServer } from './serve.mjs';
import { launch, openReel } from './browser.mjs';

const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : def;
};
const format = arg('format', 'wide');
const times = arg('times', '0,0.25,0.5,1,1.4,1.9,2.6,3.6,4.6,5.4,6.95,8.05,9.2,9.7,10.25,10.65,11.2,11.7,12.5,14.4').split(',').map(Number);
const cols = +arg('cols', 4);
const w = +arg('w', 480);
const samples = +arg('samples', 1);
const out = resolve(arg('out', `.cache/sheet-${format}.png`));

const server = await startServer();
const browser = await launch();
try {
  const page = await openReel(browser, server.url, format);
  const b64 = await page.evaluate(({ times, cols, w, samples }) => {
    const r = window.reel;
    const src = document.getElementById('reel');
    const h = Math.round((w * r.H) / r.W);
    const rows = Math.ceil(times.length / cols);
    const sheet = document.createElement('canvas');
    sheet.width = cols * w + (cols - 1) * 6;
    sheet.height = rows * (h + 22);
    const g = sheet.getContext('2d');
    g.fillStyle = '#777';
    g.fillRect(0, 0, sheet.width, sheet.height);
    times.forEach((t, i) => {
      if (samples > 1) r.renderFrame(Math.round((t - r.loopStart) * r.fps + r.frames) % r.frames, samples);
      else r.drawAt(t);
      const x = (i % cols) * (w + 6), y = Math.floor(i / cols) * (h + 22);
      g.drawImage(src, x, y, w, h);
      g.fillStyle = '#000';
      g.font = '600 15px system-ui';
      g.fillText(`${t.toFixed(2)} s`, x + 4, y + h + 16);
    });
    return sheet.toDataURL('image/png').split(',')[1];
  }, { times, cols, w, samples });
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, Buffer.from(b64, 'base64'));
  console.log(out);
} finally {
  await browser.close();
  await server.close();
}
