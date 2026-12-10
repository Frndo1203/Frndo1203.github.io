/* Card architecture diagrams: layout, edges, nodes with icons, themed intros. Moved from the locked mock unchanged,
   except icons now come from assets/icons via icons.js.
   Node sub-labels of Forge and financas are not from a README (repos are private): data-pending="verificar-forge" / "verificar-financas". */
import { ICON } from './icons.js';
import { esc, lerp } from './util.js';

var DIAG=[
 /* Pitwall — README: fault injector -> lab pipeline -> evidence bundle -> LLM agent -> root cause + diff -> human */
 {cols:4,gx:60,gy:38,nh:72,fs:17.5,mnh:76,
  /* mw = the sub-label split in two lines on mobile, where one line would touch the node edge at 14px */
  nodes:[
  {id:"fa",l:"FastAPI mocks",s:"billing · CRM · events",i:"fastapi",c:0,r:0,st:1,m:[0,0]},
  {id:"py",l:"Python ingestion",s:"raw tables + DLQ",c:1,r:0,st:2,m:[1,0]},
  {id:"af",l:"Airflow 3",s:"LocalExecutor · Docker",mw:["LocalExecutor ·","Docker"],i:"airflow",c:2,r:0,st:3,m:[1,1]},
  {id:"dq",l:"DLQ table",s:"corrupt payloads",k:"s",c:1,r:1,st:3},
  {id:"dd",l:"DuckDB",s:"stands in for BigQuery",mw:["stands in for","BigQuery"],i:"duckdb",c:3,r:0,st:4,m:[0,1]},
  {id:"db",l:"dbt",s:"models · tests",i:"dbt",c:3,r:1,st:5,m:[0,2]},
  {id:"ag",l:"LLM agent",s:"reads the evidence",c:2,r:1,st:6,hl:1,m:[1,2]},
  {id:"rc",l:"Root cause + diff",s:"evidence attached",k:"o",c:2,r:2,st:7,m:[1,3]},
  {id:"hu",l:"Human approves",s:"never auto-applied",k:"o",c:3,r:2,st:8,m:[0,3]}],
  edges:[["fa","py",2],["py","af",3],["py","dq",3],["af","dd",4],["dd","db",5],["db","ag",6],["af","ag",6],["dq","ag",6],["ag","rc",7],["rc","hu",8]]},
 /* Forge — site diagram: Spec > Dispatch > Verify > Correct, Correct returns to Dispatch */
 /* data-pending=verificar-forge: the four sub-labels below (s / ms) are still to be confirmed with Fernando */
 {cols:4,gx:60,gy:38,nh:84,fs:19,pad:22,top:100,bot:30,mpad:10,mtop:50,mbot:0,mnh:60,frame:{t:"CLAUDE CODE PLUGIN · v1.2.0",i:"claude"},retY:70,mretY:36,
  nodes:[
  {id:"sp",l:"Spec",s:"the task, written down",ms:"written down",c:0,r:0,st:1,m:[0,0]},
  {id:"di",l:"Dispatch",s:"hand it to a sub-agent",ms:"to a sub-agent",c:1,r:0,st:2,m:[1,0]},
  {id:"ve",l:"Verify",s:"check against spec",ms:"check vs spec",c:2,r:0,st:3,hl:1,m:[1,1]},
  {id:"co",l:"Correct",s:"fix what failed",ms:"fix, loop back",c:3,r:0,st:4,m:[0,1]}],
  edges:[["sp","di",2],["di","ve",3],["ve","co",4],["co","di",5,"ret"]]},
 /* data-pending=verificar-financas: the sub-labels below (s / ms) are still to be confirmed with Fernando */
 /* financas — site diagram: Pluggy > Python sync > DuckDB > MCP server > Fly.io; LLM categorizer > DuckDB */
 {cols:4,gx:60,gy:56,nh:84,fs:17.5,
  nodes:[
  {id:"pl",l:"Pluggy API",s:"Open Finance data",i:"pluggy",c:0,r:0,st:1,m:[0,0]},
  {id:"sy",l:"Python sync",s:"read-only",c:1,r:0,st:2,m:[1,0]},
  {id:"dd",l:"DuckDB",s:"analytics layer",i:"duckdb",c:2,r:0,st:3,m:[1,1]},
  {id:"mc",l:"MCP server",s:"assistants can query",ms:"assistants query",i:"mcp",c:3,r:0,st:4,hl:1,m:[0,1]},
  {id:"lc",l:"LLM categorizer",s:"labels each transaction",ms:"labels transactions",c:2,r:1,st:3,m:[1,2]},
  {id:"fl",l:"Fly.io",s:"hosts the server",i:"flyio",c:3,r:1,st:5,m:[0,2]}],
  edges:[["pl","sy",2],["sy","dd",3],["lc","dd",3],["dd","mc",4],["mc","fl",5]]},
 /* pokemon-tcg — README + requirements spec (docs/superpowers/specs/2026-10-17) */
 {cols:5,gx:44,gy:38,nh:72,fs:16,
  nodes:[
  {id:"gp",l:"Public APIs",s:"4 sources",grp:[["TCGdex","catalog · EUR prices"],["PokeAPI","legendary flag"],["MYP Cards","BRL prices"],["PTAX","EUR/BRL rate"]],c:0,r:0,rs:3,st:1,m:[0,0]},
  {id:"pf",l:"Prefect",s:"atualizar_precos",i:"prefect",c:1,r:1,st:2,m:[1,0]},
  {id:"pg",l:"PostgreSQL",s:"inventory · app DB",ms:"inventory",i:"postgresql",c:2,r:0,st:2,m:[0,1]},
  {id:"dl",l:"dlt",s:"incremental loads",mg:"dlt",c:2,r:1,st:3,m:[1,1]},
  {id:"rw",l:"Raw JSON cache",s:"replay, no refetch",k:"s",c:2,r:2,st:4,m:[0,2]},
  {id:"dd",l:"DuckDB",s:"warehouse",i:"duckdb",c:3,r:1,st:4,m:[1,2]},
  {id:"db",l:"dbt",s:"staging · SCD2 · marts",i:"dbt",c:4,r:1,st:5,m:[1,3]},
  {id:"ev",l:"Evidence.dev",s:"BI as code",i:"evidence",c:4,r:2,st:6,hl:1,m:[0,3]}],
  edges:[["gp","pf",2],["pf","dl",3],["pg","dl",3],["dl","rw",4],["dl","dd",4],["dd","db",5],["db","ev",6]]}
];
function dlay(G,mob){
 var W=mob?340:1000,C=mob?2:G.cols,gx=mob?28:G.gx,gy=mob?26:G.gy,nh=mob?(G.mnh||56):G.nh;
 var pad=mob?(G.mpad||0):(G.pad||0),top=mob?(G.mtop||0):(G.top||0),bot=mob?(G.mbot||0):(G.bot||0);
 var nw=(W-2*pad-(C-1)*gx)/C,pos={},rows=0;
 G.nodes.forEach(function(n){
  var c,r;if(mob){if(!n.m)return;c=n.m[0];r=n.m[1]}else{c=n.c;r=n.r}
  var rs=mob?1:(n.rs||1);
  pos[n.id]={x:pad+c*(nw+gx),y:top+r*(nh+gy),w:nw,h:nh*rs+gy*(rs-1),n:n};
  rows=Math.max(rows,r+rs);
 });
 return {W:W,H:top+rows*nh+(rows-1)*gy+bot,nw:nw,nh:nh,gy:gy,pad:pad,pos:pos};
}
function dpath(L,G,e,mob){
 var a=L.pos[e[0]],b=L.pos[e[1]];if(!a||!b)return null;
 var ax=a.x+a.w/2,ay=a.y+a.h/2,bx=b.x+b.w/2,by=b.y+b.h/2,f=function(v){return Math.round(v*10)/10};
 if(e[3]==="ret"){var ry=mob?G.mretY:G.retY;
  return mob?"M"+a.x+","+f(ay)+"L"+(L.pad-6)+","+f(ay)+"L"+(L.pad-6)+","+ry+"L"+f(bx)+","+ry+"L"+f(bx)+","+b.y
           :"M"+f(ax)+","+a.y+"L"+f(ax)+","+ry+"L"+f(bx)+","+ry+"L"+f(bx)+","+b.y}
 if(Math.abs(ay-by)<1)return b.x>a.x?"M"+f(a.x+a.w)+","+f(ay)+"L"+f(b.x)+","+f(by):"M"+f(a.x)+","+f(ay)+"L"+f(b.x+b.w)+","+f(by);
 if(Math.abs(ax-bx)<1)return by>ay?"M"+f(ax)+","+f(a.y+a.h)+"L"+f(bx)+","+f(b.y):"M"+f(ax)+","+f(a.y)+"L"+f(bx)+","+f(b.y+b.h);
 var gm=by>ay?a.y+a.h+L.gy/2:a.y-L.gy/2;
 return "M"+f(ax)+","+f(by>ay?a.y+a.h:a.y)+"L"+f(ax)+","+f(gm)+"L"+f(bx)+","+f(gm)+"L"+f(bx)+","+f(by>ay?b.y:b.y+b.h);
}
function iconSVG(id,x,y,sz){var c=ICON[id];if(!c)return '';return '<svg class="ic" x="'+x+'" y="'+y+'" width="'+sz+'" height="'+sz+'" viewBox="'+c.v+'">'+c.b+'</svg>'}
function nodeSVG(p,G,mob){
 var n=p.n,w=p.w,h=p.h,o='<g class="dn'+(n.hl?' hl':'')+(n.k==="o"?' out':'')+(n.k==="s"?' sto':'')+'" style="--ds:'+n.st+'" transform="translate('+p.x+','+p.y+')">';
 o+='<rect class="nb" width="'+w+'" height="'+h+'" rx="4"/>';
 if(n.hl)o+='<rect class="dacc" x="'+(w-20)+'" y="10" width="9" height="9"/>';
 if(n.grp&&!mob){
  o+='<text class="nk" x="14" y="26">'+esc(n.l.toUpperCase())+'</text><line class="gl" x1="14" x2="'+(w-14)+'" y1="38" y2="38"/>';
  var rh=(h-52)/n.grp.length;
  n.grp.forEach(function(g,j){var yy=58+j*rh;
   o+='<text class="nl g" x="14" y="'+yy+'">'+esc(g[0])+'</text><text class="ns g" x="14" y="'+(yy+17)+'">'+esc(g[1])+'</text>'});
  return o+'</g>';
 }
 var isz=mob?20:26,ip=mob?10:14,base=mob?(n.mw?73:56):72,t0=(h-base)/2,hasI=n.i||n.mg,sub=mob?(n.ms||n.s):n.s;
 var fs=mob?14.5:(G.fs||17.5),lx=ip;
 if(n.i){o+=iconSVG(n.i,ip,t0+ip,isz);lx=ip+isz+(mob?8:12)}
 else if(n.mg){var mw=mob?34:42;o+='<g class="dmono"><rect x="'+ip+'" y="'+(t0+ip)+'" width="'+mw+'" height="'+isz+'" rx="5"/><text x="'+(ip+mw/2)+'" y="'+(t0+ip+isz/2+(mob?3.5:4))+'" text-anchor="middle">'+esc(n.mg)+'</text></g>';lx=ip+mw+(mob?8:12)}
 var ly=sub?t0+(mob?ip+isz/2+5:ip+isz/2+6):h/2+(mob?5:6);
 o+='<text class="nl" style="font-size:'+fs+'px" x="'+lx+'" y="'+ly+'">'+esc(n.l)+'</text>';
 if(sub){var sy=t0+base-(mob?9:13),sl=mob&&n.mw?n.mw:[sub];o+='<text class="ns'+(mob?' mb':'')+'" x="'+ip+'" y="'+(sl.length>1?sy-17:sy)+'">'+sl.map(function(t,k){return '<tspan x="'+ip+'"'+(k?' dy="17"':'')+'>'+esc(t)+'</tspan>'}).join('')+'</text>'}
 return o+'</g>';
}
/* ---- themed intros (one per project), keyframes [ip,x,y,rot,scale,opacity], driven from the render loop ---- */
function ix(kf,body){return '<g class="ix" opacity="0" data-kf="'+kf.map(function(r){return r.map(function(v){return Math.round(v*100)/100}).join(",")}).join(";")+'">'+body+'</g>'}
var CARD='<rect x="-26" y="-37" width="52" height="74" rx="6" class="cd"/><rect x="-19" y="-30" width="38" height="30" rx="3" class="cl"/><line x1="-19" x2="12" y1="9" y2="9" class="cl"/><line x1="-19" x2="19" y1="18" y2="18" class="cl"/><line x1="-19" x2="4" y1="27" y2="27" class="cl"/>';
function introSVG(i,L,G,mob){
 var W=L.W,H=L.H,o='<g class="ixg">',pos=L.pos,P=function(id){var q=pos[id];return [q.x+q.w/2,q.y+q.h/2]},k;
 if(i===3){ /* pokemon-tcg: a hand of generic trading cards fans out, each turns into a data square that flows into the Public APIs node */
  var E=P("gp"),Fx=mob?W/2+10:W*.55,Fy=H/2+(mob?0:-6),sp=mob?42:84,Z=mob?1:1.35;
  for(k=0;k<5;k++){var d=k-2,x=Fx+d*sp,y=Fy+Math.abs(d)*(mob?7:16),r=d*9,m0=.58+.03*k,m1=.86+.03*k;
   o+=ix([[0,Fx,Fy+22,0,.9,0],[.1,Fx,Fy+22,0,.9,1],[.12+.05*k,Fx,Fy+22,0,.9,1],[.5,x,y,r,1,1],[m0,x,y-4,r,1,1],[m1,E[0],E[1],0,.3,0],[1,E[0],E[1],0,.3,0]],'<g transform="scale('+Z+')">'+CARD+'</g>');
   o+=ix([[0,x,y,0,1,0],[m0-.04,x,y,0,1,0],[m0+.04,x,y,0,1,1],[m1,E[0],E[1],0,1,1],[Math.min(m1+.02,1),E[0],E[1],0,1,0],[1,E[0],E[1],0,1,0]],'<rect class="sq" x="-6" y="-6" width="12" height="12"/>');
  }
 }
 if(i===0){ /* Pitwall: the six planted faults pop up as red error toasts; the pipeline catches them and they resolve toward the LLM agent */
  var A=P("ag"),T=["schema drift","duplicated load","late rows","corrupt payload"],Z=mob?1:1.3,tx=mob?4:10,st=mob?44:58,ty0=H/2-1.5*st;
  T.forEach(function(t,k){var x=tx,y=ty0+k*st,a=.04+.12*k,c0=.6+.04*k,c1=.9+.025*k,tw=mob?170:206;
   var body='<g transform="scale('+Z+')"><rect class="ts" x="0" y="-16" width="'+tw+'" height="32" rx="4"/>'+
    ix([[0,0,0,0,1,1],[c0,0,0,0,1,1],[c0+.06,0,0,0,1,0],[1,0,0,0,1,0]],'<circle class="rd" cx="16" cy="0" r="5"/><text class="tt" x="30" y="4.5">'+esc(t)+'</text>')+
    ix([[0,0,0,0,1,0],[c0,0,0,0,1,0],[c0+.06,0,0,0,1,1],[1,0,0,0,1,1]],'<rect class="sq" x="11" y="-5" width="10" height="10"/><text class="tt" x="30" y="4.5">'+esc(t)+'</text>')+'</g>';
   o+=ix([[0,x,y+10,0,.96,0],[a,x,y+10,0,.96,0],[a+.09,x,y,0,1,1],[c0,x,y,0,1,1],[c1,A[0]-tw*Z/2,A[1],0,.18,0],[1,A[0]-tw*Z/2,A[1],0,.18,0]],body);
  });
 }
 if(i===1){ /* Forge: a spec sheet is checked line by line, then stamped, then dispatched */
  var E1=P("sp"),cx=W/2+(mob?0:20),cy=H/2+(mob?24:18),S=mob?.7:.82;
  var rowsY=[-26,8,42],body='<rect class="cd" x="-75" y="-88" width="150" height="176" rx="5"/><line class="th" x1="-54" x2="6" y1="-62" y2="-62"/>';
  rowsY.forEach(function(y,k){body+='<rect class="cl" x="-54" y="'+(y-8)+'" width="16" height="16" rx="2"/><line class="cl" x1="-26" x2="'+(40-k*10)+'" y1="'+y+'" y2="'+y+'"/>'+
   ix([[0,0,0,0,1,0],[.36+.11*k,0,0,0,1,0],[.44+.11*k,0,0,0,1,1],[1,0,0,0,1,1]],'<path class="tk" d="M-52,'+y+'L-47,'+(y+5)+'L-39,'+(y-6)+'"/>')});
  body+=ix([[0,36,62,-14,1.7,0],[.66,36,62,-14,1.7,0],[.76,36,62,-14,1,1],[1,36,62,-14,1,1]],'<circle class="st" r="24"/><path class="tk" d="M-10,0L-3,7L11,-8"/>');
  o+=ix([[0,cx,cy+22,0,S,0],[.12,cx,cy,0,S,1],[.82,cx,cy,0,S,1],[.97,E1[0],E1[1],0,.18,0],[1,E1[0],E1[1],0,.18,0]],body);
 }
 if(i===2){ /* financas: receipts drop in from the bank feed and get a category mark, then flow into the Pluggy node */
  var E2=P("pl"),n=mob?4:5,s0=mob?.82:1.25,x0=mob?58:170,dx=mob?58:130,cy2=H/2+(mob?6:4);
  for(k=0;k<n;k++){var x=x0+k*dx,y=cy2+(k%2)*(mob?8:10),r=((k*7)%11)-5,a=.03+.1*k,c0=.64+.04*k,c1=.92+.02*k,sh=k%3;
   var glyph=sh===0?'<circle class="sq" cx="0" cy="-27" r="6"/>':sh===1?'<rect class="sq" x="-6" y="-33" width="12" height="12"/>':'<path class="sq" d="M0,-34L7,-21L-7,-21Z"/>';
   var body='<path class="cd" d="M-30,-42L30,-42L30,42L22,36L14,42L6,36L-2,42L-10,36L-18,42L-26,36L-30,42Z"/><line class="cl" x1="-19" x2="6" y1="-27" y2="-27"/><line class="cl" x1="-19" x2="19" y1="-10" y2="-10"/><line class="cl" x1="-19" x2="12" y1="2" y2="2"/><line class="th" x1="-19" x2="10" y1="20" y2="20"/>'+
     ix([[0,0,0,0,1,0],[.46+.05*k,0,0,0,1,0],[.54+.05*k,0,0,0,1,1],[1,0,0,0,1,1]],glyph);
   o+=ix([[0,x,y-50,r,s0,0],[a,x,y-50,r,s0,0],[a+.12,x,y,r,s0,1],[c0,x,y,r,s0,1],[c1,E2[0],E2[1],0,s0*.28,0],[1,E2[0],E2[1],0,s0*.28,0]],body);
  }
 }
 return o+'</g>';
}
function diagSVG(i,mob){
 var G=DIAG[i],L=dlay(G,mob),pos=L.pos,edges=[],S=0,k;
 G.nodes.forEach(function(n){if(pos[n.id])S=Math.max(S,n.st)});
 G.edges.forEach(function(e){var d=dpath(L,G,e,mob);if(d){edges.push({w:e[2],d:d});S=Math.max(S,e[2])}});
 var out='<svg class="dsvg '+(mob?'dmob':'ddesk')+'" viewBox="0 0 '+L.W+' '+L.H+'" style="--steps:'+S+'" aria-hidden="true">';
 if(G.frame){var fw=L.W-(mob?2:0);
  out+='<rect class="dfr" x="'+(mob?1:0)+'" y="'+(mob?1:0)+'" width="'+(L.W-2)+'" height="'+(L.H-2)+'" rx="6"/>';
  out+=iconSVG(G.frame.i,mob?14:20,mob?8:16,mob?16:20)+'<text class="nk" x="'+(mob?38:50)+'" y="'+(mob?20:31)+'">'+esc(mob?"CLAUDE CODE PLUGIN":G.frame.t)+'</text>';
  if(!mob)out+='<text class="nk" text-anchor="end" x="'+(L.W-20)+'" y="31">LOOP: DISPATCH → VERIFY → CORRECT</text>';
 }
 edges.forEach(function(q){out+='<path class="de" style="--ds:'+q.w+'" d="'+q.d+'" pathLength="1"/>'});
 G.nodes.forEach(function(n){if(pos[n.id])out+=nodeSVG(pos[n.id],G,mob)});
 edges.forEach(function(q){out+='<rect class="dp" width="10" height="10" x="-5" y="-5" style="--ds:'+q.w+';offset-path:path(\''+q.d+'\')"/>'});
 out+=introSVG(i,L,G,mob)+'</svg>';
 return out;
}
function ixUpdate(sv,ip){
 var els=sv.querySelectorAll(".ix");
 for(var j=0;j<els.length;j++){var g=els[j],K=g._k;
  if(!K){K=g._k=g.getAttribute("data-kf").split(";").map(function(r){return r.split(",").map(Number)})}
  var r,n=K.length;
  if(ip<=K[0][0])r=K[0];else if(ip>=K[n-1][0])r=K[n-1];
  else{for(var q=1;q<n;q++){if(ip<=K[q][0]){var A=K[q-1],B=K[q],u=B[0]>A[0]?(ip-A[0])/(B[0]-A[0]):1;u=u*u*(3-2*u);
    r=[0,lerp(A[1],B[1],u),lerp(A[2],B[2],u),lerp(A[3],B[3],u),lerp(A[4],B[4],u),lerp(A[5],B[5],u)];break}}}
  g.setAttribute("transform","translate("+r[1].toFixed(1)+" "+r[2].toFixed(1)+") rotate("+r[3].toFixed(1)+") scale("+r[4].toFixed(3)+")");
  g.setAttribute("opacity",r[5].toFixed(3));
 }
}

export { diagSVG, ixUpdate };
