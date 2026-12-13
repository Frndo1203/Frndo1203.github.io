/* AD-37 vidro p2 · folha de detalhe de projeto (Liquid Glass). API: __openSheet(i), __closeSheet(). */
(function () {
  'use strict';
  var root = document.documentElement, body = document.body;
  var STATIC = root.classList.contains('is-static');
  var cards = [].slice.call(document.querySelectorAll('#pgrid .card'));
  if (!cards.length) return;
  var rm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  var MOLA = 'linear(0, 0.18 5%, 0.62 14%, 0.97 24%, 1.07 33%, 1.06 42%, 1.02 55%, 0.995 70%, 1)';

  var wrap = document.createElement('div');
  wrap.className = 'sheet-root'; wrap.hidden = true;
  wrap.innerHTML = '<div class="sheet-bd"></div>' +
    '<section class="sheet" data-glass="card" role="dialog" aria-modal="true" aria-labelledby="sheet-title" tabindex="-1">' +
    '<button class="sheet-x" type="button" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>' +
    '<div class="sheet-body" tabindex="0"></div></section>';
  body.appendChild(wrap);
  var bd = wrap.querySelector('.sheet-bd'), sheet = wrap.querySelector('.sheet'),
      sbody = wrap.querySelector('.sheet-body'), xbtn = wrap.querySelector('.sheet-x');

  var cur = -1, origin = null, inerted = [], glassInit = false;

  cards.forEach(function (c, i) {
    c.setAttribute('tabindex', '0'); c.setAttribute('role', 'button'); c.setAttribute('aria-haspopup', 'dialog');
    var h = c.querySelector('h3'); if (h) { h.id = 'pc-title-' + i; c.setAttribute('aria-labelledby', h.id); }
    c.addEventListener('click', function () { clicked(i, c); });
    c.addEventListener('keydown', function (e) {
      if (e.target !== c) return;
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); clicked(i, c); }
    });
  });

  function instant(force) {
    return !!force || STATIC || (rm && rm.matches) || root.classList.contains('capture') || root.classList.contains('lg-frozen');
  }

  function fill(card) {
    sbody.textContent = '';
    var inn = card.querySelector('.card-in');
    var h = inn.querySelector('h3').cloneNode(true); h.id = 'sheet-title';
    var l = document.createElement('div'); l.className = 'sh-l';
    l.appendChild(h);
    l.appendChild(inn.querySelector('p').cloneNode(true));
    l.appendChild(inn.querySelector('.chips').cloneNode(true));
    sbody.appendChild(l);
    var box = inn.querySelector('.dgbox'); if (box) sbody.appendChild(box.cloneNode(true));
    /* diagrama: anima em loop dentro da folha (static: quadro final) */
    [].forEach.call(sbody.querySelectorAll('.dgm'), function (s) {
      if (STATIC) return;
      s.classList.add('anim'); s.classList.remove('paused', 'go'); void s.getBoundingClientRect();
      if (!root.classList.contains('capture')) s.classList.add('go');
      s._go = 1;
    });
  }

  function setInert(on) {
    if (on) {
      inerted = [].filter.call(body.children, function (n) { return n !== wrap && n.tagName !== 'SCRIPT' && !n.hasAttribute('inert'); });
      inerted.forEach(function (n) { n.setAttribute('inert', ''); });
    } else { inerted.forEach(function (n) { n.removeAttribute('inert'); }); inerted = []; }
  }

  /* AD-37 cor-v2: um unico valor de progresso p (0..1) conduz abrir e fechar; qualquer retarget parte do p atual. */
  var TOT = 500, FR = 350, CS = 100, STAG = 60, CD = 220;
  var p = 0, target = 0, vel = 0, raf = 0, last = 0, geo = null, items = [], seen = false, pendT = 0;
  function ease(x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function dur() { return seen ? 150 : (target ? TOT : 260); }
  function render(v) {
    if (v >= 1 || !geo) {
      sheet.style.transform = ''; sheet.style.opacity = ''; sheet.style.transformOrigin = ''; bd.style.opacity = '';
      sheet.classList.remove('sheet-moving');
      items.forEach(function (el) { el.style.opacity = ''; el.style.transform = ''; });
      if (!geo || v >= 1) return;
    }
    var t = v * TOT, pf = ease(t / FR), q = 1 - pf;
    sheet.classList.add('sheet-moving');
    /* crossfade limpo: titulo do card some enquanto a folha (com seu proprio titulo) aparece */
    if (origin) origin.style.opacity = Math.max(0, 1 - pf * 3);
    sheet.style.transformOrigin = '0 0';
    sheet.style.transform = 'translate(' + (q * geo.dx) + 'px,' + (q * geo.dy) + 'px) scale(' + (geo.sx + (1 - geo.sx) * pf) + ',' + (geo.sy + (1 - geo.sy) * pf) + ')';
    sheet.style.opacity = Math.min(1, pf * 4);
    bd.style.opacity = pf;
    items.forEach(function (el, k) {
      var c = ease((t - CS - STAG * k) / CD);
      el.style.opacity = c; el.style.transform = c >= 1 ? '' : 'translateY(' + ((1 - c) * 10) + 'px)';
    });
  }
  function tick(now) {
    raf = 0;
    var dt = Math.min(48, now - last); last = now;
    var vt = (target > p ? 1 : -1) / dur();
    vel += (vt - vel) * Math.min(1, dt / 40);
    p += vel * dt;
    if ((target === 1 && p >= 1) || (target === 0 && p <= 0)) {
      p = target; vel = 0; render(p);
      if (target === 1) seen = true; else finish();
      return;
    }
    render(p); raf = requestAnimationFrame(tick);
  }
  function go(t) { target = t; if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  function press(c) {
    try { c.animate([{ transform: 'scale(1)', easing: 'ease-out' }, { transform: 'scale(.97)', offset: .22, easing: MOLA }, { transform: 'scale(1)' }], { duration: 410, composite: 'add' }); } catch (e) {}
  }
  function clicked(i, c) {
    if (pendT || cur >= 0) return;
    var cr = c.getBoundingClientRect();
    if (instant()) { open(i, c, false, cr); return; }
    press(c);
    if (seen) open(i, c, false, cr);
    else pendT = setTimeout(function () { pendT = 0; open(i, c, false, cr); }, 90);
  }

  function open(i, from, force, cr) {
    if (i < 0 || i >= cards.length) return;
    if (cur === i && target === 0 && !instant(force)) { go(1); return; }
    if (cur >= 0) finish();
    cur = i; origin = from || cards[i];
    cr = cr || origin.getBoundingClientRect();
    fill(cards[i]);
    items = [].slice.call(sbody.querySelectorAll('.sh-l > *, .dgbox'));
    geo = null; p = 0; vel = 0; target = 1;
    wrap.hidden = false; root.classList.add('sheet-open'); setInert(true);
    if (window.LiquidGlass) { if (!glassInit) { LiquidGlass.init(wrap); glassInit = true; } else LiquidGlass.refresh(); }
    sheet.focus({ preventScroll: true });
    if (instant(force)) { p = 1; render(1); seen = true; return; }
    sheet.style.transform = ''; sheet.style.opacity = '';
    var sr = sheet.getBoundingClientRect();
    geo = { dx: cr.left - sr.left, dy: cr.top - sr.top, sx: cr.width / sr.width, sy: cr.height / sr.height };
    render(0); go(1);
  }

  function finish() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    geo = null; render(1); if (origin) origin.style.opacity = ''; items = []; p = 0; vel = 0; target = 0;
    wrap.hidden = true; root.classList.remove('sheet-open'); setInert(false);
    sbody.textContent = '';
    var o = origin; cur = -1; origin = null;
    if (o) o.focus({ preventScroll: true });
  }

  function close(force) {
    if (cur < 0) return;
    if (instant(force)) { finish(); return; }
    go(0);
  }
  function bump() { if (cur >= 0 && target === 1 && p < 1) close(); }
  wrap.addEventListener('wheel', bump, { passive: true });
  wrap.addEventListener('touchmove', bump, { passive: true });
  window.addEventListener('scroll', bump, { passive: true });

  xbtn.addEventListener('click', function () { close(); });
  bd.addEventListener('click', function () { close(); });
  wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
  document.addEventListener('keydown', function (e) {
    if (cur < 0) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'Tab') {
      var f = [].filter.call(sheet.querySelectorAll('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])'), function (n) { return n instanceof HTMLElement && n.offsetParent !== null; });
      if (!f.length) { e.preventDefault(); sheet.focus(); return; }
      var first = f[0], last = f[f.length - 1], a = document.activeElement;
      if (e.shiftKey && (a === first || a === sheet)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
      else if (!sheet.contains(a)) { e.preventDefault(); first.focus(); }
    }
  }, true);

  /* diagrama da folha tambem obedece __seek(ms) (gravacao) */
  var prevDiag = window.__diagSeek;
  window.__diagSeek = function (ms) {
    if (prevDiag) prevDiag(ms);
    if (STATIC || cur < 0) return;
    [].forEach.call(sbody.querySelectorAll('.dgm'), function (s) {
      s.classList.add('anim', 'go'); s.classList.remove('paused');
      s.getAnimations({ subtree: true }).forEach(function (a) { a.pause(); a.currentTime = ms; });
    });
  };

  window.__openSheet = function (i, force) { open(i, cards[i], force); };
  window.__closeSheet = function (force) { close(force); };
  window.__sheet = { open: function (i) { open(i, cards[i]); }, close: function () { close(); }, progress: function () { return p; } };
})();
