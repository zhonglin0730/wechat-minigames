import type {ArtAssets,CanvasContext} from './types';
import type {Rect} from './layout';
import {paperCutPath} from './paper';
import {paperBundle,printedBundle} from './storage-art';

/** The same coaster is shown as a bundle, pressed sheets, a cut blank and a partly clad paw. */
export function drawCoasterWork(c:CanvasContext,art:ArtAssets,r:Rect,stage:number){
 if(stage===1){
  const h=r.w*213/283,box={...r,y:r.y+(r.h-h)/2,h};
  if(!printedBundle(c,art,0,box))paperBundle(c,art,0,box);
  return;
 }
 c.save();c.translate(r.x+r.w/2,r.y+r.h/2);
 const scale=Math.min(r.w/56,r.h/47);
 c.scale(scale,scale);
 if(stage===2){
  c.rotate(-.10);
  for(const [x,y,color] of [[-24,-13,'#bb8961'],[-25,-18,'#e5ab84'],[-23,-21,'#f5dbb1']] as const){
   paperCutPath(c,{x,y,w:46,h:31},3);c.fillStyle=color;c.fill();
  }
  c.restore();
  return;
 }
 const toes=[[-15,-10],[-6,-15],[6,-15],[15,-10]];
 const paw=(color:string,y:number)=>{
  c.fillStyle=color;c.beginPath();c.ellipse(0,y+6,22,15,0,0,Math.PI*2);c.fill();
  for(const [x,toeY] of toes){c.beginPath();c.ellipse(x,y+toeY,7,8,0,0,Math.PI*2);c.fill();}
 };
 paw('#ae805c',3);paw('#f3d6a8',0);
 if(stage===4){
  c.fillStyle='#d59168';
  for(const [x,y] of toes){c.beginPath();c.ellipse(x,y,4,4.5,0,0,Math.PI*2);c.fill();}
  c.beginPath();c.ellipse(0,7,9,7,0,0,Math.PI*2);
  c.strokeStyle='#ab8965';c.setLineDash([2,2]);c.stroke();
 }
 c.restore();
}

export function drawVaseWork(c:CanvasContext,r:Rect,stage:number){
 c.save();
 c.translate(r.x+r.w/2,r.y+r.h/2);
 const scale=Math.min(r.w/54,r.h/52);c.scale(scale,scale);
 if(stage>=8){
  c.beginPath();c.moveTo(-7,-3);c.lineTo(7,-3);
  c.bezierCurveTo(8,4,16,9,15,17);c.quadraticCurveTo(14,24,0,24);
  c.quadraticCurveTo(-14,24,-15,17);c.bezierCurveTo(-16,9,-8,4,-7,-3);
  c.closePath();c.fillStyle=stage===8?'#dfa180':'#b97857';c.fill();
  c.beginPath();c.ellipse(0,-3,8,3,0,0,Math.PI*2);
  c.fillStyle=stage===8?'#a4674c':'#704733';c.fill();
  c.strokeStyle='#ddaa86';c.stroke();
  c.translate(-11,-2);c.rotate(-.27);
 }
 if(stage>=7){
  c.beginPath();c.moveTo(0,15);c.quadraticCurveTo(-2,-1,6,-20);
  c.strokeStyle='#627750';c.lineWidth=2;c.stroke();
 }
 const leaves=stage===5?[[0,2,-.84,1.8]]:stage===6?[[-10,4,-1,1.15],[9,0,.68,1.15]]:[[-8,-5,-.85,1],[5,-14,.65,1],[10,3,1.05,1]];
 for(const [x,y,angle,size] of leaves){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
  c.beginPath();c.moveTo(0,10);c.quadraticCurveTo(-10,-1,0,-12);c.quadraticCurveTo(9,-2,0,10);
  c.fillStyle='#648360';c.fill();
  c.beginPath();c.moveTo(0,10);c.quadraticCurveTo(9,-2,0,-12);c.lineTo(0,10);
  c.fillStyle='#a5a978';c.fill();
  c.restore();
 }
 c.restore();
}
