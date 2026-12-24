# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML/CSS/JS with no build step, no backend and no database. The owners edit one clearly labeled data file for ride dates and prices.

## Users

- Members and guest riders of all ages checking when the next ride day is, what it costs and what they need at the gate.
- Parents bringing kids to ride: they need fees, gate requirements, rules, what to bring and how to get there, usually on a phone.
- The track owners, who are not developers and update dates and prices a few times a year.

## Product Purpose

IrishHillsMX is a private motocross track (not open to the public) with a separate kids track, at 14758 Sharon Hollow Rd, Manchester, MI 48158. The site tells people when the ride days are, what they cost (members and guest riders), what's required at the gate, what to expect and bring, and how to get there and stay in touch. Success: a visitor finds the next ride date and price within seconds, and the owners can update them without touching the page layout.

## Positioning

A private club track, not a public facility. Ride days are events, so the calendar is the core of the site. The club's Facebook group ("Irish Hills MX (OFFICIAL CLUB PAGE)", about 2,400 members) is the main channel for news and questions; the site points there.

## Operating Context

- Located at 14758 Sharon Hollow Rd, Manchester, MI 48158, in the Irish Hills region of southeast Michigan. (Road type "Rd" and ZIP inferred from the street's other addresses; confirm with owners.)
- The site is live at irishhillsmx.com, published by GitHub Pages from the `main` branch (checked 2026-12-23), so merging a pull request is a production release.
- Visitors often check on phones, sometimes outdoors or on the way to the track.

## Capabilities and Constraints

- Fast, responsive, accessible, keyboard-friendly; respects reduced motion.
- Ride dates, fees and contact links live in one data file (`js/site-data.js`).
- Unknown details are never invented. Leave them off the page rather than showing placeholder text (Mack's call, 2026-12-23): the track description is left out, and unconfirmed ride dates are called tentative.

## Brand Commitments

- Name: written exactly **IrishHillsMX**, everywhere.
- The brief asks for a feel that is exciting and outdoorsy, with motocross energy balanced by clear practical info for families. Palette inspired by dirt, forest and racing.

## Evidence on Hand

- Confirmed (from owner, 2026-11-25): address; fees (members $90/year plus $15 each ride; adult guest $40 flat; kids track fee below); cash only; proof of medical insurance required and shown at the gate; riders under 18 need a parent or legal guardian present or a notarized letter from a parent; separate kids track; Facebook page and group links.
- Also confirmed: kids track $15 for non-members, free for members; riding 11:00 AM–6:00 PM; no spectator fee; merch is coming soon (no products yet).
- Crew (2026-12-02): Jason Roe and Andrew Warner, both "All-around track boss", with portrait photos supplied for the crew section.
- Crew (2026-12-03): Al Remick, no position given, note "He does it all for the club.  Nuff said." (owner's wording, keep word for word), with a portrait photo.
- Jason Roe title (2026-12-03, owner's wording, keep word for word): "all around track boss who works the dirt non stop to keep it “ready for rippin!”"
- Crew (2026-12-03): Sam Hanlon, "Dozer operator and track assist", with a race photo cropped to a portrait (photographer's watermark cropped out).
- Crew (2026-12-03): Jeff Musial, "Social media and track assist", and Jim Butler, "Treasurer", each with a portrait photo.
- Crew (2026-12-03): Andy LaRou, "Club President". His photo had a Christmas background, so it was cut out and placed on a generated blue sky.
- Crew (2026-12-03): Eric Brines, "Vice President", and Tim Wrublewski, "Mechanic and track assist", added without photos for now (owner is sending them). These complete the volunteer group. Owner set the order: Andy LaRou first, Eric Brines second, Jim Butler third, then the rest.
- Crew photos (2026-12-23): Mack supplied photos for Tim Wrublewski (helmet close-up, shadows lightened so the face shows in print) and Steve Ingram, "Track assist" (cropped to the rider from a wider track photo; the other person in it was cropped out). Eric Brines is the only one still without a photo.
- Track rule from owner (2026-12-03): if a rider goes down near you, stop and help, and warn other riders until a club officer arrives. Owner asked for the wording to be polished; on the site it reads "If a rider goes down near you, pull over safely and help. Warn oncoming riders until a club officer takes over."
- Track rules (2026-12-03): owner removed the placeholder note, so the listed track rules stand as the site's rules.
- Still unconfirmed: ride dates, track description, phone, email. No logo, no testimonials. Real track photos (2026-12-03): a sunny panorama from the hill (About: desktop background with mouse pan, phone swipe-to-look-around frame) and fresh dirt on a foggy morning (Track info). Both replace stock photos and show in full colour. An earlier evening panorama from the same hill was replaced by the sunny one at the owner's request. Most visitors are on phones, so phone layouts come first. Do not fabricate any of these.
- Main track layout (2026-12-23): the "Ride one lap" map follows the layout image Mack supplied on 2026-12-23: the red "full lap, including woods section", traced over Google Earth imagery dated March 21, 2021 (700 points in race order). It replaced an earlier trace, in the reel too. The yellow side loops on that image aren't part of the track map. The start point and riding direction are carried over from the earlier trace. The lap length, jump names and corner names are not confirmed, so none are shown.
- Motion (2026-12-23): Mack asked for the site to be as animated as the Doctor Lawn site, with animations and transitions throughout.
- Donate button (2026-12-23): Mack's idea, to show the owners. It's for looks only: Mack asked for it not to link anywhere or work yet. The owners haven't approved it, and nothing is confirmed about how donations would be taken or what they'd pay for, so the page makes no claim about either. The heading "Kick in a few bucks." is suggested wording, not the owners'. Mack chose to keep it hidden from visitors on the live site (2026-12-23): it shows only at `/?preview=donate` until `showDonateButton` is set to true. Mack asked for engine rev and coin sounds on it (2026-12-23); they play only when it's pressed.
- Reel sound (2026-12-23): Mack asked for audio on the hero reel. It stays muted until a visitor turns it on. Mack rejected the first soundtrack because of its synthesized engine, and liked the beat that goes along with the motion: keep the beat, and never synthesize an engine for it. The bikes are now real CC0 recordings (sources in `reel/assets/audio/README.md`).
- Ready for production (2026-12-23): Mack asked for placeholder text to go and the site to be made ready for prod. The "still under development" banner and the stock share photo were removed. The 2027 ride dates are still unconfirmed, so they stay marked tentative.
- Photos: owners will supply later. Until then, verified free stock motocross imagery may be used, labeled as stock, with marked slots for real track photos.

## Product Principles

1. The next ride date is the hero fact.
2. Practical before promotional: fees, gate requirements, rules, what to bring, directions.
3. Owners must be able to update content without a developer.
4. Never state a fact the owners haven't confirmed.
