import type {ArtAssets,CanvasContext} from './types';
import type {Rect} from './layout';
import {paperCutPath} from './paper';
import {paperBundle,printedBundle} from './storage-art';
import {drawPaperVaseShell} from './paper-craft-art';

export const windowPaperSteps=[
 ['压平浅色纸','剪出一弯月牙','把两层月牙压在一起','再剪一颗小纸星'],
 ['剪好两色纸条','穿好第一排','编出条纹','把翘起的纸边折平'],
] as const;

export function drawWindowPaperWork(c:CanvasContext,r:Rect,slot:number,step:number){
 c.save();c.translate(r.x+r.w/2,r.y+r.h/2);
 const scale=Math.min(r.w/55,r.h/49);c.scale(scale,scale);
 if(slot===2){
  if(step===1){
   c.rotate(-.14);
   for(const [x,y,color] of [[-21,-12,'#c7a574'],[-25,-17,'#e9c68d'],[-22,-21,'#f4e0b4']] as const){
    paperCutPath(c,{x,y,w:44,h:32},3);c.fillStyle=color;c.fill();
   }
  }else{
   const crescent=(y:number,color:string)=>{
    c.beginPath();c.moveTo(6,y-19);c.bezierCurveTo(-19,y-23,-29,y+4,-16,y+17);
    c.bezierCurveTo(-7,y+26,15,y+23,20,y+9);c.bezierCurveTo(4,y+16,-10,y+1,6,y-19);
    c.closePath();c.fillStyle=color;c.fill();
   };
   if(step>=3){crescent(4,'#b98e59');crescent(2,'#debd88');}
   crescent(0,'#f4dfac');
   if(step===4){
    c.beginPath();c.moveTo(17,-19);c.lineTo(21,-12);c.lineTo(29,-11);c.lineTo(23,-6);
    c.lineTo(25,1);c.lineTo(17,-2);c.lineTo(10,1);c.lineTo(11,-7);c.lineTo(5,-11);c.lineTo(13,-12);
    c.closePath();c.fillStyle='#dbac50';c.fill();
   }
  }
 }else{
  c.rotate(-.13);
  for(let i=0;i<6;i++){
   const x=i*8-24;
   c.fillStyle=i%2===0?'#df9e78':'#f1d5a5';c.fillRect(x,-17+(step<3?i%3*4:0),7,34);
  }
  const rows=step===1?0:step===2?1:5;
  for(let i=0;i<rows;i++){
   const y=i*6-14;
   c.fillStyle=i%2===0?'#e3a17c':'#efce98';c.fillRect(-25,y,50,5);
   for(let j=(i+1)%2;j<6;j+=2){
    c.fillStyle=j%2===0?'#c7805f':'#f6dfb4';c.fillRect(j*8-24,y-1,7,6);
   }
  }
  if(step===4){
   c.fillStyle='#c38865';c.fillRect(-24,-17,47,2);c.fillRect(-24,15,47,2);
  }
 }
 c.restore();
}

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
  c.save();c.scale(.79,.8);drawPaperVaseShell(c);c.restore();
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
