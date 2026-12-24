/* Battle Wall GTA — visual-only arena backgrounds with spectators.
 * Existing game coordinates, wall, players, scoring and all other modes are unchanged.
 */
(function(root){
'use strict';
var KEY='wallArenaStyle',CHOICES=['foundry','harbor','classic'];
var NAMES={foundry:'Industrial Foundry',harbor:'Harbor Night',classic:'Классика'};
var META={foundry:{horizon:.767,fanY:.590},harbor:{horizon:.721,fanY:.578}};
var current='foundry',pictures={},loaded={},failed={},cache=null,cacheKey='';
try{var s=root.localStorage.getItem(KEY);if(CHOICES.indexOf(s)>=0)current=s}catch(e){}
function ready(){return current!=='classic'&&!!loaded[current]}
function refresh(){
 var row=root.document.getElementById('wall-arena-options');if(row)row.querySelectorAll('button[data-arena]').forEach(function(b){var on=b.dataset.arena===current;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});
 var e=root.document.getElementById('wall-arena-status');
 if(e)e.textContent=current==='classic'?'Исходная арена':ready()?'':failed[current]?'Не удалось загрузить арену — показана исходная.':'Загрузка арены…';
}
function load(id){
 if(id==='classic'||pictures[id])return;
 var im=new root.Image();pictures[id]=im;
 im.onload=function(){if(im.naturalWidth>0&&im.naturalHeight>0)loaded[id]=true;else failed[id]=true;refresh()};
 im.onerror=function(){failed[id]=true;refresh()};
 im.src='/wall-arenas/'+id+'.webp?v=1';
}
function select(id){
 if(CHOICES.indexOf(id)<0)return false;
 current=id;cache=null;cacheKey='';
 try{root.localStorage.setItem(KEY,id)}catch(e){}
 load(id);refresh();return true;
}
// Source floor starts under the spectator rail. Fit to the same Yg used by wall/player feet.
// No changes to KP, Yg, PT, the actual floor collision geometry or physics.
function floorTop(sb,h,yg){
 var top=Math.max(0,Math.min(h-2,sb)),base=Math.max(top+3,Math.min(h-1,yg));
 return Math.max(top+2,Math.min(base-1,base-(base-top)*.23));
}
function draw(g,t,w,h,sb,yg,rs,hype){
 if(!ready()||!(w>0&&h>0&&h-sb>3))return false;
 var im=pictures[current];if(!im||!im.complete||!im.naturalWidth)return false;
 var top=Math.max(0,Math.min(h-2,sb)),scene=h-top,horizon=floorTop(sb,h,yg),srcY=Math.round(im.naturalHeight*META[current].horizon);
 var d=Math.max(1,Math.min(3,rs||1,Math.sqrt(4000000/(w*scene))));
 var ck=[current,w,h,top,horizon,d].join(':');
 if(cacheKey!==ck){
  var c=root.document.createElement('canvas');
  c.width=Math.max(1,Math.round(w*d));c.height=Math.max(1,Math.round(scene*d));
  var cg=c.getContext('2d');if(!cg)return false;
  cg.setTransform(c.width/w,0,0,c.height/scene,0,0);cg.imageSmoothingEnabled=true;
  cg.drawImage(im,0,0,im.naturalWidth,srcY,0,0,w,horizon-top);
  cg.drawImage(im,0,srcY,im.naturalWidth,im.naturalHeight-srcY,0,horizon-top,w,h-horizon);
  cache=c;cacheKey=ck;
 }
 g.save();g.fillStyle='#0c1320';g.fillRect(0,0,w,h);g.imageSmoothingEnabled=true;g.drawImage(cache,0,top,w,scene);
 // Small, deterministic camera flashes inside the pictured spectator tiers.
 // No duplicate procedural crowd, no hit effects, no gameplay/random-state writes.
 var tick=Math.floor(t/440),phase=(t%440)/440;
 if((tick%5===0||hype>.55&&tick%3===0)&&phase<.5){
  var p=(tick*7)%10,x=w*(p<5?.20+p*.052:.60+(p-5)*.052),
   y=top+(horizon-top)*(META[current].fanY/META[current].horizon)+Math.sin(tick*5)*Math.max(1,scene*.014),
   a=.45*Math.sin(Math.PI*phase*2),r=Math.max(1,Math.min(3,w*.0038));
  if(a>0){var gl=g.createRadialGradient(x,y,0,x,y,r*4);
   gl.addColorStop(0,'rgba(255,249,231,'+a.toFixed(3)+')');gl.addColorStop(1,'rgba(255,249,231,0)');
   g.fillStyle=gl;g.fillRect(x-r*4,y-r*4,r*8,r*8);g.fillStyle='rgba(255,255,255,'+Math.min(.85,a*1.7).toFixed(3)+')';g.beginPath();g.arc(x,y,r*.7,0,6.2832);g.fill()}
 }
 g.restore();return true;
}
function init(){
 var row=root.document.getElementById('wall-arena-options');
 if(row)row.querySelectorAll('button[data-arena]').forEach(function(b){b.addEventListener('click',function(){select(b.dataset.arena)})});
 select(current);if(root.setTimeout)root.setTimeout(function(){['foundry','harbor'].forEach(load)},900);
}
root.WallArenas={draw:draw,select:select,get:function(){return current},isActive:ready,floorTop:floorTop,names:NAMES,styles:CHOICES.slice(),init:init};
if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',init);else init();
})(typeof window==='undefined'?globalThis:window);
