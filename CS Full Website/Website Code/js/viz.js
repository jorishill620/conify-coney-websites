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
  modules.population = function (root) {
    var COLS = 60, ROWS = 24, GAP = 16, R = 5;
    var TESTS = [
      { id: 'order', name: 'Betaald zonder inkooporder', n: 14, amount: 38400, c: '#b8131a',
        why: '14 betalingen zonder goedgekeurde order. Inkoop buiten het proces om, en buiten het budget.' },
      { id: 'weekend', name: 'Geboekt in het weekend', n: 11, amount: 21950, c: '#d7322a',
        why: '11 betalingen in het weekend geboekt en vrijgegeven. Geen fout op zich, wel een vraag waard.' },
      { id: 'dup', name: 'Dubbele betalingen', n: 9, amount: 64210, c: '#e5482f',
        why: '9 facturen twee keer betaald: zelfde leverancier, bedrag en factuurnummer. Direct terug te vorderen.' },
      { id: 'bank', name: 'Bankrekening kort voor betaling gewijzigd', n: 5, amount: 60060, c: '#f37837',
        why: '5 keer een nieuw rekeningnummer vlak voor een grote betaling. Het klassieke patroon van CEO-fraude.' }
    ];
    var total = COLS * ROWS;
    var s = $('.pop__svg', root), modeBtns = $$('[data-mode]', root);
    var k = function (n) { return $('[data-k="' + n + '"]', root); };
    var list = k('tests');
    var rand = rng(20251);

    // Fictional population: assign exceptions to random cells.
    var cells = [], hits = {};
    for (var i = 0; i < total; i++) cells.push({ i: i, test: null });
    var free = cells.slice();
    TESTS.forEach(function (t) {
      hits[t.id] = [];
      for (var j = 0; j < t.n; j++) {
        var pick = free.splice(Math.floor(rand() * free.length), 1)[0];
        pick.test = t.id; hits[t.id].push(pick.i);
      }
    });
    // The sample: 25 cells without an exception, spread over the grid.
    var sample = [];
    while (sample.length < 25) {
      var c = Math.floor(rand() * total);
      if (!cells[c].test && sample.indexOf(c) < 0) sample.push(c);
    }

    var dots = [], rings = {};
    var gSweep = svg('rect', { class: 'pop-sweep', x: 0, y: 0, width: GAP * 2, height: ROWS * GAP + 6, rx: 6 }, s);
    var gDots = svg('g', {}, s), gRings = svg('g', {}, s);
    cells.forEach(function (cell) {
      var x = (cell.i % COLS) * GAP + GAP / 2, y = Math.floor(cell.i / COLS) * GAP + GAP / 2 + 3;
      cell.x = x; cell.y = y;
      dots.push(svg('circle', { class: 'pop-dot', cx: x, cy: y, r: R }, gDots));
    });
    sample.forEach(function (i) { rings[i] = svg('circle', { class: 'pop-ring', cx: cells[i].x, cy: cells[i].y, r: R + 2.6 }, gRings); });

    // Side panel list
    list.innerHTML = TESTS.map(function (t) {
      return '<li><button type="button" data-test="' + t.id + '" style="--c:' + t.c + '" aria-pressed="false" disabled>' +
        '<i></i><span>' + esc(t.name) + '</span><b data-n="' + t.id + '">0</b></button></li>';
    }).join('');
    var testBtns = $$('button[data-test]', list);

    var mode = null, token = 0, focus = null;
    function reset() {
      dots.forEach(function (d) { d.setAttribute('class', 'pop-dot'); });
      Object.keys(rings).forEach(function (i) { rings[i].classList.remove('is-on'); });
      gSweep.classList.remove('is-on');
      testBtns.forEach(function (b) { b.disabled = true; b.setAttribute('aria-pressed', 'false'); $('b', b).textContent = '0'; });
      focus = null;
    }
    function setText(scopeHtml, time, head, found, money, hint) {
      k('scope').innerHTML = scopeHtml; k('time').textContent = time; k('head').textContent = head;
      countTo(k('found'), found, 600); k('money').innerHTML = 'Risico in beeld: <b>' + euro(money) + '</b>';
      k('hint').innerHTML = hint;
    }

    function runSample() {
      var my = ++token; reset(); mode = 'sample'; setPressed(modeBtns, modeBtns[0]);
      k('foundlab').textContent = 'uitzonderingen gevonden';
      setText('Getest: <b>0</b> van 1.440 betalingen', 'Handmatig · circa 2 dagen', 'Steekproef', 0, 0,
        'We toetsen 25 willekeurige betalingen, zoals bij een klassieke controle.');
      var n = 0;
      (function step() {
        if (my !== token) return;
        if (n >= sample.length) {
          k('hint').innerHTML = '25 betalingen, <b>0 bevindingen.</b> Het beeld is schoon. Maar is het dat ook? Toets de <b>volledige populatie</b>.';
          return;
        }
        var i = sample[n++];
        rings[i].classList.add('is-on');
        dots[i].classList.add('is-ok');
        k('scope').innerHTML = 'Getest: <b>' + n + '</b> van 1.440 betalingen';
        setTimeout(step, REDUCED ? 0 : 70);
      })();
    }

    function runFull() {
      var my = ++token; reset(); mode = 'full'; setPressed(modeBtns, modeBtns[1]);
      k('foundlab').textContent = 'uitzonderingen gevonden';
      setText('Getest: <b>0</b> van 1.440 betalingen', 'Geautomatiseerd · enkele minuten', 'Volledige populatie', 0, 0,
        'Elke betaling gaat door alle vier de tests.');
      var counts = {}, found = 0, money = 0;
      TESTS.forEach(function (t) { counts[t.id] = 0; });
      var col = 0;
      gSweep.classList.add('is-on');
      function paintCol(cx) {
        for (var r = 0; r < ROWS; r++) {
          var cell = cells[r * COLS + cx];
          if (cell.test) {
            dots[cell.i].classList.add('is-hit');
            counts[cell.test]++; found++;
            var t = TESTS.filter(function (x) { return x.id === cell.test; })[0];
            money += t.amount / t.n;
          } else dots[cell.i].classList.add('is-ok');
        }
      }
      function finish() {
        gSweep.classList.remove('is-on');
        testBtns.forEach(function (b) { b.disabled = false; $('b', b).textContent = counts[b.dataset.test]; });
        k('scope').innerHTML = 'Getest: <b>1.440</b> van 1.440 betalingen';
        countTo(k('found'), found, REDUCED ? 0 : 500);
        k('money').innerHTML = 'Risico in beeld: <b>' + euro(Math.round(money)) + '</b>';
        k('hint').innerHTML = '<b>' + found + ' uitzonderingen</b> die de steekproef niet zag. Klik op een test om ze te bekijken.';
      }
      if (REDUCED) { for (var cx = 0; cx < COLS; cx++) paintCol(cx); finish(); return; }
      (function tick() {
        if (my !== token) return;
        paintCol(col);
        gSweep.setAttribute('x', col * GAP - GAP / 2);
        k('scope').innerHTML = 'Getest: <b>' + nl((col + 1) * ROWS) + '</b> van 1.440 betalingen';
        k('found').textContent = found; k('found').dataset.v = found;
        col++;
        if (col < COLS) setTimeout(tick, 34); else finish();
      })();
    }

    function focusTest(id) {
      focus = focus === id ? null : id;
      testBtns.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.test === focus ? 'true' : 'false'); });
      cells.forEach(function (cell) { dots[cell.i].classList.toggle('is-dim', !!focus && cell.test !== focus); });
      var t = TESTS.filter(function (x) { return x.id === focus; })[0];
      k('hint').innerHTML = t ? esc(t.why) + ' Samen: <b>' + euro(t.amount) + '</b>.' : 'Klik op een test om de uitzonderingen te bekijken.';
    }

    modeBtns[0].addEventListener('click', runSample);
    modeBtns[1].addEventListener('click', runFull);
    testBtns.forEach(function (b) { b.addEventListener('click', function () { if (mode === 'full') focusTest(b.dataset.test); }); });

    if (REDUCED) { runFull(); return; }
    onView(root, function () {
      runSample();
      setTimeout(function () { if (mode === 'sample' && token === 1) runFull(); }, 4200);
    }, 0.45);
  };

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
  modules.partner = function (root) {
    var M = 24, X0 = 44, X1 = 704, Y0 = 244, Y1 = 34;
    var PROJECTS = [[1, 4], [8, 10], [14, 17], [20, 22]];
    var SIGNALS = [
      { m: 6, t: 'Rapportages sluiten niet aan', d: 'Twee managementrapportages gebruiken verschillende definities van omzet. Voorstel: één definitie, één bron.' },
      { m: 10, t: 'Handwerk in de maandafsluiting', d: 'De controle op tussenrekeningen kost elke maand twee dagen. Voorstel: automatiseren, alleen uitzonderingen beoordelen.' },
      { m: 14, t: 'Nieuwe regelgeving in aantocht', d: 'Het raamwerk dekt de nieuwe eisen nog niet. Voorstel: drie controls toevoegen, voordat de accountant ernaar vraagt.' },
      { m: 18, t: 'Stamgegevens vervuilen', d: 'Dubbele leveranciers nemen toe sinds de nieuwe inkooptool. Voorstel: een wekelijkse controle en een opschoonactie.' },
      { m: 22, t: 'Kennis borgen bij wisseling', d: 'Een key user vertrekt. Voorstel: overdracht met documentatie en een korte training voor de opvolger.' }
    ];
    function x(m) { return X0 + m / M * (X1 - X0); }
    function y(v) { return Y0 - v / 100 * (Y0 - Y1); }
    function curve(mode) {
      var pts = [], v = 12;
      for (var m = 0; m <= M; m++) {
        if (mode === 'partner') {
          v = 12 + 80 * (1 - Math.exp(-m / 4.2)) + (m > 12 ? (m - 12) * 0.4 : 0);
        } else {
          var p = PROJECTS.filter(function (r) { return m >= r[0] && m <= r[1] + 0.001; })[0];
          if (p) { var into = m - p[0]; v = into === 0 ? 14 : Math.min(72, 14 + into * 22); }
          else v = Math.max(12, v * 0.45);
        }
        pts.push(Math.min(96, v));
      }
      return pts;
    }
    var CURVES = { projects: curve('projects'), partner: curve('partner') };
    var KPI = {
      projects: { ramp: '4 mnd', avg: avg(CURVES.projects), sig: 0 },
      partner: { ramp: '1 mnd', avg: avg(CURVES.partner), sig: SIGNALS.length }
    };
    function avg(a) { return Math.round(a.reduce(function (s, v) { return s + v; }, 0) / a.length); }
    var s = $('.pt__svg', root), modeBtns = $$('[data-mode]', root);
    var k = function (n) { return $('[data-k="' + n + '"]', root); };

    // Grid and axes
    [0, 25, 50, 75, 100].forEach(function (v) {
      svg('line', { class: 'pt-grid', x1: X0, x2: X1, y1: y(v), y2: y(v) }, s);
      svg('text', { class: 'pt-axis', x: X0 - 8, y: y(v) + 4, 'text-anchor': 'end' }, s).textContent = v + '%';
    });
    [0, 6, 12, 18, 24].forEach(function (m) {
      svg('text', { class: 'pt-axis', x: x(m), y: Y0 + 20, 'text-anchor': 'middle' }, s).textContent = m === 0 ? 'start' : 'maand ' + m;
    });
    svg('text', { class: 'pt-axis', x: X0, y: 18 }, s).textContent = 'Kennis van jouw organisatie';

    // Project blocks (projects mode) and partner band
    var gProj = svg('g', {}, s);
    PROJECTS.forEach(function (p, i) {
      svg('rect', { class: 'pt-proj', x: x(p[0]), y: Y1, width: x(p[1] + 1) - x(p[0]), height: Y0 - Y1, rx: 8 }, gProj);
      svg('rect', { class: 'pt-ramp', x: x(p[0]), y: Y0 - 12, width: x(p[0] + 1) - x(p[0]), height: 12, rx: 3 }, gProj);
      svg('text', { class: 'pt-projlab', x: x(p[0]) + 8, y: Y1 + 16 }, gProj).textContent = 'Project ' + (i + 1);
    });
    var gBand = svg('g', { opacity: 0 }, s);
    svg('rect', { class: 'pt-proj', x: x(0), y: Y1, width: x(M) - x(0), height: Y0 - Y1, rx: 8 }, gBand);
    svg('rect', { class: 'pt-ramp', x: x(0), y: Y0 - 12, width: x(1) - x(0), height: 12, rx: 3 }, gBand);
    svg('text', { class: 'pt-projlab', x: x(0) + 8, y: Y1 + 16 }, gBand).textContent = 'Vaste adviespartner · inzet per week of maand';

    var area = svg('path', { class: 'pt-area' }, s);
    var line = svg('path', { class: 'pt-line' }, s);
    var gSig = svg('g', {}, s);
    SIGNALS.forEach(function (sg, i) {
      sg.g = svg('g', { class: 'pt-sig is-off', tabindex: 0, role: 'button', 'aria-label': 'Signaal: ' + sg.t }, gSig);
      sg.c = svg('circle', { r: 7 }, sg.g);
      sg.g.addEventListener('click', function () { pick(i); });
      sg.g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(i); } });
    });

    function paths(pts) {
      var d = pts.map(function (v, m) { return (m ? 'L' : 'M') + x(m).toFixed(1) + ' ' + y(v).toFixed(1); }).join(' ');
      return { line: d, area: d + ' L' + x(M) + ' ' + Y0 + ' L' + x(0) + ' ' + Y0 + ' Z' };
    }
    var cur = CURVES.projects.slice(), mode = 'projects', anim = 0, sel = null;
    function draw(pts) {
      var p = paths(pts); line.setAttribute('d', p.line); area.setAttribute('d', p.area);
      SIGNALS.forEach(function (sg) { sg.c.setAttribute('cx', x(sg.m)); sg.c.setAttribute('cy', y(pts[sg.m])); });
    }
    function morph(to) {
      var from = cur.slice(), my = ++anim, t0 = performance.now(), DUR = REDUCED ? 0 : 900;
      (function f(now) {
        if (my !== anim) return;
        var t = DUR ? Math.min(1, (now - t0) / DUR) : 1, e = 1 - Math.pow(1 - t, 3);
        cur = from.map(function (v, i) { return v + (to[i] - v) * e; });
        draw(cur);
        if (t < 1) requestAnimationFrame(f);
      })(t0);
    }
    var list = k('list');
    list.innerHTML = SIGNALS.map(function (sg, i) {
      return '<li><button type="button" data-sig="' + i + '" style="--c:var(--orange)" aria-pressed="false"><i></i><span>' + esc(sg.t) + '</span><b>mnd ' + sg.m + '</b></button></li>';
    }).join('');
    var sigBtns = $$('[data-sig]', list);
    sigBtns.forEach(function (b) { b.addEventListener('click', function () { pick(+b.dataset.sig); }); });
    function pick(i) {
      sel = sel === i ? null : i;
      SIGNALS.forEach(function (sg, j) { sg.g.classList.toggle('is-sel', j === sel); });
      sigBtns.forEach(function (b, j) { b.setAttribute('aria-pressed', j === sel ? 'true' : 'false'); });
      var sg = SIGNALS[sel];
      k('detail').innerHTML = sg ? '<div class="vdetail"><h4>Maand ' + sg.m + ': ' + esc(sg.t) + '</h4><p>' + esc(sg.d) + '</p></div>' : '';
    }
    function setMode(m) {
      mode = m; setPressed(modeBtns, m === 'projects' ? modeBtns[0] : modeBtns[1]);
      morph(CURVES[m]);
      gProj.style.opacity = m === 'projects' ? 1 : 0; gBand.setAttribute('opacity', m === 'partner' ? 1 : 0);
      SIGNALS.forEach(function (sg) { sg.g.classList.toggle('is-off', m !== 'partner'); });
      list.hidden = m !== 'partner'; if (m !== 'partner' && sel != null) pick(sel);
      var v = KPI[m];
      k('ramp').textContent = v.ramp;
      countTo(k('avg'), v.avg, 700, function (n) { return Math.round(n) + '%'; });
      countTo(k('sig'), v.sig, 700);
      k('head').textContent = m === 'projects' ? 'Losse projecten' : 'Vaste adviespartner';
      k('text').innerHTML = m === 'projects'
        ? 'Elk project begint met inwerken. Na afloop vertrekt de kennis met het team, en bij het volgende vraagstuk begin je opnieuw.'
        : 'Eén keer inwerken. Daarna groeit de kennis van je organisatie door, en signaleren we zelf waar het beter kan. Klik op een signaal.';
    }
    modeBtns[0].addEventListener('click', function () { setMode('projects'); });
    modeBtns[1].addEventListener('click', function () { setMode('partner'); });

    draw(cur); setMode('projects');
    if (REDUCED) { setMode('partner'); pick(2); return; }
    onView(root, function () {
      var start = anim;
      setTimeout(function () { if (mode === 'projects' && anim === start + 0) { setMode('partner'); setTimeout(function () { if (sel == null) pick(2); }, 1400); } }, 2600);
    }, 0.45);
  };

  /* ---------------------------------------------------------------
     FLEX: inzet per maand die meebeweegt (Analyticspartner)
     --------------------------------------------------------------- */
  modules.flex = function (root) {
    var MONTHS = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
    var BASE = [4, 4, 4, 4, 4, 4, 3, 3, 4, 4, 4, 4];
    var EVENTS = [
      { id: 'close', name: 'Jaarafsluiting', c: '#b8131a', add: { 0: 4, 1: 3 }, prod: { 1: 2 } },
      { id: 'migr', name: 'Systeemmigratie', c: '#f37837', add: { 2: 3, 3: 6, 4: 5 }, prod: { 4: 4 } },
      { id: 'audit', name: 'Interim-controle accountant', c: '#e5482f', add: { 4: 2, 5: 3 }, prod: { 5: 2 } },
      { id: 'reg', name: 'Nieuwe regelgeving', c: '#f2a33a', add: { 8: 2, 9: 4, 10: 3 }, prod: { 10: 3 } }
    ];
    var X0 = 46, X1 = 676, Y0 = 250, Y1 = 30, MAXD = 16, MAXP = 32;
    var s = $('.fx__svg', root), chips = $('.fx__chips', root);
    var k = function (n) { return $('[data-k="' + n + '"]', root); };
    var slot = (X1 - X0) / 12, BW = slot * 0.56;
    function bx(i) { return X0 + i * slot + (slot - BW) / 2; }
    function yd(v) { return Y0 - v / MAXD * (Y0 - Y1); }
    function yp(v) { return Y0 - v / MAXP * (Y0 - Y1); }

    [0, 4, 8, 12, 16].forEach(function (v) {
      svg('line', { class: 'fx-grid', x1: X0, x2: X1, y1: yd(v), y2: yd(v) }, s);
      svg('text', { class: 'fx-axis', x: X0 - 8, y: yd(v) + 4, 'text-anchor': 'end' }, s).textContent = v + ' d';
    });
    [0, 8, 16, 24, 32].forEach(function (v) {
      svg('text', { class: 'fx-axis', x: X1 + 8, y: yp(v) + 4 }, s).textContent = v;
    });
    MONTHS.forEach(function (m, i) { svg('text', { class: 'fx-axis', x: bx(i) + BW / 2, y: Y0 + 18, 'text-anchor': 'middle' }, s).textContent = m; });

    // One stacked column per month: base + one segment per event.
    var cols = MONTHS.map(function (m, i) {
      var g = svg('g', {}, s), segs = {};
      segs.base = svg('rect', { class: 'fx-bar', x: bx(i), width: BW, y: Y0, height: 0, rx: 4, fill: 'var(--navy)' }, g);
      EVENTS.forEach(function (e) { segs[e.id] = svg('rect', { class: 'fx-bar', x: bx(i), width: BW, y: Y0, height: 0, rx: 4, fill: e.c }, g); });
      var val = svg('text', { class: 'fx-val', x: bx(i) + BW / 2, y: Y0 - 6 }, g);
      return { segs: segs, val: val };
    });
    var line = svg('path', { class: 'fx-line' }, s);
    var pts = MONTHS.map(function () { return svg('circle', { class: 'fx-pt', r: 3.5 }, s); });

    // Chips
    EVENTS.forEach(function (e) {
      var b = document.createElement('button');
      b.type = 'button'; b.dataset.ev = e.id; b.style.setProperty('--c', e.c); b.setAttribute('aria-pressed', 'false');
      b.innerHTML = '<i></i>' + esc(e.name);
      b.addEventListener('click', function () { on[e.id] = !on[e.id]; touched = true; paint(); });
      chips.appendChild(b);
    });
    var on = {}, touched = false;

    function paint() {
      $$('[data-ev]', chips).forEach(function (b) { b.setAttribute('aria-pressed', on[b.dataset.ev] ? 'true' : 'false'); });
      var totals = [], prod = [], p = 6;
      MONTHS.forEach(function (m, i) {
        var y = Y0, h = BASE[i] / MAXD * (Y0 - Y1), sum = BASE[i];
        y -= h; cols[i].segs.base.setAttribute('y', y); cols[i].segs.base.setAttribute('height', Math.max(0, h - 2));
        EVENTS.forEach(function (e) {
          var add = on[e.id] ? (e.add[i] || 0) : 0, eh = add / MAXD * (Y0 - Y1);
          y -= eh; sum += add;
          cols[i].segs[e.id].setAttribute('y', y); cols[i].segs[e.id].setAttribute('height', Math.max(0, eh - 2));
        });
        cols[i].val.setAttribute('y', y - 6); cols[i].val.textContent = sum;
        totals.push(sum);
        p += 1; EVENTS.forEach(function (e) { if (on[e.id] && e.prod[i]) p += e.prod[i]; });
        prod.push(p);
      });
      line.setAttribute('d', prod.map(function (v, i) { return (i ? 'L' : 'M') + (bx(i) + BW / 2).toFixed(1) + ' ' + yp(v).toFixed(1); }).join(' '));
      pts.forEach(function (c, i) { c.setAttribute('cx', bx(i) + BW / 2); c.setAttribute('cy', yp(prod[i])); });
      var avg = totals.reduce(function (a, b) { return a + b; }, 0) / 12, peak = Math.max.apply(null, totals);
      countTo(k('avg'), avg, 500, function (v) { return v.toFixed(1).replace('.', ',') + ' d'; });
      k('peak').textContent = peak + ' d · ' + MONTHS[totals.indexOf(peak)];
      countTo(k('prod'), prod[11], 500);
    }
    paint();
    if (REDUCED) { EVENTS.forEach(function (e) { on[e.id] = true; }); paint(); return; }
    onView(root, function () {
      ['close', 'migr', 'reg'].forEach(function (id, i) {
        setTimeout(function () { if (!touched) { on[id] = true; paint(); } }, 900 + i * 1300);
      });
    }, 0.45);
  };

  /* ---------------------------------------------------------------
     TRANSFER: kennisoverdracht over 26 weken (Aanpak)
     Top: where the work happens (insourcing: our secured environment,
     co-sourcing: at your location). Bottom: our effort goes down while
     your team's independence goes up.
     --------------------------------------------------------------- */
  modules.transfer = function (root) {
    var WEEKS = 26, X0 = 50, X1 = 690, CY0 = 318, CY1 = 196;
    var PHASES = [[1, 6, 'Samen opzetten'], [7, 16, 'Kennis delen'], [17, 26, 'Zelf verder']];
    function effort(w) { return w <= 6 ? 3 : w <= 16 ? 3 - (w - 6) * 0.13 : Math.max(0.3, 1.7 - (w - 16) * 0.14); }
    function autonomy(w) { return Math.round(5 + 88 / (1 + Math.exp(-(w - 13) / 3.2))); }
    function x(w) { return X0 + (w - 1) / (WEEKS - 1) * (X1 - X0); }
    function ye(v) { return CY0 - v / 3.2 * (CY0 - CY1); }
    function ya(v) { return CY0 - v / 100 * (CY0 - CY1); }
    var s = $('.tr__svg', root), modeBtns = $$('[data-mode]', root), range = $('input[type="range"]', root);
    var k = function (n) { return $('[data-k="' + n + '"]', root); };

    // Zones
    var ZL = { x: 20, y: 14, w: 300, h: 142 }, ZR = { x: 400, y: 14, w: 300, h: 142 };
    svg('rect', { class: 'tr-zone secure', x: ZL.x, y: ZL.y, width: ZL.w, height: ZL.h, rx: 16 }, s);
    svg('rect', { class: 'tr-zone', x: ZR.x, y: ZR.y, width: ZR.w, height: ZR.h, rx: 16 }, s);
    svg('text', { class: 'tr-zonelab', x: ZL.x + 16, y: ZL.y + 24 }, s).textContent = 'Beveiligde Coney-omgeving';
    svg('text', { class: 'tr-zonelab', x: ZR.x + 16, y: ZR.y + 24 }, s).textContent = 'Jouw organisatie';
    var subL = svg('text', { class: 'tr-zonesub', x: ZL.x + 16, y: ZL.y + 42 }, s);
    var subR = svg('text', { class: 'tr-zonesub', x: ZR.x + 16, y: ZR.y + 42 }, s);
    var flowIn = svg('path', { class: 'tr-flow', d: 'M400 96 C 370 96, 350 96, 322 96' }, s);
    var flowOut = svg('path', { class: 'tr-flow', d: 'M322 122 C 350 122, 370 122, 400 122' }, s);
    var flowLab = svg('text', { class: 'tr-zonesub', x: 361, y: 88, 'text-anchor': 'middle' }, s);

    function person(parent, fill) {
      var g = svg('g', { class: 'tr-person' }, parent);
      svg('circle', { cx: 0, cy: -9, r: 7, fill: fill }, g);
      svg('path', { d: 'M-12 14a12 12 0 0 1 24 0z', fill: fill }, g);
      return g;
    }
    // Our consultants (3) and your team (4)
    var coney = [0, 1, 2].map(function () { return person(s, '#b8131a'); });
    var team = [0, 1, 2, 3].map(function () { return person(s, 'transparent'); });
    team.forEach(function (p) { $$('circle, path', p).forEach(function (n) { n.setAttribute('stroke', 'var(--navy)'); n.setAttribute('stroke-width', 1.6); }); });
    var work = svg('g', { class: 'tr-work' }, s);
    svg('rect', { x: -46, y: -16, width: 92, height: 32, rx: 9, fill: 'var(--card-2)', stroke: 'var(--line-c)' }, work);
    svg('path', { d: 'M-34 6l8-8 6 5 9-10', fill: 'none', stroke: '#e5482f', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, work);
    svg('text', { x: -2, y: 5, style: 'font:600 11px var(--font-body);fill:var(--fg)' }, work).textContent = 'Analyses';

    // Chart
    [0, 50, 100].forEach(function (v) { svg('line', { class: 'mon-grid', x1: X0, x2: X1, y1: ya(v), y2: ya(v) }, s); });
    PHASES.forEach(function (p) {
      p.t = svg('text', { class: 'tr-phase', x: (x(p[0]) + x(p[1])) / 2, y: CY1 - 12, 'text-anchor': 'middle' }, s);
      p.t.textContent = p[2];
      if (p[0] > 1) svg('line', { class: 'mon-grid', x1: x(p[0]) - 12, x2: x(p[0]) - 12, y1: CY1 - 6, y2: CY0 }, s);
    });
    var areaD = 'M' + x(1) + ' ' + CY0, lineE = '', lineA = '';
    for (var w = 1; w <= WEEKS; w++) {
      areaD += ' L' + x(w).toFixed(1) + ' ' + ye(effort(w)).toFixed(1);
      lineE += (w > 1 ? ' L' : 'M') + x(w).toFixed(1) + ' ' + ye(effort(w)).toFixed(1);
      lineA += (w > 1 ? ' L' : 'M') + x(w).toFixed(1) + ' ' + ya(autonomy(w)).toFixed(1);
    }
    areaD += ' L' + x(WEEKS) + ' ' + CY0 + ' Z';
    svg('path', { class: 'tr-area-c', d: areaD }, s);
    svg('path', { class: 'tr-line-c', d: lineE }, s);
    svg('path', { class: 'tr-line-t', d: lineA }, s);
    svg('text', { class: 'tr-axis', x: X0, y: CY0 + 16 }, s).textContent = 'week 1';
    svg('text', { class: 'tr-axis', x: X1, y: CY0 + 16, 'text-anchor': 'end' }, s).textContent = 'week 26';
    var legC = svg('text', { class: 'tr-axis', x: X0 + 8, y: ye(3) - 6 }, s); legC.textContent = 'Inzet Coney'; legC.style.fill = '#b8131a';
    var legT = svg('text', { class: 'tr-axis', x: X1 - 4, y: ya(93) - 8, 'text-anchor': 'end' }, s); legT.textContent = 'Zelfstandigheid team';
    var head = svg('line', { class: 'tr-head', x1: 0, x2: 0, y1: CY1 - 4, y2: CY0 }, s);

    var mode = 'in', week = 1, token = 0;
    // CSS transforms (not the SVG attribute), so the move can transition.
    function place(el, px, py, op) {
      el.style.transform = 'translate(' + px + 'px,' + py + 'px)';
      el.style.opacity = op == null ? 1 : op;
    }
    function paint() {
      var ph = PHASES.filter(function (p) { return week >= p[0] && week <= p[1]; })[0];
      PHASES.forEach(function (p) { p.t.classList.toggle('is-on', p === ph); });
      k('phase').textContent = ph[2]; k('week').textContent = week;
      k('effort').textContent = effort(week).toFixed(1).replace('.', ',') + ' d';
      k('auto').textContent = autonomy(week) + '%';
      range.value = week; range.setAttribute('aria-valuetext', 'Week ' + week + ', ' + ph[2]);
      head.setAttribute('x1', x(week)); head.setAttribute('x2', x(week));

      // How many of our people are still active, how many of yours are up to speed.
      var active = week <= 6 ? 3 : week <= 16 ? 2 : week <= 22 ? 1 : 0;
      var skilled = Math.min(4, Math.floor(autonomy(week) / 22));
      var late = week >= 17;
      coney.forEach(function (p, i) {
        var inClient = mode === 'co';
        var px = inClient ? ZR.x + 40 + i * 34 : ZL.x + 50 + i * 40, py = inClient ? 132 : 128;
        place(p, px, py, i < active ? 1 : 0.12);
      });
      team.forEach(function (p, i) {
        place(p, ZR.x + (mode === 'co' ? 160 : 60) + i * 34, 132, 1);
        $$('circle, path', p).forEach(function (n) { n.setAttribute('fill', i < skilled ? 'var(--navy)' : 'transparent'); });
      });
      // The analyses live with us during insourcing, and move to you at the end.
      var workInClient = mode === 'co' || late;
      place(work, workInClient ? ZR.x + 214 : ZL.x + 214, 90);
      var showFlow = mode === 'in' && !late;
      flowIn.style.opacity = flowOut.style.opacity = showFlow ? 1 : 0;
      flowIn.classList.toggle('is-live', showFlow && !REDUCED); flowOut.classList.toggle('is-live', showFlow && !REDUCED);
      flowLab.textContent = showFlow ? 'data in · resultaat uit' : '';
      subL.textContent = mode === 'in' ? (late ? 'analyses overgedragen' : 'data en analyses, afgeschermd') : 'kennis, tools en best practices';
      subR.textContent = mode === 'co' ? 'wij werken mee op locatie' : (late ? 'analyses draaien in jouw omgeving' : 'jouw team bouwt mee');
    }
    function setMode(m) { mode = m; setPressed(modeBtns, m === 'in' ? modeBtns[0] : modeBtns[1]); paint(); }
    function playTo(target) {
      var my = ++token, start = week, t0 = performance.now(), DUR = REDUCED ? 0 : 6500;
      (function f(now) {
        if (my !== token) return;
        var t = DUR ? Math.min(1, (now - t0) / DUR) : 1;
        week = Math.round(start + (target - start) * t); paint();
        if (t < 1) requestAnimationFrame(f);
      })(t0);
    }
    range.addEventListener('input', function () { token++; week = +range.value; paint(); });
    modeBtns[0].addEventListener('click', function () { setMode('in'); });
    modeBtns[1].addEventListener('click', function () { setMode('co'); });

    paint();
    if (REDUCED) { week = 20; paint(); return; }
    onView(root, function () { setTimeout(function () { if (token === 0) playTo(WEEKS); }, 700); }, 0.45);
  };

  /* ---------------------------------------------------------------
     SCAN: datavolwassenheidsscan. Questions, levels and advice live in
     the page (script#scan-data); this only asks, scores and explains.
     --------------------------------------------------------------- */
  modules.scan = function (root) {
    var data = JSON.parse($('#scan-data').textContent);
    var Q = data.questions, DIMS = Object.keys(data.dims);
    var start = $('.scan__start', root), quiz = $('.scan__quiz', root), result = $('.scan__result', root);
    var links = {};
    $$('.scan__links a', root).forEach(function (a) { links[a.dataset.key] = a.getAttribute('href'); });
    var answers = {}, step = 0;

    // Privacy-friendly analytics hook (Plausible), if installed.
    function track(name, props) { if (window.plausible) window.plausible(name, { props: props || {} }); }
    function option(q, id) { return q.options.filter(function (o, i) { return (o.id || String(i)) === id; })[0]; }
    function optId(o, i) { return o.id || String(i); }
    function show(panel) {
      [start, quiz, result].forEach(function (p) { p.hidden = p !== panel; });
      panel.classList.remove('is-entering'); panel.offsetWidth; panel.classList.add('is-entering');
      var top = root.getBoundingClientRect().top + window.scrollY - 90;
      if (window.scrollY > top) window.scrollTo({ top: top, behavior: REDUCED ? 'auto' : 'smooth' });
    }
    function bars(lvl) {
      return '<span class="lvl" aria-hidden="true">' + [1, 2, 3, 4].map(function (n) { return '<i' + (n <= lvl ? ' class="on"' : '') + '></i>'; }).join('') + '</span>';
    }

    /* One question per screen */
    function render() {
      var q = Q[step], chosen = answers[q.id] || [];
      var goals = q.type === 'goals', dim = q.dim ? data.dims[q.dim] : null;
      quiz.innerHTML =
        '<div class="scan__top">' +
          '<button class="scan__back" type="button"' + (step ? '' : ' hidden') + '>' + icon('g-chevron-left') + 'Terug</button>' +
          '<span class="scan__count" aria-live="polite">Vraag ' + (step + 1) + ' van ' + Q.length + '</span>' +
        '</div>' +
        '<div class="scan__progress" aria-hidden="true"><span style="width:' + Math.round((step + 1) / Q.length * 100) + '%"></span></div>' +
        (dim ? '<p class="scan__dim">' + esc(dim.name) + '</p>' : '<p class="scan__dim">&nbsp;</p>') +
        '<h2 class="scan__q" id="scan-q" tabindex="-1">' + esc(q.q) + '</h2>' +
        (q.hint ? '<p class="scan__hint">' + esc(q.hint) + '</p>' : '') +
        '<div class="scan__options' + (q.dim ? '' : ' scan__options--grid') + '" role="group" aria-labelledby="scan-q">' +
          q.options.map(function (o, i) {
            var id = optId(o, i);
            return '<button type="button" class="scan__opt" data-id="' + id + '" aria-pressed="' + (chosen.indexOf(id) > -1) + '">' +
              (o.lvl ? bars(o.lvl) : icon(o.icon)) + '<span>' + esc(o.label) + '</span></button>';
          }).join('') +
        '</div>' +
        (goals ? '<div class="scan__next"><button class="btn" type="button" data-act="next"' + (chosen.length ? '' : ' disabled') + '>Bekijk mijn uitslag</button></div>' : '');

      $$('.scan__opt', quiz).forEach(function (b) { b.addEventListener('click', function () { choose(q, b.dataset.id); }); });
      $('.scan__back', quiz).addEventListener('click', function () { step--; render(); });
      var next = $('[data-act="next"]', quiz);
      if (next) next.addEventListener('click', advance);
      paint(q);
      $('#scan-q', quiz).focus({ preventScroll: true });
    }
    function choose(q, id) {
      if (q.type !== 'goals') {
        answers[q.id] = [id];
        $$('.scan__opt', quiz).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.id === id ? 'true' : 'false'); });
        setTimeout(advance, REDUCED ? 0 : 260);
        return;
      }
      var list = answers[q.id] || [];
      if (list.indexOf(id) > -1) list = list.filter(function (x) { return x !== id; });
      else { if (q.max && list.length >= q.max) return; list.push(id); }
      answers[q.id] = list; paint(q);
    }
    function paint(q) {
      var list = answers[q.id] || [], full = q.max && list.length >= q.max;
      $$('.scan__opt', quiz).forEach(function (b) {
        var on = list.indexOf(b.dataset.id) > -1;
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.disabled = !!full && !on;
      });
      var next = $('[data-act="next"]', quiz);
      if (next) next.disabled = !list.length;
    }
    function advance() {
      track('scan_step', { step: step + 1, question: Q[step].id });
      if (step < Q.length - 1) { step++; render(); } else finish();
    }

    /* Score, then explain */
    function score() {
      var s = {}, goalDims = {};
      Q.forEach(function (q) {
        (answers[q.id] || []).forEach(function (id) {
          var o = option(q, id);
          if (q.dim && o) s[q.dim] = o.lvl;
          if (q.type === 'goals' && o && o.dim) goalDims[o.dim] = (goalDims[o.dim] || 0) + 1;
        });
      });
      DIMS.forEach(function (d) { if (!s[d]) s[d] = 1; });
      var avg = DIMS.reduce(function (a, d) { return a + s[d]; }, 0) / DIMS.length;
      // Weakest dimension; goals break ties towards what you want to achieve.
      var weak = DIMS.slice().sort(function (a, b) {
        return (s[a] - 0.5 * (goalDims[a] || 0)) - (s[b] - 0.5 * (goalDims[b] || 0)) || DIMS.indexOf(a) - DIMS.indexOf(b);
      })[0];
      var model = avg < 2 ? 'consultancy' : (weak === 'data' || weak === 'analyse' ? 'analyticspartner' : 'adviespartner');
      return { s: s, avg: avg, level: Math.max(1, Math.min(4, Math.round(avg))), weak: weak, model: model };
    }
    var MODELS = {
      consultancy: { name: 'Consultancy', icon: 'g-target', text: 'Begin met één afgebakend traject op je belangrijkste vraagstuk, met een werkplan vooraf en een overdracht aan het eind.' },
      adviespartner: { name: 'Adviespartner', icon: 'g-compass', text: 'Er ligt meer dan één vraagstuk. Een vaste partner die je organisatie kent, helpt prioriteren en uitvoeren, met inzet die per maand meebeweegt.' },
      analyticspartner: { name: 'Analyticspartner', icon: 'g-analytics', text: 'Je basis staat. Een analyticspartner bouwt structureel mee aan analyses en controles, en houdt ze betrouwbaar als je organisatie verandert.' }
    };
    function radar(s) {
      var cx = 150, cy = 150, R = 100, n = DIMS.length;
      function pt(i, r) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
      var out = '<svg class="radar" viewBox="0 0 300 300" role="img" aria-label="Jouw niveau per onderdeel">';
      [1, 2, 3, 4].forEach(function (l) {
        out += '<polygon class="ring" points="' + DIMS.map(function (d, i) { return pt(i, R * l / 4).join(','); }).join(' ') + '"/>';
      });
      DIMS.forEach(function (d, i) {
        var e = pt(i, R), lp = pt(i, R + 24);
        out += '<line class="spoke" x1="' + cx + '" y1="' + cy + '" x2="' + e[0] + '" y2="' + e[1] + '"/>';
        out += '<text x="' + lp[0] + '" y="' + (lp[1] + 4) + '" text-anchor="middle">' + esc(data.dims[d].name) + '</text>';
      });
      out += '<polygon class="shape" points="' + DIMS.map(function (d, i) { return pt(i, R * s[d] / 4).join(','); }).join(' ') + '"/>';
      DIMS.forEach(function (d, i) { var p = pt(i, R * s[d] / 4); out += '<circle class="pt" cx="' + p[0] + '" cy="' + p[1] + '" r="4"/>'; });
      return out + '</svg>';
    }
    function finish() {
      var r = score(), lv = data.levels[r.level - 1], weakDim = data.dims[r.weak];
      var svc = data.services[weakDim.service], model = MODELS[r.model];
      var roleOpt = option(Q[0], (answers.rol || [])[0]);
      result.innerHTML =
        '<p class="t-eyebrow">Jouw uitslag' + (roleOpt && roleOpt.id !== 'anders' ? ' · ' + esc(roleOpt.label) : '') + '</p>' +
        '<div class="scan__head">' +
          '<div>' +
            '<h2 class="scan__level" id="scan-level" tabindex="-1"><small>Niveau ' + r.level + ' van 4</small>' + esc(lv.name) + '</h2>' +
            '<p class="scan__line">' + esc(lv.line) + '</p>' +
            '<ol class="scan__ladder" aria-label="De vier niveaus">' + data.levels.map(function (l, i) {
              return '<li class="' + (i < r.level ? 'on' : '') + (i === r.level - 1 ? ' is-you' : '') + '">' + esc(l.name) + '</li>';
            }).join('') + '</ol>' +
          '</div>' +
          radar(r.s) +
        '</div>' +
        '<h3 class="scan__sub">Per onderdeel</h3>' +
        '<ol class="scan__bars">' + DIMS.map(function (d) {
          return '<li' + (d === r.weak ? ' class="is-low"' : '') + '><span>' + esc(data.dims[d].name) + '</span><i><b style="width:' + (r.s[d] * 25) + '%"></b></i><em>' + esc(data.levels[r.s[d] - 1].name) + '</em></li>';
        }).join('') + '</ol>' +
        '<h3 class="scan__sub">Onze suggestie</h3>' +
        '<div class="scan__advice">' +
          '<div class="scan__card" style="--c:' + svc.color + '">' + icon(svc.icon) + '<small>Waar de grootste stap zit</small><b>' + esc(weakDim.name) + ' · ' + esc(svc.name) + '</b>' +
            '<p>Op ' + esc(weakDim.name.toLowerCase()) + ' is de winst het grootst. Hier helpt ' + esc(svc.name) + ' je het snelst verder.</p>' +
            '<a class="more" href="' + links[weakDim.service] + '">Bekijk ' + esc(svc.name) + '</a></div>' +
          '<div class="scan__card">' + icon(model.icon) + '<small>Hoe je kunt starten</small><b>' + esc(model.name) + '</b><p>' + esc(model.text) + '</p>' +
            '<a class="more" href="' + links[r.model] + '">Meer over ' + esc(model.name.toLowerCase()) + '</a></div>' +
        '</div>' +
        (r.s.kennis <= 2 && r.weak !== 'kennis' ? '<p class="scan__note">Tip: combineer het met een workshop van de <a href="' + links.academy + '">Academy</a>, zodat je team het daarna zelf kan.</p>' : '') +
        '<h3 class="scan__sub">Drie eerste stappen</h3>' +
        '<ol class="scan__steps">' + data.steps[r.weak].map(function (t, i) { return '<li><span>' + (i + 1) + '</span><span>' + esc(t) + '</span></li>'; }).join('') + '</ol>' +
        '<div class="btn-row mt-3">' +
          '<a class="btn" href="' + links.contact + '" data-act="contact">Bespreek je uitslag</a>' +
          '<a class="btn btn--ghost" href="' + links[weakDim.service] + '">Bekijk ' + esc(svc.name) + '</a>' +
          '<button class="scan__again" type="button" data-act="again">' + icon('g-refresh') + 'Doe de scan opnieuw</button>' +
        '</div>' +
        '<p class="scan__note">Een eerste indicatie op basis van zeven vragen. In een gesprek maken we het concreet voor jouw organisatie.</p>';

      // The contact form picks this up, so we know the context of the question.
      var summary = 'Mijn uitslag van de datascan: ' + lv.name + ' (niveau ' + r.level + ' van 4).\n' +
        DIMS.map(function (d) { return data.dims[d].name + ': ' + data.levels[r.s[d] - 1].name; }).join(', ') + '.\n' +
        'Doelen: ' + ((answers.doel || []).map(function (id) { return option(Q[Q.length - 1], id).label; }).join(', ') || 'geen gekozen') + '.\n\nMijn vraag: ';
      try { sessionStorage.setItem('coney-scan', summary); } catch (e) { /* private mode: no prefill */ }

      $('[data-act="contact"]', result).addEventListener('click', function () { track('scan_contact', { level: r.level, weak: r.weak }); });
      $('[data-act="again"]', result).addEventListener('click', function () { answers = {}; step = 0; show(quiz); render(); track('scan_restart'); });
      show(result);
      $('#scan-level', result).focus({ preventScroll: true });
      track('scan_result', { level: r.level, weak: r.weak, model: r.model });
    }

    $('[data-act="start"]', start).addEventListener('click', function () { step = 0; answers = {}; show(quiz); render(); track('scan_start'); });

    // ?scan=demo shows an example result (for checking the layout).
    if (new URLSearchParams(location.search).get('scan') === 'demo') {
      answers = { rol: ['audit'], data: ['1'], analyse: ['1'], proces: ['0'], beheersing: ['1'], kennis: ['2'], doel: ['signaleren', 'processen'] };
      step = Q.length - 1; finish();
    }
  };

  /* MODULES-BELOW */

  $$('[data-viz]').forEach(function (root) {
    var m = modules[root.dataset.viz];
    if (m) m(root);
  });
})();
