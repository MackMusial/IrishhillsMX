/* Render the reel to lossless masters.

     node tools/render.mjs [--format wide,hero,vertical] [--samples 8] [--workers 3] [--no-audio]

   For each format, several headless Chrome workers render frames in
   parallel (every frame is a pure function of time, so order doesn't
   matter). Frames come back as PNGs and are written in order into ffmpeg,
   which stores a lossless RGB H.264 master in .cache/<format>.mkv. The
   poster frame is saved as .cache/<format>-poster.png, and the synthesised
   score as .cache/score.wav. Then run tools/encode.mjs for the deliverables.

   Motion blur: 8 sub-frames per frame across a 180° shutter, 16 in the
   handful of moments with very fast motion (slams, the push through the
   ring, the roost hitting the lens, the zoom through the O). */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import os from 'node:os';
import ffmpegPath from 'ffmpeg-static';
import puppeteer from 'puppeteer-core';
import { startServer } from './serve.mjs';
import { chromePath, openReel } from './browser.mjs';
import { FORMATS, FRAMES, FPS, DURATION } from '../src/config.js';

const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : def;
};
const formats = arg('format', 'wide,hero,vertical').split(',');
const baseSamples = +arg('samples', 8);
const workers = +arg('workers', Math.max(1, Math.min(4, os.cpus().length - 2)));
const CACHE = resolve('.cache');
mkdirSync(CACHE, { recursive: true });

const FAST = [[14.7, 15], [0, 0.12], [0.33, 0.52], [0.83, 1.02], [1.85, 2.12], [4.7, 5.0], [8.5, 9.22], [9.78, 10.02], [11.5, 11.75]];
const samplesFor = (t) => (FAST.some(([a, b]) => t >= a && t < b) ? baseSamples * 2 : baseSamples);

function ffmpegMaster(out) {
  const ff = spawn(ffmpegPath, [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
    '-c:v', 'libx264rgb', '-preset', 'veryfast', '-crf', '0', '-pix_fmt', 'rgb24', out,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((ok, fail) => ff.on('close', (c) => (c === 0 ? ok() : fail(new Error(`ffmpeg exited ${c}`)))));
  return { ff, done };
}

async function renderFormat(server, name) {
  const fmt = FORMATS[name];
  const browsers = [];
  const pages = [];
  for (let i = 0; i < workers; i++) {
    const b = await puppeteer.launch({ executablePath: chromePath(), headless: true, protocolTimeout: 600000, args: ['--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
    browsers.push(b);
    pages.push(await openReel(b, server.url, name));
  }
  const out = resolve(CACHE, `${name}.mkv`);
  const { ff, done } = ffmpegMaster(out);
  const posterFrame = Math.round(((fmt.posterAt - (fmt.loopStart || 0) + DURATION) % DURATION) * FPS) % FRAMES;
  const ready = new Map();
  let next = 0, written = 0;
  const t0 = Date.now();

  async function flush() {
    while (ready.has(written)) {
      const buf = ready.get(written);
      ready.delete(written);
      if (written === posterFrame) writeFileSync(resolve(CACHE, `${name}-poster.png`), buf);
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      written++;
      if (written % 60 === 0) {
        const s = (Date.now() - t0) / 1000;
        process.stdout.write(`\r  ${name}: ${written}/${FRAMES} frames · ${s.toFixed(0)} s · ~${((FRAMES - written) * s / written).toFixed(0)} s left   `);
      }
    }
  }
  let flushing = Promise.resolve();
  await Promise.all(pages.map(async (page) => {
    while (next < FRAMES) {
      const f = next++;
      const t = ((f / FPS) + (fmt.loopStart || 0)) % DURATION;
      const b64 = await page.evaluate((f, s) => { window.reel.renderFrame(f, s); return window.reel.png(); }, f, samplesFor(t));
      ready.set(f, Buffer.from(b64, 'base64'));
      flushing = flushing.then(flush);
      await flushing;
    }
  }));
  await flushing;
  ff.stdin.end();
  await done;
  process.stdout.write(`\r  ${name}: ${FRAMES} frames in ${((Date.now() - t0) / 1000).toFixed(0)} s -> ${out}\n`);

  if (name === formats[0] && !process.argv.includes('--no-audio')) {
    const wav = await pages[0].evaluate(() => window.reel.audio());
    writeFileSync(resolve(CACHE, 'score.wav'), Buffer.from(wav, 'base64'));
    console.log(`  score -> ${resolve(CACHE, 'score.wav')}`);
  }
  await Promise.all(browsers.map((b) => b.close()));
}

const server = await startServer();
try {
  console.log(`Rendering ${formats.join(', ')} · ${workers} workers · ${baseSamples}/${baseSamples * 2} motion-blur samples`);
  for (const name of formats) {
    if (!FORMATS[name]) throw new Error(`unknown format ${name}`);
    await renderFormat(server, name);
  }
} finally {
  await server.close();
}
