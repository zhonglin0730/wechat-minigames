import { cut, material, text } from './paint.ts';
import {paintLevelProp} from './room-decor.ts';
import type { Art, MakeSurface, Rect } from './types.ts';

const mats = ['#293c47','#284947','#523447','#253e34','#522d29','#252950'];
const stains = ['#ba7e50','#845134','#9e5d62','#54735b','#a44529','#505480'];
export const motifs=[3,1,2,2,1,1];
// 相框与棋盘共用漆面和镶边颜色。
export const lacquer=['#ae6d3b','#167268','#a12e46','#433880'];
export const foil=['#ffdc99','#f1df99','#ffd999','#dcdbff'];
export function inlay(c:CanvasRenderingContext2D,w:number,h:number,skin:number){
  c.save();c.strokeStyle=c.fillStyle=foil[skin];c.lineWidth=1;
  for(const dx of [-1,1])for(const dy of [-1,1]){
    c.save();c.translate(dx<0?w:0,dy<0?h:0);c.scale(dx,dy);
    c.beginPath();c.moveTo(3,37);c.lineTo(3,14);c.lineTo(14,3);c.lineTo(37,3);c.stroke();
    c.translate(10,10);c.rotate(Math.PI/4);c.fillRect(-2.4,-2.4,4.8,4.8);c.restore();
  }
  c.restore();
}
export const trayMargin = 17;
export const threadColor = '#ffe0a1';

export function toolButton(c:CanvasRenderingContext2D,sheet:HTMLImageElement,id:string,r:Rect,label:string,disabled:boolean){
  const index=id==='tool-bomb'?0:id==='tool-cat-clear'?1:2;
  const split=r.w<104&&label.length>2,mid=r.y+r.h/2;
  const size=split?13:label.length>2?14:16,d=Math.min(42,r.w-(split?2:label.length)*size-10);
  const gap=split?5:3,left=r.x+(r.w-d-(split?2:label.length)*size-gap)/2;
  c.save();
  cut(c,{...r,y:r.y+3},10);c.fillStyle='#100e18b0';c.fill();
  const face=c.createLinearGradient(0,r.y,0,r.y+r.h);
  face.addColorStop(0,disabled?'#3a4248':index===2?'#317079':'#405670');
  face.addColorStop(1,disabled?'#242931':index===2?'#163845':'#1b273a');
  cut(c,r,10);c.fillStyle=face;c.fill();
  c.strokeStyle=disabled?'#9f998b88':'#f7cb79';c.lineWidth=1.4;c.stroke();
  if(!disabled){
    cut(c,{x:r.x+3,y:r.y+3,w:r.w-6,h:r.h-6},7);c.strokeStyle='#ffe7b545';c.lineWidth=1;c.stroke();
  }
  c.globalAlpha=disabled?.45:1;
  c.drawImage(sheet,index*112,0,112,112,left,mid-d/2,d,d);
  c.globalAlpha=1;
  const x=left+d+gap,ink=disabled?'#c3bcb1':'#fff1cc';
  if(split){
    text(c,label.slice(0,2),x,mid-7.5,size,ink,'left',700);
    text(c,label.slice(2),x,mid+7.5,size,ink,'left',700);
  }else text(c,label,x,mid,size,ink,'left',700);
  c.restore();
}

export function makeGameTable(make: MakeSurface, art: Art, width: number, height: number, chapter: number, skin=0) {
  const surface = make(width + trayMargin * 2, height + trayMargin * 2 + 6);
  paintPaperTray(surface.ctx,art,width+trayMargin*2,height+trayMargin*2,chapter,skin);
  return surface;
}

export function paintPaperTray(c:CanvasRenderingContext2D,art:Art,width:number,height:number,chapter:number,skin=0) {
  const rim = {x:1,y:1,w:width-2,h:height-2};
  c.save();
  cut(c,{...rim,y:5},11);
  c.fillStyle='#4b2c22';c.fill();
  cut(c,rim,11);
  const wood=c.createLinearGradient(rim.x,rim.y,rim.x+rim.w*.32,rim.y+rim.h);
  wood.addColorStop(0,skin?foil[skin]:'#e5b783');
  wood.addColorStop(.39,skin?lacquer[skin]:stains[chapter-1]??stains[0]);
  wood.addColorStop(1,skin?foil[skin]:'#83513c');
  c.fillStyle=wood;c.fill();
  c.clip();material(c,art,rim,1,.15);

  // Grain follows the rails and is baked with the tray surface.
  c.beginPath();
  for(const y of [3.5,height-4.5]){
    c.moveTo(10,y);
    c.bezierCurveTo(width*.3,y+1.4,width*.64,y-1.3,width-10,y+.5);
  }
  for(const x of [3.5,width-4.5]){
    c.moveTo(x,10);
    c.bezierCurveTo(x-1.1,height*.3,x+.9,height*.68,x,height-10);
  }
  c.strokeStyle='#5e331b85';c.lineWidth=.8;c.stroke();

  const bed={x:6,y:6,w:rim.w-10,h:rim.h-10};
  cut(c,bed,8);
  c.fillStyle=skin?['','#16423e','#622e3c','#2b2859'][skin]:mats[chapter-1]??mats[0];c.fill();
  c.save();c.clip();material(c,art,bed,5,.15);
  const light=c.createRadialGradient(width*.42,height*.39,0,width/2,height/2,Math.hypot(width,height)*.53);
  light.addColorStop(0,'#ffe2a21c');light.addColorStop(.66,'#0c132621');light.addColorStop(1,'#0b102d94');
  c.fillStyle=light;c.fillRect(bed.x,bed.y,bed.w,bed.h);
  // The chapter keepsake is pressed into the mat. Bake once, behind every layer.
  const d=Math.min(bed.w,bed.h)*.29;
  c.translate(width/2,height/2);
  c.strokeStyle='#ffe4a726';c.lineWidth=1;
  for(const r of [.66,.7]){
    c.beginPath();c.arc(0,0,d*r,0,Math.PI*2);c.stroke();
  }
  c.globalAlpha=.16;
  paintLevelProp(c,art,chapter-1,motifs[chapter-1],0,0,d);
  c.restore();
  cut(c,bed,8);c.strokeStyle='#261911cc';c.lineWidth=2;c.stroke();
  cut(c,{x:9,y:9,w:width-18,h:height-18},7);
  c.strokeStyle='#f9ce8855';c.lineWidth=.8;c.stroke();

  c.beginPath();c.moveTo(2.5,height-12);c.lineTo(2.5,12);
  c.lineTo(12,2.5);c.lineTo(width-12,2.5);c.lineTo(width-2.5,12);
  c.strokeStyle='#ffdfa99c';c.lineWidth=1;c.stroke();
  inlay(c,width,height,skin);
  c.restore();
}
