/*
 * liquid-glass.js - motor de "Liquid Glass" em JS puro, sem dependencias.
 * Expoe window.LiquidGlass = { init(root?), refresh(), mode }.
 *
 * Fluxo por elemento [data-glass]:
 *  1. mede w, h, raio e bezel (ResizeObserver, com debounce);
 *  2. gera um mapa de deslocamento em canvas (perfil squircle + Snell);
 *  3. monta um <filter> SVG (feImage + feDisplacementMap) e reutiliza por tamanho;
 *  4. o CSS aplica o filtro em backdrop-filter via --lg-url.
 */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var MAX_REFRACT = 4; // maximo de elementos refrativos por tela; extras caem para blur
  var IOR = 1.5; // indice de refracao do vidro
  var DEBOUNCE = 90; // ms, so regera mapa quando o tamanho para de mudar
  var MAP_MAX = 720; // lado maximo do mapa em px (acima disso o mapa e reduzido)

  // bezel padrao (largura da borda refrativa, px) por tipo
  var BEZEL = { pill: 28, bar: 24, card: 36, lens: 46 };

  var root = document.documentElement;
  var q = new URLSearchParams(location.search).get('mode');
  var VALID = { refract: 1, blur: 1, solid: 1 };

  // ---------- deteccao de modo ----------
  function isChromium() {
    var uad = navigator.userAgentData;
    if (uad && uad.brands) {
      var b = uad.brands.map(function (x) { return x.brand; }).join('|');
      if (/Chromium|Google Chrome|Microsoft Edge/i.test(b)) return true;
    }
    var ua = navigator.userAgent;
    if (/Firefox|FxiOS/i.test(ua)) return false;
    if (/Safari/i.test(ua) && !/Chrome|Chromium|CriOS|Edg/i.test(ua)) return false;
    return !!window.chrome;
  }

  function hasBackdrop() {
    return !!(window.CSS && CSS.supports &&
      (CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)')));
  }

  function detect() {
    if (q && VALID[q]) return q;
    var mq = window.matchMedia && matchMedia('(prefers-reduced-transparency: reduce)');
    if (mq && mq.matches) return 'solid';
    if (!hasBackdrop()) return 'solid';
    return isChromium() ? 'refract' : 'blur';
  }

  var mode = detect();
  root.setAttribute('data-glass', mode);

  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  function noMotion() { return !!(reduced && reduced.matches) || root.classList.contains('lg-frozen'); }

  // ---------- mapa de deslocamento ----------
  var T = 192; // amostras do perfil
  var profileCache = {};

  // perfil da borda convexa: h(t) = (1 - (1-t)^4)^(1/4), t=0 na borda, 1 no fim do bezel
  function heightAt(t) { return Math.pow(1 - Math.pow(1 - t, 4), 0.25); }

  // tabela de deslocamento (px) ao longo do bezel, por Snell
  function profile(bezel, strength) {
    var key = bezel + ':' + strength;
    if (profileCache[key]) return profileCache[key];
    var thick = bezel * 1.6 * strength; // espessura do vidro em px
    var tab = new Float32Array(T + 1);
    var max = 0;
    for (var i = 0; i <= T; i++) {
      var t = i / T;
      var e = 0.5 / T;
      var dh = (heightAt(Math.min(1, t + e)) - heightAt(Math.max(0, t - e))) /
        (Math.min(1, t + e) - Math.max(0, t - e));
      var slope = Math.min(dh * thick / bezel, 9); // tan do angulo de incidencia
      var ti = Math.atan(slope);
      var tr = Math.asin(Math.sin(ti) / IOR);
      var g = thick * (0.28 + heightAt(t)); // espessura local (base + perfil)
      var d = g * Math.tan(ti - tr);
      tab[i] = d;
      if (d > max) max = d;
    }
    // normaliza: deslocamento maximo = ~70% do bezel (x intensidade); o formato vem de Snell
    var cap = bezel * 0.7 * strength, k = cap / (max || 1);
    for (var n = 0; n <= T; n++) tab[n] *= k;
    return (profileCache[key] = { tab: tab, max: cap });
  }

  // gera o mapa R=dx, G=dy (128 = zero) e devolve { url, scale }
  function buildMap(w, h, r, bezel, strength) {
    var sc = Math.min(1, MAP_MAX / Math.max(w, h));
    var mw = Math.max(2, Math.round(w * sc));
    var mh = Math.max(2, Math.round(h * sc));
    var prof = profile(bezel, strength);
    var cv = document.createElement('canvas');
    cv.width = mw; cv.height = mh;
    var ctx = cv.getContext('2d');
    var img = ctx.createImageData(mw, mh);
    var px = img.data;
    var cx = w / 2, cy = h / 2;
    var bx = cx - r, by = cy - r; // meia-caixa do retangulo interno
    for (var j = 0; j < mh; j++) {
      var y = (j + 0.5) / sc - cy;
      for (var i = 0; i < mw; i++) {
        var x = (i + 0.5) / sc - cx;
        var o = (j * mw + i) * 4;
        var ax = Math.abs(x) - bx, ay = Math.abs(y) - by;
        var ox = Math.max(ax, 0), oy = Math.max(ay, 0);
        var len = Math.sqrt(ox * ox + oy * oy);
        var sd = len + Math.min(Math.max(ax, ay), 0) - r; // <0 dentro
        var dist = -sd; // distancia da borda para dentro
        var vx = 0, vy = 0;
        if (dist >= 0 && dist < bezel) {
          // direcao para dentro (oposta ao gradiente da SDF)
          var nx, ny;
          if (len > 0) { nx = ox / len * Math.sign(x); ny = oy / len * Math.sign(y); }
          else if (ax > ay) { nx = Math.sign(x); ny = 0; }
          else { nx = 0; ny = Math.sign(y); }
          var f = dist / bezel * T;
          var k = f | 0, fr = f - k;
          var d = prof.tab[k] * (1 - fr) + prof.tab[Math.min(T, k + 1)] * fr;
          var m = d / prof.max; // -1..1
          vx = -nx * m; vy = -ny * m; // amostra de dentro: puxa o fundo para a borda
        }
        px[o] = Math.round(128 + 127 * vx);
        px[o + 1] = Math.round(128 + 127 * vy);
        px[o + 2] = 128;
        px[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return { url: cv.toDataURL('image/png'), scale: 2 * prof.max };
  }

  // ---------- filtros SVG (reutilizados por tamanho) ----------
  var svg = null, filters = {}, uid = 0;

  function ensureSvg() {
    if (svg) return svg;
    svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
    document.body.appendChild(svg);
    return svg;
  }

  function acquire(key, w, h, r, bezel, strength) {
    var f = filters[key];
    if (f) { f.refs++; return f; }
    var m = buildMap(w, h, r, bezel, strength);
    var id = 'lg-' + (++uid);
    var flt = document.createElementNS(NS, 'filter');
    flt.setAttribute('id', id);
    flt.setAttribute('filterUnits', 'userSpaceOnUse');
    flt.setAttribute('primitiveUnits', 'userSpaceOnUse');
    flt.setAttribute('x', '0'); flt.setAttribute('y', '0');
    flt.setAttribute('width', w); flt.setAttribute('height', h);
    flt.setAttribute('color-interpolation-filters', 'sRGB');
    var fi = document.createElementNS(NS, 'feImage');
    fi.setAttribute('href', m.url);
    fi.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', m.url);
    fi.setAttribute('x', '0'); fi.setAttribute('y', '0');
    fi.setAttribute('width', w); fi.setAttribute('height', h);
    fi.setAttribute('preserveAspectRatio', 'none');
    fi.setAttribute('result', 'map');
    var dm = document.createElementNS(NS, 'feDisplacementMap');
    dm.setAttribute('in', 'SourceGraphic');
    dm.setAttribute('in2', 'map');
    dm.setAttribute('scale', m.scale.toFixed(2));
    dm.setAttribute('xChannelSelector', 'R');
    dm.setAttribute('yChannelSelector', 'G');
    flt.appendChild(fi); flt.appendChild(dm);
    ensureSvg().appendChild(flt);
    return (filters[key] = { id: id, node: flt, refs: 1, key: key });
  }

  function release(f) {
    if (!f || --f.refs > 0) return;
    if (f.node.parentNode) f.node.parentNode.removeChild(f.node);
    delete filters[f.key];
  }

  // ---------- elementos ----------
  var items = []; // { el, f, sig, timer }
  var ro = null, mo = null;

  function num(v, d) { var n = parseFloat(v); return isNaN(n) ? d : n; }

  function radiusOf(cs, w, h) {
    var raw = cs.borderTopLeftRadius || '0px';
    var v = parseFloat(raw);
    if (isNaN(v)) v = 0;
    if (/%$/.test(raw)) v = v / 100 * Math.min(w, h);
    return Math.max(0, Math.min(v, Math.min(w, h) / 2));
  }

  function measure(el) {
    var w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h) return null;
    var cs = getComputedStyle(el);
    var type = el.getAttribute('data-glass');
    var r = radiusOf(cs, w, h);
    var maxB = Math.max(2, Math.min(w, h) / 2);
    var bezel = Math.min(num(cs.getPropertyValue('--lg-bezel'), BEZEL[type] || 24), maxB);
    var strength = Math.max(0.1, num(cs.getPropertyValue('--lg-scale'), 1));
    return { w: w, h: h, r: Math.round(r * 10) / 10, bezel: Math.round(bezel * 10) / 10, s: strength };
  }

  function refractive(it) { return mode === 'refract' && !it.fallback; }

  function apply(it) {
    var el = it.el;
    if (!refractive(it)) {
      if (it.f) { release(it.f); it.f = null; it.sig = ''; }
      el.style.removeProperty('--lg-url');
      return;
    }
    var m = measure(el);
    if (!m) return;
    var sig = [m.w, m.h, m.r, m.bezel, m.s].join('|');
    if (sig === it.sig && it.f) return;
    var old = it.f;
    it.f = acquire(sig, m.w, m.h, m.r, m.bezel, m.s);
    it.sig = sig;
    el.style.setProperty('--lg-url', 'url(#' + it.f.id + ')');
    release(old);
  }

  function schedule(it, now) {
    clearTimeout(it.timer);
    if (now) apply(it);
    else it.timer = setTimeout(function () { apply(it); }, DEBOUNCE);
  }

  // elementos alem do limite caem para blur (lente tem prioridade)
  function assignBudget() {
    var order = items.slice().sort(function (a, b) {
      var la = a.el.getAttribute('data-glass') === 'lens' ? 0 : 1;
      var lb = b.el.getAttribute('data-glass') === 'lens' ? 0 : 1;
      return la - lb;
    });
    order.forEach(function (it, i) {
      it.fallback = i >= MAX_REFRACT;
      if (it.fallback) it.el.setAttribute('data-lg-fallback', '');
      else it.el.removeAttribute('data-lg-fallback');
    });
  }

  function register(el) {
    for (var i = 0; i < items.length; i++) if (items[i].el === el) return;
    var it = { el: el, f: null, sig: '', timer: 0, fallback: false };
    items.push(it);
    if (ro) ro.observe(el);
    if (mo) mo.observe(el, { attributes: true, attributeFilter: ['style', 'class', 'data-glass'] });
    bindPress(el);
    if (el.getAttribute('data-glass') === 'lens') bindDrag(el);
  }

  function find(el) { for (var i = 0; i < items.length; i++) if (items[i].el === el) return items[i]; return null; }

  // ---------- pressionar (mola + giro do realce) ----------
  function bindPress(el) {
    var on = function () { if (!noMotion()) el.setAttribute('data-pressed', ''); };
    var off = function () { el.removeAttribute('data-pressed'); };
    el.addEventListener('pointerdown', on);
    el.addEventListener('pointerup', off);
    el.addEventListener('pointercancel', off);
    el.addEventListener('lostpointercapture', off);
    el.addEventListener('pointerleave', off);
  }

  // ---------- arrastar a lente, com leve inercia ----------
  var dragState = new WeakMap();

  function bindDrag(el) {
    if (el.getAttribute('data-lg-drag') === 'off') return;
    var st = { x: 0, y: 0, tx: 0, ty: 0, ox: 0, oy: 0, raf: 0, last: 0, active: false, minX: 0, maxX: 0, minY: 0, maxY: 0 };
    dragState.set(el, st);
    el.style.touchAction = 'none';
    el.style.cursor = 'grab';

    function paint() { el.style.translate = st.x.toFixed(2) + 'px ' + st.y.toFixed(2) + 'px'; }

    function tick(now) {
      var dt = Math.min(48, now - (st.last || now));
      st.last = now;
      var k = noMotion() ? 1 : 1 - Math.exp(-dt / 55); // inercia: constante ~55ms
      st.x += (st.tx - st.x) * k;
      st.y += (st.ty - st.y) * k;
      paint();
      if (Math.abs(st.tx - st.x) > 0.1 || Math.abs(st.ty - st.y) > 0.1) {
        st.raf = requestAnimationFrame(tick);
      } else {
        st.x = st.tx; st.y = st.ty; paint();
        st.raf = 0; st.last = 0;
        if (!st.active) el.removeAttribute('data-moving');
      }
    }
    function kick() { if (!st.raf) st.raf = requestAnimationFrame(tick); }

    el.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      el.setPointerCapture(e.pointerId);
      st.active = true;
      var r = el.getBoundingClientRect();
      // limites: manter a lente dentro da janela
      st.minX = st.x - r.left; st.maxX = st.x + (innerWidth - r.right);
      st.minY = st.y - r.top; st.maxY = st.y + (innerHeight - r.bottom);
      st.ox = e.clientX - st.x; st.oy = e.clientY - st.y;
      el.setAttribute('data-moving', '');
      el.style.cursor = 'grabbing';
      e.preventDefault();
    });
    el.addEventListener('pointermove', function (e) {
      if (!st.active) return;
      st.tx = Math.max(st.minX, Math.min(st.maxX, e.clientX - st.ox));
      st.ty = Math.max(st.minY, Math.min(st.maxY, e.clientY - st.oy));
      kick();
    });
    function end(e) {
      if (!st.active) return;
      st.active = false;
      el.style.cursor = 'grab';
      try { el.releasePointerCapture(e.pointerId); } catch (_) { /* ja liberado */ }
      kick();
    }
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    // fixa a posicao imediatamente (usado por __lgFreeze)
    el.__lgSettle = function () {
      st.x = st.tx; st.y = st.ty; paint();
      cancelAnimationFrame(st.raf); st.raf = 0; st.last = 0;
    };
  }

  // ---------- API ----------
  function init(scope) {
    var base = scope || document;
    if (!document.body) return;
    var list = base.querySelectorAll ? base.querySelectorAll('[data-glass]') : [];
    if (!ro && window.ResizeObserver) {
      ro = new ResizeObserver(function (entries) {
        entries.forEach(function (en) { var it = find(en.target); if (it) schedule(it, !it.f); });
      });
    }
    if (!mo && window.MutationObserver) {
      mo = new MutationObserver(function (recs) {
        recs.forEach(function (r) {
          var it = find(r.target);
          if (it && r.attributeName !== 'style') schedule(it, false);
          else if (it && it.sig) schedule(it, false);
        });
      });
    }
    Array.prototype.forEach.call(list, function (el) {
      if (el === root) return;
      register(el);
    });
    assignBudget();
    items.forEach(function (it) { schedule(it, true); });
  }

  function refresh() {
    assignBudget();
    items.forEach(function (it) { it.sig = ''; schedule(it, true); });
  }

  // captura deterministica: sem transicoes, posicoes assentadas
  window.__lgFreeze = function () {
    root.classList.add('lg-frozen');
    items.forEach(function (it) {
      it.el.removeAttribute('data-pressed');
      if (it.el.__lgSettle) it.el.__lgSettle();
      schedule(it, true);
    });
  };

  var api = { init: init, refresh: refresh, mode: mode };
  window.LiquidGlass = api;

  if (window.matchMedia) {
    var mqt = matchMedia('(prefers-reduced-transparency: reduce)');
    if (mqt.addEventListener) mqt.addEventListener('change', function () {
      if (q && VALID[q]) return;
      api.mode = mode = detect();
      root.setAttribute('data-glass', mode);
      refresh();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(); });
  else init();
  window.addEventListener('load', refresh);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
})();
