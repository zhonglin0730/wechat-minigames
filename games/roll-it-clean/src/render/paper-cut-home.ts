import type {ArtAssets,CanvasContext} from './types';
import type {Rect} from './layout';
import {paperMaterial,paperTexture} from './paper';


function polygon(c:CanvasContext,points:number[][]){
 c.beginPath();c.moveTo(points[0][0],points[0][1]);
 for(const [x,y] of points.slice(1))c.lineTo(x,y);
 c.closePath();
}
function layer(c:CanvasContext,art:ArtAssets,index:number,points:number[][],r:Rect){
 c.save();polygon(c,points);c.shadowColor='#482b2455';c.shadowBlur=9;c.shadowOffsetY=5;c.fillStyle=['#e95629','','#174e3b'][index]??'#f6e5c6';c.fill();c.shadowColor='transparent';c.clip();
 paperMaterial(c,art,index,r);c.fillStyle=index===2?'#063c2990':'#f548183c';c.fillRect(r.x,r.y,r.w,r.h);c.restore();
}
export function drawPaperCutHome(c:CanvasContext,art:ArtAssets,r:Rect,portrait:Rect,drawCat:(r:Rect)=>void,time:number,reduced=false,orange=false){
 const {y,h}=r,tip=y+h*.72;
 const composition=orange&&art.images.homeHero;
 if(composition){
  // Keep the lower art nearly proportional and use the long sheet above it to absorb short-screen height.
  const lowerSource=684;
  const lowerHeight=Math.min(h*.64,lowerSource*360/composition.width);
  const upperHeight=h-lowerHeight;
  c.drawImage(composition,0,0,composition.width,505,0,y,360,upperHeight);
  c.drawImage(composition,0,505,composition.width,lowerSource,0,y+upperHeight,360,lowerHeight);
  return;
 }
 // The cut, cat and upper sheet share one diagonal. The cat is drawn first, then
 // occluded by the near paper edge; its body never floats over the opening.
 const edge=y+h*(h<400?.83:.72),peek=orange&&art.images.homeOrangePeek;
 const rise=peek?56:h*.23;
 layer(c,art,2,[[0,edge],[360,y+h*.41],[360,y+h*.52],[158,y+h-20],[0,y+h-20]],r);
 if(!peek)drawCat(portrait);
 c.save();polygon(c,[[0,edge],[151,edge-rise],[160,edge-rise+h*.08],[0,edge+h*.21]]);
 c.shadowColor='#62462650';c.shadowBlur=5;c.shadowOffsetY=4;c.fillStyle='#f7e7c9';c.fill();c.shadowColor='transparent';c.clip();paperTexture(c,r,art);c.restore();
 if(peek){
  const w=h<400?116:137,ph=w*peek.height/peek.width;
  c.drawImage(peek,0,edge-ph+5,w,ph);
 }
 c.save();
 if(art.images.homeRoll){
  const image=art.images.homeRoll;
  // Stretch only the long upper sheet. Keep the circular mouth at the approved aspect.
  const mouthH=585*234/552,stemH=h*.77+99-mouthH;
  c.drawImage(image,0,0,552,500,126,y-46,234,stemH+1);
  c.drawImage(image,0,500,552,585,126,y-46+stemH,234,mouthH);
  c.restore();return;
 }
 layer(c,art,0,[[360,y-45],[360,tip-12],[219,tip+61],[130,tip-51],[224,y+h*.34]],{x:125,y:y-45,w:235,h:h+120});
 const cx=218,cy=tip-18,rx=85,ry=Math.min(85,h*.205);
 c.save();c.translate(cx,cy);c.rotate(.17);
 c.shadowColor='#51251977';c.shadowBlur=13;c.shadowOffsetX=6;c.shadowOffsetY=9;
 c.beginPath();c.ellipse(0,0,rx,ry,0,0,Math.PI*2);c.fillStyle='#d7451e';c.fill();c.shadowColor='transparent';
 c.save();c.clip();paperMaterial(c,art,0,{x:-rx,y:-ry,w:rx*2,h:ry*2});
 const dark=c.createLinearGradient(-rx,-ry,rx,ry);dark.addColorStop(0,'#742411ee');dark.addColorStop(.56,'#a93112b0');dark.addColorStop(1,'#ef692c44');
 c.fillStyle=dark;c.fillRect(-rx,-ry,rx*2,ry*2);c.restore();
 for(const k of [1,.955,.91,.866]){
  c.beginPath();c.ellipse(0,0,rx*k,ry*k,0,0,Math.PI*2);c.strokeStyle=k===1?'#8e2d15':'#f47b43';c.lineWidth=k===1?2:1.6;c.stroke();
 }
 c.restore();c.restore();
}
export function homeRack(c:CanvasContext,art:ArtAssets,r:Rect,time=0,reduced=false){
 if(art.images.homePaperRack){
  c.drawImage(art.images.homePaperRack,r.x-4,r.y-3,r.w+8,r.h+6);
 }else drawRackFallback(c,art,r);
 if(reduced||time<440)return;
 const phase=Math.min(1,(time-440)/670);
 const eased=phase*phase*(3-2*phase);
 const w=(r.w-10)/8-7,h=r.h-14;
 const x=r.x+8+2*(r.w-10)/8;
 const y=r.y+7-(h+7)*(1-eased);
 c.save();
 c.globalAlpha=Math.min(1,phase*7);
 frontRoll(c,art,{x,y,w,h});
 c.restore();
}
function drawRackFallback(c:CanvasContext,art:ArtAssets,r:Rect){
 c.save();c.shadowColor='#6a4c2833';c.shadowBlur=6;c.shadowOffsetY=4;c.fillStyle='#ead2a9';c.fillRect(r.x,r.y,r.w,r.h);c.shadowColor='transparent';
 c.strokeStyle='#fff4d9';c.lineWidth=3;c.strokeRect(r.x+1.5,r.y+1.5,r.w-3,r.h-3);
 const cell=(r.w-10)/8;
 for(let i=0;i<8;i++){
  const x=r.x+5+cell*i,y=r.y+5,w=cell-3,h=r.h-10;
  const g=c.createLinearGradient(x,y,x,y+h);g.addColorStop(0,'#bc9869');g.addColorStop(1,'#f5e8ca');c.fillStyle=g;c.fillRect(x,y,w,h);
  c.fillStyle='#fff1d7';c.fillRect(x+w,y,3,h);
  if(i<2)frontRoll(c,art,{x:x+2,y:y+2,w:w-4,h:h-4});
  if(i===7){
   c.fillStyle='#9ca979';c.fillRect(x,y,w,h);c.save();c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);c.quadraticCurveTo(x+w-2,y+17,x+w/2,y+19);c.quadraticCurveTo(x+2,y+17,x,y);c.closePath();c.shadowColor='#34442a77';c.shadowBlur=2;c.shadowOffsetY=2;c.fillStyle='#c4ce9b';c.fill();c.restore();
  }
 }c.restore();
}
function frontRoll(c:CanvasContext,art:ArtAssets,{x,y,w,h}:Rect){
 const cx=x+w/2,cy=y+h*.65,rx=w*.47,ry=w*.43;
 c.save();
 c.beginPath();c.moveTo(cx-rx,cy);c.quadraticCurveTo(x+w*.03,y,cx,y);
 c.quadraticCurveTo(x+w*.97,y,cx+rx,cy);c.closePath();
 c.fillStyle='#e45526';c.fill();c.clip();paperMaterial(c,art,0,{x,y,w,h});c.restore();
 const shade=c.createLinearGradient(cx,cy-ry,cx,cy+ry);
 shade.addColorStop(0,'#60200f');shade.addColorStop(1,'#d44a20');
 c.beginPath();c.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);c.fillStyle=shade;c.fill();
 for(const scale of [1,.88,.76]){
  c.beginPath();c.ellipse(cx,cy,rx*scale,ry*scale,0,0,Math.PI*2);
  c.strokeStyle='#f37744';c.lineWidth=1.3;c.stroke();
 }
}
export function homeStartPaper(c:CanvasContext,art:ArtAssets,r:Rect,showPrint=false){
 const {x,y,w,h}=r;
 if(showPrint&&art.images.homeStartPrint){
  c.drawImage(art.images.homeStartPrint,x-3,y-3,w+6,h+6);
  return true;
 }
 layer(c,art,2,[[x,y+h*.28],[x+21,y],[x+w-21,y],[x+w,y+h*.28],[x+w,y+h*.72],[x+w-21,y+h],[x+21,y+h],[x,y+h*.72]],r);
 return false;
}
