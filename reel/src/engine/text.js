/* Turn drawn shapes (usually type) into point clouds.

   Used to break the type grid into particles and to give every particle a
   home inside the final lockup. The draw callback paints classes with
   different red values (rgb(1,0,0), rgb(2,0,0) ...) so one pass can tell
   "IrishHills" points from "MX" points. Points sit on a regular grid: when
   the dots later grow ("dot gain") a regular grid closes up evenly into
   solid letters, like ink spreading on uncoated paper. */
import { layer } from './draw.js';

export function samplePoints(w, h, draw, step) {
  const { ctx } = layer(w, h);
  draw(ctx);
  const data = ctx.getImageData(0, 0, w, h).data;
  const pts = [];
  const off = step / 2;
  for (let y = off; y < h; y += step) {
    for (let x = off; x < w; x += step) {
      const i = ((y | 0) * w + (x | 0)) * 4;
      if (data[i + 3] > 127) pts.push({ x, y, cls: data[i] });
    }
  }
  return pts;
}
