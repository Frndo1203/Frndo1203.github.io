/* Wireframe em movimento · home v2. GSAP + ScrollTrigger, tudo scrub. */
(function () {
  'use strict';
  var root = document.documentElement;
  var q = new URLSearchParams(location.search);
  var STATIC = root.classList.contains('is-static');
  var CAPTURE = root.classList.contains('capture');
  var SCRUB = CAPTURE ? true : 0.6;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var cv = function (n) { return getComputedStyle(root).getPropertyValue(n).trim(); }; /* token de tema */
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var STATIC_T = 1400; // quadro parado dos diagramas
  var toolState = { landed: STATIC }; // toolkit: cartas ja pousaram na grade (lente liberada)

  /* ---------- diagramas em loop (pacotes cinza-claro) ---------- */
  var PERIOD = 3600, dgs = [];
  function buildDg(host) {
    var nodes = host.dataset.nodes.split(',').map(function (s) { var p = s.split(':'); return { i: p[0], l: p[1] }; });
    var hl = host.dataset.hl === '' ? -1 : +host.dataset.hl;
    var d = { host: host, n: nodes.length, nodes: [], links: [], lw: [], vis: false };
    nodes.forEach(function (n, k) {
      var el = document.createElement('div');
      el.className = 'dg-node' + (k === hl ? ' hl' : '') + (n.i ? '' : ' txt');
      if (n.i) { var i = document.createElement('i'); var im = document.createElement('img'); im.className = 'logo'; im.alt = ''; im.src = 'icons/' + n.i + '.svg'; i.appendChild(im); el.appendChild(i); }
      var sp = document.createElement('span'); sp.textContent = n.l; el.appendChild(sp);
      host.appendChild(el); d.nodes.push(el);
      if (k < nodes.length - 1) {
        var lk = document.createElement('div'); lk.className = 'dg-link';
        var pk = [document.createElement('b'), document.createElement('b')];
        pk.forEach(function (b) { lk.appendChild(b); });
        host.appendChild(lk); d.links.push({ el: lk, pk: pk });
      }
    });
    host.setAttribute('role', 'img');
    host.setAttribute('aria-label', nodes.map(function (n) { return n.l; }).join(' to '));
    dgs.push(d);
    return d;
  }
  function measure() { dgs.forEach(function (d) { d.lw = d.links.map(function (l) { return l.el.offsetWidth; }); }); }
  function renderDg(d, t) {
    var nl = d.n - 1, acts = d.nodes.map(function () { return 0; });
    d.links.forEach(function (l) { l.pk.forEach(function (b) { b.style.opacity = 0; }); });
    for (var k = 0; k < 2; k++) {
      var w = (((t / PERIOD) + k * 0.5) % 1) * nl;
      for (var j = 0; j < nl; j++) {
        var p = w - j;
        if (p > 0 && p < 1) {
          var b = d.links[j].pk[k];
          b.style.transform = 'translate3d(' + (p * Math.max(0, d.lw[j] - 9)).toFixed(1) + 'px,0,0)';
          b.style.opacity = Math.min(1, p * 8, (1 - p) * 8).toFixed(2);
        }
      }
      for (var i = 0; i < d.n; i++) acts[i] = Math.max(acts[i], 1 - Math.min(1, Math.abs(w - i) * 2.2));
    }
    acts.forEach(function (a, i) { d.nodes[i].style.setProperty('--a', a.toFixed(2)); });
  }
  $$('.dg').forEach(buildDg);
  measure();
  window.addEventListener('resize', function () { measure(); if (STATIC || CAPTURE) dgs.forEach(function (d) { renderDg(d, curT); }); });
  var curT = STATIC_T;
  window.__seek = function (ms) { curT = ms; measure(); dgs.forEach(function (d) { renderDg(d, ms); }); if (window.__lgFreeze) window.__lgFreeze(); };
  if (STATIC || CAPTURE) {
    dgs.forEach(function (d) { renderDg(d, STATIC_T); });
  } else {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { var d = dgs.filter(function (x) { return x.host === e.target; })[0]; if (d) d.vis = e.isIntersecting; }); }, { rootMargin: '80px' });
      dgs.forEach(function (d) { io.observe(d.host); });
    } else dgs.forEach(function (d) { d.vis = true; });
    var t0 = performance.now();
    (function loop(now) { var t = now - t0; dgs.forEach(function (d) { if (d.vis) renderDg(d, t); }); requestAnimationFrame(loop); })(t0);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  window.addEventListener('load', measure);


  /* ---------- filtros de projetos ---------- */
  var fbtn = $$('.filters button'), pcards = $$('#pgrid .card');
  fbtn.forEach(function (b) {
    b.addEventListener('click', function () {
      var f = b.dataset.f;
      fbtn.forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      pcards.forEach(function (c) { c.classList.toggle('dim', f !== 'all' && c.dataset.key !== f); });
    });
  });

  /* ---------- nome gigante: ajusta para a largura ---------- */
  var ghost = $('.ghost'), heroEl = $('#hero'), VAR = heroEl.dataset.v;
  var lines = $$('.ln', ghost);
  if (!STATIC) lines.forEach(function (ln) {
    ln.innerHTML = ln.textContent.split('').map(function (c) { return '<span class="ch">' + c + '</span>'; }).join('');
  });
  function fitGhost() {
    var cs = getComputedStyle(heroEl), avail = heroEl.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    var target = VAR === 'c' ? innerWidth * (innerWidth <= 760 ? 1.0 : 1.045) : avail; /* celular: sangria minima, nome inteiro */
    lines.forEach(function (ln) {
      var fs = 100, k; /* o eixo opsz da fonte muda a largura com o tamanho: 4 passadas convergem */
      for (k = 0; k < 4; k++) {
        ln.style.fontSize = fs + 'px';
        var r = document.createRange(); r.selectNodeContents(ln);
        var w = Math.max(1, r.getBoundingClientRect().width);
        fs = fs * target / w;
      }
      ln.style.fontSize = fs.toFixed(2) + 'px';
    });
  }
  function fitFoot() {
    var el = $('#foot-name'), box = el.parentNode; el.style.fontSize = '100px';
    var r = document.createRange(); r.selectNodeContents(el);
    var w = r.getBoundingClientRect().width || 1;
    el.style.fontSize = (100 * (box.clientWidth) / w).toFixed(2) + 'px';
  }
  function fitOutline() {
    var el = $('#outline'); el.style.fontSize = '100px'; el.style.display = 'inline-block';
    var w = el.getBoundingClientRect().width || 1;
    el.style.display = ''; el.style.fontSize = (100 * innerWidth * 0.9 / w).toFixed(2) + 'px';
  }
  function fitAll() { fitGhost(); fitFoot(); fitOutline(); }
  fitAll();
  window.addEventListener('resize', fitAll);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fitAll(); if (window.ScrollTrigger) ScrollTrigger.refresh(); });

  /* ---------- frase do About: palavras ---------- */
  var ap = $('#about-p');
  ap.innerHTML = ap.textContent.split(' ').map(function (w) { return '<span class="w">' + w + '</span>'; }).join(' ');

  /* ---------- ancoras / HUD / nav ---------- */
  var secs = $$('[data-sec]');
  function top(el) { return Math.round(el.getBoundingClientRect().top + window.scrollY); }
  function maxScroll() { return Math.max(0, document.documentElement.scrollHeight - innerHeight); }
  function computeAnchors() {
    var vh = innerHeight, g = function (id) { return $(id); };
    var about = g('#about'), fan = g('#fan'), pr = g('#projects'), tk = g('#toolkit'), ar = g('#archive'), wk = g('#work'), ct = g('#contact');
    var mid = function (el) { return top(el) + Math.max(0, (el.offsetHeight - vh) / 2); };
    var list = [
      { name: 'hero', y: 0 },
      { name: 'about-phrase', y: top(about) + about.offsetHeight - vh * 0.55 - vh * 0.06 },
      { name: 'card-fan', y: mid(fan) },
      { name: 'projects', y: top(pr) + vh * 0.35 },
      { name: 'toolkit', y: mid(tk) },
      { name: 'archive', y: mid(ar) },
      { name: 'work', y: mid(wk) },
      { name: 'contact', y: top(ct) },
      { name: 'footer', y: maxScroll() }
    ];
    var mx = maxScroll();
    list.forEach(function (a) { a.y = Math.round(clamp(a.y, 0, mx)); });
    window.__anchors = list; window.__maxScroll = mx;
    return list;
  }
  var NAVMAP = { work: '#work', projects: '#projects', about: '#about', contact: '#contact' };
  $$('[data-go]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var el = $(NAVMAP[a.dataset.go]); if (!el) return;
      e.preventDefault();
      window.scrollTo({ top: Math.max(0, top(el) - 8), behavior: (CAPTURE || STATIC) ? 'auto' : 'smooth' });
    });
  });
  var hud = $('#hud'), lastSec = null;
  function updHud() {
    var cur = secs[0];
    secs.forEach(function (s) { if (s.getBoundingClientRect().top <= innerHeight * 0.5) cur = s; });
    if (cur !== lastSec) { lastSec = cur; hud.textContent = cur.dataset.sec + (STATIC ? ' [estático]' : ''); }
  }
  var hudTick = false;
  window.addEventListener('scroll', function () {
    if (!hudTick) { hudTick = true; requestAnimationFrame(function () { hudTick = false; updHud(); if (CAPTURE && window.__lgFreeze) window.__lgFreeze(); }); }
  }, { passive: true });
  window.addEventListener('keydown', function (e) {
    if ((e.key === 'h' || e.key === 'H') && !e.metaKey && !e.ctrlKey && !/INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) {
      root.classList.toggle('nohud');
    }
  });

  /* ---------- entrada do nome: letras sobem e acendem (so 1x; estatico/reduced-motion: nada) ---------- */
  if (!STATIC && window.gsap && ghost) {
    var chs = $$('.ghost .ch'), hl = $('.hero-line');
    var intro = gsap.timeline({ paused: CAPTURE || root.classList.contains('agents-on'), delay: .12 }); window.__heroIntro = intro; /* agents.js: com a camada ativa o nome e digitado pelo cursor */
    gsap.set(chs, { yPercent: 34, opacity: 0 });
    intro.to(chs, { yPercent: 0, opacity: 1, duration: 1.05, ease: 'power3.out', stagger: .05 }, 0);
    if (hl) { gsap.set(hl, { opacity: 0, y: 10 }); intro.to(hl, { opacity: 1, y: 0, duration: .8, ease: 'power2.out' }, .95); }
    var seekIntro = window.__seek;
    window.__seek = function (ms) { if (seekIntro) seekIntro(ms); if (CAPTURE) intro.time(ms / 1000); };
  }

  /* ---------- animacoes de rolagem ---------- */
  if (!STATIC && window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    var vh = function () { return window.innerHeight; };
    var vw = function () { return window.innerWidth; };
    function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    var st = function (trigger, start, end, extra) { return Object.assign({ trigger: trigger, start: start, end: end, scrub: SCRUB, invalidateOnRefresh: true }, extra || {}); };

    var mm = gsap.matchMedia();
    mm.add({ d: '(min-width: 761px)', m: '(max-width: 760px)' }, function (ctx) {
      var mob = ctx.conditions.m;

      /* 1 hero: nome grande (so se o hero tiver .ghost; o topo atual e o painel do Pitwall) */
      var hero = $('#hero'), D = function () { return hero.offsetHeight; };
      if (ghost) gsap.fromTo('.ghost', { scale: 1, yPercent: 0, transformOrigin: '50% 100%' }, { scale: mob ? .8 : .7, yPercent: mob ? -14 : -18, ease: 'power2.out', scrollTrigger: st(hero, 'top top', '+=' + (mob ? 360 : 520)) }); /* a manchete encolhe cedo e sai da sangria: quando a barra de vidro assume, o nome ja cabe na tela */

      /* 2 frase do about */
      var words = $$('#about-p .w');
      var tla = gsap.timeline({ scrollTrigger: st('#about', 'top 75%', 'bottom 55%') });
      tla.fromTo(words, { opacity: 0.18 }, { opacity: 1, ease: 'none', duration: 0.1, stagger: 0.1 })
        .fromTo('#about-btn', { opacity: 0, y: 16 }, { opacity: 1, y: 0, ease: 'power2.out', duration: 0.6 }, '>-0.1');

      /* 3 leque de cartas */
      var cards = $$('.fcard'), rot = [-8, -3, 4, 9];
      var fx = mob ? [-82, 82, -82, 82] : [-375, -125, 125, 375];
      var fy = mob ? [-70, -40, 150, 180] : [38, -34, 8, -52];
      var tlf = gsap.timeline({ scrollTrigger: st('#fan', 'top top', 'bottom bottom') });
      tlf.fromTo(cards,
        { y: function () { return vh() * 1.05; }, x: function (i) { return fx[i] * 1.2; }, rotation: function (i) { return rot[i] * 2.4; }, opacity: 1 },
        { y: function (i) { return fy[i]; }, x: function (i) { return fx[i]; }, rotation: function (i) { return rot[i]; }, ease: 'power2.out', duration: 0.26, stagger: 0.03 }, 0)
        .to('#fan', { duration: 0 }, 0.65)
        .to(cards, { y: function () { return -vh() * 1.25; }, rotation: function (i) { return rot[i] + 3; }, ease: 'power2.in', duration: 0.3, stagger: 0.014 }, 0.65)
        .to('#fan-title', { y: function () { return -vh() * 0.5; }, ease: 'none', duration: 0.35 }, 0.65)
        .to('#fan', { duration: 0 }, 1);

      /* 4 projects */
      gsap.fromTo('#outline', { x: function () { return vw() * 0.18; } }, { x: function () { return -vw() * 0.18; }, ease: 'none', scrollTrigger: st('#outline', 'top 98%', 'bottom 12%') });
      pcards.forEach(function (c, i) {
        var o = mob ? 0 : (i % 2) * 8;
        gsap.fromTo(c, { y: 90, scale: 0.94, rotation: i % 2 ? 2 : -2, opacity: 0 },
          { y: 0, scale: 1, rotation: 0, opacity: 1, ease: 'power2.out', scrollTrigger: st(c, 'top ' + (100 - o) + '%', 'bottom ' + (90 - o) + '%') });
      });
      gsap.fromTo('#pgrid', { y: 0 }, { y: -70, ease: 'none', scrollTrigger: st('#pgrid', 'top 55%', 'bottom top') });

      /* 5 toolkit */
      var tk = $('#toolkit');
      gsap.fromTo(tk, { backgroundColor: cv('--bg') }, { backgroundColor: cv('--tool-sec'), ease: 'none', scrollTrigger: st(tk, 'top bottom', 'top top') });
      gsap.fromTo(tk, { backgroundColor: cv('--tool-sec') }, { backgroundColor: cv('--bg'), ease: 'none', immediateRender: false, scrollTrigger: st(tk, 'bottom bottom', 'bottom top') });
      var rnd = mulberry(7), tcs = $$('.tcard'), NT = tcs.length;
      var cl = mob ? [0.3, 0.5, 0.7] : [0.2, 0.5, 0.8];
      var tlt = gsap.timeline({ scrollTrigger: st('#toolkit', 'top top', 'bottom bottom') });
      /* grade final: as cartas pousam centradas, em ordem de leitura, e ficam paradas (lente: ver bloco toolkit lens) */
      var FLY = 0.72, slots = [], LGAP = mob ? 16 : 28, LCOLS = mob ? 3 : 5;
      function gridLayout() {
        tcs.forEach(function (el) { el.style.width = ''; el.style.height = ''; });
        var base = tcs[0].offsetWidth, cols = Math.min(LCOLS, Math.max(1, Math.floor((vw() + LGAP) / (base + LGAP))));
        var rows = Math.ceil(NT / cols), tsp = $('.tool-title span');
        var top = 84 + (tsp ? tsp.offsetHeight : 0) + (mob ? 22 : 28), bot = 14;
        var cell = Math.max(64, Math.min(base, Math.floor((vh() - top - bot - (rows - 1) * LGAP) / (rows + 0.3))));
        if (cell !== base) tcs.forEach(function (el) { el.style.width = cell + 'px'; el.style.height = cell + 'px'; });
        var gw = cols * cell + (cols - 1) * LGAP, gh = rows * cell + (rows - 1) * LGAP;
        var x0 = (vw() - gw) / 2, y0 = top + cell * 0.15 + Math.max(0, (vh() - top - bot - cell * 0.3 - gh) / 2);
        slots = tcs.map(function (el, i) {
          var r = Math.floor(i / cols), c = i % cols, inRow = Math.min(cols, NT - r * cols);
          var off = (cols - inRow) * (cell + LGAP) / 2; /* ultima linha centrada */
          return { x: x0 + off + c * (cell + LGAP), y: y0 + r * (cell + LGAP) };
        });
      }
      gridLayout();
      ScrollTrigger.addEventListener('refreshInit', gridLayout);
      ScrollTrigger.create({ trigger: '#toolkit', start: 'top top', end: 'bottom bottom', onUpdate: function (self) {
        var ok = self.progress >= FLY - 0.02;
        if (!ok && toolState.landed && window.__toolLens) window.__toolLens.off(true);
        toolState.landed = ok;
      } });
      tcs.forEach(function (el, i) {
        var fore = !mob && i % 4 === 1;
        var depth = fore ? 1.5 : (mob ? 0.9 + rnd() * 0.4 : 0.82 + rnd() * 0.48);
        var dur = (0.5 - (depth - 0.8) * 0.12) * FLY;
        var slot = (i * 5) % NT, s0 = slot / (NT - 1) * (FLY - dur);
        var xp = cl[i % 3] + (rnd() - 0.5) * (mob ? 0.2 : 0.16);
        var rx = (rnd() < 0.5 ? -1 : 1) * (15 + rnd() * 20), ry = (rnd() < 0.5 ? -1 : 1) * (15 + rnd() * 20), rz = (rnd() - 0.5) * 50;
        var sx = rnd() < 0.5 ? -1 : 1, sy = rnd() < 0.5 ? -1 : 1, sz = (rnd() - 0.5) * 40;
        gsap.set(el, { scale: depth, zIndex: Math.round(depth * 10), filter: depth >= 1.3 ? 'blur(2px)' : 'blur(0px)' });
        tlt.fromTo(el,
          { x: function () { return xp * vw() - el.offsetWidth / 2; }, y: function () { return vh() + el.offsetWidth * depth * 0.5 + 40; }, rotationX: rx, rotationY: ry, rotation: rz },
          { x: function () { return slots[i].x; }, y: function () { return slots[i].y; }, scale: 1, filter: 'blur(0px)', rotationX: 0, rotationY: 0, rotation: 0, ease: 'power3.out', duration: dur, onComplete: function () { el.style.filter = 'none'; }, onReverseComplete: function () { el.style.filter = ''; } }, s0);
      });
      tlt.to('#toolkit', { duration: 0 }, 1);

      /* 6 archive */
      var acs = $$('.acard'), NA = acs.length;
      var ax = [16, 70, 42, 78, 24, 56, 36], ad = [0.85, 1.12, 0.8, 1.15, 0.9, 1.0, 0.85], ar = [-7, 5, -3, 9, -9, 4, -5];
      var tla2 = gsap.timeline({ scrollTrigger: st('#archive', 'top top', 'bottom bottom') });
      acs.forEach(function (el, i) {
        var depth = ad[i], xp = (mob ? 50 + (ax[i] - 50) * 0.45 : ax[i]) / 100;
        var dur = 0.42 - (depth - 0.8) * 0.3, s0 = i / (NA - 1) * (1 - dur);
        gsap.set(el, { scale: depth, zIndex: Math.round(depth * 10) });
        tla2.fromTo(el,
          { x: function () { return xp * vw() - el.offsetWidth / 2; }, y: function () { return vh() + 80; }, rotation: ar[i] * 1.3 },
          { x: function () { return xp * vw() - el.offsetWidth / 2 + (i % 2 ? -1 : 1) * vw() * 0.03; }, y: function () { return -(el.offsetHeight * (1 + depth) / 2 + 40); }, rotation: -ar[i] * 0.6, ease: 'none', duration: dur }, s0);
      });
      tla2.to('#archive', { duration: 0 }, 1);

      /* 7 work */
      gsap.fromTo('#wtable .row', { opacity: 0, x: 24 }, { opacity: 1, x: 0, ease: 'power2.out', duration: 0.5, stagger: 0.12, scrollTrigger: st('#wtable tbody', 'top 80%', 'bottom 55%') });

      /* 8 contato */
      gsap.fromTo('#cfade', { opacity: 0 }, { opacity: 1, ease: 'none', scrollTrigger: st('#contact', 'top bottom', 'top 30%') });
      gsap.fromTo('#contact', { color: cv('--contact-from') }, { color: cv('--on-accent'), ease: 'none', scrollTrigger: st('#contact', 'top 60%', 'top 30%') });
      gsap.fromTo('#c-title', { filter: 'blur(8px)', y: 30, opacity: 0 }, { filter: 'blur(0px)', y: 0, opacity: 1, ease: 'power2.out', scrollTrigger: st('#contact', 'top 55%', 'top 15%') });
      gsap.fromTo(['#c-text', '#c-btns'], { opacity: 0, y: 24 }, { opacity: 1, y: 0, ease: 'power2.out', stagger: 0.2, scrollTrigger: st('#contact', 'top 45%', 'top 5%') });

      /* 9 footer */
      gsap.fromTo('#foot-name', { yPercent: 35 }, { yPercent: 0, ease: 'none', scrollTrigger: st('#footer', 'top bottom', 'bottom bottom') });
    });

    ScrollTrigger.addEventListener('refresh', function () { computeAnchors(); updHud(); });
  }


  /* ---------- toolkit lens: lente so em hover (mouse) / toque / foco; magnifica so o icone sob ela; nunca anda sozinha ---------- */
  (function () {
    var grid = $('#tool-grid'), lens = $('#tool-lens');
    if (!grid || !lens) return;
    var cards = $$('.tcard', grid), cur = null, MAG = 1.35, TOOL_LENS = 1.05, anim = !STATIC && !!window.gsap, first = true;
    function place(card, instant) {
      var g = grid.getBoundingClientRect(), r = card.getBoundingClientRect(), d = Math.round(card.offsetWidth * TOOL_LENS);
      if (lens.offsetWidth !== d) { lens.style.width = d + 'px'; lens.style.height = d + 'px'; }
      var x = r.left + r.width / 2 - g.left - d / 2, y = r.top + r.height / 2 - g.top - d / 2;
      if (anim) { if (instant) gsap.set(lens, { x: x, y: y }); else gsap.to(lens, { x: x, y: y, duration: 0.34, ease: 'power3.out', overwrite: 'auto' }); }
      else lens.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
    }
    function mag(card, on) {
      card.classList.toggle('is-mag', on);
      if (!anim) return;
      if (card._mt) card._mt.kill();
      card._mt = gsap.to(card, on ? { scale: MAG, duration: 0.55, ease: 'back.out(2.4)' } : { scale: 1, duration: 0.3, ease: 'power2.out' });
    }
    function on(card) {
      if (!card || card === cur || !toolState.landed) return;
      var wasOff = !cur;
      if (cur) mag(cur, false);
      cur = card; mag(card, true); place(card, wasOff);
      if (anim) { gsap.killTweensOf(lens, 'opacity,visibility'); gsap.to(lens, { autoAlpha: 1, duration: 0.2, ease: 'power1.out' }); }
      else { lens.style.visibility = 'visible'; lens.style.opacity = 1; }
      if (window.LiquidGlass && wasOff) LiquidGlass.refresh();
    }
    function off(instant) {
      if (!cur) return;
      var c = cur; cur = null;
      if (instant && anim && c._mt) c._mt.kill();
      if (instant && anim) gsap.set(c, { scale: 1 });
      mag(c, false);
      if (anim && !instant) gsap.to(lens, { autoAlpha: 0, duration: 0.2, ease: 'power1.in' });
      else { if (anim) gsap.killTweensOf(lens); lens.style.visibility = 'hidden'; lens.style.opacity = 0; }
    }
    var cardOf = function (t) { return t && t.closest ? t.closest('.tcard') : null; };
    grid.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { var c = cardOf(e.target); if (c) on(c); } });
    grid.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') off(); });
    document.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse') return;
      var c = cardOf(e.target); if (c && grid.contains(c)) on(c); else off();
    });
    grid.addEventListener('focusin', function (e) { var c = cardOf(e.target); if (c) on(c); });
    grid.addEventListener('focusout', function (e) { if (!cardOf(e.relatedTarget)) off(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') off(); });
    window.addEventListener('resize', function () { if (cur) place(cur, true); });
    window.__toolLens = { on: function (i) { on(cards[i]); }, off: off };
  })();

  function boot() { computeAnchors(); updHud(); }
  if (window.ScrollTrigger && !STATIC) ScrollTrigger.refresh();
  boot();
  window.addEventListener('load', function () { if (window.ScrollTrigger && !STATIC) ScrollTrigger.refresh(); boot(); if (window.LiquidGlass) LiquidGlass.refresh(); if (CAPTURE && window.__lgFreeze) window.__lgFreeze(); });
  window.addEventListener('resize', boot);
})();
