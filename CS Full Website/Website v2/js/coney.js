/* =============================================================
   CONEY SOLUTIONS — SITE BEHAVIOUR v2
   -------------------------------------------------------------
   No dependencies except the optional vendored Lenis (js/lenis.min.js).
   Everything degrades to a fully readable page without JavaScript.

   MODULES
   01 Helpers
   02 Smooth scroll (Lenis, optional)
   03 Chapter theme flip
   04 Header behaviour + navigation
   05 Scroll reveal
   06 Dither wipe (the signature headline reveal)
   07 Ambient dot-grid canvas
   08 Counters
   09 Accordion
   10 Tabs
   11 Misc (year, external links)
   12 Scroll progress
   13 Pointer spotlight
   14 Magnetic buttons
   15 Depth parallax
   16 Horizontal rail
   17 Scrollytelling scene
   ============================================================= */
(function () {
  'use strict';

  /* 01 HELPERS ------------------------------------------------ */
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // QA switch: append ?qa to any URL to render the finished state of the page
  // immediately — no smooth scroll, no scroll-triggered reveals, no wipe
  // animation. Used for screenshots and visual regression checks.
  var qa = /(^|[?&])qa($|[=&])/.test(location.search);

  document.documentElement.classList.remove('no-js');

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  // Deterministic 0..1 noise per cell — the dither look depends on it
  // being stable frame to frame, so Math.random() will not do.
  function hash(x, y, s) {
    var h = (x * 374761393) ^ (y * 668265263) ^ (s * 2246822519);
    h = (h ^ (h >> 13)) >>> 0;
    h = (h * 1274126177) >>> 0;
    return ((h ^ (h >> 16)) >>> 0) / 4294967295;
  }

  function cubicBezier(p1x, p1y, p2x, p2y) {
    var cx = 3 * p1x, bx = 3 * (p2x - p1x) - cx, ax = 1 - cx - bx;
    var cy = 3 * p1y, by = 3 * (p2y - p1y) - cy, ay = 1 - cy - by;
    function fx(t) { return ((ax * t + bx) * t + cx) * t; }
    function fy(t) { return ((ay * t + by) * t + cy) * t; }
    function dfx(t) { return (3 * ax * t + 2 * bx) * t + cx; }
    return function (x) {
      if (x <= 0) return 0; if (x >= 1) return 1;
      var t = x;
      for (var i = 0; i < 8; i++) {
        var e = fx(t) - x, d = dfx(t);
        if (Math.abs(e) < 1e-4 || Math.abs(d) < 1e-6) break;
        t -= e / d;
      }
      return fy(clamp(t, 0, 1));
    };
  }

  /* 02 SMOOTH SCROLL ------------------------------------------ */
  // Lenis is vendored locally (no third-party requests, no cookies).
  // If the file is missing the site simply uses native scrolling.
  var lenis = null;
  function initSmoothScroll() {
    if (qa || reduced || typeof window.Lenis !== 'function') return;
    // Gate on the pointer, not the width: touch devices keep native
    // scrolling, and a page that boots at zero width still gets it later.
    if (!window.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    lenis = new window.Lenis({
      duration: 1.05,
      easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
      smoothWheel: true,
      touchMultiplier: 1.6
    });
    function raf(time) { lenis.raf(time); requestAnimationFrame(raf); }
    requestAnimationFrame(raf);
    window.coneyLenis = lenis;
  }

  function scrollToTarget(el) {
    if (lenis) lenis.scrollTo(el, { offset: -100 });
    else {
      var y = el.getBoundingClientRect().top + window.pageYOffset - 100;
      window.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
    }
  }

  /* 03 CHAPTER THEME FLIP ------------------------------------- */
  // Every <section data-theme="..."> declares the page colour for its
  // chapter. One fixed plate behind the document cross-fades between
  // them; the sections themselves stay transparent.
  function initTheme() {
    // Only real page sections declare a chapter colour — <body> also
    // carries data-theme (it is the live value) and must not be counted.
    var sections = $$('section[data-theme], [data-theme][data-chapter]');
    if (!sections.length) return null;

    var flat = false, pinned = null;
    if (qa) {
      // ?qa&theme=navy pins one colour; plain ?qa paints every chapter with
      // its own background so a full-page screenshot shows the real rhythm.
      var pin = /[?&]theme=(light|mist|navy|dark)/.exec(location.search);
      if (pin) { document.body.setAttribute('data-theme', pin[1]); pinned = pin[1]; }
      else { document.body.classList.add('qa-flat'); flat = true; }
    }

    var current = '', currentHeader = '';
    var LINE = 0.42;   // the plate flips when a boundary passes 42% of the viewport
    var BAR = 54;      // the header recolours as soon as a new chapter is behind it

    function apply() {
      var y = window.innerHeight * LINE;
      var pick = sections[0].getAttribute('data-theme');
      var hpick = pick;
      for (var i = 0; i < sections.length; i++) {
        if (!sections[i].isConnected) continue;
        var r = sections[i].getBoundingClientRect();
        var t = sections[i].getAttribute('data-theme');
        if (r.top <= y) pick = t;
        if (r.top <= BAR) hpick = t;
      }

      if (!flat && !pinned && pick !== current) {
        current = pick;
        document.body.setAttribute('data-theme', pick);
        var meta = $('meta[name="theme-color"]');
        if (meta) {
          meta.setAttribute('content',
            pick === 'navy' ? '#212c56' : pick === 'dark' ? '#0d1226' :
            pick === 'mist' ? '#f4f6fb' : '#ffffff');
        }
      }

      // The bar sits above the chapter line, so it needs its own reading of
      // what is behind it. Without this the white logo lands on a white
      // section for the first 40% of a viewport.
      if (hpick !== currentHeader) {
        currentHeader = hpick;
        document.body.setAttribute('data-header', hpick);
      }
    }
    apply();
    return apply;
  }

  /* 04 HEADER & NAVIGATION ------------------------------------ */
  function initHeader() {
    var header = $('.site-header');
    var toggle = $('.nav-toggle');
    var mobile = $('.mobile-nav');
    var lastY = window.pageYOffset;

    function onScroll() {
      var y = window.pageYOffset;
      if (!header) return;
      header.classList.toggle('is-stuck', y > 24);
      if (mobile && mobile.classList.contains('open')) return;
      // Hide on the way down, reveal on the way up — more room for content.
      if (y > 260 && y > lastY + 6) header.classList.add('is-hidden');
      else if (y < lastY - 6) header.classList.remove('is-hidden');
      lastY = y;
    }

    // Dropdowns (hover on pointer devices, click everywhere)
    $$('.has-menu').forEach(function (wrap) {
      var btn = $('button', wrap);
      if (!btn) return;
      function open(v) {
        wrap.classList.toggle('open', v);
        btn.classList.toggle('is-open', v);
        btn.setAttribute('aria-expanded', v ? 'true' : 'false');
      }
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        open(!wrap.classList.contains('open'));
      });
      wrap.addEventListener('mouseenter', function () {
        if (window.matchMedia('(hover:hover)').matches) open(true);
      });
      wrap.addEventListener('mouseleave', function () {
        if (window.matchMedia('(hover:hover)').matches) open(false);
      });
      wrap.addEventListener('keydown', function (e) { if (e.key === 'Escape') { open(false); btn.focus(); } });
      document.addEventListener('click', function (e) { if (!wrap.contains(e.target)) open(false); });
    });

    // Mobile panel
    if (toggle && mobile) {
      toggle.addEventListener('click', function () {
        var isOpen = mobile.classList.toggle('open');
        toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        document.documentElement.style.overflow = isOpen ? 'hidden' : '';
        if (lenis) { isOpen ? lenis.stop() : lenis.start(); }
        if (isOpen) header.classList.remove('is-hidden');
      });
      $$('a', mobile).forEach(function (a) {
        a.addEventListener('click', function () {
          mobile.classList.remove('open');
          toggle.setAttribute('aria-expanded', 'false');
          document.documentElement.style.overflow = '';
          if (lenis) lenis.start();
        });
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && mobile.classList.contains('open')) toggle.click();
      });
    }

    // In-page anchors
    $$('a[href^="#"]').forEach(function (a) {
      var id = a.getAttribute('href');
      if (!id || id === '#') return;
      a.addEventListener('click', function (e) {
        var t = document.getElementById(id.slice(1));
        if (!t) return;
        e.preventDefault();
        scrollToTarget(t);
      });
    });

    return onScroll;
  }

  /* 05 SCROLL REVEAL ------------------------------------------ */
  function initReveal() {
    var items = $$('.reveal, .lines');
    if (!items.length) return;
    if (qa || reduced || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
    items.forEach(function (el) {
      // Anything already scrolled past (deep link, reload halfway down, back
      // navigation) is shown at once — otherwise it would stay invisible for
      // a visitor who scrolls upward.
      if (el.getBoundingClientRect().bottom < 0) { el.classList.add('in'); return; }
      io.observe(el);
    });
  }

  /* 06 DITHER WIPE -------------------------------------------- */
  // A canvas sits over the heading. Two bars sweep across it in 7px
  // squares with frayed edges: first the brand gradient, then the
  // text colour. The real text becomes visible as the second bar
  // passes, so the words look like they resolve out of pixels.
  var ease = cubicBezier(0.85, 0, 0.15, 1);
  var WIPE = {
    CELL: 7,        // square size
    BAND: 54,       // how deep the frayed edge reaches
    FLICK: 0.34,    // shimmer in the fray
    OVER: 0.8,      // overlap so squares do not hairline
    OFFSET: 150,    // ms the second bar trails the first
    COVER: 700,
    HOLD: 60,
    REVEAL: 700
  };

  function textColour(root) {
    var col = getComputedStyle(root).color, n = root, guard = 0;
    while (n && guard++ < 10) {
      var child = null;
      for (var i = 0; i < n.children.length; i++) {
        if ((n.children[i].textContent || '').trim()) { child = n.children[i]; break; }
      }
      if (!child) break;
      n = child; col = getComputedStyle(n).color;
    }
    return col;
  }

  function prepWipe(el) {
    if (el._prepped) return;
    el._prepped = true;
    var span = document.createElement('span');
    span.className = 'fx-wipe__t';
    while (el.firstChild) span.appendChild(el.firstChild);
    el.appendChild(span);
    var cv = document.createElement('canvas');
    cv.className = 'fx-wipe__c';
    cv.setAttribute('aria-hidden', 'true');
    el.appendChild(cv);
    el._cv = cv; el._txt = span;
  }

  function runWipe(el) {
    prepWipe(el);
    if (el._busy || el.classList.contains('done')) return;
    var r = el.getBoundingClientRect();
    var W = Math.max(1, Math.ceil(r.width)), H = Math.max(1, Math.ceil(r.height));
    if (W < 4 || H < 4) { el.classList.add('done'); return; }
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cv = el._cv;
    cv.width = W * dpr; cv.height = H * dpr;
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var col = el._colour || (el._colour = textColour(el));
    var grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#b8131a');
    grad.addColorStop(1, '#f37837');

    var C = WIPE;
    var RS = C.OFFSET + C.COVER + C.HOLD;   // text becomes visible here
    var RSg = RS + C.OFFSET;
    var END = RSg + C.REVEAL;
    var seed = (Math.random() * 1000) | 0;
    el._busy = true;

    function seg(t, a, b) { if (t <= a) return 0; if (t >= b) return 1; return ease((t - a) / (b - a)); }

    function edge(edgeX, dir) {
      var g0 = Math.floor((edgeX - C.BAND) / C.CELL), g1 = Math.ceil((edgeX + C.BAND) / C.CELL);
      for (var gx = g0; gx <= g1; gx++) {
        var cx = gx * C.CELL + C.CELL / 2;
        if (cx < -C.CELL || cx > W + C.CELL) continue;
        var dist = dir * (cx - edgeX);
        for (var gy = 0; gy * C.CELL < H; gy++) {
          var p = dist / C.BAND * 0.5 + 0.5 + (Math.random() - 0.5) * C.FLICK;
          if (p > hash(gx, gy, seed)) ctx.fillRect(gx * C.CELL, gy * C.CELL, C.CELL + C.OVER, C.CELL + C.OVER);
        }
      }
    }

    function bar(fr, style) {
      var L = fr * W, R = L + W;
      ctx.fillStyle = style;
      var cl = Math.max(0, L + C.BAND), cr = Math.min(W, R - C.BAND);
      if (cr > cl) ctx.fillRect(cl, 0, cr - cl, H);
      edge(L, 1); edge(R, -1);
    }

    var t0 = performance.now(), shown = false;
    function frame(now) {
      var t = now - t0;
      ctx.clearRect(0, 0, W, H);
      var gF = seg(t, 0, C.COVER) - 1 + seg(t, RSg, RSg + C.REVEAL);
      var tF = seg(t, C.OFFSET, C.OFFSET + C.COVER) - 1 + seg(t, RS, RS + C.REVEAL);
      if (!shown && t >= RS) { el.classList.add('done'); shown = true; }
      bar(tF, col);
      bar(gF, grad);
      if (t < END) requestAnimationFrame(frame);
      else { ctx.clearRect(0, 0, W, H); el.classList.add('done'); el._busy = false; }
    }
    requestAnimationFrame(frame);
  }

  function initWipes() {
    var els = $$('.fx-wipe');
    if (!els.length) return;
    if (qa || reduced || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('done'); });
      return;
    }
    // Wait for webfonts so the canvas matches the final text metrics.
    var start = function () {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          io.unobserve(en.target);
          var delay = parseInt(en.target.getAttribute('data-wipe-delay') || '0', 10);
          setTimeout(function () { runWipe(en.target); }, delay);
        });
      }, { rootMargin: '0px 0px -14% 0px', threshold: 0.25 });
      els.forEach(function (el) {
        prepWipe(el);
        // Already scrolled past: show the finished state, do not animate.
        if (el.getBoundingClientRect().bottom < 0) { el.classList.add('done'); return; }
        io.observe(el);
      });
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(start).catch(start);
    else start();
  }

  /* 07 AMBIENT DOT GRID --------------------------------------- */
  // The texture behind the hero. A grid of squares whose brightness
  // rides two slow sine waves, with a soft lift under the cursor.
  // Drawn in alpha buckets so the whole field costs a handful of
  // fill calls per frame instead of thousands.
  function initGrid(canvas) {
    if (!canvas || reduced) return;
    var ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0, cell = 11, cols = 0, rows = 0;
    var BUCKETS = 6;
    var xs = [], ys = [], counts = [];
    var mx = 0.5, my = 0.5, tmx = 0.5, tmy = 0.5, pointer = 0;
    var t = 0, last = performance.now(), acc = 0;
    var tint = canvas.getAttribute('data-tint') || 'warm';

    function size() {
      var r = canvas.getBoundingClientRect();
      W = Math.max(1, Math.round(r.width));
      H = Math.max(1, Math.round(r.height));
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Keep the cell count sane on very large screens.
      cell = W > 1700 ? 13 : W > 1100 ? 11 : 9;
      cols = Math.ceil(W / cell) + 1;
      rows = Math.ceil(H / cell) + 1;
      var cap = cols * rows;
      xs = []; ys = []; counts = [];
      for (var b = 0; b < BUCKETS; b++) {
        xs.push(new Float32Array(cap));
        ys.push(new Float32Array(cap));
        counts.push(0);
      }
      makeGradient();
    }

    var grad;
    function makeGradient() {
      grad = ctx.createLinearGradient(0, H, W, 0);
      if (tint === 'cool') {
        grad.addColorStop(0, '#5b6ba8');
        grad.addColorStop(0.55, '#8894c6');
        grad.addColorStop(1, '#f37837');
      } else {
        grad.addColorStop(0, '#b8131a');
        grad.addColorStop(0.45, '#f37837');
        grad.addColorStop(1, '#ffd9b8');
      }
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      for (var b = 0; b < BUCKETS; b++) counts[b] = 0;

      // Pointer eases toward its target so the field never snaps.
      mx += (tmx - mx) * 0.06;
      my += (tmy - my) * 0.06;
      var px = mx * W, py = my * H;
      var reach = Math.min(W, H) * 0.55;

      for (var gy = 0; gy < rows; gy++) {
        var y = gy * cell;
        for (var gx = 0; gx < cols; gx++) {
          var x = gx * cell;
          var w1 = Math.sin((gx * 0.62 + gy * 0.78) * 0.085 - t * 1.05);
          var w2 = Math.sin((gx * -0.5 + gy * 0.66) * 0.062 - t * 0.68);
          var v = 0.5 + 0.5 * (0.62 * w1 + 0.38 * w2);
          v = v * v;                                   // bias toward dark, so bright cells read as sparks
          v += (hash(gx, gy, 7) - 0.5) * 0.22;         // per-cell jitter = the dither texture
          if (pointer > 0.01) {
            var dx = x - px, dy = y - py;
            var d = Math.sqrt(dx * dx + dy * dy) / reach;
            if (d < 1) v += (1 - d) * (1 - d) * 0.75 * pointer;
          }
          if (v < 0.2) continue;
          var b2 = v > 0.98 ? 5 : (v * BUCKETS) | 0;
          if (b2 > 5) b2 = 5;
          var n = counts[b2]++;
          xs[b2][n] = x; ys[b2][n] = y;
        }
      }

      ctx.fillStyle = grad;
      for (var b3 = 0; b3 < BUCKETS; b3++) {
        var n2 = counts[b3];
        if (!n2) continue;
        ctx.globalAlpha = 0.05 + b3 * 0.085;
        var s = b3 < 2 ? 1.6 : b3 < 4 ? 2.4 : 3.4;
        var ax = xs[b3], ay = ys[b3];
        for (var i = 0; i < n2; i++) ctx.fillRect(ax[i], ay[i], s, s);
      }
      ctx.globalAlpha = 1;
    }

    function loop(now) {
      var dt = Math.min((now - last) / 1000, 0.1);
      last = now; acc += dt;
      if (acc >= 1 / 32) { t += acc; acc = 0; draw(); }
      raf = requestAnimationFrame(loop);
    }

    var raf = null, visible = true;
    function start() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
    function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }

    window.addEventListener('pointermove', function (e) {
      var r = canvas.getBoundingClientRect();
      tmx = clamp((e.clientX - r.left) / r.width, -0.4, 1.4);
      tmy = clamp((e.clientY - r.top) / r.height, -0.4, 1.4);
      pointer = 1;
    }, { passive: true });
    window.addEventListener('pointerleave', function () { pointer = 0; }, { passive: true });

    var ro = ('ResizeObserver' in window) ? new ResizeObserver(size) : null;
    if (ro) ro.observe(canvas); else window.addEventListener('resize', size);

    // Only animate while the hero is actually on screen.
    if (!qa && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        visible = en[0].isIntersecting;
        visible ? start() : stop();
      }, { threshold: 0 }).observe(canvas);
    }
    document.addEventListener('visibilitychange', function () {
      document.hidden ? stop() : (visible && start());
    });

    size();
    draw();
    canvas.classList.add('ready');
    if (qa) return;              // QA renders one deterministic frame
    start();
  }

  /* 08 COUNTERS ------------------------------------------------ */
  function initCounters() {
    var els = $$('[data-count]');
    if (!els.length) return;
    if (qa || reduced || !('IntersectionObserver' in window)) {
      els.forEach(function (el) {
        el.textContent = (el.getAttribute('data-prefix') || '') +
          el.getAttribute('data-count') + (el.getAttribute('data-suffix') || '');
      });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        var el = en.target;
        var target = parseFloat(el.getAttribute('data-count')) || 0;
        var pre = el.getAttribute('data-prefix') || '';
        var suf = el.getAttribute('data-suffix') || '';
        var dur = 1500, t0 = performance.now();
        (function tick(now) {
          var p = clamp((now - t0) / dur, 0, 1);
          var e = 1 - Math.pow(1 - p, 3);
          el.textContent = pre + Math.round(target * e) + suf;
          if (p < 1) requestAnimationFrame(tick);
        })(t0);
      });
    }, { threshold: 0.4 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* 09 ACCORDION ----------------------------------------------- */
  function initAccordion() {
    $$('.acc').forEach(function (acc) {
      var single = acc.getAttribute('data-single') !== 'false';
      $$('.acc__item', acc).forEach(function (item) {
        var btn = $('.acc__btn', item);
        var panel = $('.acc__panel', item);
        if (!btn || !panel) return;
        btn.setAttribute('aria-expanded', item.classList.contains('open') ? 'true' : 'false');
        if (item.classList.contains('open')) panel.style.height = 'auto';

        btn.addEventListener('click', function () {
          var willOpen = !item.classList.contains('open');
          if (single && willOpen) {
            $$('.acc__item.open', acc).forEach(function (other) {
              if (other === item) return;
              var op = $('.acc__panel', other), ob = $('.acc__btn', other);
              op.style.height = op.scrollHeight + 'px';
              requestAnimationFrame(function () { op.style.height = '0px'; });
              other.classList.remove('open');
              ob.setAttribute('aria-expanded', 'false');
            });
          }
          item.classList.toggle('open', willOpen);
          btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
          if (willOpen) {
            panel.style.height = panel.scrollHeight + 'px';
            panel.addEventListener('transitionend', function done(e) {
              if (e.propertyName !== 'height') return;
              panel.style.height = 'auto';
              panel.removeEventListener('transitionend', done);
            });
          } else {
            panel.style.height = panel.scrollHeight + 'px';
            requestAnimationFrame(function () { panel.style.height = '0px'; });
          }
        });
      });
    });
  }

  /* 10 TABS ---------------------------------------------------- */
  function initTabs() {
    $$('[data-tabs]').forEach(function (group) {
      var tabs = $$('.tab', group);
      var panels = $$('.tabpanel', group);
      function select(i) {
        tabs.forEach(function (t, n) { t.setAttribute('aria-selected', n === i ? 'true' : 'false'); });
        panels.forEach(function (p, n) { p.hidden = n !== i; });
      }
      tabs.forEach(function (t, i) {
        t.addEventListener('click', function () { select(i); });
        t.addEventListener('keydown', function (e) {
          var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
          if (!d) return;
          e.preventDefault();
          var n = (i + d + tabs.length) % tabs.length;
          tabs[n].focus(); select(n);
        });
      });
      select(0);
    });
  }

  /* 11 MISC ---------------------------------------------------- */
  // QA: ?qa&solo=<section id> renders one section on its own, and
  // ?qa&p=0.45 pins the scrollytelling scene at a chosen progress.
  // Screenshot tooling captures the top of the layout, so this is how a
  // mid-page, mid-animation state gets photographed.
  function initQaView() {
    if (!qa) return;
    var solo = /[?&]solo=([\w-]+)/.exec(location.search);
    if (!solo) return;
    $$('main > section').forEach(function (sec) {
      if (sec.id !== solo[1]) sec.remove();
    });
    var kept = document.getElementById(solo[1]);
    if (kept) kept.style.paddingTop = '7rem';
  }

  function initMisc() {
    $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
    $$('a[target="_blank"]').forEach(function (a) {
      if (!a.getAttribute('rel')) a.setAttribute('rel', 'noopener noreferrer');
    });
  }

  /* 12 SCROLL PROGRESS ---------------------------------------- */
  function initProgress() {
    var bar = $('.scroll-progress');
    if (!bar || reduced) return null;
    return function () {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var p = h > 0 ? clamp(window.pageYOffset / h, 0, 1) : 0;
      bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    };
  }

  /* 13 POINTER SPOTLIGHT --------------------------------------- */
  // Cards pick up a soft highlight that follows the cursor. Pure CSS
  // custom properties, so it costs nothing when nothing is hovered.
  function initSpotlight() {
    if (reduced || !window.matchMedia('(hover:hover)').matches) return;
    document.addEventListener('pointermove', function (e) {
      var card = e.target.closest && e.target.closest('.spot,.card,.tool,.org,.svc');
      if (!card) return;
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      card.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    }, { passive: true });
  }

  /* 14 MAGNETIC BUTTONS ---------------------------------------- */
  function initMagnetic() {
    if (reduced || !window.matchMedia('(hover:hover)').matches) return;
    $$('[data-magnetic]').forEach(function (el) {
      var raf = null, tx = 0, ty = 0, cx = 0, cy = 0;
      function loop() {
        cx += (tx - cx) * 0.16;
        cy += (ty - cy) * 0.16;
        el.style.transform = 'translate3d(' + cx.toFixed(2) + 'px,' + cy.toFixed(2) + 'px,0)';
        if (Math.abs(tx - cx) > 0.1 || Math.abs(ty - cy) > 0.1) raf = requestAnimationFrame(loop);
        else { raf = null; el.style.transform = tx || ty ? el.style.transform : ''; }
      }
      function start() { if (!raf) raf = requestAnimationFrame(loop); }
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        tx = (e.clientX - (r.left + r.width / 2)) * 0.22;
        ty = (e.clientY - (r.top + r.height / 2)) * 0.32;
        start();
      });
      el.addEventListener('pointerleave', function () { tx = 0; ty = 0; start(); });
    });
  }

  /* 15 DEPTH PARALLAX ------------------------------------------ */
  // Layers in [data-depth] drift against the pointer at different
  // rates, which reads as depth without any 3D.
  function initDepth() {
    var scenes = $$('[data-depth-scene]');
    if (!scenes.length || reduced || !window.matchMedia('(hover:hover)').matches) return;
    scenes.forEach(function (scene) {
      var layers = $$('[data-depth]', scene);
      var tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
      function loop() {
        cx += (tx - cx) * 0.07;
        cy += (ty - cy) * 0.07;
        layers.forEach(function (l) {
          var d = parseFloat(l.getAttribute('data-depth')) || 0;
          l.style.transform = 'translate3d(' + (cx * d).toFixed(2) + 'px,' + (cy * d).toFixed(2) + 'px,0)';
        });
        if (Math.abs(tx - cx) > 0.05 || Math.abs(ty - cy) > 0.05) raf = requestAnimationFrame(loop);
        else raf = null;
      }
      function start() { if (!raf) raf = requestAnimationFrame(loop); }
      window.addEventListener('pointermove', function (e) {
        var r = scene.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) return;
        tx = (e.clientX / window.innerWidth - 0.5) * 44;
        ty = (e.clientY / window.innerHeight - 0.5) * 30;
        start();
      }, { passive: true });
    });
  }

  /* 16 HORIZONTAL RAIL ----------------------------------------- */
  function initRail() {
    $$('.rail-wrap').forEach(function (wrap) {
      var rail = $('.rail', wrap);
      var prev = $('[data-rail="prev"]', wrap);
      var next = $('[data-rail="next"]', wrap);
      if (!rail) return;
      function step() {
        var first = rail.firstElementChild;
        return first ? first.getBoundingClientRect().width + 24 : 320;
      }
      function sync() {
        var max = rail.scrollWidth - rail.clientWidth - 2;
        if (prev) prev.disabled = rail.scrollLeft <= 2;
        if (next) next.disabled = rail.scrollLeft >= max;
      }
      if (prev) prev.addEventListener('click', function () { rail.scrollBy({ left: -step(), behavior: reduced ? 'auto' : 'smooth' }); });
      if (next) next.addEventListener('click', function () { rail.scrollBy({ left: step(), behavior: reduced ? 'auto' : 'smooth' }); });
      rail.addEventListener('scroll', sync, { passive: true });
      window.addEventListener('resize', sync, { passive: true });
      sync();
    });
  }

  /* 17 SCROLLYTELLING SCENE ------------------------------------ */
  // One pinned diagram that builds itself as the reader scrolls:
  // scattered events -> event log -> discovered process -> the places
  // it deviates -> a monitor that keeps watching. The vector layer is
  // SVG (crisp labels, real text); the moving tokens are canvas.
  function initScrolly() {
    var root = $('[data-scrolly]');
    if (!root) return null;

    var stage = $('.scrolly__stage', root);
    var svg = $('svg', stage);
    var canvas = $('canvas', stage);
    var steps = $$('.scrolly__step', root);
    if (!stage || !svg || !canvas) return null;

    var VB = { w: 720, h: 576 };
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var scale = 1;

    var edges = $$('#edges path', svg);
    var devEdges = $$('#dev path', svg);
    var nodes = $$('.scene__node', svg);
    var badges = $$('.scene__badge', svg);
    var logGroup = $('#log', svg);
    var scatterLabel = $('#scatter-label', svg);
    var panel = $('#panel', svg);
    var spark = $('#spark', svg);

    // Freeze the drawn length of every path so we can scrub it.
    function pathLen(p) { try { return p.getTotalLength(); } catch (e) { return 0; } }
    edges.concat(devEdges).forEach(function (p) {
      var L = pathLen(p);
      p.style.strokeDasharray = L;
      p.style.strokeDashoffset = L;
      p._len = L;
    });
    if (spark) { var sl = pathLen(spark); spark.style.strokeDasharray = sl; spark.style.strokeDashoffset = sl; spark._len = sl; }

    // --- token layouts -------------------------------------------------
    var N = window.innerWidth < 900 ? 90 : 150;
    var tokens = [];
    var COLS = 12, ROWS = Math.ceil(N / COLS);
    for (var i = 0; i < N; i++) {
      var col = i % COLS, row = (i / COLS) | 0;
      tokens.push({
        sx: 60 + hash(i, 3, 11) * (VB.w - 120),
        sy: 70 + hash(i, 7, 23) * (VB.h - 150),
        gx: 96 + col * 44 + (hash(i, 5, 31) - 0.5) * 5,
        gy: 150 + row * 26 + (hash(i, 9, 41) - 0.5) * 4,
        edge: null, t: hash(i, 13, 53), speed: 0.055 + hash(i, 17, 61) * 0.07,
        dev: false, r: 1.9 + hash(i, 19, 71) * 1.7
      });
    }
    // Spread tokens over the discovered path, and mark the ones that take
    // the shortcut so they can turn red later.
    function assignPaths() {
      var main = edges.filter(function (p) { return p._len > 0; });
      var dev = devEdges.filter(function (p) { return p._len > 0; });
      if (!main.length) return;
      tokens.forEach(function (tk, i) {
        if (dev.length && i % 7 === 0) { tk.edge = dev[i % dev.length]; tk.dev = true; }
        else { tk.edge = main[i % main.length]; tk.dev = false; }
      });
    }
    assignPaths();

    function size() {
      var r = stage.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      scale = r.width / VB.w;
      ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    }

    var ease = function (x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
    var seg = function (p, a, b) { return ease(clamp((p - a) / (b - a), 0, 1)); };
    var lerp = function (a, b, t) { return a + (b - a) * t; };

    var pinned = qa ? /[?&]p=([\d.]+)/.exec(location.search) : null;
    var progress = 0, flow = 0, lastT = performance.now(), raf = null, visible = false;

    function paintVector(p) {
      var pGrid = seg(p, 0.02, 0.20);
      var pGraph = seg(p, 0.26, 0.46);
      var pDev = seg(p, 0.52, 0.68);
      var pMon = seg(p, 0.76, 0.94);

      if (scatterLabel) scatterLabel.style.opacity = (1 - seg(p, 0.02, 0.14)).toFixed(3);
      if (logGroup) logGroup.style.opacity = (pGrid * (1 - pGraph)).toFixed(3);

      nodes.forEach(function (n, i) {
        var t = clamp((pGraph - i * 0.055) / (1 - nodes.length * 0.055 || 1), 0, 1);
        n.style.opacity = t.toFixed(3);
        n.style.transform = 'translateY(' + ((1 - t) * 14).toFixed(2) + 'px)';
      });
      edges.forEach(function (e, i) {
        var t = clamp((pGraph - 0.1 - i * 0.045) / 0.55, 0, 1);
        e.style.strokeDashoffset = (e._len * (1 - t)).toFixed(2);
        e.style.opacity = t > 0 ? 1 : 0;
      });
      devEdges.forEach(function (e, i) {
        var t = clamp((pDev - i * 0.18) / 0.7, 0, 1);
        e.style.strokeDashoffset = (e._len * (1 - t)).toFixed(2);
        e.style.opacity = t > 0 ? 1 : 0;
      });
      badges.forEach(function (b, i) {
        var t = clamp((pDev - 0.3 - i * 0.18) / 0.5, 0, 1);
        b.style.opacity = t.toFixed(3);
        b.style.transform = 'translateY(' + ((1 - t) * 8).toFixed(2) + 'px)';
      });
      if (panel) {
        panel.style.opacity = pMon.toFixed(3);
        panel.style.transform = 'translateY(' + ((1 - pMon) * 26).toFixed(2) + 'px)';
      }
      if (spark) spark.style.strokeDashoffset = (spark._len * (1 - clamp((pMon - 0.25) / 0.7, 0, 1))).toFixed(2);
    }

    function paintTokens(p, dt) {
      var pGrid = seg(p, 0.02, 0.20);
      var pGraph = seg(p, 0.26, 0.46);
      var pDev = seg(p, 0.52, 0.68);
      var pFade = seg(p, 0.80, 0.96);
      ctx.clearRect(0, 0, VB.w, VB.h);
      if (pFade >= 1) return;

      flow += dt;
      for (var i = 0; i < tokens.length; i++) {
        var tk = tokens[i];
        var x = lerp(tk.sx, tk.gx, pGrid);
        var y = lerp(tk.sy, tk.gy, pGrid);
        if (pGraph > 0 && tk.edge && tk.edge._len) {
          var t = (tk.t + flow * tk.speed) % 1;
          var pt = tk.edge.getPointAtLength(t * tk.edge._len);
          x = lerp(x, pt.x, pGraph);
          y = lerp(y, pt.y, pGraph);
        }
        var alpha = (0.46 + 0.42 * pGraph) * (1 - pFade);
        if (tk.dev) {
          ctx.fillStyle = 'rgba(' + Math.round(lerp(255, 184, pDev)) + ',' +
            Math.round(lerp(220, 19, pDev)) + ',' + Math.round(lerp(190, 26, pDev)) + ',' + alpha.toFixed(3) + ')';
        } else {
          ctx.fillStyle = 'rgba(243,120,55,' + alpha.toFixed(3) + ')';
        }
        ctx.beginPath();
        ctx.arc(x, y, tk.r, 0, 6.2832);
        ctx.fill();
      }
    }

    function loop(now) {
      var dt = Math.min((now - lastT) / 1000, 0.05);
      lastT = now;
      paintTokens(progress, dt);
      raf = visible ? requestAnimationFrame(loop) : null;
    }

    function onScroll() {
      var r = root.getBoundingClientRect();
      var travel = root.offsetHeight - window.innerHeight;
      progress = travel > 0 ? clamp(-r.top / travel, 0, 1) : 0;
      if (pinned) progress = clamp(parseFloat(pinned[1]), 0, 1);
      paintVector(progress);
      if (qa) paintTokens(progress, 0);
      var idx = clamp(Math.floor(progress * steps.length + 0.12), 0, steps.length - 1);
      steps.forEach(function (s, i) { s.classList.toggle('is-active', i === idx); });
    }

    if (!qa && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        visible = en[0].isIntersecting;
        if (visible && !raf) { lastT = performance.now(); raf = requestAnimationFrame(loop); }
      }, { rootMargin: '150px' }).observe(root);
    } else { visible = !qa; }

    window.addEventListener('resize', function () { size(); onScroll(); }, { passive: true });
    size();

    if (reduced) {
      // Show the finished diagram, no scrubbing.
      paintVector(1);
      paintTokens(0.62, 0);
      steps.forEach(function (s) { s.classList.add('is-active'); });
      return null;
    }
    onScroll();
    if (qa) return onScroll;     // QA renders one deterministic frame
    if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(loop); }
    return onScroll;
  }

  /* BOOT ------------------------------------------------------- */
  function boot() {
    initSmoothScroll();
    var onTheme = initTheme();
    var onHeader = initHeader();
    initReveal();
    initWipes();
    initCounters();
    initAccordion();
    initTabs();
    initQaView();
    initMisc();
    initSpotlight();
    initMagnetic();
    initDepth();
    initRail();
    $$('canvas[data-grid]').forEach(initGrid);
    var onProgress = initProgress();
    var onScrolly = initScrolly();

    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        if (onTheme) onTheme();
        if (onHeader) onHeader();
        if (onProgress) onProgress();
        if (onScrolly) onScrolly();
        ticking = false;
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    onScroll();

    // QA: lets a test harness force a synchronous update after scrolling,
    // without waiting on requestAnimationFrame.
    if (qa) {
      window.coneyRefresh = function () {
        if (onTheme) onTheme();
        if (onHeader) onHeader();
        if (onProgress) onProgress();
        if (onScrolly) onScrolly();
      };
    }

    // QA: ?qa&y=1800 jumps straight to a scroll offset for screenshots.
    if (qa) {
      var y = /[?&]y=(\d+)/.exec(location.search);
      if (y) {
        window.scrollTo(0, parseInt(y[1], 10));
        onScroll();
      }
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
