/* Battle Wall GTA — steel wall #1, purely visual, bottom-origin sprite.
 * Body contact edges are calibrated to the original collision width WW.
 * Tilt, shake, shadow and position remain in wall.html. */
(function(root){
'use strict';
var img=new root.Image(),ready=false;
img.onload=function(){ready=img.naturalWidth>0&&img.naturalHeight>0};
img.onerror=function(){ready=false};
img.src='/wall-steel/steel.webp?v=1';
// Measured at the straight side panels in the trimmed alpha sprite.
var CONTACT_LEFT=49/409,CONTACT_RIGHT=360/409,BEACON_X=.5,BEACON_Y=.035;
function geometry(w,h){
 var dw=w/(CONTACT_RIGHT-CONTACT_LEFT);
 return {x:-dw*(CONTACT_LEFT+CONTACT_RIGHT)/2,y:-h,w:dw,h:h};
}
function draw(g,t,w,h){
 if(!ready||!img.complete||!(w>0&&h>0))return false;
 var d=geometry(w,h);
 g.save();g.imageSmoothingEnabled=true;
 g.drawImage(img,d.x,d.y,d.w,d.h);
 // Amber beacon pulse. No duplicate old beacon, no gameplay state changes.
 var bx=d.x+d.w*BEACON_X,by=d.y+d.h*BEACON_Y,r=w*.52;
 var a=.14+.28*(.5+.5*Math.cos(t/150));
 var gl=g.createRadialGradient(bx,by,0,bx,by,r);
 gl.addColorStop(0,'rgba(255,207,74,'+a.toFixed(3)+')');
 gl.addColorStop(1,'rgba(255,166,22,0)');
 g.globalCompositeOperation='lighter';g.fillStyle=gl;
 g.fillRect(bx-r,by-r,r*2,r*2);
 g.restore();return true;
}
root.WallSteel={draw:draw,geometry:geometry,isReady:function(){return ready}};
})(typeof window==='undefined'?globalThis:window);
