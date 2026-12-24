/* Encode the deliverables from the lossless masters (run tools/render.mjs first).

     node tools/encode.mjs [--only wide,vertical,hero,sound]

   "sound" only swaps the soundtrack in the site's hero files and leaves the
   picture exactly as it is, so it takes seconds. "hero" includes it.

   reel/dist/
     irishhillsmx-reel-16x9.mp4          H.264 + AAC, high quality: uploads, portfolio
     irishhillsmx-reel-16x9-web.mp4      H.264, silent, under 4 MB (two-pass to a size)
     irishhillsmx-reel-16x9-web.webm     VP9, silent, under 4 MB (two-pass to a size)
     irishhillsmx-reel-9x16.mp4          H.264 + AAC, vertical cut for social
     irishhillsmx-reel-poster.jpg        16:9 poster (the end lockup)
     irishhillsmx-reel-9x16-cover.jpg    9:16 cover image
     irishhillsmx-reel-score.wav         the synthesised soundtrack, loudness-normalised
   video/  (the site, one level up)
     hero-reel.webm / hero-reel.mp4      4:3 hero cut with sound, under 4 MB
     hero-reel-720.webm / -720.mp4       lighter 960x720 30 fps version for phones
     hero-reel-poster.jpg / -960.jpg     first frame of the hero cut (the jump), desktop / phone

   Colour: the masters are RGB; every encode converts with the BT.709
   matrix and is tagged BT.709, so browsers show the site's hex colours. */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync, renameSync } from 'node:fs';
import { resolve } from 'node:path';
import ffmpegPath from 'ffmpeg-static';
import { FORMATS } from '../src/config.js';

const CACHE = resolve('.cache');
const DIST = resolve('dist');
const SITE_VIDEO = resolve('..', 'video');
const LIMIT = 4_000_000;            // "under 4 MB", in bytes
const TARGET = 3_700_000;           // aim a little under it
const DURATION = 15;
const only = (() => {
  const i = process.argv.indexOf('--only');
  return i > 0 ? process.argv[i + 1].split(',') : ['wide', 'vertical', 'hero'];
})();
mkdirSync(DIST, { recursive: true });
mkdirSync(SITE_VIDEO, { recursive: true });

