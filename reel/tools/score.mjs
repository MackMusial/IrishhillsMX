/* Render only the soundtrack, in Node, in a few seconds: no browser, no frames.

     node tools/score.mjs [--no-bikes] [--out .cache/score.wav]

   Then `node tools/encode.mjs --only sound` puts it in the site's videos. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { renderScore, wavBase64 } from '../src/audio/score.js';

const i = process.argv.indexOf('--out');
const out = resolve(i > 0 ? process.argv[i + 1] : '.cache/score.wav');
const load = async (name) => { const b = readFileSync(new URL(`../assets/audio/${name}.wav`, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, Buffer.from(wavBase64(await renderScore({ load, bikes: !process.argv.includes('--no-bikes') })), 'base64'));
console.log(`score -> ${out}`);
