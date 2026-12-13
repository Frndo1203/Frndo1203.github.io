/* Camada de agentes, fase B (cor-v2): TOOLKIT, WORK e CONTACT. Usa o motor de agents.js (window.__agentsEngine).
   Fora de jogo junto com a fase A: ?agents=0, ?static=1, reduced-motion, ?capture=1 (o motor nem exporta). */
(function () {
  'use strict';
  var E = window.__agentsEngine;
  if (!E || !window.gsap || !window.ScrollTrigger) return;
  var A = E.A, $ = E.$, $$ = E.$$, clamp = E.clamp, lerp = E.lerp, rr = E.rr, mk = E.mk, vw = E.vw, vh = E.vh, isMob = E.isMob, swallow = E.swallow;
  var eInOut = E.eInOut, eOut = E.eOut, eOutBack = E.eOutBack, acquire = E.acquire, release = E.release, rectOf = E.rectOf;
  var VIS = function (el, H) { var r = el.getBoundingClientRect(), h = vh(); return (Math.min(r.bottom, h) - Math.max(r.top, 0)) / Math.min(r.height, h * (H || 0.9)); };
  var stFor = function (fn) { return ScrollTrigger.getAll().filter(fn)[0] || null; };
  var heroDone = function () { return A.done.hero; };

  /* ============================================================
     TOOLKIT: os 14 .tcard reais voam de fora do quadro para a grade final
     ============================================================ */
  function toolkitScene() {
    var tk = $('#toolkit'), grid = $('#tool-grid'), tcs = $$('.tcard'), tkST = null, finals = null, taken = false, slotEls = [], tagEls = [], t0 = 0;
    var gridR = function () { return grid.getBoundingClientRect(); };
    var progress = function () { var r = tk.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - vh()), 0, 1); };
    function findST() { return tkST || (tkST = stFor(function (s) { return s.trigger === tk && s.animation && s.animation.getChildren && s.animation.getChildren(true, true, false).length >= tcs.length; })); }
    function cleanup() {
      slotEls.forEach(function (e) { e.remove(); }); slotEls = [];
      tagEls.forEach(function (e) { e.remove(); }); tagEls = [];
    }
    function restoreFinals() {
      if (!finals) return;
      tcs.forEach(function (el, i) { gsap.set(el, { x: finals[i].x, y: finals[i].y, scale: 1, rotation: 0, rotationX: 0, rotationY: 0 }); el.style.filter = 'none'; });
    }
    function handBack() {
      if (!tkST) return;
      var on = function () { try { tkST.enable(false); } catch (e) {} };
      if (progress() >= 0.74) on();
      else { var h = function () { if (progress() >= 0.74) { window.removeEventListener('scroll', h); on(); } }; window.addEventListener('scroll', h, { passive: true }); }
    }
    var sc = {
      name: 'toolkit', kind: 'sec', row: function () { return 1001; },
      ready: function () {
        if (!heroDone()) return false;
        var r = tk.getBoundingClientRect(), H = vh();
        return r.top <= H * 0.15 && r.bottom > H * 0.6 && progress() < 0.35 && findST() ? 1 : false;
      },
      passed: function () { return progress() >= 0.35 || tk.getBoundingClientRect().bottom < 0; },
      instant: function () { cleanup(); if (taken) { restoreFinals(); handBack(); } A.done.toolkit = true; },
      guard: function () { if (!taken) return; var r = tk.getBoundingClientRect(); if (r.bottom < 40 || r.top > vh() - 40) { if (!sc._off) sc._off = E.now(); else if (E.now() - sc._off > 700) sc.S.abort(); } else sc._off = 0; },
      run: async function (S) {
        var mob = isMob(), layer = E.layer(), st = findST(), anim = st.animation; t0 = E.now(); taken = true;
        S.cap = mob ? 2 : 4;
        st.disable(false); anim.progress(1);
        finals = tcs.map(function (el) { return { x: +gsap.getProperty(el, 'x'), y: +gsap.getProperty(el, 'y') }; });
        var cell = tcs[0].offsetWidth, GX = cell - 12, GY = 12;
        var fin = function (i) { return finals[i]; };
        var screenFinal = function (i) { var g = gridR(); return { x: g.left + finals[i].x, y: g.top + finals[i].y }; };
        /* estado de partida: tudo fora do quadro */
        var starts = tcs.map(function (el, i) {
          var col = (finals[i].x + cell / 2) / vw(), lane = col < 0.36 ? 'left' : col > 0.64 ? 'right' : 'bottom';
          return { lane: lane, j: rr(-26, 26) };
        });
        tcs.forEach(function (el, i) { var s = startOff(i); gsap.set(el, { x: s.x, y: s.y }); });
        function startOff(i) { /* posicao local (da grade) fora do quadro */
          var f = finals[i], g = gridR(), L = starts[i].lane, j = starts[i].j;
          if (L === 'left') return { x: -g.left - cell - 60, y: f.y + j };
          if (L === 'right') return { x: vw() - g.left + 60, y: f.y + j };
          return { x: f.x + j, y: vh() - g.top + 60 };
        }
        /* [layout] desenha os slots em blueprint */
        var slotsDrawn = 0;
        var gR0 = gridR();
        slotEls = tcs.map(function (el, i) {
          var s = mk('div', 'ag-slot', grid); s.style.cssText = 'width:' + cell + 'px;height:' + cell + 'px;transform:translate(' + finals[i].x + 'px,' + finals[i].y + 'px)';
          if (i === 0) { var t = mk('span', 'ag-slot-tag', s); t.textContent = '[tile ' + cell + ' x ' + cell + ']'; }
          return s;
        });
        var L = S.cursor('layout', { tone: 0 });
        async function layoutWork() {
          acquire(L);
          var tl = function () { var p = screenFinal(0); return { x: p.x + 6, y: p.y + 6 }; };
          var br = function () { var p = screenFinal(tcs.length - 1); return { x: p.x + cell - 6, y: p.y + cell - 6 }; };
          var a = tl(); L.place({ x: -30, y: a.y - 40 }); L.show();
          L.own = function () { return tcs.map(function (_, i) { var p = screenFinal(i); return { x: p.x, y: p.y, w: cell, h: cell }; }); };
          await S.wait(60);
          await L.move(tl, { dur: 440, over: 5, arc: 0.15 });
          L.follow = null;
          var N = tcs.length;
          await S.tween(820, function (u) {
            var p0 = tl(), p1 = br(), dx = p1.x - p0.x, dy = p1.y - p0.y, bow = Math.sin(u * Math.PI) * 38;
            L.x = p0.x + dx * u + bow * (dy / (Math.hypot(dx, dy) || 1)); L.y = p0.y + dy * u - bow * (dx / (Math.hypot(dx, dy) || 1));
            var n = Math.round(u * N); while (slotsDrawn < n) { slotEls[slotsDrawn].classList.add('in'); slotsDrawn++; }
          }, eInOut);
          while (slotsDrawn < N) { slotEls[slotsDrawn].classList.add('in'); slotsDrawn++; }
          await S.wait(60);
          var st0 = slotEls[0] && slotEls[0].querySelector('.ag-slot-tag'); if (st0) { st0.style.transition = 'opacity .12s linear'; st0.style.opacity = '0'; }
          await L.exit('right'); release(L);
        }
        /* tarefas de arraste: um tile (ou uma linha de 3 no celular) por vez */
        var GROUP = mob ? 3 : 1, items = [], placedSet = [];
        for (var k = 0; k < tcs.length; k += GROUP) { var mem = []; for (var m = k; m < Math.min(tcs.length, k + GROUP); m++) mem.push(m); items.push({ mem: mem, taken: false, done: false, lane: starts[mem[0]].lane }); }
        items.forEach(function (it) {
          var p = it.mem[0];
          it.grip = function () { var f = screenFinal(p); return { x: f.x + GX, y: f.y + GY }; };
          it.start = function () { var s = startOff(p), g = gridR(); return { x: g.left + s.x + GX, y: g.top + s.y + GY }; };
          it.points = function () { var g = it.grip(), s = it.start(), dx = s.x - g.x, dy = s.y - g.y, d = Math.hypot(dx, dy) || 1, pts = [g]; if (d > 90) pts.push({ x: g.x + dx / d * 90, y: g.y + dy / d * 90 }); return pts; };
        });
        items.gate = function () { return slotsDrawn >= 5; };
        async function perform(cur, it) {
          var p = it.mem[0], start = it.start();
          cur.ph = 'flight'; cur.place(start); cur.show();
          var apply = function () {
            var g = gridR(), bx = cur.x - g.left - GX, by = cur.y - g.top - GY;
            it.mem.forEach(function (i) { gsap.set(tcs[i], { x: bx + finals[i].x - finals[p].x, y: by + finals[i].y - finals[p].y }); });
          };
          apply();
          cur.own = function () { return it.mem.map(function (i) { var g = gridR(); return { x: g.left + gsap.getProperty(tcs[i], 'x'), y: g.top + gsap.getProperty(tcs[i], 'y'), w: cell, h: cell }; }); };
          cur.avoid = function () { return placedSet.filter(function (i) { return it.mem.indexOf(i) < 0; }).map(function (i) { var f = screenFinal(i); return { x: f.x, y: f.y, w: cell, h: cell }; }); };
          cur.awayFrom = function () { var f = screenFinal(p); return { x: f.x + cell / 2 + (cur.x - it.grip().x), y: f.y + cell / 2 + (cur.y - it.grip().y) }; };
          cur.hooks = [apply];
          await cur.move(it.grip, { dur: rr(640, 740) * (mob ? 0.9 : 1), over: E.TM.overPx, arc: 0.2 });
          cur.ph = 'hold'; await S.wait(rr(40, 80));
          cur.hooks = []; cur.own = null;
          it.mem.forEach(function (i) { gsap.set(tcs[i], { x: finals[i].x, y: finals[i].y }); placedSet.push(i); });
          it.done = true;
          cur.press = 1; S.wait(120).then(function () { cur.press = 0; }, swallow);
          it.mem.forEach(function (i) { /* aperta e volta com elastico */
            S.tween(90, function (u) { gsap.set(tcs[i], { scale: 1 - 0.04 * u }); }, eOut).then(function () { return S.tween(230, function (u) { gsap.set(tcs[i], { scale: 0.96 + 0.04 * eOutBack(u) }); }, function (t) { return t; }); }).then(function () { gsap.set(tcs[i], { scale: 1 }); }).catch(swallow);
          });
          await S.wait(30);
        }
        /* ondas fixas: tiles simultaneos ficam a >= 2 colunas/linhas um do outro (sem fila de compatibilidade) */
        var WAVES = [0, 2, 4, 5, 7, 9, 10, 12, 1, 11, 13, 3, 6, 8], queue = mob ? items.slice() : WAVES.map(function (i) { return items[i]; });
        async function worker(cur) {
          acquire(cur);
          while (queue.length) {
            var it = queue.shift(); if (!items.gate()) await S.until(function () { return items.gate(); });
            var st = it.start(); cur.ph = 'toStart';
            if (cur.on) await cur.move(st, { dur: 300, arc: 0.25, free: true, antic: false });
            await perform(cur, it);
          }
          if (cur.on) await cur.exit('bottom'); release(cur);
        }
        var nAg = mob ? 1 : 3, names = ['agent 01', 'agent 02', 'transform'], lanes = nAg === 1 ? [['left', 'right', 'bottom']] : [['left'], ['right'], ['bottom']];
        var ags = lanes.map(function (ls, i) { return S.cursor(names[i], { tone: i === 0 ? 0 : i, lead: i === 0 }); });
        /* [copy] digita a tag de categoria ao lado (acima) de 3 tiles, depois some */
        async function copyWork() {
          if (mob) return;
          var C = S.cursor('copy', { tone: 3 }), picks = [5, 7, 10];
          for (var q = 0; q < picks.length; q++) {
            var ti = picks[q];
            if (E.now() - t0 > 4800) break;
            await S.until(function () { return items.some(function (it) { return it.done && it.mem.indexOf(ti) >= 0; }); });
            if (!C.seat && !acquire(C)) await S.until(function () { return acquire(C); });
            var tag = mk('div', 'ag-ttag', layer); tagEls.push(tag); var txt = '[category]';
            var pos = function () { var f = screenFinal(ti); return { x: f.x, y: f.y - 22 }; };
            var tipAt = function (n) { return function () { var p = pos(), w = n * 6.1 + 12; return { x: p.x + w + 6, y: p.y + 8 }; }; };
            tag.style.opacity = 0;
            if (!C.on) C.place({ x: vw() + 40, y: pos().y }); C.show();
            C.own = function () { var f = screenFinal(ti); return [{ x: f.x, y: f.y, w: cell, h: cell }]; };
            C.awayFrom = function () { var f = screenFinal(ti); return { x: f.x + cell / 2, y: f.y + cell + 20 }; };
            await C.move(tipAt(0), { dur: 420, arc: 0.18, over: 0 });
            var cp = function () { var p = pos(); tag.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px)'; };
            C.hooks = [cp]; cp(); tag.style.opacity = 1;
            for (var n = 1; n <= txt.length; n++) { tag.textContent = txt.slice(0, n); await C.move(tipAt(n), { dur: 50, antic: false, arc: 0.05, ease: eOut }); await S.wait(14); }
            await S.wait(90);
            tag.style.transition = 'opacity .12s linear'; tag.classList.add('fade');
            if (q < picks.length - 1) { await S.wait(120); } else { C.hooks = []; await C.exit('right'); release(C); }
          }
          if (C.on) { C.hooks = []; await C.exit('right'); release(C); }
        }
        /* rotulo de cursor some em 80 ms enquanto cobre um tile que nao e o alvo dele */
        var labOn = true;
        (function labLoop() {
          if (!labOn || A.done.toolkit || S.aborted) return;
          var rects = tcs.map(function (el) { return el.getBoundingClientRect(); });
          S.cursors.forEach(function (c) {
            if (!c.lab) return;
            var lr = c.lab.getBoundingClientRect(), own = c.own ? c.own() : [], hit = false;
            if (c.on && lr.width) rects.forEach(function (r) {
              if (hit || r.right < 0 || r.left > vw() || r.bottom < 0 || r.top > vh()) return;
              if (own.some(function (o) { return Math.abs(o.x - r.left) < 3 && Math.abs(o.y - r.top) < 3; })) return;
              if (lr.left < r.right - 2 && lr.right > r.left + 2 && lr.top < r.bottom - 2 && lr.bottom > r.top + 2) hit = true;
            });
            c.lab.style.transition = 'opacity 80ms linear'; c.lab.style.opacity = hit ? '0' : '';
          });
          requestAnimationFrame(labLoop);
        })();
        await Promise.all([layoutWork(), copyWork()].concat(ags.map(function (c, i) { return worker(c); })).map(function (p) { return p.catch(swallow); }));
        labOn = false; S.cursors.forEach(function (c) { if (c.lab) { c.lab.style.opacity = ''; c.lab.style.transition = ''; } });
        await S.wait(140);
        slotEls.forEach(function (e) { e.classList.add('out'); });
        await S.wait(260);
        cleanup(); restoreFinals(); handBack(); A.done.toolkit = true;
      }
    };
    return sc;
  }

  /* ============================================================
     WORK: linha vertical desenhada pelo [layout]; cada linha encaixa quando a linha passa
     ============================================================ */
  function workScene() {
    var sec = $('#work'), rows = $$('#wtable .row'), tbody = $('#wtable tbody'), rowST = null, hid = false, line = null, dot = null;
    function prep() {
      rowST = rowST || stFor(function (s) { return s.trigger === tbody && s.animation; });
      if (!rowST) return false;
      if (!hid && sec.getBoundingClientRect().top > E.vh() * 0.4) { rowST.disable(false); gsap.set(rows, { opacity: 0, x: 0 }); hid = true; }
      return true;
    }
    function reveal() { gsap.set(rows, { opacity: 1, x: 0 }); if (line) line.remove(); if (dot) dot.remove(); line = dot = null; }
    var sc = {
      name: 'work', kind: 'sec', row: function () { return 1002; },
      ready: function () { prep(); return heroDone() && hid && VIS(sec) >= E.VIS_ENTER ? VIS(sec) : false; },
      passed: function () { return sec.getBoundingClientRect().bottom < -60 || (!hid && sec.getBoundingClientRect().top < vh() * 0.4 && (prep(), !hid)); },
      instant: function () { if (hid) { reveal(); try { rowST.kill(false); } catch (e) {} } A.done.work = true; },
      guard: function () { var r = sec.getBoundingClientRect(); if (r.bottom < 40 || r.top > vh() - 40) { if (!sc._off) sc._off = E.now(); else if (E.now() - sc._off > 700) sc.S.abort(); } else sc._off = 0; },
      run: async function (S) {
        S.cap = 1;
        var L = S.cursor('layout', { tone: 0 }); acquire(L);
        var tb = tbody.getBoundingClientRect(), s0 = sec.getBoundingClientRect(), tbl = $('#wtable').getBoundingClientRect();
        var relTop = tb.top - s0.top, H = tb.height, lx = Math.max(8, tbl.left - s0.left - 16);
        line = mk('div', 'ag-wline', sec); dot = mk('div', 'ag-wdot', sec);
        line.style.cssText = 'left:' + lx + 'px;top:' + relTop + 'px;height:0px'; dot.style.cssText = 'left:' + lx + 'px;top:' + relTop + 'px';
        var rowTops = rows.map(function (r) { return r.getBoundingClientRect().top - tb.top; });
        var head = function (h) { var r = sec.getBoundingClientRect(); return { x: r.left + lx, y: r.top + relTop + h }; };
        var snapped = rows.map(function () { return false; });
        function snapRow(i) {
          snapped[i] = true;
          S.tween(380, function (u) { var e = eOutBack(u); gsap.set(rows[i], { opacity: Math.min(1, u * 3), x: 18 * (1 - e) }); }, function (t) { return t; }).then(function () { gsap.set(rows[i], { opacity: 1, x: 0 }); }).catch(swallow);
          dot.classList.remove('pulse'); void dot.offsetWidth; dot.classList.add('pulse');
        }
        var h0 = head(0); L.place({ x: h0.x - 90, y: Math.max(30, h0.y - 70) }); L.show();
        L.own = function () { var r = $('#wtable').getBoundingClientRect(); return [{ x: r.left, y: r.top, w: r.width, h: r.height }]; };
        L.awayFrom = function () { var p = head(0); return { x: p.x + 220, y: p.y + 60 }; };
        await L.move(function () { return head(0); }, { dur: 460, over: 4, arc: 0.18 });
        L.follow = null; dot.classList.add('in'); line.classList.add('in');
        var DUR = 2250, last = 0;
        await S.tween(DUR, function (u) {
          var h = H * u; line.style.height = h.toFixed(1) + 'px'; dot.style.top = (relTop + h).toFixed(1) + 'px';
          var p = head(h), wob = Math.sin(u * Math.PI * 2) * 5; L.x = p.x + wob; L.y = clamp(p.y, 34, vh() - 34);
          rows.forEach(function (_, i) { if (!snapped[i] && h >= rowTops[i] + 6) snapRow(i); });
        }, eInOut);
        rows.forEach(function (_, i) { if (!snapped[i]) snapRow(i); });
        await S.wait(120);
        L.exit('right').then(function () { release(L); }, swallow);
        line.classList.add('out'); dot.classList.add('out');
        await S.wait(380);
        reveal(); try { rowST.kill(false); } catch (e) {}
        A.done.work = true;
      }
    };
    /* esconde as linhas assim que o ScrollTrigger delas existir (antes do usuario chegar) */
    var wait = function () { if (!prep() && !wait.n--) return; if (!rowST) requestAnimationFrame(wait); };
    wait.n = 400; requestAnimationFrame(wait);
    return sc;
  }

  /* ============================================================
     CONTACT: botoes em esqueleto tracejado; [agent 01] assenta um a um; pico e fim
     ============================================================ */
  function contactScene() {
    var sec = $('#contact'), btnsEl = $('#c-btns'), title = $('#c-title'), btns = $$('.pill-btn', btnsEl), layer = null, tags = [], T = btns.map(function () { return { x: 0, y: 0 }; }), skelOn = true, raf = 0, shortTag = false;
    /* esqueleto = retangulo final exato do botao real (sem deslocamento) */
    var TIN = [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }];
    function applyT(i) { btns[i].style.translate = T[i].x.toFixed(1) + 'px ' + T[i].y.toFixed(1) + 'px'; }
    function skelOnFn() {
      layer = E.layer();
      btns.forEach(function (b, i) {
        b.classList.add('ag-skel'); T[i].x = TIN[i].x; T[i].y = TIN[i].y; applyT(i);
        var tg = mk('div', 'ag-ttag sk', layer); tags.push(tg);
      });
      var loop = function () {
        if (!skelOn) return;
        var op = parseFloat(getComputedStyle(btnsEl).opacity) || 0;
        btns.forEach(function (b, i) {
          if (!tags[i]) return;
          var r = b.getBoundingClientRect(), dims = Math.round(r.width) + ' x ' + Math.round(r.height);
          tags[i].textContent = shortTag ? '[' + dims + ']' : '[botão ' + dims + ']';
          if (!shortTag && tags[i].offsetWidth > r.width) shortTag = true; /* uniforme: se um nao cabe, todos encurtam */
          tags[i].style.transform = 'translate(' + (r.left).toFixed(1) + 'px,' + (r.top - 20).toFixed(1) + 'px)';
          tags[i].style.opacity = tags[i].classList.contains('fade') ? 0 : op;
        });
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }
    function skelOff() {
      skelOn = false; cancelAnimationFrame(raf);
      btns.forEach(function (b, i) { b.classList.remove('ag-skel'); b.style.removeProperty('translate'); b.style.removeProperty('scale'); if (!b.getAttribute('style')) E.clearStyle(b); if (!b.getAttribute('class')) b.removeAttribute('class'); });
      tags.forEach(function (t) { t.remove(); }); tags = [];
    }
    function peak() {
      var prim = btns[0], r = prim.getBoundingClientRect(), L = E.layer();
      var ring = mk('div', 'ag-btnring', L); ring.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;border-radius:' + getComputedStyle(prim).borderRadius;
      setTimeout(function () { ring.remove(); }, 700);
      var rg = document.createRange(); rg.selectNodeContents(title); var rc = rg.getClientRects(), lastR = rc[rc.length - 1], s0 = sec.getBoundingClientRect();
      var ul = mk('div', 'ag-ul', sec); ul.style.cssText = 'left:' + (lastR.left - s0.left) + 'px;top:' + (lastR.bottom - s0.top + 6) + 'px;width:' + lastR.width + 'px';
      void ul.offsetWidth; ul.classList.add('draw');
      setTimeout(function () { ul.classList.add('out'); }, 900); setTimeout(function () { ul.remove(); }, 1500);
    }
    var sc = {
      name: 'contact', kind: 'sec', row: function () { return 1003; },
      ready: function () { return heroDone() && VIS(sec) >= E.VIS_ENTER && (parseFloat(getComputedStyle(btnsEl).opacity) || 0) >= 0.5 ? 1 : false; },
      passed: function () { return false; },
      instant: function () { skelOff(); A.done.contact = true; },
      guard: function () { var r = sec.getBoundingClientRect(); if (r.bottom < 40 || r.top > vh() - 40) { if (!sc._off) sc._off = E.now(); else if (E.now() - sc._off > 700) sc.S.abort(); } else sc._off = 0; },
      run: async function (S) {
        S.cap = 1;
        var C = S.cursor('agent 01', { lead: true }); acquire(C);
        var fc = function (i) { var r = btns[i].getBoundingClientRect(); return { x: r.left - T[i].x + r.width * 0.7, y: r.top - T[i].y + r.height * 0.5 }; };
        var mob = isMob();
        C.place({ x: mob ? vw() + 50 : -50, y: fc(0).y + 120 }); C.show();
        for (var i = 0; i < btns.length; i++) {
          (function (i) {
            /* rotulo nunca fica sobre nenhum esqueleto nem sua tag */
            C.own = function () {
              var o = [];
              btns.forEach(function (b, k) {
                var r = b.getBoundingClientRect(), tw = tags[k] ? tags[k].offsetWidth : 0;
                o.push({ x: r.left - 4, y: r.top - 4, w: r.width + 8, h: r.height + 8 });
                if (tw && !tags[k].classList.contains('fade')) o.push({ x: r.left - 2, y: r.top - 24, w: tw + 4, h: 20 });
              });
              return o;
            };
            C.awayFrom = function () { var g = fc(i); return { x: g.x, y: g.y - 80 }; };
          })(i);
          var g0 = function () { var g = fc(i); return { x: g.x + TIN[i].x, y: g.y + TIN[i].y }; };
          await C.move(g0, { dur: i ? 280 : 500, arc: 0.2, antic: !i });
          await S.wait(60);
          C.follow = null; C.press = 1;
          var ix = i;
          C.hooks = [function () { var g = fc(ix); T[ix].x = C.x - g.x; T[ix].y = C.y - g.y; applyT(ix); }];
          await C.move(function () { return fc(ix); }, { dur: 370, over: E.TM.overPx, arc: 0.15, antic: false, free: true });
          C.hooks = []; T[ix].x = 0; T[ix].y = 0; applyT(ix);
          btns[ix].classList.remove('ag-skel'); if (tags[ix]) tags[ix].classList.add('fade');
          C.press = 0;
          S.tween(300, function (u) { btns[ix].style.scale = String(0.96 + 0.04 * eOutBack(u)); }, function (t) { return t; }).then(function () { btns[ix].style.removeProperty('scale'); }).catch(swallow);
          await S.wait(40);
        }
        await C.exit(mob ? 'left' : 'right'); release(C);
        peak();
        await S.wait(520);
        skelOff(); A.done.contact = true;
      }
    };
    skelOnFn();
    return sc;
  }

  A.sectionsB = true;
  E.scenes.push(toolkitScene(), workScene(), contactScene());
})();
