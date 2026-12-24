---
name: IrishHillsMX
description: A private motocross track's season, printed as a two-ink screenprinted race poster.
colors:
  poster-paper: "#ece3cf"
  poster-paper-deep: "#e1d5ba"
  press-ink: "#1b1915"
  press-ink-soft: "#4a4337"
  mud-orange: "#e0612a"
  mud-orange-text: "#a8400e"
  mud-orange-lit: "#f0773a"
  forest-green: "#233f2a"
  forest-green-deep: "#1a3020"
  on-green-soft: "#c6d0b8"
  on-ink-soft: "#c9bfa9"
typography:
  display:
    fontFamily: "Big Shoulders Display, Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "clamp(4.25rem, 2.2rem + 7.5vw, 6rem)"
    fontWeight: 900
    lineHeight: 0.82
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "Big Shoulders Display, Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "clamp(2.5rem, 1.6rem + 4vw, 4.75rem)"
    fontWeight: 900
    lineHeight: 0.88
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Big Shoulders Display, Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "clamp(2.5rem, 1.4rem + 4.6vw, 4.75rem)"
    fontWeight: 900
    lineHeight: 0.92
  body:
    fontFamily: "Barlow, system-ui, sans-serif"
    fontSize: "clamp(1rem, 0.96rem + 0.2vw, 1.125rem)"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.08em"
rounded:
  print: "2px"
spacing:
  gutter: "clamp(1.25rem, 4vw, 3rem)"
  section: "clamp(4rem, 9vw, 7.5rem)"
  max: "78rem"
  masthead: "4rem"
components:
  button-primary:
    backgroundColor: "{colors.mud-orange}"
    textColor: "{colors.press-ink}"
    rounded: "{rounded.print}"
    padding: "0.8rem 1.4rem 0.75rem"
    height: "3rem"
  button-primary-hover:
    backgroundColor: "{colors.press-ink}"
    textColor: "{colors.poster-paper}"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.press-ink}"
    rounded: "{rounded.print}"
    padding: "0.8rem 1.1rem 0.75rem"
    height: "3rem"
  button-outline-hover:
    backgroundColor: "{colors.press-ink}"
    textColor: "{colors.poster-paper}"
  ride-row-next:
    backgroundColor: "{colors.mud-orange}"
    textColor: "{colors.press-ink}"
  reel-toggle:
    backgroundColor: "{colors.press-ink}"
    textColor: "{colors.poster-paper}"
    rounded: "{rounded.print}"
    padding: "0.55rem 1rem 0.5rem 0.8rem"
    height: "2.75rem"
  reel-toggle-hover:
    backgroundColor: "{colors.poster-paper}"
    textColor: "{colors.press-ink}"
  status-tag:
    backgroundColor: "transparent"
    textColor: "{colors.press-ink}"
    rounded: "{rounded.print}"
    padding: "0.3rem 0.6rem 0.25rem"
  placeholder-tag:
    backgroundColor: "transparent"
    textColor: "{colors.press-ink}"
    rounded: "{rounded.print}"
    padding: "0.1em 0.45em 0.05em"
---

# Design System: IrishHillsMX

## Overview

**Creative North Star: "The Two-Ink Race Poster"**

The whole site is one screenprinted race poster for the season. It is printed on uncoated poster paper, with black ink and only two spot inks: mud orange and forest green. The ride dates are the headline, set huge and stacked, and the next ride is circled the way someone would ring a date on a poster pinned up in the shop. Photos aren't shown in full colour. Each one is printed in the black press ink alone, the way a race program prints its rider photos, so stock photos and the owners' phone snapshots all look like part of the same print run. Photos never take an orange or green cast: the spot inks belong to the type, rules and fields. The hero reel is printed in the same two inks: the poster set in motion. Below it, one full field of orange carries the club's real track layout, and scrolling rides it.

The pages are dense, the way a flyer is. Heavy 2px rules divide the content instead of boxes and cards. Sections alternate between bare paper and full-bleed ink areas (green for About, Crew and Contact, black for Fees and Merch, and orange once, for the lap), like separate passes on the press. Where two inks meet, the edge breaks up into halftone dots. Practical facts sit at poster scale. A visitor should be able to read the next ride date, the guest fee and the address from across a parking lot.

The site rejects the common motocross-site template: a dark full-bleed photo, a neon orange button, and a grid of icon cards. It also never uses gradients, glass effects or soft drop shadows.

