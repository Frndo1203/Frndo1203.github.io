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

  var cur = -1, origin = null, inerted = [], anim = [], glassInit = false;

  cards.forEach(function (c, i) {
    c.setAttribute('tabindex', '0'); c.setAttribute('role', 'button'); c.setAttribute('aria-haspopup', 'dialog');
    var h = c.querySelector('h3'); if (h) { h.id = 'pc-title-' + i; c.setAttribute('aria-labelledby', h.id); }
    c.addEventListener('click', function () { open(i, c); });
    c.addEventListener('keydown', function (e) {
      if (e.target !== c) return;
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); open(i, c); }
    });
  });

  function instant(force) {
    return !!force || STATIC || (rm && rm.matches) || root.classList.contains('capture') || root.classList.contains('lg-frozen');
  }
  function stop() { anim.forEach(function (a) { try { a.cancel(); } catch (e) {} }); anim = []; }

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

  function open(i, from, force) {
    if (i < 0 || i >= cards.length) return;
    if (cur >= 0) finish(true);
    cur = i; origin = from || cards[i];
    fill(cards[i]);
    wrap.hidden = false; root.classList.add('sheet-open'); setInert(true);
    if (window.LiquidGlass) { if (!glassInit) { LiquidGlass.init(wrap); glassInit = true; } else LiquidGlass.refresh(); }
    sheet.focus({ preventScroll: true });
    if (instant(force)) return;
    var sr = sheet.getBoundingClientRect(), cr = origin.getBoundingClientRect(), mobile = innerWidth <= 760;
    var from_ = mobile ? 'translateY(28%) scale(.98)' :
      'translate(' + ((cr.left + cr.width / 2) - (sr.left + sr.width / 2)) + 'px,' + ((cr.top + cr.height / 2) - (sr.top + sr.height / 2)) + 'px) scale(.55)';
    stop();
    anim.push(sheet.animate([{ opacity: 0, transform: from_ }, { opacity: 1, transform: 'none' }], { duration: 460, easing: MOLA, fill: 'backwards' }));
    anim.push(bd.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out', fill: 'backwards' }));
  }

  function finish() {
    stop();
    wrap.hidden = true; root.classList.remove('sheet-open'); setInert(false);
    sbody.textContent = '';
    var o = origin; cur = -1; origin = null;
    if (o) o.focus({ preventScroll: true });
  }

  function close(force) {
    if (cur < 0) return;
    if (instant(force)) { finish(); return; }
    stop();
    var a = sheet.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.97)' }], { duration: 180, easing: 'ease-in', fill: 'forwards' });
    var b = bd.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease-in', fill: 'forwards' });
    anim = [a, b];
    var n = cur;
    a.onfinish = function () { if (cur === n) finish(); };
  }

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
})();
