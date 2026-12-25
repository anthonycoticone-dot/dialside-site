// Dialside site script. No third-party code except the Cloudflare visit counter (in the HTML).
// Visitor text only ever goes into the text message and is shown with textContent.
(function () {
  'use strict';

  var PHONE = '+12895130941';
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Bench hours (Toronto time) ---------- */
  function torontoNow() {
    // Read the parts of the current time in Toronto, whatever the visitor's own time zone.
    var parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Toronto', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23'
    }).formatToParts(new Date());
    var out = {};
    parts.forEach(function (p) { out[p.type] = p.value; });
    return { date: new Date(Date.UTC(+out.year, out.month - 1, +out.day)), hour: parseInt(out.hour, 10) % 24 + parseInt(out.minute, 10) / 60 };
  }
  function hoursFor(day) { return (day === 0 || day === 6) ? [8, 15] : [18, 22]; }
  // Closed on Ontario's public holidays. Worked out for any year; delete a line to open that day.
  function isHoliday(date) {
    var y = date.getUTCFullYear(), m = date.getUTCMonth() + 1, d = date.getUTCDate(), wd = date.getUTCDay();
    var is = function (mm, dd) { return m === mm && d === dd; };
    var nthMonday = function (mm, n) { return m === mm && wd === 1 && Math.ceil(d / 7) === n; };
    return is(1, 1) ||                                    // New Year's Day
      nthMonday(2, 3) ||                                  // Family Day
      date.getTime() === easter(y) - 2 * DAY ||           // Good Friday
      (m === 5 && wd === 1 && d >= 18 && d <= 24) ||      // Victoria Day
      is(7, 1) ||                                         // Canada Day
      nthMonday(9, 1) ||                                  // Labour Day
      nthMonday(10, 2) ||                                 // Thanksgiving
      is(12, 25) ||                                       // Christmas Day
      is(12, 26);                                         // Boxing Day
  }
  var DAY = 864e5;
  function easter(y) { // Easter Sunday (Gregorian calendar)
    var a = y % 19, b = Math.floor(y / 100), c = y % 100;
    var h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
    var l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7;
    var k = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
    return Date.UTC(y, Math.floor(k / 31) - 1, k % 31 + 1);
  }
  // The next day the bench is open, after the given one: "Tomorrow At 8 AM" or "Sunday At 8 AM".
  function nextOpen(date) {
    var names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var n = 1, next = new Date(date.getTime() + DAY);
    while (isHoliday(next)) { n++; next = new Date(next.getTime() + DAY); }
    var day = next.getUTCDay();
    return (n === 1 ? 'Tomorrow' : names[day]) + ' At ' + fmt(hoursFor(day)[0]);
  }
  function fmt(h) { return (h % 12 || 12) + (h < 12 ? ' AM' : ' PM'); }

  function benchStatus() {
    try {
      var t = torontoNow();
      if (isNaN(t.date.getTime()) || isNaN(t.hour)) throw new Error('bad time');
      if (isHoliday(t.date)) return { open: false, text: 'Closed Until ' + nextOpen(t.date).split(' At ')[0] };
      var oc = hoursFor(t.date.getUTCDay());
      if (t.hour >= oc[0] && t.hour < oc[1]) return { open: true, text: 'Open Now · Until ' + fmt(oc[1]) };
      if (t.hour < oc[0]) return { open: false, text: (oc[0] >= 17 ? 'Opens Tonight At ' : 'Opens Today At ') + fmt(oc[0]) };
      return { open: false, text: 'Opens ' + nextOpen(t.date) };
    } catch (e) {
      return null; // keep the plain hours already in the page
    }
  }

  function paintStatus() {
    var s = benchStatus();
    if (!s) return;
    document.querySelectorAll('[data-status]').forEach(function (el) { el.textContent = s.text; });
    document.querySelectorAll('[data-dot]').forEach(function (el) {
      el.classList.toggle('is-open', s.open);
      el.classList.toggle('pulse', s.open && !reduceMotion);
    });
  }

  /* ---------- Live Google rating from rating.json ---------- */
  function loadRating() {
    var box = document.querySelector('[data-rating]');
    if (!box || !window.fetch) return;
    fetch('rating.json', { cache: 'no-cache', credentials: 'omit' })
      .then(function (r) { if (!r.ok) throw new Error('no file'); return r.json(); })
      .then(function (d) {
        var rating = d && d.rating;
        var count = d && d.userRatingCount;
        // Only two numbers, both in a sane range. Anything else: show nothing.
        if (typeof rating !== 'number' || !isFinite(rating) || rating < 1 || rating > 5) return;
        if (typeof count !== 'number' || !isFinite(count) || count < 1 || count > 100000 || Math.floor(count) !== count) return;
        var shown = rating.toFixed(1);
        box.querySelector('[data-rating-value]').textContent = shown;
        box.querySelector('[data-rating-count]').textContent = count + (count === 1 ? ' Google Review' : ' Google Reviews');
        box.setAttribute('aria-label', 'Rated ' + shown + ' out of 5 from ' + count + ' Google reviews (opens in a new tab)');
        box.hidden = false;
        showReviews(d.reviews);
      })
      .catch(function () { /* stay hidden */ });
  }

  /* ---------- Google reviews from rating.json ---------- */
  // Real Google reviews only (the daily workflow copies them). Shown with textContent, never as HTML.
  function showReviews(list) {
    var section = document.querySelector('[data-reviews]');
    var holder = document.querySelector('[data-review-list]');
    if (!section || !holder || !Array.isArray(list)) return;
    var shown = 0;
    list.slice(0, 3).forEach(function (r) {
      if (!r || typeof r.text !== 'string' || typeof r.author !== 'string') return;
      var stars = Math.round(Number(r.rating));
      if (!(stars >= 4 && stars <= 5)) return;
      var text = r.text.replace(/\s+/g, ' ').trim();
      if (text.length < 20) return;
      if (text.length > 260) text = text.slice(0, 257).replace(/\s+\S*$/, '') + '…';
      var fig = document.createElement('figure');
      fig.className = 'review';
      var st = document.createElement('span');
      st.className = 'review-stars';
      st.setAttribute('aria-label', stars + ' out of 5 stars');
      st.textContent = '★★★★★'.slice(0, stars);
      var q = document.createElement('blockquote');
      q.className = 'review-text';
      q.textContent = '“' + text + '”';
      var by = document.createElement('figcaption');
      by.className = 'review-by';
      var when = typeof r.when === 'string' ? r.when.slice(0, 30) : '';
      by.textContent = r.author.slice(0, 40) + ' · Google Review' + (when ? ' · ' + when : '');
      fig.appendChild(st); fig.appendChild(q); fig.appendChild(by);
      holder.appendChild(fig);
      shown++;
    });
    if (shown) section.hidden = false;
  }

  /* ---------- Price Check text builder ---------- */
  var CATALOG = {
    battery: { label: 'Battery Change', step: 'Step 2 · Which Back Does It Have?', noun: 'a battery change', multi: true },
    bracelet: { label: 'Bracelet Fitting', step: 'Step 2 · What Kind Of Links?', noun: 'a bracelet fitting', multi: true },
    gasket: { label: 'Gasket Replacement', step: 'Step 2 · Confirm', noun: 'a gasket replacement', multi: false },
    service: { label: 'Full Service & Repairs', step: 'Step 2 · Confirm', noun: 'a repair', multi: false }
  };

  var ORDER = ['battery', 'bracelet', 'gasket', 'service'];

  // "$20" -> [20,20], "$20–40" -> [20,40], "Free Quote" -> null
  function parsePrice(txt) {
    var m = String(txt).match(/\$(\d+)(?:\s*[–-]\s*\$?(\d+))?/);
    if (!m) return null;
    var lo = parseInt(m[1], 10);
    return [lo, m[2] ? parseInt(m[2], 10) : lo];
  }

  function joinList(items) {
    if (items.length < 2) return items.join('');
    return items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1];
  }

  function initPriceCheck() {
    var root = document.getElementById('price-check');
    if (!root) return;
    var chips = root.querySelectorAll('[data-svc]');
    var groups = root.querySelectorAll('[data-group]');
    var subLabels = root.querySelectorAll('[data-sublabel]');
    var step2 = root.querySelector('[data-step2]');
    var watchInput = root.querySelector('[data-watch]');
    var priceLabelEl = root.querySelector('[data-price-label]');
    var priceEl = root.querySelector('[data-price]');
    var summaryEl = root.querySelector('[data-summary]');
    var msgEl = root.querySelector('[data-message]');
    var smsEl = root.querySelector('[data-sms]');
    var announceEl = root.querySelector('[data-announce]');
    // Which services are picked, and the chosen option for each.
    var state = { picked: { battery: true }, opt: {}, handoff: '', when: '' };
    var handoffBtns = root.querySelectorAll('[data-handoff]');
    var whenBtns = root.querySelectorAll('[data-when]');
    var HANDOFF = { drop: " I'd like to drop it off in Bolton.", pickup: ' Can you pick it up or deliver?' };
    var WHEN = { weekday: ' A weekday evening works best for me.', sat: ' Saturday works best for me.', sun: ' Sunday works best for me.' };

    function groupFor(svc) { return root.querySelector('[data-group="' + svc + '"]'); }
    function optFor(svc) {
      var g = groupFor(svc);
      return (state.opt[svc] && g.querySelector('[data-opt="' + state.opt[svc] + '"]')) || g.querySelector('[data-opt]');
    }
    function pickedList() { return ORDER.filter(function (k) { return state.picked[k]; }); }

    function cleanWatch(v) {
      // Plain text only: drop control characters, squash spaces, cap the length.
      return String(v || '').replace(/[\u0000-\u001F\u007F<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);
    }

    function render(announce) {
      var list = pickedList();
      var many = list.length > 1;
      chips.forEach(function (c) { c.setAttribute('aria-pressed', state.picked[c.dataset.svc] ? 'true' : 'false'); });
      groups.forEach(function (g) { g.hidden = !state.picked[g.dataset.group]; });
      subLabels.forEach(function (l) { l.hidden = !many || !state.picked[l.dataset.sublabel]; });
      step2.textContent = many ? 'Step 2 · Pick The Details' : CATALOG[list[0]].step;

      var lo = 0, hi = 0, hasPriced = false, needsQuote = false, needsPhoto = false;
      var nouns = [], summary = [];
      list.forEach(function (k) {
        var svc = CATALOG[k];
        var optBtn = optFor(k);
        groupFor(k).querySelectorAll('[data-opt]').forEach(function (b) { b.setAttribute('aria-pressed', b === optBtn ? 'true' : 'false'); });
        var optName = optBtn.querySelector('.opt-name').textContent;
        var isUnsure = optBtn.dataset.opt === 'unsure';
        var range = parsePrice(optBtn.querySelector('.opt-price').textContent);
        if (range) { lo += range[0]; hi += range[1]; hasPriced = true; } else { needsQuote = true; }
        if (isUnsure || k === 'service') needsPhoto = true;
        nouns.push(svc.noun + (svc.multi && !isUnsure ? ' (' + optName.toLowerCase() + ')' : ''));
        summary.push(svc.multi ? svc.label + ' · ' + optName : svc.label);
      });

      var price;
      if (!hasPriced) price = 'Free Quote';
      else price = '$' + lo + (hi > lo ? '–' + hi : '') + (needsQuote ? ' + Quote' : '');

      var watch = cleanWatch(watchInput.value);
      var message = 'Hi Anthony, I\'d like a quote for ' + joinList(nouns) + '.' +
        (watch ? ' My watch is a ' + watch + '.' : '') +
        (needsPhoto ? ' I can send a photo.' : '') +
        (HANDOFF[state.handoff] || '') + (WHEN[state.when] || '');
      handoffBtns.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.handoff === state.handoff ? 'true' : 'false'); });
      whenBtns.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.when === state.when ? 'true' : 'false'); });

      priceLabelEl.textContent = many ? 'Your Total' : 'Your Price';
      priceEl.textContent = price;
      summaryEl.textContent = summary.join(' + ');
      msgEl.textContent = message;
      // "?&body=" is read by both iPhone and Android texting apps.
      smsEl.setAttribute('href', 'sms:' + PHONE + '?&body=' + encodeURIComponent(message));
      if (announce) announceEl.textContent = (many ? 'Your total: ' : 'Your price: ') + price + '. ' + summaryEl.textContent + '.';
    }

    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        var k = c.dataset.svc;
        if (state.picked[k] && pickedList().length === 1) return; // always keep one picked
        state.picked[k] = !state.picked[k];
        render(true);
      });
    });
    root.querySelectorAll('[data-opt]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.opt[b.closest('[data-group]').dataset.group] = b.dataset.opt;
        render(true);
      });
    });
    // Step 4: one pick per row; tap the picked one again to clear it.
    handoffBtns.forEach(function (b) {
      b.addEventListener('click', function () { state.handoff = state.handoff === b.dataset.handoff ? '' : b.dataset.handoff; render(false); });
    });
    whenBtns.forEach(function (b) {
      b.addEventListener('click', function () { state.when = state.when === b.dataset.when ? '' : b.dataset.when; render(false); });
    });
    watchInput.addEventListener('input', function () { render(false); });
    render(false);
  }

  // Hero photo: a different watch on the bench each visit (Vacheron stays if JS is off).
  var BENCH = [
    { src: 'photos/hero-vacheron-overseas.jpg', w: 1100, h: 1467, pos: 'center 45%', name: 'Vacheron Constantin Overseas', alt: 'Vacheron Constantin Overseas with a pink dial, held in a gloved hand at the Dialside bench' },
    { src: 'photos/work-rolex-datejust.jpg', w: 800, h: 1295, pos: 'center 50%', name: 'Rolex Datejust', alt: 'Rolex Datejust, two-tone with diamond bezel' },
    { src: 'photos/work-tissot-prx.jpg', w: 800, h: 1568, pos: 'center 62%', name: 'Tissot PRX Powermatic 80', alt: 'Tissot PRX Powermatic 80 with blue dial on a blue rubber strap' },
    { src: 'photos/work-hamilton-khaki.jpg', w: 800, h: 624, pos: 'center 50%', name: 'Hamilton Khaki Automatic', alt: 'Hamilton Khaki Automatic on the wrist, black rubber strap' },
    { src: 'photos/work-movado-series800.jpg', w: 800, h: 1576, pos: 'center 48%', name: 'Movado Series 800', alt: 'Movado Series 800 with black dial on a rubber strap' },
    { src: 'photos/work-timex-indiglo.jpg', w: 800, h: 1592, pos: 'center 55%', name: 'Timex Indiglo', alt: 'Timex Indiglo with gold expansion bracelet' }
  ];
  function pickBench() {
    var img = document.querySelector('[data-bench-img]');
    var name = document.querySelector('[data-bench-name]');
    if (!img || !name) return;
    var last = -1;
    try { last = parseInt(sessionStorage.getItem('benchPick'), 10); } catch (e) {}
    var i = Math.floor(Math.random() * BENCH.length);
    if (i === last) i = (i + 1) % BENCH.length; // no repeat on reload
    try { sessionStorage.setItem('benchPick', String(i)); } catch (e) {}
    var b = BENCH[i];
    if (i === 0) return; // already in the HTML
    img.width = b.w; img.height = b.h;
    img.style.objectPosition = b.pos;
    img.alt = b.alt;
    img.src = b.src;
    name.textContent = b.name;
  }

  function start() {
    pickBench();
    paintStatus();
    setInterval(paintStatus, 60000);
    loadRating();
    initPriceCheck();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
