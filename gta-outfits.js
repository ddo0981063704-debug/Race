/* Football Battle GTA / Sunset Edition: animated outfits v1.
 * Original artwork: 6 atlases, each with 16 complete body frames.
 * Game state, gift scoring, timing, trajectories and customizable avatar circles
 * remain in gta.html; this renderer never changes these values.
 */
(function(root){
'use strict';
var M={"cell":256,"frames":{"anime_red":{"idle":{"i":0,"ax":144.85,"ay":7.53,"scale":0.091797,"pixels":25984},"idleL":{"i":1,"ax":153.1,"ay":8.35,"scale":0.092107,"pixels":25213},"idleR":{"i":2,"ax":151.51,"ay":9.2,"scale":0.092431,"pixels":24933},"wind":{"i":3,"ax":172.65,"ay":8.37,"scale":0.092116,"pixels":22850},"kick":{"i":4,"ax":122.58,"ay":6.67,"scale":0.091474,"pixels":22467},"follow":{"i":5,"ax":119.93,"ay":14.68,"scale":0.094575,"pixels":23251},"jump":{"i":6,"ax":132.38,"ay":26.39,"scale":0.094275,"pixels":22281},"land":{"i":7,"ax":143.89,"ay":26.33,"scale":0.108464,"pixels":24726},"heelA":{"i":8,"ax":148.01,"ay":8.34,"scale":0.092103,"pixels":20694},"heel":{"i":9,"ax":198.71,"ay":8.86,"scale":0.092465,"pixels":22680},"header":{"i":10,"ax":188.6,"ay":9.52,"scale":0.088414,"pixels":26262},"jugF":{"i":11,"ax":134.23,"ay":7.49,"scale":0.091784,"pixels":22849},"cheer":{"i":12,"ax":109.97,"ay":45.87,"scale":0.108953,"pixels":21652},"front":{"i":13,"ax":127.58,"ay":10.46,"scale":0.094398,"pixels":24391},"back":{"i":14,"ax":130.9,"ay":14.11,"scale":0.097063,"pixels":25155},"give":{"i":15,"ax":133.59,"ay":7.8,"scale":0.091898,"pixels":24809}},"anime_blue":{"idle":{"i":0,"ax":137.89,"ay":5.86,"scale":0.091172,"pixels":25606},"idleL":{"i":1,"ax":147.73,"ay":7.52,"scale":0.091794,"pixels":24788},"idleR":{"i":2,"ax":140.55,"ay":9.18,"scale":0.092426,"pixels":23015},"wind":{"i":3,"ax":163.88,"ay":5.85,"scale":0.09117,"pixels":22866},"kick":{"i":4,"ax":114.43,"ay":5,"scale":0.090854,"pixels":22896},"follow":{"i":5,"ax":116.89,"ay":21.45,"scale":0.097366,"pixels":21467},"jump":{"i":6,"ax":124.37,"ay":6.04,"scale":0.083074,"pixels":20936},"land":{"i":7,"ax":147.62,"ay":14.09,"scale":0.098107,"pixels":24004},"heelA":{"i":8,"ax":152.68,"ay":5.84,"scale":0.091164,"pixels":21174},"heel":{"i":9,"ax":199.78,"ay":5.84,"scale":0.091165,"pixels":21286},"header":{"i":10,"ax":186.87,"ay":7.87,"scale":0.087814,"pixels":23860},"jugF":{"i":11,"ax":124.73,"ay":6.63,"scale":0.091461,"pixels":22271},"cheer":{"i":12,"ax":119.91,"ay":38.18,"scale":0.105017,"pixels":20335},"front":{"i":13,"ax":128.86,"ay":3.28,"scale":0.090223,"pixels":23761},"back":{"i":14,"ax":131.84,"ay":1.58,"scale":0.089609,"pixels":23975},"give":{"i":15,"ax":129.42,"ay":3.11,"scale":0.09016,"pixels":22768}},"neo_blue":{"idle":{"i":0,"ax":153.02,"ay":5.85,"scale":0.091168,"pixels":26205},"idleL":{"i":1,"ax":150.67,"ay":6.68,"scale":0.091478,"pixels":25685},"idleR":{"i":2,"ax":159.07,"ay":5.85,"scale":0.091169,"pixels":25742},"wind":{"i":3,"ax":179.99,"ay":7.54,"scale":0.0918,"pixels":23747},"kick":{"i":4,"ax":124.26,"ay":7.49,"scale":0.091784,"pixels":23982},"follow":{"i":5,"ax":119.59,"ay":18.62,"scale":0.09618,"pixels":22238},"jump":{"i":6,"ax":134.94,"ay":6.98,"scale":0.08408,"pixels":22476},"land":{"i":7,"ax":140.99,"ay":24.92,"scale":0.106183,"pixels":26813},"heelA":{"i":8,"ax":163.02,"ay":6.71,"scale":0.091489,"pixels":22594},"heel":{"i":9,"ax":215.37,"ay":8.39,"scale":0.092124,"pixels":22481},"header":{"i":10,"ax":182.26,"ay":7.71,"scale":0.087757,"pixels":27235},"jugF":{"i":11,"ax":132.13,"ay":9.13,"scale":0.092404,"pixels":23812},"cheer":{"i":12,"ax":126.39,"ay":39.57,"scale":0.105708,"pixels":22103},"front":{"i":13,"ax":128.84,"ay":6.26,"scale":0.092107,"pixels":24405},"back":{"i":14,"ax":129.27,"ay":6.69,"scale":0.091482,"pixels":24665},"give":{"i":15,"ax":138.17,"ay":9.62,"scale":0.092594,"pixels":24969}},"aura_blue":{"idle":{"i":0,"ax":151.67,"ay":6.69,"scale":0.091482,"pixels":28238},"idleL":{"i":1,"ax":136.7,"ay":9.97,"scale":0.092727,"pixels":27433},"idleR":{"i":2,"ax":148.99,"ay":9.2,"scale":0.092431,"pixels":26665},"wind":{"i":3,"ax":155.01,"ay":10.82,"scale":0.093054,"pixels":24773},"kick":{"i":4,"ax":123.05,"ay":13.26,"scale":0.09635,"pixels":23816},"follow":{"i":5,"ax":119.5,"ay":26.85,"scale":0.099709,"pixels":20917},"jump":{"i":6,"ax":127.49,"ay":16.32,"scale":0.087097,"pixels":22333},"land":{"i":7,"ax":142.24,"ay":37.37,"scale":0.121565,"pixels":25408},"heelA":{"i":8,"ax":143.38,"ay":8.32,"scale":0.092098,"pixels":20796},"heel":{"i":9,"ax":198.35,"ay":5.84,"scale":0.091166,"pixels":21768},"header":{"i":10,"ax":192.25,"ay":10.51,"scale":0.088776,"pixels":23666},"jugF":{"i":11,"ax":141.3,"ay":5.83,"scale":0.091162,"pixels":21386},"cheer":{"i":12,"ax":121.91,"ay":40.72,"scale":0.106288,"pixels":22840},"front":{"i":13,"ax":127.17,"ay":7.5,"scale":0.091787,"pixels":25612},"back":{"i":14,"ax":130.49,"ay":6.66,"scale":0.091472,"pixels":25633},"give":{"i":15,"ax":143.78,"ay":6.86,"scale":0.091545,"pixels":24817}},"neo_red":{"idle":{"i":0,"ax":146.89,"ay":9.26,"scale":0.092453,"pixels":26641},"idleL":{"i":1,"ax":153.43,"ay":7.6,"scale":0.091823,"pixels":25713},"idleR":{"i":2,"ax":146.07,"ay":7.58,"scale":0.091818,"pixels":25330},"wind":{"i":3,"ax":164.54,"ay":10.06,"scale":0.092762,"pixels":24159},"kick":{"i":4,"ax":122.34,"ay":9.2,"scale":0.092597,"pixels":22171},"follow":{"i":5,"ax":120.77,"ay":16,"scale":0.095108,"pixels":20559},"jump":{"i":6,"ax":127.34,"ay":10.42,"scale":0.084587,"pixels":20229},"land":{"i":7,"ax":133.4,"ay":29.16,"scale":0.111659,"pixels":22741},"heelA":{"i":8,"ax":182.41,"ay":8.2,"scale":0.092051,"pixels":20118},"heel":{"i":9,"ax":181.31,"ay":11.76,"scale":0.093422,"pixels":21126},"header":{"i":10,"ax":181.35,"ay":10.42,"scale":0.088744,"pixels":22826},"jugF":{"i":11,"ax":133.64,"ay":6.32,"scale":0.091343,"pixels":21225},"cheer":{"i":12,"ax":127.45,"ay":45.15,"scale":0.108574,"pixels":22838},"front":{"i":13,"ax":124.78,"ay":12.38,"scale":0.093664,"pixels":23254},"back":{"i":14,"ax":125,"ay":13.3,"scale":0.094027,"pixels":24376},"give":{"i":15,"ax":136.54,"ay":14.88,"scale":0.094656,"pixels":23747}},"aura_red":{"idle":{"i":0,"ax":144.54,"ay":7.54,"scale":0.091803,"pixels":26025},"idleL":{"i":1,"ax":147.93,"ay":6.7,"scale":0.091485,"pixels":25265},"idleR":{"i":2,"ax":139.18,"ay":8.44,"scale":0.092142,"pixels":25282},"wind":{"i":3,"ax":167.29,"ay":7.56,"scale":0.09181,"pixels":23061},"kick":{"i":4,"ax":136.85,"ay":9.21,"scale":0.092436,"pixels":22001},"follow":{"i":5,"ax":134.92,"ay":26.99,"scale":0.099774,"pixels":19772},"jump":{"i":6,"ax":128,"ay":7.31,"scale":0.083508,"pixels":18347},"land":{"i":7,"ax":139.35,"ay":19.52,"scale":0.101741,"pixels":24832},"heelA":{"i":8,"ax":161.93,"ay":8.39,"scale":0.092124,"pixels":20301},"heel":{"i":9,"ax":185.2,"ay":6.72,"scale":0.091493,"pixels":20736},"header":{"i":10,"ax":189.5,"ay":6.88,"scale":0.087456,"pixels":23296},"jugF":{"i":11,"ax":127.17,"ay":7.5,"scale":0.091787,"pixels":22665},"cheer":{"i":12,"ax":114.74,"ay":40.37,"scale":0.106112,"pixels":23047},"front":{"i":13,"ax":128.83,"ay":8.74,"scale":0.093377,"pixels":24092},"back":{"i":14,"ax":129.66,"ay":11.65,"scale":0.095027,"pixels":24101},"give":{"i":15,"ax":138.93,"ay":6.82,"scale":0.091532,"pixels":23621}}}};
var KEY='viceOutfitStyle',LIST=['anime','neo','aura','classic'],NAMES={anime:'Anime Pro',neo:'Neo Striker',aura:'Aura Elite',classic:'Классика'};
var current='anime',atlases={},ready={},failed={};
try{var saved=root.localStorage.getItem(KEY);if(LIST.indexOf(saved)>=0)current=saved}catch(e){}
function imageKey(style,side){return style+'_'+(side?'blue':'red')}
function preload(style,side){
 var key=imageKey(style,side);
 if(atlases[key])return;
 var im=new root.Image();atlases[key]=im;
 im.onload=function(){ready[key]=true;refresh()};
 im.onerror=function(){failed[key]=true;refresh()};
 im.src='/gta-outfits/'+key+'.webp?v=1';
}
function available(style,side){return !!ready[imageKey(style,side)]}
function isActive(side){return current!=='classic'&&available(current,side)}
function status(){if(current==='classic')return 'Оригинальный вид';
 var red=imageKey(current,0),blue=imageKey(current,1);
 if(failed[red]||failed[blue])return 'Не удалось загрузить кадры; используется исходный вид.';
 return ready[red]&&ready[blue]?'Экипировка для обеих команд загружена':'Загрузка анимации…';
}
function refresh(){
 var row=root.document.getElementById('gta-outfit-options');
 if(row)row.querySelectorAll('button').forEach(function(b){var on=b.dataset.outfit===current;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});
 var e=root.document.getElementById('gta-outfit-status');if(e)e.textContent=status();
}
function select(s){
 if(LIST.indexOf(s)<0)return false;
 current=s;try{root.localStorage.setItem(KEY,s)}catch(e){}
 if(s!=='classic'){preload(s,0);preload(s,1)}refresh();return true;
}
// Preserve a pose-specific neck anchor and grounded foot baseline from the old game.
// Alternate-leg shots use the matching illustrated kick poses; their existing game
// movement, ball contact time, body rotation and gift tier are unchanged.
var MAP={idle:'idle',idleL:'idleL',idleR:'idleR',wind:'wind',windB:'wind',
 kick:'kick',kickB:'kick',follow:'follow',followB:'follow',jump:'jump',land:'land',
 heelA:'heelA',heel:'heel',header:'header',jugI:'idle',jugF:'jugF',cheer:'cheer',
 front:'front',back:'back',give:'give',wA:'idleL',wB:'idle',wC:'idleR',cA:'give',cB:'give',cC:'give'};
// Ground kick: the illustrated 'kick' leg is horizontal, so for a ball lying on the grass the same leg
// is turned down around the hip (made once per atlas). Air kicks keep the original frame.
var LOW={},LEG_TOP=[130,82,160,90,212,95,226,84,256,84,256,150,150,150,126,124];
function lowKick(key,im,c){
 if(LOW[key])return LOW[key];
 var cv=root.document.createElement('canvas');cv.width=cv.height=c;var q=cv.getContext('2d');
 function path(first){q.beginPath();q.moveTo(first,first<120?84:80);for(var n=0;n<LEG_TOP.length;n+=2)q.lineTo(LEG_TOP[n],LEG_TOP[n+1]);q.lineTo(first,122);q.closePath()}
 q.drawImage(im,0,c,c,c,0,0,c,c);
 q.globalCompositeOperation='destination-out';path(122);q.fill();q.lineWidth=7;q.lineJoin='round';q.stroke();q.globalCompositeOperation='source-over';
 q.save();q.translate(112,98);q.rotate(.73);q.translate(-112,-98);path(108);q.clip();q.drawImage(im,0,c,c,c,0,0,c,c);q.restore();
 return LOW[key]=cv;
}
function draw(g,side,P,J,x,dir,y,k,view,pose){
 if(!isActive(side))return false;
 var key=imageKey(current,side),low=pose==='kickLow',name=low?'kick':MAP[pose]||'idle',d=M.frames[key][name],im=atlases[key],c=M.cell;
 if(!d||!im||!im.complete||!im.naturalWidth)return false;
 // Front/back drawings already face the viewer, so do not reverse their clothing.
 // The existing spin's horizontal squeezing and rotation are applied outside.
 var sx=d.i%4*c,sy=Math.floor(d.i/4)*c,w=c*d.scale;
 g.save();g.translate(x+k*.5,y);g.scale((view==='front'||view==='back'?1:dir)*k,k);g.imageSmoothingEnabled=true;
 if(low)g.drawImage(lowKick(key,im,c),-d.ax*d.scale,8.15-d.ay*d.scale,w,w);
 else g.drawImage(im,sx,sy,c,c,-d.ax*d.scale,8.15-d.ay*d.scale,w,w);
 g.restore();return true;
}
function headScale(side){return isActive(side)?8.7:11}
function init(){
 var row=root.document.getElementById('gta-outfit-options');if(!row)return;
 row.querySelectorAll('button').forEach(function(b){b.addEventListener('click',function(){select(b.dataset.outfit)})});
 // First selected outfit immediately, remaining outfits lazily preloaded soon after.
 select(current);
 root.setTimeout(function(){['anime','neo','aura'].forEach(function(s){preload(s,0);preload(s,1)})},1000);
}
root.GTAOutfits={draw:draw,active:isActive,select:select,get:function(){return current},headScale:headScale,init:init,styles:LIST,names:NAMES,available:available};
if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',init);else init();
})(typeof window==='undefined'?globalThis:window);
