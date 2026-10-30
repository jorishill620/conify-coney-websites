/* =============================================================
   CONEY SOLUTIONS — interactive visuals
   One module per visual, each bound to [data-viz="…"]. Every module
   starts by itself when it scrolls into view and then hands control
   to the visitor. Under prefers-reduced-motion or ?qa every visual
   jumps to its finished state, so nothing important hides behind
   motion. All data is fictional and labelled as such on the page.

   population   Data-analyse: steekproef vs volledige populatie
   conformance  Process mining: zo is het ontworpen vs zo loopt het echt
   monitor      Data-driven GRC: periodieke toets vs continuous monitoring
   partner      Adviespartner: losse projecten vs een vaste partner
   flex         Analyticspartner: inzet per maand die meebeweegt
   transfer     Aanpak: kennisoverdracht over de looptijd van een opdracht
   scan         Datavolwassenheidsscan: zeven vragen → niveau en advies

   The data of each module sits at the top of that module.
   ============================================================= */
(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var QA = new URLSearchParams(location.search).has('qa');
  var REDUCED = QA || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';
  var modules = {};

  function svg(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, REDUCED ? 0 : ms); }); }
  function onView(node, cb, threshold) {
    if (REDUCED || !('IntersectionObserver' in window)) { cb(); return; }
    threshold = threshold || 0.35;
    // Trigger when the given share is visible, or when it fills 40% of the viewport.
    var io = new IntersectionObserver(function (e) {
      var en = e[0], vh = window.innerHeight || 1;
      if (en.isIntersecting && (en.intersectionRatio >= threshold || en.intersectionRect.height >= vh * 0.4)) { io.disconnect(); cb(); }
    }, { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] });
    io.observe(node);
  }
  // Runs fn(now) every frame, but only while the element is on screen.
  function whileVisible(node, fn) {
    var running = false;
    function loop(now) { if (!running) return; fn(now); requestAnimationFrame(loop); }
    if (!('IntersectionObserver' in window)) { running = true; requestAnimationFrame(loop); return; }
    new IntersectionObserver(function (e) {
      var was = running;
      running = e[0].isIntersecting;
      if (running && !was) requestAnimationFrame(loop);
    }, { threshold: 0.05 }).observe(node);
  }
  function nl(n) { return Math.round(n).toLocaleString('nl-NL'); }
  function euro(n) { return '€ ' + nl(n); }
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
  // Small deterministic random generator, so the fictional data is the same on every visit.
  function rng(seed) {
    return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  }
  function esc(t) { var d = document.createElement('div'); d.textContent = t; return d.innerHTML; }
  function icon(id) { return id ? '<svg class="glyph" aria-hidden="true"><use href="#' + id + '"/></svg>' : ''; }
  function setPressed(btns, active) { btns.forEach(function (b) { b.setAttribute('aria-pressed', b === active ? 'true' : 'false'); }); }

  /* ---------------------------------------------------------------
     POPULATION: steekproef vs volledige populatie (Data-analyse)
     1.440 payments in a 60 × 24 grid. The sample of 25 is fixed so it
     finds nothing, which is exactly the point.
     --------------------------------------------------------------- */

  /* ---------------------------------------------------------------
     CONFORMANCE: zo is het ontworpen vs zo loopt het echt (Process mining)
     --------------------------------------------------------------- */
  modules.conformance = function (root) {
    var NODES = ['Aanvraag', 'Goedkeuring', 'Inkooporder', 'Ontvangst', 'Factuur', 'Betaling'];
    var X0 = 10, STEP = 128, W = 96, H = 40, Y = 160;
    var DESIGN = { conf: 100, variants: 1, time: 7.5, dev: 0 };
    var ACTUAL = { conf: 75, variants: 43, time: 11.2, dev: 364 };
    var DEVS = [
      { id: 'skip', name: 'Zonder goedkeuring', n: 88, c: '#b8131a', risk: 'Hoog',
        d: 'M58 160 C58 96 314 96 314 160', label: [186, 104, '88 zonder goedkeuring'],
        why: 'De goedkeuringsstap is overgeslagen: de order is direct aangemaakt, vaak door iemand met ruime rechten in het systeem.',
        control: 'Vier-ogen-goedkeuring vóór de inkooporder', cases: 'PO-40718, PO-40944, PO-41203 …' },
      { id: 'po', name: 'Factuur vóór order', n: 132, c: '#b8131a', risk: 'Hoog',
        d: 'M570 200 C570 290 314 290 314 200', label: [442, 284, '132 factuur vóór order'],
        why: 'De factuur kwam binnen voordat er een order was. De order is achteraf aangemaakt om de betaling mogelijk te maken.',
        control: 'Geen factuur zonder inkooporder (no PO, no pay)', cases: 'PO-40102, PO-40377, PO-41880 …' },
      { id: 'change', name: 'Gewijzigd na goedkeuring', n: 104, c: '#f37837', risk: 'Middel',
        d: 'M330 160 C330 112 352 67 380 67 H500 C522 67 470 118 460 160', label: [440, 40, '104 gewijzigd na akkoord'], node: true,
        why: 'Prijs of hoeveelheid is aangepast nadat de order was goedgekeurd, zonder nieuwe goedkeuring. Rework, en een route om de goedkeuring heen.',
        control: 'Hergoedkeuring bij een wijziging boven een drempel', cases: 'PO-40511, PO-40660, PO-41012 …' },
      { id: 'sod', name: 'Functiescheiding doorbroken', n: 31, c: '#b8131a', risk: 'Hoog', sod: true,
        d: 'M186 200 C186 350 698 350 698 200', label: [442, 334, '31 · zelfde gebruiker keurt goed en betaalt'],
        why: 'Dezelfde gebruiker keurde de order goed én gaf de betaling vrij. Precies wat functiescheiding moet voorkomen.',
        control: 'Functiescheiding tussen goedkeuren en betalen', cases: 'PO-40209, PO-41455, PO-41790 …' },
      { id: 'dup', name: 'Dubbele betaling', n: 9, c: '#b8131a', risk: 'Hoog',
        d: 'M746 172 C780 148 780 214 746 190', label: [784, 238, '9 dubbel'], end: true,
        why: 'Dezelfde factuur is twee keer betaald: zelfde leverancier, bedrag en factuurnummer.',
        control: 'Controle op dubbele facturen vóór de betaalrun', cases: 'PO-40866, PO-41231 …' }
    ];
    var s = $('.cf__svg', root), modeBtns = $$('[data-mode]', root);
    var k = function (n) { return $('[data-k="' + n + '"]', root); };

    var gMain = svg('g', {}, s), gDev = svg('g', {}, s), gTok = svg('g', {}, s), gNodes = svg('g', {}, s);
    // Main line and nodes
    var mainPath = svg('path', { class: 'cf-edge', d: 'M' + X0 + ' 180 H' + (X0 + STEP * 5 + W) }, gMain);
    NODES.forEach(function (t, i) {
      var g = svg('g', { class: 'cf-node' }, gNodes), x = X0 + i * STEP;
      svg('rect', { x: x, y: Y, width: W, height: H, rx: 20 }, g);
      svg('text', { x: x + W / 2, y: Y + 25 }, g).textContent = t;
    });
    svg('text', { class: 'cf-lab', x: 395, y: 372 }, gNodes).textContent = 'Schematisch voorbeeld · purchase-to-pay';

    // Deviation groups (hidden until "Zo loopt het echt")
    DEVS.forEach(function (d) {
      d.g = svg('g', { class: 'cf-grp is-off' }, gDev);
      d.p = svg('path', { class: d.sod ? 'cf-sod' : 'cf-dev', d: d.d, style: 'stroke:' + d.c }, d.g);
      d.len = d.p.getTotalLength();
      if (d.node) {
        var ng = svg('g', { class: 'cf-node extra' }, d.g);
        svg('rect', { x: 380, y: 50, width: 120, height: 34, rx: 17 }, ng);
        svg('text', { x: 440, y: 72 }, ng).textContent = 'Order gewijzigd';
      }
      if (d.sod) {
        [186, 698].forEach(function (x) {
          var b = svg('g', { class: 'cf-badge' }, d.g);
          svg('rect', { x: x - 11, y: 206, width: 22, height: 22, rx: 11 }, b);
          svg('path', { d: 'M' + (x - 4.5) + ' 223a4.5 4.5 0 0 1 9 0M' + x + ' 216.5m-2.6 0a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0', fill: 'none', stroke: '#fff', 'stroke-width': 1.6 }, b);
        });
      }
      var tx = svg('text', { x: d.label[0], y: d.label[1], 'text-anchor': d.end ? 'end' : 'middle', style: 'font:600 11.5px var(--font-body);fill:' + d.c }, d.g);
      tx.textContent = d.label[2];
    });

    // Side list
    k('list').innerHTML = DEVS.map(function (d) {
      return '<li><button type="button" data-dev="' + d.id + '" style="--c:' + d.c + '" aria-pressed="false" disabled><i></i><span>' + esc(d.name) + '</span><b>0</b></button></li>';
    }).join('');
    var devBtns = $$('[data-dev]', root);

    var mode = 'design', sel = null, token = 0;
    function kpis(v) {
      countTo(k('conf'), v.conf, 700, function (x) { return Math.round(x) + '%'; });
      countTo(k('var'), v.variants, 700);
      countTo(k('time'), v.time, 700, function (x) { return x.toFixed(1).replace('.', ',') + ' d'; });
      countTo(k('dev'), v.dev, 700);
      k('conf').classList.toggle('bad', v.conf < 100);
      k('dev').classList.toggle('bad', v.dev > 0);
    }
    function select(id) {
      sel = sel === id ? null : id;
      DEVS.forEach(function (d) {
        d.g.classList.toggle('is-dim', !!sel && d.id !== sel);
        d.p.classList.toggle('is-sel', d.id === sel && !d.sod);
      });
      devBtns.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.dev === sel ? 'true' : 'false'); });
      var d = DEVS.filter(function (x) { return x.id === sel; })[0];
      k('detail').innerHTML = d ? '<div class="vdetail"><h4>' + esc(d.name) + '</h4><p>' + esc(d.why) + '</p><dl>' +
        '<dt>Cases</dt><dd>' + d.n + ' · ' + esc(d.cases) + '</dd><dt>Risico</dt><dd>' + d.risk + '</dd><dt>Control</dt><dd>' + esc(d.control) + '</dd></dl></div>' : '';
      k('hint').innerHTML = d ? 'Klik nogmaals om alle afwijkingen te zien.' : 'Klik op een afwijking voor de cases, het risico en de control die het had moeten voorkomen.';
    }
    function setMode(m) {
      var my = ++token;
      mode = m; setPressed(modeBtns, m === 'design' ? modeBtns[0] : modeBtns[1]);
      if (sel) select(sel);
      if (m === 'design') {
        DEVS.forEach(function (d) { d.g.classList.add('is-off'); });
        devBtns.forEach(function (b) { b.disabled = true; $('b', b).textContent = '0'; });
        kpis(DESIGN);
        k('hint').innerHTML = 'Op papier loopt elke order netjes van aanvraag tot betaling. Klik op <b>Zo loopt het echt</b>.';
        return;
      }
      kpis(ACTUAL);
      DEVS.forEach(function (d, i) {
        setTimeout(function () {
          if (my !== token) return;
          d.g.classList.remove('is-off');
          devBtns[i].disabled = false; $('b', devBtns[i]).textContent = nl(d.n);
        }, REDUCED ? 0 : 250 + i * 320);
      });
      k('hint').innerHTML = 'Een kwart van de orders volgt een andere route dan ontworpen. Klik op een afwijking voor de cases, het risico en de control.';
    }

    // Moving cases: main flow always, deviating cases only in "actual".
    var tokens = [], last = { main: 0 };
    var mainLen = mainPath.getTotalLength();
    whileVisible(root, function (now) {
      if (REDUCED) return;
      if (now - last.main > 420 && tokens.length < 60) {
        last.main = now;
        tokens.push({ p: mainPath, len: mainLen, t0: now, dur: 6200, c: svg('circle', { r: 4, class: 'cf-tok' }, gTok) });
      }
      if (mode === 'actual') DEVS.forEach(function (d) {
        if (d.sod) return;
        var every = 5200 / Math.max(1, d.n / 20);
        if (!last[d.id] || now - last[d.id] > every) {
          last[d.id] = now;
          tokens.push({ p: d.p, len: d.len, t0: now, dur: 2600, dev: d, c: svg('circle', { r: 3.6, class: 'cf-tok dev', style: 'fill:' + d.c }, gTok) });
        }
      });
      tokens = tokens.filter(function (tk) {
        var p = (now - tk.t0) / tk.dur;
        if (p >= 1 || (tk.dev && mode !== 'actual')) { tk.c.remove(); return false; }
        var pt = tk.p.getPointAtLength(p * tk.len);
        tk.c.setAttribute('cx', pt.x); tk.c.setAttribute('cy', pt.y);
        tk.c.style.opacity = tk.dev && sel && tk.dev.id !== sel ? 0.15 : 1;
        return true;
      });
    });

    modeBtns[0].addEventListener('click', function () { setMode('design'); });
    modeBtns[1].addEventListener('click', function () { setMode('actual'); });
    devBtns.forEach(function (b) { b.addEventListener('click', function () { select(b.dataset.dev); }); });

    kpis(DESIGN);
    if (REDUCED) { setMode('actual'); select('po'); return; }
    onView(root, function () {
      var start = token;
      setTimeout(function () { if (token === start) setMode('actual'); }, 2200);
      setTimeout(function () { if (token === start + 1 && !sel) select('po'); }, 4600);
    }, 0.45);
  };

  /* ---------------------------------------------------------------
     MONITOR: toets per kwartaal vs continuous monitoring (Data-driven GRC)
     One quarter (92 days), four controls, six incidents. The quarterly
     test samples 25 transactions at the end and finds two of them.
     --------------------------------------------------------------- */
  modules.monitor = function (root) {
    var DAYS = 92, X0 = 170, X1 = 704, LANE_Y = 34, LANE_H = 50, LANE_GAP = 12;
    var LANES = ['Functiescheiding', 'Wijziging bankrekening', 'Dubbele betalingen', 'Goedkeuring > € 10.000'];
    var INC = [
      { lane: 2, day: 9, amount: 18400, text: 'Dubbele betaling aan Q-Parts B.V.', act: 'geblokkeerd vóór de betaalrun', who: 'AP-team', sample: false },
      { lane: 1, day: 23, amount: 42750, text: 'Nieuwe bankrekening Nordvik, twee dagen voor betaling', act: 'terugbelcheck uitgevoerd', who: 'treasury', sample: true },
      { lane: 3, day: 34, amount: 27900, text: 'Order boven € 10.000 zonder tweede goedkeuring', act: 'alsnog ter goedkeuring', who: 'inkoop', sample: true },
      { lane: 0, day: 47, amount: 12300, text: 'Zelfde gebruiker keurt goed en betaalt', act: 'rechten aangepast', who: 'IT en controller', sample: false },
      { lane: 2, day: 61, amount: 6120, text: 'Dubbele betaling aan Delta Facilitair', act: 'creditnota aangevraagd', who: 'AP-team', sample: false },
      { lane: 1, day: 78, amount: 31500, text: 'Bankrekening gewijzigd buiten het proces', act: 'betaling aangehouden', who: 'treasury', sample: false }
    ];
    var MONTHS = [[1, 'jul'], [32, 'aug'], [63, 'sep']];
    function x(day) { return X0 + (day - 1) / (DAYS - 1) * (X1 - X0); }
    function laneY(i) { return LANE_Y + i * (LANE_H + LANE_GAP); }
    function date(day) {
      day = Math.floor(day);
      var m = day <= 31 ? ['jul', day] : day <= 62 ? ['aug', day - 31] : ['sep', day - 62];
      return m[1] + ' ' + m[0];
    }
    var s = $('.mon__svg', root), modeBtns = $$('[data-mode]', root), play = $('[data-act="play"]', root);
    var k = function (n) { return $('[data-k="' + n + '"]', root); };
    var feed = k('feed');

    // Static: lanes, labels, month grid
    var bottom = laneY(LANES.length) - LANE_GAP;
    MONTHS.forEach(function (m) {
      svg('line', { class: 'mon-grid', x1: x(m[0]), x2: x(m[0]), y1: LANE_Y - 10, y2: bottom + 6 }, s);
      svg('text', { class: 'mon-axis', x: x(m[0]) + 4, y: bottom + 22 }, s).textContent = m[1];
    });
    svg('text', { class: 'mon-axis', x: X1, y: bottom + 22, 'text-anchor': 'end' }, s).textContent = '30 sep';
    LANES.forEach(function (t, i) {
      svg('rect', { class: 'mon-lane', x: X0 - 6, y: laneY(i), width: X1 - X0 + 12, height: LANE_H, rx: 10 }, s);
      svg('text', { class: 'mon-lab', x: 0, y: laneY(i) + LANE_H / 2 + 4 }, s).textContent = t;
    });
    var gExp = svg('g', {}, s), gMarks = svg('g', {}, s);
    INC.forEach(function (inc) {
      var cy = laneY(inc.lane) + LANE_H / 2;
      inc.exp = svg('rect', { class: 'mon-exp', x: x(inc.day), y: cy - 7, width: 0, height: 14, rx: 7 }, gExp);
      inc.dot = svg('circle', { class: 'mon-inc is-hidden', cx: x(inc.day), cy: cy, r: 7 }, gMarks);
      inc.det = svg('g', { class: 'mon-det is-hidden' }, gMarks);
      inc.miss = svg('text', { class: 'mon-miss', x: X1 - 4, y: cy - 12, 'text-anchor': 'end', opacity: 0 }, gMarks);
      inc.miss.textContent = 'niet gevonden';
    });
    var review = svg('g', { opacity: 0 }, s);
    svg('line', { class: 'mon-review', x1: X1, x2: X1, y1: LANE_Y - 18, y2: bottom + 6 }, review);
    svg('text', { class: 'mon-reviewlab', x: X1 - 6, y: LANE_Y - 22, 'text-anchor': 'end' }, review).textContent = 'Kwartaaltoets · steekproef 25';
    var head = svg('g', {}, s);
    svg('line', { class: 'mon-head', x1: 0, x2: 0, y1: LANE_Y - 10, y2: bottom + 6 }, head);
    svg('circle', { class: 'mon-headdot', cx: 0, cy: LANE_Y - 10, r: 4 }, head);

    var mode = 'periodic', token = 0;
    function detectDay(inc) { return mode === 'continuous' ? inc.day + 1 : (inc.sample ? DAYS : null); }
    function drawDetect(inc) {
      inc.det.innerHTML = '';
      var d = detectDay(inc), cy = laneY(inc.lane) + LANE_H / 2;
      if (d == null) return;
      var g = inc.det, cx = x(d);
      svg('circle', { cx: cx, cy: cy, r: 8, fill: mode === 'continuous' ? '#1f8a4c' : '#b8131a' }, g);
      svg('path', { d: 'M' + (cx - 3.5) + ' ' + cy + 'l2.4 2.4 4.6-4.8', fill: 'none', stroke: '#fff', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
    }
    function reset() {
      INC.forEach(function (inc) {
        inc.dot.classList.add('is-hidden'); inc.det.classList.add('is-hidden');
        inc.exp.setAttribute('width', 0); inc.miss.setAttribute('opacity', 0); drawDetect(inc);
      });
      review.setAttribute('opacity', 0);
      feed.innerHTML = '<p class="mon__empty">Nog geen signalen.</p>';
      k('found').textContent = '0 / 6'; k('lag').textContent = '–'; k('risk').textContent = '€ 0'; k('risk').dataset.v = 0;
      k('found').classList.remove('good', 'bad'); k('risk').classList.remove('bad');
    }
    function addFeed(html, late) {
      var empty = $('.mon__empty', feed); if (empty) empty.remove();
      var d = document.createElement('div'); if (late) d.className = 'late';
      d.innerHTML = '<span>' + html + '</span>';
      feed.insertBefore(d, feed.firstChild);
      while (feed.children.length > 5) feed.removeChild(feed.lastChild);
    }
    function state(day) {
      // Paint everything up to "day".
      var found = 0, lagSum = 0, missed = 0;
      INC.forEach(function (inc) {
        if (day < inc.day) return;
        inc.dot.classList.remove('is-hidden');
        var d = detectDay(inc), end = d == null ? Math.min(day, DAYS) : Math.min(day, d);
        inc.exp.setAttribute('width', Math.max(0, x(end) - x(inc.day)));
        if (d != null && day >= d) { inc.det.classList.remove('is-hidden'); found++; lagSum += d - inc.day; }
        if (d == null && day >= DAYS) { inc.miss.setAttribute('opacity', 1); missed += inc.amount; }
      });
      k('day').textContent = date(Math.min(day, DAYS));
      k('found').textContent = found + ' / 6';
      k('lag').textContent = found ? (Math.round(lagSum / found) + (Math.round(lagSum / found) === 1 ? ' dag' : ' dagen')) : '–';
      return { found: found, missed: missed };
    }
    function finish() {
      var r = state(DAYS);
      if (mode === 'periodic') {
        review.setAttribute('opacity', 1);
        addFeed('<small>30 sep</small>Kwartaaltoets op een steekproef van 25 transacties: 2 bevindingen. Vier incidenten blijven buiten beeld.', true);
        k('found').classList.add('bad'); k('risk').classList.add('bad');
      } else {
        k('found').classList.add('good');
        addFeed('<small>30 sep</small>Kwartaal afgesloten: alle zes incidenten binnen een dag gesignaleerd en opgevolgd.');
      }
      countTo(k('risk'), r.missed, REDUCED ? 0 : 700, euro);
      head.setAttribute('transform', 'translate(' + X1 + ' 0)');
    }
    function run() {
      var my = ++token; reset();
      if (REDUCED) {
        if (mode === 'continuous') INC.forEach(function (inc) { addFeed('<small>' + date(inc.day + 1) + '</small>' + esc(inc.text) + ' · ' + esc(inc.act) + ' (' + esc(inc.who) + ')'); });
        finish(); return;
      }
      var t0 = performance.now(), DUR = 7000, lastDay = 0;
      (function f(now) {
        if (my !== token) return;
        var day = 1 + Math.min(1, (now - t0) / DUR) * (DAYS - 1);
        head.setAttribute('transform', 'translate(' + x(day) + ' 0)');
        state(day);
        var whole = Math.floor(day);
        for (var dd = lastDay + 1; dd <= whole; dd++) {
          INC.forEach(function (inc) {
            if (mode === 'continuous' && dd === inc.day + 1) addFeed('<small>' + date(dd) + '</small>' + esc(inc.text) + ' · ' + esc(inc.act) + ' (' + esc(inc.who) + ')');
          });
        }
        lastDay = whole;
        if (day < DAYS) requestAnimationFrame(f); else finish();
      })(t0);
    }
    function setMode(m) { mode = m; setPressed(modeBtns, m === 'periodic' ? modeBtns[0] : modeBtns[1]); run(); }
    modeBtns[0].addEventListener('click', function () { setMode('periodic'); });
    modeBtns[1].addEventListener('click', function () { setMode('continuous'); });
    play.addEventListener('click', run);

    reset(); head.setAttribute('transform', 'translate(' + X0 + ' 0)');
    if (REDUCED) { setMode('continuous'); return; }
    onView(root, function () {
      run();
      var mine = token;
      setTimeout(function () { if (token === mine) setMode('continuous'); }, 9800);
    }, 0.45);
  };

  /* ---------------------------------------------------------------
     PARTNER: losse projecten vs vaste adviespartner (Adviespartner)
     The line illustrates the principle (knowledge of your organisation
     over 24 months); it is labelled as an illustration on the page.
     --------------------------------------------------------------- */

  /* ---------------------------------------------------------------
     FLEX: inzet per maand die meebeweegt (Analyticspartner)
     --------------------------------------------------------------- */

  /* ---------------------------------------------------------------
     TRANSFER: kennisoverdracht over 26 weken (Aanpak)
     Top: where the work happens (insourcing: our secured environment,
     co-sourcing: at your location). Bottom: our effort goes down while
     your team's independence goes up.
     --------------------------------------------------------------- */

  /* ---------------------------------------------------------------
     SCAN: datavolwassenheidsscan. Questions, levels and advice live in
     the page (script#scan-data); this only asks, scores and explains.
     --------------------------------------------------------------- */

  /* MODULES-BELOW */

  $$('[data-viz]').forEach(function (root) {
    var m = modules[root.dataset.viz];
    if (m) m(root);
  });
})();
