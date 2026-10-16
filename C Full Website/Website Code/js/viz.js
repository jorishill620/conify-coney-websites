/* =============================================================
   CONIFY — interactive product visuals
   One module per product page, each bound to [data-viz="…"].
   Under prefers-reduced-motion or ?qa every visual jumps to its
   finished state, so nothing important is hidden behind motion.

   match     "Vind een match voor mij": six questions → the best-fitting product
   desk      homepage hero: camera moves into the monitor, three acts on screen

   All six product visuals had modules here until October 2026. They are now
   self-contained components built by the developers, kept whole in
   _partials/viz/ and documented in section 33 of css/conify.css. Diligent's
   risk matrix (modules.riskmap) was the last to go, on 16 October 2026, when
   Storyboards replaced it. The old modules are in the git history.
   ============================================================= */
(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var QA = new URLSearchParams(location.search).has('qa');
  var REDUCED = QA || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';

  function svg(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function html(tag, cls, inner) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (inner != null) n.innerHTML = inner;
    return n;
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, REDUCED ? 0 : ms); }); }
  function onView(node, cb, threshold) {
    if (REDUCED || !('IntersectionObserver' in window)) { cb(); return; }
    threshold = threshold || 0.35;
    // Trigger when the given share of the element is visible, or when it fills
    // 40% of the viewport (for visuals taller than the screen).
    var io = new IntersectionObserver(function (e) {
      var en = e[0], vh = window.innerHeight || 1;
      if (en.isIntersecting && (en.intersectionRatio >= threshold || en.intersectionRect.height >= vh * 0.4)) { io.disconnect(); cb(); }
    }, { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] });
    io.observe(node);
  }
  function nl(n) { return Math.round(n).toLocaleString('nl-NL'); }
  function esc(t) { var d = document.createElement('div'); d.textContent = t; return d.innerHTML; }
  function countTo(node, to, ms, fmt) {
    fmt = fmt || nl;
    if (REDUCED || document.hidden) { node.textContent = fmt(to); node.dataset.v = to; return Promise.resolve(); }
    return new Promise(function (res) {
      var from = parseFloat(node.dataset.v || 0), t0 = performance.now();
      (function f(t) {
        var p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 3);
        node.textContent = fmt(from + (to - from) * e);
        if (p < 1) requestAnimationFrame(f); else { node.dataset.v = to; res(); }
      })(t0);
    });
  }
  function table(cols, rows, opts) {
    opts = opts || {};
    var t = html('table', 'vtable');
    t.innerHTML = '<thead><tr>' + cols.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead>';
    var tb = html('tbody');
    rows.forEach(function (r, i) {
      var tr = html('tr', REDUCED ? '' : 'in');
      tr.style.animationDelay = (i * 60) + 'ms';
      if (opts.hit && opts.hit(r, i)) tr.classList.add('hit');
      tr.innerHTML = r.map(function (c, j) { return '<td' + (opts.num && opts.num.indexOf(j) > -1 ? ' class="num"' : '') + '>' + c + '</td>'; }).join('');
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    return t;
  }

  var modules = {};

  /* ---------------------------------------------------------------
     "Vind een match voor mij": six questions, then the best-fitting product
     --------------------------------------------------------------- */
  modules.match = function (root) {
    var data = JSON.parse($('#match-data').textContent);
    var Q = data.questions, P = data.products;
    var ORDER = ['acl', 'diligent', 'knime', 'process', 'evidant', '3rdrisk'];   // tie-break
    var start = $('.match__start', root), quiz = $('.match__quiz', root), result = $('.match__result', root);
    var links = {};
    $$('.match__links a', root).forEach(function (a) { links[a.dataset.key] = a.getAttribute('href'); });
    var answers = {}, step = 0;

    function track(name, params) { if (window.gtag) window.gtag('event', name, params || {}); }
    function icon(id) { return id ? '<svg class="glyph" aria-hidden="true"><use href="#' + id + '"/></svg>' : ''; }
    function option(q, id) { return q.options.filter(function (o) { return o.id === id; })[0]; }
    function show(panel) {
      [start, quiz, result].forEach(function (p) { p.hidden = p !== panel; });
      panel.classList.remove('is-entering'); panel.offsetWidth; panel.classList.add('is-entering');
      var top = root.getBoundingClientRect().top + window.scrollY - 90;
      if (window.scrollY > top) window.scrollTo({ top: top, behavior: REDUCED ? 'auto' : 'smooth' });
    }

    /* One question per screen */
    function render() {
      var q = Q[step], chosen = answers[q.id] || [];
      var many = q.type === 'many';
      quiz.innerHTML =
        '<div class="match__top">' +
          '<button class="match__back" type="button"' + (step ? '' : ' hidden') + '>' + icon('g-chevron-left') + 'Terug</button>' +
          '<span class="match__count" aria-live="polite">Vraag ' + (step + 1) + ' van ' + Q.length + '</span>' +
        '</div>' +
        '<div class="match__progress" aria-hidden="true"><span style="width:' + Math.round((step + 1) / Q.length * 100) + '%"></span></div>' +
        '<h2 class="match__q" id="match-q" tabindex="-1">' + esc(q.q) + '</h2>' +
        (q.hint ? '<p class="match__hint">' + esc(q.hint) + '</p>' : '') +
        '<div class="match__options' + (q.chips ? ' match__options--chips' : '') + '" role="group" aria-labelledby="match-q">' +
          q.options.map(function (o) {
            return '<button type="button" class="match__opt" data-id="' + o.id + '" aria-pressed="' + (chosen.indexOf(o.id) > -1) + '">' +
              icon(o.icon) + '<span>' + esc(o.label) + '</span></button>';
          }).join('') +
        '</div>' +
        (many ? '<div class="match__next"><button class="btn" type="button" data-act="next"' + (chosen.length ? '' : ' disabled') + '>' +
          (step === Q.length - 1 ? 'Bekijk mijn match' : 'Volgende') + '</button></div>' : '');

      $$('.match__opt', quiz).forEach(function (b) {
        b.addEventListener('click', function () { choose(q, b.dataset.id); });
      });
      var back = $('.match__back', quiz);
      back.addEventListener('click', function () { step--; render(); });
      var next = $('[data-act="next"]', quiz);
      if (next) next.addEventListener('click', advance);
      paint(q);
      $('#match-q', quiz).focus({ preventScroll: true });
    }

    function choose(q, id) {
      var o = option(q, id), list = answers[q.id] || [];
      if (q.type === 'one') {
        answers[q.id] = [id];
        $$('.match__opt', quiz).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.id === id ? 'true' : 'false'); });
        setTimeout(advance, REDUCED ? 0 : 260);       // one answer: straight on
        return;
      }
      if (list.indexOf(id) > -1) list = list.filter(function (x) { return x !== id; });
      else if (o.exclusive) list = [id];
      else {
        list = list.filter(function (x) { return !option(q, x).exclusive; });
        if (q.max && list.length >= q.max) return;          // full: deselect one first
        list.push(id);
      }
      answers[q.id] = list;
      paint(q);
    }

    function paint(q) {
      var list = answers[q.id] || [], full = q.max && list.length >= q.max;
      $$('.match__opt', quiz).forEach(function (b) {
        var on = list.indexOf(b.dataset.id) > -1;
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.disabled = !!full && !on;                            // "Kies er maximaal twee"
      });
      var next = $('[data-act="next"]', quiz);
      if (next) next.disabled = !list.length;
    }

    function advance() {
      track('match_step', { step: step + 1, question: Q[step].id });
      if (step < Q.length - 1) { step++; render(); } else finish();
    }

    /* Add up, pick the match, explain it */
    function score() {
      var total = {}, modules = {}, reasons = {};
      ORDER.forEach(function (k) { total[k] = 0; reasons[k] = []; });
      Q.forEach(function (q) {
        (answers[q.id] || []).forEach(function (id) {
          var o = option(q, id);
          Object.keys(o.score || {}).forEach(function (k) {
            total[k] += o.score[k];
            if (o.why) reasons[k].push({ pts: o.score[k], why: o.why });
          });
          if (o.module) modules[o.module] = (modules[o.module] || 0) + 1;
        });
      });
      var ranked = ORDER.slice().sort(function (a, b) { return total[b] - total[a] || ORDER.indexOf(a) - ORDER.indexOf(b); });
      var mod = Object.keys(modules).sort(function (a, b) { return modules[b] - modules[a]; })[0];
      return { total: total, ranked: ranked, module: mod, reasons: reasons };
    }

    function finish() {
      var r = score(), win = r.ranked[0], second = r.ranked[1], p = P[win];
      var why = r.reasons[win].sort(function (a, b) { return b.pts - a.pts; }).slice(0, 3);
      var top = r.total[win] || 1;
      var pairKey = [win, second].sort().join('+');
      var pairText = data.pairs[pairKey] || (P[second].name + ' scoort ook hoog op jouw antwoorden.');
      var showPair = r.total[second] >= top * 0.5;

      result.innerHTML =
        '<p class="t-eyebrow">Jouw match</p>' +
        '<div class="match__winner" style="--c:' + p.color + '">' +
          '<span class="match__badge">' + icon(p.icon) + '</span>' +
          '<div><h2 class="match__name" id="match-name" tabindex="-1">' + esc(p.name) + '</h2><p class="match__line">' + esc(p.line) + '</p></div>' +
        '</div>' +
        (win === 'diligent' && r.module ? '<p class="match__module">Voor jou het meest relevant: <a href="' + links[r.module] + '">' + esc(data.modules[r.module]) + '</a></p>' : '') +
        '<h3 class="match__sub">Waarom dit bij je past</h3>' +
        '<ul class="match__why">' + why.map(function (w) { return '<li>' + icon('g-check-circle') + '<span>' + esc(w.why) + '</span></li>'; }).join('') + '</ul>' +
        (showPair ? '<div class="match__pair" style="--c:' + P[second].color + '">' + icon(P[second].icon) +
          '<p><strong>Past goed bij ' + esc(P[second].name) + '.</strong> ' + esc(pairText) + ' <a class="more" href="' + links[second] + '">Bekijk ' + esc(P[second].name) + '</a></p></div>' : '') +
        '<h3 class="match__sub">Zo scoren de oplossingen op jouw antwoorden</h3>' +
        '<ol class="match__rank">' + r.ranked.map(function (k) {
          return '<li style="--c:' + P[k].color + '"' + (k === win ? ' class="is-win"' : '') + '><span>' + esc(P[k].name) + '</span>' +
            '<i><b style="width:' + Math.max(3, Math.round(r.total[k] / top * 100)) + '%"></b></i></li>';
        }).join('') + '</ol>' +
        '<div class="match__included">' +
          '<p>' + icon('g-check-circle') + '<span><strong>Implementatie inbegrepen.</strong> Ons eigen team richt ' + esc(p.name) + ' in en begeleidt de livegang.</span></p>' +
          '<p>' + icon('g-training') + '<span><strong>Training erbij:</strong> ' + esc(p.training) + '. <a class="more" href="' + links.training + '#' + p.anchor + '">Bekijk de trainingen</a></span></p>' +
        '</div>' +
        '<div class="btn-row mt-3">' +
          '<a class="btn" href="' + links.contact + '" data-act="contact">Bespreek dit advies</a>' +
          '<a class="btn btn--ghost" href="' + links[win] + '">Bekijk ' + esc(p.name) + '</a>' +
          '<button class="match__again" type="button" data-act="again">' + icon('g-refresh') + 'Doe de test opnieuw</button>' +
        '</div>' +
        '<p class="match__note">Dit is een eerste indicatie. In een gesprek maken we het concreet voor jouw organisatie.</p>';

      // The contact form picks this up, so sales knows the context.
      var summary = 'Mijn match uit de keuzehulp: ' + p.name + (showPair ? ' (past goed bij ' + P[second].name + ')' : '') + '.\n' +
        Q.map(function (q) { return q.q + ' ' + (answers[q.id] || []).map(function (id) { return option(q, id).label; }).join(', '); }).join('\n') +
        '\n\nMijn vraag: ';
      try { sessionStorage.setItem('conify-match', summary); } catch (e) { /* private mode: no prefill */ }

      $('[data-act="contact"]', result).addEventListener('click', function () { track('match_contact', { product: win }); });
      $('[data-act="again"]', result).addEventListener('click', function () {
        answers = {}; step = 0; show(quiz); render(); track('match_restart');
      });
      show(result);
      $('#match-name', result).focus({ preventScroll: true });
      track('match_result', { product: win, second: second });
    }

    $('[data-act="start"]', start).addEventListener('click', function () {
      step = 0; answers = {}; show(quiz); render(); track('match_start');
    });

    // ?match=demo shows an example result (for checking the layout).
    if (new URLSearchParams(location.search).get('match') === 'demo') {
      answers = { rol: ['audit'], doel: ['populatie', 'grc'], regels: ['ib'], data: ['erp'], wie: ['auditors'], nu: ['excel'] };
      step = Q.length - 1; finish();
    }
  };

  /* DESK — homepage hero -----------------------------------------------
     Two phases, the way mercury.com does it.

     1. Pinned. The hero section is taller than the screen and the stage
        inside it sticks. Scrolling scrubs the camera into the monitor:
        the scroll position drives the move, so the visitor is in control.
     2. Landed. Once inside, the screen settles into a card with the
        caption under it (a section of its own) and the three acts — raw
        data, workflow, dashboard — play there on a loop, on their own
        clock, for as long as the section is on screen.

     Each frame writes a handful of CSS variables on the section; all
     movement is one transform on two elements, so the cost stays low.

     ?desk=<seconds> freezes the loop at that second, to check one frame. */
  modules.desk = function (root) {
    var hs = root.closest('.hs'), stage = root.closest('.hs__stage');
    if (!hs || !stage) return;
    var counters = $$('[data-count]', root).map(function (el) {
      return { el: el, to: parseFloat(el.dataset.count) || 0, act: el.dataset.act || '2' };
    });
    var G = null, inside = false, ticking = 0, frozen = false, frozenAt = 0;
    var isHero = hs.classList.contains('tile--hero');   // only the hero glides
    // .hs--loop has no camera and no desk: the acts just repeat while the
    // section is on screen, and the scene box is the picture.
    var loop = hs.classList.contains('hs--loop');

    function measure() {
      var sc = root.getBoundingClientRect(), st = stage.getBoundingClientRect();
      if (!sc.width || !st.width || !st.height) { G = null; return; }
      if (loop) {
        var ls = hs.style;
        ls.setProperty('--uw', sc.width + 'px'); ls.setProperty('--uh', sc.height + 'px');
        ls.setProperty('--kk', 1); ls.setProperty('--z', 1); ls.setProperty('--copy', 1);
        G = null; return;
      }
      // The drawing keeps its 1200x760 shape inside the scene box (SVG "meet"),
      // so work from that fitted rectangle, not from the box itself.
      var u = Math.min(sc.width / 1400, sc.height / 480);
      var ox = (sc.width - 1400 * u) / 2, oy = (sc.height - 480 * u) / 2;
      var regW = 660 * u, regH = 296 * u, regBottom = oy + 320 * u;  // where the monitor lives
      // The screen follows the shape of the stage, so at the end of the move it
      // covers it exactly. On a portrait screen that would give a portrait
      // monitor, so the shape is kept landscape and the crop opens up instead.
      var a = Math.max(st.width / st.height, 1.5), mw, mh;
      if (regW / regH > a) { mh = regH; mw = regH * a; } else { mw = regW; mh = regW / a; }
      var mx = (sc.width - mw) / 2, my = Math.max(oy + 8 * u, regBottom - mh);
      var bz = Math.max(5, 9 * u), sh = Math.max(6, oy + 332 * u - (my + mh + bz));
      var S = st.width / mw;
      G = {
        S: S, mh: mh, mhEnd: st.height / S, uw: st.width, uh: st.height,
        dx: (st.left + st.width / 2) - (sc.left + mx + mw / 2),
        dy: (st.top + st.height / 2) - (sc.top + my + mh / 2)
      };
      var set = hs.style;
      set.setProperty('--mx', mx + 'px'); set.setProperty('--my', my + 'px');
      set.setProperty('--mw', mw + 'px'); set.setProperty('--mh', mh + 'px');
      set.setProperty('--bz', bz + 'px'); set.setProperty('--sw', 30 * u + 'px');
      set.setProperty('--sh', sh + 'px'); set.setProperty('--fw', 140 * u + 'px');
      set.setProperty('--ox', (mx + mw / 2) + 'px'); set.setProperty('--oy', (my + mh / 2) + 'px');
      set.setProperty('--fx', (st.left - sc.left) + 'px'); set.setProperty('--fy', (st.top - sc.top) + 'px');
      set.setProperty('--uw', st.width + 'px'); set.setProperty('--uh', st.height + 'px');
      set.setProperty('--kk', mw / st.width);
    }

    function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function smooth(v) { v = cl(v); return v * v * (3 - 2 * v); }

    /* Phase 1, as a share of the scroll through the section: the camera is
       inside at 0.45 and the screen has settled into a card at 0.68. The first
       scroll down carries the visitor to SNAP, where the film is playing, so
       the camera move costs a flick instead of a screenful of scrolling. */
    var ZOOM_TO = 0.45, CARD_FROM = 0.5, CARD_TO = 0.68, SNAP = 0.72, SNAP_MS = 750;

    /* Phase 2: one turn of the film, in seconds. In loop mode the turn starts
       at act 2, so the clock never visits act 1. */
    var CYCLE = 15.0,
        A1_OUT = 4.4,
        A2_IN = 4.6, A2_FROM = 5.0, A2_TO = 8.6, A2_OUT = 8.8,
        A3_IN = 9.0, A3_FROM = 9.4, A3_TO = 12.6, A3_OUT = 14.6;

    /* Act 1: someone clicking from file to file. Four stops, and while the
       camera is still on its way in this is all that plays, on repeat. */
    var STEP = 1.1, TRAVEL = 0.72, WALK_END = 4.4;
    var WIDE = [{ x: 34, y: 40 }, { x: 43, y: 10, s: 2 }, { x: 57, y: 64, s: 5 },
                { x: 73, y: 23, s: 3 }, { x: 23, y: 61, s: 4 }];
    var NARROW = [{ x: 52, y: 26 }, { x: 56, y: 39, s: 2 }, { x: 30, y: 66, s: 3 },
                  { x: 30, y: 14, s: 1 }, { x: 56, y: 45, s: 2 }];
    var walk = WIDE, focused = null, hasCursor = !!$('.dks__cursor', root);

    function pointer(t) {
      var step = Math.min(walk.length - 1, Math.floor(t / STEP) + 1);
      var from = walk[step - 1], to = walk[step], into = t - (step - 1) * STEP;
      var f = smooth(cl(into / TRAVEL));
      var st = hs.style;
      st.setProperty('--cx', from.x + (to.x - from.x) * f);
      st.setProperty('--cy', from.y + (to.y - from.y) * f);
      st.setProperty('--click', into < TRAVEL ? 0 : 1 - cl((into - TRAVEL) / 0.5));
      var want = into >= TRAVEL - 0.05 ? to.s : null;
      if (want !== focused) {
        if (focused) { var o = $('.dks--' + focused, root); if (o) o.classList.remove('is-focus'); }
        focused = want;
        if (focused) { var n = $('.dks--' + focused, root); if (n) n.classList.add('is-focus'); }
      }
    }

    function camera(p) {
      var z = smooth(p), st = hs.style;
      st.setProperty('--z', z);
      st.setProperty('--copy', 1 - smooth(cl(p / 0.45)));
      var want = z >= 1;
      if (want !== inside) { inside = want; hs.classList.toggle('is-inside', inside); }
      if (!G) return;
      if (!inside) {
        st.setProperty('--mh', (G.mh + (G.mhEnd - G.mh) * smooth(cl((z - 0.45) / 0.55))) + 'px');
        st.setProperty('--t', 'translate(' + (G.dx * z) + 'px,' + (G.dy * z) + 'px) scale(' + (1 + (G.S - 1) * z) + ')');
      }
    }

    // The screen shrinks into a card, which gives the caption room underneath.
    function shape(c) {
      if (!G) return;
      var st = hs.style, pad = 26 * c, padt = 16 * c, padb = 96 * c;
      st.setProperty('--card', c);
      st.setProperty('--pad', pad + 'px');
      st.setProperty('--padt', padt + 'px');
      st.setProperty('--padb', padb + 'px');
      st.setProperty('--kk2', Math.min((G.uw - pad * 2) / G.uw, (G.uh - padt - padb) / G.uh));
    }

    function acts(t) {
      var a1 = t > A3_OUT ? cl((t - A3_OUT) / 0.4) : 1 - cl((t - A1_OUT) / 0.4);
      var a2 = cl((t - A2_IN) / 0.4) * (1 - cl((t - A2_OUT) / 0.4));
      var a3 = cl((t - A3_IN) / 0.4) * (1 - cl((t - A3_OUT) / 0.4));
      var g2 = smooth(cl((t - A2_FROM) / (A2_TO - A2_FROM)));
      var g3 = smooth(cl((t - A3_FROM) / (A3_TO - A3_FROM)));
      var st = hs.style;
      st.setProperty('--a1', a1); st.setProperty('--a2', a2); st.setProperty('--a3', a3);
      st.setProperty('--g2', g2); st.setProperty('--g3', g3);
      counters.forEach(function (c) {
        count(c.el, Math.round(c.to * (c.act === '3' ? g3 : c.act === '1' ? 1 : g2)));
      });
      if (a1 > 0 && hasCursor) pointer(t < WALK_END ? t : 0);
    }
    function count(node, v) { if (node.dataset.v !== String(v)) { node.dataset.v = v; node.textContent = nl(v); } }

    /* The loop runs on its own clock, only while the film is on screen. */
    var clock = 0, last = 0, running = false, visible = true;

    var landed = false, raf = 0, timer = 0;

    // Animation frames are not delivered everywhere (a background tab, an
    // embedded preview, some webviews). A timer runs alongside as a safety
    // net, so the film plays even where requestAnimationFrame stays silent;
    // whichever fires first advances the clock and cancels the other.
    function schedule() {
      if (!running) return;
      raf = requestAnimationFrame(tick);
      timer = setTimeout(tick, 100);
    }
    function tick() {
      cancelAnimationFrame(raf); clearTimeout(timer);
      if (!running || frozen) return;
      var now = performance.now();
      clock = (clock + Math.min(0.25, (now - last) / 1000)) % (loop ? CYCLE - A2_IN : landed ? CYCLE : WALK_END);
      last = now;
      acts(loop ? A2_IN + clock : clock);
      schedule();
    }
    function runLoop(on) {
      if (frozen || on === running) return;
      running = on;
      if (on) { last = performance.now(); schedule(); }
      else { cancelAnimationFrame(raf); clearTimeout(timer); }
    }

    function update() {
      if (frozen) return;            // ?desk=… holds one frame
      if (loop) { landed = true; if (visible) runLoop(true); return; }
      var r = hs.getBoundingClientRect(), span = r.height - stage.offsetHeight;
      var p = span > 0 ? cl(-r.top / span) : 0;
      camera(cl(p / ZOOM_TO));
      shape(smooth(cl((p - CARD_FROM) / (CARD_TO - CARD_FROM))));
      // Before the camera has arrived only act 1 plays, so the files on the
      // screen are already busy while the visitor is scrolling in.
      var wasLanded = landed;
      landed = p >= ZOOM_TO;
      if (wasLanded && !landed) clock = 0;
      if (visible) runLoop(true);
    }
    function onScroll() {
      var y = window.pageYOffset, dy = y - seen;
      seen = y;
      var now = performance.now();
      if (now - ticking >= 16) { ticking = now; update(); }   // at most one update per frame
      // A gentle scroll gets the nudge; someone flinging the page past it is
      // left alone.
      if (isHero && dy > 2 && dy < 40 && !nudged && !touching) {
        var r = hs.getBoundingClientRect(), span = hs.offsetHeight - stage.offsetHeight;
        var p = span > 0 ? cl(-r.top / span) : 1;
        // The hero is at the top of the screen and the camera has hardly moved.
        if (r.top < 120 && p < 0.3) nudge(span, y);
      }
    }

    /* The nudge: one glide to the point where the film has landed. It plays
       the camera move at a decent pace, and any scroll up or key press hands
       control straight back. Scrolling on past it is free. */
    var seen = 0, nudged = false, touching = false, gliding = false,
        glideFrom = 0, glideTo = 0, glideT0 = 0, gRaf = 0, gTimer = 0;

    function nudge(span, from) {
      var to = Math.round(hs.offsetTop + span * SNAP);
      if (to - from < 60) return;
      nudged = true; gliding = true; glideFrom = from; glideTo = to;
      glideT0 = performance.now();
      glide();
    }
    function glide() {
      cancelAnimationFrame(gRaf); clearTimeout(gTimer);
      if (!gliding) return;
      var e = cl((performance.now() - glideT0) / SNAP_MS);
      window.scrollTo(0, glideFrom + (glideTo - glideFrom) * smooth(e));
      update();                      // drive the camera ourselves, not via scroll events
      if (e >= 1) { gliding = false; return; }
      gRaf = requestAnimationFrame(glide); gTimer = setTimeout(glide, 40);
    }
    function stopGlide() { gliding = false; cancelAnimationFrame(gRaf); clearTimeout(gTimer); }

    var tm;
    function remeasure() {
      clearTimeout(tm);
      tm = setTimeout(function () {
        hs.classList.remove('is-inside'); inside = false;
        pickWalk(); measure();
        if (REDUCED) return;
        if (frozen) { camera(1); shape(1); acts(frozenAt); } else update();
      }, 120);
    }

    function pickWalk() { walk = innerWidth <= 734 ? NARROW : WIDE; }
    pickWalk();

    measure();
    // The copy above the scene changes height while fonts load, which moves
    // everything, so measure again whenever the scene or the stage resizes.
    if ('ResizeObserver' in window) {
      var ro = new ResizeObserver(remeasure);
      ro.observe(root); ro.observe(stage);
    }
    addEventListener('load', remeasure);
    addEventListener('resize', remeasure);
    if (REDUCED) return;            // still hero: desk, dashboard, no film

    acts(loop ? A2_IN : 0);
    update();
    if (loop) {
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (e) {
          visible = e[0].isIntersecting;
          if (!visible) runLoop(false); else { last = performance.now(); update(); }
        }, { threshold: 0.05 }).observe(stage);
      }
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) runLoop(false); else { last = performance.now(); update(); }
      });
      return;
    }

    var frameAt = new URLSearchParams(location.search).get('desk');
    if (frameAt !== null) { frozen = true; running = false; frozenAt = parseFloat(frameAt) || 0; camera(1); shape(1); acts(frozenAt); return; }

    seen = window.pageYOffset;
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('wheel', function (e) { if (gliding && e.deltaY < 0) stopGlide(); }, { passive: true });
    addEventListener('keydown', stopGlide);
    addEventListener('touchstart', function () { touching = true; stopGlide(); }, { passive: true });
    addEventListener('touchend', function () { touching = false; }, { passive: true });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) {
        visible = e[0].isIntersecting;
        if (!visible) runLoop(false); else update();
      }, { threshold: 0.1 }).observe(stage);
    }
    // Nothing to play in a background tab; pick up where we left off on return.
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) runLoop(false); else { last = performance.now(); update(); }
    });
  };

  $$('[data-viz]').forEach(function (root) {
    var m = modules[root.dataset.viz];
    if (m) m(root);
  });
})();
