/* Battle Wall GTA — same direct-frame architecture as Football Battle GTA.
 * Every frame is a separately illustrated, complete body; no runtime limb assembly.
 * Pose timing, movement, rotation and avatars stay in wall.html.
 */
(function(root){
'use strict';
var M={"cell":256,"cols":4,"rows":3,"poses":["pushA","pushB","skid","load","wA","wB","wC","stag","sit","fly","cheer","idle"],"neckY":8.15,"frames":{"athlete_red":{"pushA":{"i":0,"ax":132.904,"ay":8.269,"sx":0.107841,"sy":0.090302,"pixels":27646,"connected":1},"pushB":{"i":1,"ax":121.703,"ay":8.358,"sx":0.104092,"sy":0.091129,"pixels":25638,"connected":1},"skid":{"i":2,"ax":137.84,"ay":9.1,"sx":0.106579,"sy":0.101856,"pixels":24445,"connected":1},"load":{"i":3,"ax":123.064,"ay":9.114,"sx":0.094466,"sy":0.094466,"pixels":25831,"connected":1},"wA":{"i":4,"ax":119.969,"ay":7.536,"sx":0.093854,"sy":0.093854,"pixels":19995,"connected":1},"wB":{"i":5,"ax":127.158,"ay":6.685,"sx":0.093527,"sy":0.093527,"pixels":20470,"connected":1},"wC":{"i":6,"ax":124.642,"ay":7.519,"sx":0.093847,"sy":0.093847,"pixels":27114,"connected":1},"stag":{"i":7,"ax":121.907,"ay":34.703,"sx":0.105642,"sy":0.105642,"pixels":27806,"connected":1},"sit":{"i":8,"ax":99.484,"ay":53.945,"sx":0.101882,"sy":0.089656,"pixels":22430,"connected":1},"fly":{"i":9,"ax":118.16,"ay":54.2,"sx":0.111026,"sy":0.111026,"pixels":27726,"connected":1},"cheer":{"i":10,"ax":120.22,"ay":54.645,"sx":0.116371,"sy":0.116371,"pixels":24554,"connected":1},"idle":{"i":11,"ax":125.316,"ay":8.578,"sx":0.094257,"sy":0.094257,"pixels":20504,"connected":1}},"athlete_blue":{"pushA":{"i":0,"ax":125.901,"ay":6.679,"sx":0.104975,"sy":0.089505,"pixels":28362,"connected":1},"pushB":{"i":1,"ax":116.666,"ay":7.519,"sx":0.106784,"sy":0.092709,"pixels":25800,"connected":1},"skid":{"i":2,"ax":128,"ay":7.519,"sx":0.103225,"sy":0.09658,"pixels":26126,"connected":1},"load":{"i":3,"ax":122.505,"ay":7.536,"sx":0.093854,"sy":0.093854,"pixels":24630,"connected":1},"wA":{"i":4,"ax":134.021,"ay":8.441,"sx":0.094204,"sy":0.094204,"pixels":19258,"connected":1},"wB":{"i":5,"ax":134.905,"ay":8.453,"sx":0.094208,"sy":0.094208,"pixels":20847,"connected":1},"wC":{"i":6,"ax":128,"ay":7.589,"sx":0.093874,"sy":0.093874,"pixels":26527,"connected":1},"stag":{"i":7,"ax":117.813,"ay":40.466,"sx":0.108534,"sy":0.108534,"pixels":27388,"connected":1},"sit":{"i":8,"ax":100.898,"ay":55.868,"sx":0.102835,"sy":0.090495,"pixels":24134,"connected":1},"fly":{"i":9,"ax":113.964,"ay":49.324,"sx":0.108342,"sy":0.108342,"pixels":29347,"connected":1},"cheer":{"i":10,"ax":120.765,"ay":53.476,"sx":0.115682,"sy":0.115682,"pixels":25207,"connected":1},"idle":{"i":11,"ax":113.326,"ay":8.453,"sx":0.094208,"sy":0.094208,"pixels":25068,"connected":1}},"exo_blue":{"pushA":{"i":0,"ax":132.953,"ay":16.557,"sx":0.109551,"sy":0.095185,"pixels":27944,"connected":1},"pushB":{"i":1,"ax":118.211,"ay":14.363,"sx":0.106242,"sy":0.092412,"pixels":24728,"connected":1},"skid":{"i":2,"ax":129.247,"ay":13.311,"sx":0.106049,"sy":0.100722,"pixels":23356,"connected":1},"load":{"i":3,"ax":122.857,"ay":10.143,"sx":0.09487,"sy":0.09487,"pixels":24937,"connected":1},"wA":{"i":4,"ax":125.364,"ay":10.271,"sx":0.09492,"sy":0.09492,"pixels":19106,"connected":1},"wB":{"i":5,"ax":135.935,"ay":10.29,"sx":0.094928,"sy":0.094928,"pixels":18739,"connected":1},"wC":{"i":6,"ax":122.227,"ay":10.329,"sx":0.094943,"sy":0.094943,"pixels":25533,"connected":1},"stag":{"i":7,"ax":108.274,"ay":46.774,"sx":0.111886,"sy":0.111886,"pixels":26560,"connected":1},"sit":{"i":8,"ax":93.352,"ay":57.838,"sx":0.105483,"sy":0.092825,"pixels":22048,"connected":1},"fly":{"i":9,"ax":120.581,"ay":54.2,"sx":0.111026,"sy":0.111026,"pixels":27865,"connected":1},"cheer":{"i":10,"ax":109.105,"ay":62.795,"sx":0.12141,"sy":0.12141,"pixels":24848,"connected":1},"idle":{"i":11,"ax":113.943,"ay":10.271,"sx":0.09492,"sy":0.09492,"pixels":24806,"connected":1}},"exo_red":{"pushA":{"i":0,"ax":128.866,"ay":12.796,"sx":0.097614,"sy":0.092859,"pixels":26723,"connected":1},"pushB":{"i":1,"ax":119.978,"ay":13.913,"sx":0.098884,"sy":0.092236,"pixels":23876,"connected":1},"skid":{"i":2,"ax":124.498,"ay":12.879,"sx":0.093541,"sy":0.10024,"pixels":22288,"connected":1},"load":{"i":3,"ax":126.677,"ay":8.527,"sx":0.094237,"sy":0.094237,"pixels":22849,"connected":1},"wA":{"i":4,"ax":131.618,"ay":8.618,"sx":0.094273,"sy":0.094273,"pixels":18446,"connected":1},"wB":{"i":5,"ax":132.956,"ay":9.505,"sx":0.094619,"sy":0.094619,"pixels":18964,"connected":1},"wC":{"i":6,"ax":124.835,"ay":8.618,"sx":0.094273,"sy":0.094273,"pixels":25200,"connected":1},"stag":{"i":7,"ax":109.689,"ay":45.602,"sx":0.111247,"sy":0.111247,"pixels":25341,"connected":1},"sit":{"i":8,"ax":97.029,"ay":62.518,"sx":0.111197,"sy":0.097853,"pixels":20738,"connected":1},"fly":{"i":9,"ax":126.066,"ay":50.642,"sx":0.109055,"sy":0.109055,"pixels":28258,"connected":1},"cheer":{"i":10,"ax":123.297,"ay":54.924,"sx":0.116536,"sy":0.116536,"pixels":25791,"connected":1},"idle":{"i":11,"ax":119.055,"ay":9.473,"sx":0.094606,"sy":0.094606,"pixels":24239,"connected":1}}}};
var KEY='wallOutfitStyle',LIST=['athlete','exo','classic'],NAMES={athlete:'Athlete · 1',exo:'Exosuit · 5',classic:'Классика'};
var current='athlete',atlases={},ready={},failed={};
try{var saved=root.localStorage.getItem(KEY);if(LIST.indexOf(saved)>=0)current=saved}catch(e){}
function imageKey(style,side){return style+'_'+(side?'blue':'red')}
function preload(style,side){
 if(style==='classic')return;
 var key=imageKey(style,side);if(atlases[key])return;
 var im=new root.Image();atlases[key]=im;
 im.onload=function(){if(im.naturalWidth===M.cell*M.cols&&im.naturalHeight===M.cell*M.rows)ready[key]=true;else failed[key]=true;refresh()};
 im.onerror=function(){failed[key]=true;refresh()};
 im.src='/wall-outfits/'+key+'.webp?v=3';
}
function available(style,side){return !!ready[imageKey(style,side)]}
function isActive(side){return current!=='classic'&&available(current,0)&&available(current,1)&&(side===undefined||side===0||side===1)}
function status(){if(current==='classic')return 'Оригинальный вид';
 var red=imageKey(current,0),blue=imageKey(current,1);
 if(failed[red]||failed[blue])return 'Не удалось загрузить анимацию; используется исходный вид.';
 return isActive()?'Экипировка обеих команд загружена':'Загрузка анимации…';
}
function refresh(){
 var row=root.document.getElementById('wall-outfit-options');
 if(row)row.querySelectorAll('button[data-wall-outfit]').forEach(function(b){var on=b.dataset.wallOutfit===current;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});
 var e=root.document.getElementById('wall-outfit-status');if(e)e.textContent=status();
}
function select(style){
 if(LIST.indexOf(style)<0)return false;
 current=style;try{root.localStorage.setItem(KEY,style)}catch(e){}
 preload(style,0);preload(style,1);refresh();return true;
}
// Push frames are drawn upright and then leaned by the game, which lifts the rear foot off the floor.
// Once per atlas the rear shin is eased down so its toe meets the ground: [rear foot edge, front heel, shift px].
// "reach" moves the body a hair towards the wall so both palms touch it. Pictures only; physics is untouched.
var REAR={athlete_red:{pushA:[80,150,29],pushB:[90,113,18]},athlete_blue:{pushA:[86,148,25],pushB:[98,120,9]},exo_blue:{pushA:[82,142,22],pushB:[92,108,27]},exo_red:{pushA:[76,138,24],pushB:[86,122,25]}};
var REACH=[.7,.35],planted={};
function plantedFrame(key,pose,im,sx,sy,c){
 var id=key+pose;if(planted[id])return planted[id];
 var q=REAR[key][pose],cv=root.document.createElement('canvas');cv.width=c;cv.height=c+40;
 var g=cv.getContext('2d'),y0=112,y1=212;
 for(var x=0;x<c;x++){var w=x<=q[0]?1:x>=q[1]?0:(q[1]-x)/(q[1]-q[0]);w=w*w*(3-2*w);var D=q[2]*w;
  if(D<.05){g.drawImage(im,sx+x,sy,1,c,x,0,1,c);continue}
  g.drawImage(im,sx+x,sy,1,y0,x,0,1,y0);
  for(var y=y0;y<y1;y+=4){var a=(y-y0)/(y1-y0),b=(y+4-y0)/(y1-y0),da=D*a*a*(3-2*a),db=D*b*b*(3-2*b);g.drawImage(im,sx+x,sy+y,1,4,x,y+da,1,4+db-da+.6)}
  g.drawImage(im,sx+x,sy+y1,1,c-y1,x,y1+D,1,c-y1)}
 return planted[id]=cv;
}
// Identical approach to GTAOutfits.draw: lookup on pose name,
// per-frame neck pivot/scale, a single bitmap draw, existing canvas transform.
function draw(g,side,pose,x,dir,y,k){
 if(!isActive(side)||!(k>0)||!isFinite(k))return false;
 var key=imageKey(current,side),d=M.frames[key][pose],im=atlases[key],c=M.cell;
 if(!d||!im||!im.complete||!im.naturalWidth)return false;
 var sx=d.i%M.cols*c,sy=Math.floor(d.i/M.cols)*c;
 g.save();g.translate(x+k*.5,y);g.scale((dir<0?-1:1)*k,k);g.imageSmoothingEnabled=true;
 if(REAR[key][pose])g.drawImage(plantedFrame(key,pose,im,sx,sy,c),REACH[side]-d.ax*d.sx,M.neckY-d.ay*d.sy,c*d.sx,(c+40)*d.sy);
 else g.drawImage(im,sx,sy,c,c,-d.ax*d.sx,M.neckY-d.ay*d.sy,c*d.sx,c*d.sy);
 g.restore();return true;
}
function init(){
 var row=root.document.getElementById('wall-outfit-options');
 if(row)row.querySelectorAll('button[data-wall-outfit]').forEach(function(b){b.addEventListener('click',function(){select(b.dataset.wallOutfit)})});
 select(current);
 if(root.setTimeout)root.setTimeout(function(){['athlete','exo'].forEach(function(s){preload(s,0);preload(s,1)})},1000);
}
root.WallOutfits={draw:draw,active:isActive,isActive:isActive,select:select,get:function(){return current},init:init,styles:LIST,names:NAMES,available:available,poses:M.poses.slice()};
if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',init);else init();
})(typeof window==='undefined'?globalThis:window);
