/* Runs before first paint. ?static=1 or prefers-reduced-motion gives html.st (final state, no motion).
   ?cap=1 is the deterministic capture mode used for screenshots and videos. */
(function () {
  var H = document.documentElement;
  H.classList.add('js');
  if (/[?&]static=1/.test(location.search) || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) H.classList.add('st');
  if (/[?&]cap=1/.test(location.search)) H.classList.add('cap');
})();
