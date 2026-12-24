/* IrishHillsMX — page behaviour.
   Content comes from js/site-data.js; owners shouldn't need to edit this file. */
(function () {
  'use strict';

  var data = window.SITE_DATA || {};
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;
  if (!reduceMotion) root.classList.add('motion');

  /* ---------- helpers ---------- */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function phTag() { return el('span', 'ph-tag', 'Placeholder'); }

  // Fill a node with text, marking it as a placeholder when flagged.
  function fill(node, text, isPlaceholder, href) {
    if (!node) return;
    node.textContent = '';
    var target = node;
    if (href && !isPlaceholder) {
      target = el('a');
      target.href = href;
      node.appendChild(target);
    }
    if (isPlaceholder) {
      // Keep the tag on the same line as the last word so it never wraps alone.
      var words = String(text).split(' ');
      var last = words.pop();
      var wrap = el('span', 'ph', words.length ? words.join(' ') + ' ' : '');
      var end = el('span', 'ph-end', last + ' ');
      end.appendChild(phTag());
      wrap.appendChild(end);
      target.appendChild(wrap);
    } else {
      target.textContent = text;
    }
  }

  /* ---------- the Donate idea ----------
     Hidden from visitors until js/site-data.js says otherwise. The private address,
     ?preview=donate, shows it and opens the page there. js/donate.js brings the rider. */
  (function donateIdea() {
    var section = $('[data-donate]');
    var preview = /[?&]preview=donate(&|$)/.test(location.search);
    if (!section || !(data.showDonateButton || preview)) return;
    section.hidden = false;
    var ride = el('script'); // only fetched when the section shows
    ride.src = 'js/donate.js';
    document.body.appendChild(ride);
    if (preview && !location.hash) window.addEventListener('load', function () { section.scrollIntoView({ behavior: 'instant', block: 'center' }); });
  })();

  // "2027-05-15" -> local Date at midnight (avoids the UTC off-by-one).
  function parseDate(iso) {
    var p = String(iso).split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }
  function fmt(d, opts) { return d.toLocaleDateString('en-US', opts); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()); }
  // Local calendar date as YYYY-MM-DD (toISOString would shift it to UTC).
  function isoDate(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }

  var today = new Date();
  today = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  /* ---------- rides ---------- */
  var rides = (data.rides || [])
    .filter(function (r) { return r && /^\d{4}-\d{2}-\d{2}$/.test(r.date); })
    .map(function (r) {
      var d = parseDate(r.date);
      return { date: d, note: r.note || '', past: d < today, isToday: +d === +today };
    })
    .sort(function (a, b) { return a.date - b.date; });

  var next = rides.filter(function (r) { return !r.past; })[0] || null;
  var seasonYear = next ? next.date.getFullYear()
    : (rides.length ? rides[rides.length - 1].date.getFullYear() : today.getFullYear());
  var season = rides.filter(function (r) { return r.date.getFullYear() === seasonYear; });
  var earlier = rides.filter(function (r) { return r.date.getFullYear() < seasonYear; });
  var placeholderDates = !!data.ridesArePlaceholder;
  var hours = data.rideHours || {};

  function icsHref(r) {
    var end = new Date(r.date); end.setDate(end.getDate() + 1);
    var L = data.location || {};
    var loc = (L.address && L.address.text && !L.address.placeholder) ? L.address.text : (L.region || 'Irish Hills, Michigan');
    var ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//IrishHillsMX//Ride Days//EN',
      'BEGIN:VEVENT',
      'UID:ride-' + ymd(r.date) + '@irishhillsmx',
      'DTSTAMP:' + ymd(today) + 'T000000Z',
      'DTSTART;VALUE=DATE:' + ymd(r.date),
      'DTEND;VALUE=DATE:' + ymd(end),
      'SUMMARY:IrishHillsMX ride day',
      'LOCATION:' + loc.replace(/,/g, '\\,'),
      'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');
    return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
  }

  // Hero: next ride block
  (function renderNextRide() {
    var box = $('[data-next-ride]');
    if (!box) return;
    box.textContent = '';
    box.appendChild(el('h2', 'next-ride-label', next && next.isToday ? 'Ride day today' : 'Next ride day'));
    if (!next) {
      box.appendChild(el('p', 'next-ride-date next-ride-date--tba', 'Dates coming soon'));
      return;
    }
    var p = el('p', 'next-ride-date');
    var t = el('time');
    t.dateTime = isoDate(next.date);
    t.textContent = fmt(next.date, { weekday: 'short', month: 'short', day: 'numeric' });
    p.appendChild(t);
    box.appendChild(p);

    var idx = season.indexOf(next) + 1;
    var meta = el('p', 'next-ride-meta');
    // Only count "ride n of N" once the season's dates are confirmed.
    meta.textContent = placeholderDates
      ? seasonYear + ' season · tentative'
      : 'Ride ' + idx + ' of ' + season.length + ' · ' + seasonYear + ' season';
    box.appendChild(meta);

    var heroFees = [];
    (data.fees || []).forEach(function (g) {
      (g.items || []).forEach(function (f) { if (f.inHero) heroFees.push(f); });
    });
    if (heroFees.length) {
      var dl = el('dl', 'next-ride-prices');
      heroFees.forEach(function (f) {
        var row = el('div');
        row.appendChild(el('dt', null, f.heroLabel || f.label));
        row.appendChild(el('dd', null, f.price));
        dl.appendChild(row);
      });
      box.appendChild(dl);
    }
  })();

  // Hero: the five-date run along the bottom of the poster
  (function renderDateRun() {
    var wrap = $('[data-date-run]');
    var list = $('[data-date-run-list]');
    if (!wrap || !list || !season.length) return;
    $('[data-date-run-title]').textContent = seasonYear + ' ride days';
    season.forEach(function (r) {
      var li = el('li', 'run-date' + (r === next ? ' is-next' : '') + (r.past ? ' is-past' : ''));
      var a = el('a');
      a.href = '#ride-' + ymd(r.date);
      a.appendChild(el('span', 'run-month', fmt(r.date, { month: 'short' })));
      a.appendChild(document.createTextNode(' '));
      a.appendChild(el('span', 'run-day', String(r.date.getDate())));
      // Read out after the date you can see, so saying "click Apr 25" works too.
      a.appendChild(el('span', 'visually-hidden', ', ' + fmt(r.date, { weekday: 'long' }) + (r === next ? ' (next ride)' : r.past ? ' (past)' : '')));
      if (r === next) {
        var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('class', 'run-circle');
        svg.setAttribute('viewBox', '0 0 120 100');
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('preserveAspectRatio', 'none');
        var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', 'M66 8C34 6 9 22 8 48c-1 27 25 44 57 43 31-1 49-19 48-43C112 22 92 7 58 9 44 10 31 15 22 22');
        path.setAttribute('pathLength', '1');
        svg.appendChild(path);
        a.appendChild(svg);
      }
      li.appendChild(a);
      list.appendChild(li);
    });
    wrap.hidden = false;
  })();

  // Calendar section
  (function renderCalendar() {
    var list = $('[data-ride-list]');
    if (!list) return;
    var title = $('[data-rides-title]');
    if (title && season.length) title.textContent = seasonYear + ' ride dates';

    var hoursEl = $('[data-ride-hours]');
    fill(hoursEl, hours.text || '', !!hours.placeholder);
    fill($('[data-hours-detail]'), hours.text || '', !!hours.placeholder);

    if (placeholderDates) $('[data-sample-banner]').hidden = false;
    if (!next) $('[data-rides-empty]').hidden = false;

    season.forEach(function (r, i) {
      var state = r === next ? 'is-next' : r.past ? 'is-past' : 'is-upcoming';
      var li = el('li', 'ride ' + state);
      li.id = 'ride-' + ymd(r.date);
      li.setAttribute('data-reveal', '');

      li.appendChild(el('span', 'ride-num', String(i + 1)));

      var when = el('div', 'ride-when');
      var t = el('time', 'ride-date');
      t.dateTime = isoDate(r.date);
      t.textContent = fmt(r.date, { month: 'long', day: 'numeric' });
      when.appendChild(el('span', 'ride-weekday', fmt(r.date, { weekday: 'long' })));
      when.appendChild(t);
      li.appendChild(when);

      var meta = el('div', 'ride-meta');
      // Plain upcoming rides need no tag: the next ride is highlighted and past ones are crossed out.
      var statusText = r.isToday ? 'Today' : r === next ? 'Next ride' : r.past ? 'Past' : '';
      if (statusText) meta.appendChild(el('span', 'ride-status', statusText));
      if (r.note) meta.appendChild(el('span', 'ride-note', r.note));
      li.appendChild(meta);

      if (!r.past) {
        var cal = el('a', 'ride-cal');
        cal.href = icsHref(r);
        cal.download = 'irishhillsmx-ride-' + ymd(r.date) + '.ics';
        cal.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="1.5"/><path d="M4 10h16M9 3v4M15 3v4M12 13v5M9.5 15.5h5"/></svg>';
        cal.appendChild(document.createTextNode('Add to calendar'));
        var vh = el('span', 'visually-hidden', ' for ' + fmt(r.date, { month: 'long', day: 'numeric' }));
        cal.appendChild(vh);
        li.appendChild(cal);
      } else {
        li.appendChild(el('span', 'ride-cal ride-cal--done', 'Done'));
      }
      list.appendChild(li);
    });

    if (earlier.length) {
      var det = $('[data-past-seasons]');
      var pl = $('[data-past-list]');
      earlier.slice().reverse().forEach(function (r) {
        var li = el('li');
        var t = el('time', null, fmt(r.date, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }));
        t.dateTime = isoDate(r.date);
        li.appendChild(t);
        pl.appendChild(li);
      });
      det.hidden = false;
    }
  })();

  // Rider fees
  (function renderFees() {
    var sheet = $('[data-fee-sheet]');
    if (sheet) {
      sheet.textContent = '';
      (data.fees || []).forEach(function (g) {
        var col = el('div', 'price');
        col.appendChild(el('h3', 'price-label', g.group));
        var dl = el('dl', 'fee-list');
        (g.items || []).forEach(function (f) {
          var row = el('div', 'fee');
          row.appendChild(el('dt', 'fee-label', f.label));
          var dd = el('dd', 'fee-value');
          dd.appendChild(el('span', 'price-amount', f.price));
          var per = el('span', 'fee-per');
          fill(per, f.per || '', !!f.placeholder);
          if (f.per || f.placeholder) dd.appendChild(per);
          row.appendChild(dd);
          dl.appendChild(row);
        });
        col.appendChild(dl);
        sheet.appendChild(col);
      });
    }
    var notes = $('[data-price-notes]');
    (data.feeNotes || []).forEach(function (n) {
      var li = el('li');
      fill(li, n.text, !!n.placeholder);
      notes.appendChild(li);
    });
  })();

  // Location + contact
  (function renderContact() {
    var loc = data.location || {};
    var c = data.contact || {};
    if (loc.region) $all('[data-region]').forEach(function (n) { n.textContent = loc.region; });
    var addr = loc.address || {};
    fill($('[data-address]'), addr.text || '', !!addr.placeholder);
    fill($('[data-contact-address]'), addr.placeholder ? (loc.region || '') : addr.text, false);

    var q = loc.mapsQuery || loc.region || 'Irish Hills, Michigan';
    var url = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
    $all('[data-directions]').forEach(function (a) { a.href = url; });
    if (!loc.mapsQueryIsExact) $('[data-directions-note]').hidden = false;

    // Each contact row hides itself when its text is left empty in site-data.js.
    function contactRow(key, item, autoLink) {
      item = item || {};
      var row = $('[data-contact-row="' + key + '"]');
      if (!item.text) { if (row) row.hidden = true; return; }
      if (row) row.hidden = false;
      fill($('[data-contact="' + key + '"]'), item.text, !!item.placeholder, item.link || autoLink(item.text));
    }
    contactRow('group', c.facebookGroup, function () { return null; });
    contactRow('facebook', c.facebook, function () { return null; });
    contactRow('phone', c.phone, function (t) { return 'tel:' + String(t).replace(/[^\d+]/g, ''); });
    contactRow('email', c.email, function (t) { return 'mailto:' + t; });
    var group = c.facebookGroup || {};
    $all('[data-group-link]').forEach(function (a) {
      if (group.link) a.href = group.link; else a.hidden = true;
    });
  })();

  // Meet the crew
  (function renderCrew() {
    var list = $('[data-crew-list]');
    var crew = data.crew || [];
    if (!list) return;
    if (!crew.length) { var sec = $('#crew'); if (sec) sec.hidden = true; return; }
    crew.forEach(function (m) {
      var li = el('li', 'crew-member');
      var photo = el('div', 'crew-photo');
      if (m.photo) {
        photo.className = 'crew-photo print print--scroll';
        photo.setAttribute('data-reveal', '');
        var img = el('img');
        img.src = m.photo; img.alt = 'Portrait of ' + m.name; img.loading = 'lazy';
        img.width = 400; img.height = 400;
        photo.appendChild(img);
      } else {
        photo.classList.add('crew-photo--empty');
        photo.setAttribute('aria-hidden', 'true');
        var initials = String(m.name || '').split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 2);
        photo.appendChild(m.placeholder ? el('span', null, 'Photo') : el('span', 'crew-initials', initials));
      }
      li.appendChild(photo);
      var body = el('div', 'crew-body');
      var name = el('h3', 'crew-name');
      fill(name, m.name || '', !!m.placeholder);
      if (m.role) body.appendChild(el('p', 'crew-role', m.role));
      body.insertBefore(name, body.firstChild);
      if (m.note) body.appendChild(el('p', 'crew-note', m.note));
      li.appendChild(body);
      list.appendChild(li);
    });
  })();

  var yr = $('[data-year]');
  if (yr) yr.textContent = String(new Date().getFullYear());

  /* ---------- mobile menu ---------- */
  (function menu() {
    var btn = $('.menu-toggle');
    var nav = $('#nav-list');
    if (!btn || !nav) return;
    function setOpen(open) {
      btn.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
    }
    btn.addEventListener('click', function () {
      setOpen(btn.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        btn.focus();
      }
    });
  })();

  /* ---------- the print: hero ink pulls into registration ---------- */
  requestAnimationFrame(function () {
    requestAnimationFrame(function () { root.classList.add('is-printed'); });
  });

  /* ---------- hero reel ----------
     Starts only after the page has loaded, so the video never competes with the
     page for bandwidth. Reduced motion or Data Saver: the poster stays, and the
     button offers Play. It can always be paused (WCAG 2.2.2), and it pauses
     itself while it's scrolled out of view or in a tab nobody is looking at. It
     always starts muted: browsers insist on that, and so do people. If the video can't load at all (a browser
     that can't play it, or the page opened as a file instead of from a server),
     the poster stays and the buttons go away. */
  (function heroReel() {
    var fig = $('[data-hero-reel]');
    var video = fig && $('video', fig);
    var controls = fig && $('[data-reel-controls]', fig);
    if (!video || !controls || typeof video.play !== 'function') return;
    var btn = $('[data-reel-toggle]', controls), label = $('[data-reel-label]', btn);
    var soundBtn = $('[data-reel-sound]', controls), soundLabel = $('[data-reel-sound-label]', soundBtn);
    var saveData = !!(navigator.connection && navigator.connection.saveData);
    var held = reduceMotion || saveData; // true while the visitor (or their settings) wants it stopped
    var inView = true, away = false; // away: paused by us because nobody can see it

    function show(playing) {
      fig.setAttribute('data-state', playing ? 'playing' : 'paused');
      label.textContent = playing ? 'Pause reel' : 'Play reel';
    }
    function play() {
      var p = video.play();
      // autoplay can still be refused (iOS Low Power Mode): fall back to the Play button
      if (p && p.catch) p.catch(function (err) {
        if (err && err.name === 'AbortError') return; // paused again before it got going
        if (!video.muted) { video.muted = true; play(); return; } // or it's only the sound that was refused
        held = true; show(false);
      });
      // Asked to play, and a moment later there's still no file it can use
      setTimeout(function () { if (video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) unavailable(); }, 1500);
    }
    video.addEventListener('playing', function () { fig.classList.add('has-frames'); show(true); });
    video.addEventListener('pause', function () { if (!away) show(false); });
    video.addEventListener('volumechange', function () {
      fig.setAttribute('data-sound', video.muted ? 'off' : 'on');
      soundLabel.textContent = video.muted ? 'Unmute' : 'Mute';
    });
    soundBtn.addEventListener('click', function () { video.muted = !video.muted; });
    // Some browsers (VS Code's, for one) play the MP4's picture but can't play its sound. No button there, not a dead one.
    video.addEventListener('loadedmetadata', function () {
      soundBtn.hidden = /\.mp4$/.test(video.currentSrc) && !video.canPlayType('audio/mp4; codecs="mp4a.40.2"');
    });
    function unavailable() { held = true; controls.hidden = true; }
    btn.addEventListener('click', function () {
      if (video.error) video.load(); // it broke off part-way: fetch it again
      if (video.paused || video.error) { held = false; play(); }
      else { held = true; video.pause(); }
    });
    video.addEventListener('error', function () { show(false); });
    show(false);
    controls.hidden = false;
    // The browser tries each <source> in order, so an error on the last one means none of them work.
    var sources = $all('source', video);
    if (sources.length) sources[sources.length - 1].addEventListener('error', unavailable);

    function start() { if (!held) play(); }
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start);

    function look() {
      var seen = inView && !document.hidden;
      if (!seen && !video.paused) { away = true; video.pause(); }
      else if (seen && away) { away = false; if (!held) play(); }
    }
    document.addEventListener('visibilitychange', look);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) { inView = entries[entries.length - 1].isIntersecting; look(); }).observe(fig);
    }
  })();

  /* ---------- print as you arrive ----------
     Anything marked data-reveal waits until it scrolls into view, then css plays its one
     print move: an ink pull, a stamp, a rule being drawn. Whatever is already on screen at
     load stays put. data-reveal="30" waits until it's 30% of the way up the screen. */
  var canReveal = !reduceMotion && 'IntersectionObserver' in window;
  var watchers = {};
  function reveal(node) {
    node.classList.add('is-in');
    Object.keys(watchers).forEach(function (k) { watchers[k].unobserve(node); });
  }
  function watcher(up) {
    if (!watchers[up]) {
      watchers[up] = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) reveal(en.target); });
      }, { rootMargin: '0px 0px -' + up + '% 0px' });
    }
    return watchers[up];
  }
  if (canReveal) {
    var desktop = window.matchMedia('(min-width: 64em)').matches;

    // Headings print in two passes: the second ink first, a little out of register, then the
    // main ink pulled over it. The words are only in the page once; the second plate is css.
    $all('.section-title, .contact-title, #lap-title').forEach(function (h) {
      var plate = el('span', 'plate');
      while (h.firstChild) plate.appendChild(h.firstChild);
      h.appendChild(plate);
      h.classList.add('two-plate');
      h.setAttribute('data-plate', plate.textContent);
      if (!h.matches('.contact-title')) h.setAttribute('data-reveal', '14'); // the starting gate reveals that one
    });
    // On computers the About section starts as the bare photo, then its green is pulled across.
    if (desktop) {
      $('#about').setAttribute('data-reveal', '38');
      $('#about-title').setAttribute('data-reveal', '42');
    }
    $all('.fee').forEach(function (f) { f.setAttribute('data-reveal', ''); }); // no waiting: a price must never look missing
    $all('.price').forEach(function (col, i) { col.style.setProperty('--i', i); });
    $all('.expect-list > div, .info-block').forEach(function (b) { b.setAttribute('data-reveal', ''); });
    $all('.expect-list > div').forEach(function (b, i) { b.style.setProperty('--i', i); });
    $all('.crew-member').forEach(function (m, i) { m.style.setProperty('--i', i % 2); });
    $all('.merch-stamp').forEach(function (s) { s.setAttribute('data-reveal', '12'); });

    // Measure everything first, then change it: doing both in turn makes the browser lay the
    // whole page out again for every item.
    var waiting = $all('[data-reveal]'), fold = window.innerHeight;
    var tops = waiting.map(function (n) { return n.getBoundingClientRect().top; });
    waiting.forEach(function (n, i) {
      if (tops[i] < fold) { n.classList.add('is-in'); return; }
      n.classList.add('will-reveal');
      watcher(n.getAttribute('data-reveal') || '8').observe(n);
    });
  }

  /* ---------- the starting gate ----------
     One long, low gate runs right across the screen with "See you at the gate." lined up behind
     it, like a full 40-rider start. Once you're there it holds for a beat, drops all at once,
     and the heading prints. The words can be read over it throughout, and it stays lying flat. */
  (function startingGate() {
    var title = $('.contact-title'), gate = $('[data-gate]');
    if (!title || !gate) return;
    function build() { // at least 40 gates, and always enough to run off both sides of the screen
      var hoop = parseFloat(getComputedStyle(gate).height) * 2.09 || 60;
      var need = Math.max(40, 2 * Math.ceil(window.innerWidth / hoop / 2) + 2);
      for (var n = gate.children.length; n < need; n++) {
        var arm = el('i');
        arm.style.setProperty('--late', Math.random().toFixed(2)); // a rattle, not a wave: they share one lever
        gate.appendChild(arm);
      }
    }
    build();
    window.addEventListener('resize', build);
    if (!canReveal || title.getBoundingClientRect().top < window.innerHeight) return;
    title.classList.add('will-reveal');
    gate.classList.add('is-up');
    var arrive = new IntersectionObserver(function (entries) {
      if (!entries[entries.length - 1].isIntersecting) return;
      arrive.disconnect();
      setTimeout(function () { gate.classList.add('is-dropping'); title.classList.add('is-in'); }, 600);
    }, { threshold: 0.6, rootMargin: '0px 0px -14% 0px' });
    arrive.observe(title);
  })();

  /* ---------- where you are ----------
     Marks the section you're reading in the menu. On computers an orange mark also slides
     along the masthead's black rule to sit under that link. */
  (function whereYouAre() {
    var bar = $('.masthead');
    if (!bar || !('IntersectionObserver' in window)) return;
    var links = {}, current = null;
    $all('.nav-list a').forEach(function (a) { links[a.hash.slice(1)] = a; });
    links.lap = links.about; // the lap is part of "The track"
    var mark = el('span', 'nav-mark');
    mark.setAttribute('aria-hidden', 'true');
    bar.appendChild(mark);
    function place(from) {
      if (!current) { mark.style.transform = mark.style.transform.replace(/scaleX\(.*\)/, 'scaleX(0)'); return; }
      var a = current.getBoundingClientRect();
      var x = 'translateX(' + (a.left - bar.getBoundingClientRect().left).toFixed(1) + 'px) ';
      if (from === 'none') { // nothing was marked, so grow the mark in place instead of sliding it over
        mark.style.transition = 'none';
        mark.style.transform = x + 'scaleX(0)';
        void mark.offsetWidth;
        mark.style.transition = '';
      }
      mark.style.transform = x + 'scaleX(' + (a.width / 100).toFixed(4) + ')'; // the mark is 100px wide
    }
    var reading = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var link = links[en.target.id] || null, was = current;
        if (link === was) return;
        if (was) was.removeAttribute('aria-current');
        if (link) link.setAttribute('aria-current', 'true');
        current = link;
        place(was ? '' : 'none');
      });
    }, { rootMargin: '-45% 0px -54% 0px' });
    $all('main > section').forEach(function (s) { reading.observe(s); });
    window.addEventListener('resize', function () { place(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (current) place(); });
  })();

  /* ---------- track photo pan ----------
     On a computer, the About section's background photo follows the mouse
     anywhere in the window: mouse toward the right of the screen shows more of
     the right side of the track, left shows the left, and up and down shift it a
     little. It glides after the mouse and eases back to centre when the mouse
     leaves the window. It only runs while the section is on screen. Phones,
     tablets and reduced motion keep the still photo (see css, ".about-bg"). */
  (function trackPan() {
    var fig = $('[data-pan]');
    if (!fig || reduceMotion) return;
    var img = $('img', fig);
    var section = fig.parentNode;
    var desk = window.matchMedia('(min-width: 64em) and (hover: hover) and (pointer: fine)');
    // Sideways, the photo slides across the whole panorama (object-position uses the width the
    // crop hides) and also shifts within its zoom. Translate ranges are % of the photo's box and
    // stay inside the spare room the zoom leaves on each side ((zoom - 1) / 2), so no edge shows.
    // On wide screens the crop hides little or no width, so zoom in more to keep the pan visible.
    var RATIO = 2400 / 1351;
    var zoom = 1.2, rangeX = 9, RANGE_Y = 3.5;
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, onScreen = false;

    function measure() {
      var r = section.getBoundingClientRect();
      var hidden = (Math.max(r.width, r.height * RATIO) - r.width) / 2 / r.width; // share of width cropped off each side
      if (hidden >= 0.06) { zoom = 1.2; rangeX = 9; } else { zoom = 1.3; rangeX = 13; }
    }
    function apply() {
      img.style.objectPosition = (50 + cx * 50).toFixed(2) + '% 50%';
      img.style.transform = 'translate3d(' + (-cx * rangeX).toFixed(3) + '%,' + (-cy * RANGE_Y).toFixed(3) + '%,0) scale(' + zoom + ')';
    }
    function draw() {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      apply();
      raf = (onScreen && (Math.abs(tx - cx) > 0.0005 || Math.abs(ty - cy) > 0.0005)) ? requestAnimationFrame(draw) : 0;
    }
    function aim(x, y) {
      tx = x; ty = y;
      if (!raf && onScreen && desk.matches) raf = requestAnimationFrame(draw);
    }
    function setMode() {
      fig.classList.toggle('is-panning', desk.matches);
      if (desk.matches) { measure(); apply(); }
      else { img.style.transform = ''; img.style.objectPosition = ''; tx = ty = cx = cy = 0; }
    }
    setMode();
    if (desk.addEventListener) desk.addEventListener('change', setMode);
    window.addEventListener('resize', function () { if (desk.matches) { measure(); apply(); } });

    window.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch' || !desk.matches) return;
      aim((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    }, { passive: true });
    document.addEventListener('mouseout', function (e) { if (!e.relatedTarget) aim(0, 0); });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        onScreen = entries[0].isIntersecting;
        if (onScreen && desk.matches) { measure(); aim(tx, ty); }
      }).observe(section);
    } else {
      onScreen = true;
    }
  })();

  /* ---------- look around (phones and tablets) ----------
     The track panorama in the About section is wider than the phone. It opens on
     the middle of the track; swiping sideways looks around it. The hint fades
     after the first swipe, and the orange bar shows which part is in view. */
  (function lookAround() {
    var fig = $('[data-look]');
    if (!fig) return;
    var sc = $('.look-scroll', fig), img = $('img', sc), fill = $('.look-bar-fill', fig);
    var start = null;
    function bar() {
      var max = sc.scrollWidth - sc.clientWidth;
      var shown = sc.scrollWidth ? sc.clientWidth / sc.scrollWidth : 1;
      fill.style.width = (shown * 100) + '%';
      fill.style.left = (max > 0 ? (sc.scrollLeft / max) * (1 - shown) * 100 : 0) + '%';
    }
    function centre() {
      if (!sc.clientWidth) return; // hidden on computers
      sc.scrollLeft = (sc.scrollWidth - sc.clientWidth) / 2;
      start = sc.scrollLeft;
      bar();
    }
    if (img.complete && img.naturalWidth) centre(); else img.addEventListener('load', centre);

    // The first time it comes into view, the photo glides to the middle from one side, which
    // shows there's more of it to see. Touching it stops the glide.
    if (canReveal) {
      var glide = 0;
      var stop = function () { if (glide) { cancelAnimationFrame(glide); glide = 0; start = sc.scrollLeft; } };
      ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach(function (type) { sc.addEventListener(type, stop, { passive: true }); });
      var firstLook = new IntersectionObserver(function (entries) {
        if (!entries[entries.length - 1].isIntersecting || start === null) return;
        firstLook.disconnect();
        if (fig.classList.contains('is-moved')) return;
        var max = sc.scrollWidth - sc.clientWidth, began = 0;
        start = null; // the glide isn't the visitor's own swipe, so the hint stays up
        glide = requestAnimationFrame(function step(now) {
          began = began || now;
          var t = Math.min((now - began) / 1700, 1);
          sc.scrollLeft = max * (0.5 - 0.34 * Math.pow(1 - t, 4));
          if (t < 1) { glide = requestAnimationFrame(step); return; }
          glide = 0; start = sc.scrollLeft;
        });
      }, { threshold: 0.45 });
      firstLook.observe(fig);
    }
    sc.addEventListener('scroll', function () {
      bar();
      if (start !== null && Math.abs(sc.scrollLeft - start) > 24) fig.classList.add('is-moved');
    }, { passive: true });
    window.addEventListener('resize', bar);
  })();

  /* ---------- page jumps ----------
     A link to a faraway section pulls it across the screen like a fresh print: the old page
     is wiped away, a band of orange ink follows, and the new section comes out from under it
     (see css, "Page jumps"). Nearby links, and browsers without view transitions, scroll
     smoothly as normal. Links to a ride date also show which row they landed on. */
  (function jumps() {
    if (reduceMotion) return;
    var list = $('[data-ride-list]');
    var latest = null;

    // Print the whole list at once so its entrance doesn't compete with the landing.
    function printList() {
      list.classList.add('is-jumping');
      $all('.ride.will-reveal', list).forEach(reveal);
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { list.classList.remove('is-jumping'); });
      });
      $all('.ride.is-landed', list).forEach(function (r) { r.classList.remove('is-landed'); });
    }
    function land(row) {
      void row.offsetWidth; // restart the animation on repeat clicks
      row.classList.add('is-landed');
    }
    // Runs once the smooth scroll has actually arrived.
    function afterScroll(fn) {
      var done = false;
      function once() {
        if (done) return;
        done = true;
        window.removeEventListener('scrollend', once);
        fn();
      }
      window.addEventListener('scrollend', once);
      setTimeout(once, 1000);
    }

    // While the ink is moving, the browser sends every click to the page itself. So finish the
    // wipe at once, and hand the click to whatever is really under the pointer.
    function passOn(e) {
      latest.skipTransition();
      latest.finished.then(function () {
        var under = document.elementFromPoint(e.clientX, e.clientY);
        var control = under && under.closest('a, button, summary');
        if (control) control.click();
      });
    }

    document.addEventListener('click', function (e) {
      if (e.target === root && root.hasAttribute('data-jump')) { passOn(e); return; }
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest('a[href^="#"]');
      var target = a && !a.classList.contains('skip-link') && document.getElementById(a.hash.slice(1));
      if (!target) return;
      var row = target.classList.contains('ride') ? target : null;
      if (row) printList();

      var distance = target.getBoundingClientRect().top;
      if (!document.startViewTransition || Math.abs(distance) < window.innerHeight * 1.2) {
        if (row) afterScroll(function () { land(row); });
        return;
      }
      e.preventDefault();
      // If the page is still gliding from the last link or the Tab key, stop it here. Otherwise
      // that glide finishes after the jump and drags the page away from where it landed.
      window.scrollTo({ top: window.scrollY, behavior: 'instant' });
      if (location.hash !== a.hash) history.pushState(null, '', a.hash);
      root.setAttribute('data-jump', distance < 0 ? 'back' : 'on');
      var wipe = latest = document.startViewTransition(function () {
        target.scrollIntoView({ behavior: 'instant', block: 'start' });
        // Move the keyboard along too, as a normal link would.
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      });
      function over() {
        if (latest === wipe) root.removeAttribute('data-jump');
        if (row) land(row);
      }
      wipe.ready.catch(function () {}); // skipped, e.g. by a second click: the jump itself still happens
      wipe.finished.then(over, over);
    });
  })();
})();
