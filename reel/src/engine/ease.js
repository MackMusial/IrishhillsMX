/* Easing vocabulary for the reel. Nothing in the reel moves linearly.

   GSAP's CustomEase turns a hand-drawn curve into an ease function. A few
   named curves carry the whole piece, so motion feels like one hand made it:

   inkPull  The site's own easing (css/styles.css --ease-out). Every wipe,
            "ink pull" and draw-on uses it, so the reel moves like the page.
   slam     Hangs back, then accelerates hard into an impact. For things
            arriving with weight: words, the jump landing.
   settle   Overshoots the target by about 8%, comes back, settles. For the
            moment after an impact or a snap.
   snap     A fast middle with a tiny overshoot: the words locking into one name.
   pop      Small, quick overshoot for little things appearing (dots, tags).
   whip     A sharp in-out for whip pans and camera rolls. */
import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase.js';

gsap.registerPlugin(CustomEase);
// Every tween is a pure function of the timeline position: no lazy first renders.
gsap.defaults({ lazy: false, overwrite: false });

CustomEase.create('inkPull', '0.16,1,0.3,1');
CustomEase.create('slam', 'M0,0 C0.42,0 0.78,0.12 1,1');
CustomEase.create('settle', 'M0,0 C0.12,0.6 0.2,1.11 0.34,1.08 0.5,1.05 0.64,0.985 1,1');
CustomEase.create('snap', 'M0,0 C0.52,0 0.36,1.05 0.6,1.03 0.76,1.01 0.88,1 1,1');
CustomEase.create('pop', 'M0,0 C0.2,0.9 0.3,1.18 0.5,1.1 0.7,1.02 0.8,1 1,1');
CustomEase.create('whip', 'M0,0 C0.6,0 0.4,1 1,1');

export const ease = (name) => gsap.parseEase(name);

export const E = {
  inkPull: ease('inkPull'),
  slam: ease('slam'),
  settle: ease('settle'),
  snap: ease('snap'),
  pop: ease('pop'),
  whip: ease('whip'),
  expoIn: ease('expo.in'),
  expoOut: ease('expo.out'),
  expoInOut: ease('expo.inOut'),
  p2In: ease('power2.in'),
  p2Out: ease('power2.out'),
  p2InOut: ease('power2.inOut'),
  p3In: ease('power3.in'),
  p3Out: ease('power3.out'),
  p3InOut: ease('power3.inOut'),
  p4Out: ease('power4.out'),
  sineInOut: ease('sine.inOut'),
  backOut: ease('back.out(1.7)'),
  backOut3: ease('back.out(3)'),
  elastic: ease('elastic.out(1, 0.45)'),
};

export { gsap };
