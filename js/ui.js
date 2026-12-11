/* Page behaviour outside the tunnel: accordion, earlier-work filter, mobile menu, scroll reveals,
   count-up, positioning lines, ruler progress and the cursor plate. Moved from the locked mock. */
import { STATIC, $, $$, clamp, lerp } from './util.js';

export function initUI() {
/* accordion */
$$(".ah").forEach(function(b){b.addEventListener("click",function(){var it=b.parentNode,o=!it.classList.contains("open");it.classList.toggle("open",o);b.setAttribute("aria-expanded",o)})});
/* filter chips */
var rows=$$(".er"),fc=$$(".fchip"),cnt=$("#count"),ftimer;
fc.forEach(function(c){c.addEventListener("click",function(){
 fc.forEach(function(x){x.setAttribute("aria-pressed",x===c)});
 var f=c.getAttribute("data-f"),n=0;
 rows.forEach(function(r){var show=f==="all"||r.getAttribute("data-c")===f;if(show)n++;
  if(STATIC){r.hidden=!show;return}
  if(show){r.hidden=false;requestAnimationFrame(function(){r.classList.remove("hid")})}else{r.classList.add("hid")}});
 cnt.textContent=n+" of "+rows.length;
 if(!STATIC){clearTimeout(ftimer);ftimer=setTimeout(function(){rows.forEach(function(r){if(r.classList.contains("hid"))r.hidden=true})},320)}
})});
/* menu */
var nav=$("#nav");$("#menuBtn").addEventListener("click",function(){var o=nav.classList.toggle("open");this.setAttribute("aria-expanded",o)});
$$("#nav ul a").forEach(function(a){a.addEventListener("click",function(){nav.classList.remove("open")})});
/* reveals */
if(!STATIC&&"IntersectionObserver" in window){
 var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}})},{threshold:.12,rootMargin:"0px 0px -6% 0px"});
 $$(".rv").forEach(function(el){io.observe(el)});
}else{$$(".rv").forEach(function(el){el.classList.add("in")})}
/* count up */
function countUp(el){var n=+el.getAttribute("data-n"),s=el.getAttribute("data-s");if(STATIC){el.textContent=n+s;return}
 var t0=performance.now();(function f(t){var k=clamp((t-t0)/2200),v=Math.round(n*(1-Math.pow(1-k,3)));el.textContent=v+s;if(k<1)requestAnimationFrame(f)})(t0)}
if(!STATIC&&"IntersectionObserver" in window){
 $$(".v[data-n]").forEach(function(el){el.textContent="0"+el.getAttribute("data-s")});
 var io2=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){countUp(e.target);io2.unobserve(e.target)}})},{threshold:.5});
 $$(".v[data-n]").forEach(function(el){io2.observe(el)});
}
/* positioning draw */
var pg=$("#pgrid");if(!STATIC&&"IntersectionObserver" in window){var io3=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){pg.classList.add("in");io3.disconnect()}})},{threshold:.4});io3.observe(pg)}else pg.classList.add("in");
/* ruler progress */
var ruler=$("#ruler"),howEl=$("#how");
function rulerUpdate(){var r=howEl.getBoundingClientRect(),vh=innerHeight;ruler.style.setProperty("--pr",STATIC?1:clamp((vh*.85-r.top)/(vh*.55)).toFixed(3))}

/* ---------- CURSOR PLATE ---------- */
var plate=$("#plate"),fine=matchMedia("(hover:hover) and (pointer:fine)").matches&&innerWidth>700;
if(fine){
 var px=0,py=0,tx=0,ty=0,rot=0,vis=0,tv=0,raf2=0,lx=0;
 function ptick(){
  if(STATIC){px=tx;py=ty;rot=0}else{px=lerp(px,tx,.113);py=lerp(py,ty,.113);var vx=tx-px;rot=lerp(rot,clamp(vx*.12,-5,5),.141)}
  vis=STATIC?tv:lerp(vis,tv,.141);
  plate.style.opacity=vis.toFixed(3);
  plate.style.transform="translate3d("+(px+28)+"px,"+(py-125)+"px,0) rotate("+(STATIC?0:(-3+rot).toFixed(2))+"deg) scale("+(STATIC?1:(.82+.18*vis).toFixed(3))+")";
  if(Math.abs(tx-px)>.3||Math.abs(ty-py)>.3||Math.abs(tv-vis)>.01)raf2=requestAnimationFrame(ptick);else raf2=0}
 var er=$("#erows");
 rows.forEach(function(r){
  r.addEventListener("mouseenter",function(e){
   plate.querySelector(".pn").textContent=r.getAttribute("data-n");plate.querySelector(".py").textContent=r.getAttribute("data-y");plate.querySelector(".pc2").textContent=r.getAttribute("data-c");
   if(!tv){px=e.clientX;py=e.clientY;vis=0}tv=1;tx=e.clientX;ty=e.clientY;if(!raf2)raf2=requestAnimationFrame(ptick)});
  r.addEventListener("mouseleave",function(){tv=0;if(!raf2)raf2=requestAnimationFrame(ptick)});
 });
 er.addEventListener("mousemove",function(e){tx=e.clientX;ty=e.clientY;if(!raf2)raf2=requestAnimationFrame(ptick)});
}
addEventListener("scroll",rulerUpdate,{passive:true});addEventListener("resize",rulerUpdate);
rulerUpdate();
/* print: settle the parts that normally finish on scroll */
return function settleForPrint(){
 $$(".v[data-n]").forEach(function(el){el.textContent=el.getAttribute("data-n")+el.getAttribute("data-s")});
 pg.classList.add("in");rulerUpdate();
};
}
