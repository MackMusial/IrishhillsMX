# IrishHillsMX

The website for IrishHillsMX: a single static page with no build step, no backend and no database.

## View it

Run it from a small local web server, so everything loads the way it does on the live site:

- **In VS Code:** install the Live Server extension, then right-click `index.html` and choose **Open with Live Server**. Use the `http://127.0.0.1:5500` address it gives you, including in VS Code's built-in browser.
- **Anywhere else:** run `python3 -m http.server 8000` in the folder and open `http://localhost:8000`.

Opening `index.html` straight from the folder works in Chrome, but not fully in VS Code's built-in browser. It can't play video from a file, so you'd see the still picture at the top and no Play button.

## Where it's live

**The site is live at [irishhillsmx.com](https://irishhillsmx.com/), and GitHub Pages publishes whatever is on the `main` branch.** Merging a pull request into `main` puts it live within a few minutes. Visitors who were just on the site may see the old version for up to 10 minutes more.

[`_config.yml`](_config.yml) keeps the working notes and `reel/` off the public site. `CNAME` holds the domain name. `404.html` is what people see at an address that doesn't exist.

## Hosting it on your own hardware instead

The site is plain files, so any web server can serve it. Copy `index.html`, `404.html`, `favicon.ico`, `robots.txt`, `sitemap.xml`, `llms.txt` and the `css/`, `js/`, `fonts/`, `images/` and `video/` folders into the server's web root. Leave out `reel/`: it's the source project for the video, not part of the site.

- **Caddy** (simplest; sets up HTTPS on its own). In the `Caddyfile`:
  ```
  your-domain.com {
      root * /srv/irishhillsmx
      file_server
  }
  ```
- **nginx**: point a `server` block's `root` at the folder, then add HTTPS with Let's Encrypt (`certbot --nginx`).

Things to set up:
- **Point your domain at your home or server IP.** Use a DNS A record. If your home IP changes, use a dynamic DNS service.
- **Forward ports 80 and 443** on your router to the server.
- **Use HTTPS.** Caddy does it automatically. With nginx, use certbot.
- **Don't serve the hidden folders.** Leave `.git/`, `.impeccable/` and `reel/` out of the web root, or block them in the server config. On GitHub Pages, [`_config.yml`](_config.yml) already keeps `reel/` and the project notes off the site.

To update the site, edit the files and copy them to the server again. Nothing needs restarting.

## Updating ride dates, fees and contact info

**Edit one file: [`js/site-data.js`](js/site-data.js).** You don't need to touch the page layout.

| What | Where in `js/site-data.js` |
|---|---|
| Ride dates | `rides:` list. Dates are written `"YEAR-MONTH-DAY"`, e.g. `"2027-05-15"` |
| Gate and riding times | `rideHours:` |
| Member and guest fees | `fees:` (grouped under "Members" and "Guest riders") |
| Notes under the fees (cash only, spectators) | `feeNotes:` |
| Address and the Get Directions link | `location:` |
| Facebook group and page, phone, email | `contact:` |
| Meet the crew (names, positions, photos) | `crew:` |

**Also update the copy for search engines and AI assistants** when the fees, hours, address or contact links change. Most of them don't run the page's JavaScript, so they only see these:
- [`llms.txt`](llms.txt): a plain summary of the track for AI assistants (ChatGPT, Claude, Perplexity and others).
- The `application/ld+json` block in the `<head>` of [`index.html`](index.html): the same facts in the format Google and Bing read.
- [`sitemap.xml`](sitemap.xml): change `<lastmod>` to the day you made the change.

[`robots.txt`](robots.txt) lets every search engine and AI crawler in (except into `reel/`) and points them at the sitemap. It doesn't need editing.

The site works out the rest on its own:
- The next upcoming ride is circled at the top of the page and highlighted in the calendar.
- Rides that have already happened are crossed out and marked **Past**.
- Older seasons move into an "Earlier ride days" list.
- Upcoming rides get an **Add to calendar** link.
- A fee marked `inHero: true` also appears next to the next ride date at the top of the page.
- Phone and email rows stay hidden until you fill them in.
- Crew members without a photo get a box with their initials. To add a photo, put a square image in `images/crew/` (create the folder) and set `photo:` to its path, e.g. `"images/crew/jake.webp"`. It is printed in black and white like the other photos.

**Placeholders:** any item with `placeholder: true` shows a small dashed **Placeholder** tag on the site. When you enter the real info, change it to `placeholder: false`. Nothing is marked that way now, so no tags show. The ride dates aren't confirmed yet, so the site calls them tentative; set `ridesArePlaceholder: false` once the real dates are in.

## Text that lives in the page

A few things are written directly in `index.html`. Search for these headings:
- **"Add a short description of the main track and the kids track"** in the About section. Replace it with a real description.
- **Required at the gate**: cash only, proof of medical insurance, and the parent, guardian or notarized-letter rule for riders under 18. These are confirmed.
- **Track rules**: the list in `index.html`, under "Track rules".
- **What to bring**, and the "What to expect on a ride day" items.
- **Merch**: currently says "Coming soon". When merch is ready, replace that text with what's for sale and how to buy it.

## The video at the top of the page

The big slot at the top of the page plays a 15-second IrishHillsMX reel. It has a beat and real dirt bike recordings, but it always starts muted.

- The first thing visitors see is a still from the reel: the rider jumping in front of the sun. The video starts once the page has finished loading, so it never slows down the dates and prices.
- Phones get a smaller, lighter copy of the video.
- An **Unmute** button and a **Pause reel** button sit in the corner of the video. The video also pauses by itself, sound included, when it's scrolled out of view or the visitor switches tabs.
- In VS Code's built-in browser there's no **Unmute** button, because that browser can't play the sound. Use Chrome, Edge or Safari to hear it.
- Visitors who have asked their device for reduced motion, or have Data Saver turned on, see the still with a **Play reel** button instead.
- If a browser can't load the video at all, the still stays and the button is hidden.

The video files are in `video/`:

| File | What it is |
|---|---|
| `hero-reel.webm`, `hero-reel.mp4` | The reel for computers and tablets |
| `hero-reel-720.webm`, `hero-reel-720.mp4` | The lighter copy for phones |
| `hero-reel-poster.jpg`, `hero-reel-poster-960.jpg` | The still shown before the video plays (the smaller one is for phones) |

To change the reel itself, see [`reel/README.md`](reel/README.md). The reel is built in code; re-rendering it writes new files into `video/`, and the page picks them up with no other edits.

## Ride one lap, and the other moving parts

The orange **Ride one lap** section shows the main track's real layout. Scrolling rides a wheel round it, and a small map in the corner shows where you are.

- The layout is the same traced lap the reel uses ([`reel/assets/irish-hills-mx-track-points.json`](reel/assets/irish-hills-mx-track-points.json)). It follows the full lap, woods section included, from the club's layout image (satellite imagery from March 2021). If the track changes, that shape needs tracing again; it's the long `d="..."` line in `index.html`, and the reel needs rendering again to match.
- The words are in `index.html` under `RIDE ONE LAP`. The lap's length isn't mentioned because it hasn't been confirmed.
- To remove the section, delete it from `index.html` along with the `js/lap.js` line near the bottom of the file.

Everything else that moves is in the "MOTION" part of `css/styles.css` and in `js/main.js`. None of it needs editing to update dates, fees or the crew. Visitors who have asked their device for reduced motion get the finished page with nothing moving, and the lap as a plain map.

## The Donate button (an idea, hidden from visitors)

The **Kick in a few bucks** section, just above Contact, is there to show the owners an idea. **It takes no money and links nowhere, and visitors don't see it.** Pressing the button only sends a rider over it, with a backflip on the second press and a double on the third.

- **To see it,** open [irishhillsmx.com/?preview=donate](https://irishhillsmx.com/?preview=donate). The address isn't secret, just not linked from anywhere.
- **To show it to everyone,** set `showDonateButton: true` in `js/site-data.js`. Make it real first: the owners need to choose where donations are taken and what the page should say about them, and the button in `index.html` needs to become a link to that place.
- **It makes a sound when pressed:** an engine rev and clinking coins. Nothing plays before a press. The sound is made in code, so there are no sound files or licences to look after. To make it quieter or louder, change `gain: 0.62` in `js/donate.js` (`0` is silent).
- **To remove it,** delete the `DONATE` section from `index.html` and the file `js/donate.js`.

## Photos

The About and Track info photos are the club's own, shown in full colour. There are no stock photos on the site. To swap a photo, keep the same file name in `images/`:

| File | Used for | Best shape |
|---|---|---|
| `share-card.jpg` | The picture people see when the site's link is shared, on Facebook for example. Made from the site's own poster art. | Exactly 1200 × 630, JPG |
| `apple-touch-icon.png` | The icon when someone saves the site to their phone's home screen. `favicon.ico` and `favicon.svg` are the browser tab icons. | Square, 180 × 180 |
| `track-overview.webp` | About section, in full colour. The club's own panorama from the hill. On a computer it's the section background and pans with the mouse; on phones it's a frame you swipe sideways to look around. | Wide panorama (16:9 or wider), about 2400px wide |
| `track-fog.webp` | Track info section, in full colour. The club's own photo of fresh dirt on a foggy morning. Shown 4:3 on phones and cropped tall (4:5) on computers. | Landscape 4:3 |

The crew photos print in black ink on the paper colour automatically, like a race program. The club's own track photos show in full colour. After swapping a photo, update its `alt` description in `index.html`. If a phone photo comes out sideways or upside down, apply its orientation tag when exporting (the photo is stored rotated with a tag that says how to turn it).
