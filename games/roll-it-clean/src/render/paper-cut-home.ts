import type {ArtAssets,CanvasContext} from './types';
import type {Rect} from './layout';
import {paperMaterial,paperTexture} from './paper';
import type {CatId} from '../core/cat-collection';
import {drawHomeCompanion,homeCompanionGesture,homeCompanionTouchTop} from './home-companions';


function polygon(c:CanvasContext,points:number[][]){
 c.beginPath();c.moveTo(points[0][0],points[0][1]);
 for(const [x,y] of points.slice(1))c.lineTo(x,y);
 c.closePath();
}
function layer(c:CanvasContext,art:ArtAssets,index:number,points:number[][],r:Rect){
 c.save();polygon(c,points);c.shadowColor='#482b2455';c.shadowBlur=9;c.shadowOffsetY=5;c.fillStyle=['#e95629','','#174e3b'][index]??'#f6e5c6';c.fill();c.shadowColor='transparent';c.clip();
 paperMaterial(c,art,index,r);c.fillStyle=index===2?'#063c2990':'#f548183c';c.fillRect(r.x,r.y,r.w,r.h);c.restore();
}
const heroWidth=852,lowerStart=505,lowerSource=684;
function heroLower(r:Rect){
 const h=Math.min(r.h*.64,lowerSource*r.w/heroWidth);
 return {y:r.y+r.h-h,h};
}
export function homeCatTouchRect(r:Rect,cat:CatId='orange'):Rect{
 const lower=heroLower(r),scale=lower.h/lowerSource;
 if(cat==='orange')return {x:r.x,y:lower.y+18*scale,w:132,h:355*scale};
 const top=Math.max(lowerStart,homeCompanionTouchTop(cat));
 return {x:r.x,y:lower.y+(top-lowerStart)*scale,w:131,h:(885-top)*scale};
}
function smoothstep(t:number){const v=Math.min(1,Math.max(0,t));return v*v*(3-2*v);}
export function homeOrangeGesture(age:number,reduced=false){
 if(reduced||age<0||age>=730)return {blink:0,roll:0};
 const blink=smoothstep(age/145)*(1-smoothstep((age-265)/215));
 const phase=Math.max(0,Math.min(1,(age-300)/430));
 return {blink,roll:Math.sin(Math.PI*phase)*(1-phase)};
}
function drawOrangeBlink(c:CanvasContext,blink:number){
 if(blink<=0)return;
 // Source coordinates of the two eyes in the lower part of the approved illustration.
 for(const [x,y,w,h] of [[86,712,88,79],[230,670,67,70]]){
  c.save();c.translate(x,y);c.scale(w,h);
  c.beginPath();c.moveTo(.02,.58);c.bezierCurveTo(.14,.12,.44,0,.71,.11);
  c.bezierCurveTo(.96,.23,1.03,.49,.94,.72);
  c.bezierCurveTo(.84,.95,.6,1.02,.36,.97);
  c.bezierCurveTo(.13,.93,.03,.76,.02,.58);c.closePath();c.clip();
  const edge=.02+.99*blink;
  const lid=c.createLinearGradient(0,0,0,1);
  lid.addColorStop(0,'#e68131');lid.addColorStop(1,'#f2aa5b');
  c.fillStyle=lid;c.fillRect(0,0,1.05,edge);
  c.strokeStyle='#873e1f';c.lineWidth=.042;
  const seam=Math.min(.72,edge);
  c.beginPath();c.moveTo(.06,seam+.04);c.quadraticCurveTo(.48,seam+.24,.95,seam-.07);c.stroke();
  c.restore();
 }
}
export function drawPaperCutHome(c:CanvasContext,art:ArtAssets,r:Rect,portrait:Rect,drawCat:(r:Rect)=>void,cat:CatId='orange',blink=0,pose=homeCompanionGesture(cat,-1)){
 const {y,h}=r,tip=y+h*.72;
 const orange=cat==='orange';
 const composition=orange?art.images.homeHero:art.images.homeHeroBackdrop;
 if(composition){
  // Keep the lower art nearly proportional and use the long sheet above it to absorb short-screen height.
  const lower=heroLower(r);
  c.drawImage(composition,0,0,composition.width,lowerStart,r.x,y,r.w,lower.y-y);
  const atlas=art.images.homeCompanions;
  if(cat!=='orange'){
   c.save();c.translate(r.x,lower.y);c.scale(r.w/heroWidth,lower.h/lowerSource);c.translate(0,-lowerStart);
   if(atlas)drawHomeCompanion(c,atlas,cat,pose,'head');
   else drawCat({x:0,y:534,w:304,h:344});
   c.restore();
  }
  c.drawImage(composition,0,lowerStart,composition.width,lowerSource,r.x,lower.y,r.w,lower.h);
  if(orange?blink>0:!!atlas){
   c.save();c.translate(r.x,lower.y);c.scale(r.w/heroWidth,lower.h/lowerSource);c.translate(0,-lowerStart);
   if(cat==='orange')drawOrangeBlink(c,blink);
   else if(atlas)drawHomeCompanion(c,atlas,cat,pose,'paw');
   c.restore();
  }
  return;
 }
 // The cut, cat and upper sheet share one diagonal. The cat is drawn first, then
 // occluded by the near paper edge; its body never floats over the opening.
 const edge=y+h*(h<400?.83:.72),peek=orange&&art.images.homeOrangePeek;
 const rise=peek?56:h*.23;
 layer(c,art,2,[[0,edge-18],[360,y+h*.36],[360,y+h*.58],[175,y+h-16],[0,y+h-16]],r);
 if(!peek)drawCat(portrait);
 c.save();polygon(c,[[0,edge],[156,edge-rise],[166,edge-rise+h*.08],[0,edge+h*.19]]);
 c.shadowColor='#4a321a45';c.shadowBlur=7;c.shadowOffsetY=4;c.fillStyle='#f7e7c9';c.fill();c.shadowColor='transparent';c.clip();paperTexture(c,r,art);c.restore();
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
export function homeRack(c:CanvasContext,art:ArtAssets,r:Rect,time=0,reduced=false,nudge=0){
 const rackImage=art.images.homePaperRack;
 if(rackImage){
  c.drawImage(rackImage,r.x-4,r.y-3,r.w+8,r.h+6);
 }else drawRackFallback(c,art,r);
 if(reduced||time<440)return;
 const phase=Math.min(1,(time-440)/670);
 const eased=phase*phase*(3-2*phase);
 const lift=phase===1?nudge*7:0;
 if(rackImage){
  // 新版等宽架图 8 格均为 90px 内宽（槽 1: x=115..205，槽 2: x=212..302），1:1 平移零变形
  const scaleX=(r.w+8)/804,scaleY=(r.h+6)/165;
  c.save();
  c.globalAlpha=Math.min(1,phase*7);
  c.translate(r.x-4+212*scaleX,r.y-3+(17-132*(1-eased))*scaleY-lift);
  c.scale(scaleX,scaleY);
  if(phase<1||lift!==0){
   c.beginPath();c.moveTo(47,5);
   c.bezierCurveTo(67,4,87,16,89,46);
   c.bezierCurveTo(90,66,84,84,78,106);
   c.bezierCurveTo(72,124,56,130,43,130);
   c.bezierCurveTo(19,130,4,115,2,94);
   c.bezierCurveTo(1,76,7,56,14,38);
   c.bezierCurveTo(20,18,30,6,47,5);
   c.closePath();c.clip();
  }
  c.drawImage(rackImage,115,17,90,132,0,0,90,132);
  c.restore();return;
 }
 const w=(r.w-10)/8-7,h=r.h-14;
 const x=r.x+7+2*(r.w-10)/8;
 const y=r.y+7-(h+7)*(1-eased)-lift;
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
export function homeStartPaper(c:CanvasContext,art:ArtAssets,r:Rect,isStart=false){
 const {x,y,w,h}=r;
 const print=isStart?art.images.homeStartPrint:art.images.homeContinuePrint;
 if(print){
  c.drawImage(print,x-3,y-3,w+6,h+6);
  return true;
 }
 layer(c,art,2,[[x,y+h*.28],[x+21,y],[x+w-21,y],[x+w,y+h*.28],[x+w,y+h*.72],[x+w-21,y+h],[x+21,y+h],[x,y+h*.72]],r);
 return false;
}
