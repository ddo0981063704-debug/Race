/* Battle Wall GTA — Steel Sparks / Electric Surge / Shockwave.
 * Original procedural VFX, no assets, audio, DOM overlay or game-state writes.
 * Only the actual hit hooks enqueue effects. Coordinates are in logical canvas units. */
(function(root){
'use strict';
var events=[],serial=1,MAX=7,cache=new Map(),MAX_CACHE=16,BASE=2.79;
var WHITE='#fff8e2',HOT='#ffae39',SMOKE='#baa492';
function clamp(n,a,b){return Math.max(a==null?0:a,Math.min(b==null?1:b,n))}
function color(c,side){if(typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c))return c.toLowerCase();if(typeof c==='string'&&/^#[0-9a-f]{3}$/i.test(c))return '#'+c.slice(1).split('').map(function(x){return x+x}).join('').toLowerCase();return side?'#40caff':'#ff376c'}
function rgba(c,a){return 'rgba('+parseInt(c.slice(1,3),16)+','+parseInt(c.slice(3,5),16)+','+parseInt(c.slice(5,7),16)+','+clamp(a).toFixed(3)+')'}
function rng(n){return function(){n|=0;n=n+0x6D2B79F5|0;var t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
function stamp(c){
 if(cache.has(c))return cache.get(c);
 var s=root.document.createElement('canvas');s.width=s.height=64;
 var q=s.getContext('2d');if(!q)return null;
 var grad=q.createRadialGradient(32,32,0,32,32,32);
 grad.addColorStop(0,rgba(c,1));grad.addColorStop(.24,rgba(c,.55));grad.addColorStop(.65,rgba(c,.09));grad.addColorStop(1,rgba(c,0));q.fillStyle=grad;q.fillRect(0,0,64,64);
 if(cache.size>=MAX_CACHE)cache.delete(cache.keys().next().value);cache.set(c,s);return s;
}
function glow(g,x,y,r,c,a){if(!(r>0&&a>.005))return;var s=stamp(c);if(!s)return;g.globalAlpha=clamp(a);g.drawImage(s,x-r,y-r,r*2,r*2);g.globalAlpha=1}
function line(g,pts,c,w,a){if(!(w>0&&a>.01))return;g.strokeStyle=rgba(c,a);g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.beginPath();for(var i=0;i<pts.length;i++){var p=pts[i];if(i)g.lineTo(p[0],p[1]);else g.moveTo(p[0],p[1])}g.stroke()}
function ring(g,x,y,rx,ry,rot,c,w,a){if(!(rx>0&&ry>0&&w>0&&a>.01))return;g.strokeStyle=rgba(c,a);g.lineWidth=w;g.beginPath();g.ellipse(x,y,rx,ry,rot,0,6.2831853);g.stroke()}
function particles(e,n){
 var r=rng(e.seed+19),out=[];
 for(var j=0;j<n;j++){
  var a=-Math.PI/2+(r()-.5)*Math.PI*1.55,v=36+r()*100+(e.tier===2?25:0);
  out.push({vx:Math.cos(a)*v-e.d*20,vy:Math.sin(a)*v,life:.28+r()*.40,delay:r()*.045,x:(r()-.5)*6,y:(r()-.5)*9,size:.4+r()*.9,c:e.tier===1?e.c:j%4===0?e.c:HOT});
 }
 return out;
}
function dustBits(e,n){var r=rng(e.seed+78),out=[];for(var j=0;j<n;j++)out.push({a:r()*6.2831853,v:9+r()*32,life:.52+r()*.45,delay:r()*.07,size:3+r()*7});return out}
function hit(side,tier,c,x,y,ww,wh,kp){
 if((side!==0&&side!==1)||!Number.isInteger(tier)||tier<0||tier>2||![x,y,ww,wh,kp].every(Number.isFinite)||ww<=0||wh<=0||kp<=0)return false;
 // Merge near-simultaneous same-side same-tier gifts; no extra gameplay impulses.
 for(var i=events.length-1;i>=0;i--)if(events[i].side===side&&events[i].tier===tier&&events[i].t<.045)return true;
 if(events.length>=MAX){
  var ix=0;for(i=1;i<events.length;i++)if(events[i].tier<events[ix].tier||(events[i].tier===events[ix].tier&&events[i].t>events[ix].t))ix=i;
  if(events[ix].tier>tier)return true;events.splice(ix,1);
 }
 var d=side===0?1:-1,e={side:side,d:d,tier:tier,c:color(c,side),cx:x,x:x-d*ww/2,y:y-18*kp,ground:y,s:clamp(kp/BASE,.18,3.5),t:0,seed:serial++,life:tier===0?.78:tier===1?.82:1.0};
 e.p=particles(e,[27,18,15][tier]);e.dust=dustBits(e,[10,0,16][tier]);events.push(e);return true;
}
function step(dt){if(!(dt>0))return;dt=Math.min(dt,.1);for(var i=events.length-1;i>=0;i--){events[i].t+=dt;if(events[i].t>=events[i].life)events.splice(i,1)}}
function clear(){events.length=0}
function dust(g,e,x,y,a){var s=e.s,t=e.t;for(var j=0;j<e.dust.length;j++){var p=e.dust[j],u=t-p.delay;if(u<0||u>p.life)continue;var q=u/p.life;glow(g,x+Math.cos(p.a)*p.v*u*s,y-Math.abs(Math.sin(p.a))*p.v*u*s,p.size*(.6+q*1.5)*s,SMOKE,Math.sin(Math.PI*q)*a)}}
function embers(g,e){var t=e.t,s=e.s;
 for(var j=0;j<e.p.length;j++){var p=e.p[j],q=t-p.delay;if(q<0||q>p.life)continue;var x=e.x+(p.x+p.vx*q)*s,y=e.y+(p.y+p.vy*q+115*q*q)*s;
  if(y>=e.ground-s)continue;var a=1-q/p.life,r=p.size*s,dt=.035+e.tier*.009,pts=[[x-p.vx*dt*s,y-(p.vy+230*q)*dt*s],[x,y]];
  line(g,pts,p.c,Math.max(.45,r*2.1),a*.23);
  line(g,pts,p.c,Math.max(.35,r),a*.92);
  if(j%3===0)glow(g,x,y,2.5*r,p.c,a*.35);
  g.fillStyle=rgba(WHITE,a*.95);g.beginPath();g.arc(x,y,Math.max(.3,r*.45),0,6.2831853);g.fill();
 }
}
function arc(g,x1,y1,x2,y2,t,seed,c,a,amp,s){
 if(a<=.01)return;
 var r=rng(seed+Math.floor(t*24)*101),p=[[x1,y1]],dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy)||1,n=clamp(Math.ceil(L/(7*s)),4,12);
 for(var j=1;j<n;j++){var u=j/n,o=(r()-.5)*amp*2*Math.sin(Math.PI*u);p.push([x1+dx*u-dy/L*o,y1+dy*u+dx/L*o])}p.push([x2,y2]);
 line(g,p,c,7*s,a*.10);line(g,p,c,3.4*s,a*.42);line(g,p,'#e6fbff',Math.max(.45,.95*s),a*.92);
 if(L>15*s){var k=Math.floor(n*.65),b=p[k];line(g,[b,[b[0]+(r()-.5)*9*s,b[1]+(r()-.5)*13*s],[b[0]+(r()-.5)*20*s,b[1]+(r()-.5)*20*s]],c,Math.max(.45,.75*s),a*.65)}
}
function steel(g,e){
 var s=e.s,t=e.t,x=e.x,y=e.y;g.globalCompositeOperation='source-over';dust(g,e,x-e.d*5*s,y,.13);dust(g,e,e.cx,e.ground-1,.10);
 g.globalCompositeOperation='lighter';var f=Math.exp(-t*13);glow(g,x,y,18*s,HOT,f*.83);glow(g,x,y,9*s,WHITE,f*.95);glow(g,x,y+13*s,20*s,e.c,Math.exp(-t*5)*.27);
 embers(g,e);line(g,[[x,y-13*s],[x-e.d*.7*s,y],[x,y+14*s]],HOT,1.6*s,Math.exp(-t*8));line(g,[[x,y-7*s],[x,y+7*s]],WHITE,.9*s,Math.exp(-t*10));
}
function electric(g,e,wallX,ww,wh,ground,tilt){
 var s=e.s,t=e.t,a=Math.pow(1-clamp(t/.64),1.2),f=a*(.83+.17*Math.sin(t*61));
 g.globalCompositeOperation='lighter';var cx=wallX,hw=ww/2,x=-e.d*hw,y=e.y-e.ground;
 // Electrical arcs follow the live wall geometry and its actual tilt.
 g.save();g.translate(cx,ground);g.rotate(tilt||0);
 glow(g,x,y,24*s,e.c,a*.75);glow(g,x,y,8*s,WHITE,Math.exp(-t*9)*.9);
 for(var j=0;j<5;j++){var uy=-wh*(.18+j*.135),ex=(j%2?1:-1)*hw*.98,sy=y+(j%3-1)*9*s;arc(g,x-e.d*2*s,sy,ex,uy,t,e.seed+701+j*73,e.c,f*(.65+j%3*.13),4*s,s)}
 arc(g,0,-2*s,-e.d*32*s,-7*s,t,e.seed+44,e.c,f*.78,4*s,s);
 g.restore();embers(g,e);
}
function shock(g,e){
 var s=e.s,t=e.t,x=e.x,y=e.y,c=e.c;
 g.globalCompositeOperation='source-over';dust(g,e,e.cx,e.ground-1,.17);
 g.globalCompositeOperation='lighter';glow(g,x,y,29*s,c,Math.exp(-t*7)*.85);glow(g,x,y,11*s,WHITE,Math.exp(-t*14)*.9);
 for(var j=0;j<3;j++){var q=t-j*.09;if(q<0||q>.66)continue;var u=q/.66,r=(5+u*100)*s,a=Math.pow(1-u,1.85),ox=x+e.d*q*22*s;
  ring(g,ox,y,r*.77,r,-e.d*.18,c,7*s*a,a*.22);ring(g,ox,y,r*.77,r,-e.d*.18,c,(2.5*a+.45)*s,a*.86);ring(g,ox,y,r*.77-.8*s,r-.8*s,-e.d*.18,'#f7fbff',Math.max(.4,.8*s),a*.80)}
 var u=t/.85;if(u<1){var r=(9+u*130)*s,a=Math.pow(1-u,2);ring(g,e.cx,e.ground-1,r,r*.15,0,c,(5*a+.8)*s,a*.4);ring(g,e.cx,e.ground-1,r,r*.15,0,'#d9f8ff',1.3*s,a*.9)}
 var rand=rng(e.seed+44);for(j=0;j<32;j++){var ang=rand()*6.2831853,v=30+rand()*100,a=clamp(1-t/.5),r=(6+t*v)*s;if(!a)continue;var sx=x+Math.cos(ang)*r,sy=y+Math.sin(ang)*r*.8;line(g,[[sx,sy],[sx-Math.cos(ang)*16*s*a,sy-Math.sin(ang)*16*s*a]],j%4===0?WHITE:c,1*s,a*.6)}
 embers(g,e);
}
function draw(g,w,h,top,wallX,wallWidth,wallHeight,ground,tilt){
 if(!events.length||!(w>0&&h>top&&wallWidth>0&&wallHeight>0))return;
 g.save();try{g.beginPath();g.rect(0,Math.max(0,top),w,h-Math.max(0,top));g.clip();g.globalAlpha=1;
  events.forEach(function(e){if(e.tier===0)steel(g,e);else if(e.tier===1)electric(g,e,wallX,wallWidth,wallHeight,ground,tilt);else shock(g,e)});
 }finally{g.restore()}
}
// Small readable wind-up glow replaces the continuous old flame particles, only before contact.
function charge(g,x,y,kp,t,side,tier,c,phase){
 if(!Number.isFinite(x)||!(kp>0)||tier<1||(phase!=='back'&&phase!=='hit'))return;
 c=color(c,side);var k=kp/BASE,a=.13+(tier===2?.075:0),p=.80+.20*Math.sin(t/85);
 g.save();try{g.globalCompositeOperation='lighter';glow(g,x,y,20*k,c,a*p);glow(g,x,y,8*k,c,a*p*.75)}finally{g.restore()}
}
root.WallFX={hit:hit,step:step,draw:draw,clear:clear,charge:charge,stats:function(){return {active:events.length,cache:cache.size,tiers:events.map(function(e){return e.tier})}}};
})(typeof window==='undefined'?globalThis:window);
