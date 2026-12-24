/* Football Battle GTA: original 3-style ball and visual-only FX pack. */
(function(root){
'use strict';
var ids=['neon','molten','aurora','classic'],names={neon:'Neon Strike',molten:'Molten Power',aurora:'Aurora Pulse',classic:'Классика'};
var selected='neon',ready=false,failed=false,atlas=null,events=[],serial=0,cell=256,core=248,tau=Math.PI*2;
 /* GTA_CLASSIC_AXIS_SPIN_V2 */
 var spinFrames=64,spinCell=112,spinCore=104,spinSheets={},spinReady={},spinFailed={};
 function loadSpin(id){if(id==='classic'||spinSheets[id])return;var im=new root.Image();spinSheets[id]=im;
  im.onload=function(){spinReady[id]=im.naturalWidth===spinCell*8&&im.naturalHeight===spinCell*8*3;spinFailed[id]=!spinReady[id];if(selected===id)notify()};
  im.onerror=function(){spinFailed[id]=true;if(selected===id)notify()};
  im.src='/gta-ballfx/spin-'+id+'.webp?v=2'
 }

try{var saved=root.localStorage.getItem('viceBallFx');if(ids.indexOf(saved)>=0)selected=saved}catch(e){}
var colors={neon:['#1166ed','#24daff','#f4fbff','#ff456d'],molten:['#b52c17','#ff721a','#fff2a5','#ffd545'],aurora:['#6548f6','#20e6f3','#effeff','#d172ff']};
function active(){return ready&&selected!=='classic'}
function get(){return selected}
function notify(){refresh();try{root.dispatchEvent(new root.Event('gta-ballfx-change'))}catch(e){}}
function refresh(){var row=root.document.getElementById('gta-ballfx-options');if(row)row.querySelectorAll('button').forEach(function(b){var on=b.dataset.ballfx===selected;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});
var el=root.document.getElementById('gta-ballfx-status');if(el)el.textContent=selected==='classic'?'Исходные мячи и эффекты':(failed||spinFailed[selected])?'Вращение не загрузилось — используются классические мячи.':(ready&&spinReady[selected])?'':'Загрузка объёмного вращения…'}
function load(){loadSpin(selected);if(atlas)return;atlas=new root.Image();atlas.onload=function(){ready=atlas.naturalWidth===cell*3&&atlas.naturalHeight===cell*3;failed=!ready;notify()};atlas.onerror=function(){failed=true;notify()};atlas.src='/gta-ballfx/balls.webp?v=1'}
function select(id){if(ids.indexOf(id)<0)return false;selected=id;events=[];loadSpin(id);try{root.localStorage.setItem('viceBallFx',id)}catch(e){}notify();return true}
function ball(g,x,y,r,a,tier){
  if(!active()||!(r>0)||tier<0||tier>2||!spinReady[selected])return false;
  // Same signed angle in radians as the original vector ballV: side, speed and
  // timing remain unchanged. No canvas rotation of the entire image.
  var phase=((Number.isFinite(a)?a:0)%tau+tau)%tau;
  var frame=Math.round(phase*spinFrames/tau)%spinFrames,d=2*r*spinCell/spinCore;
  g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  g.drawImage(spinSheets[selected],(frame%8)*spinCell,(tier*8+Math.floor(frame/8))*spinCell,spinCell,spinCell,x-d/2,y-d/2,d,d);
  g.restore();return true
 }
function rand(n){var a=Math.sin(n*127.1+13.31)*43758.5453;return a-Math.floor(a)}
function rgba(hex,a){return 'rgba('+parseInt(hex.slice(1,3),16)+','+parseInt(hex.slice(3,5),16)+','+parseInt(hex.slice(5,7),16)+','+Math.max(0,Math.min(1,a)).toFixed(3)+')'}
function line(g,pts,col,w,alpha){if(pts.length<2)return;g.strokeStyle=rgba(col,alpha);g.lineWidth=Math.max(.12,w);g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(pts[0].x,pts[0].y);for(var i=1;i<pts.length;i++)g.lineTo(pts[i].x,pts[i].y);g.stroke()}
function dot(g,x,y,r,col,a){if(r<=0)return;g.fillStyle=rgba(col,a);g.beginPath();g.arc(x,y,r,0,tau);g.fill()}
function ring(g,x,y,r,col,w,a,ys){if(r<=0)return;g.strokeStyle=rgba(col,a);g.lineWidth=Math.max(.13,w);g.beginPath();g.ellipse(x,y,r,r*(ys||1),0,0,tau);g.stroke()}
function localGlow(g,x,y,r,col,a){if(r<=0||a<=0)return;var p=g.createRadialGradient(x,y,0,x,y,r);p.addColorStop(0,rgba(col,a));p.addColorStop(.45,rgba(col,a*.33));p.addColorStop(1,rgba(col,0));g.fillStyle=p;g.fillRect(x-r,y-r,r*2,r*2)}
// Resample the real ball history along distance, never invent a trajectory.
function samples(f){var r=f.r,src=[{x:f.x,y:f.y}],hist=f.tr||[],length=0,cap=r*(f.c.tier===2?7:f.c.tier===1?5.4:3.3);
for(var k=0;k<hist.length;k++){var last=src[src.length-1],x=hist[k][0],y=hist[k][1],dx=x-last.x,dy=y-last.y,l=Math.hypot(dx,dy);if(l<.001)continue;if(length+l>cap){var q=(cap-length)/l;src.push({x:last.x+dx*q,y:last.y+dy*q});length=cap;break}src.push({x:x,y:y});length+=l}
if(src.length<2||length<r*.25)return [];
var out=[],j=1,prior=0;for(var n=0;n<=16;n++){var d=length*n/16;while(j<src.length-1&&prior+Math.hypot(src[j].x-src[j-1].x,src[j].y-src[j-1].y)<d){prior+=Math.hypot(src[j].x-src[j-1].x,src[j].y-src[j-1].y);j++}var a=src[j-1],b=src[j],len=Math.hypot(b.x-a.x,b.y-a.y),u=Math.max(0,Math.min(1,(d-prior)/len)),vx=(b.x-a.x)/len,vy=(b.y-a.y)/len;out.push({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,nx:-vy,ny:vx,u:n/16})}return out}
function along(p,off){return {x:p.x+p.nx*off,y:p.y+p.ny*off}}
function ribbon(g,p,width,col,alpha,phase,amp){var left=[],right=[];for(var i=0;i<p.length;i++){var a=p[i],u=a.u,f=Math.pow(1-u,.78),mid=Math.sin(u*7+phase)*amp*Math.sin(u*Math.PI),w=width*f*(.82+.18*Math.sin(u*15-phase));left.push(along(a,mid+w));right.push(along(a,mid-w))}
var head=p[0],tail=p[p.length-1],gr=g.createLinearGradient(head.x,head.y,tail.x,tail.y);gr.addColorStop(0,rgba(col,alpha*.92));gr.addColorStop(.23,rgba(col,alpha));gr.addColorStop(.72,rgba(col,alpha*.58));gr.addColorStop(1,rgba(col,0));
g.fillStyle=gr;g.beginPath();g.moveTo(left[0].x,left[0].y);function curve(pts){for(var j=1;j<pts.length-1;j++)g.quadraticCurveTo(pts[j].x,pts[j].y,(pts[j].x+pts[j+1].x)/2,(pts[j].y+pts[j+1].y)/2);var z=pts[pts.length-1];g.lineTo(z.x,z.y)}
curve(left);right.reverse();g.lineTo(right[0].x,right[0].y);curve(right);g.closePath();g.fill()}
function streaks(g,p,r,t,cs,tier,side){for(var b=0;b<3+(tier===2?2:0);b++){var phase=t*9+b*2.4,a=[];for(var k=0;k<p.length;k++){var q=p[k],jitter=(rand(Math.floor(t*21)*61+b*31+k*77)-.5)*r*.8;var amp=r*(.3+.35*b/5)*Math.sin(q.u*Math.PI);a.push(along(q,(Math.sin(q.u*11+phase)*amp+jitter)*Math.pow(1-q.u,.55)))}var c=b%2?cs[3]:cs[1];if(side===0&&b===0)c='#ff456d';line(g,a,c,r*.30,.12);line(g,a,c,r*.095,.73);line(g,a,cs[2],r*.037,.75)}}
function trail(g,f,t){if(!active()||f.drop||!f.c||!(f.r>0))return false;var p=samples(f);if(!p.length)return true;
var r=f.r,tier=f.c.tier,cs=colors[selected],s=(t||0)/1000,energy=tier===2?1:tier===1?.68:.33,phase=s*16;
g.save();g.globalCompositeOperation='lighter';
if(!tier){ribbon(g,p,r*.3,cs[1],.22,phase,r*.12);ribbon(g,p,r*.11,cs[2],.75,phase,0);g.restore();return true}
if(selected==='neon'){ribbon(g,p,r*.95*energy,cs[0],.20,phase,.2*r);ribbon(g,p,r*.49*energy,cs[1],.55,phase,.23*r);ribbon(g,p,r*.13,cs[2],.7,phase,0);streaks(g,p,r*energy,s,cs,tier,f.side)}
else if(selected==='molten'){
 ribbon(g,p,r*1.12*energy,cs[0],.25,phase,.3*r);ribbon(g,p,r*.85*energy,cs[1],.58,phase,.38*r);ribbon(g,p,r*.42*energy,cs[3],.80,phase*.9,.3*r);ribbon(g,p,r*.17,cs[2],.91,phase*.8,.15*r);
 // Tapered sheets curl outward like flame tongues, not a stream of circles.
 for(var b=0;b<4;b++){var start=1+b*2,end=Math.min(p.length-1,start+5+b),a=p[start],z=p[end],mid=p[(start+end)>>1],sg=b%2?1:-1,bend=(.7+.28*Math.sin(phase+b*2))*r*energy;var A=along(a,sg*r*.25),M=along(mid,sg*bend*1.65),Z=along(z,sg*bend*.40),N=along(mid,sg*bend*.58);g.fillStyle=rgba(b%2?cs[1]:cs[3],.62);g.beginPath();g.moveTo(A.x,A.y);g.quadraticCurveTo(M.x,M.y,Z.x,Z.y);g.quadraticCurveTo(N.x,N.y,A.x,A.y);g.fill()}
}else{
 ribbon(g,p,r*1.12*energy,cs[0],.22,phase*.6,.4*r);ribbon(g,p,r*.44*energy,cs[1],.63,phase*.75,r*.70);ribbon(g,p,r*.34*energy,cs[3],.63,-phase*.7,r*.82);ribbon(g,p,r*.12,cs[2],.86,phase*.8,r*.1);
}
for(var i=0;i<(tier===2?12:7);i++){var q=(s*(.9+i%3*.23)+rand(i*57+f.side*140))%1,sp=p[Math.min(16,Math.floor(q*16))],off=(rand(i*11+2)-.5)*r*(.4+q*2.4),at=along(sp,off),a=(1-q)*.83,sz=r*(.065+rand(i*17)*.065)*energy;
 if(selected==='aurora'){g.fillStyle=rgba(i%2?cs[3]:cs[2],a);g.beginPath();g.moveTo(at.x,at.y-sz*2);g.lineTo(at.x+sz,at.y);g.lineTo(at.x,at.y+sz*2);g.lineTo(at.x-sz,at.y);g.closePath();g.fill()}else dot(g,at.x,at.y,sz,i%2?cs[3]:cs[2],a)}
localGlow(g,f.x,f.y,r*1.8,cs[1],.16*energy);g.restore();return true}
function burst(type,x,y,r,tier,side){if(!active())return false;var ttl=type==='kick'?.30:type==='land'?.45:.53;events.push({type:type,x:x,y:y,r:Math.max(1,r),tier:tier,side:side,t:0,ttl:ttl,id:++serial,style:selected});if(events.length>24)events.shift();return true}
function step(dt){if(!active())return;for(var i=events.length-1;i>=0;i--){events[i].t+=Math.max(0,Math.min(.1,dt));if(events[i].t>=events[i].ttl)events.splice(i,1)}}
function drawEvents(g,t,w,h,top){if(!active()||!events.length)return;g.save();g.beginPath();g.rect(0,top||0,w,Math.max(0,h-(top||0)));g.clip();g.globalCompositeOperation='lighter';
events.forEach(function(e){var c=colors[e.style],r=e.r,p=e.t/e.ttl,fade=Math.pow(1-p,1.65),energy=e.tier===2?1:e.tier===1?.68:.35,reach=r*(e.type==='kick'?2.8:3.7)*energy,rr=r*.35+reach*(1-Math.pow(1-p,2));
 localGlow(g,e.x,e.y,r*(1.5+energy*2),c[1],fade*.37*energy);ring(g,e.x,e.y,rr,c[1],r*.18*fade,fade*.83,.46);ring(g,e.x,e.y,rr*.83,c[2],r*.08,fade*.78,.46);
 if(e.style==='molten'&&e.tier>0){var envelope=Math.sin(Math.PI*Math.min(1,p*1.25))*fade,nn=e.tier===2?7:4;
  for(var j=0;j<nn;j++){var a=Math.PI+(j+.4)*Math.PI/nn,dx=Math.cos(a),dy=Math.sin(a),bx=e.x+dx*rr*.64,by=e.y+dy*rr*.20,ht=reach*(.27+rand(j+e.id*9)*.78)*envelope*2,ww=r*(.16+.11*rand(j*31))*energy,lean=dx*ht*.66+Math.sin(p*10+j)*ht*.22,tx=bx+lean,ty=by-ht;
   if(ht<.2)continue;var hgr=g.createLinearGradient(bx,by,tx,ty);hgr.addColorStop(0,rgba(c[3],fade*.84));hgr.addColorStop(.44,rgba(c[1],fade*.81));hgr.addColorStop(1,rgba(c[0],0));g.fillStyle=hgr;g.beginPath();g.moveTo(bx-ww,by);g.quadraticCurveTo(bx-ww*1.4+lean*.45,by-ht*.56,tx,ty);g.quadraticCurveTo(bx+ww*1.25+lean*.4,by-ht*.34,bx+ww,by);g.closePath();g.fill()}
 }
 var n=e.tier===2?18:e.tier===1?12:6;for(var i=0;i<n;i++){var a=rand(e.id*71+i*19)*tau,vel=(.6+rand(i*73+e.id)*.6)*reach,dist=r*.15+vel*p*1.4,dx=Math.cos(a),dy=Math.sin(a),x=e.x+dx*dist,y=e.y+dy*dist*.82,ln=r*(.17+rand(i*19+3)*.4)*energy*(1-p*.6),color=i%3===0?c[3]:i%2?c[2]:c[1];
 if(e.style==='neon'){line(g,[{x:x-dx*ln,y:y-dy*ln},{x:x+dy*ln*.4,y:y-dx*ln*.4},{x:x+dx*ln,y:y+dy*ln}],color,r*.11,fade*.97)}
 else if(e.style==='molten'){line(g,[{x:x-dx*ln,y:y-dy*ln},{x:x+dx*ln,y:y+dy*ln}],color,r*.14,fade*.97);dot(g,x,y,r*.06,c[2],fade)}
 else{g.fillStyle=rgba(color,fade*.95);g.beginPath();g.moveTo(x+dx*ln,y+dy*ln);g.lineTo(x-dy*ln*.44,y+dx*ln*.44);g.lineTo(x-dx*ln,y-dy*ln);g.lineTo(x+dy*ln*.44,y-dx*ln*.44);g.closePath();g.fill()}}
});g.restore()}
function aura(g,x,y,r,t,side){if(!active())return false;var c=colors[selected],s=(t||0)/1000;g.save();g.globalCompositeOperation='lighter';localGlow(g,x,y,r,c[1],.16);for(var i=0;i<5;i++){var a=s*2.8+i*tau/5,px=x+Math.cos(a)*r*.67,py=y+Math.sin(a)*r*.52,dx=Math.cos(a),dy=Math.sin(a);line(g,[{x:px-dx*r*.13,y:py-dy*r*.13},{x:px,y:py},{x:px+dx*r*.07,y:py+dy*r*.1}],i%2?c[3]:c[1],r*.027,.6)}g.restore();return true}
function reset(){events=[];serial=0}
function init(){var row=root.document.getElementById('gta-ballfx-options');if(!row)return;row.querySelectorAll('button').forEach(function(b){b.addEventListener('click',function(){select(b.dataset.ballfx)})});refresh();load()}
root.GTABallFX={active:active,get:get,select:select,ball:ball,trail:trail,burst:burst,step:step,drawEvents:drawEvents,aura:aura,reset:reset,names:names};
if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',init);else init()
})(window);
