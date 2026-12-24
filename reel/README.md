# IrishHillsMX reel

A 15-second motion graphics reel for IrishHillsMX, built entirely in code: Canvas 2D for drawing, GSAP for easing and choreography, headless Chrome to render every frame, and ffmpeg to encode. The soundtrack's beat is made in code too, and the bikes in it are real recordings.

It ships in three cuts. Each one is laid out for its own frame shape, not cropped from another:

| Cut | Size | Use |
|---|---|---|
| 16:9 | 1920×1080, 60 fps | master, portfolio, YouTube or Vimeo |
| 4:3 | 1440×1080, 60 fps | the hero slot on irishhillsmx.com |
| 9:16 | 1080×1920, 60 fps | Reels, TikTok, Shorts |

## Quick start

```sh
cd reel
npm install              # gsap, puppeteer-core (uses your installed Chrome), ffmpeg-static
npm run preview          # opens http://127.0.0.1:4173/reel/ with a scrubber, cue jumps and sound
npm run render           # all three cuts -> lossless masters in .cache/ (about 1 min per cut)
npm run encode           # deliverables -> dist/ and ../video/ (VP9 two-pass is the slow part)
```

The preview needs a local server, not `file://`, because the reel loads the site's own fonts from `../fonts/`. In the preview: Space plays and pauses, ←/→ steps one frame, Shift+←/→ steps 10 frames. The cue buttons jump to each moment on the cue sheet. The "motion blur" box shows the final render's look but plays slowly.

Set `CHROME_PATH` if Chrome isn't in a standard location. Any Chromium-based browser works.

## Outputs

| File | What |
|---|---|
| `dist/irishhillsmx-reel-16x9.mp4` | H.264 + AAC, high quality (CRF 14). Upload this one; platforms re-encode. |
| `dist/irishhillsmx-reel-16x9-web.mp4` / `.webm` | H.264 / VP9, silent, under 4 MB, for embedding |
| `dist/irishhillsmx-reel-9x16.mp4` | the vertical cut with sound, for social |
| `dist/irishhillsmx-reel-poster.jpg` | 16:9 poster (the end lockup) |
| `dist/irishhillsmx-reel-9x16-cover.jpg` | 9:16 cover image |
| `dist/irishhillsmx-reel-score.wav` | the soundtrack, normalized to −14 LUFS |
| `../video/hero-reel.webm` / `.mp4` | the site's hero cut with sound (the page starts it muted), under 4 MB |
| `../video/hero-reel-720.webm` / `.mp4` | lighter 960×720, 30 fps version for phones |
| `../video/hero-reel-poster.jpg` / `-960.jpg` | the hero poster (desktop and phone sizes), which is also the hero cut's first frame |

Every encode converts with the BT.709 matrix and is tagged BT.709, so browsers show the site's exact hex colors.

## How it's built

### Every frame is a pure function of time

`drawAt(t)` draws the frame at time `t` and keeps no state between frames. There's no `Math.random()`: randomness comes from seeded hashes. There are no simulation loops either: dirt particles are ballistic with air drag, solved in closed form ([src/engine/particles.js](src/engine/particles.js)). Because of that:

- the renderer can split the frames across five Chrome workers in any order;
- **motion blur** is real temporal supersampling. Each frame averages 8 sub-frames (16 in the fastest moments) across a 180° shutter. The shutter runs forward from the frame time, so it never straddles a cut ([src/reel.js](src/reel.js));
- the **speed ramp** is exact. The jump runs on a remapped world clock, `tau(t) = ∫ rate dt`, tabulated once ([src/scenes/speed-physics.js](src/scenes/speed-physics.js)). Gravity and launch speed are solved backwards from the edit, so the landing hits the downbeat at 8.0 s.

### One cue sheet for picture and sound

[src/config.js](src/config.js) holds the tempo (120 BPM, so every scene boundary is a whole number of beats) and every cue time. The scenes and the score both read it. The bikes are cut in like an editor would do it: up the ramp with the throttle closing as the wheels leave, silence in the air, off the landing, and a wind-up that cuts out in the same instant the last stamp hits. To retime a moment, change it in one place.

### The brand rules carry over from the site

Colors, fonts and motion all come from the site's design system ([DESIGN.md](../DESIGN.md)):

- **Two spot inks and nothing else:** paper, ink black, mud orange, forest green. Tone comes from halftone dots instead of gradients.
- **The site's fonts,** loaded from `../fonts/`.
- **The site's easing:** `cubic-bezier(0.16, 1, 0.3, 1)`, here the "inkPull" ease, on every wipe and draw-on.
- **The site's motion ideas:** the ink pull, the stamp (scale 1.35, −4°), the orange plate sliding into registration, and the hand-drawn circle around the next ride date.
- **The name is always IrishHillsMX.** The hook slams "Irish", "Hills", "MX" as three hits, then locks them into the exact name.

Facts on screen come from what the owners have confirmed: the address, the separate kids track, members and guests, the Contact headline "See you at the gate." The track map is Mack's full lap, woods section included, traced over satellite imagery ([assets/irish-hills-mx-track-points.json](assets/irish-hills-mx-track-points.json), 700 points in race order). The reel uses it exactly as given, scaled uniformly with north up. [tools/check-track.mjs](tools/check-track.mjs) lays a rendered frame over the layout image to prove it lines up. The lap length isn't shown, because it hasn't been confirmed.

