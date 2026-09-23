/* =============================================================
   CONEY SOLUTIONS — HOMEPAGE VARIANT B · "MERCURY"
   Loaded by index-mercury.html only, after js/coney.js.

   Design premise: the page stays still, the product moves. So there is
   no scroll choreography in here at all — no pinned stages, no scroll
   hijacking. What this file does is make the product panels real:

   1.  reveals (fade + rise)
   2.  hero dashboard — SVG area chart, three ranges, live tick, hover
   3.  anomaly feed — timestamps that keep moving
   4.  capability tabs — swap the product panel
   5.  population scan (tab 01)
   6.  rule sparklines (tab 02)
   7.  process map — draw + designed/actual toggle
   8.  count-up numbers
   9.  a very small amount of panel parallax
   ============================================================= */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var easeOut = function (t) { return 1 - Math.pow(1 - t, 3); };
  var nl = function (n) { return Math.round(n).toLocaleString('nl-NL'); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };

  /* deterministic generator — the panels animate, but every visitor and
     every screenshot sees the same numbers */
  function rng(seed) {
    var s = seed;
    return function () { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
  }

  function watch(el, opts, cb) {
    if (!el) return;
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { cb(e.isIntersecting); });
    }, opts).observe(el);
  }

  /* 1. REVEALS ------------------------------------------------ */
  var rvs = $$('.rv');
  if (rvs.length && 'IntersectionObserver' in window) {
    var rvObs = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); rvObs.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
    rvs.forEach(function (el) { rvObs.observe(el); });
  } else {
    rvs.forEach(function (el) { el.classList.add('in'); });
  }

  /* 2. HERO DASHBOARD ----------------------------------------- */
  /* Three ranges over the same ledger. The 24-hour view keeps ticking;
     the day views are settled history, so they hold still. Flags mark
     the hours/days where a rule fired — 13 + 7 + 17 = the 37 the rest
     of the page talks about. */
  (function dashboard() {
    var plot = $('#mPlot');
    if (!plot) return;

    var svg = $('svg', plot),
        area = $('#mArea'), line = $('#mLine'), flagG = $('#mFlags'),
        xAxis = $('#mX'), yAxis = $('#mY'),
        cross = $('#mCross'), cdot = $('#mDot'), tip = $('#mTip');

    var W = 620, H = 208, L = 42, R = 6, T = 10, B = 24;
    var iw = W - L - R, ih = H - T - B;

    var SETS = {
      '24u': {
        n: 24, seed: 20050317,
        gen: function (i, rand) {
          var h = i;
          return clamp(48 + 300 * Math.exp(-Math.pow((h - 10.5) / 3.2, 2))
                          + 240 * Math.exp(-Math.pow((h - 15.5) / 2.9, 2))
                          + (rand() - .5) * 70, 24, 560);
        },
        label: function (i) { return pad(i) + ':00'; },
        ticks: [0, 6, 12, 18, 23],
        flags: [{ i: 9, n: 13, r: 'betaling_zonder_goedkeuring' },
                { i: 14, n: 7, r: 'dubbele_factuur' },
                { i: 19, n: 17, r: 'leverancier_buiten_masterdata' }],
        live: true
      },
      '7d': {
        n: 7, seed: 77003,
        gen: function (i, rand) { return clamp(4600 + (rand() - .5) * 1900 - (i > 4 ? 2400 : 0), 900, 6200); },
        label: function (i) { return ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'][i]; },
        ticks: [0, 1, 2, 3, 4, 5, 6],
        flags: [{ i: 1, n: 17, r: 'leverancier_buiten_masterdata' },
                { i: 3, n: 13, r: 'betaling_zonder_goedkeuring' }],
        live: false
      },
      '30d': {
        n: 30, seed: 300112,
        gen: function (i, rand) { return clamp(4400 + (rand() - .5) * 2100 - ((i % 7 === 5 || i % 7 === 6) ? 2600 : 0), 700, 6400); },
        label: function (i) { return String(i + 1); },
        ticks: [0, 9, 19, 29],
        flags: [{ i: 6, n: 7, r: 'dubbele_factuur' },
                { i: 17, n: 13, r: 'betaling_zonder_goedkeuring' },
                { i: 26, n: 17, r: 'leverancier_buiten_masterdata' }],
        live: false
      }
    };

    Object.keys(SETS).forEach(function (k) {
      var s = SETS[k], rand = rng(s.seed), v = [];
      for (var i = 0; i < s.n; i++) v.push(s.gen(i, rand));
      s.data = v;
      s.rand = rand;
    });

    var key = '24u', cur = SETS[key].data.slice(), anim = null, visible = false;

    /* Round the axis maximum up to a value that divides cleanly into three
       gridlines, so the labels read 0 / 200 / 400 / 600 rather than
       0 / 167 / 333 / 500. */
    var STEPS = [1.5, 3, 4.5, 6, 7.5, 9, 12];
    function top() {
      var raw = Math.max.apply(null, cur) * 1.1;
      var mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
      var n = raw / mag;
      for (var i = 0; i < STEPS.length; i++) if (n <= STEPS[i]) return STEPS[i] * mag;
      return 12 * mag;
    }
    function x(i) { return L + (i / (cur.length - 1)) * iw; }
    function y(v) { return T + (1 - v / top()) * ih; }

    function smooth(arr, close) {
      var n = arr.length;
      var d = 'M' + x(0).toFixed(1) + ',' + y(arr[0]).toFixed(1);
      for (var i = 0; i < n - 1; i++) {
        var p0 = i > 0 ? arr[i - 1] : arr[i], p1 = arr[i], p2 = arr[i + 1],
            p3 = i + 2 < n ? arr[i + 2] : arr[i + 1];
        var c1x = x(i) + (x(i + 1) - x(Math.max(0, i - 1))) / 6,
            c1y = y(p1) + (y(p2) - y(p0)) / 6,
            c2x = x(i + 1) - (x(Math.min(n - 1, i + 2)) - x(i)) / 6,
            c2y = y(p2) - (y(p3) - y(p1)) / 6;
        d += 'C' + c1x.toFixed(1) + ',' + c1y.toFixed(1) + ' ' + c2x.toFixed(1) + ',' + c2y.toFixed(1) +
             ' ' + x(i + 1).toFixed(1) + ',' + y(p2).toFixed(1);
      }
      if (close) d += 'L' + x(n - 1).toFixed(1) + ',' + (T + ih) + 'L' + L + ',' + (T + ih) + 'Z';
      return d;
    }

    function axes() {
      var s = SETS[key], mx = top(), t = '';
      for (var g = 0; g <= 3; g++) {
        var v = mx * g / 3;
        t += '<text class="axis" x="' + (L - 8) + '" y="' + (y(v) + 3).toFixed(1) + '" text-anchor="end">' + nl(v) + '</text>';
      }
      yAxis.innerHTML = t;
      var xs = '';
      s.ticks.forEach(function (i) {
        xs += '<text class="axis" x="' + x(i).toFixed(1) + '" y="' + (T + ih + 15) + '" text-anchor="middle">' + s.label(i) + '</text>';
      });
      xAxis.innerHTML = xs;
    }

    function draw() {
      area.setAttribute('d', smooth(cur, true));
      line.setAttribute('d', smooth(cur, false));
      var f = '';
      SETS[key].flags.forEach(function (fl) {
        if (fl.i >= cur.length) return;
        var cx = x(fl.i).toFixed(1), cy = y(cur[fl.i]).toFixed(1);
        f += '<line class="flagpin" x1="' + cx + '" y1="' + cy + '" x2="' + cx + '" y2="' + (T + ih) + '"/>' +
             '<circle class="flag" cx="' + cx + '" cy="' + cy + '" r="3.6"/>';
      });
      flagG.innerHTML = f;
      axes();
    }

    function tween(to, dur) {
      var from = cur.slice(), t0 = performance.now(), n = to.length;
      cancelAnimationFrame(anim);
      if (from.length !== n) { cur = to.slice(); draw(); return; }
      (function step(now) {
        var p = clamp((now - t0) / dur, 0, 1), e = easeOut(p), out = [];
        for (var i = 0; i < n; i++) out.push(lerp(from[i], to[i], e));
        cur = out; draw();
        if (p < 1) anim = requestAnimationFrame(step);
      })(t0);
    }

    draw();

    /* range switcher */
    $$('[data-range]').forEach(function (b) {
      b.addEventListener('click', function () {
        key = b.getAttribute('data-range');
        $$('[data-range]').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
        cur = SETS[key].data.slice();
        draw();
      });
    });

    /* the 24-hour view keeps running */
    watch(plot, { threshold: 0.15 }, function (on) { visible = on; });
    if (!reduce) {
      setInterval(function () {
        if (!visible || document.hidden || key !== '24u') return;
        var s = SETS['24u'];
        var next = s.data.slice(1);
        next.push(clamp(s.data[s.n - 1] + (s.rand() - .45) * 150, 24, 560));
        s.data = next;
        tween(next, 850);
      }, 3000);
    }

    /* hover read-out */
    if (window.matchMedia('(hover:hover)').matches) {
      plot.addEventListener('pointermove', function (ev) {
        var r = svg.getBoundingClientRect();
        var rel = ((ev.clientX - r.left) / r.width) * W;
        var i = Math.round(((rel - L) / iw) * (cur.length - 1));
        i = clamp(i, 0, cur.length - 1);
        var px = x(i), py = y(cur[i]);
        cross.setAttribute('x1', px); cross.setAttribute('x2', px);
        cross.setAttribute('y1', T); cross.setAttribute('y2', T + ih);
        cdot.setAttribute('cx', px); cdot.setAttribute('cy', py);
        plot.classList.add('hot');
        var hit = null;
        SETS[key].flags.forEach(function (f) { if (f.i === i) hit = f; });
        tip.innerHTML = '<b>' + nl(cur[i]) + ' transacties</b>' + SETS[key].label(i) +
          (hit ? '<span class="hot"> · ' + hit.n + ' afwijkingen</span>' : '');
        tip.style.left = (px / W * 100) + '%';
        tip.style.top = (py / H * 100) + '%';
      });
      plot.addEventListener('pointerleave', function () { plot.classList.remove('hot'); });
    }
  })();

  /* 3. ANOMALY FEED ------------------------------------------- */
  (function feed() {
    var feed = $('#mFeed'), clock = $('#mRun');
    if (!feed) return;
    if (reduce) return;
    var mins = 252; /* 04:12 */
    setInterval(function () {
      if (document.hidden) return;
      mins = (mins + 1) % 1440;
      if (clock) clock.textContent = pad(Math.floor(mins / 60)) + ':' + pad(mins % 60);
      var rows = $$('.feed__row', feed);
      var pick = rows[Math.floor(Math.random() * rows.length)];
      if (!pick) return;
      pick.classList.remove('is-new'); void pick.offsetWidth; pick.classList.add('is-new');
    }, 3400);
  })();

  /* 4. CAPABILITY TABS ---------------------------------------- */
  (function tabs() {
    var tabEls = $$('.captab'), panels = $$('.cappanel');
    if (!tabEls.length) return;

    function select(k) {
      tabEls.forEach(function (t) { t.setAttribute('aria-selected', String(t.getAttribute('data-tab') === k)); });
      panels.forEach(function (p) { p.classList.toggle('on', p.getAttribute('data-panel') === k); });
      if (k === '0' && window.__coneyScan) window.__coneyScan();
    }
    tabEls.forEach(function (t) {
      t.addEventListener('click', function () { select(t.getAttribute('data-tab')); });
      t.addEventListener('keydown', function (ev) {
        if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return;
        ev.preventDefault();
        var i = tabEls.indexOf(t) + (ev.key === 'ArrowDown' ? 1 : -1);
        var next = tabEls[(i + tabEls.length) % tabEls.length];
        next.focus(); select(next.getAttribute('data-tab'));
      });
    });
  })();

  /* 5. POPULATION SCAN ---------------------------------------- */
  /* 384 tiles stand in for 1.412.908 grootboekregels. The three lit
     tiles carry the findings: 13 + 7 + 17 = 37. */
  (function population() {
    var grid = $('#mScan');
    if (!grid) return;

    var TOTAL = 1412908, TILES = 384;
    var HITS = [
      { i: 73,  n: 13, rule: 'betaling_zonder_goedkeuring' },
      { i: 208, n: 7,  rule: 'dubbele_factuur' },
      { i: 331, n: 17, rule: 'leverancier_buiten_masterdata' }
    ];
    var html = '';
    for (var i = 0; i < TILES; i++) html += '<span></span>';
    grid.innerHTML = html;
    var cells = $$('span', grid);

    var counter = $('#mScanN'), pct = $('#mScanPct'), bar = $('#mScanBar'), note = $('#mScanNote');
    var base = note ? note.getAttribute('data-base') : '';
    var raf = null;

    HITS.forEach(function (h) {
      var c = cells[h.i];
      if (!c) return;
      c.setAttribute('tabindex', '0');
      c.setAttribute('role', 'button');
      c.setAttribute('aria-label', h.rule + ': ' + h.n);
      var show = function () { if (note) note.lastChild.textContent = h.rule + ' — ' + h.n; };
      var hide = function () { if (note) note.lastChild.textContent = base; };
      c.addEventListener('pointerenter', show); c.addEventListener('focus', show);
      c.addEventListener('pointerleave', hide); c.addEventListener('blur', hide);
    });

    function finish() {
      cells.forEach(function (c) { c.classList.add('done'); });
      HITS.forEach(function (h) { if (cells[h.i]) cells[h.i].classList.add('hit'); });
      if (counter) counter.textContent = nl(TOTAL);
      if (pct) pct.textContent = '100%';
      if (bar) bar.style.width = '100%';
    }

    function run() {
      if (reduce) { finish(); return; }
      cancelAnimationFrame(raf);
      cells.forEach(function (c) { c.classList.remove('done', 'hit'); });
      var t0 = performance.now(), dur = 1900;
      (function step(now) {
        var p = clamp((now - t0) / dur, 0, 1), e = easeOut(p), upto = Math.floor(e * TILES);
        for (var k = 0; k < TILES; k++) cells[k].classList.toggle('done', k < upto);
        if (counter) counter.textContent = nl(TOTAL * e);
        if (pct) pct.textContent = Math.round(e * 100) + '%';
        if (bar) bar.style.width = (e * 100).toFixed(1) + '%';
        if (p < 1) raf = requestAnimationFrame(step); else finish();
      })(t0);
    }

    window.__coneyScan = run;
    var fired = false;
    watch(grid, { threshold: 0.25 }, function (on) { if (on && !fired) { fired = true; run(); } });
  })();

  /* 6. RULE SPARKLINES ---------------------------------------- */
  (function sparks() {
    $$('.rule svg').forEach(function (sp, k) {
      var rand = rng(4400 + k * 131), pts = [], n = 16;
      for (var i = 0; i < n; i++) pts.push((i / (n - 1) * 68).toFixed(1) + ',' + (15 - rand() * 12).toFixed(1));
      var pl = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
      pl.setAttribute('points', pts.join(' '));
      sp.appendChild(pl);
    });
  })();

  /* 7. PROCESS MAP -------------------------------------------- */
  (function flow() {
    var box = $('#mMap');
    if (!box) return;
    watch(box, { threshold: 0.2 }, function (on) { if (on) box.classList.add('go'); });

    var btns = $$('[data-view-btn]', box);
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        box.setAttribute('data-view', b.getAttribute('data-view-btn'));
        btns.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      });
    });

    var nodes = $$('.map .node', box);
    nodes.forEach(function (n) {
      n.addEventListener('pointerenter', function () {
        nodes.forEach(function (o) { o.style.opacity = o === n ? '1' : '.4'; });
      });
      n.addEventListener('pointerleave', function () {
        nodes.forEach(function (o) { o.style.opacity = ''; });
      });
    });
  })();

  /* 8. COUNT-UP NUMBERS --------------------------------------- */
  (function counters() {
    var nums = $$('[data-to]');
    if (!nums.length || !('IntersectionObserver' in window)) return;
    var obs = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target; obs.unobserve(el);
        var to = parseFloat(el.getAttribute('data-to')),
            from = parseFloat(el.getAttribute('data-from') || 0),
            suf = el.getAttribute('data-suffix') || '';
        if (reduce) { el.textContent = to + suf; return; }
        var t0 = performance.now(), dur = 1200;
        (function tick(now) {
          var p = clamp((now - t0) / dur, 0, 1);
          el.textContent = Math.round(lerp(from, to, easeOut(p))) + suf;
          if (p < 1) requestAnimationFrame(tick);
        })(t0);
      });
    }, { threshold: 0.5 });
    nums.forEach(function (n) { obs.observe(n); });
  })();

  /* 9. A LITTLE PANEL PARALLAX -------------------------------- */
  /* Calm on purpose: 18px of travel over the whole hero, nothing else. */
  (function parallax() {
    var panel = $('#mPanel');
    if (!panel || reduce) return;
    var ticking = false;
    function frame() {
      ticking = false;
      var y = window.pageYOffset || 0;
      if (y > window.innerHeight * 1.4) return;
      panel.style.transform = 'translate3d(0,' + (-clamp(y / 40, 0, 18)).toFixed(1) + 'px,0)';
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(frame); }
    }, { passive: true });
    frame();
  })();
})();
