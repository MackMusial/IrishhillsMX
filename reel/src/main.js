/* Boot: load the site's fonts, build the reel for the requested format, and
   either expose a render API (for tools/render.mjs) or run the preview.

   URL parameters
     ?format=wide|hero|vertical   output format (default wide)
     &render=1                    no UI; window.reel is driven by the renderer
     &t=7.0                       start time for the preview */
import { FPS, FRAMES, DURATION, FORMATS, CUE } from './config.js';
import { createReel, sceneAt } from './reel.js';
import { renderScore, wavBase64 } from './audio/score.js';

const q = new URLSearchParams(location.search);
const format = FORMATS[q.get('format')] ? q.get('format') : 'wide';
const renderMode = q.get('render') === '1';

const FONTS = [
  ['Big Shoulders Display', 'big-shoulders-display.woff2', '100 900'],
  ['Barlow', 'barlow-400.woff2', '400'],
  ['Barlow', 'barlow-500.woff2', '500'],
  ['Barlow', 'barlow-600.woff2', '600'],
  ['Barlow', 'barlow-700.woff2', '700'],
  ['Barlow Condensed', 'barlow-condensed-600.woff2', '600'],
  ['Barlow Condensed', 'barlow-condensed-700.woff2', '700'],
];

async function loadFonts() {
  // the site's own self-hosted files (../fonts), so the reel and the page match exactly
  await Promise.all(FONTS.map(async ([family, file, weight]) => {
    const ff = new FontFace(family, `url(../fonts/${file})`, { weight });
    document.fonts.add(await ff.load());
  }));
  await document.fonts.ready;
}

async function boot() {
  await loadFonts();
  const canvas = document.getElementById('reel');
  const reel = createReel(canvas, format, { render: renderMode });

  window.reel = {
    format, W: reel.W, H: reel.H, fps: FPS, frames: FRAMES, duration: DURATION,
    posterAt: reel.fmt.posterAt, loopStart: reel.fmt.loopStart || 0,
    renderFrame: (f, samples = 1) => reel.renderFrame(f, samples),
    drawAt: (t) => reel.drawAt(t),
    png: () => canvas.toDataURL('image/png').slice('data:image/png;base64,'.length),
    audio: async () => wavBase64(await renderScore()),
  };
  window.__reel = reel; // for debugging from devtools
  document.documentElement.dataset.ready = '1';
  if (!renderMode) preview(reel, canvas);
}

function preview(reel, canvas) {
  document.body.classList.add('is-preview');
  const ui = document.getElementById('ui');
  ui.hidden = false;
  const scrub = document.getElementById('scrub');
  const label = document.getElementById('time');
  const playBtn = document.getElementById('play');
  const blur = document.getElementById('blur');
  document.querySelectorAll('[data-format]').forEach((a) => {
    a.href = `?format=${a.dataset.format}`;
    if (a.dataset.format === format) a.setAttribute('aria-current', 'true');
  });
  scrub.max = String(DURATION * 1000);

  let t = parseFloat(q.get('t') || '0') || 0;
  let playing = !q.get('t');
  let last = performance.now();

  // optional sound: the same synthesised score the renderer muxes in, kept in sync with t
  const soundBox = document.getElementById('sound');
  let ac = null, buffer = null, src = null;
  async function syncSound() {
    if (src) { src.stop(); src = null; }
    if (!soundBox.checked || !playing) return;
    if (!buffer) {
      soundBox.disabled = true;
      const chans = await renderScore();
      ac = ac || new AudioContext({ sampleRate: 48000 });
      buffer = ac.createBuffer(2, chans[0].length, 48000);
      chans.forEach((d, c) => buffer.copyToChannel(d, c));
      soundBox.disabled = false;
    }
    await ac.resume();
    src = ac.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.connect(ac.destination);
    src.start(0, t % DURATION);
  }
  soundBox.addEventListener('change', syncSound);

  function show() {
    const f = Math.floor(t * FPS + 1e-6);
    if (blur.checked) reel.renderFrame(Math.round((t - (reel.fmt.loopStart || 0)) * FPS) % FRAMES, 4);
    else reel.drawAt(t);
    scrub.value = String(Math.round(t * 1000));
    label.textContent = `${t.toFixed(3)} s · frame ${f} · ${sceneAt(t)}`;
  }
  function tick(now) {
    if (playing) {
      t = (t + (now - last) / 1000) % DURATION;
      show();
    }
    last = now;
    requestAnimationFrame(tick);
  }
  playBtn.addEventListener('click', () => { playing = !playing; playBtn.textContent = playing ? 'Pause' : 'Play'; syncSound(); });
  scrub.addEventListener('input', () => { playing = false; playBtn.textContent = 'Play'; syncSound(); t = +scrub.value / 1000; show(); });
  blur.addEventListener('change', show);
  addEventListener('keydown', (e) => {
    if (e.key === ' ') { e.preventDefault(); playBtn.click(); }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      playing = false; playBtn.textContent = 'Play';
      const step = (e.shiftKey ? 10 : 1) / FPS * (e.key === 'ArrowRight' ? 1 : -1);
      t = (t + step + DURATION) % DURATION;
      show();
    }
  });
  // jump buttons for each cue in the sheet
  const jumps = document.getElementById('jumps');
  for (const [name, v] of Object.entries(CUE)) {
    const at = Array.isArray(v) ? v[0] : v;
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = name;
    b.addEventListener('click', () => { playing = false; playBtn.textContent = 'Play'; t = at; show(); });
    jumps.appendChild(b);
  }
  playBtn.textContent = playing ? 'Pause' : 'Play';
  show();
  requestAnimationFrame(tick);
}

boot().catch((err) => {
  console.error(err);
  document.documentElement.dataset.error = String(err && err.stack || err);
});
