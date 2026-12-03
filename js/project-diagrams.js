/* Project diagrams: lights each node and edge in data order (data-step), 8 s loop.
   Ported from the frozen spec (pagina-completa-v2.html). Static, reduced motion and
   no-JS keep the full diagram drawn by CSS, so this script just returns.
   Each figure carries a dummy WAAPI animation (_diagAnim) so captures can pause it
   and set currentTime. */
(function(){
  var root=document.documentElement;
  if(root.classList.contains('is-static')) return;
  if(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if(!root.classList.contains('js')) return;

  var LOOP=8000, HOLD=0.22;
  function run(diag){
    var steps=+diag.getAttribute('data-steps')||1;
    var parts=[].slice.call(diag.querySelectorAll('.pnode,.pedge'));
    var active=1-HOLD;
    function frame(t){
      var p=(t%LOOP)/LOOP;
      parts.forEach(function(el){
        var s=+el.getAttribute('data-step')||1;
        var a=((s-1)/steps)*active, b=(s/steps)*active;
        el.classList.toggle('is-on', p>=a && p<b);
      });
    }
    var dummy=diag.animate([{opacity:1},{opacity:1}],{duration:LOOP,iterations:Infinity});
    dummy.currentTime=0;
    var origPause=dummy.pause.bind(dummy);
    dummy.pause=function(){ origPause(); frame(dummy.currentTime||0); };
    Object.defineProperty(diag, '_diagAnim', {value:dummy});
    requestAnimationFrame(function loop(){
      frame(dummy.currentTime||0);
      requestAnimationFrame(loop);
    });
  }
  document.querySelectorAll('.pdiag').forEach(run);
})();
