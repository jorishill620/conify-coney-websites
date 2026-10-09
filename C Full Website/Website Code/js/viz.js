/* =============================================================
   CONIFY — interactive product visuals
   One module per product page, each bound to [data-viz="…"].
   Under prefers-reduced-motion or ?qa every visual jumps to its
   finished state, so nothing important is hidden behind motion.

   knime     workflow that K-AI builds, runs node by node, click a node for its output
   riskmap   Diligent risk matrix: inherent vs residual risk, click a risk for detail
   aclrun    ACL Analytics test runner: script, record counter, results / Benford chart
   flow      Process Science map with flowing cases, variant slider, bottleneck toggle
   refinery  Evidant: messy source rows refined into an event log, lineage on hover
   chain     3rdRisk supply chain: concentration risk and incident simulation
   match     "Vind een match voor mij": six questions → the best-fitting product
   desk      homepage hero: camera moves into the monitor, three acts on screen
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
     KNIME: K-AI Build mode. Two readers sit on the canvas; the visitor
     picks an instruction, K-AI asks permission to read the schema of the
     output ports, and then puts the nodes down and runs them.
     --------------------------------------------------------------- */
  modules.knime = function (root) {
    var stage = $('.kviz__svg', root);
    var promptText = $('.kviz__text', root);
    var side = $('.kviz__side', root);
    var btn = { run: $('[data-act="run"]', root), reset: $('[data-act="reset"]', root) };
    var COLORS = { io: ['#f5a33b', '#d98a24'], manip: ['#f7d55a', '#d9b638'], view: ['#5fa3dd', '#4588c2'], out: ['#e4615c', '#c74a45'] };
    var ICONS = {
      file:  'M22 15h13l6 6v24H22z M27 30h9 M27 36h9',
      grid:  'M19 19h22v22H19z M19 27h22 M19 34h22 M30 19v22',
      join:  'M17 23h11c5 0 7 3 7 7s2 7 7 7h3 M17 37h11c5 0 7-3 7-7',
      filter:'M19 20h22l-8.5 10.5v9l-5 3v-12z',
      group: 'M19 19h9v9h-9z M32 19h9v9h-9z M19 32h9v9h-9z M32 32h9v9h-9z',
      chart: 'M19 42V31 M26 42V23 M33 42V34 M40 42V18',
      sort:  'M20 21h16 M20 29h11 M20 37h6 M40 18v24 M35 37l5 5 5-5',
      write: 'M22 15h13l6 6v24H22z M30 25v13 M25 33l5 5 5-5',
      ref:   'M18 24h16l-5-5 M18 24l5 5 M42 36H26l5-5 M42 36l-5 5',
      cols:  'M20 19h6v22h-6z M31 19h6v22h-6z M42 19h5v22h-5z'
    };

    /* The two files are always on the canvas, like a workflow you started. */
    var READERS = [
      { id: 'klanten', label: 'CSV Reader', note: 'klanten.csv', x: 30, y: 64, cat: 'io', ico: 'file',
        port: 'File Table', rows: 1248, cols: ['Klant-ID', 'Naam', 'Segment'],
        data: [['K-10482', 'Van Dijk Logistiek', 'Zakelijk'], ['K-10517', 'Bakkerij Maas', 'MKB'], ['K-11203', 'Noord Energie', 'Zakelijk'], ['K-11927', 'Studio Veld', 'MKB']] },
      { id: 'trans', label: 'Excel Reader', note: 'transacties.xlsx', x: 30, y: 244, cat: 'io', ico: 'grid',
        port: 'File Table', rows: 48210, cols: ['Klant-ID', 'Datum', 'Bedrag'],
        data: [['K-11203', '03-06-2026', '€ 18.400'], ['K-10482', '04-06-2026', '€ 2.150'], ['K-11927', '04-06-2026', '€ 12.980'], ['K-10517', '05-06-2026', '€ 640']] }
    ];

    var PROMPTS = [
      {
        ask: 'Koppel beide bestanden op Klant-ID en laat de top 5 klanten op omzet zien.',
        nodes: [
          { id: 'join', label: 'Joiner', note: 'op Klant-ID', x: 225, y: 154, cat: 'manip', ico: 'join', kai: 'koppelt de twee tabellen op Klant-ID',
            rows: 48210, cols: ['Naam', 'Segment', 'Bedrag'],
            data: [['Noord Energie', 'Zakelijk', '€ 18.400'], ['Van Dijk Logistiek', 'Zakelijk', '€ 2.150'], ['Studio Veld', 'MKB', '€ 12.980'], ['Bakkerij Maas', 'MKB', '€ 640']] },
          { id: 'group', label: 'GroupBy', note: 'per klant', x: 415, y: 154, cat: 'manip', ico: 'group', kai: 'telt de transacties en de omzet per klant op',
            rows: 214, cols: ['Klant', 'Aantal', 'Totaal'],
            data: [['Noord Energie', '38', '€ 812.400'], ['Van Dijk Logistiek', '29', '€ 544.900'], ['Studio Veld', '21', '€ 301.250'], ['Havenbedrijf Oost', '17', '€ 288.100'], ['Groen Retail', '12', '€ 196.700']] },
          { id: 'sort', label: 'Sorter', note: 'omzet aflopend', x: 605, y: 154, cat: 'manip', ico: 'sort', kai: 'sorteert op omzet, hoog naar laag',
            rows: 214, cols: ['Klant', 'Aantal', 'Totaal'],
            data: [['Noord Energie', '38', '€ 812.400'], ['Van Dijk Logistiek', '29', '€ 544.900'], ['Studio Veld', '21', '€ 301.250'], ['Havenbedrijf Oost', '17', '€ 288.100'], ['Groen Retail', '12', '€ 196.700']] },
          { id: 'chart', label: 'Bar Chart', note: 'top 5', x: 795, y: 154, cat: 'view', ico: 'chart', kai: 'zet de top 5 in een staafdiagram', chart: 'group' }
        ],
        edges: [{ from: 'klanten', to: 'join', port: 0, count: '1.248 rijen' }, { from: 'trans', to: 'join', port: 1, count: '48.210 rijen' },
                { from: 'join', to: 'group', count: '48.210' }, { from: 'group', to: 'sort', count: '214' }, { from: 'sort', to: 'chart', count: '214' }],
        levels: [['join'], ['group'], ['sort'], ['chart']],
        show: 'chart'
      },
      {
        ask: 'Houd alleen transacties boven € 10.000 over en schrijf die naar Excel.',
        nodes: [
          { id: 'join', label: 'Joiner', note: 'op Klant-ID', x: 235, y: 154, cat: 'manip', ico: 'join', kai: 'koppelt de transacties aan de klantnamen',
            rows: 48210, cols: ['Naam', 'Datum', 'Bedrag'],
            data: [['Noord Energie', '03-06-2026', '€ 18.400'], ['Van Dijk Logistiek', '04-06-2026', '€ 2.150'], ['Studio Veld', '04-06-2026', '€ 12.980'], ['Bakkerij Maas', '05-06-2026', '€ 640']] },
          { id: 'filter', label: 'Row Filter', note: 'Bedrag > 10.000', x: 455, y: 154, cat: 'manip', ico: 'filter', kai: 'houdt de rijen boven € 10.000 over',
            rows: 1912, cols: ['Naam', 'Datum', 'Bedrag'],
            data: [['Noord Energie', '03-06-2026', '€ 18.400'], ['Studio Veld', '04-06-2026', '€ 12.980'], ['Havenbedrijf Oost', '07-06-2026', '€ 41.200'], ['Groen Retail', '09-06-2026', '€ 10.450']] },
          { id: 'write', label: 'Excel Writer', note: 'grote_transacties.xlsx', x: 675, y: 154, cat: 'out', ico: 'write', kai: 'schrijft het resultaat weg als Excel-bestand',
            rows: 1912, cols: ['Naam', 'Datum', 'Bedrag'], written: 'grote_transacties.xlsx',
            data: [['Noord Energie', '03-06-2026', '€ 18.400'], ['Studio Veld', '04-06-2026', '€ 12.980'], ['Havenbedrijf Oost', '07-06-2026', '€ 41.200'], ['Groen Retail', '09-06-2026', '€ 10.450']] }
        ],
        edges: [{ from: 'klanten', to: 'join', port: 0, count: '1.248 rijen' }, { from: 'trans', to: 'join', port: 1, count: '48.210 rijen' },
                { from: 'join', to: 'filter', count: '48.210' }, { from: 'filter', to: 'write', count: '1.912' }],
        levels: [['join'], ['filter'], ['write']],
        show: 'write'
      },
      {
        ask: 'Welke klanten hebben dit jaar niets besteld? Zet die lijst apart.',
        nodes: [
          { id: 'ref', label: 'Reference Row Filter', note: 'zonder transactie', x: 245, y: 154, cat: 'manip', ico: 'ref', kai: 'houdt de klanten over die niet in de transacties voorkomen',
            rows: 186, cols: ['Klant-ID', 'Naam', 'Segment'],
            data: [['K-10233', 'Atelier Brug', 'MKB'], ['K-10876', 'De Kempen Bouw', 'Zakelijk'], ['K-11450', 'Vos Interieur', 'MKB'], ['K-12004', 'Polder Techniek', 'Zakelijk']] },
          { id: 'cols', label: 'Column Filter', note: 'Klant-ID, Naam', x: 475, y: 154, cat: 'manip', ico: 'cols', kai: 'houdt alleen de kolommen over die je nodig hebt',
            rows: 186, cols: ['Klant-ID', 'Naam'],
            data: [['K-10233', 'Atelier Brug'], ['K-10876', 'De Kempen Bouw'], ['K-11450', 'Vos Interieur'], ['K-12004', 'Polder Techniek']] },
          { id: 'write', label: 'Excel Writer', note: 'inactieve_klanten.xlsx', x: 695, y: 154, cat: 'out', ico: 'write', kai: 'zet de lijst klaar als Excel-bestand',
            rows: 186, cols: ['Klant-ID', 'Naam'], written: 'inactieve_klanten.xlsx',
            data: [['K-10233', 'Atelier Brug'], ['K-10876', 'De Kempen Bouw'], ['K-11450', 'Vos Interieur'], ['K-12004', 'Polder Techniek']] }
        ],
        edges: [{ from: 'klanten', to: 'ref', port: 0, count: '1.248 rijen' }, { from: 'trans', to: 'ref', port: 1, count: '48.210 rijen' },
                { from: 'ref', to: 'cols', count: '186' }, { from: 'cols', to: 'write', count: '186' }],
        levels: [['ref'], ['cols'], ['write']],
        show: 'write'
      }
    ];

    var gEdges = svg('g', {}, stage), gPackets = svg('g', {}, stage), gNodes = svg('g', {}, stage);
    var byId = {}, nodes = [], edges = [], current = null, runId = 0, selected = null, built = false;
    // The demo plays itself once so a passing visitor sees the whole story;
    // the first click anywhere hands control over and it never returns.
    var auto = false, touched = false, ghost = null;
    function taken() { touched = true; auto = false; if (ghost) { ghost.remove(); ghost = null; } }

    function makeNode(n) {
      var c = COLORS[n.cat];
      var outer = svg('g', { class: 'kn-node is-configured', tabindex: '0', role: 'button', 'aria-label': n.label + ', ' + n.note, transform: 'translate(' + n.x + ' ' + n.y + ')' }, gNodes);
      var g = svg('g', { class: 'kn-pop' }, outer);
      svg('rect', { class: 'kn-sel', x: -10, y: -30, width: 80, height: 150, rx: 14 }, g);
      svg('text', { class: 'kn-label', x: 30, y: -12 }, g).textContent = n.label;
      svg('circle', { class: 'kn-ring', cx: 30, cy: 30, r: 41 }, g);
      svg('rect', { class: 'kn-body', x: 0, y: 0, width: 60, height: 60, rx: 11, fill: c[0], stroke: c[1] }, g);
      svg('path', { class: 'kn-ico', d: ICONS[n.ico] }, g);
      svg('rect', { x: 8, y: 67, width: 44, height: 14, rx: 7, fill: 'none', stroke: 'currentColor', 'stroke-opacity': '.14' }, g);
      svg('circle', { class: 'kn-light r', cx: 18, cy: 74, r: 4 }, g);
      svg('circle', { class: 'kn-light y', cx: 30, cy: 74, r: 4 }, g);
      svg('circle', { class: 'kn-light g', cx: 42, cy: 74, r: 4 }, g);
      svg('text', { class: 'kn-note', x: 30, y: 100 }, g).textContent = n.note;
      n.g = outer; n.state = 'configured'; byId[n.id] = n; nodes.push(n);
      outer.addEventListener('click', function () { select(n.id); });
      outer.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); select(n.id); } });
      return n;
    }
    function makeEdge(e) {
      var a = byId[e.from], b = byId[e.to];
      var ox = a.x + 60, oy = a.y + 30, ix = b.x, iy = b.y + (e.port === 0 ? 21 : e.port === 1 ? 39 : 30);
      e.path = svg('path', { d: 'M' + ox + ' ' + oy + ' C' + (ox + 55) + ' ' + oy + ', ' + (ix - 55) + ' ' + iy + ', ' + ix + ' ' + iy, class: 'kn-edge' }, gEdges);
      e.len = e.path.getTotalLength();
      var mid = e.path.getPointAtLength(e.len / 2);
      e.label = svg('text', { x: mid.x, y: mid.y - 9, class: 'kn-count' }, gEdges);
      e.label.textContent = e.count;
      edges.push(e);
      return e;
    }
    function placeholder(show) {
      if (ghost) { ghost.remove(); ghost = null; }
      if (!show) return;
      ghost = svg('g', { class: 'kn-ghost', tabindex: '0', role: 'button', 'aria-label': 'Kies een opdracht, dan zet K-AI hier de nodes neer', transform: 'translate(225 154)' }, gNodes);
      svg('rect', { x: 0, y: 0, width: 60, height: 60, rx: 11 }, ghost);
      svg('path', { d: 'M30 18v24 M18 30h24' }, ghost);
      svg('text', { class: 'kn-note', x: 30, y: 86 }, ghost).textContent = 'K-AI zet hier je nodes neer';
      function go() { taken(); chooser(true); var f = $('.kai__prompt', side); if (f) f.focus(); }
      ghost.addEventListener('click', go);
      ghost.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } });
    }

    function clearBuilt() {
      nodes.filter(function (n) { return n.built; }).forEach(function (n) { n.g.remove(); delete byId[n.id]; });
      nodes = nodes.filter(function (n) { return !n.built; });
      edges.forEach(function (e) { e.path.remove(); e.label.remove(); });
      edges = [];
      gPackets.innerHTML = '';
    }

    function setState(n, s) {
      n.state = s;
      n.g.classList.remove('is-empty', 'is-configured', 'is-running', 'is-done');
      n.g.classList.add('is-' + s);
      if (selected === n.id) showNode(n);
    }
    function select(id) {
      selected = id;
      nodes.forEach(function (n) { n.g.classList.toggle('is-selected', n.id === id); });
      showNode(byId[id]);
    }
    function deselect() {
      selected = null;
      nodes.forEach(function (n) { n.g.classList.remove('is-selected'); });
    }

    /* ---- the panel beside the canvas ---- */
    function panel(parts) { side.innerHTML = ''; parts.forEach(function (p) { side.appendChild(p); }); }

    function chooser(nudge, order) {
      deselect();
      var list = html('div', 'kai__prompts' + (nudge ? ' is-nudged' : ''));
      (order || [0, 1, 2]).forEach(function (i) {
        var b = html('button', 'kai__prompt', '<span>' + esc(PROMPTS[i].ask) + '</span>');
        b.type = 'button';
        b.addEventListener('click', function () { taken(); permission(i); });
        list.appendChild(b);
      });
      panel([
        html('p', 't-label', 'K-AI Build mode'),
        html('h3', '', nudge ? 'Probeer het zelf' : 'Wat moet er gebeuren?'),
        html('p', 'viz__hint', nudge
          ? 'Kies een andere opdracht. K-AI vraagt opnieuw toestemming en bouwt een andere workflow.'
          : 'Kies een opdracht in gewone taal. K-AI vraagt eerst toestemming om de kolommen van je bestanden te lezen en zet daarna de nodes neer.'),
        list,
        html('p', 'kai__fine', 'K-AI kan fouten maken. Je houdt zelf de regie over de workflow.')
      ]);
    }

    function permission(i) {
      var p = PROMPTS[i];
      placeholder(false);
      promptText.textContent = p.ask;
      var perms = html('ul', 'kai__perm',
        '<li class="is-on">Explore workflow<span>Toegestaan</span></li>' +
        '<li class="is-on">Search workflow<span>Toegestaan</span></li>' +
        '<li>Inspect port object<span>Wacht op jou</span></li>');
      var ask = html('div', 'kai__ask');
      var no = html('button', 'vbtn', 'Weiger'); no.type = 'button';
      var yes = html('button', 'vbtn vbtn--primary', 'Sta toe'); yes.type = 'button';
      ask.appendChild(no); ask.appendChild(yes);
      no.addEventListener('click', function () {
        panel([
          html('p', 't-label', 'Geweigerd'),
          html('h3', '', 'K-AI bouwt niets'),
          html('p', 'viz__hint', 'Zonder de kolomnamen kan K-AI de nodes niet kiezen. Niets verlaat je machine zolang je geen toestemming geeft — dat is precies het punt.'),
          (function () { var b = html('button', 'vbtn', 'Opnieuw'); b.type = 'button'; b.addEventListener('click', chooser); return b; })()
        ]);
        promptText.textContent = 'Toestemming geweigerd. K-AI heeft niets gelezen.';
      });
      yes.addEventListener('click', function () { taken(); build(i); });
      if (auto) { yes.classList.add('is-auto'); }
      panel([
        html('p', 't-label', 'K-AI vraagt toestemming'),
        html('h3', '', 'Schema van de bestanden lezen'),
        html('p', 'viz__hint', 'K-AI wil het schema lezen van de poort “File Table” van de nodes CSV Reader en Excel Reader. Pas daarna kiest het de nodes.'),
        perms, ask,
        html('p', 'kai__fine', 'Alleen de kolomnamen en datatypes, niet de rijen zelf.')
      ]);
    }

    function built_panel(p, count) {
      var list = html('ul', 'kai__list');
      p.nodes.forEach(function (n) {
        list.appendChild(html('li', '', '<b>' + esc(n.label) + '</b><span>' + esc(n.kai) + '</span>'));
      });
      panel([
        html('p', 't-label', 'K-AI'),
        html('h3', '', count + ' nodes toegevoegd'),
        list,
        html('p', 'viz__hint', 'De nodes staan klaar maar zijn nog niet uitgevoerd. Klik op Uitvoeren.')
      ]);
    }

    function showNode(n) {
      var back = html('button', 'kai__back', '← Terug naar K-AI');
      back.type = 'button';
      back.addEventListener('click', function () { deselect(); built ? built_panel(current, current.nodes.length) : chooser(); });
      var parts = [back, html('p', 't-label', n.built ? 'Uitvoer' : 'Bron'), html('h3', '', n.label + ' · ' + n.note)];
      if (n.state !== 'done') {
        parts.push(html('p', 'viz__hint', n.state === 'running' ? 'Bezig met uitvoeren…' : 'Nog niet uitgevoerd. Klik op Uitvoeren.'));
        panel(parts); return;
      }
      if (n.chart) {
        var src = byId[n.chart], max = 812400, box = html('div', 'kbars');
        parts.push(html('p', 'viz__hint', 'Top 5 klanten op totaalbedrag'));
        src.data.forEach(function (r, i) {
          var v = parseInt(r[2].replace(/\D/g, ''), 10);
          box.appendChild(html('div', '', '<span>' + esc(r[0]) + '</span><i style="width:' + (v / max * 100) + '%;animation-delay:' + (i * 90) + 'ms"></i><b>' + esc(r[2]) + '</b>'));
        });
        parts.push(box); panel(parts); return;
      }
      parts.push(html('p', 'viz__hint', nl(n.rows) + ' rijen · ' + n.cols.length + ' kolommen' + (n.written ? ' · weggeschreven naar ' + n.written : '')));
      panel(parts);
      side.appendChild(table(n.cols, n.data, { num: n.id === 'group' ? [1, 2] : [] }));
    }

    /* ---- building and running ---- */
    function drawEdge(e) {
      if (REDUCED) return;
      e.path.style.transition = 'none';
      e.path.style.strokeDasharray = e.len;
      e.path.style.strokeDashoffset = e.len;
      e.path.getBoundingClientRect();
      e.path.style.transition = 'stroke-dashoffset .5s ease';
      e.path.style.strokeDashoffset = 0;
      setTimeout(function () { e.path.style.strokeDasharray = ''; e.path.style.transition = ''; }, 600);
    }
    function travel(e, id) {
      if (REDUCED) return Promise.resolve();
      return new Promise(function (res) {
        var dots = [0, 1, 2].map(function () { return svg('rect', { width: 8, height: 8, rx: 2, class: 'kn-packet', opacity: 0 }, gPackets); });
        var t0 = performance.now(), dur = 560;
        (function f(t) {
          if (id !== runId) { dots.forEach(function (d) { d.remove(); }); res(); return; }
          var p = (t - t0) / dur;
          dots.forEach(function (d, i) {
            var q = Math.min(1, Math.max(0, p - i * 0.14));
            var pt = e.path.getPointAtLength(q * e.len);
            d.setAttribute('x', pt.x - 4); d.setAttribute('y', pt.y - 4);
            d.setAttribute('opacity', q > 0 && q < 1 ? 1 : 0);
          });
          if (p < 1.3) requestAnimationFrame(f); else { dots.forEach(function (d) { d.remove(); }); res(); }
        })(t0);
      });
    }
    function lock(on) { btn.run.disabled = on || !built; btn.reset.disabled = on; }

    function build(i) {
      var id = ++runId, p = PROMPTS[i];
      placeholder(false);
      current = p; built = false; lock(true);
      clearBuilt();
      READERS.forEach(function (n) { setState(n, 'configured'); });
      promptText.textContent = 'K-AI leest het schema…';
      panel([html('p', 't-label', 'K-AI'), html('h3', '', 'Bezig met bouwen…'),
             html('p', 'viz__hint', esc(p.ask))]);
      p.nodes.forEach(function (n) { n.built = true; makeNode(n); n.g.classList.add('is-hidden'); setState(n, 'empty'); });
      p.edges.forEach(function (e) { makeEdge(e); e.path.style.opacity = 0; });
      var chain = wait(REDUCED ? 0 : 700);
      p.nodes.forEach(function (n) {
        chain = chain.then(function () {
          if (id !== runId) return;
          promptText.textContent = 'K-AI voegt ' + n.label + ' toe: ' + n.kai + '.';
          n.g.classList.remove('is-hidden');
          edges.filter(function (e) { return e.to === n.id; }).forEach(function (e) { e.path.style.opacity = 1; drawEdge(e); });
          return wait(REDUCED ? 0 : 360).then(function () { setState(n, 'configured'); return wait(REDUCED ? 0 : 200); });
        });
      });
      return chain.then(function () {
        if (id !== runId) return;
        built = true; lock(false);
        promptText.textContent = p.nodes.length + ' nodes toegevoegd. Klik op Uitvoeren.';
        built_panel(p, p.nodes.length);
      });
    }

    function run() {
      if (!built || !current) return;
      var id = ++runId, p = current;
      lock(true);
      edges.forEach(function (e) { e.label.classList.remove('is-on'); e.path.classList.remove('is-live'); });
      nodes.forEach(function (n) { setState(n, 'configured'); });
      promptText.textContent = 'Workflow wordt uitgevoerd…';
      var chain = Promise.resolve();
      [['klanten', 'trans']].concat(p.levels).forEach(function (level) {
        chain = chain.then(function () {
          if (id !== runId) return;
          level.forEach(function (nid) { setState(byId[nid], 'running'); });
          return wait(REDUCED ? 0 : 520).then(function () {
            if (id !== runId) return;
            level.forEach(function (nid) { setState(byId[nid], 'done'); });
            var out = edges.filter(function (e) { return level.indexOf(e.from) > -1; });
            out.forEach(function (e) { e.path.classList.add('is-live'); });
            return Promise.all(out.map(function (e) { return travel(e, id).then(function () { e.label.classList.add('is-on'); }); }));
          });
        });
      });
      return chain.then(function () {
        if (id !== runId) return;
        promptText.textContent = (p.nodes.length + 2) + ' van ' + (p.nodes.length + 2) + ' nodes uitgevoerd. Klik op een node om de uitvoer te bekijken.';
        lock(false);
        select(p.show);
      });
    }

    function reset() {
      runId++;
      clearBuilt();
      current = null; built = false;
      READERS.forEach(function (n) { setState(n, 'configured'); });
      deselect();
      promptText.textContent = 'Kies een opdracht om K-AI de workflow te laten bouwen.';
      chooser();
      placeholder(true);
      lock(false);
    }

    READERS.forEach(makeNode);
    btn.run.addEventListener('click', function () { taken(); run(); });
    btn.reset.addEventListener('click', function () { taken(); reset(); });

    /* The demo plays one instruction by itself, pressing the buttons where the
       visitor would, and then steps back and asks them to pick another. */
    function autoDemo() {
      if (touched || REDUCED) return;
      auto = true;
      chooser();
      var chips = $$('.kai__prompt', side);
      if (chips[0]) chips[0].classList.add('is-auto');
      wait(1100).then(function () {
        if (!auto) return;
        permission(0);
        return wait(1500).then(function () {
          if (!auto) return;
          var yes = $('.kai__ask .vbtn--primary', side);
          if (yes) yes.classList.add('is-pressed');
          return wait(260).then(function () {
            if (!auto) return;
            return build(0).then(function () {
              if (!auto) return;
              return wait(500).then(function () { if (auto) return run(); });
            });
          });
        });
      }).then(function () {
        if (!auto) return;
        auto = false;
        promptText.textContent = 'Zo bouwt K-AI een workflow. Kies een andere opdracht om het zelf te proberen.';
        chooser(true, [1, 2, 0]);
      });
    }

    reset();
    if (REDUCED) { build(0).then(run); } else {
      // On a phone the whole visual is taller than the screen, so watch the
      // canvas rather than the block: 40% of the block never comes into view.
      onView($('.kviz__stage', root) || root, autoDemo, 0.25);
    }
  };

  /* ---------------------------------------------------------------
     DILIGENT: risk matrix, inherent vs residual
     --------------------------------------------------------------- */
  modules.riskmap = function (root) {
    var RISKS = [
      { n: 1, name: 'Cyberaanval op ERP', cat: 'IT', owner: 'CISO', inh: [4, 5], res: [2, 4], controls: ['MFA op alle accounts', '24/7 SOC-monitoring'] },
      { n: 2, name: 'Uitval kritieke leverancier', cat: 'Keten', owner: 'Inkoop', inh: [3, 5], res: [2, 3], controls: ['Exitplan', 'Tweede leverancier'] },
      { n: 3, name: 'Datalek persoonsgegevens', cat: 'Privacy', owner: 'FG', inh: [4, 4], res: [2, 3], controls: ['DLP-tooling', 'Awareness-training'] },
      { n: 4, name: 'Fraude in crediteuren', cat: 'Finance', owner: 'CFO', inh: [3, 4], res: [1, 3], controls: ['Functiescheiding', 'ACL-test dubbele betalingen'] },
      { n: 5, name: 'Niet tijdig CSRD-proof', cat: 'ESG', owner: 'Sustainability', inh: [4, 3], res: [3, 2], controls: ['ESG-datamodel', 'Kwartaalreview'] },
      { n: 6, name: 'Sleutelpersoon vertrekt', cat: 'HR', owner: 'HR-directeur', inh: [3, 3], res: [2, 2], controls: ['Opvolgingsplan'] },
      { n: 7, name: 'Fout in jaarrekening', cat: 'Finance', owner: 'Controller', inh: [2, 5], res: [1, 4], controls: ['Afsluitchecklist', 'Reconciliaties'] },
      { n: 8, name: 'Ransomware op werkplekken', cat: 'IT', owner: 'CISO', inh: [4, 4], res: [3, 3], controls: ['EDR', 'Offline back-ups'] },
      { n: 9, name: 'Boete toezichthouder', cat: 'Compliance', owner: 'Compliance officer', inh: [2, 4], res: [2, 2], controls: ['Compliance-monitoring'] },
      { n: 10, name: 'Stijgende energiekosten', cat: 'Operationeel', owner: 'COO', inh: [5, 2], res: [4, 2], controls: ['Vaste contracten'] }
    ];
    var TOL = 12;
    var grid = $('.rm__grid', root), dotsBox = $('.rm__dots', root), side = $('.rm__side', root);
    var modeBtns = $$('[data-mode]', root);
    var mode = 'inh', selected = null;

    function color(s) { return s >= 15 ? '#e5473d' : s >= 10 ? '#f37837' : s >= 5 ? '#f2b100' : '#2f9e5f'; }
    function cellColor(s) { return s >= 15 ? '#f4a184' : s >= 10 ? '#f9c9a3' : s >= 5 ? '#fdf0c9' : '#d6ecd9'; }
    for (var imp = 5; imp >= 1; imp--) for (var k = 1; k <= 5; k++) {
      var c = html('div', 'rm__cell'); c.style.background = cellColor(k * imp); grid.appendChild(c);
    }
    RISKS.forEach(function (r) {
      var b = html('button', 'rm__dot', r.n);
      b.type = 'button';
      b.setAttribute('aria-label', r.name);
      b.addEventListener('click', function () { selected = r.n; paintSide(); paintSel(); });
      dotsBox.appendChild(b);
      r.el = b;
    });
    function score(r) { var p = r[mode]; return p[0] * p[1]; }
    function place() {
      var cells = {};
      RISKS.forEach(function (r) { var key = r[mode].join(); (cells[key] = cells[key] || []).push(r); });
      Object.keys(cells).forEach(function (key) {
        var list = cells[key];
        list.forEach(function (r, i) {
          var p = r[mode];
          var dx = list.length === 1 ? 0 : (i - (list.length - 1) / 2) * 30;
          r.el.style.left = 'calc(' + ((p[0] - 0.5) * 20) + '% + ' + dx + 'px)';
          r.el.style.top = ((5 - p[1] + 0.5) * 20) + '%';
          r.el.style.setProperty('--c', color(p[0] * p[1]));
        });
      });
    }
    function paintSel() { RISKS.forEach(function (r) { r.el.classList.toggle('is-selected', r.n === selected); }); }
    function paintSide() {
      side.innerHTML = '';
      if (selected) {
        var r = RISKS[selected - 1];
        side.appendChild(html('p', 't-label', r.cat + ' · eigenaar: ' + r.owner));
        side.appendChild(html('h3', '', r.name));
        side.appendChild(html('div', 'rm__score', 'Inherent <i>' + (r.inh[0] * r.inh[1]) + '</i> → rest <i>' + (r.res[0] * r.res[1]) + '</i>'));
        side.appendChild(html('p', 'viz__hint', 'Beheersmaatregelen'));
        var ul = html('ul', 'rm__controls');
        r.controls.forEach(function (c) { ul.appendChild(html('li', '', c)); });
        side.appendChild(ul);
        var back = html('button', 'vbtn', 'Terug naar overzicht');
        back.type = 'button';
        back.style.marginTop = '8px'; back.style.justifySelf = 'start'; back.style.alignSelf = 'flex-start';
        back.addEventListener('click', function () { selected = null; paintSide(); paintSel(); });
        side.appendChild(back);
        return;
      }
      var above = RISKS.filter(function (r) { return score(r) >= TOL; }).length;
      side.appendChild(html('p', 't-label', mode === 'inh' ? 'Inherent risico · zonder maatregelen' : 'Restrisico · na beheersmaatregelen'));
      var wasAbove = RISKS.filter(function (r) { return r.inh[0] * r.inh[1] >= TOL; }).length;
      var st = html('div', 'vstat', '<b>0</b><span>van 10 risico\'s boven de risicotolerantie' + (mode === 'res' ? ' (zonder maatregelen: ' + wasAbove + ')' : '') + '</span>');
      side.appendChild(st);
      countTo($('b', st), above, 700);
      side.appendChild(html('p', 'viz__hint', 'Hoogste scores. Klik op een risico voor de maatregelen.'));
      var list = html('div', 'rm__list');
      RISKS.slice().sort(function (a, b) { return score(b) - score(a); }).slice(0, 4).forEach(function (r) {
        var b = html('button', '', '<em style="--c:' + color(score(r)) + '">' + r.n + '</em><span>' + r.name + '</span><small>' + score(r) + '</small>');
        b.type = 'button';
        b.addEventListener('click', function () { selected = r.n; paintSide(); paintSel(); });
        list.appendChild(b);
      });
      side.appendChild(list);
    }
    function setMode(m) {
      mode = m;
      modeBtns.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.mode === m ? 'true' : 'false'); });
      place(); paintSide(); paintSel();
    }
    modeBtns.forEach(function (b) { b.addEventListener('click', function () { setMode(b.dataset.mode); }); });
    setMode(REDUCED ? 'res' : 'inh');
    if (!REDUCED) onView(root, function () { setTimeout(function () { if (mode === 'inh' && !selected) setMode('res'); }, 1600); }, 0.5);
  };

  /* ---------------------------------------------------------------
     ACL ANALYTICS: test runner
     --------------------------------------------------------------- */
  modules.aclrun = function (root) {
    var KW = /\b(OPEN|DUPLICATES ON|PRESORT|TO|EXTRACT RECORD IF|AND|OR|BENFORD ON|LEADING|DOW|COMMENT)\b/g;
    var TESTS = {
      dup: { records: 4812339, lines: ['COMMENT Dubbele betalingen crediteuren', 'OPEN AP_Facturen', 'DUPLICATES ON Leverancier_ID Factuur_Nr Bedrag PRESORT TO "Dubbel"'],
        sum: '<b>58 records</b> in 29 paren · € 412.380 mogelijk dubbel betaald',
        cols: ['Leverancier', 'Factuur', 'Bedrag', 'Datum'],
        rows: [['V-20417', 'F-2026-0381', '€ 12.480,00', '03-03-2026'], ['V-20417', 'F-2026-0381', '€ 12.480,00', '17-03-2026'], ['V-31175', 'F-2026-1152', '€ 3.215,50', '09-05-2026'], ['V-31175', 'F-2026-1152', '€ 3.215,50', '11-05-2026']] },
      sod: { records: 4812339, lines: ['COMMENT Functiescheiding: aanmaker is goedkeurder', 'OPEN AP_Facturen', 'EXTRACT RECORD IF Aangemaakt_door = Goedgekeurd_door TO "FS_Uitzondering"'],
        sum: '<b>23 facturen</b> aangemaakt én goedgekeurd door dezelfde medewerker',
        cols: ['Factuur', 'Bedrag', 'Aangemaakt', 'Goedgekeurd'],
        rows: [['F-2026-0917', '€ 48.900,00', 'm.devries', 'm.devries'], ['F-2026-1033', '€ 9.120,00', 'j.bakker', 'j.bakker'], ['F-2026-1208', '€ 27.450,00', 'm.devries', 'm.devries'], ['F-2026-1344', '€ 5.600,00', 's.koster', 's.koster']] },
      benford: { records: 1204880, lines: ['COMMENT Benford-analyse op boekingsbedragen', 'OPEN Grootboek_2026', 'BENFORD ON Bedrag LEADING 1 TO "Benford_Bedrag"'],
        sum: 'Beginsijfer <b>4 komt 36% vaker voor</b> dan Benford verwacht',
        benford: [29.0, 17.1, 12.0, 13.2, 7.4, 6.1, 5.5, 4.7, 5.0] },
      weekend: { records: 1204880, lines: ['COMMENT Boekingen in het weekend', 'OPEN Grootboek_2026', 'EXTRACT RECORD IF DOW(Boekdatum) = 1 OR DOW(Boekdatum) = 7 TO "Weekend"'],
        sum: '<b>312 boekingen</b> in het weekend, waarvan 14 boven € 25.000',
        cols: ['Boeking', 'Datum', 'Bedrag', 'Gebruiker'],
        rows: [['JE-88120', 'za 07-03-2026', '€ 64.000,00', 'r.smit'], ['JE-90431', 'zo 22-03-2026', '€ 31.500,00', 'r.smit'], ['JE-91877', 'za 11-04-2026', '€ 2.140,00', 'l.visser'], ['JE-95002', 'zo 03-05-2026', '€ 27.900,00', 'a.jansen']] }
    };
    var buttons = $$('[data-test]', root), code = $('.ar__code', root), prog = $('.ar__prog', root), count = $('.ar__count', root), out = $('.ar__out', root);
    var runId = 0;
    function hl(line) {
      if (/^COMMENT/.test(line)) return '<span class="c">' + line + '</span>';
      return line.replace(/("[^"]*")/g, '$1').replace(KW, '<span class="k">$1</span>').replace(/("[^"]*")/g, '<span class="s">$1</span>');
    }
    function benford(actual) {
      var exp = [30.1, 17.6, 12.5, 9.7, 7.9, 6.7, 5.8, 5.1, 4.6];
      var W = 520, H = 200, bw = 38, gap = (W - 40 - bw * 9) / 8, max = 34;
      var s = svg('svg', { viewBox: '0 0 ' + W + ' ' + (H + 30), class: 'benford', role: 'img', 'aria-label': 'Benford-grafiek: verwachte en werkelijke verdeling van beginsijfers' });
      var pts = [];
      actual.forEach(function (v, i) {
        var x = 30 + i * (bw + gap), h = v / max * H;
        var r = svg('rect', { class: 'bar' + (i === 3 ? ' hit' : ''), x: x, y: H - h, width: bw, height: h, rx: 5 }, s);
        r.style.animationDelay = (i * 60) + 'ms';
        svg('text', { x: x + bw / 2, y: H + 20, 'text-anchor': 'middle' }, s).textContent = i + 1;
        pts.push((x + bw / 2) + ',' + (H - exp[i] / max * H));
      });
      svg('polyline', { class: 'exp', points: pts.join(' ') }, s);
      var legend = html('p', 'viz__hint', '<span style="color:var(--yellow)">- - -</span> verwacht volgens Benford &nbsp; ▮ werkelijk');
      var wrap = html('div');
      wrap.appendChild(s); wrap.appendChild(legend);
      return wrap;
    }
    function run(key) {
      var id = ++runId, t = TESTS[key];
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.test === key ? 'true' : 'false'); });
      code.innerHTML = ''; out.innerHTML = ''; prog.style.setProperty('--pc', 0); count.textContent = '0 records';
      var chain = Promise.resolve();
      t.lines.forEach(function (line, li) {
        chain = chain.then(function () {
          if (id !== runId) return;
          var row = html('div');
          code.appendChild(row);
          if (REDUCED) { row.innerHTML = hl(line); return; }
          return new Promise(function (res) {
            var i = 0;
            (function step() {
              if (id !== runId) { res(); return; }
              row.textContent = line.slice(0, ++i);
              if (i < line.length) setTimeout(step, li === 0 ? 8 : 14); else { row.innerHTML = hl(line); res(); }
            })();
          });
        });
      });
      chain.then(function () {
        if (id !== runId) return;
        var t0 = performance.now(), dur = REDUCED ? 0 : 1100;
        return new Promise(function (res) {
          (function f(now) {
            if (id !== runId) { res(); return; }
            var p = dur ? Math.min(1, (now - t0) / dur) : 1;
            prog.style.setProperty('--pc', p);
            count.textContent = nl(t.records * p) + ' records';
            if (p < 1) requestAnimationFrame(f); else res();
          })(t0);
        });
      }).then(function () {
        if (id !== runId) return;
        count.textContent = nl(t.records) + ' records · 100% populatie';
        out.appendChild(html('p', 'ar__sum', t.sum));
        out.appendChild(t.benford ? benford(t.benford) : table(t.cols, t.rows, { hit: function (r, i) { return key === 'dup' && i < 2; } }));
      });
    }
    buttons.forEach(function (b) { b.addEventListener('click', function () { run(b.dataset.test); }); });
    if (REDUCED) run('benford'); else onView(root, function () { run('dup'); }, 0.45);
  };

  /* ---------------------------------------------------------------
     PROCESS SCIENCE: live process map
     --------------------------------------------------------------- */
  modules.flow = function (root) {
    var s = $('.pf__svg', root), range = $('input[type="range"]', root), slowBtn = $('[data-act="slow"]', root);
    var lab = $('.pf__level', root), kpi = { cov: $('[data-k="cov"]', root), var: $('[data-k="var"]', root), time: $('[data-k="time"]', root), rw: $('[data-k="rw"]', root) };
    var LEVELS = [
      { name: 'Hoofdroute', cov: 41, var: 1, time: 14.2, rw: 0 },
      { name: '+ orderwijzigingen', cov: 55, var: 4, time: 15.8, rw: 12 },
      { name: '+ factuurcorrecties', cov: 64, var: 12, time: 17.1, rw: 21 },
      { name: '+ deelleveringen', cov: 71, var: 37, time: 17.9, rw: 21 },
      { name: 'Alle varianten', cov: 100, var: 312, time: 18.4, rw: 21 }
    ];
    var W = 130, H = 40;
    var NODES = {
      A: { x: 60, y: 160, t: 'Order aangemaakt' }, B: { x: 250, y: 160, t: 'Order bevestigd' }, C: { x: 440, y: 160, t: 'Levering' },
      D: { x: 630, y: 160, t: 'Factuur verstuurd' }, E: { x: 820, y: 160, t: 'Betaling ontvangen' },
      W: { x: 155, y: 50, t: 'Order gewijzigd', lvl: 2, side: 1 }, X: { x: 630, y: 280, t: 'Factuur gecorrigeerd', lvl: 3, side: 1 },
      P: { x: 345, y: 280, t: 'Deellevering', lvl: 4, side: 1 }, M: { x: 725, y: 50, t: 'Aanmaning', lvl: 5, side: 1 }
    };
    function R(n) { return { x: n.x + W, y: n.y + H / 2 }; }
    function L(n) { return { x: n.x, y: n.y + H / 2 }; }
    function T(n) { return { x: n.x + W / 2, y: n.y }; }
    function Bt(n) { return { x: n.x + W / 2, y: n.y + H }; }
    function curve(a, b, bend) {
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      return 'M' + a.x + ' ' + a.y + ' Q' + (mx + (bend ? bend[0] : 0)) + ' ' + (my + (bend ? bend[1] : 0)) + ' ' + b.x + ' ' + b.y;
    }
    var N = NODES;
    var EDGES = [
      { d: curve(R(N.A), L(N.B)), w: 10, dur: 1600, lvl: 1 },
      { d: curve(R(N.B), L(N.C)), w: 9, dur: 1800, lvl: 1 },
      { d: curve(R(N.C), L(N.D)), w: 9, dur: 1700, lvl: 1, slow: true },
      { d: curve(R(N.D), L(N.E)), w: 8, dur: 1600, lvl: 1 },
      { d: curve(T(N.A), L(N.W), [-40, -10]), w: 3, dur: 1300, lvl: 2, side: true },
      { d: curve(R(N.W), T(N.B), [40, -10]), w: 3, dur: 1300, lvl: 2, side: true },
      { d: curve({ x: N.D.x + 30, y: N.D.y + H }, { x: N.X.x + 30, y: N.X.y }, [-45, 0]), w: 4, dur: 1200, lvl: 3, side: true },
      { d: curve({ x: N.X.x + W - 30, y: N.X.y }, { x: N.D.x + W - 30, y: N.D.y + H }, [45, 0]), w: 4, dur: 1200, lvl: 3, side: true, back: true },
      { d: curve(Bt(N.B), L(N.P), [-30, 40]), w: 3, dur: 1400, lvl: 4, side: true },
      { d: curve(R(N.P), Bt(N.C), [40, 20]), w: 3, dur: 1400, lvl: 4, side: true },
      { d: curve(T(N.D), L(N.M), [-30, -20]), w: 3, dur: 1200, lvl: 5, side: true },
      { d: curve(R(N.M), T(N.E), [30, -20]), w: 3, dur: 1200, lvl: 5, side: true }
    ];
    var gEdges = svg('g', {}, s), gTok = svg('g', {}, s), gNodes = svg('g', {}, s);
    EDGES.forEach(function (e) {
      e.g = svg('g', { class: 'pf-lvl' }, gEdges);
      e.p = svg('path', { d: e.d, class: 'pf-edge' + (e.side ? ' side' : ''), 'stroke-width': e.w }, e.g);
      e.len = e.p.getTotalLength();
    });
    var slowLab = svg('g', { class: 'pf-slowlab' }, gNodes);
    svg('rect', { x: 580, y: 118, width: 104, height: 24, rx: 12, fill: '#e5473d' }, slowLab);
    svg('text', { x: 632, y: 134, 'text-anchor': 'middle', style: 'font:600 11.5px var(--font-body);fill:#fff' }, slowLab).textContent = 'Ø 9,2 dagen';
    Object.keys(NODES).forEach(function (k) {
      var n = NODES[k];
      n.g = svg('g', { class: 'pf-node pf-lvl' + (n.side ? ' side' : '') }, gNodes);
      svg('rect', { x: n.x, y: n.y, width: W, height: H, rx: 20 }, n.g);
      svg('text', { x: n.x + W / 2, y: n.y + 25 }, n.g).textContent = n.t;
    });
    svg('circle', { cx: 36, cy: 180, r: 7, fill: 'var(--p)' }, gNodes);
    svg('path', { d: 'M43 180 H60', stroke: 'var(--p)', 'stroke-width': 3 }, gNodes);
    svg('text', { class: 'pf-lab', x: 500, y: 350 }, gNodes).textContent = 'Schematisch voorbeeld · order-to-cash';

    var level = REDUCED ? 5 : 1, slow = false, tokens = [], last = {}, running = false;
    function setLevel(l) {
      level = l;
      var d = LEVELS[l - 1];
      lab.textContent = d.name;
      range.setAttribute('aria-valuetext', d.name);
      EDGES.forEach(function (e) { e.g.classList.toggle('is-off', e.lvl > l); });
      Object.keys(NODES).forEach(function (k) { var n = NODES[k]; if (n.lvl) n.g.classList.toggle('is-off', n.lvl > l); });
      countTo(kpi.cov, d.cov, 500, function (v) { return Math.round(v) + '%'; });
      countTo(kpi.var, d.var, 500);
      countTo(kpi.time, d.time + (slow ? 0 : 0), 500, function (v) { return v.toFixed(1).replace('.', ',') + ' d'; });
      countTo(kpi.rw, d.rw, 500, function (v) { return Math.round(v) + '%'; });
    }
    function setSlow(on) {
      slow = on;
      slowBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      EDGES.forEach(function (e) { if (e.slow) e.p.classList.toggle('slow', on); });
      slowLab.classList.toggle('is-on', on);
    }
    function frame(now) {
      if (!running) return;
      EDGES.forEach(function (e, i) {
        if (e.lvl > level) return;
        var interval = 5200 / e.w;
        if (!last[i] || now - last[i] > interval) {
          last[i] = now + Math.random() * 120;
          if (tokens.length < 90) tokens.push({ e: e, t0: now, c: svg('circle', { r: e.side ? 3.2 : 4.2, class: 'pf-token' + (e.side ? ' side' : '') }, gTok) });
        }
      });
      tokens = tokens.filter(function (tk) {
        var dur = tk.e.dur * (slow && tk.e.slow ? 3.2 : 1);
        var p = (now - tk.t0) / dur;
        if (p >= 1 || tk.e.lvl > level) { tk.c.remove(); return false; }
        var pt = tk.e.p.getPointAtLength((tk.e.back ? 1 - p : p) * tk.e.len);
        tk.c.setAttribute('cx', pt.x); tk.c.setAttribute('cy', pt.y);
        tk.c.classList.toggle('slow', slow && !!tk.e.slow);
        return true;
      });
      requestAnimationFrame(frame);
    }
    range.value = level;
    range.addEventListener('input', function () { setLevel(+range.value); });
    slowBtn.addEventListener('click', function () { setSlow(!slow); });
    setLevel(level);
    if (REDUCED) { setSlow(true); return; }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) {
        var was = running;
        running = e[0].isIntersecting;
        if (running && !was) requestAnimationFrame(frame);
      }, { threshold: 0.1 }).observe(root);
    } else { running = true; requestAnimationFrame(frame); }
    onView(root, function () {
      setTimeout(function () { range.value = 3; setLevel(3); }, 1800);
      setTimeout(function () { setSlow(true); }, 3400);
    }, 0.5);
  };

  /* ---------------------------------------------------------------
     EVIDANT: refinery
     --------------------------------------------------------------- */
  modules.refinery = function (root) {
    var src = $('.er__src tbody', root), steps = $$('.er__steps li', root), outBody = $('.er__out tbody', root), btn = $('[data-act="refine"]', root), status = $('.er__status', root);
    var RAW = [
      { id: 'r1', sys: 'SAP', obj: 'VBAK', key: '0000045', code: 'VA01', ts: '03.06.2026 14:02' },
      { id: 'r2', sys: 'SAP', obj: 'LIKP', key: '0000045', code: 'VL01N', ts: '2026-06-05T09:30' },
      { id: 'r3', sys: 'SAP', obj: 'LIKP', key: '0000045', code: 'VL01N', ts: '2026-06-05T09:30', dup: true },
      { id: 'r4', sys: 'SAP', obj: 'VBRK', key: '0000045', code: 'VF01', ts: '05/06/26 16:40' },
      { id: 'r5', sys: 'Bank', obj: 'CSV', key: 'KLT-45', code: 'BETALING', ts: '12-6-2026 10:12' }
    ];
    var CLEAN = {
      r1: { ts: '2026-06-03 14:02', key: 'C-45', act: 'Order aangemaakt' },
      r2: { ts: '2026-06-05 09:30', key: 'C-45', act: 'Levering' },
      r3: { ts: '2026-06-05 09:30', key: 'C-45', act: 'Levering' },
      r4: { ts: '2026-06-05 16:40', key: 'C-45', act: 'Factuur verstuurd' },
      r5: { ts: '2026-06-12 10:12', key: 'C-45', act: 'Betaling ontvangen' }
    };
    var runId = 0;
    function draw() {
      src.innerHTML = '';
      RAW.forEach(function (r) {
        var tr = html('tr', '', '<td>' + r.sys + ' · ' + r.obj + '</td><td data-f="key">' + r.key + '</td><td data-f="code">' + r.code + '</td><td data-f="ts">' + r.ts + '</td>');
        tr.dataset.id = r.id;
        src.appendChild(tr);
      });
      outBody.innerHTML = '<tr><td colspan="3" class="viz__hint" style="white-space:normal">Nog leeg. Klik op Raffineer.</td></tr>';
      steps.forEach(function (li) { li.classList.remove('is-active', 'is-done', 'is-lin'); });
      status.textContent = '5 ruwe rijen uit 2 bronnen';
    }
    function swap(field, value, rowId) {
      $$('tr', src).forEach(function (tr) {
        if (rowId && tr.dataset.id !== rowId) return;
        var td = $('[data-f="' + field + '"]', tr);
        if (!td) return;
        td.textContent = value(tr.dataset.id);
        if (!REDUCED) { td.classList.remove('flash'); td.getBoundingClientRect(); td.classList.add('flash'); }
      });
    }
    var ACTIONS = [
      function () { swap('ts', function (id) { return CLEAN[id].ts; }); status.textContent = 'Tijdstempels in één formaat'; },
      function () { var tr = $('tr[data-id="r3"]', src); tr.classList.add('dup'); status.textContent = '1 dubbel record gemarkeerd'; return wait(650).then(function () { tr.classList.add('gone'); }); },
      function () { swap('key', function (id) { return CLEAN[id].key; }); status.textContent = '2 ID-formaten samengebracht tot case C-45'; },
      function () { swap('code', function (id) { return CLEAN[id].act; }); status.textContent = 'Systeemcodes vertaald naar activiteiten'; },
      function () {
        outBody.innerHTML = '';
        status.textContent = 'Event log opgebouwd: 4 events, volledig herleidbaar';
        var chain = Promise.resolve();
        ['r1', 'r2', 'r4', 'r5'].forEach(function (id, i) {
          chain = chain.then(function () {
            var c = CLEAN[id], srcIds = id === 'r2' ? 'r2,r3' : id;
            var tr = html('tr', REDUCED ? '' : 'in', '<td>' + c.key + '</td><td>' + c.act + '</td><td>' + c.ts + '</td>');
            tr.dataset.src = srcIds;
            tr.tabIndex = 0;
            tr.setAttribute('aria-label', c.act + ', herkomst tonen');
            var lin = function (on) {
              srcIds.split(',').forEach(function (s) { var r = $('tr[data-id="' + s + '"]', src); if (r) r.classList.toggle('is-lin', on); });
              tr.classList.toggle('is-lin', on);
              steps.forEach(function (li) { li.classList.toggle('is-lin', on); });
            };
            tr.addEventListener('mouseenter', function () { lin(true); });
            tr.addEventListener('mouseleave', function () { lin(false); });
            tr.addEventListener('focus', function () { lin(true); });
            tr.addEventListener('blur', function () { lin(false); });
            outBody.appendChild(tr);
            return wait(220);
          });
        });
        return chain;
      }
    ];
    function refine() {
      var id = ++runId;
      btn.disabled = true;
      draw();
      var chain = wait(300);
      steps.forEach(function (li, i) {
        chain = chain.then(function () {
          if (id !== runId) return;
          steps.forEach(function (s) { s.classList.remove('is-active'); });
          li.classList.add('is-active');
          return wait(550).then(function () { return ACTIONS[i](); }).then(function () { return wait(700); }).then(function () { li.classList.remove('is-active'); li.classList.add('is-done'); });
        });
      });
      chain.then(function () {
        if (id !== runId) return;
        btn.disabled = false;
        btn.lastChild.textContent = ' Opnieuw';
        status.textContent = 'Klaar. Beweeg over een event om de herkomst te zien.';
      });
    }
    btn.addEventListener('click', refine);
    draw();
    if (REDUCED) refine(); else onView(root, function () { setTimeout(refine, 500); }, 0.45);
  };

  /* ---------------------------------------------------------------
     3RDRISK: supply chain network
     --------------------------------------------------------------- */
  modules.chain = function (root) {
    var s = $('.ch__svg', root), side = $('.ch__side', root);
    var btn = { conc: $('[data-act="conc"]', root), inc: $('[data-act="incident"]', root), reset: $('[data-act="reset"]', root) };
    var NODES = [
      { id: 'org', name: 'Jouw organisatie', x: 440.0, y: 250.0, r: 58, tier: 0 },
      { id: 'nimbus-cloud', name: 'Nimbus Cloud', x: 406.6, y: 154.5, r: 31, tier: 1, cat: 'ICT-dienstverlening', land: 'Nederland', score: 82, cert: 'ISO 27001 (verloopt)', acts: 2 },
      { id: 'paylane', name: 'Paylane', x: 518.3, y: 184.1, r: 37, tier: 1, cat: 'Betalingen', land: 'België', score: 71, cert: 'PCI DSS, SOC 2', acts: 1 },
      { id: 'hr-online', name: 'HR Online', x: 586.4, y: 228.5, r: 36, tier: 1, cat: 'HR-software (SaaS)', land: 'Ierland', score: 58, cert: 'ISO 27001', acts: 0 },
      { id: 'logistiek-noord', name: 'Logistiek Noord', x: 577.6, y: 309.3, r: 35, tier: 1, cat: 'Logistiek', land: 'Nederland', score: 44, cert: 'ISO 9001', acts: 1 },
      { id: 'office-supply-co', name: 'Office Supply Co.', x: 471.7, y: 348.2, r: 34, tier: 1, cat: 'Inkoop', land: 'Duitsland', score: 25, cert: 'EcoVadis zilver', acts: 0 },
      { id: 'datakluis-archief', name: 'Datakluis Archief', x: 353.9, y: 337.2, r: 34, tier: 1, cat: 'Archivering', land: 'Nederland', score: 63, cert: 'ISO 27001', acts: 1 },
      { id: 'veldman-facilitair', name: 'Veldman Facilitair', x: 277.7, y: 272.7, r: 33, tier: 1, cat: 'Facilitair', land: 'Nederland', score: 18, cert: '—', acts: 0 },
      { id: 'koers-accountants', name: 'Koers Accountants', x: 312.1, y: 195.3, r: 32, tier: 1, cat: 'Accountancy', land: 'Nederland', score: 31, cert: '—', acts: 0 },
      { id: 'bergmann-energie', name: 'Bergmann Energie', x: 499.4, y: 69.2, r: 28, tier: 1, cat: 'Energie', land: 'Duitsland', score: 56, cert: 'ISO 14001', acts: 1 },
      { id: 'zuiderhaven-expeditie', name: 'Zuiderhaven Expeditie', x: 621.5, y: 127.7, r: 32, tier: 1, cat: 'Expeditie', land: 'Nederland', score: 38, cert: 'AEO', acts: 0 },
      { id: 'fenix-interim', name: 'Fenix Interim', x: 707.2, y: 189.0, r: 29, tier: 1, cat: 'Inhuur personeel', land: 'Nederland', score: 47, cert: 'NEN 4400-1', acts: 1 },
      { id: 'kade-9-opslag', name: 'Kade 9 Opslag', x: 719.4, y: 288.4, r: 33, tier: 1, cat: 'Warehousing', land: 'Nederland', score: 22, cert: '—', acts: 0 },
      { id: 'meridian-legal', name: 'Meridian Legal', x: 626.4, y: 379.2, r: 30, tier: 1, cat: 'Juridisch advies', land: 'Verenigd Koninkrijk', score: 29, cert: '—', acts: 0 },
      { id: 'stroomlijn-telecom', name: 'Stroomlijn Telecom', x: 524.1, y: 417.4, r: 34, tier: 1, cat: 'Telecom', land: 'Nederland', score: 51, cert: 'ISO 27001', acts: 0 },
      { id: 'vector-marketing', name: 'Vector Marketing', x: 380.6, y: 430.8, r: 31, tier: 1, cat: 'Marketing', land: 'België', score: 16, cert: '—', acts: 0 },
      { id: 'helder-schoonmaak', name: 'Helder Schoonmaak', x: 264.4, y: 376.2, r: 29, tier: 1, cat: 'Schoonmaak', land: 'Nederland', score: 12, cert: '—', acts: 0 },
      { id: 'arcadis-verzekert', name: 'Arcadis Verzekert', x: 181.3, y: 304.4, r: 32, tier: 1, cat: 'Verzekeringen', land: 'Nederland', score: 34, cert: '—', acts: 0 },
      { id: 'noordzee-catering', name: 'Noordzee Catering', x: 160.6, y: 211.6, r: 30, tier: 1, cat: 'Catering', land: 'Nederland', score: 14, cert: '—', acts: 0 },
      { id: 'pixelwerk-studio', name: 'Pixelwerk Studio', x: 244.9, y: 136.4, r: 33, tier: 1, cat: 'Webdesign', land: 'Nederland', score: 21, cert: '—', acts: 0 },
      { id: 'kwadrant-opleidingen', name: 'Kwadrant Opleidingen', x: 336.8, y: 79.7, r: 31, tier: 1, cat: 'Opleidingen', land: 'Nederland', score: 19, cert: '—', acts: 0 },
      { id: 'tramontana-metaal', name: 'Tramontana Metaal', x: 415.1, y: 31.0, r: 26, tier: 1, cat: 'Grondstoffen', land: 'Italië', score: 67, cert: '—', acts: 2 },
      { id: 'baltic-components', name: 'Baltic Components', x: 647.0, y: 54.7, r: 30, tier: 1, cat: 'Componenten', land: 'Polen', score: 73, cert: 'ISO 9001', acts: 2 },
      { id: 'saffier-chemie', name: 'Saffier Chemie', x: 790.5, y: 162.3, r: 28, tier: 1, cat: 'Chemie', land: 'België', score: 61, cert: 'ISO 14001', acts: 1 },
      { id: 'linea-verpakking', name: 'Linea Verpakking', x: 825.1, y: 309.4, r: 27, tier: 1, cat: 'Verpakking', land: 'Duitsland', score: 27, cert: 'FSC', acts: 0 },
      { id: 'orion-transport', name: 'Orion Transport', x: 677.0, y: 425.3, r: 30, tier: 1, cat: 'Transport', land: 'Polen', score: 52, cert: '—', acts: 1 },
      { id: 'delta-drukwerk', name: 'Delta Drukwerk', x: 466.4, y: 466.2, r: 29, tier: 1, cat: 'Drukwerk', land: 'Nederland', score: 20, cert: 'FSC', acts: 0 },
      { id: 'westpoort-beveiliging', name: 'Westpoort Beveiliging', x: 229.7, y: 458.4, r: 27, tier: 1, cat: 'Beveiliging', land: 'Nederland', score: 43, cert: '—', acts: 0 },
      { id: 'ravelijn-ict', name: 'Ravelijn ICT', x: 101.8, y: 334.6, r: 31, tier: 1, cat: 'Werkplekbeheer', land: 'Nederland', score: 49, cert: 'ISO 27001', acts: 1 },
      { id: 'cobalt-analytics', name: 'Cobalt Analytics', x: 73.2, y: 193.4, r: 29, tier: 1, cat: 'Data-analyse', land: 'Ierland', score: 36, cert: 'SOC 2', acts: 0 },
      { id: 'hanze-groothandel', name: 'Hanze Groothandel', x: 184.9, y: 61.8, r: 28, tier: 1, cat: 'Groothandel', land: 'Nederland', score: 24, cert: '—', acts: 0 },
      { id: 'cloudcore-hosting', name: 'CloudCore Hosting', x: 585.3, y: 71.9, r: 27, tier: 2, cat: 'Hosting (subverwerker)', land: 'Ierland', score: 76, cert: 'SOC 2 Type II', acts: 3, parents: ['nimbus-cloud', 'paylane', 'hr-online'] },
      { id: 'securemail', name: 'SecureMail', x: 400.5, y: 89.5, r: 27, tier: 2, cat: 'E-mail (subverwerker)', land: 'Verenigde Staten', score: 40, cert: 'SOC 2', acts: 0, parents: ['nimbus-cloud'] },
      { id: 'fraudshield', name: 'FraudShield', x: 555.0, y: 124.3, r: 27, tier: 2, cat: 'Fraudedetectie', land: 'Verenigd Koninkrijk', score: 35, cert: 'ISO 27001', acts: 0, parents: ['paylane'] },
      { id: 'transport-oost', name: 'Transport Oost', x: 647.2, y: 318.6, r: 27, tier: 2, cat: 'Transport (subverwerker)', land: 'Polen', score: 52, cert: '—', acts: 1, parents: ['logistiek-noord'] },
      { id: 'loonbureau-zuid', name: 'Loonbureau Zuid', x: 657.0, y: 227.8, r: 27, tier: 2, cat: 'Salarisverwerking', land: 'Nederland', score: 44, cert: 'NEN 4400-1', acts: 0, parents: ['hr-online'] }
    ];
    var byId = {};
    NODES.forEach(function (n) { byId[n.id] = n; });
    var EDGES = [];
    NODES.forEach(function (n) {
      if (n.tier === 1) EDGES.push({ a: 'org', b: n.id });
      (n.parents || []).forEach(function (p) { EDGES.push({ a: p, b: n.id }); });
    });
    function col(sc) { return sc >= 70 ? '#e5473d' : sc >= 45 ? '#f37837' : '#2f9e5f'; }
    var gE = svg('g', {}, s), gN = svg('g', {}, s);
    EDGES.forEach(function (e) {
      var a = byId[e.a], b = byId[e.b];
      e.el = svg('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: 'ch-edge' }, gE);
    });
    // The name sits inside the circle and is cut to what fits, the way the
    // platform's own ecosystem view does it; the full name is in the label and
    // in the panel beside it.
    function fit(name, r, px) {
      var max = Math.floor((r * 2 - 10) / (px * 0.56));
      return name.length <= max ? name : name.slice(0, Math.max(3, max - 1)).replace(/[\s,.]+$/, '') + '\u2026';
    }
    NODES.forEach(function (n) {
      var g = svg('g', { class: 'ch-node' + (n.tier === 0 ? ' t0' : ''), tabindex: '0', role: 'button', 'aria-label': n.name + (n.score ? ', risicoscore ' + n.score : ''), transform: 'translate(' + n.x + ' ' + n.y + ')' }, gN);
      svg('circle', { class: 'pulse-ring', r: n.r }, g);
      svg('circle', { class: 'halo', r: n.r + 7 }, g);
      svg('circle', { class: 'body', r: n.r }, g);
      if (n.tier === 0) {
        svg('text', { class: 'nm', y: 4 }, g).textContent = n.name;
      } else {
        svg('text', { class: 'nm', y: 1 }, g).textContent = fit(n.name, n.r, 10);
        svg('rect', { class: 'bar', x: -Math.round(n.r * 0.42), y: 8, width: Math.round(n.r * 0.84), height: 2.6, rx: 1.3, fill: col(n.score) }, g);
      }
      n.g = g;
      g.addEventListener('click', function () { profile(n.id); });
      g.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); profile(n.id); } });
    });
    // On narrow screens the network scrolls sideways; start centred on the organisation.
    var scroller = s.parentNode;
    if (scroller.classList.contains('viz__scroll') && scroller.scrollWidth > scroller.clientWidth) {
      scroller.scrollLeft = (scroller.scrollWidth - scroller.clientWidth) * 0.45;
    }
    var busy = 0;
    function clear() {
      busy++;
      NODES.forEach(function (n) { n.g.classList.remove('is-dim', 'is-alert', 'is-selected'); });
      EDGES.forEach(function (e) { e.el.classList.remove('is-dim', 'is-hot', 'is-alert'); });
      btn.conc.setAttribute('aria-pressed', 'false');
    }
    function intro() {
      side.innerHTML = '';
      side.appendChild(html('p', 't-label', 'Keten · 35 partijen, 2 niveaus'));
      side.appendChild(html('h3', '', 'Klik op een leverancier'));
      side.appendChild(html('p', 'viz__hint', 'Of bekijk waar je keten kwetsbaar is: toon het concentratierisico, of simuleer een incident bij een subverwerker.'));
      var legend = html('div', 'ch__meta', '<dt><span style="color:#e5473d">●</span></dt><dd>Hoog risico (70+)</dd><dt><span style="color:#f37837">●</span></dt><dd>Verhoogd (45 tot 70)</dd><dt><span style="color:#2f9e5f">●</span></dt><dd>Laag</dd>');
      side.appendChild(legend);
    }
    function profile(id) {
      var n = byId[id];
      clear();
      n.g.classList.add('is-selected');
      side.innerHTML = '';
      if (n.tier === 0) { intro(); n.g.classList.add('is-selected'); return; }
      side.appendChild(html('p', 't-label', n.tier === 1 ? 'Directe leverancier' : 'Subverwerker · niveau 2'));
      side.appendChild(html('h3', '', n.name));
      side.appendChild(html('div', 'vstat', '<b>' + n.score + '</b><span>risicoscore</span>'));
      side.appendChild(html('div', 'ch__bar', '<i style="width:' + n.score + '%;background:' + col(n.score) + '"></i>'));
      var via = n.parents ? n.parents.map(function (p) { return byId[p].name; }).join(', ') : '—';
      side.appendChild(html('dl', 'ch__meta', '<dt>Categorie</dt><dd>' + n.cat + '</dd><dt>Land</dt><dd>' + n.land + '</dd><dt>Certificering</dt><dd>' + n.cert + '</dd><dt>Open acties</dt><dd>' + n.acts + '</dd>' + (n.parents ? '<dt>Via</dt><dd>' + via + '</dd>' : '')));
    }
    function concentration() {
      clear();
      btn.conc.setAttribute('aria-pressed', 'true');
      var keep = ['org', 'cloudcore-hosting', 'nimbus-cloud', 'paylane', 'hr-online'];
      NODES.forEach(function (n) { n.g.classList.toggle('is-dim', keep.indexOf(n.id) < 0); });
      EDGES.forEach(function (e) {
        var on = keep.indexOf(e.a) > -1 && keep.indexOf(e.b) > -1;
        e.el.classList.toggle('is-dim', !on);
        e.el.classList.toggle('is-hot', on);
      });
      byId['cloudcore-hosting'].g.classList.add('is-selected');
      side.innerHTML = '';
      side.appendChild(html('p', 't-label', 'Concentratierisico'));
      side.appendChild(html('h3', '', '3 leveranciers, 1 hostingpartij'));
      side.appendChild(html('p', 'viz__hint', 'Nimbus Cloud, Paylane en HR Online draaien alle drie op CloudCore Hosting. Valt die uit, dan raakt dat drie processen tegelijk. Precies het soort afhankelijkheid dat DORA zichtbaar wil hebben.'));
      side.appendChild(html('div', 'vstat', '<b>3</b><span>kritieke processen afhankelijk van één subverwerker</span>'));
    }
    function incident() {
      clear();
      var id = busy;
      side.innerHTML = '';
      side.appendChild(html('p', 't-label', 'Realtime meldingen'));
      side.appendChild(html('h3', '', 'Incident bij subverwerker'));
      var feed = html('div', 'ch__feed');
      side.appendChild(feed);
      function post(text, time) { feed.insertBefore(html('div', '', '<span>' + text + '<small>' + time + '</small></span>'), feed.firstChild); }
      byId['cloudcore-hosting'].g.classList.add('is-alert');
      post('Datalek gemeld bij CloudCore Hosting', 'zojuist');
      var chain = wait(900);
      ['nimbus-cloud', 'paylane', 'hr-online'].forEach(function (p) {
        chain = chain.then(function () {
          if (id !== busy) return;
          EDGES.forEach(function (e) { if (e.a === p && e.b === 'cloudcore-hosting') e.el.classList.add('is-alert'); });
          byId[p].g.classList.add('is-alert');
          post(byId[p].name + ' geraakt via CloudCore', 'automatisch gekoppeld');
          return wait(650);
        });
      });
      chain.then(function () {
        if (id !== busy) return;
        EDGES.forEach(function (e) { if (e.a === 'org' && ['nimbus-cloud', 'paylane', 'hr-online'].indexOf(e.b) > -1) e.el.classList.add('is-alert'); });
        byId.org.g.classList.add('is-alert');
        post('Actieplan gestart · eigenaar CISO, vragenlijst naar 3 leveranciers', 'binnen 1 minuut');
      });
    }
    btn.conc.addEventListener('click', concentration);
    btn.inc.addEventListener('click', incident);
    btn.reset.addEventListener('click', function () { clear(); intro(); });
    intro();
  };


  /* ---------------------------------------------------------------
     MATCH: "Vind een match voor mij". Questions and scoring live in the
     page (script#match-data); this only asks, adds up and explains.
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
