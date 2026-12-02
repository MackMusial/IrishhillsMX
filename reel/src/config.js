/* =====================================================================
   IrishHillsMX reel: configuration
   ---------------------------------------------------------------------
   One place for timing, colours, type and output formats.

   The visuals (src/scenes/*) and the soundtrack (src/audio/score.js) both
   read the CUE table below, so every cut and every hit land together by
   construction instead of by hand-syncing in an editor.

   Tempo: 120 BPM, so one beat is 0.5 s = 30 frames at 60 fps. Every scene
   boundary in the storyboard (2, 5, 9, 12 s) is a whole number of beats,
   and the montage cuts on every beat.
   ===================================================================== */

export const FPS = 60;
export const DURATION = 15;            // seconds; the reel loops seamlessly 15 -> 0
export const FRAMES = FPS * DURATION;  // 900
export const BPM = 120;
export const BEAT = 60 / BPM;          // 0.5 s

/* Output formats. Layout code adapts to the frame's shape (see layout() in
   src/reel.js), so each format is a re-composition, not a crop.
   - wide:     the master and the 16:9 web versions.
   - hero:     the site's hero slot is ~1.2–1.35 wide on desktop, so it gets a
               4:3 cut. Its loop is rotated to start at the jump apex, which is
               also its poster: the page shows that frame, then the video picks
               up from exactly that frame.
   - vertical: 9:16 for social, key content kept clear of app UI at the
               top and bottom. */
export const FORMATS = {
  wide:     { w: 1920, h: 1080, label: '16:9 master', posterAt: 14.4 },
  hero:     { w: 1440, h: 1080, label: '4:3 site hero', posterAt: 6.95, loopStart: 6.95 },
  vertical: { w: 1080, h: 1920, label: '9:16 social', posterAt: 14.4 },
};

/* The site's palette (css/styles.css :root). Two spot inks, black and paper,
   and nothing else: no gradients, no tint ramps (DESIGN.md, Two Spot Inks Rule).
   Tone comes from halftone dots, the way a screenprint would do it. */
export const C = {
  paper: '#ece3cf',
  paperDeep: '#e1d5ba',
  ink: '#1b1915',
  inkSoft: '#4a4337',
  orange: '#e0612a',      // spot ink fill
  orangeText: '#a8400e',  // orange text on paper
  orangeLit: '#f0773a',   // orange text on ink or green
  green: '#233f2a',
  greenDeep: '#1a3020',
  onGreenSoft: '#c6d0b8',
  onInkSoft: '#c9bfa9',
};

/* The site's self-hosted fonts (loaded from ../fonts by src/main.js). */
export const FONT = {
  display: '"Big Shoulders Display", "Barlow Condensed", sans-serif', // 900 for display
  label: '"Barlow Condensed", sans-serif',                            // 600/700 labels
  text: '"Barlow", sans-serif',
};

/* One light for the whole reel: a low sun at the upper left. Rim lights sit
   on upper-left edges, cast shadows and shading fall to the lower right,
   the card flip darkens as it turns away from it. Unit vector, y down. */
export const LIGHT = { x: -0.62, y: -0.78 };

/* Scene windows [start, end) in seconds. */
export const SCENES = {
  hook: [0, 2],
  track: [2, 5],
  speed: [5, 9],
  montage: [9, 12],
  resolve: [12, 15],
};

/* Cue sheet, in seconds. Read by the scenes and by the score. */
export const CUE = {
  // 0–2 s  Hook: three slams, the words lock into one name, the ring draws.
  slamIrish: 0.0,
  slamHills: 0.5,
  slamMX: 1.0,
  snap: [1.25, 1.5],
  ring: [1.45, 1.75],
  iris: [1.85, 2.1],           // push through the ring into the map

  // 2–5 s  Track: the racing line self-draws, then the camera pushes along it.
  draw: [1.9, 3.45],           // starts inside the ring, so the pen is already moving as it opens
  pulse: [3.42, 3.8],          // payoff when the lap closes: a pulse runs once around the stroke
  labels: [2.2, 3.7],
  push: [3.55, 5.0],

  // 5–9 s  Speed: ride, jump, slow-mo hang time, snap back, land, roost.
  speedIn: 5.0,
  takeoff: 5.9,
  slowDown: [6.25, 6.5],       // time ramps down to 0.1x
  apex: 6.95,
  slowUp: [7.4, 7.6],          // ...and snaps back past 1x
  land: 8.0,                   // on the downbeat of bar 5
  roostWall: [8.55, 9.0],

  // 9–12 s Montage: one technique per beat.
  morph: 9.0,
  mask: 9.5,
  flip: 10.0,
  wipe: 10.5,
  grid: 11.0,
  dissolve: 11.5,

  // 12–15 s Resolve: particles become the lockup, then hold and loop.
  converge: [12.0, 12.95],
  stamp: 13.0,
  ringEnd: [13.0, 13.42],
  tagline: 13.15,
  url: 13.45,
  hold: [13.85, 14.72],
  preroll: 14.72,              // the first slam starts falling here, across the loop point
};

export const COPY = {
  words: ['Irish', 'Hills', 'MX'],   // three slams; they lock into "IrishHillsMX"
  tagline: 'See you at the gate.',   // the Contact section's headline on the site
  url: 'IrishHillsMX.com',           // the name stays exact, even in the URL
  mapLabel: 'Track map',
  address: '14758 Sharon Hollow Rd · Manchester, MI',
  cardFront: 'Main track',
  cardBack: 'Kids track',
  grid: [
    'Ride', 'Kids track', 'Roost', 'Members',
    'Send it', 'Guests', 'Full gas', 'Private track',
    'Braap', 'Manchester MI', 'Holeshot', 'Sharon Hollow Rd',
  ],
};