### One light

A low sun at the upper left lights everything ([config.js `LIGHT`](src/config.js)):

- the bike's orange rim light sits on its upper-left edges;
- type and the flipping card throw hard print shadows to the lower right;
- the card darkens with halftone as it turns away from the sun;
- the bike's shadow on the ground moves right as it climbs.

## Scene by scene

Each scene file opens with a comment on how it's built and why. In short:

| Time | Scene | Technique | Transition out (and why) |
|---|---|---|---|
| 0–2 s | [hook.js](src/scenes/hook.js) | Kinetic type: three slams on three beats, from three axes (z, x, y). Squash on impact, anticipation as the stack makes room, dirt bursts, decaying camera shake, then a staggered snap into one word. | The site's hand-drawn circle is drawn around MX. Paper is pulled across inside it, and the camera pushes through the ring onto the map. |
| 2–5 s | [track.js](src/scenes/track.js) | The real lap draws itself in point order, in two print passes (ink, then orange), over contour lines from marching squares. Stroke only: when the lap closes, a paper pulse runs once around it. Then a log-space push, north up, that ends with the infield hairpin in frame. | Match cut: the rider dot ends exactly where, at the size and at the screen speed of, the bike's rear wheel in the next shot. |
| 5–9 s | [speed.js](src/scenes/speed.js) + [bike.js](src/scenes/bike.js) | Multiplane parallax. The jump is physically solved and speed-ramped to 0.1× hang time in front of the sun, with a dutch-angle push, then snaps back past 1×. Suspension springs on landing. Roost runs on world time. | The rider roosts the camera. Dirt fills the lens… |
| 9–12 s | [montage.js](src/scenes/montage.js) | One technique per beat: a goggle tear-off wipe; a polar shape morph (tyre → sprocket → O) with a travelling-wave stagger; the hang-time shot playing inside the letters of MOTO, then a dive through the O's counter; a true-perspective card flip; a liquid ink wipe; a type grid with a center-out stagger and sliding rows. | The grid's letters break into dots… |
| 12–15 s | [resolve.js](src/scenes/resolve.js) + [lockup.js](src/scenes/lockup.js) | …and each dot flies home along its own Bezier, arrivals sweeping left to right with overshoot. Then "dot gain": the dots grow until they close into solid type. The plate slides into registration, the circle draws, the tagline rises letter by letter, and the frame holds. | The next loop's first word is already falling. Its impact at 0 s blows the held lockup apart, so the loop seam is a cut on action. |

The hero cut's loop is rotated to start at the jump. Its poster and first frame are the same image, so on the site the video takes over from the poster without a visible change.

## Files

```
reel/
  index.html               preview + render page (canvas, import map for GSAP)
  src/config.js            timing, cue sheet, palette, formats, copy
  src/reel.js              compositor: layout per format, scene switching, motion blur
  src/main.js              boot (fonts), render API, preview UI
  src/engine/              math (noise, springs, shake), easing (GSAP CustomEase), paths,
                           particles, halftone and type helpers, text-to-points
  src/scenes/              hook, track, speed (+ physics, bike), montage, resolve (+ lockup)
  src/audio/score.js       the soundtrack: a beat made in code plus real bike recordings (plain JS, no browser needed)
  src/data/track.js        the lap, loaded from assets/irish-hills-mx-track-points.json
  tools/serve.mjs          static server (repo root, so ../fonts resolves)
  tools/render.mjs         parallel headless-Chrome render -> lossless masters
  tools/score.mjs          renders only the soundtrack, in Node
  tools/encode.mjs         masters -> deliverables (size-targeted two-pass, BT.709)
  tools/snap.mjs           contact sheets of chosen moments, for checking frames
  tools/check-track.mjs    overlay a rendered frame of the track on the layout image
  assets/irish-hills-mx-track-points.json   the lap: the only source of track geometry
  assets/track-layout-source.png   the owner's red lap line on its own, for checking
```

## Changing things

- **Words:** `COPY` in [src/config.js](src/config.js) (tagline, URL, grid words, card faces).
- **Timing:** `CUE` in the same file. Picture and sound both follow it.
- **A new track layout:** replace `assets/irish-hills-mx-track-points.json` (and the layout image, if you want to re-check it with `npm run check-track`). If the infield hairpin moves, update `END_AT` and `HAIRPIN` in `src/scenes/track.js`. The website keeps its own copy of the points, in the `lap-line` path in `../index.html`.
- **Only the soundtrack:** run `npm run score` (a few seconds), then `node tools/encode.mjs --only sound`. It swaps the sound in the site's four files in seconds and leaves the picture untouched. The hero cut starts at the jump, so the score is turned round to start there too.
- **After any change:** run `npm run render`, then `npm run encode`. The site picks up the new files in `../video/` with no other edits.

## Licenses and credits

- GSAP is free under its Standard "no charge" license. puppeteer-core is Apache-2.0. The ffmpeg binary from ffmpeg-static is GPL; it's used here as a build tool, not shipped.
- The fonts are the site's own self-hosted copies of Big Shoulders Display and Barlow (SIL Open Font License).
- The drums, bass and chords are generated in [src/audio/score.js](src/audio/score.js). The bikes are CC0 recordings, free for any use with no credit required; [assets/audio/README.md](assets/audio/README.md) says where each one came from.
