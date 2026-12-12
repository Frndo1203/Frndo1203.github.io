/* Diagramas dos projetos: montagem ao entrar na tela, pacotes em loop, pausa fora da tela.
   Static / reduced-motion: quadro final, sem animacao. Placa do k8s-kafka abre em <dialog>. */
(function () {
  'use strict';
  var root = document.documentElement;
  var STATIC = root.classList.contains('is-static');
  var CAPTURE = root.classList.contains('capture');
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var plates = $$('.dplate');

  /* ---------- animacao (so sem static e sem reduced-motion) ---------- */
  function svgsOf(pl) { return $$('.dgm', pl); }
  function sync(pl) {
    svgsOf(pl).forEach(function (s) {
      if (pl._vis) {
        if (!s._go) { s.classList.remove('go'); void s.getBoundingClientRect(); s.classList.add('go'); s._go = 1; }
        s.classList.remove('paused');
      } else {
        s.classList.add('paused');
        if (pl._dlg && s._go) { s.classList.remove('go'); s._go = 0; } /* placa do dialog remonta ao reabrir */
      }
    });
  }
  if (!STATIC) {
    plates.forEach(function (pl) {
      pl._dlg = !!pl.closest('dialog');
      svgsOf(pl).forEach(function (s) { s.classList.add('anim', 'paused'); });
    });
    if (CAPTURE) {
      /* gravacao: nada anima sozinho; __seek(ms) posiciona as placas visiveis */
    } else if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { var pl = e.target; pl._vis = e.isIntersecting; sync(pl); });
      }, { rootMargin: '60px' });
      plates.forEach(function (pl) { io.observe(pl); });
    } else {
      plates.forEach(function (pl) { pl._vis = true; sync(pl); });
    }
  }

  /* seek deterministico (a gravacao chama __seek(ms) por quadro) */
  var prevSeek = window.__seek;
  window.__diagSeek = function (ms) {
    if (STATIC) return;
    plates.forEach(function (pl) {
      svgsOf(pl).forEach(function (s) {
        if (!s.getClientRects().length) return;
        s.classList.add('anim', 'go'); s.classList.remove('paused'); s._go = 1;
        s.getAnimations({ subtree: true }).forEach(function (a) { a.pause(); a.currentTime = ms; });
      });
    });
  };
  window.__seek = function (ms) { if (prevSeek) prevSeek(ms); window.__diagSeek(ms); };

  /* ---------- placa do archive (k8s-kafka) ---------- */
  $$('[data-dlg]').forEach(function (b) {
    var d = document.getElementById(b.dataset.dlg);
    if (!d || typeof d.showModal !== 'function') { b.hidden = true; return; }
    b.addEventListener('click', function () { d.showModal(); b.setAttribute('aria-expanded', 'true'); });
    d.addEventListener('close', function () { b.setAttribute('aria-expanded', 'false'); b.focus({ preventScroll: true }); });
    b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', 'false');
  });
  $$('dialog').forEach(function (d) {
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    $$('[data-close]', d).forEach(function (c) { c.addEventListener('click', function () { d.close(); }); });
  });
})();
