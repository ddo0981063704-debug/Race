/* Football Battle GTA - 3 optional original stadium backgrounds.
 * Visual-only module; does not touch scores, player outfits, game geometry, or physics.
 */
(function(root){
 'use strict';
 var choices=['neon','coast','aurora','classic'],names={neon:'Neon Metropolis',coast:'Sunset Coast',aurora:'Aurora Valley',classic:'Классика'};
 // Horizontal grass/stands boundary in the source images. Fractions allow any image size.
 var horizon={neon:.648,coast:.617,aurora:.679};
 var key='viceStadiumStyle',snowKey='viceStadiumSnow',active='neon',snow=true;
 try{var s=root.localStorage.getItem(key);if(choices.indexOf(s)>=0)active=s;snow=root.localStorage.getItem(snowKey)!=='0'}catch(e){}
 var pictures={},loaded={},failed={},cached=null,cacheKey="";
 function refresh(){
  var row=root.document.getElementById('gta-stadium-options');
  if(row)row.querySelectorAll('button').forEach(function(b){var on=b.dataset.stadium===active;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});
  var e=root.document.getElementById('gta-stadium-status');if(e)e.textContent=active==='classic'?'Исходный стадион':loaded[active]?'':failed[active]?'Стадион не загрузился — показан исходный фон.':'Загрузка стадиона…';
  var c=root.document.getElementById('gta-stadium-snow');if(c){c.checked=snow;c.disabled=active!=='aurora'}
 }
 function load(id){
  if(id==='classic'||pictures[id])return;var im=new root.Image();pictures[id]=im;
  im.onload=function(){loaded[id]=true;refresh()};
  im.onerror=function(){failed[id]=true;refresh()};
  im.src='/gta-stadiums/'+id+'.webp?v=1';
 }
 function select(id){if(choices.indexOf(id)<0)return false;active=id;try{root.localStorage.setItem(key,id)}catch(e){}load(id);refresh();return true}
 function setSnow(v){snow=!!v;try{root.localStorage.setItem(snowKey,snow?'1':'0')}catch(e){}refresh()}
 // Stable repeating particles, no dependence on gameplay or frame count.
 var particles=[];for(var i=0;i<42;i++){var v=Math.sin((i+1)*127.1)*43758.5453;var r=v-Math.floor(v),v2=Math.sin((i+1)*311.7)*43758.5453,r2=v2-Math.floor(v2);particles.push({x:r,y:r2,z:.3+(i%7)/8,speed:.024+(i%5)*.009})}
 function weather(g,t,w,top,h,scale){
  if(active!=='aurora'||!snow)return;
  g.save();g.beginPath();g.rect(0,top,w,h);g.clip();
  // Small flakes with independent movement; drawn behind players and balls.
  var sec=t/1000;for(var i=0;i<particles.length;i++){var p=particles[i],y=top+((p.y+sec*p.speed)%1)*h,x=((p.x+Math.sin(sec*.7+i)*.012+sec*.007)%1+1)%1*w;
   var rad=Math.max(.35,Math.min(1.65,(.45+p.z*.8)*w/420));
   g.fillStyle='rgba(239,248,255,'+(.20+p.z*.43)+')';g.beginPath();g.arc(x,y,rad,0,Math.PI*2);g.fill()
  }
  g.restore();
 }
 function draw(g,t,w,h,sb,pt,kp,rs){
  if(active==='classic'||!loaded[active])return false;
  var im=pictures[active];if(!im||!im.complete||!im.naturalWidth||w<=0||h<=0)return false;
  var top=Math.min(h-1,Math.max(0,sb+4)),scene=h-top;if(scene<4)return false;
  // Preserve the complete horizontal composition. Map the upper stands and grass
  // separately to a common horizon so the grass stays below the hanging baskets,
  // even when the mobile scene height is changed by the existing sliders.
  var srcH=im.naturalHeight,srcW=im.naturalWidth,src=srcH*horizon[active];
  var desired=top+scene*.59,limit=h-Math.max(14,29*kp),ground=Math.max(top+scene*.35,Math.min(desired,limit));
  // Keep the horizon within the usable area even at extreme people-size settings.
  ground=Math.min(h-2,Math.max(top+2,ground));
  // Rasterize once per choice and size, not twice per animation frame.
  var density=Math.max(1,rs||1),ck=[active,w,h,top,ground,density].join(':');
  if(ck!==cacheKey){
   var canvas=root.document.createElement('canvas');canvas.width=Math.max(1,Math.round(w*density));canvas.height=Math.max(1,Math.round(scene*density));
   var cg=canvas.getContext('2d');cg.setTransform(canvas.width/w,0,0,canvas.height/scene,0,0);cg.imageSmoothingEnabled=true;
   cg.drawImage(im,0,0,srcW,src,0,0,w,ground-top);
   cg.drawImage(im,0,src,srcW,srcH-src,0,ground-top,w,h-ground);
   var shade=cg.createLinearGradient(0,ground-top,0,scene);shade.addColorStop(0,'rgba(5,10,28,0)');shade.addColorStop(1,'rgba(7,13,31,0.14)');cg.fillStyle=shade;cg.fillRect(0,ground-top,w,h-ground);
   cached=canvas;cacheKey=ck;
  }
  g.save();g.imageSmoothingEnabled=true;g.drawImage(cached,0,top,w,scene);
  weather(g,t,w,top,scene,rs);
  // Occasional gentle audience sparkle well away from center of the playing field.
  var every=Math.floor(t/480),index=every%13;if(index<5){var x=w*(every%2?.87:.13),y=top+(ground-top)*(.70+index*.027),a=.35*Math.sin(Math.PI*((t%480)/480));if(a>0){g.fillStyle='rgba(230,248,255,'+a.toFixed(3)+')';g.beginPath();g.arc(x,y,Math.max(.5,w/500),0,Math.PI*2);g.fill()}}
  g.restore();return true;
 }
 function init(){
  var row=root.document.getElementById('gta-stadium-options');if(!row)return;
  row.querySelectorAll('button').forEach(function(b){b.addEventListener('click',function(){select(b.dataset.stadium)})});
  var c=root.document.getElementById('gta-stadium-snow');if(c)c.addEventListener('change',function(){setSnow(c.checked)});
  select(active);
  root.setTimeout(function(){['neon','coast','aurora'].forEach(load)},900);
 }
 root.GTAStadiums={draw:draw,select:select,get:function(){return active},setSnow:setSnow,getSnow:function(){return snow},init:init,names:names};
 if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',init);else init()
})(window);
