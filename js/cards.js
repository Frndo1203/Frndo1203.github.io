/* Markup of one project card in the tunnel. Used by js/tunnel.js at run time and by build/prerender.mjs for the static print copy,
   so both produce the same string. p = {n,st,d,k,r,h,pend}, i = card index. */
import { esc } from './util.js';
import { diagSVG } from './diagrams.js';

export function cardHTML(p, i) {
  return '<div class="ft"><span class="idx">0'+(i+1)+' / 04</span><span class="chip"><i></i>'+esc(p.st)+'</span></div><div class="sp"></div><div class="seq"><div class="scopy"><div class="fn'+(p.n.length>9?' long':'')+'">'+esc(p.n)+'</div><div class="fx"><p class="fd">'+esc(p.d)+'</p><p class="fs">'+esc(p.k)+'</p>'+(p.r?'<div class="ff">'+(p.h?'<a class="pill" href="'+esc(p.h)+'" target="_blank" rel="noopener" tabindex="-1">'+esc(p.r)+'</a>':'<span class="pill"'+(p.pend?' data-pending="'+p.pend+'"':'')+'>'+esc(p.r)+'</span>')+'</div>':'')+'</div></div><div class="dg">'+diagSVG(i,false)+diagSVG(i,true)+'</div></div>';
}
