/* Football Battle GTA original basket style renderer. Art and meshes only; no physics. */
(function(root){
'use strict';
var ids=['neon','sunset','frost','classic'],names={neon:'Neon Cage',sunset:'Sunset Trophy',frost:'Frost Core',classic:'Классика'};
var selected='neon',ready=false,failed=false,img=null,cache={},keys=[],pulse=[null,null],CW=512,CH=352;
var mats={neon:{wire:'#b9c4d6',dark:'#111826',mid:'#515d74',light:'#a2b3c9',plate:'#101522'},sunset:{wire:'#f3be75',dark:'#41220c',mid:'#ad672e',light:'#ffda91',plate:'#24180f'},frost:{wire:'#cfe9ff',dark:'#24374f',mid:'#738eb2',light:'#e9faff',plate:'#142237'}};
try{var saved=root.localStorage.getItem('viceBasketStyle');if(ids.indexOf(saved)>=0)selected=saved}catch(e){}
function active(){return ready&&selected!=='classic'}
function get(){return selected}
function refresh(){var row=root.document.getElementById('gta-basket-options');if(row)row.querySelectorAll('button').forEach(function(b){var on=b.dataset.basket===selected;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});var e=root.document.getElementById('gta-basket-status');if(e)e.textContent=selected==='classic'?'Исходные корзины':ready?'':failed?'Не удалось загрузить оформление — используются исходные корзины.':'Загрузка корзин…'}
function load(){if(img)return;img=new root.Image();img.onload=function(){ready=img.naturalWidth===CW*2&&img.naturalHeight===CH*3;failed=!ready;refresh()};img.onerror=function(){failed=true;refresh()};img.src='/gta-baskets/frames.webp?v=1'}
function select(id){if(ids.indexOf(id)<0)return false;selected=id;cache={};keys=[];reset();try{root.localStorage.setItem('viceBasketStyle',id)}catch(e){}refresh();return true}
function now(){return root.performance?root.performance.now():Date.now()}
function hit(j,tier){if(!active()||(j!==0&&j!==1))return;pulse[j]={at:now(),power:[.45,.7,1][tier]||.45}}
function reset(){pulse=[null,null]}
function rgba(hex,a){if(!/^#[\da-f]{6}$/i.test(hex))hex='#c4d7ff';return 'rgba('+parseInt(hex.slice(1,3),16)+','+parseInt(hex.slice(3,5),16)+','+parseInt(hex.slice(5,7),16)+','+Math.max(0,Math.min(1,a)).toFixed(3)+')'}
function stroke(g,x,y,X,Y,col,w){g.strokeStyle=col;g.lineWidth=Math.max(.12,w);g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
function trap(g,top,w,b,h){g.beginPath();g.moveTo(-w/2,top);g.lineTo(w/2,top);g.lineTo(b/2,top+h);g.lineTo(-b/2,top+h);g.closePath()}
function lineMesh(g,w,b,h,top,col,k,alpha,back){
 g.save();trap(g,top,w,b,h);g.clip();g.lineCap='round';g.lineJoin='round';
 var dx=Math.max(1.4*k,w/9),dy=dx*.96,span=w+h*1.2;
 // Two diagonal families, clipped to the actual basket interior, not a painted solid fill.
 g.strokeStyle=rgba('#08101b',alpha*.65);g.lineWidth=Math.max(.25,k*.38);g.beginPath();
 for(var x=-span/2-h;x<span/2+h;x+=dx){g.moveTo(x,top);g.lineTo(x+h*1.04,top+h);g.moveTo(x,top);g.lineTo(x-h*1.04,top+h)}
 g.stroke();g.strokeStyle=rgba(col,alpha);g.lineWidth=Math.max(.16,k*(back?.19:.23));g.beginPath();
 for(x=-span/2-h;x<span/2+h;x+=dx){g.moveTo(x+.10*k,top);g.lineTo(x+h*1.04+.10*k,top+h);g.moveTo(x+.10*k,top);g.lineTo(x-h*1.04+.10*k,top+h)}g.stroke();g.restore()
}
function surfaces(w,b,h,k,team,scale){
 scale=Math.max(1,Math.min(5,scale||1));var id=selected,key=[id,w,b,h,k,team,scale].join('|');if(cache[key])return cache[key];
 var m=mats[id],margin=Math.max(2*k,w*.06),depth=Math.min(h*.15,Math.max(1.2,k*3.1)),mh=h+depth+margin*2,mw=w+margin*2;
 function make(){var c=root.document.createElement('canvas');c.width=Math.ceil(mw*scale);c.height=Math.ceil(mh*scale);var g=c.getContext('2d');g.setTransform(c.width/mw,0,0,c.height/mh,0,0);g.translate(mw/2,depth+margin);return {c:c,g:g}}
 var a=make(),g=a.g,half=w*.42,col=team===0?'#ff3d6e':'#2fb8ff';
 // Slightly recessed rear mouth and wall, behind all live balls.
 var z=g.createLinearGradient(0,-depth,0,h);z.addColorStop(0,rgba(m.dark,.24));z.addColorStop(.75,rgba(m.dark,.16));z.addColorStop(1,rgba(m.dark,.45));
 trap(g,-depth,w*.84,b*.91,h+depth);g.fillStyle=z;g.fill();lineMesh(g,w*.84,b*.91,h+depth,-depth,m.wire,k,.21,true);
 g.lineCap='round';var lw=Math.max(.65,k*1.25),rail=g.createLinearGradient(0,-depth-lw,0,-depth+lw);rail.addColorStop(0,m.light);rail.addColorStop(.50,m.mid);rail.addColorStop(1,m.dark);
 stroke(g,-w*.5,0,-half,-depth,'#090f19',lw*1.55);stroke(g,half,-depth,w*.5,0,'#090f19',lw*1.55);stroke(g,-half,-depth,half,-depth,'#090f19',lw*1.55);
 stroke(g,-w*.5,0,-half,-depth,rail,lw);stroke(g,half,-depth,w*.5,0,rail,lw);stroke(g,-half,-depth,half,-depth,rail,lw);
 stroke(g,-half*.90,-depth+.08*k,half*.90,-depth+.08*k,rgba(col,.9),Math.max(.23,k*.38));
 var f=make();lineMesh(f.g,w*.94,b*.88,h*.92,h*.035,m.wire,k,.40,false);
 var data={back:a.c,front:f.c,w:mw,h:mh,offsetX:-mw/2,offsetY:-depth-margin,depth:depth};
 cache[key]=data;keys.push(key);if(keys.length>10){delete cache[keys.shift()]}return data
}
function back(g,cx,top,anchorX,anchorY,w,b,h,k,team,scale){
 if(!active()||w<=0||b<=0||h<=0)return false;var m=mats[selected],s=surfaces(w,b,h,k,team,scale),hy=top-7*k,wire=Math.max(.35,k*.40);
 g.save();g.lineCap='round';g.lineJoin='round';
 // Same moving anchor and actual basket center as classic.
 function cable(x,y,X,Y){stroke(g,x,y,X,Y,'#0a101b',wire+.55*k);stroke(g,x,y,X,Y,m.mid,wire);stroke(g,x-.04*k,y-.06*k,X-.04*k,Y-.06*k,m.light,Math.max(.10,wire*.48))}
 cable(anchorX,anchorY,cx,hy);cable(cx,hy,cx-w*.40,top-s.depth);cable(cx,hy,cx+w*.40,top-s.depth);
 g.fillStyle=m.dark;g.strokeStyle=m.light;g.lineWidth=Math.max(.15,k*.30);g.beginPath();g.ellipse(cx,hy,k*.77,k*.95,0,0,Math.PI*2);g.fill();g.stroke();
 g.drawImage(s.back,cx+s.offsetX,top+s.offsetY,s.w,s.h);g.restore();return true
}
function chamfer(g,x,y,w,h){var q=Math.min(h*.28,w*.12);g.beginPath();g.moveTo(x+q,y);g.lineTo(x+w-q,y);g.lineTo(x+w,y+q);g.lineTo(x+w,y+h-q);g.lineTo(x+w-q,y+h);g.lineTo(x+q,y+h);g.lineTo(x,y+h-q);g.lineTo(x,y+q);g.closePath()}
function score(g,cx,top,w,h,k,team,value){
 var m=mats[selected],col=team===0?'#ff4269':'#42cfff',pw=w*.61,ph=h*.26,x=cx-pw/2,y=top+h*.73,z=Math.max(.25,k*.34);
 var metal=g.createLinearGradient(0,y,0,y+ph);metal.addColorStop(0,m.light);metal.addColorStop(.30,m.mid);metal.addColorStop(1,m.dark);
 // Enlarge the original art's blank plaque just enough to keep live points readable.
 chamfer(g,x,y,pw,ph);g.fillStyle=metal;g.fill();g.strokeStyle='#080d18';g.lineWidth=z*1.15;g.stroke();
 g.save();chamfer(g,x,y,pw,ph);g.clip();g.drawImage(img,team*CW+Math.round(CW*.318),ids.indexOf(selected)*CH+Math.round(CH*.745),Math.round(CW*.365),Math.round(CH*.25),x,y,pw,ph);g.restore();
 var str=String(Math.max(0,Math.floor(Number(value)||0))),size=ph*.73,max=pw-z*5;
 g.font='900 '+size+'px Oswald, Arial, sans-serif';var tw=g.measureText(str).width;if(tw>max){size*=max/tw;g.font='900 '+size+'px Oswald, Arial, sans-serif'}
 g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.strokeStyle='#07101a';g.lineWidth=Math.max(.14,size*.065);g.strokeText(str,cx,y+ph*.53,max);g.fillStyle='#ffffff';g.fillText(str,cx,y+ph*.53,max);
}
function front(g,cx,top,w,b,h,k,team,value,scale,j){
 if(!active()||w<=0||b<=0||h<=0)return false;var a=surfaces(w,b,h,k,team,scale),row=ids.indexOf(selected),col=team===0?'#ff4269':'#2fb8ff';
 g.save();g.drawImage(a.front,cx+a.offsetX,top+a.offsetY,a.w,a.h);
 // The normalized front sprite contains only rails and a transparent open interior.
 // Draw it at the existing physical dimensions (including the live swaying center).
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 var aw=w*1.045,ah=h*1.018;g.drawImage(img,team*CW,row*CH,CW,CH,cx-aw/2,top-ah*.008,aw,ah);
 score(g,cx,top,w,h,k,team,value);
 var ev=pulse[j];if(ev){var u=(now()-ev.at)/480;if(u<1&&u>=0){var a=ev.power*Math.pow(1-u,1.7);
   g.globalCompositeOperation='lighter';g.lineCap='round';
   stroke(g,cx-w*.36,top+h*.035,cx+w*.36,top+h*.035,rgba(col,a*.42),Math.max(.25,k*1.1));
   stroke(g,cx-w*.34,top+h*.035,cx+w*.34,top+h*.035,rgba('#ffffff',a*.74),Math.max(.15,k*.30));
   var glow=g.createRadialGradient(cx,top,0,cx,top,w*.55);glow.addColorStop(0,rgba(col,a*.18));glow.addColorStop(1,rgba(col,0));g.fillStyle=glow;g.fillRect(cx-w*.55,top-w*.18,w*1.1,w*.45);
 }else if(u>=1)pulse[j]=null}
 g.restore();return true
}
function init(){var row=root.document.getElementById('gta-basket-options');if(!row)return;row.querySelectorAll('button').forEach(function(b){b.addEventListener('click',function(){select(b.dataset.basket)})});refresh();load()}
root.GTABaskets={active:active,get:get,select:select,back:back,front:front,hit:hit,reset:reset,names:names};
if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',init);else init()
})(window);