function ff(args, { quiet = true } = {}) {
  const r = spawnSync(ffmpegPath, ['-y', '-hide_banner', ...(quiet ? ['-loglevel', 'error'] : []), ...args], { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error(`ffmpeg failed:\n${args.join(' ')}\n${r.stderr}`);
  return r.stderr;
}
const mb = (f) => (statSync(f).size / 1e6).toFixed(2) + ' MB';
const COLOR = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'];
const toYUV = (extra = '') => `${extra}${extra ? ',' : ''}scale=out_color_matrix=bt709:out_range=tv:flags=bicubic+accurate_rnd+full_chroma_int,format=yuv420p`;

/* ---------- audio: loudness-normalise once (-14 LUFS, -1.5 dBTP, the social norm) ---------- */
const scoreIn = resolve(CACHE, 'score.wav');
const scoreOut = resolve(DIST, 'irishhillsmx-reel-score.wav');
let haveAudio = existsSync(scoreIn);
if (haveAudio) {
  const log = ff(['-i', scoreIn, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], { quiet: false });
  const m = JSON.parse(log.slice(log.lastIndexOf('{'), log.lastIndexOf('}') + 1));
  ff(['-i', scoreIn, '-af', `loudnorm=I=-14:TP=-1.5:LRA=11:linear=true:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}`, '-ar', '48000', '-c:a', 'pcm_s16le', scoreOut]);
  console.log(`score: ${m.input_i} LUFS -> -14 LUFS  ${scoreOut}`);
}

/* ---------- encoders ---------- */
function h264Quality(src, out, { crf = 15, audio = false, vf = '' } = {}) {
  ff(['-i', src, ...(audio && haveAudio ? ['-i', scoreOut] : []),
    '-map', '0:v', ...(audio && haveAudio ? ['-map', '1:a', '-c:a', 'aac', '-b:a', '192k', '-shortest'] : ['-an']),
    '-vf', toYUV(vf), '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', String(crf),
    '-profile:v', 'high', '-level', '4.2', '-g', '120', ...COLOR, '-movflags', '+faststart', out]);
  console.log(`  ${out}  ${mb(out)}`);
}

/** Two-pass to a file size; retries a little lower if the container overhead pushes it over. */
function toSize(src, out, codec, { vf = '', fps = 60, budget = TARGET } = {}) {
  let kbps = Math.floor((budget * 8) / DURATION / 1000);
  const log = resolve(CACHE, `pass-${codec}-${out.split(/[\\/]/).pop()}`);
  for (let attempt = 0; attempt < 4; attempt++) {
    const common = ['-i', src, '-an', '-vf', toYUV(vf), '-r', String(fps), ...COLOR, '-passlogfile', log];
    const v = codec === 'vp9'
      ? ['-c:v', 'libvpx-vp9', '-b:v', `${kbps}k`, '-minrate', `${Math.round(kbps * 0.4)}k`, '-maxrate', `${Math.round(kbps * 1.6)}k`,
         '-row-mt', '1', '-tile-columns', '2', '-auto-alt-ref', '1', '-lag-in-frames', '25', '-g', '240', '-deadline', 'good']
      : ['-c:v', 'libx264', '-b:v', `${kbps}k`, '-maxrate', `${Math.round(kbps * 1.8)}k`, '-bufsize', `${kbps * 3}k`,
         '-preset', 'veryslow', '-tune', 'animation', '-profile:v', 'high', '-level', '4.2', '-g', '240'];
    const nul = process.platform === 'win32' ? 'NUL' : '/dev/null';
    ff([...common, ...v, ...(codec === 'vp9' ? ['-cpu-used', '4'] : []), '-pass', '1', '-f', codec === 'vp9' ? 'webm' : 'mp4', nul]);
    ff([...common, ...v, ...(codec === 'vp9' ? ['-cpu-used', '1'] : ['-movflags', '+faststart']), '-pass', '2', out]);
    const size = statSync(out).size;
    if (size < LIMIT) { console.log(`  ${out}  ${mb(out)}  (${kbps} kb/s)`); return; }
    kbps = Math.floor(kbps * (budget / size) * 0.97);
  }
  throw new Error(`${out} would not fit under ${LIMIT} bytes`);
}

/** The site's hero files get the soundtrack without touching the picture. The hero cut starts
    at the jump (FORMATS.hero.loopStart), so the score is turned round to start there too. It
    sits 2 dB under the social cuts: on a web page it comes in at full level on one tap. */
function addSound(file, kbps) {
  const start = FORMATS.hero.loopStart;
  const temp = file.replace(/(\.\w+)$/, '.sound$1');
  ff(['-i', file, '-i', scoreOut,
    '-filter_complex', `[1:a]asplit[p][q];[p]atrim=${start}:${DURATION},asetpts=PTS-STARTPTS[b];[q]atrim=0:${start},asetpts=PTS-STARTPTS[a];[b][a]concat=n=2:v=0:a=1,volume=-2dB[s]`,
    '-map', '0:v', '-map', '[s]', '-c:v', 'copy', ...(file.endsWith('.webm') ? ['-c:a', 'libopus'] : ['-c:a', 'aac', '-movflags', '+faststart']), '-b:a', `${kbps}k`, temp]);
  if (statSync(temp).size >= LIMIT) throw new Error(`${file} is over ${LIMIT} bytes with sound`);
  renameSync(temp, file);
  console.log(`  ${file}  ${mb(file)}  (sound: ${kbps} kb/s)`);
}

/** Share images stay at high quality (q3, 4:4:4); the site's posters are tuned for LCP (4:2:0, ~60-140 KB). */
function jpeg(png, out, { width = 0, q = 3, chroma = 'yuvj444p' } = {}) {
  ff(['-i', png, ...(width ? ['-vf', `scale=${width}:-2:flags=lanczos`] : []), '-q:v', String(q), '-pix_fmt', chroma, out]);
  console.log(`  ${out}  ${(statSync(out).size / 1024).toFixed(0)} KB`);
}

/* ---------- deliverables ---------- */
if (only.includes('wide')) {
  const src = resolve(CACHE, 'wide.mkv');
  console.log('16:9');
  h264Quality(src, resolve(DIST, 'irishhillsmx-reel-16x9.mp4'), { crf: 14, audio: true });
  toSize(src, resolve(DIST, 'irishhillsmx-reel-16x9-web.mp4'), 'h264');
  toSize(src, resolve(DIST, 'irishhillsmx-reel-16x9-web.webm'), 'vp9');
  jpeg(resolve(CACHE, 'wide-poster.png'), resolve(DIST, 'irishhillsmx-reel-poster.jpg'));
}
if (only.includes('vertical')) {
  const src = resolve(CACHE, 'vertical.mkv');
  console.log('9:16');
  h264Quality(src, resolve(DIST, 'irishhillsmx-reel-9x16.mp4'), { crf: 16, audio: true });
  jpeg(resolve(CACHE, 'vertical-poster.png'), resolve(DIST, 'irishhillsmx-reel-9x16-cover.jpg'));
}
if (only.includes('hero')) {
  const src = resolve(CACHE, 'hero.mkv');
  console.log('4:3 hero (site)');
  toSize(src, resolve(SITE_VIDEO, 'hero-reel.webm'), 'vp9');
  toSize(src, resolve(SITE_VIDEO, 'hero-reel.mp4'), 'h264');
  // phones: half the pixels, 30 fps (pairs of frames blended, so motion stays smooth)
  const small = 'tmix=frames=2,fps=30,scale=960:720:flags=lanczos';
  toSize(src, resolve(SITE_VIDEO, 'hero-reel-720.webm'), 'vp9', { vf: small, fps: 30, budget: 1_400_000 });
  toSize(src, resolve(SITE_VIDEO, 'hero-reel-720.mp4'), 'h264', { vf: small, fps: 30, budget: 1_500_000 });
  jpeg(resolve(CACHE, 'hero-poster.png'), resolve(SITE_VIDEO, 'hero-reel-poster.jpg'), { q: 4, chroma: 'yuvj420p' });
  jpeg(resolve(CACHE, 'hero-poster.png'), resolve(SITE_VIDEO, 'hero-reel-poster-960.jpg'), { width: 960, q: 5, chroma: 'yuvj420p' });
}
if (only.includes('hero') || only.includes('sound')) {
  if (!haveAudio) throw new Error('no soundtrack: run "npm run render:wide" first');
  console.log('soundtrack in the hero files');
  addSound(resolve(SITE_VIDEO, 'hero-reel.webm'), 96);
  addSound(resolve(SITE_VIDEO, 'hero-reel.mp4'), 128);
  addSound(resolve(SITE_VIDEO, 'hero-reel-720.webm'), 72);
  addSound(resolve(SITE_VIDEO, 'hero-reel-720.mp4'), 96);
}
