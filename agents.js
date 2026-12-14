/* Camada de agentes (cor-v1): cursores que CONSTROEM a pagina uma vez por secao.
   Fase A: motor de cursores + HERO + PROJECTS (os 4 cards, construcao generica lida do DOM do SVG).
   Nao substitui nada: as animacoes calmas atuais (letras, pacotes em loop) assumem depois.
   Fora de jogo: ?agents=0, ?static=1, prefers-reduced-motion, ?capture=1 (a camada nem inicia). */
(function () {
  'use strict';
  var root = document.documentElement;
  var q = new URLSearchParams(location.search);
  if (!root.classList.contains('agents-on') || !window.gsap) { root.classList.remove('agents-on'); return; }

  /* ============================================================
     TEMPOS (ms, escala 1). ?speed=2 roda tudo 2x mais rapido (testes).
     ============================================================ */
  var SPEED = Math.max(0.25, Math.min(8, parseFloat(q.get('speed')) || 1));
  var TM = {
    startDelay: 200,                 // espera apos fontes antes do hero
    anticPx: 7, anticMs: 105,        // antecipacao: recuo antes de partir
    moveMin: 300, moveMax: 1100, moveBase: 200, movePerPx: 0.7,
    dragMin: 1000, dragMax: 1150,    // arraste de peca (fase B: 1,0 a 1,15 s; 0,8 s so em saltos curtos)
    dragShort: 800, shortPx: 330,
    pauseMin: 80, pauseMax: 160,
    cDragMin: 700, cDragMax: 1000, cDragShort: 650, // cards: arrastes 0,7 a 1,0 s     // pausa antes de soltar / clicar
    overPx: 7, settleMs: 130,        // overshoot ao encaixar e retorno
    arcFrac: 0.16, arcMax: 80,       // curvatura dos caminhos (fracao da distancia)
    exitMin: 320, exitMax: 760,
    charMs: 62, charJit: 20, charRise: 600, lineGap: 140, // digitacao
    traceMsPerPx: 1.1, traceMin: 380, traceMax: 3200,      // traco de cadeia de conectores
    squeezeMs: 90, springMs: 240, pulseMs: 350,            // aperto e anel de pulso
    pktMsPerPx: 1.5, pktMin: 150, pktMax: 300, pktGap: 130, // pacote da coleta (trem de grupos)
    heroFade: 420
  };
  var MOB_SCALE = 1.4;               // celular: cards constroem em ~5-6 s (relogio virtual 1,4x fora do hero)
  var MOBILE_DRAG = 0.8;             // celular: arrastes um pouco mais curtos (pilha vertical longa)
  var SEP_PX = 206;                  // distancia minima entre pontas (alvo 200)
  var SEP_TRACE = 172; var SEP_CARD = 172; /* entre cursores de cards diferentes (mesma linha) */               // entre cursor que traca conector e cursor que arrasta (alvo 170)
  var SEATS = { desktop: 4, mobile: 2 };
  var VIS_ENTER = 0.55, CARD_OPACITY = 0.85; // gatilho dos cards
  var TAIL_MS = 3000;                // o proximo card da linha comeca quando o atual tem <= 3 s para acabar

  /* ============================================================
     utilidades
     ============================================================ */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var dist = function (a, b) { return Math.hypot(a.x - b.x, a.y - b.y); };
  var eInOut = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var eOut = function (t) { return 1 - Math.pow(1 - t, 3); };
  var eOutBack = function (t) { var c1 = 1.2, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  var vw = function () { return root.clientWidth; };
  var vh = function () { return window.innerHeight; };
  var isMob = function () { return vw() <= 760; };
  var seed = 11; /* prng fixo: o mesmo roteiro em toda execucao */
  var rnd = function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  var rr = function (a, b) { return a + (b - a) * rnd(); };
  var mk = function (tag, cls, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; };
  var rectOf = function (el) { var r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
  var overlap = function (a, b) { var w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); return w > 0 && h > 0 ? w * h : 0; };

  /* guarda e devolve o atributo style (o DOM termina byte a byte como publicado) */
  function snap(el, store) { store.push([el, el.getAttribute('style')]); }
  /* Chrome deixa style="" para tras apos mexer pelo CSSOM; setAttribute vazio + removeAttribute limpa de verdade */
  function clearStyle(el) { el.setAttribute('style', ''); el.removeAttribute('style'); }
  function undo(store) {
    store.forEach(function (p) { if (p[1] === null) clearStyle(p[0]); else p[0].setAttribute('style', p[1]); });
    store.length = 0;
  }
  function dropEmptyClass(el) { if (!el.classList.length) el.removeAttribute('class'); }

  /* ============================================================
     relogio virtual + primitivas (wait / tween / until), por cena (abortavel)
     ============================================================ */
  var ABORT = { abort: true };
  var clock = 0, lastReal = 0, timers = [], tweens = [], polls = [], frameHooks = [];
  var cursors = [], layer = null, seatsUsed = 0;
  var navBand = 0, navTop = 0; /* fundo da nav de vidro (px da viewport) + 8: rotulos e construcao ficam abaixo */
  function updNavBand() { var n = document.querySelector('.nav'); navBand = 0; navTop = 0; if (n) { var nr = n.getBoundingClientRect(); if (nr.bottom > 0 && nr.top < vh() && parseFloat(getComputedStyle(n).opacity) > 0.4) { navBand = Math.max(0, nr.bottom) + 8; navTop = nr.top; } } } /* v1.1: vale sempre que a nav esta visivel (no celular o hero termina depois de a nav ja ter entrado) */
  var seatsMax = function () { return vw() <= 760 ? SEATS.mobile : SEATS.desktop; };
  var A = window.__agents = { done: { hero: false, pitwall: false, forge: false, financas: false, 'pokemon-tcg': false, toolkit: false, work: false, contact: false }, active: 0, speed: SPEED, tips: tips, labels: labels, scene: null };
  Object.defineProperty(A, 'sheet', { get: function () { return window.__sheetState || 'closed'; } }); /* closed | opening | open | closing */
  window.__agentsMaxVisible = 0;

  function Scene(name) {
    this.name = name; this.dead = false;
    this.cursors = []; this.cap = 99;
  }
  /* v1.1: abort is an internal signal; the returned promise still rejects with ABORT for its awaiter, but is born handled so it never becomes an unhandledrejection */
  var swallow = function (e) { if (e !== ABORT) throw e; };
  var quiet = function (p) { p.catch(swallow); return p; };
  Scene.prototype.wait = function (ms) {
    var S = this; if (S.dead) return quiet(Promise.reject(ABORT));
    return quiet(new Promise(function (res, rej) { timers.push({ S: S, t: clock + ms, res: res, rej: rej }); }));
  };
  Scene.prototype.tween = function (ms, fn, ease) {
    var S = this; if (S.dead) return quiet(Promise.reject(ABORT));
    return quiet(new Promise(function (res, rej) { tweens.push({ S: S, t0: clock, dur: Math.max(1, ms), fn: fn, ease: ease || eInOut, res: res, rej: rej }); }));
  };
  Scene.prototype.until = function (fn, ms) {
    var S = this; if (S.dead) return quiet(Promise.reject(ABORT));
    return quiet(new Promise(function (res, rej) { polls.push({ S: S, fn: fn, res: res, rej: rej, exp: ms ? clock + ms : 0 }); }));
  };
  Scene.prototype.onFrame = function (fn) { var h = { S: this, fn: fn }; frameHooks.push(h); return function () { var i = frameHooks.indexOf(h); if (i >= 0) frameHooks.splice(i, 1); }; };
  Scene.prototype.abort = function () {
    var S = this; S.dead = true;
    [timers, tweens, polls].forEach(function (list) {
      for (var i = list.length - 1; i >= 0; i--) if (list[i].S === S) { list[i].rej(ABORT); list.splice(i, 1); }
    });
    frameHooks = frameHooks.filter(function (h) { return h.S !== S; });
    S.cursors.forEach(function (c) { c.dispose(); });
  };
  Scene.prototype.cursor = function (label, o) { var c = new Cursor(this, label, o || {}); this.cursors.push(c); return c; };

  /* ============================================================
     cursor: ponteiro + pilula; movimento em arco com antecipacao, ease in-out e overshoot
     ============================================================ */
  var DIRS = [{ x: 1, y: 1 }, { x: -1, y: 1 }, { x: 1, y: -1 }, { x: -1, y: -1 }, { x: 0, y: 1 }, { x: 0, y: -1 }, { x: 1, y: 0 }, { x: -1, y: 0 }];
  var cursorSeq = 0;
  function Cursor(S, label, o) {
    this.S = S; this.label = label; this.lead = !!o.lead; this.order = cursorSeq++;
    this.x = -999; this.y = -999; this.ox = 0; this.oy = 0; this.on = false; this.arcSign = this.order % 2 ? 1 : -1;
    this.follow = null; this.hooks = []; this.avoid = null; this.own = null; this.awayFrom = null; this.keep = null; this.seat = false; this.tracer = !!o.tracer; this.cpUntil = 0; this.fdUntil = 0; this.cp = false; this.fd = false;
    this.lx = 14; this.ly = 16; this.lw = 0; this.lh = 0; this.labKey = ''; this.labInit = false; this.press = 0;
    var el = this.el = mk('div', 'ag-cur' + (this.lead ? ' lead' : ''), layer);
    el.setAttribute('data-tone', String(o.tone || 0));
    el.innerHTML = '<svg class="ag-ptr" viewBox="0 0 13 19" aria-hidden="true"><path d="M1 1 L1 15.2 L4.6 12 L7.1 17.8 L9.5 16.8 L7 11.2 L11.6 11.2 Z"/></svg>';
    this.ptr = el.firstChild;
    this.lab = mk('span', 'ag-lab', el); this.lab.textContent = '[' + label + ']';
    cursors.push(this);
  }
  Cursor.prototype.place = function (p) { this.x = p.x; this.y = p.y; this.ox = 0; this.oy = 0; this.follow = null; };
  Cursor.prototype.show = function () { this.on = true; this.el.classList.add('on'); };
  Cursor.prototype.hide = function () { this.on = false; this.el.classList.remove('on'); this.keep = null; this.hooks = []; this.avoid = null; this.own = null; this.awayFrom = null; this.follow = null; };
  Cursor.prototype.dispose = function () { this.hide(); if (this.seat) { this.seat = false; seatsUsed = Math.max(0, seatsUsed - 1); } var i = cursors.indexOf(this); if (i >= 0) cursors.splice(i, 1); var e = this.el; setTimeout(function () { if (e.parentNode) e.parentNode.removeChild(e); }, 250); };
  Cursor.prototype.tip = function () { return { x: this.x + this.ox, y: this.y + this.oy }; };

  /* move(alvo|fn, {dur, arc, over, antic, ease, free}): bezier curva, recuo antes de partir, in-out, overshoot ao chegar */
  Cursor.prototype.move = async function (target, o) {
    o = o || {};
    var S = this.S, self = this, tf = typeof target === 'function' ? target : function () { return target; };
    this.follow = null; this.show();
    var p1 = tf(), p0 = { x: this.x, y: this.y };
    var d0 = dist(p0, p1) || 1, ux = (p1.x - p0.x) / d0, uy = (p1.y - p0.y) / d0;
    if (o.antic !== false && d0 > 40) {
      var rx = p0.x - ux * TM.anticPx, ry = p0.y - uy * TM.anticPx;
      await S.tween(TM.anticMs, function (u) { self.x = lerp(p0.x, rx, u); self.y = lerp(p0.y, ry, u); }, eOut);
    }
    var a = { x: this.x, y: this.y }, over = o.over || 0;
    var dur = o.dur || clamp(TM.moveBase + d0 * TM.movePerPx, TM.moveMin, TM.moveMax);
    this.arcSign = -this.arcSign;
    var bow = clamp((o.arc == null ? TM.arcFrac : o.arc) * d0, Math.min(10, d0 * 0.25), TM.arcMax) * this.arcSign;
    if (o.up) bow = Math.abs(bow) * (ux > 0 ? -1 : 1); /* arco sempre para cima (afasta de quem digita abaixo) */
    await S.tween(dur, function (u) {
      var e = tf(), ex = e.x + ux * over, ey = e.y + uy * over;
      var dx = ex - a.x, dy = ey - a.y, dd = Math.hypot(dx, dy) || 1, nx = -dy / dd * bow, ny = dx / dd * bow;
      var c1x = a.x + dx * 0.28 + nx, c1y = a.y + dy * 0.28 + ny, c2x = ex - dx * 0.28 + nx, c2y = ey - dy * 0.28 + ny, v = 1 - u;
      self.x = v * v * v * a.x + 3 * v * v * u * c1x + 3 * v * u * u * c2x + u * u * u * ex;
      self.y = v * v * v * a.y + 3 * v * v * u * c1y + 3 * v * u * u * c2y + u * u * u * ey;
    }, o.ease || eInOut);
    if (over) await S.tween(TM.settleMs, function (u) { var e = tf(); self.x = e.x + ux * over * (1 - u); self.y = e.y + uy * over * (1 - u); }, eOut);
    if (!o.free) this.follow = tf;
  };
  /* sai do quadro pela borda mais proxima (ou pela dada) */
  Cursor.prototype.exit = async function (edge) {
    this.ph = 'exit';
    var W = vw(), H = vh(), t = this.tip(), c = [
      { e: 'left', p: { x: -70, y: clamp(t.y, 20, H - 20) }, d: t.x }, { e: 'right', p: { x: W + 70, y: clamp(t.y, 20, H - 20) }, d: W - t.x },
      { e: 'top', p: { x: clamp(t.x, 20, W - 20), y: -70 }, d: t.y }, { e: 'bottom', p: { x: clamp(t.x, 20, W - 20), y: H + 70 }, d: H - t.y }];
    var pick = c.filter(function (k) { return k.e === edge; })[0] || c.sort(function (a, b) { return a.d - b.d; })[0];
    this.hooks = []; this.keep = null; this.avoid = null; this.own = null;
    await this.move(pick.p, { dur: clamp(TM.exitMin + pick.d * 0.3, TM.exitMin, TM.exitMax), arc: 0.22, free: true });
    this.hide();
  };

  /* ---- rotulo: longe do alvo, fora de cima do que esta sendo mexido, preso dentro da viewport ---- */
  function placeLabel(c, dtMs) {
    if (!c.lw) {
      c.lab.classList.remove('cp'); c.lw = c.lab.offsetWidth; c.lh = c.lab.offsetHeight; if (!c.lw) return;
      c.lab.classList.add('cp'); c.cw = c.lab.offsetWidth; c.ch = c.lab.offsetHeight; c.lab.classList.remove('cp');
    }
    var t = c.tip(), W = vw(), H = vh(), T0 = Math.max(6, navBand);
    var own = c.own ? c.own() : [], avoid = c.avoid ? c.avoid() : [], away = c.awayFrom ? c.awayFrom() : null;
    var pref = away ? Math.atan2(t.y - away.y, t.x - away.x) : Math.PI * 0.3;
    var others = cursors.filter(function (o) { return o !== c && o.on && o.lw; }).map(function (o) { var q2 = o.tip(); return { x: q2.x + o.lx, y: q2.y + o.ly, w: o.cp ? o.cw : o.lw, h: o.cp ? o.ch : o.lh }; });
    var ptr = { x: t.x - 2, y: t.y - 2, w: 15, h: 21 };
    /* busca de 8 direcoes x 5 raios para um rotulo de tamanho w x h; devolve a melhor vaga e quanto ela cobre de no alheio */
    function search(w, h) {
      var best = null, area = w * h;
      DIRS.forEach(function (d, i) {
        [1, 1.8, 2.8, 4.2, 6].forEach(function (k) {
          var ox = d.x > 0 ? 14 : d.x < 0 ? -14 - w : -w / 2, oy = d.y > 0 ? (d.x ? 15 : 22) : d.y < 0 ? -11 - h : -h / 2;
          ox += d.x * (k - 1) * 13; oy += d.y * (k - 1) * 13;
          var r = { x: clamp(t.x + ox, 6, Math.max(6, W - 6 - w)), y: clamp(t.y + oy, T0, Math.max(T0, H - 6 - h)), w: w, h: h }, s = 0, oo = 0;
          own.forEach(function (a) { s += overlap(r, a) / area * 4000; });
          avoid.forEach(function (a) { var f = overlap(r, a) / area; oo += f; s += f * 1600; });
          others.forEach(function (o) { s += overlap(r, o) / area * 300; });
          s += overlap(r, ptr) / area * 400;
          var ow = Math.max(0, 6 - (t.x + ox)) + Math.max(0, t.x + ox + w - (W - 6)), oh = Math.max(0, T0 - (t.y + oy)) + Math.max(0, t.y + oy + h - (H - 6));
          s += (ow / w + oh / h) * 500;
          var ang = Math.atan2(d.y || 0.0001, d.x || 0.0001), da = Math.abs(Math.atan2(Math.sin(ang - pref), Math.cos(ang - pref)));
          s += da / Math.PI * 24 + (k - 1) * 6 + (i >= 4 ? 4 : 0);
          if (c.labKey === i + ':' + k) s -= 18;
          if (!best || s < best.s) best = { s: s, ox: ox, oy: oy, key: i + ':' + k, oo: Math.min(1, oo) };
        });
      });
      return best;
    }
    /* sem vaga livre longe dos nos alheios: pilula menor; se ainda cobre, esmaece a 35 % enquanto cobrir */
    var b = search(c.lw, c.lh), wantCp = false, wantFd = false, w = c.lw, h = c.lh;
    if (b.oo > 0.06) {
      var b2 = search(c.cw, c.ch); wantCp = true;
      if (b2.s <= b.s + 5) { b = b2; w = c.cw; h = c.ch; }
      if (b2.oo > 0.02) wantFd = true;
    }
    if (wantCp) c.cpUntil = clock + 260; if (wantFd) c.fdUntil = clock + 260;
    var cp = clock < c.cpUntil, fd = clock < c.fdUntil;
    if (cp !== c.cp) { c.cp = cp; c.lab.classList.toggle('cp', cp); }
    if (fd !== c.fd) { c.fd = fd; c.lab.classList.toggle('fd', fd); }
    if (cp && w !== c.cw) { w = c.cw; h = c.ch; b = search(w, h); } else if (!cp && w !== c.lw) { w = c.lw; h = c.lh; b = search(w, h); }
    c.labKey = b.key;
    var tx = clamp(t.x + b.ox, 6, Math.max(6, W - 6 - w)) - t.x, ty = clamp(t.y + b.oy, T0, Math.max(T0, H - 6 - h)) - t.y;
    if (!c.labInit) { c.lx = tx; c.ly = ty; c.labInit = true; }
    var k2 = 1 - Math.exp(-dtMs / 70);
    c.lx += (tx - c.lx) * k2; c.ly += (ty - c.ly) * k2;
    /* o suavizado nunca deixa o rotulo vazar da borda (cursor saindo rapido) */
    c.lx = clamp(t.x + c.lx, 6, Math.max(6, W - 6 - w)) - t.x; c.ly = clamp(t.y + c.ly, T0, Math.max(T0, H - 6 - h)) - t.y;
  }

  /* ---- separacao minima entre pontas (rede de seguranca; o roteiro ja evita) ---- */
  var sepOf = function (a, b) { if (a.S !== b.S) return SEP_CARD + 4; return a.tracer !== b.tracer ? SEP_TRACE : SEP_PX; };
  function separate() {
    var act = cursors.filter(function (c) { return c.on; });
    var W = vw(), H = vh(), M = 40;
    var near = act.filter(function (c) { return c.x > -M && c.x < W + M && c.y > -M && c.y < H + M; });
    near.forEach(function (c) { c.wx = 0; c.wy = 0; });
    /* quem e empurrado: primeiro quem esta saindo ou indo buscar peca (nada preso a ele); nunca quem arrasta ou traca */
    var rank = function (c) { if (c.ph === 'exit' || c.ph === 'toStart') return 3000 + c.order; return (c.hooks.length || /trace|hold/.test(c.ph || '') ? 0 : 1000) + c.order; };
    for (var it = 0; it < 3; it++) {
      for (var i = 0; i < near.length; i++) for (var j = i + 1; j < near.length; j++) {
        var a = near[i], b = near[j]; if (rank(a) > rank(b)) { var tmp = a; a = b; b = tmp; }
        var ax = a.x + a.wx, ay = a.y + a.wy, bx = b.x + b.wx, by = b.y + b.wy, d = Math.hypot(bx - ax, by - ay), thr = sepOf(a, b);
        if (d < thr) {
          var ux = d > 0.01 ? (bx - ax) / d : 1, uy = d > 0.01 ? (by - ay) / d : 0, need = thr - d;
          b.wx += ux * need; b.wy += uy * need;
          if (need > 25 && it === 0) (A.pairLog = A.pairLog || []).push([Math.round(clock), a.label, Math.round(ax), Math.round(ay), b.label, Math.round(bx), Math.round(by), Math.round(need), A.scene, a.ph, b.ph]);
        }
      }
    }
    act.forEach(function (c) {
      var wx = c.wx || 0, wy = c.wy || 0;
      if (near.indexOf(c) < 0) { wx = 0; wy = 0; }
      if (Math.hypot(wx, wy) > 25) (A.pushLog = A.pushLog || []).push([Math.round(clock), c.label, Math.round(Math.hypot(wx, wy)), A.scene]);
      A.maxPush = Math.max(A.maxPush || 0, Math.hypot(wx, wy)); c.ox = wx; c.oy = wy; /* o empurrao cresce e some de forma continua com a distancia: sem suavizar para nunca ficar < minimo */
    });
  }

  function inView(c) { var t = c.tip(); return t.x >= 0 && t.x <= vw() && t.y >= 0 && t.y <= vh(); }
  function labels() { return cursors.filter(function (c) { return c.on && inView(c); }).map(function (c) { var r = c.lab.getBoundingClientRect(), t = c.tip(); return { label: c.label, x: r.left, y: r.top, w: r.width, h: r.height, tx: t.x, ty: t.y }; }); }
  function tips() { return cursors.filter(function (c) { return c.on && inView(c); }).map(function (c) { var t = c.tip(); return { label: c.label, x: t.x, y: t.y }; }); }

  /* ============================================================
     laco principal (rAF)
     ============================================================ */
  function frame(dt) {
    clock += dt;
    var i, it;
    for (i = timers.length - 1; i >= 0; i--) if (timers[i].t <= clock) { it = timers[i]; timers.splice(i, 1); it.res(); }
    for (i = polls.length - 1; i >= 0; i--) { it = polls[i]; var ok; try { ok = it.fn(); } catch (e) { ok = true; } if (ok) { polls.splice(i, 1); it.res(ok); } else if (it.exp && clock >= it.exp) { polls.splice(i, 1); it.res(false); } }
    var tw = tweens.slice();
    tw.forEach(function (t) {
      var u = (clock - t.t0) / t.dur;
      if (u >= 1) { t.fn(1); var k = tweens.indexOf(t); if (k >= 0) tweens.splice(k, 1); t.res(); } else t.fn(t.ease(Math.max(0, u)));
    });
    cursors.forEach(function (c) { if (c.follow && c.on) { var p = c.follow(); if (p) { c.x = p.x; c.y = p.y; } } });
    cursors.forEach(function (c) { if (c.on) c.hooks.forEach(function (h) { h(); }); });
    frameHooks.slice().forEach(function (h) { h.fn(); });
    separate(); updNavBand();
    var vis = 0, hardCap = isMob() ? 2 : 99, shown = 0;
    cursors.slice().sort(function (a, b) { return a.order - b.order; }).forEach(function (c) { c.capHide = false; if (c.on && inView(c)) { if (++shown > hardCap) c.capHide = true; } });
    cursors.forEach(function (c) {
      if (!c.on) return;
      placeLabel(c, Math.max(8, dt));
      var t = c.tip();
      c.el.style.transform = 'translate3d(' + t.x.toFixed(2) + 'px,' + t.y.toFixed(2) + 'px,0)';
      c.lab.style.transform = 'translate(' + c.lx.toFixed(1) + 'px,' + c.ly.toFixed(1) + 'px)';
      c.ptr.style.transform = c.press > 0 ? 'scale(' + (1 - 0.14 * c.press).toFixed(3) + ')' : '';
      var iv = inView(c) && !c.capHide; if (iv) vis++;
      var navHit = false; if (navBand > 0) { var pr = c.ptr.getBoundingClientRect(); navHit = pr.bottom > navTop && pr.top < navBand - 8; } /* v1.1: cursor sob a nav de vidro fica oculto */
      c.el.classList.toggle('navhide', navHit); c.el.classList.toggle('off', c.capHide || !(t.x > 1 && t.x < vw() - 1 && t.y > 1 && t.y < vh() - 1));
    });
    A.active = vis; if (vis > window.__agentsMaxVisible) window.__agentsMaxVisible = vis;
    pump();
  }
  function tick(now) {
    var real = now - (lastReal || now); lastReal = now;
    if (!A.manual) frame(Math.min(50, real) * SPEED * (isMob() && !running.some(function (r) { return r.kind === 'hero'; }) ? MOB_SCALE : 1));
    requestAnimationFrame(tick);
  }
  /* teste deterministico: window.__agentsManual = true antes de carregar; __agents.advance(ms) anda o relogio virtual */
  A.manual = !!window.__agentsManual;
  A.advance = async function (ms) {
    var n = Math.max(1, Math.round(ms / 16.667));
    for (var i = 0; i < n; i++) { frame(ms / n); for (var j = 0; j < 40; j++) await 0; } /* deixa as continuacoes async rodarem entre quadros */
  };

  /* ---- fila de cenas: hero primeiro; cards da mesma linha em sequencia (o proximo entra quando o atual tem <= TAIL_MS para acabar) ---- */
  var scenes = [], running = [], lastPump = 0;
  function pump() {
    if (clock - lastPump < 80) return; lastPump = clock;
    running.forEach(function (r) { if (r.guard) r.guard(); });
    var go = [];
    scenes.forEach(function (sc) {
      if (sc.started) return;
      if (sc.passed && sc.passed()) { sc.started = true; sc.instant(); A.done[sc.name] = true; return; }
      var v = sc.ready(); if (v !== false) go.push(sc);
    });
    rowFlags();
    if (!go.length) return;
    var hero = go.filter(function (s) { return s.kind === 'hero'; })[0];
    if (hero) { if (!running.length) startScene(hero); return; }
    if (running.some(function (r) { return r.kind === 'hero'; })) return;
    var mobile = isMob();
    /* cards da mesma linha constroem em PARALELO: o grupo comeca quando todos estao prontos (ou o primeiro esperou > 1,5 s) */
    var rows = {}; go.forEach(function (sc) { (rows[sc.row()] = rows[sc.row()] || []).push(sc); });
    Object.keys(rows).sort(function (a, b) { return a - b; }).forEach(function (k) {
      var list = rows[k], mates = scenes.filter(function (s) { return s.kind === 'plate' && s.row() === +k && !s.started; });
      if (list.length < mates.length) { rowWait[k] = rowWait[k] || clock; if (clock - rowWait[k] < 1500 && !running.some(function (r) { return r.kind === 'plate' && r.row() === +k; })) { rows[k].hold = true; } }
      if (rows[k].hold) return;
      list.forEach(function (sc) {
        if (mobile ? running.length >= 1 : running.length >= 2) return;
        startScene(sc);
      });
    });
  }
  /* linhas da grade: cards com o mesmo topo (documento) formam uma linha; celular = uma por card */
  var plateScenes = [], rowWait = {};
  function rowOf(sc) { var t = sc.P.pl.closest('.card').getBoundingClientRect().top + window.scrollY, rowsT = []; plateScenes.forEach(function (o) { var tt = o.P.pl.closest('.card').getBoundingClientRect().top + window.scrollY; if (!rowsT.some(function (x) { return Math.abs(x - tt) < 60; })) rowsT.push(tt); }); rowsT.sort(function (a, b) { return a - b; }); for (var i = 0; i < rowsT.length; i++) if (Math.abs(rowsT[i] - t) < 60) return i + 1; return 1; }
  function rowFlags() {
    var by = {}; plateScenes.forEach(function (sc) { var r = sc.row(); (by[r] = by[r] || []).push(sc); });
    Object.keys(by).forEach(function (r) { A.done['row' + r] = by[r].every(function (sc) { return A.done[sc.name]; }); });
  }
  /* para o gravador: topo da linha (px da viewport), visibilidade e se ja pode comecar */
  A.rowReady = function (i) {
    var l = plateScenes.filter(function (sc) { return sc.row() === i; }); if (!l.length) return null;
    return { row: i, top: Math.min.apply(null, l.map(function (sc) { return sc.P.pl.closest('.card').getBoundingClientRect().top; })), ok: l.every(function (sc) { return sc.ready() !== false; }), started: l.every(function (sc) { return sc.started; }), done: !!A.done['row' + i] };
  };
  function startScene(sc) {
    sc.started = true; running.push(sc);
    var S = new Scene(sc.name); sc.S = S; A.scene = sc.name; sc.t0 = clock;
    sc.run(S).catch(function (e) { if (e !== ABORT) console.error('[agents] ' + sc.name, e); S.abort(); sc.instant(); }).then(function () {
      S.abort(); var i = running.indexOf(sc); if (i >= 0) running.splice(i, 1);
      A.scene = running.length ? running[running.length - 1].name : null; A.done[sc.name] = true; sc.ms = clock - sc.t0; (A.durations = A.durations || {})[sc.name] = Math.round(sc.ms);
    });
  }
  function acquire(c) {
    if (c.seat) return true; if (seatsUsed >= seatsMax()) return false;
    var mine = cursors.filter(function (o) { return o.seat && o.S === c.S; }).length; if (mine >= c.S.cap) return false;
    seatsUsed++; c.seat = true; return true;
  }
  function release(c) { if (c.seat) { c.seat = false; seatsUsed = Math.max(0, seatsUsed - 1); } }

  /* ============================================================
     CENA 1 · HERO
     [layout] caixa tracejada -> blueprint + alcas + tag W x H; estica a alca do canto
     [agent 01] (lider) arrasta a nav de vidro de fora do quadro
     [copy] digita o nome (spans .ch, subida atual)   [agent 02] guia central + cota de medida
     ============================================================ */
  function heroScene() {
    var hero = $('#hero'), nav = $('.nav');
    return {
      name: 'hero', kind: 'hero',
      ready: function () { return document.readyState === 'complete' && heroReady ? 10 : false; },
      passed: function () { return hero.getBoundingClientRect().bottom < 0; }, /* pagina restaurada la embaixo: sem hero animado */
      instant: function () { heroFinish(true); A.done.hero = true; },
      run: runHero
    };
  }
  var heroReady = false;
  function heroFinish(instant) {
    var nav = $('.nav'); nav.style.removeProperty('translate'); nav.style.removeProperty('opacity'); if (!nav.getAttribute('style')) clearStyle(nav);
    root.classList.add('ag-hero-done');
    var intro = window.__heroIntro; if (intro) { intro.progress(1); intro.kill(); }
    $$('.ghost .ch').forEach(function (c) { gsap.set(c, { yPercent: 0, opacity: 1 }); });
    $$('.ag-bp').forEach(function (b) { b.remove(); });
    if (window.LiquidGlass) LiquidGlass.refresh();
  }

  async function runHero(S) {
    var hero = $('#hero'), nav = $('.nav'), mob = isMob();
    S.cap = isMob() ? 2 : 4;
    var hr = function () { var r = hero.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: Math.min(r.height, vh() - r.top) }; };
    var bp = mk('div', 'ag-bp', hero);
    var box = mk('div', 'ag-box', bp), tag = mk('div', 'ag-tag', bp);
    var hds = []; for (var i = 0; i < 8; i++) hds.push(mk('div', 'ag-hd', bp));
    var B = { x0: 8, y0: 8, x1: 8, y1: 8 }, boxOn = false;
    function drawBox() {
      var r = hr(); if (!boxOn) return;
      var x = Math.min(B.x0, B.x1), y = Math.min(B.y0, B.y1), w = Math.abs(B.x1 - B.x0), h = Math.abs(B.y1 - B.y0);
      box.style.cssText = 'left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px;width:' + w.toFixed(1) + 'px;height:' + h.toFixed(1) + 'px';
      var P = [[x, y], [x + w / 2, y], [x + w, y], [x + w, y + h / 2], [x + w, y + h], [x + w / 2, y + h], [x, y + h], [x, y + h / 2]];
      hds.forEach(function (d, k) { d.style.left = P[k][0].toFixed(1) + 'px'; d.style.top = P[k][1].toFixed(1) + 'px'; });
      tag.textContent = 'W ' + Math.round(w + 16) + ' x H ' + Math.round(h + 16);
      tag.style.left = (x + 14).toFixed(1) + 'px'; tag.style.top = (y + h - 30).toFixed(1) + 'px';
    }
    S.onFrame(drawBox);
    var navOff = { x: 0, y: -170 };
    function setNav() { nav.style.translate = navOff.x.toFixed(1) + 'px ' + navOff.y.toFixed(1) + 'px'; nav.style.opacity = 1; }
    setNav();
    var navFinal = function () { var r = nav.getBoundingClientRect(); return { x: r.left - navOff.x, y: r.top - navOff.y, w: r.width, h: r.height }; };
    var lns = $$('.ghost .ln');
    var ink = function (ln) { var r = ln.getBoundingClientRect(); return { x: r.left, y: r.top + r.height * 0.08, w: r.width, h: r.height * 0.83 }; };
    var stage = { layoutDrawn: false, layoutDone: false, navDone: false, typeStarted: false };

    /* ---------- [layout] ---------- */
    var L = S.cursor('layout', { tone: 0 });
    async function layoutWork() {
      var r0 = hr();
      L.place({ x: -30, y: -24 }); L.show();
      var startP = function () { var r = hr(); return { x: r.x + 8, y: r.y + 8 }; };
      L.awayFrom = function () { var r = hr(); return { x: r.x + (B.x0 + B.x1) / 2, y: r.y + (B.y0 + B.y1) / 2 }; };
      await S.wait(TM.startDelay * 0.4);
      await L.move(startP, { dur: 520 });
      await S.wait(rr(TM.pauseMin, TM.pauseMax));
      var tgtSel = function () { var r = hr(); return { x: r.x + r.w * (mob ? 0.55 : 0.5), y: r.y + r.h * (mob ? 0.4 : 0.55) }; };
      B.x0 = 8; B.y0 = 8; boxOn = true; tag.classList.add('in');
      L.hooks = [function () { var r = hr(); B.x1 = L.x - r.x; B.y1 = L.y - r.y; }];
      await L.move(tgtSel, { dur: 880, arc: 0.12, over: 0 });
      await S.wait(rr(TM.pauseMin, TM.pauseMax));
      /* solta: vira blueprint, alcas entram em cascata */
      box.classList.add('bp'); stage.layoutDrawn = true;
      await S.tween(hds.length * 30, function (u) { var n = Math.round(u * hds.length); hds.forEach(function (d, k) { if (k < n) d.classList.add('in'); }); }, function (v) { return v; });
      await S.wait(60);
      /* pega a alca do canto e estica */
      var finalCorner = function () { var r = hr(); return { x: r.x + r.w - 8, y: r.y + r.h - 8 }; };
      await L.move(finalCorner, { dur: TM.dragMin, over: TM.overPx });
      await S.wait(rr(TM.pauseMin, TM.pauseMax));
      L.hooks = [];
      stage.layoutDone = true;
      await L.exit('right');
      release(L);
    }

    /* ---------- [agent 01] nav de vidro ---------- */
    var A1 = S.cursor('agent 01', { lead: true });
    async function navWork() {
      await S.until(function () { return stage.layoutDrawn && acquire(A1); });
      var grip = function () { var f = navFinal(); return { x: f.x + f.w * (mob ? 0.3 : 0.32), y: f.y + f.h * 0.5 }; };
      var g = grip();
      A1.place({ x: g.x - (mob ? 90 : 220), y: -50 }); A1.show();
      A1.own = function () { var r = rectOf(nav); return [{ x: r.x - 4, y: r.y - 4, w: r.w + 8, h: r.h + 8 }]; };
      A1.awayFrom = function () { var f = navFinal(); return { x: f.x + f.w / 2 + navOff.x, y: f.y + f.h / 2 + navOff.y }; };
      A1.hooks = [function () { var gg = grip(); navOff.x = A1.x - gg.x; navOff.y = A1.y - gg.y; setNav(); }];
      await S.wait(50);
      await A1.move(grip, { dur: 1050, over: TM.overPx, arc: 0.1 });
      await S.wait(rr(TM.pauseMin, TM.pauseMax));
      A1.hooks = []; navOff.x = 0; navOff.y = 0; setNav();
      /* snap: o acento vira o gesto de soltar */
      stage.navDone = true;
      await S.wait(60);
      await A1.exit('top');
      release(A1);
    }

    /* ---------- [copy] digita o nome ---------- */
    var C = S.cursor('copy', { tone: 3 });
    var caret = mk('div', 'ag-caret', layer);
    /* subida atual das letras (yPercent 34 -> 0, power3.out), movida pelo relogio virtual */
    function rise(ch) { S.tween(TM.charRise, function (u) { gsap.set(ch, { yPercent: 34 * (1 - u), opacity: Math.min(1, u * 1.6) }); }, eOut).catch(swallow); }
    var caretState = { ln: null, ci: -1, vis: false };
    async function copyWork() {
      await S.until(function () { return stage.layoutDrawn && acquire(C); });
      await S.wait(mob ? 120 : 140);
      C.hooks = [function () {
        var cs = caretState; if (!cs.ln || !cs.vis) { caret.style.opacity = 0; return; }
        var k = ink(cs.ln), chs = $$('.ch', cs.ln), r = cs.ci < 0 ? chs[0].getBoundingClientRect() : chs[cs.ci].getBoundingClientRect();
        var x = cs.ci < 0 ? r.left - 4 : r.right + 2;
        caret.style.cssText = 'left:' + x.toFixed(1) + 'px;top:' + (k.y + 4).toFixed(1) + 'px;height:' + (k.h - 8).toFixed(1) + 'px;opacity:1';
      }];
      for (var li = 0; li < lns.length; li++) {
        var ln = lns[li], chs = $$('.ch', ln);
        var tipAt = function (ln_, chs_, ci) {
          return function () { var k = ink(ln_), r = ci < 0 ? chs_[0].getBoundingClientRect() : chs_[ci].getBoundingClientRect(); return { x: (ci < 0 ? r.left - 4 : r.right + 2) + 7, y: k.y + 9 }; };
        };
        C.own = function () { return lns.map(function (l) { var k = ink(l); return { x: -50, y: k.y, w: vw() + 100, h: k.h }; }); };
        C.awayFrom = (function (ln_) { return function () { var k = ink(ln_); return { x: k.x + k.w / 2, y: k.y + k.h * 1.2 }; }; })(ln);
        caretState.ln = ln; caretState.ci = -1; caretState.vis = true;
        if (li === 0) { C.place({ x: -40, y: ink(ln).y + 30 }); }
        await C.move(tipAt(ln, chs, -1), { dur: li === 0 ? 560 : 420, over: 0, arc: 0.18 });
        caret.classList.add('blink');
        await S.wait(130);
        caret.classList.remove('blink');
        stage.typeStarted = true;
        for (var ci = 0; ci < chs.length; ci++) {
          caretState.ci = ci;
          rise(chs[ci]);
          var step = TM.charMs + rr(-TM.charJit, TM.charJit);
          await C.move(tipAt(ln, chs, ci), { dur: step, antic: false, arc: 0.1, ease: eOut });
          await S.wait(step * 0.25);
        }
        caret.classList.add('blink');
        await S.wait(TM.lineGap);
        caret.classList.remove('blink');
      }
      caretState.vis = false; caret.style.opacity = 0;
      await S.wait(90);
      await C.exit('left');
      release(C);
    }

    /* ---------- [agent 02] guias e cotas (so desktop) ---------- */
    var A2 = mob ? null : S.cursor('agent 02', { tone: 1 });
    var gv = mk('div', 'ag-gv', bp), gvTag = mk('div', 'ag-tag', bp), dim = mk('div', 'ag-dim', bp), dimTag = mk('div', 'ag-tag', bp);
    async function guideWork() {
      if (!A2) return;
      await S.until(function () { return stage.layoutDrawn && acquire(A2); });
      await S.wait(260);
      var heroX = function () { return hr().x; };
      var yTag = navFinal().y + navFinal().h + 30; /* faixa de cima: >200 px da ponta do [copy] (topo das letras) */
      A2.place({ x: vw() + 60, y: yTag }); A2.show();
      var tagRects = function () { return [rectOf(gvTag), rectOf(dimTag)]; };
      A2.own = tagRects;
      A2.awayFrom = function () { return { x: A2.x - 20, y: A2.y + 60 }; };
      gv.classList.add('in'); gvTag.classList.add('in');
      var drawGv = function () {
        var x = A2.x - heroX();
        gv.style.left = x.toFixed(1) + 'px'; gvTag.style.left = (x + 9).toFixed(1) + 'px'; gvTag.style.top = (yTag + 16).toFixed(1) + 'px';
        gvTag.textContent = 'x ' + Math.round(x);
      };
      A2.hooks = [drawGv];
      await S.wait(250);
      await A2.move(function () { var r = hr(); return { x: r.x + r.w * 0.78, y: yTag }; }, { dur: 1000, over: TM.overPx, arc: 0.08, up: true });
      await S.wait(rr(TM.pauseMin, TM.pauseMax));
      A2.hooks = [];
      /* a cota: distancia entre a nav e o topo das letras, arrastada da direita */
      var nf = navFinal(), k1 = ink(lns[0]);
      var y1 = nf.y + nf.h + 14, y2 = k1.y - 14, yMid = (y1 + y2) / 2;
      dim.style.top = y1.toFixed(1) + 'px'; dim.style.height = (y2 - y1).toFixed(1) + 'px';
      var drawDim = function () {
        var x = A2.x - heroX(); dim.style.left = x.toFixed(1) + 'px'; dimTag.style.left = (x + 10).toFixed(1) + 'px'; dimTag.style.top = (yMid - 10).toFixed(1) + 'px';
        dimTag.textContent = String(Math.round(k1.y - (nf.y + nf.h)));
      };
      await A2.move({ x: vw() + 60, y: y1 }, { dur: 380, arc: 0.2, free: true, up: true });
      dim.classList.add('in'); dimTag.classList.add('in');
      A2.hooks = [drawDim];
      await A2.move(function () { return { x: hr().x + hr().w - 120, y: y1 }; }, { dur: 820, over: TM.overPx, arc: 0.1 });
      await S.wait(rr(TM.pauseMin, TM.pauseMax));
      A2.hooks = [];
      await A2.exit('right');
      release(A2);
    }

    await S.wait(TM.startDelay);
    acquire(L);
    await Promise.all([layoutWork(), navWork(), copyWork(), guideWork()].map(function (p) { return p.catch(swallow); }));
    /* fecha: blueprint, alcas e tags somem; hero fica como hoje */
    caret.remove();
    bp.classList.add('out');
    await S.wait(TM.heroFade);
    heroFinish(false);
    A.done.hero = true;
  }

  /* ============================================================
     ferramentas de despacho (cards e toolkit): reservas de pontos, tarefas, cursor "guiado" que cede a vez
     ============================================================ */
  var reserved = function (o) { var th = (o.keep || []).slice(); if (o.on) th.push(o.tip()); return th; };
  function compatible(pts, cur) {
    return cursors.every(function (o) {
      if (o === cur) return true;
      var thr = (o.S !== cur.S ? SEP_CARD : o.tracer !== cur.tracer ? SEP_TRACE : SEP_PX) + 6, th = reserved(o);
      return th.every(function (q) { return pts.every(function (p) { return dist(p, q) >= thr; }); });
    });
  }
  /* pega a proxima tarefa de arraste compativel (janela na ordem de fluxo; a raia so desempata) */
  function pickTask(S, list, cur, lanes) {
    if (list.gate && !list.gate()) return null;
    var cand = list.filter(function (t) { return !t.taken && (!t.deps || t.deps.every(function (d) { return d.done; })); });
    if (!cand.length) return null;
    if (!cur.seat && (seatsUsed >= seatsMax() || cursors.filter(function (o) { return o.seat && o.S === S; }).length >= S.cap)) return null;
    if (!list.planned) cand = cand.slice(0, 7);
    if (lanes) { var pref = cand.filter(function (t) { return lanes.indexOf(t.lane) >= 0; }); cand = pref.concat(cand.filter(function (t) { return pref.indexOf(t) < 0; })); }
    for (var i = 0; i < cand.length; i++) {
      if (compatible(cand[i].points(), cur)) { acquire(cur); cand[i].taken = true; cur.keep = cand[i].points(); return cand[i]; }
    }
    return null;
  }
  /* trabalhador de arraste: pega uma peca, voa da raia, solta; sem peca compativel sai e espera */
  async function dragWorker(S, cur, ctx, lanes) {
    var pending = function () { return ctx.list.some(function (x) { return !x.taken; }); };
    while (true) {
      var t = pickTask(S, ctx.list, cur, lanes);
      if (!t) {
        if (!pending()) break;
        if (cur.on) { cur.ph = 'idle'; await cur.exit(lanes && lanes[0]); release(cur); }
        t = await S.until(function () { if (!pending()) return true; return pickTask(S, ctx.list, cur, lanes); });
        if (t === true) break;
      } else if (cur.on) {
        cur.ph = 'toStart'; var st = ctx.startOf(t);
        await cur.move(st, { dur: clamp(240 + dist(cur.tip(), st) * 0.42, 340, 640), arc: 0.25, free: true });
      }
      await ctx.perform(cur, t); cur.keep = null;
    }
    if (cur.on) await cur.exit(lanes && lanes[0]);
    release(cur);
  }
  /* spline de Catmull-Rom por comprimento de corda: uma unica curva atraves dos pontos */
  function Spline(P) {
    var cum = [0], n = P.length;
    for (var i = 1; i < n; i++) cum.push(cum[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y));
    return {
      cum: cum, len: cum[n - 1],
      at: function (s) {
        s = clamp(s, 0, cum[n - 1]); var i = 1; while (i < n - 1 && cum[i] < s) i++;
        var a = P[Math.max(i - 2, 0)], b = P[i - 1], c = P[i], d = P[Math.min(i + 1, n - 1)], seg = (cum[i] - cum[i - 1]) || 1, t = (s - cum[i - 1]) / seg, t2 = t * t, t3 = t2 * t;
        var f = function (k) { return 0.5 * ((2 * b[k]) + (-a[k] + c[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * t3); };
        return n === 1 ? { x: P[0].x, y: P[0].y } : { x: f('x'), y: f('y') };
      }
    };
  }
  /* movimento guiado (cursor que traca): velocidade com rampa, cede a vez quando chegaria perto demais de outro */
  function guided(S, cur, o) {
    var last = clock, blockedFor = 0, s = 0, done = false; o.blk = 0;
    return S.until(function () {
      var dt = clock - last; last = clock; if (dt <= 0) return false;
      var model = o.model(), total = model.len, rem = total - s;
      var ramp = Math.min(clamp(0.3 + 0.7 * s / 110, 0.3, 1), clamp(0.22 + 0.78 * rem / 90, 0.22, 1));
      var ds = Math.min(rem, o.speed * ramp * dt), np = model.at(s + ds);
      var who = null;
      var blocked = ds > 0.01 && blockedFor < 1500 && cursors.some(function (q) {
        if (q === cur) return false; var thr = (q.S !== cur.S ? SEP_CARD : q.tracer !== cur.tracer ? SEP_TRACE : SEP_PX) + 3;
        var hit = reserved(q).some(function (r) { var dn = dist(np, r); return dn < thr && dn < dist(cur.tip(), r) - 0.01; });
        if (hit) who = q.label + '/' + (q.ph || ''); return hit;
      });
      if (blocked) { o.by = o.by || {}; o.by[who] = (o.by[who] || 0) + dt; }
      if (blocked) { blockedFor += dt; o.blk += dt; cur.keep = [model.at(s + 90)]; return false; }
      blockedFor = Math.max(0, blockedFor - dt * 0.5); s += ds; o.s = s; cur.x = np.x; cur.y = np.y; cur.keep = [model.at(Math.min(model.len, s + 90))];
      if (o.onS) o.onS(s, model);
      if (s >= model.len - 0.01 && !(o.more && o.more())) { done = true; return true; }
      return false;
    });
  }

  /* ============================================================
     CENA 2 · PROJECTS: constroi cada .dplate a partir do DOM do SVG
     ============================================================ */
  var NUM = /-?\d+(?:\.\d+)?/g;
  var edgePts = function (d) { var n = d.match(NUM).map(parseFloat), p = []; for (var i = 0; i + 1 < n.length; i += 2) p.push({ x: n[i], y: n[i + 1] }); return p; };
  function polyAt(pts, cum, f) {
    var L = cum[cum.length - 1], s = clamp(f, 0, 1) * L, i = 1;
    while (i < cum.length - 1 && cum[i] < s) i++;
    var a = pts[i - 1], b = pts[i], seg = (cum[i] - cum[i - 1]) || 1, t = (s - cum[i - 1]) / seg;
    return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
  }
  var firstSvg = function (pl) { return $$('.dgm', pl).filter(function (s) { return s.getClientRects().length; })[0] || $('.dgm', pl); };

  /* prepara (uma vez, no inicio): so o diagrama espera; titulo e chips ficam como publicados */
  function prepPlate(pl) {
    var card = pl.closest('.card');
    var P = { pl: pl, card: card, store: [] };
    $$('.dgm', pl).forEach(function (svg) {
      svg._go = 1; /* diagramas.js nao dispara a montagem publicada: ela e nossa */
      $$('g.fr, line.gl', svg).forEach(function (e) { snap(e, P.store); e.style.opacity = 0; });
    });
    return P;
  }
  /* entrega: estado final identico ao publicado + animacoes calmas (pacotes em loop) */
  function handoff(P) {
    undo(P.store);
    if (P.frameFix) P.frameFix();
    P.card.classList.remove('ag-building'); dropEmptyClass(P.card);
    P.pl.classList.add('ag-done');
    $$('.dgm', P.pl).forEach(function (s) { var ps = s.classList.contains('paused'); s.classList.remove('go', 'paused'); void s.getBoundingClientRect(); s.classList.add('go'); s._go = 1; if (ps && P.pl._vis === false) s.classList.add('paused'); /* ordem 'go paused' como a publicada */ });
  }

  function plateScene(pl) {
    var name = pl.dataset.dg, P = prepPlate(pl);
    var sc = {
      name: name, P: P, kind: 'plate', tailT: 0, row: function () { return rowOf(sc); },
      tailLeft: function () { return sc.tailT ? sc.tailT - clock : Infinity; },
      ready: function () {
        if (!A.done.hero) return false;
        var r = pl.getBoundingClientRect(), H = vh();
        /* a nav de vidro nao cobre o topo do card enquanto constroi; se o leitor parou com o titulo do card sob a nav (celular), vale o topo do diagrama apos 400 ms */
        var nb = Math.max(navBand, isMob() ? 76 : 90), ct = pl.closest('.card').getBoundingClientRect().top;
        if (ct < nb) { if (r.top < nb) { sc._hold = 0; return false; } if (!sc._hold) sc._hold = clock; if (clock - sc._hold < 400) return false; } else sc._hold = 0;
        var vis = (Math.min(r.bottom, H) - Math.max(r.top, 0)) / Math.min(r.height, H * 0.9);
        var op = parseFloat(getComputedStyle(P.card).opacity);
        return vis >= VIS_ENTER && op >= CARD_OPACITY ? vis : false;
      },
      passed: function () { return pl.getBoundingClientRect().bottom < -60; },
      instant: function () { handoff(P); A.done[name] = true; },
      run: function (S) { return runPlate(S, sc); },
      guard: function () {
        var r = pl.getBoundingClientRect();
        if (r.bottom < 40 || r.top > vh() - 40) { if (!sc._off) sc._off = clock; else if (clock - sc._off > 700) { sc.S.abort(); } } else sc._off = 0;
      }
    };
    return sc;
  }

  async function runPlate(S, sc) {
    var P = sc.P, pl = P.pl, card = P.card, name = sc.name, mob = isMob();
    S.cap = 2; /* 2 por card: duas linhas em paralelo = 4 no total; celular: 2 no maximo */
    var lg = function (m) { (A.lg = A.lg || []).push([name, Math.round(clock - sc.t0), m]); };
    card.classList.add('ag-building');
    var svg = firstSvg(pl), store = P.store;
    var sUser = function (x, y) { var m = svg.getScreenCTM(), p = svg.createSVGPoint(); p.x = x; p.y = y; p = p.matrixTransform(m); return { x: p.x, y: p.y }; };
    var uDelta = function (dx, dy) { var m = svg.getScreenCTM(), det = m.a * m.d - m.b * m.c; return { x: (m.d * dx - m.c * dy) / det, y: (-m.b * dx + m.a * dy) / det }; };

    /* ---------- modelo lido do DOM ---------- */
    var nodes = $$('g.dn', svg).map(function (dn, idx) {
      var wrap = dn.parentNode, tr = (wrap.getAttribute('transform') || '').match(NUM) || [0, 0], nb = $('.nb', dn);
      var n = { dn: dn, idx: idx, nd: parseFloat(dn.style.getPropertyValue('--nd')) || 0, taken: false, done: false };
      n.u = { x: +tr[0] + (+nb.getAttribute('x')), y: +tr[1] + (+nb.getAttribute('y')), w: +nb.getAttribute('width'), h: +nb.getAttribute('height') };
      snap(dn, store); return n;
    });
    nodes.sort(function (a, b) { return a.nd - b.nd || a.idx - b.idx; });
    var vb = svg.viewBox.baseVal, hw = vb.width / 2, hh = vb.height / 2;
    nodes.forEach(function (n) {
      var nx = (n.u.x + n.u.w / 2 - vb.width / 2) / hw, ny = (n.u.y + n.u.h / 2 - vb.height / 2) / hh;
      n.lane = Math.abs(nx) >= Math.abs(ny) ? (nx < 0 ? 'left' : 'right') : (ny < 0 ? 'top' : 'bottom');
      n.rect = function () { var a = sUser(n.u.x, n.u.y), b = sUser(n.u.x + n.u.w, n.u.y + n.u.h); return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) }; };
      n.center = function () { return sUser(n.u.x + n.u.w / 2, n.u.y + n.u.h / 2); };
      n.grip = function () { return sUser(n.u.x + n.u.w - 16, n.u.y + 12); };
      n.setOff = function (sx, sy, op) {
        var u = uDelta(sx, sy), R = n.rect(), ar = R.w * R.h || 1, ov = 0, f = 1;
        R.x += sx; R.y += sy; /* a peca em voo some enquanto cobre um no ja encaixado (nunca fica um fantasma tracejado por cima) */
        nodes.forEach(function (m) { if (m.done && m !== n) ov += overlap(R, m.rect()); });
        if (ov > 0) f = 1 - clamp(ov / ar * 3, 0, 1);
        n.dn.style.opacity = ((op == null ? 1 : op) * f).toFixed(3); n.dn.style.transform = 'translate(' + u.x.toFixed(2) + 'px,' + u.y.toFixed(2) + 'px)'; };
    });
    var edges = $$('g.de-g', svg).map(function (g, idx) {
      var path = $('path.de', g), ah = $('path.ah', g), pts = edgePts(path.getAttribute('d')), cum = [0];
      for (var i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
      var e = { g: g, path: path, ah: ah, dot: path.classList.contains('dot'), pts: pts, cum: cum, len: cum[cum.length - 1], ed: parseFloat(g.style.getPropertyValue('--ed')) || 0, idx: idx, taken: false, done: false };
      snap(path, store); snap(ah, store);
      var near = function (p) { var best = null, bd = 1e9; nodes.forEach(function (n) { var dx = Math.max(n.u.x - p.x, 0, p.x - (n.u.x + n.u.w)), dy = Math.max(n.u.y - p.y, 0, p.y - (n.u.y + n.u.h)), d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = n; } }); return bd < 16 ? best : null; };
      e.src = near(pts[0]); e.dst = near(pts[pts.length - 1]);
      e.at = function (f) { var p = polyAt(pts, cum, f); return sUser(p.x, p.y); };
      e.pxLen = function () { var m = svg.getScreenCTM(); return e.len * Math.hypot(m.a, m.b); };
      e.ready = function () { return (!e.src || e.src.done) && (!e.dst || e.dst.done); };
      return e;
    });
    edges.sort(function (a, b) { return a.ed - b.ed || a.idx - b.idx; });
    var frameG = $('g.fr', svg), frame = null;
    if (frameG) {
      var fr = $('rect.dfr', frameG), fx = +fr.getAttribute('x'), fy = +fr.getAttribute('y'), fw = +fr.getAttribute('width'), fh = +fr.getAttribute('height');
      frame = { g: frameG, rect: fr, w: fw, h: fh, u: { x: fx, y: fy, w: fw, h: fh }, taken: false, done: false, wAttr: fr.getAttribute('width'), hAttr: fr.getAttribute('height') };
      P.frameFix = function () { fr.setAttribute('width', frame.wAttr); fr.setAttribute('height', frame.hAttr); };
      snap(fr, store); /* g.fr ja foi guardado em prepPlate */
      fr.setAttribute('width', 0); fr.setAttribute('height', 0);
      $$('.ic,.nk', frameG).forEach(function (e) { snap(e, store); e.style.opacity = 0; });
    }
    var lines = $$('line.gl', svg).map(function (l) { return { el: l, taken: false, done: false }; });
    var placed = function () { return nodes.filter(function (n) { return n.done; }); };

    /* ---------- apoios de cena ---------- */
    function ring(rect) {
      var r = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); r.setAttribute('class', 'ag-ring');
      r.setAttribute('x', rect.x); r.setAttribute('y', rect.y); r.setAttribute('width', rect.w); r.setAttribute('height', rect.h); r.setAttribute('rx', 6);
      svg.appendChild(r);
      return S.tween(TM.pulseMs, function (u) { r.style.transform = 'scale(' + (1 + 0.2 * u).toFixed(3) + ')'; r.style.opacity = (0.95 * (1 - u)).toFixed(3); }, eOut).then(function () { r.remove(); }, function (e) { r.remove(); throw e; });
    }
    var ringNode = function (n) { return ring({ x: n.u.x, y: n.u.y, w: n.u.w, h: n.u.h }); };
    function squeeze(n) {
      n.dn.style.transformBox = 'fill-box'; n.dn.style.transformOrigin = '50% 50%';
      return S.tween(TM.squeezeMs, function (u) { n.dn.style.transform = 'scale(' + (1 - 0.04 * u).toFixed(4) + ')'; }, eOut)
        .then(function () { return S.tween(TM.springMs, function (u) { n.dn.style.transform = 'scale(' + (0.96 + 0.04 * eOutBack(u)).toFixed(4) + ')'; }, function (t) { return t; }); })
        .then(function () { n.dn.style.transform = ''; n.dn.style.removeProperty('transform-box'); n.dn.style.removeProperty('transform-origin'); });
    }

    /* ---------- unidades de arraste (celular: blocos de ate 3 nos consecutivos num so arraste) ---------- */
    var GROUP = mob ? (nodes.length > 8 ? 4 : 3) : (nodes.length >= 9 ? 4 : nodes.length >= 6 ? 3 : 2), items = [];
    for (var gi0 = 0; gi0 < nodes.length; gi0 += GROUP) items.push({ members: nodes.slice(gi0, gi0 + GROUP), taken: false, done: false });
    items.forEach(function (it) {
      it.primary = it.members[0]; it.lane = it.primary.lane;
      var n = it.primary;
      /* a peca nasce logo fora do card (nao do outro lado da tela): arraste curto, volta curta */
      it.start = function () {
        var R = n.rect(), g = n.grip(), CR = rectOf(card), W = vw(), H = vh(), j = it.jit == null ? (it.jit = rr(-30, 30)) : it.jit, gap = 36;
        var off = it.lane === 'left' ? { x: Math.min(-120, CR.x - gap - (R.x + R.w)), y: j } : it.lane === 'right' ? { x: Math.max(120, CR.x + CR.w + gap - R.x), y: j }
          : it.lane === 'top' ? { x: j, y: Math.min(-120, CR.y - gap - (R.y + R.h)) } : { x: j, y: Math.max(120, CR.y + CR.h + gap - R.y) };
        var p = { x: g.x + off.x, y: g.y + off.y };
        return { x: clamp(p.x, -70, W + 70), y: clamp(p.y, -70, H + 70) };
      };
      /* pontos reservados: o encaixe e um ponto do trecho final do voo */
      it.points = function () {
        var g = n.grip(), s = it.start(), dx = s.x - g.x, dy = s.y - g.y, d = Math.hypot(dx, dy) || 1, p = [g];
        if (d > 90) p.push({ x: g.x + dx / d * 90, y: g.y + dy / d * 90 });
        it.members.slice(1).forEach(function (m) { p.push(m.grip()); });
        return p;
      };
    });
    /* plano de ondas: agrupa pecas que cabem juntas (>= 200 px entre pontos reservados), poucas ondas, fluxo primeiro */
    function planWaves(list, cap) {
      var okPair = function (a, b) { var pa = a.points(), pb = b.points(); return pa.every(function (p) { return pb.every(function (q) { return dist(p, q) >= SEP_PX + 8; }); }); };
      var best = null, sd = 5, r = function () { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
      for (var tr = 0; tr < 160; tr++) {
        var order = list.slice(); if (tr) order.sort(function (a, b) { return (list.indexOf(a) + r() * 5) - (list.indexOf(b) + r() * 5); });
        var rem = order.slice(), w = 0, assign = new Map();
        while (rem.length) {
          var cls = [rem[0]];
          for (var i = 1; i < rem.length && cls.length < cap; i++) { var c = rem[i]; if (cls.every(function (x) { return okPair(x, c); })) cls.push(c); }
          cls.forEach(function (c) { assign.set(c, w); rem.splice(rem.indexOf(c), 1); }); w++;
        }
        var itemOf = function (n) { return list.filter(function (t) { return t.members.indexOf(n) >= 0; })[0]; };
        var cost = w * 1000 + list.reduce(function (a, c, k) { return a + assign.get(c) * (k + 1); }, 0);
        if (!best || cost < best.cost) best = { cost: cost, assign: assign, w: w };
      }
      list.forEach(function (c) { c.wave = best.assign.get(c); });
      list.sort(function (a, b) { return a.wave - b.wave || list.indexOf(a) - list.indexOf(b); });
      lg('waves=' + best.w);
    }
    var nDrag = 1; /* um arrastador + o tracador = 2 cursores por card */
    if (nDrag > 1) planWaves(items, nDrag);
    items.planned = nDrag > 1; items.gate = function () { return !frame || frame.done; };
    var dragCtx = { list: items, startOf: function (it) { return it.start(); }, perform: doItem };

    async function doItem(cur, it) {
      var n = it.primary, mem = it.members, start = it.start(); lg(cur.label + ' drag ' + n.idx);
      cur.ph = 'flight'; cur.place(start); cur.show();
      var total = dist(start, n.grip()) || 1;
      var offAll = function (dx, dy) { var op = clamp((1 - dist({ x: cur.x, y: cur.y }, n.grip()) / total) * 7, 0, 1); mem.forEach(function (m) { m.setOff(dx, dy, op); }); };
      offAll(start.x - n.grip().x, start.y - n.grip().y);
      cur.own = function () { var g = n.grip(); return mem.map(function (m) { var r = m.rect(); r.x += cur.x - g.x; r.y += cur.y - g.y; return r; }); };
      cur.avoid = function () { return placed().filter(function (m) { return mem.indexOf(m) < 0; }).map(function (m) { return m.rect(); }); };
      cur.awayFrom = function () { var r = n.rect(), g = n.grip(); return { x: r.x + r.w / 2 + cur.x - g.x, y: r.y + r.h / 2 + cur.y - g.y }; };
      cur.hooks = [function () { var g = n.grip(); offAll(cur.x - g.x, cur.y - g.y); }];
      var short = dist(start, n.grip()) < TM.shortPx;
      await cur.move(n.grip, { dur: (short ? TM.cDragShort : rr(TM.cDragMin, TM.cDragMax)), over: TM.overPx, arc: 0.2 });
      cur.ph = 'hold'; await S.wait(rr(TM.pauseMin, TM.pauseMax));
      cur.hooks = []; cur.own = null;
      mem.forEach(function (m) { m.dn.style.transform = ''; m.dn.style.opacity = 1; m.done = true; });
      it.done = true; lg(cur.label + ' dropped ' + n.idx);
      cur.press = 1; S.wait(130).then(function () { cur.press = 0; }, swallow);
      mem.forEach(function (m, k) { S.wait(k * 70).then(function () { ringNode(m).catch(swallow); squeeze(m).catch(swallow); }, swallow); }); /* cascata */
      await S.wait(50);
    }

    /* ---------- [layout] traca: moldura, depois cadeias de conectores numa so curva, depois a linha guia ---------- */
    var TR = S.cursor('layout', { tone: 0, tracer: true });
    var allEdgesTaken = function () { return edges.every(function (e) { return e.taken; }); };
    var allNodesDone = function () { return nodes.every(function (n) { return n.done; }); };
    function continues(last, e) { return e.src && e.src === last.dst || dist(last.at(1), e.at(0)) < 240; }
    /* ordem de fluxo: o proximo conector e o primeiro ainda nao tracado; so fura a fila se o dono dela demora (> 800 ms) */
    function nextReady(after) {
      var pend = edges.filter(function (e) { return !e.taken; }), head = pend[0];
      if (!head) return null;
      if (after) return head.ready() && continues(after, head) ? head : null;
      if (head.ready()) return head;
      var later = pend.filter(function (e) { return e.ready(); })[0];
      if (!later) return null;
      if (!later._seen) later._seen = clock;
      return clock - later._seen > 800 ? later : null;
    }
    function ctrlPoints(run) {
      var P = [], marks = [];
      run.forEach(function (e, ri) {
        var n = Math.max(2, Math.ceil(e.pxLen() / 45)), a = P.length;
        for (var k = 0; k <= n; k++) P.push(e.at(k / n));
        marks.push({ e: e, a: a, b: P.length - 1 });
        var nx = run[ri + 1]; if (nx && e.dst && e.dst === nx.src) P.push(e.dst.center()); /* passa pelo no entre dois conectores */
      });
      return { P: P, marks: marks };
    }
    async function traceRun(first) {
      var run = [first]; first.taken = true; lg('trace start e' + first.idx);
      var extendRun = function () { var nx = nextReady(run[run.length - 1]); if (nx) { nx.taken = true; run.push(nx); lg('  +e' + nx.idx); return true; } return false; };
      var runModel = function () { var c = ctrlPoints(run), sp = Spline(c.P); sp.marks = c.marks; return sp; };
      var startAt = function () { return first.at(0); };
      var entering = !TR.on;
      if (entering) { var sp0 = startAt(); TR.place({ x: sp0.x < vw() / 2 ? -50 : vw() + 50, y: clamp(sp0.y + 30, 20, vh() - 20) }); }
      TR.ph = 'toStart'; TR.own = null; TR.avoid = function () { return placed().map(function (m) { return m.rect(); }); };
      TR.awayFrom = function () { return nodes.length ? nodes[0].center() : null; };
      await S.until(function () { return compatible([startAt()], TR) || (TR._w = (TR._w || 0) + 1) > 40; }); TR._w = 0;
      await TR.move(startAt, { dur: clamp(240 + dist(TR.tip(), startAt()) * 0.55, 300, 800), arc: 0.22, antic: dist(TR.tip(), startAt()) > 140 });
      TR.follow = null; TR.ph = 'trace'; TR.keep = null;
      var model0 = null, gopt;
      await guided(S, TR, gopt = {
        speed: 1 / TM.traceMsPerPx,
        model: function () { while (extendRun()); model0 = runModel(); return model0; },
        more: function () { return extendRun(); },
        onS: function (s, m) {
          m.marks.forEach(function (mk) {
            var f = clamp((s - m.cum[mk.a]) / ((m.cum[mk.b] - m.cum[mk.a]) || 1), 0, 1), e = mk.e;
            if (e.dot) e.path.style.opacity = f.toFixed(3); else e.path.style.strokeDashoffset = (1 - f).toFixed(4);
            e.ah.style.opacity = clamp((f - 0.85) / 0.15, 0, 1).toFixed(3);
            if (f >= 1 && !e.done) { e.done = true; lg('    e' + e.idx + ' done'); }
          });
        }
      });
      lg('trace end n=' + run.length + ' blocked=' + Math.round(gopt.blk) + JSON.stringify(gopt.by || {}) + ' len=' + Math.round(model0 ? model0.len : 0));
      run.forEach(function (e) { if (e.dot) e.path.style.opacity = 1; else e.path.style.strokeDashoffset = 0; e.ah.style.opacity = 1; e.done = true; });
      await S.wait(30);
    }
    async function drawFrame() {
      var f = frame; f.taken = true;
      var TL = function () { return sUser(f.u.x + 4, f.u.y + 4); }, BR = function () { return sUser(f.u.x + f.u.w - 4, f.u.y + f.u.h - 4); };
      var st = TL(); TR.place({ x: -40, y: st.y - 50 }); TR.show(); TR.ph = 'toStart';
      f.g.style.opacity = 1; TR.own = null; TR.avoid = null;
      TR.awayFrom = function () { var a = TL(), b = BR(); return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
      await TR.move(TL, { dur: 380, arc: 0.12 });
      await S.wait(rr(TM.pauseMin, TM.pauseMax) * 0.4);
      TR.follow = null; TR.ph = 'trace';
      await guided(S, TR, {
        speed: 1 / 1.3,
        model: function () { var a = TL(), b = BR(), dx = b.x - a.x, dy = b.y - a.y, dd = Math.hypot(dx, dy) || 1, bw = 0.09 * dd; return Spline([a, { x: a.x + dx * 0.33 - dy / dd * bw, y: a.y + dy * 0.33 + dx / dd * bw }, { x: a.x + dx * 0.66 - dy / dd * bw * 0.7, y: a.y + dy * 0.66 + dx / dd * bw * 0.7 }, b]); },
        onS: function (s, m) { var a = TL(), du = uDelta(TR.x - a.x, TR.y - a.y); f.rect.setAttribute('width', clamp(du.x + 4, 0, f.w)); f.rect.setAttribute('height', clamp(du.y + 4, 0, f.h)); }
      });
      f.rect.setAttribute('width', f.wAttr); f.rect.setAttribute('height', f.hAttr);
      $$('.ic,.nk', f.g).forEach(function (e) { e.style.opacity = 1; });
      f.done = true; await S.wait(60);
    }
    async function drawLine(l) {
      l.taken = true; var el = l.el, b = el.getBBox(), a = function () { return sUser(b.x, b.y); }, z = function () { return sUser(b.x + b.width, b.y + b.height); };
      if (!TR.on) TR.place({ x: a().x - 160, y: a().y - 50 }); TR.ph = 'toStart';
      await TR.move(a, { dur: 420, arc: 0.2 }); await S.wait(50);
      el.style.opacity = 1; var total = Math.hypot(b.width, b.height) || 1; el.style.strokeDasharray = total; el.style.strokeDashoffset = total; TR.ph = 'trace'; TR.follow = null;
      await S.tween(560, function (u) { var p = a(), q2 = z(); TR.x = lerp(p.x, q2.x, u); TR.y = lerp(p.y, q2.y, u); el.style.strokeDashoffset = (total * (1 - u)).toFixed(2); }, eInOut);
      l.done = true; await S.wait(40);
    }
    async function tracerWork() {
      var firstReadyAt = 0;
      while (true) {
        if (frame && !frame.taken) { if (!acquire(TR)) await S.until(function () { return acquire(TR); }); await drawFrame(); if (!nextReady()) { TR.keep = null; await TR.exit(); release(TR); } continue; }
        var e = nextReady();
        if (!e) {
          var pendL = lines.filter(function (l) { return !l.taken; });
          if (pendL.length) { if (!TR.seat && !acquire(TR)) { await S.until(function () { return acquire(TR); }); } await drawLine(pendL[0]); continue; }
          if (allEdgesTaken() && !pendL.length) break;
          if (TR.on) { /* ocioso: sai da frente dos arrastes e volta quando houver conector pronto */
            await S.until(function () { return nextReady() || (allEdgesTaken() && allNodesDone()); }, 300).catch(swallow);
            if (!nextReady() && !(allEdgesTaken() && allNodesDone())) { TR.keep = null; await TR.exit(); release(TR); }
          } else await S.until(function () { return nextReady() || (allEdgesTaken() && allNodesDone()); });
          firstReadyAt = 0; continue;
        }
        /* espera juntar uma cadeia (>= 2 conectores prontos e continuos) ou o prazo, para tracar numa curva so */
        if (!firstReadyAt) firstReadyAt = clock;
        var chainOk = false; { var pend2 = edges.filter(function (x) { return !x.taken; }); var nx2 = pend2[1]; chainOk = !!(pend2[0] === e && nx2 && nx2.ready() && continues(e, nx2)); }
        var rest = edges.some(function (x) { return !x.taken && x !== e; });
        if (!chainOk && rest && !allNodesDone() && clock - firstReadyAt < 620) { await S.wait(60); continue; }
        if (!TR.seat && !acquire(TR)) { await S.until(function () { return acquire(TR); }); continue; }
        firstReadyAt = 0; await traceRun(e);
      }
      if (TR.on) await TR.exit(); release(TR);
    }

    /* ---------- cursores que arrastam ---------- */
    var laneSets = nDrag === 1 ? [['left', 'right', 'top', 'bottom']] : nDrag === 2 ? [['left', 'top'], ['right', 'bottom']] : [['left', 'top'], ['right'], ['bottom']];
    var _unused = nDrag === 1 ? [['left', 'right', 'top', 'bottom']] : nDrag === 2 ? [['left', 'top'], ['right', 'bottom']] : [['left', 'top'], ['right'], ['bottom']];
    var dNames = nDrag === 1 ? ['agent 01'] : nDrag === 2 ? ['transform', 'agent 01'] : ['transform', 'validate', 'agent 01'];
    var draggers = laneSets.map(function (ls, i) { return S.cursor(dNames[i], { tone: i === 0 ? 1 : 2, lead: dNames[i] === 'agent 01' }); });
    var wl = tracerWork().catch(swallow);
    var ws = draggers.map(function (d, i) { return dragWorker(S, d, dragCtx, laneSets[i]).catch(swallow); });
    /* ---------- [collect]: clica o primeiro no; o pacote percorre os conectores na ordem real ---------- */
    async function collectWork() {
    var K = S.cursor('collect', { tone: 1 });
    var first = nodes[0];
    var kStart = function () { var g = first.grip(); return { x: g.x + 40, y: vh() + 70 }; };
    var kPts = function () { var g = first.grip(); return [g, { x: g.x + 40, y: g.y + 80 }]; };
    /* entra assim que ha vaga e o primeiro no e o primeiro conector ja existem; o trem de pacotes anda atras do traco */
    await S.until(function () { return first.done && items.every(function (t) { return t.taken; }) && ((compatible(kPts(), K) && acquire(K))); });
    lg('collect begin');
        K.place(kStart()); K.show(); K.keep = kPts();
    K.avoid = function () { return placed().filter(function (m) { return m !== first; }).map(function (m) { return m.rect(); }); }; K.own = function () { return [first.rect()]; };
    K.awayFrom = function () { var r = first.rect(); return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; };
    var groups = []; edges.forEach(function (e) { var g = groups[groups.length - 1]; if (g && Math.abs(g.ed - e.ed) < 1e-6) g.list.push(e); else groups.push({ ed: e.ed, list: [e] }); });
    sc.tailT = clock + 1250 + groups.length * TM.pktGap + 450 + edges.filter(function (e) { return !e.done; }).reduce(function (a, e) { return a + e.pxLen() * TM.traceMsPerPx * 0.8; }, 0);
    await K.move(first.grip, { dur: 780, arc: 0.2, over: 0 });
    await S.wait(rr(TM.pauseMin, TM.pauseMax) * 0.6);
    lg('K click'); K.press = 1; await squeeze(first); K.press = 0; ringNode(first).catch(swallow); /* v1.1: abort silencioso */
    var exitK = (async function () { await S.wait(220); K.keep = null; await K.exit('bottom'); release(K); })().catch(swallow);
    /* trem de pacotes: cada grupo (mesmo --ed publicado) parte um pouco depois do anterior, na ordem real */
    var runs = groups.map(function (g, gi) {
      return S.wait(gi * TM.pktGap).then(function () {
        return Promise.all(g.list.map(function (e) {
          return S.until(function () { return e.done; }).then(function () {
            lg('  pkt e' + e.idx);
            var pk = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); pk.setAttribute('class', 'ag-pk'); pk.setAttribute('x', -4); pk.setAttribute('y', -4); pk.setAttribute('width', 8); pk.setAttribute('height', 8);
            svg.appendChild(pk);
            var ms = clamp(e.len * TM.pktMsPerPx, TM.pktMin, TM.pktMax);
            return S.tween(ms, function (u) { var p = polyAt(e.pts, e.cum, u); pk.setAttribute('transform', 'translate(' + p.x.toFixed(2) + ',' + p.y.toFixed(2) + ')'); pk.style.opacity = Math.min(1, u * 10, (1 - u) * 10 + 0.15); }, eInOut)
              .then(function () { pk.remove(); if (e.dst) ringNode(e.dst).catch(swallow); }, function (er) { pk.remove(); throw er; });
          });
        }));
      });
    });
    await Promise.all(runs.concat([exitK])); lg('train end');
    }
    await Promise.all(ws.concat([wl, collectWork().catch(swallow)]));
    await S.wait(120);

    lg('handoff');
    /* ---------- entrega ---------- */
    handoff(P);
  }

  /* ============================================================
     arranque
     ============================================================ */
  function boot() {
    layer = mk('div'); layer.id = 'ag-layer'; layer.setAttribute('aria-hidden', 'true'); document.body.appendChild(layer);
    root.classList.add('ag-ready');
    var hs = heroScene(); scenes.push(hs);
    $$('#pgrid .dplate').forEach(function (pl) { var ps = plateScene(pl); scenes.push(ps); plateScenes.push(ps); });
    Promise.all([document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve(), new Promise(function (r) { if (document.readyState === 'complete') r(); else window.addEventListener('load', r); })]).then(function () { setTimeout(function () { heroReady = true; }, 120); });
    requestAnimationFrame(tick);
  }
  boot();
  /* motor exposto para agents-b.js (toolkit / work / contact): cenas registradas na mesma fila */
  window.__agentsEngine = { scenes: scenes, A: A, TM: TM, now: function () { return clock; }, acquire: acquire, release: release, pickTask: pickTask, dragWorker: dragWorker, compatible: compatible, swallow: swallow, rr: rr, mk: mk, $: $, $$: $$, clamp: clamp, lerp: lerp, dist: dist, eInOut: eInOut, eOut: eOut, eOutBack: eOutBack, vw: vw, vh: vh, isMob: isMob, rectOf: rectOf, layer: function () { return layer; }, VIS_ENTER: VIS_ENTER, clearStyle: clearStyle };
})();
