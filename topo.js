/* Topo da home (direcao B · Sangria v2). Monta as 3 ultimas pecas do Pitwall com o cursor [agent 01];
   as 8 primeiras ja aparecem no frame 0. Expoe window.__topo = { done, durationMs }.
   Estatico (?static=1), ?agents=0, ?capture=1 e prefers-reduced-motion: estado final, done=true, sem cursor. */
(function(){
'use strict';
var D=document,root=D.documentElement;
var topo=window.__topo={done:false,durationMs:0};
var mobileMQ=window.matchMedia('(max-width:760px)');
var DUR=mobileMQ.matches?2850:2650;
topo.durationMs=DUR;
if(root.classList.contains('is-static')||!root.classList.contains('topo-on')){topo.done=true;return}

var hero=D.getElementById('hero'),view=D.getElementById('tp-view'),cam=D.getElementById('tp-cam'),
    cursor=D.getElementById('tp-cursor'),logEl=D.getElementById('tp-log'),plate=cam.querySelector('.tp-plate');
var svgs=[].slice.call(plate.querySelectorAll('svg.dgm'));
var svg=null,nodes=[],edges=[],lis=[].slice.call(logEl.children),llm=null;
var AFTER=[2,3,4,5,6,7,8,8,8,9,10,11];
var FIRST=8;            /* v2: nos 0-7 ja montados no frame 0; o cursor so constroi 8, 9 e 10 */
var KP=.05,CAMMS=1500;  /* push desktop: 1.00 -> 1.05 -> 1.00 em 1,5 s */
var SAFE={l:28,r:2,t:20,b:24}; /* margem dentro da janela (descontado o fade da mascara) */
var U,OX,OY,CAMX,CAMY,CTV,VR,VBW,VBH,GB,FOC,SLIDE=0,HWIN=0,HFULL=0,MOB=false;
var sched=null,raf=0,vis=true,tNow=0,last=0,finished=false,paused=false;

function clamp(x,a,b){return x<a?a:x>b?b:x}
function eio3(s){s=clamp(s,0,1);return s<.5?4*s*s*s:1-Math.pow(-2*s+2,3)/2}
function eio2(s){s=clamp(s,0,1);return .5-.5*Math.cos(Math.PI*s)}
function eoc(s){s=clamp(s,0,1);return 1-Math.pow(1-s,3)}
function lerp(a,b,s){return a+(b-a)*s}
function dist(a,b){return Math.hypot(b.x-a.x,b.y-a.y)}

/* ---------- leitura da geometria ---------- */
function pickSvg(){for(var i=0;i<svgs.length;i++){if(getComputedStyle(svgs[i]).display!=='none')return svgs[i]}return svgs[0]}
function readSvg(){
  svg=pickSvg();var vb=svg.viewBox.baseVal;VBW=vb.width;VBH=vb.height;
  nodes=[].slice.call(svg.querySelectorAll('g.dn')).map(function(el,i){
    var tr=el.parentNode.transform.baseVal.getItem(0).matrix,nb=el.querySelector('.nb');
    var bx=+nb.getAttribute('x'),by=+nb.getAttribute('y'),bw=+nb.getAttribute('width'),bh=+nb.getAttribute('height');
    return {el:el,X:tr.e,Y:tr.f,bx:bx,by:by,bw:bw,bh:bh,cx:tr.e+bx+bw/2,cy:tr.f+by+bh/2,gx:tr.e+bx+16,gy:tr.f+by+13,idx:i,
      label:(lis[i]?lis[i].querySelector('.t').textContent:'')};
  });
  edges=[].slice.call(svg.querySelectorAll('g.de-g')).map(function(g,i){
    var p=g.querySelector('path.de'),ah=g.querySelector('path.ah');
    return {g:g,p:p,ah:ah,len:p.getTotalLength(),dot:p.classList.contains('dot'),stat:AFTER[i]<=FIRST};
  });
  if(nodes.length!==11||edges.length!==12)throw new Error('svg');
  llm=nodes[8].el;
  GB={l:1e9,r:-1e9,t:1e9,b:-1e9};
  nodes.forEach(function(n){GB.l=Math.min(GB.l,n.X+n.bx);GB.r=Math.max(GB.r,n.X+n.bx+n.bw);GB.t=Math.min(GB.t,n.Y+n.by);GB.b=Math.max(GB.b,n.Y+n.by+n.bh)});
  var f=[8,9,10].map(function(i){return nodes[i]});
  FOC={x:(f[0].cx+f[1].cx+f[2].cx)/3,y:(f[0].cy+f[1].cy+f[2].cy)/3};
}
function measure(){
  cam.style.transform='none';
  var hr=hero.getBoundingClientRect(),cr=cam.getBoundingClientRect(),sr=svg.getBoundingClientRect(),vr=view.getBoundingClientRect();
  CAMX=cr.left-hr.left;CAMY=cr.top-hr.top;OX=sr.left-cr.left;OY=sr.top-cr.top;U=sr.width/VBW;CTV=cr.top-vr.top;
  VR={l:vr.left-hr.left,t:vr.top-hr.top,r:vr.right-hr.left,b:vr.bottom-hr.top,vt:vr.top};
}
/* celular: o painel vira uma janela com altura fixa durante a construcao (borda numa folga entre nos);
   no fim a janela cresce ate a altura natural e o estado final fica igual ao estatico */
function setupWindow(){
  MOB=mobileMQ.matches;view.style.height='';SLIDE=0;HWIN=0;HFULL=0;
  measure();
  if(!MOB)return;
  HFULL=view.getBoundingClientRect().height;
  var py=function(y){return CTV+OY+y*U};
  var tgt=Math.min(HFULL,innerHeight-VR.vt-6),B=Math.floor(tgt);
  function ok(B){for(var i=0;i<FIRST;i++){var n=nodes[i],tp=py(n.Y+n.by),bt=py(n.Y+n.by+n.bh);if(tp-4<B&&bt+26>B)return false}return true}
  while(B>200&&!ok(B))B--;
  HWIN=B;
  var n8=nodes[8],n10=nodes[10];
  var need=py(n10.Y+n10.by+n10.bh)+30-HWIN,cap=py(Math.min(n8.Y+n8.by,nodes[9].Y+nodes[9].by))-22;
  SLIDE=Math.max(0,Math.min(need,cap));
  view.style.height=HWIN+'px';
  measure();
}

/* ---------- camera ---------- */
function camAt(t){
  var C={x:VBW/2,y:VBH/2};
  if(MOB){
    var E=sched?sched.tm.end:null,d=eio3(t/480);
    if(E&&t>E.tap1)d=1-eio2((t-E.tap1)/(E.ex1-E.tap1));
    return {k:1,fx:C.x,fy:C.y+d*SLIDE/U,b:d};
  }
  var s=clamp(t/CAMMS,0,1),b=.5-.5*Math.cos(2*Math.PI*s);
  return {k:1+KP*b,fx:lerp(C.x,FOC.x,.2*b),fy:lerp(C.y,FOC.y,.2*b),b:b};
}
function camT(c){
  var ax=OX+VBW/2*U,ay=OY+VBH/2*U;
  var T={x:ax-c.k*(OX+c.fx*U),y:ay-c.k*(OY+c.fy*U)};
  if(!MOB&&c.b>0){
    /* a camera nunca deixa o grafo sair da janela: limita o deslocamento pela caixa do grafo */
    var l=CAMX+T.x+c.k*(OX+GB.l*U),r=CAMX+T.x+c.k*(OX+GB.r*U),tp=CAMY+T.y+c.k*(OY+GB.t*U),bt=CAMY+T.y+c.k*(OY+GB.b*U),w=Math.min(1,c.b*4);
    T.x+=w*fitR(l,r,VR.l+SAFE.l,VR.r-SAFE.r);T.y+=w*fitR(tp,bt,VR.t+SAFE.t,VR.b-SAFE.b);
  }
  return T;
}
function fitR(a,b,lo,hi){var d1=lo-a,d2=hi-b;if(d1>d2)return (d1+d2)/2;return d1>0?d1:(d2<0?d2:0)}
function toScreen(x,y,c,T){return {x:CAMX+T.x+c.k*(OX+x*U),y:CAMY+T.y+c.k*(OY+y*U)}}
function scr(x,y,c){return toScreen(x,y,c,camT(c))}
function applyCam(c){var T=camT(c);cam.style.transform='translate('+T.x.toFixed(2)+'px,'+T.y.toFixed(2)+'px) scale('+c.k.toFixed(4)+')'}

/* ---------- agenda (tempos) e trajetoria do cursor ---------- */
function bez(P0,P1,curv,flip){
  var d=dist(P0,P1)||1,mx=(P0.x+P1.x)/2,my=(P0.y+P1.y)/2,nx=-(P1.y-P0.y)/d,ny=(P1.x-P0.x)/d;
  if(ny>0||(ny===0&&nx<0)){nx=-nx;ny=-ny}
  if(flip){nx=-nx;ny=-ny}
  var C={x:mx+nx*curv*d,y:my+ny*curv*d};
  return {P0:P0,C:C,P1:P1,at:function(s){var q=1-s;return {x:q*q*P0.x+2*q*s*C.x+s*s*P1.x,y:q*q*P0.y+2*q*s*C.y+s*s*P1.y}},
    tan:function(){var l=Math.hypot(P1.x-C.x,P1.y-C.y)||1;return {x:(P1.x-C.x)/l,y:(P1.y-C.y)/l}}};
}
function build(){
  var segs=[],t=0,nodeT=[],edgeT=[];
  var PICK=110,PICK0=300,ANT=30,CAR=400,ETR=35,EDR=110,TTR=180,TAP=90,HOLD=40,EXIT=MOB?380:200;
  for(var i=FIRST;i<11;i++){
    var n={pick0:t,pick1:t+(i===FIRST?PICK0:PICK)};t=n.pick1;
    n.ant0=t;n.ant1=t+ANT;t=n.ant1;
    n.car0=t;n.carA=t+CAR*.68;n.carO=t+CAR*.85;n.car1=t+CAR;t=n.car1;
    n.land=n.carA;nodeT[i]=n;
    for(var e=0;e<12;e++){if(AFTER[e]===i+1){
      var ed={tr0:t,tr1:t+ETR,d0:t+ETR,d1:t+ETR+EDR};t=ed.d1;edgeT.push({e:e,t:ed});
    }}
  }
  var end={tr0:t,tr1:t+TTR,tap0:t+TTR,tap1:t+TTR+TAP,ex0:t+TTR+TAP+HOLD,ex1:t+TTR+TAP+HOLD+EXIT};
  return {nodeT:nodeT,edgeT:edgeT,end:end,total:end.ex1};
}
function norm(v){var l=Math.hypot(v.x,v.y);return {x:v.x/l,y:v.y/l}}
function prepare(){
  var tm=build();sched={tm:tm,segs:[]};     /* camAt ja precisa de tm.end no celular */
  DUR=tm.total;topo.durationMs=DUR;
  var ctr=function(i){return {x:nodes[i].cx,y:nodes[i].cy}};
  function dirOf(n){
    if(MOB)return norm({x:1,y:.18});
    var r=n.cy/VBH;
    if(r<.3)return norm({x:.35,y:-1});
    if(r>.7)return norm({x:.4,y:1});
    return norm({x:1,y:.12});
  }
  function outside(n,off,t0,t1){
    for(var tt=t0;tt<=t1;tt+=60){
      var c=camAt(tt),a=scr(n.X+n.bx+off.x,n.Y+n.by+off.y,c),b=scr(n.X+n.bx+off.x+n.bw,n.Y+n.by+off.y+n.bh,c);
      if(!(b.x<VR.l-14||a.x>VR.r+14||b.y<VR.t-14||a.y>VR.b+14))return false;
    }
    return true;
  }
  var segs=[],pos=null;
  function seg(t0,t1,fn){segs.push({t0:t0,t1:t1,fn:fn});pos=fn(1)}
  var G=function(n){return {x:n.gx,y:n.gy}};
  for(var i=FIRST;i<11;i++){
    let n=nodes[i],T=tm.nodeT[i],d=dirOf(n),g=G(n),m=60;
    n.dir=d;
    while(m<4000){var off={x:d.x*m,y:d.y*m};if(outside(n,off,0,T.ant0+10))break;m+=24}
    n.O={x:d.x*(m+10),y:d.y*(m+10)};
    let g0={x:g.x+n.O.x,y:g.y+n.O.y};
    if(pos===null)pos={x:g0.x+d.x*220+140,y:g0.y+d.y*220};
    (function(P0,P1){var b=bez(P0,P1,.1,i%2===1);seg(T.pick0,T.pick1,function(s){return b.at(eio3(s))})})(pos,g0);
    let kk=camAt(T.ant0).k,rec=16/(U*kk),cd={x:g.x-g0.x,y:g.y-g0.y},cl=Math.hypot(cd.x,cd.y)||1;cd={x:cd.x/cl,y:cd.y/cl};
    let gb={x:g0.x-cd.x*rec,y:g0.y-cd.y*rec};
    (function(P0,P1){seg(T.ant0,T.ant1,function(s){var e=eoc(s);return {x:lerp(P0.x,P1.x,e),y:lerp(P0.y,P1.y,e)}})})(g0,gb);
    let b2=bez(gb,g,.2,i%2===0),tg=b2.tan(),ov=7/(U*camAt(T.carA).k);
    seg(T.car0,T.carA,function(s){return b2.at(eio3(s))});
    seg(T.carA,T.carO,function(s){var o=ov*eoc(s);return {x:g.x+tg.x*o,y:g.y+tg.y*o}});
    seg(T.carO,T.car1,function(s){var o=ov*(1-eio2(s));return {x:g.x+tg.x*o,y:g.y+tg.y*o}});
    n.T=T;n.G=g;n.ov=ov;
    tm.edgeT.forEach(function(E){
      if(AFTER[E.e]!==i+1)return;
      var ed=edges[E.e],t=E.t,p0=ed.p.getPointAtLength(0),P0={x:p0.x,y:p0.y};
      var bb=bez(pos,P0,.12,false);
      seg(t.tr0,t.tr1,function(s){return bb.at(eio2(s))});
      (function(ed){seg(t.d0,t.d1,function(s){var q=ed.p.getPointAtLength(ed.len*eio2(s));return {x:q.x,y:q.y}})})(ed);
      ed.t=t;
    });
  }
  var L=nodes[8],tp={x:L.cx+10,y:L.cy+6},E=tm.end,exitP={x:VBW+420,y:-120};
  var bt=bez(pos,tp,.16,false);
  seg(E.tr0,E.tr1,function(s){return bt.at(eio3(s))});
  seg(E.tap0,E.tap1,function(){return tp});
  seg(E.tap1,E.ex0,function(){return tp});
  var bx=bez(tp,exitP,.2,true);
  seg(E.ex0,E.ex1,function(s){return bx.at(eio2(s))});
  sched={segs:segs,tm:tm,start:segs[0].fn(0)};
  return sched;
}

/* ---------- render ---------- */
function cursorAt(t){
  var s=sched.segs;if(t<=s[0].t0)return s[0].fn(0);
  for(var i=s.length-1;i>=0;i--){if(t>=s[i].t0){var q=s[i];var u=q.t1>q.t0?clamp((t-q.t0)/(q.t1-q.t0),0,1):1;return q.fn(u)}}
  return s[0].fn(0);
}
function dotDash(len,L){
  var out=[],a=0;
  while(a<L){var seg=Math.min(2,L-a);out.push(seg.toFixed(2));out.push(Math.max(0,a+8-(a+seg)).toFixed(2));a+=8}
  out.push('0','4000');return out.join(' ');
}
function render(t){
  var c=camAt(t);applyCam(c);
  var tm=sched.tm,cp=cursorAt(t),i;
  if(MOB&&HWIN&&HFULL){var E0=tm.end,r=t>E0.tap1?eio2((t-E0.tap1)/(E0.ex1-E0.tap1)):0;view.style.height=(HWIN+(HFULL-HWIN)*r).toFixed(1)+'px'}
  for(i=FIRST;i<11;i++){
    var n=nodes[i],T=n.T,ox=0,oy=0,lift=0;
    if(t<T.ant0){ox=n.O.x;oy=n.O.y}
    else if(t<T.car1){ox=cp.x-n.G.x;oy=cp.y-n.G.y}
    if(t>=T.ant0&&t<T.carO)lift=eoc((t-T.ant0)/(60));
    else if(t>=T.carO&&t<T.car1+90)lift=1-eio2((t-T.carO)/(T.car1+90-T.carO));
    lift=clamp(lift,0,1);
    n.el.style.transform='translate('+ox.toFixed(2)+'px,'+oy.toFixed(2)+'px) scale('+(1+.05*lift).toFixed(4)+')';
    n.el.style.transformBox='fill-box';n.el.style.transformOrigin='center';
    n.el.style.filter=lift>.02?'drop-shadow(0 '+(7*lift).toFixed(1)+'px '+(9*lift).toFixed(1)+'px rgba(0,0,0,.55))':'';
  }
  for(i=0;i<12;i++){
    var ed=edges[i];if(ed.stat)continue;
    var p=ed.t?clamp((t-ed.t.d0)/(ed.t.d1-ed.t.d0),0,1):0,e=eio2(p);
    if(ed.dot){ed.p.style.strokeDasharray=dotDash(ed.len,ed.len*e);ed.p.style.opacity=p>0?1:0}
    else{ed.p.style.strokeDasharray='1';ed.p.style.strokeDashoffset=(1-e).toFixed(4);ed.p.style.opacity=p>0?1:0}
    ed.ah.style.opacity=clamp((p-.82)/.18,0,1).toFixed(3);
  }
  llm.classList.toggle('pre',t<tm.end.tap0);
  /* log: os 8 primeiros ja prontos (calmos); so os 3 ultimos digitam e acendem */
  var cur=-1;
  for(i=FIRST;i<11;i++){
    var T2=nodes[i].T,li=lis[i],k=Math.floor((t-T2.land)/17);
    if(k>=0){cur=i;li.style.opacity=1;li.lastChild.textContent=nodes[i].label.slice(0,Math.min(k,nodes[i].label.length))}
    else{li.style.opacity=0}
  }
  for(i=FIRST;i<11;i++)lis[i].classList.toggle('cur',i===cur&&t<tm.end.ex0);
  var sp=scr(cp.x,cp.y,c),press=t>=tm.end.tap0&&t<tm.end.tap1?.78:1,
      op=Math.min(clamp(t/120,0,1),t<tm.end.ex1-110?1:clamp((tm.end.ex1-t)/110,0,1));
  cursor.style.transform='translate('+sp.x.toFixed(1)+'px,'+sp.y.toFixed(1)+'px)';
  cursor.style.opacity=op;cursor.firstChild.style.transform='scale('+press+')';
}

/* ---------- ciclo ---------- */
function clearStyles(){
  nodes.forEach(function(n){n.el.style.transform='';n.el.style.transformBox='';n.el.style.transformOrigin='';n.el.style.filter=''});
  edges.forEach(function(e){e.p.style.strokeDasharray='';e.p.style.strokeDashoffset='';e.p.style.opacity='';e.ah.style.opacity=''});
  llm.classList.remove('pre');cam.style.transform='';view.style.height='';
  lis.forEach(function(li,i){li.style.opacity='';li.classList.remove('cur');li.lastChild.textContent=nodes[i].label});
  cursor.style.opacity=0;
}
function finish(){
  if(finished)return;finished=true;cancelAnimationFrame(raf);
  clearStyles();root.classList.add('tp-armed');
  svgs.forEach(function(s){s.classList.add('pk')});
  D.documentElement.classList.add('tp-built');
  topo.done=true;
}
function frame(ts){
  raf=0;if(finished)return;
  if(!last)last=ts;var dt=Math.min(ts-last,50);last=ts;
  if(!paused&&vis)tNow+=dt;
  if(tNow>=DUR){render(DUR);finish();return}
  render(tNow);
  if(vis&&!paused)raf=requestAnimationFrame(frame);
}
function kick(){if(!raf&&!finished){last=0;raf=requestAnimationFrame(frame)}}

function start(){
  readSvg();setupWindow();
  prepare();
  render(0);
  root.classList.add('tp-armed');
  svgs.forEach(function(s){s.classList.remove('pk')});
  if('IntersectionObserver' in window){
    new IntersectionObserver(function(es){
      vis=es[0].isIntersecting;
      svgs.forEach(function(s){s.classList.toggle('paused',!vis)});
      if(vis)kick();
    },{threshold:0}).observe(view);
  }
  var rto=0;
  window.addEventListener('resize',function(){
    clearTimeout(rto);rto=setTimeout(function(){
      if(finished)return;var tt=tNow;
      try{cam.style.transform='none';setupWindow();prepare();render(Math.min(tt,DUR))}catch(e){finish()}
    },120);
  });
  kick();
}
topo._seek=function(ms){paused=true;cancelAnimationFrame(raf);raf=0;if(!sched||finished)return;tNow=ms;render(ms)};
topo._pause=function(){paused=true;cancelAnimationFrame(raf);raf=0};
try{start()}catch(err){
  try{if(nodes.length)clearStyles()}catch(e2){}
  finished=true;root.classList.add('tp-armed');topo.done=true;if(cursor)cursor.style.display='none';
}
})();
