/* The tunnel: perspective stage, background planes, the four project cards (assembly timeline driven by t),
   camera table, scroll progress and render loop. Moved from the locked mock; numbers and timings unchanged.
   The four projects are read back from the #pcards markup so the text lives in one place. */
import { H, STATIC, CAP, $, $$, clamp, sm, eio, lerp, esc } from './util.js';
import { diagSVG, ixUpdate } from './diagrams.js';

export function initTunnel() {
var PROJ=$$("#pcards .pc").map(function(a){var r=$(".rn",a);return {n:$("h3",a).textContent,st:$(".chip",a).textContent,d:$("p",a).textContent,k:$(".stk",a).textContent,r:r?r.textContent:"",h:r&&$("a",r)?$("a",r).getAttribute("href"):"",pend:r&&r.getAttribute("data-pending")||""}});
var htEl=$("#htxt"),nmEl=$("#hname"),sdEl=$("#hside"),hintEl=$("#hint"),fogEl=$(".fog"),cntEl=$("#cnt"),plineEl=$("#pline"),endEl=$("#endtxt");
var tunnel=$("#top"),stage=$("#stage"),world=$("#world");
var mobile=false,SW=1440,SH=828,D=7600,Sfull=1;

/* background planes: [name, meta, spec]; early ones given by screen rest pos (sx,sy,z), later by world pos */
var BG=[
 ["universal_lakehouse","2024 · Lakehouse",{sx:-520,sy:-195,z:-450,ry:30,rx:-6}],
 ["bigdata-infra-k8s","2023 · Kubernetes",{sx:530,sy:-262,z:-1000,ry:-30,rx:-5}],
 ["llm_data_engineering","2024 · Lakehouse",{sx:-598,sy:-10,z:-1700,ry:34,rx:0}],
 ["k8s-kafka","2022 · Kubernetes",{sx:604,sy:70,z:-1900,ry:-34,rx:0}],
 ["data-platform","2022 · Cloud",{sx:-255,sy:-315,z:-2400,ry:18,rx:8}],
 ["AWS-CDK","2022 · Cloud",{sx:262,sy:-322,z:-2600,ry:-18,rx:8}],
 ["Azure-Data-Lake","2022 · Cloud",{wx:-760,wy:300,z:-3300,ry:34,rx:-8}],
 ["Forge","Project",{wx:-560,wy:-60,z:-3620,ry:28,rx:0}],
 ["universal_lakehouse","2024 · Lakehouse",{wx:780,wy:-290,z:-3940,ry:-34,rx:8}],
 ["pokemon-tcg","Project",{wx:570,wy:70,z:-4260,ry:-28,rx:0}],
 ["k8s-kafka","2022 · Kubernetes",{wx:-800,wy:-260,z:-4580,ry:34,rx:8}],
 ["Pitwall","Project",{wx:-580,wy:130,z:-4900,ry:28,rx:-4}],
 ["llm_data_engineering","2024 · Lakehouse",{wx:760,wy:310,z:-5220,ry:-34,rx:-8}],
 ["financas","Project",{wx:560,wy:-130,z:-5540,ry:-28,rx:4}],
 ["data-platform","2022 · Cloud",{wx:-740,wy:240,z:-5860,ry:34,rx:-8}],
 ["AWS-CDK","2022 · Cloud",{wx:-560,wy:-80,z:-6180,ry:28,rx:0}],
 ["bigdata-infra-k8s","2023 · Kubernetes",{wx:790,wy:-250,z:-6500,ry:-34,rx:8}],
 ["AWS-CDK","2022 · Cloud",{wx:-770,wy:-300,z:-7140,ry:34,rx:8}]
];
/* featured planes: wall pos (world) */
var FEAT=[
 {wx:1330,wy:-560,ry:-34,rx:6,st:{sx:-250,sy:-300,ez:-900,ry:20,rx:6}},
 {wx:-960,wy:-250,ry:34,rx:4,st:{sx:250,sy:-300,ez:-900,ry:-20,rx:6}},
 {wx:980,wy:260,ry:-34,rx:-6,st:{sx:-590,sy:110,ez:-900,ry:26,rx:-4}},
 {wx:-1000,wy:240,ry:34,rx:-6,st:{sx:590,sy:60,ez:-900,ry:-26,rx:-4}}
];
var WIN0=.12,WINL=.24,WSTEP=.19,OPEN_START=.24,EXIT_START=.82;
var bgEls=[],ftEls=[];
function build(){
 world.innerHTML="";bgEls=[];ftEls=[];
 var nbg=innerWidth<=700?10:18;
 BG.slice(0,nbg).forEach(function(b,i){var e=document.createElement("div");e.className="pl";e.innerHTML='<span class="i">'+String(i+1).padStart(2,"0")+'</span><span class="n">'+esc(b[0])+'</span><span class="m">'+esc(b[1])+'</span>';world.appendChild(e);bgEls.push({e:e,s:b[2]})});
 PROJ.forEach(function(p,i){var e=document.createElement("div");e.className="pl f";
  e.innerHTML='<div class="ft"><span class="idx">0'+(i+1)+' / 04</span><span class="chip"><i></i>'+esc(p.st)+'</span></div><div class="sp"></div><div class="seq"><div class="scopy"><div class="fn'+(p.n.length>9?' long':'')+'">'+esc(p.n)+'</div><div class="fx"><p class="fd">'+esc(p.d)+'</p><p class="fs">'+esc(p.k)+'</p>'+(p.r?'<div class="ff">'+(p.h?'<a class="pill" href="'+esc(p.h)+'" target="_blank" rel="noopener" tabindex="-1">'+esc(p.r)+'</a>':'<span class="pill"'+(p.pend?' data-pending="'+p.pend+'"':'')+'>'+esc(p.r)+'</span>')+'</div>':'')+'</div></div><div class="dg">'+diagSVG(i,false)+diagSVG(i,true)+'</div></div>';
  world.appendChild(e);ftEls.push({e:e,f:FEAT[i],i:i,a:e.querySelector("a.pill")})});
}
/* camera table (slows while a case is open) */
var N=1600,TAB=new Float32Array(N+1);
function envAt(p){var m=0;for(var i=0;i<4;i++){var t=(p-(WIN0+WSTEP*i))/WINL;if(t>0&&t<1){var v=sm(.2,.4,t)*(1-sm(EXIT_START,EXIT_START+.12,t));if(v>m)m=v}}return m}
(function(){var a=0;TAB[0]=0;for(var i=1;i<=N;i++){a+=1-.8*envAt((i-.5)/N);TAB[i]=a}for(var j=1;j<=N;j++)TAB[j]/=a})();
function cenAt(p){var m=0;for(var i=0;i<4;i++){var t=(p-(WIN0+WSTEP*i))/WINL;if(t>0&&t<1){var v=sm(OPEN_START-.06,OPEN_START+.02,t)*(1-sm(EXIT_START-.02,EXIT_START+.1,t));if(v>m)m=v}}return m}
function camT(p){var x=clamp(p)*N,i=Math.floor(x),f=x-i;if(i>=N)return 1;return TAB[i]+(TAB[i+1]-TAB[i])*f}

function measure(){
 mobile=innerWidth<=700;SW=stage.clientWidth;SH=stage.clientHeight;
 var fw,fh;
 if(mobile){fw=SW-40;fh=Math.min(SH*.9,fw*1.9)}else{fw=Math.min(SW*.78,SH*.82*(380/236));fh=fw*(236/380)}
 H.style.setProperty("--fw",fw+"px");H.style.setProperty("--fh",fh+"px");
 stage.dataset.fw=fw;stage.dataset.fh=fh;
}
var cur=0,tgt=0,mx=0,my=0,tmx=0,tmy=0;
function progress(){var r=tunnel.getBoundingClientRect(),h=tunnel.offsetHeight-stage.offsetHeight;return h>0?clamp(-r.top/h):0}

function render(p){
 var cam=D*camT(p),fw=+stage.dataset.fw,fh=+stage.dataset.fh;
 var wxs=mobile?.2:clamp(SW/1440,.7,1),wys=mobile?.92:clamp(SH/828,.7,1.1);
 var openEnv=envAt(p);
 var cenEnv=cenAt(p);
 var bgScale=mobile?.5:1;
 /* intro text */
 var intro=STATIC?1:1-sm(.07,.14,p);
 var ty=(1-intro)*-30;
 var ht=htEl,nm=nmEl,sd=sdEl,hint=hintEl;
 ht.style.opacity=intro;ht.style.transform=(mobile?"":"translateY(-62%) ")+"translateY("+ty+"px)";
 nm.style.opacity=intro;nm.style.transform="translateY("+(-ty*.8)+"px)";
 sd.style.opacity=intro;sd.style.transform="translateY("+(-ty*.8)+"px)";
 hint.style.opacity=.8*intro;fogEl.style.opacity=intro;
/* once the intro has faded, its boxes must not catch clicks meant for the open card behind them */
 var ipe=intro>.05?"":"none";ht.style.pointerEvents=ipe;nm.style.pointerEvents=ipe;sd.style.pointerEvents=ipe;
 /* parallax */
 stage.style.perspectiveOrigin=(50+mx*2.2).toFixed(2)+"% "+(50+my*2.2).toFixed(2)+"%";
 /* bg planes */
 bgEls.forEach(function(o,i){
  var s=o.s,x,y,z=s.z;
  var f0=900/(900-z);
  if(s.sx!=null){x=s.sx/f0;y=s.sy/f0}else{x=s.wx;y=s.wy}
  if(mobile){x=x*wxs;y=y*.3+30}else{x*=wxs;y*=wys}
  var ez=z+cam;
  var far=sm(-4800,-3400,ez),near=1-sm(120,520,ez);
  var front=0;for(var q=0;q<4;q++){var tq=(p-(WIN0+WSTEP*q))/WINL;if(tq>0&&tq<1)front=Math.max(front,sm(.04,.14,tq)*(1-sm(.86,.97,tq)))}
  var op=.6*far*near*(1-Math.max(sm(-160,-20,ez),front)*.96);
  var bl=clamp((-ez-1200)/1400)*2.4;
  o.e.style.opacity=op<.003?0:op.toFixed(3);
  o.e.style.filter=bl>.15?"blur("+bl.toFixed(1)+"px)":"none";
  o.e.style.transform="translate3d("+x.toFixed(1)+"px,"+y.toFixed(1)+"px,"+ez.toFixed(1)+"px) rotateY("+s.ry+"deg) rotateX("+s.rx+"deg)";
  o.e.style.visibility=op<.003?"hidden":"visible";
 });
 /* featured planes */
 var s0=(mobile?190:440)/fw;
 var S=1;
 var cntIdx=0;
 ftEls.forEach(function(o,i){
  var F=o.f,e=o.e,start=WIN0+WSTEP*i,t=(p-start)/WINL;
  var x,y,ez,ry,rx,sc,op,ex=0,front=STATIC&&i===0,bt=0,bd=0,dn=0,dp=0,pkt=0,ip=0;
  var zw=-1000-D*camT(start);
  if(STATIC){
   var st=F.st,f=900/(900-st.ez);x=st.sx/f*(mobile?.22:wxs);y=st.sy/f*(mobile?.9:wys);ez=st.ez;ry=st.ry;rx=st.rx;sc=s0*(mobile?1.0:.68);op=i===0?.98:0;
   if(i===0){f=1;ez=0;x=mobile?104:SW*.255;y=mobile?62:-SH*.3;ry=mobile?-12:-16;rx=4;sc=mobile?.3:.36}
   if(mobile&&i>0){var mp=[[-70,-176],[78,-206],[-84,230-70],[80,170-60]][i];x=mp[0];y=mp[1]}
  }else{
   var wx=F.wx*(mobile?.2:wxs),wy=mobile?F.wy*.3+30:F.wy*wys;
   var nat=zw+cam;
   if(t<=0){x=wx;y=wy;ez=nat;ry=F.ry;rx=F.rx;sc=s0;op=.9*sm(-3300,-2300,ez);
    /* a card waiting on the wall fades while another card is open in front, like the dark planes do */
    var fr=0;for(var q=0;q<4;q++){if(q===i)continue;var tq=(p-(WIN0+WSTEP*q))/WINL;if(tq>0&&tq<1)fr=Math.max(fr,sm(.04,.14,tq)*(1-sm(.86,.97,tq)))}
    op*=1-fr}
   else if(t<1){
    if(t<OPEN_START){var k=eio(t/OPEN_START);x=wx*(1-k);y=wy*(1-k);ez=nat*(1-k);ry=F.ry*(1-k);rx=F.rx*(1-k);sc=lerp(s0,1,k);op=.9+.1*k}
    else if(t<EXIT_START){x=0;y=0;ez=0;ry=0;rx=0;sc=1+.02*((t-OPEN_START)/(EXIT_START-OPEN_START));op=1}
    else{var u=eio((t-EXIT_START)/(1-EXIT_START)),dir=F.wx>0?1:-1;
     /* exit: slides sideways (away from the wall it came from), recedes a little and shrinks; never rushes the camera */
     x=-dir*u*(SW*.72+(mobile?fw:fw)*.62);y=-u*SH*.06;ez=-u*520;ry=-dir*u*22;rx=0;sc=lerp(1.02,.78,u);op=1-sm(.72,1,u)}
    ex=0;front=t>=OPEN_START&&t<EXIT_START+.1;
    /* build-up sequence (driven by window progress t, deterministic in capture) */
    var bt=sm(.10,.20,t), bd=sm(.25,.33,t), ip=clamp((t-.34)/.14);
    dn=sm(.47,.64,t); dp=sm(.49,.68,t);
    pkt=sm(.66,.80,t);
   }else{x=0;y=0;ez=900;ry=0;rx=0;sc=1;op=0}
   if(t>0&&t<1&&envAt(p)>0)cntIdx=i;
  }
  e.style.opacity=op<.003?0:op.toFixed(3);
  e.style.visibility=op<.003?"hidden":"visible";
  e.style.transform="translate3d("+x.toFixed(1)+"px,"+y.toFixed(1)+"px,"+ez.toFixed(1)+"px) rotateY("+ry.toFixed(2)+"deg) rotateX("+rx.toFixed(2)+"deg) scale("+sc.toFixed(4)+")";
  e.style.setProperty("--ex",ex.toFixed(3));
  e.style.setProperty("--to","1");
  if(STATIC){bt=1;bd=1;dn=1;dp=1;pkt=0;ip=0}
  if(t>0&&t<1){var sv=e.querySelector(mobile?".dmob":".ddesk");if(sv)ixUpdate(sv,ip)}
  e.style.setProperty("--bt",bt.toFixed(3));e.style.setProperty("--bd",bd.toFixed(3));
  e.style.setProperty("--dn",dn.toFixed(3));e.style.setProperty("--dp",dp.toFixed(3));
  e.style.setProperty("--pkt",pkt.toFixed(3));
  e.style.setProperty("--po",(STATIC?0:1).toFixed(3));
  e.classList.toggle("front",front);
  /* the tunnel pill is a link only while its card is open in front; otherwise it is out of the tab order */
  var live=front&&!STATIC&&op>.9;
  e.classList.toggle("live",live);
  if(o.a)o.a.tabIndex=live?0:-1;
 });
 if(!STATIC){
  var idx=clamp(Math.floor((p-WIN0+.02)/WSTEP),0,3);
  cntEl.innerHTML="0"+(idx+1)+" <i>/ 04</i>";
  plineEl.style.transform="scaleX("+p.toFixed(4)+")";
  var ee=sm(.93,.985,p);
  var et=endEl;et.style.opacity=ee;et.style.transform="translateY("+(-50+(1-ee)*6)+"%)";et.style.pointerEvents=ee>.6?"auto":"none";
 }
}
window.__tunnelRender=function(){cur=tgt=STATIC?0:progress();render(cur)};
function loop(){
 if(STATIC){requestAnimationFrame(loop);return}
 tgt=progress();
 var d=tgt-cur;
 var pm=(!CAP&&!STATIC)?.085:1;
 mx=lerp(mx,tmx,.08);my=lerp(my,tmy,.08);
 if(Math.abs(d)>1e-5||Math.abs(tmx-mx)>.002||Math.abs(tmy-my)>.002){cur+=d*pm;if(Math.abs(tgt-cur)<1e-5)cur=tgt;render(cur)}
 requestAnimationFrame(loop);
}
function init(){
 build();measure();
 if(STATIC){render(0);return}
 cur=tgt=progress();render(cur);
 if(CAP){addEventListener("scroll",function(){window.__tunnelRender()},{passive:true});}
 else{
  if(matchMedia("(hover:hover) and (pointer:fine)").matches&&!mobile){stage.addEventListener("mousemove",function(e){var r=stage.getBoundingClientRect();tmx=(e.clientX-r.left)/r.width*2-1;tmy=(e.clientY-r.top)/r.height*2-1});stage.addEventListener("mouseleave",function(){tmx=tmy=0})}
  requestAnimationFrame(loop);
 }
}
var rt;addEventListener("resize",function(){clearTimeout(rt);rt=setTimeout(function(){var wasM=mobile;measure();if(wasM!==mobile||bgEls.length!==(innerWidth<=700?10:18))build();if(STATIC)render(0);else{cur=progress();render(cur)}},100)});
init();
}
