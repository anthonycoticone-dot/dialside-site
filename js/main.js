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
      timeZone: 'America/Toronto', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23'
    }).formatToParts(new Date());
    var out = {};
    parts.forEach(function (p) { out[p.type] = p.value; });
    var days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return { day: days[out.weekday], hour: parseInt(out.hour, 10) % 24 + parseInt(out.minute, 10) / 60 };
  }
  function hoursFor(day) { return (day === 0 || day === 6) ? [8, 15] : [18, 22]; }
  function fmt(h) { return (h % 12 || 12) + (h < 12 ? ' AM' : ' PM'); }

  function benchStatus() {
    try {
      var t = torontoNow();
      if (isNaN(t.day) || isNaN(t.hour)) throw new Error('bad time');
      var oc = hoursFor(t.day);
      if (t.hour >= oc[0] && t.hour < oc[1]) return { open: true, text: 'Open Now · Until ' + fmt(oc[1]) };
      if (t.hour < oc[0]) return { open: false, text: (oc[0] >= 17 ? 'Opens Tonight At ' : 'Opens Today At ') + fmt(oc[0]) };
      return { open: false, text: 'Opens Tomorrow At ' + fmt(hoursFor((t.day + 1) % 7)[0]) };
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
      })
      .catch(function () { /* stay hidden */ });
  }

  /* ---------- Price Check text builder ---------- */
  var CATALOG = {
    battery: { label: 'Battery Change', step: 'Step 2 · Which Back Does It Have?', noun: 'a battery change', multi: true },
    bracelet: { label: 'Bracelet Fitting', step: 'Step 2 · What Kind Of Links?', noun: 'a bracelet fitting', multi: true },
    gasket: { label: 'Gasket Replacement', step: 'Step 2 · Confirm', noun: 'a gasket replacement', multi: false },
    service: { label: 'Full Service & Repairs', step: 'Step 2 · Confirm', noun: 'a repair', multi: false }
  };

  function initPriceCheck() {
    var root = document.getElementById('price-check');
    if (!root) return;
    var chips = root.querySelectorAll('[data-svc]');
    var groups = root.querySelectorAll('[data-group]');
    var step2 = root.querySelector('[data-step2]');
    var watchInput = root.querySelector('[data-watch]');
    var priceEl = root.querySelector('[data-price]');
    var summaryEl = root.querySelector('[data-summary]');
    var msgEl = root.querySelector('[data-message]');
    var smsEl = root.querySelector('[data-sms]');
    var announceEl = root.querySelector('[data-announce]');
    var state = { svc: 'battery', opt: 'screwheld' };

    function activeGroup() { return root.querySelector('[data-group="' + state.svc + '"]'); }
    function activeOpt() { return activeGroup().querySelector('[data-opt="' + state.opt + '"]') || activeGroup().querySelector('[data-opt]'); }

    function cleanWatch(v) {
      // Plain text only: drop control characters, squash spaces, cap the length.
      return String(v || '').replace(/[\u0000-\u001F\u007F<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);
    }

    function render(announce) {
      var svc = CATALOG[state.svc];
      chips.forEach(function (c) { c.setAttribute('aria-pressed', c.dataset.svc === state.svc ? 'true' : 'false'); });
      groups.forEach(function (g) { g.hidden = g.dataset.group !== state.svc; });
      step2.textContent = svc.step;
      var optBtn = activeOpt();
      activeGroup().querySelectorAll('[data-opt]').forEach(function (b) { b.setAttribute('aria-pressed', b === optBtn ? 'true' : 'false'); });

      var optName = optBtn.querySelector('.opt-name').textContent;
      var price = optBtn.querySelector('.opt-price').textContent;
      var isUnsure = optBtn.dataset.opt === 'unsure';
      var detail = svc.multi && !isUnsure ? ' (' + optName.toLowerCase() + ')' : '';
      var watch = cleanWatch(watchInput.value);
      var message = 'Hi Anthony, I\'d like a quote for ' + svc.noun + detail + '.' +
        (watch ? ' My watch is a ' + watch + '.' : '') +
        (isUnsure || state.svc === 'service' ? ' I can send a photo.' : '');

      priceEl.textContent = price;
      summaryEl.textContent = svc.multi ? svc.label + ' · ' + optName : svc.label;
      msgEl.textContent = message;
      // "?&body=" is read by both iPhone and Android texting apps.
      smsEl.setAttribute('href', 'sms:' + PHONE + '?&body=' + encodeURIComponent(message));
      if (announce) announceEl.textContent = 'Your price: ' + price + '. ' + summaryEl.textContent + '.';
    }

    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        state.svc = c.dataset.svc;
        state.opt = root.querySelector('[data-group="' + state.svc + '"] [data-opt]').dataset.opt;
        render(true);
      });
    });
    root.querySelectorAll('[data-opt]').forEach(function (b) {
      b.addEventListener('click', function () { state.opt = b.dataset.opt; render(true); });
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
