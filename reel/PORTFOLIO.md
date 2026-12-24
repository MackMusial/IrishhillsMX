# IrishHillsMX reel: portfolio and résumé notes

## Résumé line

Designed and built a 15-second branded motion graphics reel entirely in code (Canvas 2D, GSAP, Web Audio). It renders deterministically in parallel headless Chrome, with temporal-supersampled motion blur, and encodes with ffmpeg. 16:9, 4:3 and 9:16 cuts come from one source, and the web versions are under 4 MB.

## Portfolio blurb

A motion reel for IrishHillsMX, a private motocross track in Michigan's Irish Hills, made without a video editor. Every frame is a pure function of time, so headless Chrome renders frames out of order, in parallel, with real motion blur. The look follows the site's own design system: a two-ink screenprint race poster, with halftone dots in place of gradients and one upper-left sun lighting the whole piece.

The reel moves from kinetic type to the real track layout (a lap traced over satellite imagery) drawing itself. Then a speed-ramped jump in front of the sun, a montage of techniques, and particles that resolve into the logo. One cue sheet drives both the picture and a soundtrack synthesized in code, so cuts and hits can't drift apart.

## Techniques, by name

- **Custom easing:** GSAP CustomEase curves, including the site's own `cubic-bezier(0.16, 1, 0.3, 1)`. Nothing moves linearly.
- **Overshoot and settle:** elastic squash on impacts, spring suspension on the landing, back-in-out on the card flip.
- **Anticipation:** the type stack makes room before each word lands; the card tips back before it flips.
- **Staggered timing:** per-letter, per-word and center-out grid staggers. Particle arrivals sweep left to right.
- **Match cuts:** the rider dot on the map becomes the bike's rear wheel, matched in position, size and screen speed.
- **Masked transitions:** paper pulled across inside a hand-drawn ring; footage inside type; a dive through a letter's counter; a goggle tear-off.
- **Shape morphing:** polar resampling with a travelling-wave stagger.
- **Pseudo-3D:** a piecewise-perspective card flip with halftone shading that follows the light.
- **Liquid ink wipe:** a noise-driven wobbling front with drips and splatter.
- **Speed ramping:** a time-remapped world clock (∫ rate dt). The jump is physically solved so the landing lands on the downbeat.
- **Multiplane parallax:** a camera that follows with lag, shake from impacts, and a dutch-angle push in slow-mo.
- **Closed-form particle physics:** ballistic with drag. Dirt sprays, roost, and a lens hit.
- **Particle-to-logo resolve:** rank-matched Bezier flights, then halftone "dot gain" into solid type.
- **Consistent light direction:** rim light, hard print shadows, cast shadow and shading all from one sun.
- **Seamless loop:** the next loop's first slam starts in the last frames, so the 15 s → 0 s point is a cut on action.
- **Responsive motion design:** three formats laid out per frame shape, with safe areas for social UI.
- **Sound design:** drums, bass and chords generated sample by sample in JavaScript, with real dirt bike recordings cut in, all placed from the same cue sheet as the picture.
- **Delivery engineering:** lossless RGB masters, size-targeted two-pass H.264 and VP9, BT.709 color tagging, and loudness normalization to −14 LUFS.
