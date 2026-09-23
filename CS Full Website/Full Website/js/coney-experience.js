/* =============================================================
   CONEY SOLUTIONS — EXPERIENCE SCRIPT
   Scroll choreography + the live data visuals on the homepage.
   No dependencies. Loaded after js/coney.js (which keeps the
   shared nav / menu / year behaviour).

   Everything in here is progressive enhancement:
   - without JS the page is a normal stacked document (.no-js in CSS)
   - with prefers-reduced-motion every scene renders in its end state
   - only transform / opacity are touched per frame, inside one rAF

   CONTENTS
   0.  helpers
   1.  reveals + hero intro
   2.  live control monitor (hero)  — SVG area chart, flags, tooltip
   3.  population scan grid
   4.  continuous control monitoring log
   5.  pinned capability steps
   6.  process map: draw + designed/actual toggle
   7.  count-up numbers
   8.  pointer flourishes (magnetic buttons, hero spotlight)
   9.  scroll choreography (progress, hero, statement, zoom, rail)
   ============================================================= */
(function () {
  'use strict';

  /* 0. HELPERS ------------------------------------------------ */
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var easeOut = function (t) { return 1 - Math.pow(1 - t, 3); };
  var nl = function (n) { return n.toLocaleString('nl-NL'); };
  var isDesktop = function () { return window.innerWidth > 900; };

  /* deterministic pseudo-random — the "live" data is generated, but it is
     the same series on every load, so screenshots and reviews match. */
  function rng(seed) {
    var s = seed;
    return function () { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
  }

  /* scroll progress of an element through the viewport, 0 → 1 */
  function prog(el) {
    if (!el) return 0;
    var r = el.getBoundingClientRect();
    var span = el.offsetHeight - window.innerHeight;
    if (span <= 0) return clamp(-r.top / (el.offsetHeight || 1), 0, 1);
    return clamp(-r.top / span, 0, 1);
  }

  /* run a callback whenever an element enters/leaves the viewport */
  function watch(el, opts, cb) {
    if (!el || !('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { cb(e.isIntersecting); });
    }, opts).observe(el);
  }

  /* 1. REVEALS + HERO INTRO ----------------------------------- */
  var rvs = $$('.rv');
  if (rvs.length && 'IntersectionObserver' in window) {
    var rvObs = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); rvObs.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.14 });
    rvs.forEach(function (el) { rvObs.observe(el); });
  } else {
    rvs.forEach(function (el) { el.classList.add('in'); });
  }

  setTimeout(function () {
    $$('.scHero h1 .word').forEach(function (w) { w.classList.add('in'); });
    ['.scHero__eye', '.scHero__lead', '.scHero__acts'].forEach(function (s) {
      var el = $(s); if (el) el.classList.add('in');
    });
  }, 140);

  /* 2. LIVE CONTROL MONITOR ----------------------------------- */
  /* An SVG area chart of transaction volume per hour. Every few seconds a
     new hour arrives: the series shifts left and the shape is tweened, so
     the card reads as a running system rather than a static screenshot.
     Three hours carry a flag (the anomalies the rules picked up). */
  (function monitor() {
    var plot = $('#monPlot');
    if (!plot) return;

    var svg = $('svg', plot),
        area = $('#monArea', svg),
        line = $('#monLine', svg),
        flags = $('#monFlags', svg),
        cursor = $('#monCursor', svg),
        scan = $('#monScan', svg),
        tip = $('#monTip', plot);

    var W = 520, H = 168, PAD_T = 12, PAD_B = 20, N = 24;
    var rand = rng(20050317); // Coney, since 2005
    var data = [], target = [], anim = null, live = false;

    function seedSeries() {
      var out = [];
      for (var i = 0; i < N; i++) {
        // office-hours shape: quiet night, two daytime peaks
        var h = (i + 5) % 24;
        var base = 18 + 62 * Math.exp(-Math.pow((h - 10.5) / 3.4, 2)) + 46 * Math.exp(-Math.pow((h - 15.5) / 3.1, 2));
        out.push(clamp(base + (rand() - 0.5) * 16, 6, 100));
      }
      return out;
    }

    function x(i) { return (i / (N - 1)) * W; }
    function y(v) { return PAD_T + (1 - v / 105) * (H - PAD_T - PAD_B); }

    /* smooth (Catmull-Rom → cubic) path through the points */
    function path(arr, close) {
      var d = 'M' + x(0).toFixed(1) + ',' + y(arr[0]).toFixed(1);
      for (var i = 0; i < arr.length - 1; i++) {
        var p0 = arr[i - 1] !== undefined ? arr[i - 1] : arr[i],
            p1 = arr[i], p2 = arr[i + 1],
            p3 = arr[i + 2] !== undefined ? arr[i + 2] : arr[i + 1];
        var c1x = x(i) + (x(i + 1) - x(i - 1 < 0 ? 0 : i - 1)) / 6,
            c1y = y(p1) + (y(p2) - y(p0)) / 6,
            c2x = x(i + 1) - (x(i + 2 > N - 1 ? N - 1 : i + 2) - x(i)) / 6,
            c2y = y(p2) - (y(p3) - y(p1)) / 6;
        d += 'C' + c1x.toFixed(1) + ',' + c1y.toFixed(1) + ' ' + c2x.toFixed(1) + ',' + c2y.toFixed(1) +
             ' ' + x(i + 1).toFixed(1) + ',' + y(p2).toFixed(1);
      }
      if (close) d += 'L' + W + ',' + (H - PAD_B) + 'L0,' + (H - PAD_B) + 'Z';
      return d;
    }

    /* the flagged hours — same three findings the rule set reports */
    var FLAGS = [
      { i: 7,  n: 13, rule: 'betaling_zonder_goedkeuring' },
      { i: 14, n: 7,  rule: 'dubbele_factuur' },
      { i: 19, n: 17, rule: 'leverancier_buiten_masterdata' }
    ];

    function draw(arr) {
      area.setAttribute('d', path(arr, true));
      line.setAttribute('d', path(arr, false));
      var f = '';
      FLAGS.forEach(function (fl) {
        var cx = x(fl.i).toFixed(1), cy = y(arr[fl.i]).toFixed(1);
        f += '<circle class="mon__flag-ring" cx="' + cx + '" cy="' + cy + '" r="4"/>' +
             '<circle class="mon__flag" cx="' + cx + '" cy="' + cy + '" r="3.4"/>';
      });
      flags.innerHTML = f;
    }

    function tween(to, dur) {
      var from = data.slice(), t0 = performance.now();
      cancelAnimationFrame(anim);
      (function step(now) {
        var p = clamp((now - t0) / dur, 0, 1), e = easeOut(p), cur = [];
        for (var i = 0; i < N; i++) cur.push(lerp(from[i], to[i], e));
        data = cur; draw(cur);
        if (p < 1) anim = requestAnimationFrame(step);
      })(t0);
    }

    data = seedSeries(); target = data.slice(); draw(data);

    /* new hour arrives: shift the window and tween into it */
    var timer = null;
    function beat() {
      if (!live || reduce || document.hidden) return;
      var next = data.slice(1);
      next.push(clamp(data[N - 1] + (rand() - 0.45) * 26, 8, 100));
      tween(next, 900);
    }
    if (!reduce) timer = setInterval(beat, 2800);
    watch(plot, { threshold: 0.2 }, function (on) { live = on; });

    /* scan line sweeping the plot — pure decoration, CSS can't do this
       one because it needs the same coordinate space as the chart */
    if (!reduce && scan) {
      var t0 = performance.now();
      (function sweep(now) {
        var p = ((now - t0) % 5200) / 5200;
        var px = (p * W).toFixed(1);
        scan.setAttribute('x1', px); scan.setAttribute('x2', px);
        scan.setAttribute('opacity', (Math.sin(p * Math.PI) * 0.9).toFixed(2));
        requestAnimationFrame(sweep);
      })(t0);
    }

    /* hover read-out */
    if (window.matchMedia('(hover:hover)').matches) {
      plot.addEventListener('pointermove', function (ev) {
        var r = svg.getBoundingClientRect();
        var i = Math.round(((ev.clientX - r.left) / r.width) * (N - 1));
        i = clamp(i, 0, N - 1);
        var px = x(i);
        cursor.setAttribute('x1', px); cursor.setAttribute('x2', px);
        plot.classList.add('is-hover');
        var hour = ((i + 5) % 24 + ':00').padStart(5, '0');
        var hit = null;
        FLAGS.forEach(function (f) { if (f.i === i) hit = f; });
        tip.innerHTML = '<b>' + nl(Math.round(data[i] * 137)) + ' transacties</b>' + hour +
          (hit ? '<span class="hot"> · ' + hit.n + ' afwijkingen</span>' : '');
        tip.style.left = (px / W * 100) + '%';
        tip.style.top = (y(data[i]) / H * 100) + '%';
      });
      plot.addEventListener('pointerleave', function () { plot.classList.remove('is-hover'); });
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { clearInterval(timer); timer = null; }
      else if (!timer && !reduce) { timer = setInterval(beat, 2800); }
    });
  })();

  /* 3. POPULATION SCAN GRID ----------------------------------- */
  /* 216 tiles stand in for 1.412.908 grootboekregels. The scan runs left
     to right; the counter and the bar run with it; the three tiles that
     hold findings light up at the end and can be inspected. */
  (function population() {
    var grid = $('#popgrid');
    if (!grid) return;

    var TOTAL = 1412908, TILES = 216;
    var HITS = [
      { i: 41,  n: 13, rule: 'betaling_zonder_goedkeuring' },
      { i: 128, n: 7,  rule: 'dubbele_factuur' },
      { i: 187, n: 17, rule: 'leverancier_buiten_masterdata' }
    ];
    var cells = [], html = '';
    for (var i = 0; i < TILES; i++) html += '<span></span>';
    grid.innerHTML = html;
    cells = $$('span', grid);

    var counter = $('#popCount'), pct = $('#popPct'), bar = $('#popBar'), note = $('#popNote');
    var noteBase = note ? note.getAttribute('data-base') : '';
    var raf = null;

    HITS.forEach(function (h) {
      var c = cells[h.i];
      if (!c) return;
      c.setAttribute('tabindex', '0');
      c.setAttribute('role', 'button');
      c.setAttribute('aria-label', h.rule + ': ' + h.n);
      var show = function () { if (note) note.textContent = h.rule + ' — ' + h.n; };
      var hide = function () { if (note) note.textContent = noteBase; };
      c.addEventListener('pointerenter', show);
      c.addEventListener('focus', show);
      c.addEventListener('pointerleave', hide);
      c.addEventListener('blur', hide);
    });

    function finish() {
      cells.forEach(function (c) { c.classList.add('scanned'); });
      HITS.forEach(function (h) { if (cells[h.i]) cells[h.i].classList.add('hit'); });
      if (counter) counter.textContent = nl(TOTAL);
      if (pct) pct.textContent = '100%';
      if (bar) bar.style.width = '100%';
    }

    function run() {
      if (reduce) { finish(); return; }
      cancelAnimationFrame(raf);
      cells.forEach(function (c) { c.classList.remove('scanned', 'hit'); });
      var t0 = performance.now(), dur = 2000;
      (function step(now) {
        var p = clamp((now - t0) / dur, 0, 1), e = easeOut(p);
        var upto = Math.floor(e * TILES);
        for (var k = 0; k < TILES; k++) cells[k].classList.toggle('scanned', k < upto);
        if (counter) counter.textContent = nl(Math.round(TOTAL * e));
        if (pct) pct.textContent = Math.round(e * 100) + '%';
        if (bar) bar.style.width = (e * 100).toFixed(1) + '%';
        if (p < 1) { raf = requestAnimationFrame(step); }
        else { finish(); }
      })(t0);
    }

    /* replay whenever the visual becomes the active one */
    var vis = grid.closest('.vis');
    if (vis) {
      var ran = false;
      var mo = new MutationObserver(function () {
        if (vis.classList.contains('on')) { if (!ran) { ran = true; run(); } }
        else { ran = false; }
      });
      mo.observe(vis, { attributes: true, attributeFilter: ['class'] });
    }
    watch(grid, { threshold: 0.3 }, function (on) { if (on) run(); });
  })();

  /* 4. CONTROL MONITORING LOG --------------------------------- */
  /* Sparklines are drawn from the rule's own history; the run clock ticks
     forward so the panel reads as a schedule that keeps running. */
  (function controlLog() {
    var log = $('#ctrlLog');
    if (!log) return;

    $$('.log__spark', log).forEach(function (sp, k) {
      var rand = rng(9001 + k * 77), pts = [], n = 14;
      for (var i = 0; i < n; i++) pts.push((i / (n - 1) * 100).toFixed(1) + ',' + (14 - rand() * 12).toFixed(1));
      var pl = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
      pl.setAttribute('points', pts.join(' '));
      sp.appendChild(pl);
    });

    var clock = $('#ctrlRun');
    if (clock && !reduce) {
      var mins = 252; // 04:12
      setInterval(function () {
        if (document.hidden) return;
        mins = (mins + 1) % 1440;
        var h = String(Math.floor(mins / 60)).padStart(2, '0'),
            m = String(mins % 60).padStart(2, '0');
        clock.textContent = h + ':' + m;
        var rows = $$('.log__row', log);
        var pick = rows[Math.floor(Math.random() * rows.length)];
        if (pick) { pick.classList.remove('log__new'); void pick.offsetWidth; pick.classList.add('log__new'); }
      }, 3200);
    }
  })();

  /* 5. PINNED CAPABILITY STEPS -------------------------------- */
  (function steps() {
    var stepEls = $$('.scStep'), viss = $$('.vis');
    if (!stepEls.length || !('IntersectionObserver' in window) || reduce) return;
    var obs = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting || !isDesktop()) return;
        var k = e.target.getAttribute('data-step');
        stepEls.forEach(function (s) { s.classList.toggle('on', s === e.target); });
        viss.forEach(function (v) { v.classList.toggle('on', v.getAttribute('data-vis') === k); });
      });
    }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
    stepEls.forEach(function (s) { obs.observe(s); });
  })();

  /* 5b. RESPONSIVE PAIRING ------------------------------------ */
  /* The pinned column only works when there is a column to pin. Below
     900px each visual moves inside its own step instead, so a phone gets
     all three working visuals rather than the first one and two gaps. */
  (function pairOnMobile() {
    var host = $('.scPin__vis');
    if (!host) return;
    var pairs = $$('.vis').map(function (v) {
      return { vis: v, step: $('.scStep[data-step="' + v.getAttribute('data-vis') + '"]') };
    });
    var small = null;
    function apply() {
      var now = !isDesktop();
      if (now === small) return;
      small = now;
      pairs.forEach(function (p) {
        if (!p.step) return;
        (now ? p.step : host).appendChild(p.vis);
        p.vis.classList.toggle('on', now || p.vis.getAttribute('data-vis') === '0');
      });
      host.style.display = now ? 'none' : '';
    }
    apply();
    window.addEventListener('resize', apply);
  })();

  /* 6. PROCESS MAP -------------------------------------------- */
  (function flow() {
    var sec = $('#flow');
    if (!sec) return;

    watch(sec, { threshold: 0.22 }, function (on) { if (on) sec.classList.add('go'); });

    var btns = $$('[data-view-btn]', sec);
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-view-btn');
        sec.setAttribute('data-view', v);
        btns.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      });
    });

    /* hovering a node dims the rest — reading one step at a time */
    var nodes = $$('.map .node', sec);
    nodes.forEach(function (n) {
      n.addEventListener('pointerenter', function () {
        nodes.forEach(function (o) { o.style.opacity = o === n ? '1' : '.42'; });
      });
      n.addEventListener('pointerleave', function () {
        nodes.forEach(function (o) { o.style.opacity = ''; });
      });
    });
  })();

  /* 7. COUNT-UP NUMBERS --------------------------------------- */
  (function counters() {
    var nums = $$('[data-to]');
    if (!nums.length || !('IntersectionObserver' in window)) return;
    var obs = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target; obs.unobserve(el);
        var to = parseFloat(el.getAttribute('data-to')),
            from = parseFloat(el.getAttribute('data-from') || 0),
            suf = el.getAttribute('data-suffix') || '',
            grp = el.hasAttribute('data-group');
        if (reduce) { el.textContent = (grp ? nl(to) : to) + suf; return; }
        var t0 = performance.now(), dur = 1400;
        (function tick(now) {
          var p = clamp((now - t0) / dur, 0, 1), v = Math.round(lerp(from, to, easeOut(p)));
          el.textContent = (grp ? nl(v) : v) + suf;
          if (p < 1) requestAnimationFrame(tick);
        })(t0);
      });
    }, { threshold: 0.5 });
    nums.forEach(function (n) { obs.observe(n); });
  })();

  /* 8. POINTER FLOURISHES ------------------------------------- */
  if (!reduce && window.matchMedia('(hover:hover)').matches) {
    $$('.magnet').forEach(function (b) {
      b.addEventListener('pointermove', function (ev) {
        var r = b.getBoundingClientRect();
        var dx = (ev.clientX - r.left - r.width / 2) / r.width;
        var dy = (ev.clientY - r.top - r.height / 2) / r.height;
        b.style.transform = 'translate(' + (dx * 10).toFixed(1) + 'px,' + (dy * 7).toFixed(1) + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });

    var stage = $('.scHero__stage'), spot = $('#heroSpot');
    if (stage && spot) {
      stage.addEventListener('pointermove', function (ev) {
        var r = stage.getBoundingClientRect();
        spot.style.left = (ev.clientX - r.left) + 'px';
        spot.style.top = (ev.clientY - r.top) + 'px';
      });
    }
  }

  /* 9. SCROLL CHOREOGRAPHY ------------------------------------ */
  var bar = $('#progress');
  var hero = $('#hero'), heroCopy = $('#heroCopy'), heroVis = $('#heroVis'),
      heroStage = $('.scHero__stage'), heroHint = $('.scHero__hint');
  var say = $('#say'), sayWords = $$('#sayText .w-');
  var zoom = $('#zoom'), zoomN = $('#zoomN'), zoomCap = $('#zoomCap'), zoomAfter = $('#zoomAfter');
  var rail = $('#rail'), track = $('#railTrack'), railMeter = $('#railMeter');
  var aurs = $$('.atmos__aur');

  /* the hero monitor travels from its column to the centre of the stage —
     measured, not hard-coded, so it lands correctly at any width */
  var mDX = 0, mDY = 0, mScale = 1;
  function measureHero() {
    if (!heroVis || !heroStage || !isDesktop()) return;
    heroVis.style.transform = '';
    var s = heroStage.getBoundingClientRect(), v = heroVis.getBoundingClientRect();
    if (!v.width) return;
    mDX = (s.left + s.width / 2) - (v.left + v.width / 2);
    mDY = (s.top + s.height / 2) - (v.top + v.height / 2);
    mScale = clamp((s.width * 0.86) / v.width, 1, 1.24);
  }

  var ticking = false;
  function frame() {
    ticking = false;
    var y = window.pageYOffset || document.documentElement.scrollTop;

    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? (y / max).toFixed(4) : 0) + ')';

    if (reduce) return;

    aurs.forEach(function (a) {
      var f = parseFloat(a.getAttribute('data-par')) || 0;
      a.style.transform = 'translate3d(0,' + (y * f).toFixed(1) + 'px,0)';
    });

    /* scene 1 — claim lifts away, evidence takes the screen */
    if (hero && isDesktop()) {
      var p = prog(hero);
      if (heroCopy) {
        heroCopy.style.transform = 'translate3d(0,' + (-p * 16).toFixed(2) + 'vh,0)';
        heroCopy.style.opacity = clamp(1 - p * 2.4, 0, 1).toFixed(3);
      }
      if (heroVis) {
        var mp = easeOut(clamp(p / 0.72, 0, 1));
        heroVis.style.transform = 'translate3d(' + (mDX * mp).toFixed(1) + 'px,' +
          (mDY * mp).toFixed(1) + 'px,0) scale(' + (1 + (mScale - 1) * mp).toFixed(3) + ')';
      }
      if (heroHint) heroHint.style.opacity = clamp(1 - p * 6, 0, 1).toFixed(2);
    }

    /* scene 2 — light the sentence word by word */
    if (say && sayWords.length) {
      var sp = prog(say), lead = sp * 1.24 * sayWords.length;
      sayWords.forEach(function (w, i) {
        var on = i < lead;
        w.classList.toggle('lit', on);
        if (w.hasAttribute('data-hot')) w.classList.toggle('hot', on && sp > 0.6);
      });
    }

    /* scene 4 — fly straight through the number */
    if (zoom) {
      var zp = prog(zoom);
      if (zoomN) {
        zoomN.style.transform = 'scale(' + (1 + Math.pow(zp, 1.7) * 16).toFixed(3) + ')';
        zoomN.style.opacity = clamp(1 - Math.max(0, zp - 0.42) / 0.26, 0, 1).toFixed(3);
      }
      if (zoomCap) {
        zoomCap.style.opacity = clamp(1 - Math.max(0, zp - 0.18) / 0.22, 0, 1).toFixed(3);
        zoomCap.style.transform = 'translateY(' + (zp * 40).toFixed(1) + 'px)';
      }
      if (zoomAfter) {
        var ap = clamp((zp - 0.6) / 0.24, 0, 1);
        zoomAfter.style.opacity = ap.toFixed(3);
        zoomAfter.style.transform = 'scale(' + (0.94 + ap * 0.06).toFixed(3) + ')';
      }
    }

    /* scene 6 — vertical scroll drives the horizontal rail */
    if (rail && track && isDesktop()) {
      var rp = prog(rail);
      var dist = track.scrollWidth - window.innerWidth + 40;
      if (dist > 0) track.style.transform = 'translate3d(' + (-dist * rp).toFixed(1) + 'px,0,0)';
      if (railMeter) railMeter.style.transform = 'translateX(' + (rp * 615).toFixed(1) + '%)';
    }
  }

  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { measureHero(); onScroll(); });
  window.addEventListener('load', function () { measureHero(); onScroll(); });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { measureHero(); onScroll(); });
  }
  measureHero();
  frame();
})();
