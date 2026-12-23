/* The IrishHillsMX main track: Mack's lap (woods section included), traced over satellite
   imagery dated March 21, 2021.

   Source: assets/irish-hills-mx-track-points.json, 700 points in race order,
   a closed path. It is the ONLY source of track geometry in the reel, used
   exactly as given: no smoothing, resampling, simplifying or re-tracing.

   One change only: a uniform scale (the same factor on x and y, no rotation)
   from the file's units (the SVG's 1023-wide viewBox) into the pixel space of
   the layout image the owners shared, which is that same lap rendered 1308 px
   wide. World units across the reel are therefore that image's pixels, and a
   frame of the map can be laid over the image to check it lines up.

   The lap length isn't shown in the reel: the owners haven't confirmed it. */
import SRC from '../../assets/irish-hills-mx-track-points.json' with { type: 'json' };

const SCALE = 1308 / 1023;

export const TRACK = {
  source: 'assets/irish-hills-mx-track-points.json',
  scale: SCALE,
  pxPer100ft: SRC.units_per_100ft * SCALE,
  points: SRC.points.map(([x, y]) => [x * SCALE, y * SCALE]),
};
