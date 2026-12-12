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

  /* ---------- abas do vidro (Projects | Diagrams | About) ---------- */
  var ctl = $('#ctl'), tabs = $$('#bar button'), panes = ['#tp-projects', '#tp-diagrams', '#tp-about'].map(function (s) { return $(s); });
  function setTab(i, focus) {
    ctl.style.setProperty('--idx', i);
    tabs.forEach(function (b, k) { var on = k === i; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
    panes.forEach(function (p, k) { p.classList.toggle('on', k === i); p.inert = k !== i; });
    if (i === 1) setTimeout(measure, 0);
  }
  tabs.forEach(function (b, k) {
    b.addEventListener('click', function () { setTab(k); });
    b.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); setTab((k + 1) % 3, true); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); setTab((k + 2) % 3, true); }
    });
  });
  setTab(1);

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
  var ghost = $('.ghost');
  function fitGhost() {
    var mobile = innerWidth <= 760, target = innerWidth - (mobile ? 24 : 2 * Math.max(20, innerWidth * 0.03));
    ghost.style.fontSize = '100px';
    var w = 1;
    $$('span', ghost).forEach(function (sp) { var r = document.createRange(); r.selectNodeContents(sp); w = Math.max(w, r.getBoundingClientRect().width); });
    ghost.style.fontSize = (100 * target / w).toFixed(2) + 'px';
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

      /* 1 hero: parallax */
      var hero = $('#hero'), D = function () { return hero.offsetHeight; };
      gsap.to('.ghost', { y: function () { return D() * 0.3; }, ease: 'none', scrollTrigger: st(hero, 'top top', 'bottom top') });
      gsap.to('.stage', { y: function () { return -D() * 0.25; }, ease: 'none', scrollTrigger: st(hero, 'top top', 'bottom top') });
      gsap.to('#hero-txt', { opacity: 0, y: -24, ease: 'none', scrollTrigger: st(hero, 'top top', '45% top') });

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
      tcs.forEach(function (el, i) {
        var fore = !mob && i % 4 === 1;
        var depth = fore ? 1.5 : (mob ? 0.9 + rnd() * 0.4 : 0.82 + rnd() * 0.48);
        var dur = 0.5 - (depth - 0.8) * 0.12;
        var slot = (i * 5) % NT, s0 = slot / (NT - 1) * (1 - dur);
        var xp = cl[i % 3] + (rnd() - 0.5) * (mob ? 0.2 : 0.16);
        var rx = (rnd() < 0.5 ? -1 : 1) * (15 + rnd() * 20), ry = (rnd() < 0.5 ? -1 : 1) * (15 + rnd() * 20), rz = (rnd() - 0.5) * 50;
        var sx = rnd() < 0.5 ? -1 : 1, sy = rnd() < 0.5 ? -1 : 1, sz = (rnd() - 0.5) * 40;
        gsap.set(el, { scale: depth, zIndex: Math.round(depth * 10), filter: depth >= 1.3 ? 'blur(2px)' : 'none' });
        tlt.fromTo(el,
          { x: function () { return xp * vw() - el.offsetWidth / 2; }, y: function () { return vh() + el.offsetWidth * depth * 0.5 + 40; }, rotationX: rx, rotationY: ry, rotation: rz },
          { y: function () { return -(el.offsetWidth * (1 + depth) / 2 + 60); }, rotationX: rx + sx * 40, rotationY: ry + sy * 40, rotation: rz + sz, ease: 'none', duration: dur }, s0);
      });
      tlt.to('#toolkit', { duration: 0 }, 1);

      /* 6 archive */
      var acs = $$('.acard'), NA = acs.length;
      var ax = [16, 70, 42, 78, 24, 56, 36], ad = [0.85, 1.12, 0.8, 1.15, 0.9, 1.0, 0.85], ar = [-7, 5, -3, 9, -9, 4, -5];
      var tla2 = gsap.timeline({ scrollTrigger: st('#archive', 'top top', 'bottom bottom') });
      acs.forEach(function (el, i) {
        var depth = ad[i], xp = (mob ? 50 + (ax[i] - 50) * 0.45 : ax[i]) / 100;
        var dur = 0.42 - (depth - 0.8) * 0.3, s0 = i / (NA - 1) * (1 - dur);
        var im = $('.img', el);
        gsap.set(el, { scale: depth, zIndex: Math.round(depth * 10) });
        gsap.set(im, { filter: depth > 1.05 ? 'blur(2px)' : depth < 0.85 ? 'blur(1px)' : 'none' });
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

  function boot() { computeAnchors(); updHud(); }
  if (window.ScrollTrigger && !STATIC) ScrollTrigger.refresh();
  boot();
  window.addEventListener('load', function () { if (window.ScrollTrigger && !STATIC) ScrollTrigger.refresh(); boot(); if (window.LiquidGlass) LiquidGlass.refresh(); if (CAPTURE && window.__lgFreeze) window.__lgFreeze(); });
  window.addEventListener('resize', boot);
})();
