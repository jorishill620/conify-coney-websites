/* =============================================================
   CONEY SOLUTIONS — behaviour
   Vanilla JS, no dependencies. Every module checks for its own
   markup and does nothing when it is absent, so one file serves
   every page. Motion is skipped under prefers-reduced-motion.

   01 Helpers
   02 Global nav: flyouts, scrim, mobile menu
   03 Local nav: stuck state, dark sections, current link, mobile
   04 Reveal on scroll
   05 Product hero: scroll-linked scale
   06 Scrub text
   07 Highlights gallery: dots, autoplay, play/pause
   08 Card rails: prev/next
   09 Modal sheets
   10 Segmented controls
   11 Footer directory (collapsible on mobile)
   12 Misc: year, scan prefill, forms
   ============================================================= */
(function () {
  'use strict';
  // Tells the WordPress template the script really runs (see _partials/wordpress.py).
  window.coneyReady = true;

  /* 01 HELPERS ------------------------------------------------ */
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hoverable = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  /* QA switch: ?qa renders the finished state (no reveal or scrub
     animation, gallery paused), &y=1200 jumps to a scroll offset. */
  var params = new URLSearchParams(location.search);
  if (params.has('qa')) {
    reduced = true;
    document.documentElement.classList.add('qa');
    if (params.get('y')) {
      // Shift the page instead of scrolling, so headless screenshot tools
      // (which capture from the top) show the requested offset.
      document.documentElement.style.overflow = 'hidden';
      document.body.style.marginTop = -params.get('y') + 'px';
    }
  }
  var raf = function (fn) {
    var queued = false;
    return function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; fn(); });
    };
  };

  /* 02 GLOBAL NAV --------------------------------------------- */
  (function globalNav() {
    var gn = $('#gn');
    if (!gn) return;
    var scrim = $('.gn-scrim');
    var items = $$('.gn__item[data-flyout]', gn);
    var current = null;
    var openTimer, closeTimer;

    function open(item) {
      clearTimeout(closeTimer);
      if (current === item) return;
      var panel = document.getElementById(item.dataset.flyout);
      $$('.gn__flyout.is-open', gn).forEach(function (p) { if (p !== panel) p.classList.remove('is-open'); });
      $$('.gn__item.is-active', gn).forEach(function (i) { i.classList.remove('is-active'); });
      item.classList.add('is-active');
      panel.classList.add('is-open');
      gn.classList.add('is-open');
      scrim.classList.add('is-on');
      current = item;
    }
    function close() {
      clearTimeout(openTimer);
      $$('.gn__flyout.is-open', gn).forEach(function (p) { p.classList.remove('is-open'); });
      $$('.gn__item.is-active', gn).forEach(function (i) { i.classList.remove('is-active'); });
      gn.classList.remove('is-open');
      scrim.classList.remove('is-on');
      current = null;
    }
    function closeSoon() { clearTimeout(closeTimer); closeTimer = setTimeout(close, 180); }

    items.forEach(function (item) {
      var panel = document.getElementById(item.dataset.flyout);
      if (hoverable) {
        item.addEventListener('mouseenter', function () {
          clearTimeout(openTimer);
          openTimer = setTimeout(function () { open(item); }, current ? 0 : 140);
        });
        item.addEventListener('mouseleave', function () { clearTimeout(openTimer); closeSoon(); });
        panel.addEventListener('mouseenter', function () { clearTimeout(closeTimer); });
        panel.addEventListener('mouseleave', closeSoon);
      }
      item.addEventListener('focusin', function () { open(item); });
    });
    $$('.gn__item:not([data-flyout])', gn).forEach(function (item) {
      item.addEventListener('mouseenter', function () { if (current) closeSoon(); });
      item.addEventListener('focusin', close);
    });
    gn.addEventListener('focusout', function (e) {
      if (!gn.contains(e.relatedTarget)) close();
    });
    scrim.addEventListener('click', close);
    // A link to a section on the current page does not reload, so close the flyout ourselves.
    $$('.gn__flyout a', gn).forEach(function (a) { a.addEventListener('click', close); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && current) { var link = $('.gn__link', current); close(); link && link.focus(); }
    });

    /* Mobile menu */
    var burger = $('.gn__burger', gn);
    var menu = $('#gn-mobile');
    if (!burger || !menu) return;
    function setMenu(on) {
      burger.setAttribute('aria-expanded', on ? 'true' : 'false');
      burger.setAttribute('aria-label', on ? 'Menu sluiten' : 'Menu openen');
      if (on) menu.style.top = Math.max(0, gn.getBoundingClientRect().bottom) + 'px';
      gn.classList.toggle('is-menu', on);
      menu.classList.toggle('is-open', on);
      document.documentElement.classList.toggle('menu-open', on);
      if (!on) {
        menu.classList.remove('is-sub');
        $$('.gn-mobile__panel--sub', menu).forEach(function (p) { p.classList.remove('is-current'); });
      }
    }
    burger.addEventListener('click', function () { setMenu(!menu.classList.contains('is-open')); });
    $$('[data-sub]', menu).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var panel = document.getElementById(btn.dataset.sub);
        panel.classList.add('is-current');
        menu.classList.add('is-sub');
        var back = $('[data-back]', panel);
        back && back.focus({ preventScroll: true });
      });
    });
    $$('[data-back]', menu).forEach(function (btn) {
      btn.addEventListener('click', function () {
        menu.classList.remove('is-sub');
        setTimeout(function () { $$('.gn-mobile__panel--sub', menu).forEach(function (p) { p.classList.remove('is-current'); }); }, 450);
      });
    });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    window.addEventListener('resize', function () { if (window.innerWidth > 900) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); burger.focus(); } });
  })();

  /* 03 LOCAL NAV ---------------------------------------------- */
  (function localNav() {
    var ln = $('.ln');
    if (!ln) return;
    document.body.classList.add('has-ln');
    var links = $$('.ln__menu a[href^="#"]', ln);
    var sections = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
    var darks = $$('.theme-dark, .theme-navy');
    var toggle = $('.ln__toggle', ln);

    // From 1100px wide the local nav is a rail on the left (see 08 in the CSS).
    var railMQ = window.matchMedia('(min-width:1100px)');
    var foot = $('.gf') || $('footer');

    var update = raf(function () {
      var box = ln.getBoundingClientRect();
      var probe = railMQ.matches ? box.top + box.height / 2 : box.bottom - 2;
      var px = box.left + 16; // the rail's dots; ignore dark cards that sit beside it
      var dark = darks.some(function (s) {
        var r = s.getBoundingClientRect();
        return r.top <= probe && r.bottom >= probe && (!railMQ.matches || (r.left <= px && r.right >= px));
      });
      ln.classList.toggle('is-dark', dark);

      var active = -1;
      sections.forEach(function (s, i) {
        if (s && s.getBoundingClientRect().top <= window.innerHeight * 0.35) active = i;
      });
      links.forEach(function (a, i) { a.classList.toggle('is-current', i === active); });
      // Step aside for the footer.
      if (foot) ln.classList.toggle('is-away', railMQ.matches && foot.getBoundingClientRect().top < window.innerHeight * 0.8);
    });
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();

    // Rail: opens on hover or keyboard focus, closes shortly after leaving.
    var hovering = false, closeTimer;
    function openRail() { clearTimeout(closeTimer); ln.classList.add('is-open'); }
    function closeRail(delay) {
      clearTimeout(closeTimer);
      closeTimer = setTimeout(function () { if (!hovering && !ln.contains(document.activeElement)) ln.classList.remove('is-open'); }, delay || 0);
    }
    ln.addEventListener('mouseenter', function () { hovering = true; if (railMQ.matches) openRail(); });
    ln.addEventListener('mouseleave', function () { hovering = false; if (railMQ.matches) closeRail(280); });
    ln.addEventListener('focusin', function () { if (railMQ.matches) openRail(); });
    ln.addEventListener('focusout', function () { if (railMQ.matches) closeRail(60); });
    // Touch screens this wide (tablets in landscape): the first tap opens the rail.
    ln.addEventListener('click', function (e) {
      if (railMQ.matches && !hoverable && !ln.classList.contains('is-open')) { e.preventDefault(); e.stopPropagation(); openRail(); }
    }, true);
    document.addEventListener('click', function (e) { if (railMQ.matches && !ln.contains(e.target)) { hovering = false; closeRail(0); } });
    links.forEach(function (a) { a.addEventListener('click', function () { if (railMQ.matches && !hoverable) { hovering = false; closeRail(450); } }); });
    railMQ.addEventListener && railMQ.addEventListener('change', function () { ln.classList.remove('is-open', 'is-away'); update(); });
    // Show it open for a moment on arrival, so visitors notice it is there.
    if (railMQ.matches && !reduced) setTimeout(function () { openRail(); closeRail(2600); }, 900);

    if (toggle) {
      toggle.addEventListener('click', function () {
        var on = !ln.classList.contains('is-expanded');
        ln.classList.toggle('is-expanded', on);
        toggle.setAttribute('aria-expanded', on ? 'true' : 'false');
      });
      links.forEach(function (a) { a.addEventListener('click', function () { ln.classList.remove('is-expanded'); toggle.setAttribute('aria-expanded', 'false'); }); });
    }
  })();

  /* 04 REVEAL --------------------------------------------------- */
  (function reveal() {
    var els = $$('[data-reveal], .fan');
    if (!els.length) return;
    if (reduced || !('IntersectionObserver' in window)) { els.forEach(function (el) { el.classList.add('is-in'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.01 });
    els.forEach(function (el) { io.observe(el); });
  })();

  /* 05 PRODUCT HERO SCALE ------------------------------------------ */
  (function heroScale() {
    var art = $('.phero__art');
    if (!art || reduced) return;
    var update = raf(function () {
      var r = art.getBoundingClientRect();
      var vh = window.innerHeight;
      // 0 when the render's top enters the viewport bottom, 1 when it reaches 20% from the top
      var p = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.8)));
      var s = 1.06 - 0.06 * p;
      art.style.setProperty('--hero-scale', s.toFixed(4));
    });
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  })();

  /* 06 SCRUB TEXT ---------------------------------------------------- */
  (function scrub() {
    var blocks = $$('[data-scrub]');
    if (!blocks.length || reduced) return;
    blocks.forEach(function (block) {
      // Wrap every word in a span, keeping <strong class="hl"> highlights.
      var walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
      var nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(function (node) {
        var hl = node.parentNode.classList && node.parentNode.classList.contains('hl');
        var frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          var span = document.createElement('span');
          span.className = 'w' + (hl ? ' hl' : '');
          span.textContent = part;
          frag.appendChild(span);
        });
        node.parentNode.replaceChild(frag, node);
      });
      block.words = $$('.w', block);
    });
    var update = raf(function () {
      var vh = window.innerHeight;
      blocks.forEach(function (block) {
        var r = block.getBoundingClientRect();
        // lighting starts when the block's top is at 85% of the viewport, ends when its bottom reaches 45%
        var start = vh * 0.85, end = vh * 0.45;
        var total = (r.height + start - end);
        var p = Math.min(1, Math.max(0, (start - r.top) / total));
        var lit = Math.round(p * block.words.length);
        block.words.forEach(function (w, i) { w.classList.toggle('on', i < lit); });
      });
    });
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  })();

  /* 07 HIGHLIGHTS GALLERY -------------------------------------------- */
  $$('[data-gallery]').forEach(function (gallery) {
    var track = $('.gallery__track', gallery);
    var items = $$('.gallery__item', gallery);
    var dotnav = $('.dotnav', gallery);
    var pp = $('.playpause', gallery);
    if (!track || !items.length) return;
    var DURATION = 6000;
    var index = 0, playing = !reduced, start = 0, elapsed = 0, frame, visible = false;

    var dots = items.map(function (item, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Highlight ' + (i + 1) + ' van ' + items.length);
      b.addEventListener('click', function () { go(i, true); });
      dotnav.appendChild(b);
      return b;
    });

    function paint() {
      dots.forEach(function (d, i) {
        d.classList.toggle('is-active', i === index);
        d.setAttribute('aria-current', i === index ? 'true' : 'false');
      });
      items.forEach(function (it, i) { it.setAttribute('aria-hidden', i === index ? 'false' : 'true'); });
    }
    function go(i, user) {
      index = (i + items.length) % items.length;
      var item = items[index];
      var left = item.offsetLeft - (track.clientWidth - item.clientWidth) / 2;
      track.scrollTo({ left: left, behavior: reduced ? 'auto' : 'smooth' });
      elapsed = 0; start = performance.now();
      dots.forEach(function (d) { d.style.setProperty('--progress', 0); });
      if (user && playing) { /* keep playing from the chosen slide */ }
      paint();
    }
    function tick(now) {
      if (playing && visible) {
        var p = Math.min(1, (elapsed + now - start) / DURATION);
        dots[index].style.setProperty('--progress', p);
        if (p >= 1) {
          if (index === items.length - 1) { setPlaying(false, true); dots[index].style.setProperty('--progress', 1); }
          else go(index + 1);
        }
      }
      frame = requestAnimationFrame(tick);
    }
    function setPlaying(on, ended) {
      if (on && ended === 'restart') { go(0); }
      playing = on;
      if (on) start = performance.now();
      else elapsed += performance.now() - start;
      pp.classList.toggle('is-paused', !on);
      pp.setAttribute('aria-label', on ? 'Pauzeer highlights' : (ended ? 'Speel highlights opnieuw af' : 'Speel highlights af'));
      pp.dataset.ended = ended ? '1' : '';
    }
    pp.addEventListener('click', function () {
      if (playing) setPlaying(false);
      else if (pp.dataset.ended) { elapsed = 0; setPlaying(true, 'restart'); }
      else setPlaying(true);
    });

    // Sync the index when the user swipes the track.
    var settle;
    track.addEventListener('scroll', function () {
      clearTimeout(settle);
      settle = setTimeout(function () {
        var mid = track.scrollLeft + track.clientWidth / 2;
        var nearest = 0, best = Infinity;
        items.forEach(function (it, i) {
          var d = Math.abs(it.offsetLeft + it.clientWidth / 2 - mid);
          if (d < best) { best = d; nearest = i; }
        });
        if (nearest !== index) { index = nearest; elapsed = 0; start = performance.now(); dots.forEach(function (d) { d.style.setProperty('--progress', 0); }); paint(); }
      }, 120);
    }, { passive: true });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) {
        var was = visible;
        visible = e[0].isIntersecting;
        if (visible && !was) start = performance.now() - 0;
        if (!visible && was && playing) elapsed += performance.now() - start;
      }, { threshold: 0.5 }).observe(track);
    } else { visible = true; }

    if (reduced) { pp.classList.add('is-paused'); }
    paint();
    frame = requestAnimationFrame(tick);
  });

  /* 08 CARD RAILS ------------------------------------------------------ */
  $$('[data-rail]').forEach(function (wrap) {
    var rail = $('.rail', wrap);
    var prev = $('[data-dir="prev"]', wrap);
    var next = $('[data-dir="next"]', wrap);
    if (!rail || !prev || !next) return;
    function step() {
      var card = rail.children[0];
      return card ? card.getBoundingClientRect().width + 20 : 300;
    }
    function state() {
      prev.disabled = rail.scrollLeft < 4;
      next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4;
    }
    prev.addEventListener('click', function () { rail.scrollBy({ left: -step(), behavior: 'smooth' }); });
    next.addEventListener('click', function () { rail.scrollBy({ left: step(), behavior: 'smooth' }); });
    rail.addEventListener('scroll', raf(state), { passive: true });
    window.addEventListener('resize', state);
    state();
  });

  /* 09 MODAL SHEETS ---------------------------------------------------- */
  (function modals() {
    var lastTrigger = null;
    function openModal(id, trigger) {
      var dlg = document.getElementById(id);
      if (!dlg || typeof dlg.showModal !== 'function') return;
      lastTrigger = trigger;
      dlg.showModal();
      document.documentElement.classList.add('modal-open');
      dlg.scrollTop = 0;
    }
    $$('[data-modal]').forEach(function (btn) {
      btn.setAttribute('aria-haspopup', 'dialog');
      btn.addEventListener('click', function () { openModal(btn.dataset.modal, btn); });
    });
    // Deep links: use-cases.html#audit-management opens that sheet.
    var hashTarget = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (hashTarget && hashTarget.matches && hashTarget.matches('dialog.modal')) {
      var trigger = $('[data-modal="' + hashTarget.id + '"]');
      if (trigger) trigger.scrollIntoView({ block: 'center' });
      setTimeout(function () { openModal(hashTarget.id, trigger); }, 350);
    }
    $$('dialog.modal').forEach(function (dlg) {
      $$('[data-close]', dlg).forEach(function (b) { b.addEventListener('click', function () { dlg.close(); }); });
      dlg.addEventListener('click', function (e) {
        // click on the backdrop area (outside the panel) closes
        if (e.target === dlg) dlg.close();
      });
      dlg.addEventListener('close', function () {
        document.documentElement.classList.remove('modal-open');
        lastTrigger && lastTrigger.focus({ preventScroll: true });
      });
    });
  })();

  /* 10 SEGMENTED CONTROLS ---------------------------------------------- */
  /* Only the site's own segmented controls: a pasted-in component may claim
     data-tabs for its own tabs, and a node without a .seg threw here and took
     everything below it with it. */
  $$('[data-tabs]').forEach(function (root) {
    var seg = $('.seg', root);
    if (!seg) return;
    var tabs = $$('[role="tab"]', seg);
    var thumb = document.createElement('span');
    thumb.className = 'seg__thumb';
    thumb.setAttribute('aria-hidden', 'true');
    seg.appendChild(thumb);

    function place(tab, instant) {
      if (instant) thumb.style.transition = 'none';
      thumb.style.width = tab.offsetWidth + 'px';
      thumb.style.transform = 'translateX(' + (tab.offsetLeft - 4 + 4) + 'px)';
      if (instant) { thumb.offsetWidth; thumb.style.transition = ''; }
    }
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (!panel) return;
        if (on) { panel.hidden = false; panel.classList.remove('is-in'); panel.offsetWidth; panel.classList.add('is-in'); }
        else panel.hidden = true;
      });
      place(tab);
      if (focus) tab.focus();
      tab.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
    }
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(tab); });
      tab.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
        if (e.key === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
        if (e.key === 'Home') n = tabs[0];
        if (e.key === 'End') n = tabs[tabs.length - 1];
        if (n) { e.preventDefault(); select(n, true); }
      });
    });
    var initial = tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0] || tabs[0];
    tabs.forEach(function (t) { t.tabIndex = t === initial ? 0 : -1; });
    // Deep links: use-cases.html#voor-finance opens the tab with data-hash="voor-finance".
    function fromHash() {
      var key = decodeURIComponent(location.hash.slice(1));
      var tab = key && tabs.filter(function (t) { return t.dataset.hash === key; })[0];
      if (!tab) return false;
      select(tab);
      (root.closest('section') || root).scrollIntoView({ block: 'start', behavior: 'auto' });
      return true;
    }
    if (fromHash()) initial = tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0];
    window.addEventListener('hashchange', fromHash);
    var init = function () { place(initial, true); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(init);
    init();
    window.addEventListener('resize', function () {
      var sel = tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0];
      if (sel) place(sel, true);
    });
  });

  /* 11 FOOTER DIRECTORY ------------------------------------------------ */
  (function footer() {
    var cols = $$('.gf__col');
    if (!cols.length) return;
    var mq = window.matchMedia('(max-width: 833px)');
    function apply() { cols.forEach(function (c) { c.open = !mq.matches; }); }
    cols.forEach(function (c) {
      $('summary', c).addEventListener('click', function (e) { if (!mq.matches) e.preventDefault(); });
    });
    mq.addEventListener ? mq.addEventListener('change', apply) : mq.addListener(apply);
    apply();
  })();

  /* 12 MISC ------------------------------------------------------------ */
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // Coming from the datavolwassenheidsscan: put the result in the message field.
  (function scanPrefill() {
    var text;
    try { text = sessionStorage.getItem('coney-scan'); } catch (e) { return; }
    var field = $('#f-msg') || $('.coney-form--contact textarea');
    if (!text || !field || field.value) return;
    field.value = text;
    try { sessionStorage.removeItem('coney-scan'); } catch (e) { /* ignore */ }
  })();

  // Logo stream in the hero: repeat the list until it fills the screen, then
  // double it so the loop is seamless. Without script the logos just sit in a row.
  $$('[data-marquee]').forEach(function (m) {
    var track = $('.hlogos__track', m), ul = track && $('ul', m);
    if (!ul) return;
    var items = Array.prototype.slice.call(ul.children), guard = 0;
    while (ul.scrollWidth < window.innerWidth * 1.1 && guard++ < 12) {
      items.forEach(function (li) { var c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); ul.appendChild(c); });
    }
    var twin = ul.cloneNode(true); twin.setAttribute('aria-hidden', 'true'); track.appendChild(twin);
    m.classList.add('hlogos--run');
  });

  // Use cases: open-a-card list. Filter chips (also ?dienst=advies) and deep links
  // (use-cases.html#dubbele-betalingen opens that card, whatever filter is active).
  (function useCases() {
    var bar = $('[data-ucf]'), cards = $$('.uc');
    if (!cards.length) return;
    var btns = bar ? $$('button', bar) : [], cats = $$('[data-ucat]'), none = $('.ucf__none');
    function filter(f) {
      btns.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.f === f ? 'true' : 'false'); });
      cards.forEach(function (c) { c.hidden = !(f === 'alle' || (c.dataset.svc || '').split(' ').indexOf(f) > -1); });
      var any = false;
      cats.forEach(function (s) { var v = $$('.uc:not([hidden])', s).length > 0; s.hidden = !v; any = any || v; });
      if (none) none.hidden = any;
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { filter(b.dataset.f); }); });
    function fromHash() {
      var id = decodeURIComponent(location.hash.slice(1)), el = id && document.getElementById(id);
      if (!el || !el.classList.contains('uc')) return;
      if (el.hidden && btns.length) filter('alle');
      el.open = true;
      el.scrollIntoView({ block: 'start', behavior: 'auto' });
    }
    var q = /[?&]dienst=(advies|realisatie|training|pm)\b/.exec(location.search);
    if (bar) filter(q ? q[1] : 'alle');
    fromHash();
    window.addEventListener('hashchange', fromHash);
  })();

  $$('form[data-form]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      if (form.action.indexOf('REPLACE-WITH') === -1) return;
      e.preventDefault();
      var note = $('.form-status', form);
      if (note) note.textContent = 'Versturen lukt nog niet via dit formulier. Mail ons via info@coneysolutions.nl, dan reageren we snel.';
    });
  });
})();