**Key Characteristics:**
- Paper background, black text, two spot inks, and nothing else.
- Display type that is condensed, heavy and stacked; body text that is plain and readable.
- Rules and full-bleed colour blocks give the page structure. There are no cards.
- Photos are printed in black ink on the paper, like a race program. No colour cast. The exception is the club's own track photos (the About panorama and the Track info photo), which show in full colour at the owner's request.
- Unknown facts are left off the page. No placeholder text shows (Mack's call, 2026-12-23).

## Colors

The palette is two spot inks and black on uncoated paper. Every colour should look like it was printed rather than lit.

### Primary
- **Mud Orange** (`mud-orange`): the main spot ink. It is used for primary buttons, the highlighted next-ride row, the circle around the next date, and text highlights. It fills one whole section, Ride one lap, and no other. Black text on it has 4.9:1 contrast.
- **Mud Orange, Text Weight** (`mud-orange-text`): a darker orange for orange text and focus rings on paper (4.8:1), including the "MX" in the wordmark and the rule numbers. It also prints the halftone dirt on the lap's orange field.
- **Mud Orange, Lit** (`mud-orange-lit`): a lighter orange for orange text and focus rings on black or green, such as fee group labels and the next date in the date band.

### Secondary
- **Forest Green** (`forest-green`): the second spot ink. It fills the About and Contact sections.
- **Deep Forest** (`forest-green-deep`): a darker green tone for depth within green areas.

### Neutral
- **Poster Paper** (`poster-paper`): the page background, warm and uncoated. It is also the text colour on black and green areas.
- **Deep Paper** (`poster-paper-deep`): a slightly darker paper tone for notices like the sample-dates banner.
- **Press Ink** (`press-ink`): the black for body text, rules, the masthead border and the black Fees section.
- **Soft Ink** (`press-ink-soft`): secondary text on paper, such as weekdays, ride numbers and small print.
- **Soft Green Text** (`on-green-soft`) and **Soft Paper Text** (`on-ink-soft`): secondary text on green and black. They are tinted from the background colour rather than grey.

### Named Rules
**The Two Spot Inks Rule.** Orange and green are the only colours besides black and paper. A third hue, a gradient or a tint ramp would make it no longer a two-ink print.

**The Lit / Text Split Rule.** Orange has three weights by surface: the fill colour for solid areas, `mud-orange-text` for text on paper, and `mud-orange-lit` for text on black or green. Never set fill-weight orange as text on paper.

## Typography

**Display Font:** Big Shoulders Display (falls back to Barlow Condensed, then Arial Narrow)
**Body Font:** Barlow (falls back to system-ui)
**Label Font:** Barlow Condensed 600/700

**Character:** The display face is a narrow, heavy grotesque in the style of a wood-type poster: tall, packed tight and loud. Barlow comes from the same family, a plain workhorse sans, so the information text reads as calm next to it.

All three typefaces are self-hosted from `fonts/`.

### Hierarchy
- **Display** (900, `clamp(4.25rem, 2.2rem + 7.5vw, 6rem)`, line-height 0.82): used only for the stacked wordmark in the hero, "IrishHills" over "MX". The MX line is in orange.
- **Headline** (900, `clamp(2.5rem, 1.6rem + 4vw, 4.75rem)`, line-height 0.88, uppercase, max 14ch, balanced wrapping): section titles.
- **Title** (900, `clamp(2.5rem, 1.4rem + 4.6vw, 4.75rem)`, line-height 0.92, uppercase, no wrapping): ride dates in the calendar and fee amounts. These are the poster-scale facts.
- **Body** (400–500, `clamp(1rem, 0.96rem + 0.2vw, 1.125rem)`, line-height 1.6, max 60–62ch): every sentence on the page.
- **Label** (700, 0.85–1.15rem, letter-spacing 0.06–0.1em, uppercase): navigation, buttons, weekdays, fee labels, status tags and contact keys.

### Named Rules
**The Name Is Exact Rule.** The name is always written **IrishHillsMX**, as one word in mixed case. The wordmarks are not uppercased for that reason, even though other display type is.

**The Dates Never Wrap Rule.** A ride date or fee amount stays on one line at every width. When space runs short, the layout changes rather than the date breaking.

## Layout

The content column is `78rem` wide with a fluid side margin (`clamp(1.25rem, 4vw, 3rem)`). The sticky masthead is `4rem` tall. Vertical section padding is `clamp(4rem, 9vw, 7.5rem)`.

There are three breakpoints: **phone** (below 48em), **tablet** (48em and up) and **desktop** (64em and up).
- **About:** the club's own track panorama, in full colour. On desktop (64em and up), it fills the whole section as its background with the text on top: a forest-green fade covers the left side and the bottom behind the text, and the right side shows the track brightly. The photo follows the mouse anywhere in the window: right shows more of the right side of the track, left shows the left, with a little up and down. It glides after the mouse and eases back to centre when the mouse leaves. Reduced motion gets the still photo. On phones and tablets (most visitors), the text sits on plain green and the panorama is a full-width frame below it, about two-thirds of the screen tall. It opens on the middle of the track, and you swipe sideways to look around (normal sideways scrolling, so it never fights the page scroll). A "Swipe to look around" hint fades after the first swipe, and a thin orange bar shows which part is in view.
- **Hero:** on desktop, the copy sits on the left and the reel takes about 58% on the right, bleeding off the edge. On phone and tablet, the reel sits on top in a 3:2 slot and the copy below it. A black band showing the five dates runs along the bottom at every size. The reel is a 4:3 cut made for this slot. It covers the slot, and its type stays inside a centre-safe area, so the light crop at any width never cuts a word.
- **Ride one lap:** a full field of orange between About and Ride dates. The section is taller than the screen and its stage stays pinned while you scroll through it. When the screen is wider than it is tall, the words sit on the left, lined up with the content column, and the map fills the rest. When it's taller than it is wide, the words sit above the map. The stage is as tall as a phone's screen gets once its address bar has slid away, and the controls stay above that bar.
- **Ride list:** on phones each ride stacks: number, date, any tag, then the calendar link. Tablets use three columns: number, the date with any note under it, and the calendar link. Desktop puts each ride on one line with four columns: number, date, tag, calendar link. The next-ride row bleeds past the column edges into the margin.
- **Fees:** one column on phones and two on tablet and up (Members, Guest riders), separated by a faint vertical rule.
- **Track info:** on desktop, a sticky heading and portrait photo sit on the left with stacked info blocks on the right. The photo is the club's own foggy-morning shot of fresh dirt, in full colour: 4:3 on phones, cropped to 4:5 on desktop.

## Elevation & Depth

There are no shadows anywhere. The page is a flat print, and depth comes from overprinting: a full-bleed area of black or green, a 2px rule, or the photo's key plate offset slightly from its ink. Layers are told apart by ink colour, never by height.

### Named Rules
**The Flat Print Rule.** Never use `box-shadow` for depth. If something needs to stand out, give it ink (an orange fill, a black band) or a heavier rule.

## Shapes

Full-bleed areas meet in a halftone edge (see Components), never a wave, a slant or a gradient. Every corner has the same barely-there `2px` radius, which reads as a crisp printed corner, not a rounded one. Borders are 2px solid in the current text colour. Rules span the full content width. Placeholders are the one exception: they use dashed borders and underlines, so a dashed line always means "not final yet".

## Components

### Buttons
- **Shape:** squared corners (`2px`), at least `3rem` tall, uppercase condensed label at 1.1rem with 0.06em letter-spacing, and an optional 1.25em line icon.
- **Primary:** an orange fill with black text. On hover it turns black with paper text; on green or black areas it turns paper with black text. The icon nudges 2px in the direction of its arrow.
- **Outline:** a 2px border in the text colour on a transparent background, used for secondary actions like Get Directions. On hover it fills with the text colour.
- **Quiet:** a text link with a 2px underline, used for the lesser hero action.
- **Active:** the button presses down 1px. **Focus:** a 3px outline offset by 3px, in text-weight orange on paper or lit orange on dark areas.

### Ride row
The site's signature component. It is a full-width row between 2px rules containing the ride number, a small uppercase weekday, the date at poster scale, an optional tag and note, and an "Add to calendar" link. The **next ride** row is filled solid orange and extends into the margins. **Past** rides have their date struck through, with a dashed tag reading "Past".

### Status tag
A small uppercase condensed label in a 2px box. It is shown only for Next ride (solid black), Today and Past (dashed). Ordinary upcoming rides have no tag.

### Date band
A black strip at the bottom of the hero showing the season's dates, each with a small month label over large numerals. The next date is in lit orange, and a hand-drawn SVG circle is drawn around it on page load.

### Fee sheet
Fees are grouped into columns: Members and Guest riders. Each group has an orange label, then rows with a paper-coloured label, the amount at poster scale, and a soft "per" note beside it. A short list of notes with orange dashes sits underneath. This section is filled from `js/site-data.js`.

### Crew roster
Laid out like a race-program entry list, not a grid of profile cards. Each person gets a row under a 2px paper rule, in two columns from 48em up. The row holds a square photo (5.5rem) printed in black ink, the name in uppercase display type, the position as an orange label, and an optional soft note. Someone with no photo gets a dashed square with their initials. The section is filled from `js/site-data.js`.

### Hero reel
A 15-second looping reel in the hero slot, always muted until someone presses **Unmute**, built in code in `reel/` and rendered to `video/`. It follows every rule on this page: two inks and paper, halftone instead of gradients, the site's fonts, its ease, the ink pull, the stamp, the registration shift and the circle around a date. A single upper-left sun lights all of it. The poster is the jump in front of the sun, which is also the video's first frame, so the switch from still to motion is invisible. Phones get a 960×720, 30 fps copy. The video starts only after the page has loaded.

### Reel toggle
Two of these sit side by side with a `0.5rem` gap: **Unmute**/**Mute** on the left, with a speaker icon that shows whether it's on, and Pause/Play in the corner. The sound button is only there while the reel is playing, and only where the browser can play the sound.

The reel's Pause/Play control, an ink button in the slot's bottom-right corner: squared (`2px`), at least `2.75rem` tall, uppercase condensed label at 1rem with 0.07em letter-spacing, and a line icon (two bars, or a triangle). It reads **Pause reel** while playing and **Play reel** while paused. On hover a paper fill wipes across it like the other buttons. Its focus ring is lit orange, since it sits on the video.

### Halftone edge
The join between two inks: ten staggered rows of dots, solid at the ink and shrinking to nothing, on a 12px screen (16px on desktop). `edge-up` lets a section's ink climb into the one above; `edge-down` lets the ink above run down into the section. `--edge` names the ink. The dots are always solid colour. Sections with an edge need at least `5.5rem` of padding on that side so the dots never touch the text.

### Ride one lap
The page's signature moment (`js/lap.js`). The track is a black band drawn from the club's traced layout, never smoothed or redrawn. The rider is the reel's knobby wheel. It lays a paper-coloured tyre print, throws black dirt when you ride forward, and rolls backwards when you scroll up. The ground is a halftone screen in text-weight orange that swells as the camera moves in, the way a poster's dots do up close. A small black map in the corner shows the ridden part in lit orange. A **Skip to ride dates** link is there until the lap is done. Primary buttons on the orange field are black with paper text.

### Starting gate
One long, low gate with "See you at the gate." lined up behind it, like riders at the start. It keeps the real thing's proportions, taken from the FIM's circuit standards and photos of gates in use: at least 40 gates in one unbroken row, each a steel hoop twice as wide as it is tall (1 m by 50 cm), hinged to a base on the ground. The row always runs off both sides of the screen, because a gate's length is what makes it look like one. Never draw it as tall bars or a short fence. It holds for a beat when you arrive, then every gate drops together, backwards, with a small rattle. It stays lying flat as the line under the heading, which is also how it looks with reduced motion and on paper.

### Donate jump
An idea for the owners, for looks only (`js/donate.js`). The **Donate** button is the flat top of a tabletop jump: an orange block at poster scale (`3.25rem` to `6rem` tall, display type) with a curved ink ramp on each side, standing on a strip of ink ground. The reel's bike and rider wait beside it. Hovering fills the button with ink, so the jump becomes one solid shape, and the rider revs. Pressing it pops loose change out of the top, and the rider hits the ramp and clears the button: straight the first time, then a backflip, then a double. Nothing moves until you arrive, and it all stops once the rider is parked again. The focus ring sits inside the button so the ramps never hide it. With reduced motion the rider is simply parked there.

It makes a sound, but only from a press, never on arrival or hover. The reel is the only other thing on the site with sound, and it follows the same rule. The engine is a big single-cylinder that follows the rider: it winds up to the lip, comes off the gas over the button (pinned through a flip), goes away through a gear change, putters back in and gives one last rev before it stops. It moves from left to right with the bike. Every coin clinks when it bounces, harder hits louder. Both are synthesized in `js/donate.js`. With reduced motion a press is one short blip of the throttle and the change.

### Merch stamp
"Coming soon" in lit orange display type inside a thick box of the same colour, turned 3 degrees, like a rubber stamp. Use it only for a real status, and only once on the page.

### Placeholder tag
Placeholder text gets a dashed underline, and a small dashed box reading "Placeholder" follows it. The tag always stays on the same line as the word before it. It is meant to be seen, and it shows only for something marked `placeholder: true` in `js/site-data.js`. Nothing uses it now, and finished pages shouldn't.

### Navigation
A sticky paper masthead with a 2px black bottom rule. It has the wordmark on the left and uppercase condensed links on the right; hovering a link draws an underline across it. An orange mark sits on the masthead's black rule under the section you're reading, and slides along the rule as you move through the page. Below 48em the links collapse into a black Menu button that opens a full-width list, and Escape closes it.

### Motion
Every effect is one of two ideas: **the poster being printed** (ink pulls, stamps, two plates coming into register) or **riding the track** (the lap, the starting gate, the Donate jump).

**The signature moment** is Ride one lap. It follows the scroll, so the visitor sets the speed. The page still scrolls normally, and nothing takes over the wheel.

**On load, the poster is printed in order.** The name is pulled across in black, then MX in orange, while the reel's poster is pulled across beside them. The next ride date is stamped at 0.5s, because it's the fact people came for, and the circle is drawn around it at 0.95s. Once the page has loaded, the reel plays. It can always be paused, and it pauses itself while scrolled out of view.

**As you scroll, each kind of thing has one print move:**
- **Headings print in two plates.** The second ink goes down first, a little out of register. The main ink is pulled over it, then the second plate slides true and disappears behind.
- **About starts as the bare photo** on desktop, and its green is pulled across it.
- **The next-ride row gets inked.** Its orange is pulled across the row (0.75s), then the "Next ride" tag stamps on. The other ride rows slide in from the left with a 60ms stagger, capped at 0.24s.
- **Fees and "Coming soon" are stamped.** They start larger and slightly turned, and land.
- **Crew photos print**, with the same left-to-right pull (0.9s) across their ink, photo and paper layers. The animation leaves no clip behind. The club's full-colour track photos don't use it.
- **Rules between facts are drawn**, left to right. The words don't move.
- **Halftone edges flood out** as they scroll into view.
- **The panorama glides to the middle** the first time a phone visitor reaches it, which shows there's more to swipe to.

**Moving around the page:**
- **Far links are pulled across.** The old page is wiped away, a band of orange ink follows, and the new section comes out from under it (0.73s in all). Going back up the page, it runs right to left. The masthead stays put. A second click finishes the wipe at once and still counts. Links less than 1.2 screens away scroll smoothly instead.
- **Date links show where you landed.** The ride's row takes an orange tint that holds briefly, then fades over 1.4s.
- **The phone menu is pulled down** like a sheet, and its links follow.
- **Buttons fill like a squeegee pull.** On hover, the fill wipes left to right (0.32s in, 0.16s out).

Motion uses the easing `cubic-bezier(0.16, 1, 0.3, 1)`, with two exceptions. The page wipe eases in and out so the ink band crosses at a steady pace. The gate speeds up as it falls, because gravity does.

With reduced motion turned on, nothing moves. The page appears as the finished print, the lap is a plain map beside its heading, links scroll straight to their section, the reel shows its poster with a **Play reel** button, and a row you jump to keeps a static orange tint. Data Saver gets the same poster and button, so the video is never downloaded unasked. Without JavaScript the lap is a plain map too. On paper the page always prints as the finished poster: the motion styles are for screens only, so nothing is left waiting to be scrolled to.

**The Echo Rule.** New motion repeats one of the two ideas, printing or riding, or it isn't added. A generic fade-up never gets added just to make a section appear.

**The One Lap Rule.** Only one section pins to the screen. A second one would make the page feel stuck.

**The Dates Come First Rule.** No animation may keep the next ride date or the fees off the screen for more than about half a second. A fee is stamped as soon as it's fully in view, wherever you stop scrolling.

## Do's and Don'ts

### Do:
- **Do** keep every colour within the two spot inks, black and paper.
- **Do** print new photos in black ink on the paper (the `print` class does this). Don't give photos an orange or green cast. Full colour (the `photo` class, or the About panorama) is only for the club's own track photos, at the owner's request.
- **Do** use 2px rules and full-bleed ink areas to divide content.
- **Do** keep ride dates and fee amounts on one line at poster scale, and change the layout when they don't fit.
- **Do** leave unconfirmed facts out, or say plainly that they're tentative, as the ride dates do. Don't show placeholder text.
- **Do** write the name as **IrishHillsMX**.

### Don't:
- **Don't** use drop shadows, gradients, glass effects or blur. When ink has to fade, use halftone dots.
- **Don't** wrap content in cards or use a grid of equal-size cards.
- **Don't** round corners beyond `2px`.
- **Don't** add a third accent colour or a grey for secondary text. Tint it from the background instead.
- **Don't** put a tag on every ride row. Tags only mark Next, Today and Past.
- **Don't** use the dashed border or underline for anything except placeholders.
