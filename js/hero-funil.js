/* Hero funnel motion. Ported unchanged from the frozen spec (final/hero-funil-v2.html).
   Measures the SVG paths and sets the offset-path chips; does nothing for ?static=1 or reduced motion. */
(function(){
  var root=document.documentElement;
  if(root.classList.contains('is-static')) return;
  if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  function toLayer(path, layer){
    var svg=path.ownerSVGElement;
    if(!svg||!layer) return '';
    var lr=layer.getBoundingClientRect();
    var len=path.getTotalLength();
    if(!len) return '';
    var n=Math.max(20, Math.ceil(len/2));
    var d='', i, p, pt, s;
    for(i=0;i<=n;i++){
      p=path.getPointAtLength(len*i/n);
      pt=svg.createSVGPoint();
      pt.x=p.x; pt.y=p.y;
      s=pt.matrixTransform(path.getScreenCTM());
      d+=(i?' L':'M')+(s.x-lr.left).toFixed(1)+','+(s.y-lr.top).toFixed(1);
    }
    return d;
  }
  function prepend(d, x, y){
    if(!d) return 'M'+x+','+y;
    return 'M'+x+','+y+' '+d.replace(/^M/,'L');
  }
  function parsePts(d){
    var pts=[];
    d.replace(/([ML])\s*([\d.+-]+)\s*,\s*([\d.+-]+)/g, function(_,c,x,y){ pts.push({x:+x,y:+y}); });
    return pts;
  }
  function waypointPcts(d){
    var pts=parsePts(d);
    if(!pts.length) return [0];
    var el=document.createElementNS('http://www.w3.org/2000/svg','path');
    el.setAttribute('d', d);
    var total=el.getTotalLength()||1, pcts=[], i, tmp, prefix;
    for(i=0;i<pts.length;i++){
      if(i===0){ pcts.push(0); continue; }
      if(i===pts.length-1){ pcts.push(100); continue; }
      prefix=pts.slice(0,i+1).map(function(p,j){ return (j?'L':'M')+p.x+','+p.y; }).join(' ');
      tmp=document.createElementNS('http://www.w3.org/2000/svg','path');
      tmp.setAttribute('d', prefix);
      pcts.push(+(100*tmp.getTotalLength()/total).toFixed(2));
    }
    return pcts;
  }
  function applyRideVars(chip, d, map){
    if(!chip||!d) return;
    var pcts=waypointPcts(d);
    Object.keys(map).forEach(function(name){
      var idx=map[name];
      var p=pcts[Math.max(0, Math.min(idx, pcts.length-1))];
      chip.style.setProperty('--p-'+name, p+'%');
    });
  }
  function clipBelow(d, yMin){
    var pts=parsePts(d), i=0, a, b, t, x;
    if(!pts.length) return d;
    while(i<pts.length && pts[i].y<yMin) i++;
    if(i>=pts.length) return d;
    if(i>0){
      a=pts[i-1]; b=pts[i];
      t=(yMin-a.y)/((b.y-a.y)||1);
      t=Math.max(0, Math.min(1,t));
      x=a.x+(b.x-a.x)*t;
      pts=[{x:x,y:yMin}].concat(pts.slice(i));
    }
    return pts.map(function(p,j){ return (j?'L':'M')+p.x.toFixed(1)+','+p.y.toFixed(1); }).join(' ');
  }
  function centerPath(layer, els){
    var lr=layer.getBoundingClientRect(), d='', i, r;
    for(i=0;i<els.length;i++){
      if(!els[i]) continue;
      r=els[i].getBoundingClientRect();
      d+=(d?' L':'M')+(r.left+r.width/2-lr.left).toFixed(1)+','+(r.top+r.height/2-lr.top).toFixed(1);
    }
    return d;
  }
  function setPath(el, d){
    if(!el||!d) return;
    el.style.offsetPath='path("'+d+'")';
  }
  function layout(){
    var desk=document.querySelector('.flow-desk');
    var motion=document.querySelector('.flow-desk .motion');
    if(desk&&motion&&desk.offsetParent!==null){
      var lr=motion.getBoundingClientRect();
      motion.querySelectorAll('.dchip').forEach(function(chip){
        var k=chip.getAttribute('data-k');
        var path=document.getElementById('p-'+k);
        if(!path) return;
        var d=toLayer(path, motion);
        var dot=desk.querySelector('.src[data-k="'+k+'"] .dot');
        if(dot){
          var dr=dot.getBoundingClientRect();
          d=prepend(d, (dr.left+dr.width/2-lr.left).toFixed(1), (dr.top+dr.height/2-lr.top).toFixed(1));
        }
        setPath(chip, d);
      });
      var spout=document.getElementById('p-sheets');
      var start=[];
      if(spout){
        var svg=spout.ownerSVGElement, pt=svg.createSVGPoint(), len=spout.getTotalLength(), s;
        var end=spout.getPointAtLength(len);
        pt.x=end.x; pt.y=end.y;
        s=pt.matrixTransform(spout.getScreenCTM());
        start=[{getBoundingClientRect:function(){return {left:s.x,top:s.y,width:0,height:0};}}];
      }
      function above(el, pad){
        if(!el) return null;
        return {getBoundingClientRect:function(){
          var r=el.getBoundingClientRect();
          return {left:r.left,top:r.top-(pad||16),width:r.width,height:0};
        }};
      }
      var nodes=['.n-ingest .node-box','.n-store .node-box','.n-transform .node-box','.n-retrieve .node-box','.n-llm .node-box','.n-guard .node-box','.n-answer .node-box'];
      var cdesk=motion.querySelector('.cchip');
      var dClean=centerPath(motion, start.concat(nodes.map(function(s){return above(desk.querySelector(s), 26)})));
      setPath(cdesk, dClean);
      applyRideVars(cdesk, dClean, {spout:0,ingest:1,store:2,transform:3,retrieve:4,llm:5,guard:6,answer:7});
      var qEl=desk.querySelector('.q-lab');
      var ret=desk.querySelector('.n-retrieve .node-box');
      if(qEl&&ret) setPath(motion.querySelector('.qchip'), centerPath(motion, [qEl, above(ret, 22)]));
    }
    var mdiag=document.querySelector('.m-diag');
    var mm=document.querySelector('.m-motion');
    if(mdiag&&mm&&mdiag.offsetParent!==null){
      var lr2=mm.getBoundingClientRect();
      var srcBox=mdiag.querySelector('.msources');
      var yMin=8;
      if(srcBox) yMin=srcBox.getBoundingClientRect().bottom-lr2.top+6;
      mm.querySelectorAll('.dchip').forEach(function(chip){
        var k=chip.getAttribute('data-k');
        var ride=document.getElementById('mh-'+k);
        if(!ride) return;
        var d=clipBelow(toLayer(ride, mm), yMin);
        setPath(chip, d);
      });
      var spoutM=document.getElementById('mh-events');
      var startM=[];
      if(spoutM){
        var svg=spoutM.ownerSVGElement, pt=svg.createSVGPoint(), len=spoutM.getTotalLength();
        var end=spoutM.getPointAtLength(len);
        pt.x=end.x; pt.y=end.y;
        var s=pt.matrixTransform(spoutM.getScreenCTM());
        startM=[{getBoundingClientRect:function(){return {left:s.x,top:s.y,width:0,height:0};}}];
      }
      var flowM=document.querySelector('.flow-m');
      function aboveM(el,pad){
        if(!el) return null;
        return {getBoundingClientRect:function(){
          var r=el.getBoundingClientRect();
          return {left:r.left,top:r.top-(pad||10),width:r.width,height:0};
        }};
      }
      function insideRight(el){
        if(!el) return null;
        return {getBoundingClientRect:function(){
          var r=el.getBoundingClientRect();
          return {left:r.right-100,top:r.top+16,width:0,height:0};
        }};
      }
      var cmob=mm.querySelector('.cchip');
      var dMob=centerPath(mm, startM.concat([
        aboveM(flowM.querySelector('.m-data'), 14),
        insideRight(flowM.querySelector('.m-ai')),
        insideRight(flowM.querySelector('.m-answer'))
      ]));
      setPath(cmob, dMob);
      applyRideVars(cmob, dMob, {spout:0,ingest:1,store:1,transform:1,retrieve:2,llm:2,guard:2,answer:3});
    }
  }
  if(document.fonts&&document.fonts.ready){document.fonts.ready.then(function(){layout();});}
  layout();
  window.addEventListener('resize', layout);
})();
