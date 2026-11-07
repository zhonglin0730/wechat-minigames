import type {CanvasContext,ArtAssets} from './types';
import type {Rect} from './layout';
import {paperMaterial,ribbonColors,paperPalette} from './paper';
import {paperFont} from './typography';
/** 颜色之外保留不同压纹，窄卷端仍可辨认。 */
export function paperMark(c:CanvasContext,color:number,x:number,y:number,size:number){
 c.save();c.translate(x,y);c.strokeStyle=color===4?'#61523f':'#fff5dce6';c.lineWidth=Math.max(1,size*.15);c.beginPath();
 if(color===0)c.ellipse(0,0,size*.75,size*.75,0,0,Math.PI*2);
 else if(color===1){c.moveTo(-size*.65,-size*.65);c.lineTo(size*.65,-size*.65);c.lineTo(size*.65,size*.65);c.lineTo(-size*.65,size*.65);c.closePath();}
 else if(color===2){for(let i=0;i<5;i++){const a=i*Math.PI*2/5;c.moveTo(Math.cos(a)*size*.35+size*.36,Math.sin(a)*size*.35);c.ellipse(Math.cos(a)*size*.35,Math.sin(a)*size*.35,size*.36,size*.36,0,0,Math.PI*2);}}
 else if(color===4){c.moveTo(0,-size*.8);c.lineTo(size*.8,size*.65);c.lineTo(-size*.8,size*.65);c.closePath();}
 else if(color===5){c.moveTo(-size*.75,size*.75);c.quadraticCurveTo(-size,-size*.8,size*.8,-size*.8);c.quadraticCurveTo(size*.8,size*.8,-size*.75,size*.75);c.moveTo(-size*.75,size*.75);c.lineTo(size*.65,-size*.65);}
 else {c.moveTo(0,-size);c.quadraticCurveTo(size*.1,-size*.1,size,0);c.quadraticCurveTo(size*.1,size*.1,0,size);c.quadraticCurveTo(-size*.1,size*.1,-size,0);c.quadraticCurveTo(-size*.1,-size*.1,0,-size);}
 c.stroke();c.restore();
}
export function smallPaperRoll(c:CanvasContext,art:ArtAssets,color:number,r:Rect){
 c.save();const cx=r.x+r.w*.34,cy=r.y+r.h*.55,rx=r.w*.31,ry=r.h*.36;
 c.shadowColor='#55351f35';c.shadowBlur=4;c.shadowOffsetY=3;c.fillStyle=ribbonColors[color];c.fillRect(cx,r.y+r.h*.1,r.w*.63,r.h*.85);c.shadowColor='transparent';
 paperMaterial(c,art,color,{x:cx,y:r.y+r.h*.1,w:r.w*.63,h:r.h*.85});
 const shade=c.createLinearGradient(0,r.y,0,r.y+r.h);shade.addColorStop(0,'#fff6d660');shade.addColorStop(.5,'#ffffff00');shade.addColorStop(1,'#2b211c55');c.fillStyle=shade;c.fillRect(cx,r.y+r.h*.1,r.w*.63,r.h*.85);
 c.fillStyle=ribbonColors[color];c.beginPath();c.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);c.fill();c.strokeStyle='#fff5dba0';c.lineWidth=.8;c.stroke();
 c.fillStyle='#465340';c.beginPath();c.ellipse(cx,cy,rx*.34,ry*.34,0,0,Math.PI*2);c.fill();c.strokeStyle='#f8e5b8a8';c.lineWidth=.75;
 for(const n of [.44,.64,.83]){c.beginPath();c.ellipse(cx,cy,rx*n,ry*n,0,.15,Math.PI*1.96);c.stroke();}
 paperMark(c,color,r.x+r.w*.72,cy,r.w*.16);c.restore();
}
export function storageRack(c:CanvasContext,art:ArtAssets,r:Rect,colors:number[],capacity:7|8){
 c.save();c.shadowColor='#68452a30';c.shadowBlur=7;c.shadowOffsetY=4;c.fillStyle='#e3cba4';c.fillRect(r.x,r.y,r.w,r.h);c.shadowColor='transparent';
 c.fillStyle='#fcf2dc';c.fillRect(r.x+1,r.y+1,r.w-2,3);
 const cell=(r.w-12)/8;
 for(let i=0;i<8;i++){
  const x=r.x+6+i*cell,y=r.y+5,w=cell-2,h=r.h-10;
  const g=c.createLinearGradient(x,y,x,y+h);g.addColorStop(0,'#a98b6680');g.addColorStop(.35,'#dac5a3');g.addColorStop(1,'#eddfc2');c.fillStyle=g;c.fillRect(x,y,w,h);
  c.fillStyle='#fff5df';c.fillRect(x+w,y,2,h);c.fillRect(x,y+h-1,w,1);
  if(i<colors.length)smallPaperRoll(c,art,colors[i],{x:x+1,y,w:w-1,h});
  if(i===7&&capacity===7){
   c.fillStyle='#d8dfce';c.fillRect(x,y,w,h);paperMaterial(c,art,5,{x,y,w,h});c.fillStyle='#e6ebdbb8';c.fillRect(x,y,w,h);
   c.strokeStyle='#60736588';c.lineWidth=.7;c.beginPath();c.moveTo(x+1,y+1);c.lineTo(x+w-8,y+1);c.lineTo(x+w-1,y+8);c.lineTo(x+w-1,y+h-1);c.stroke();
   c.fillStyle='#bbc8b1';c.beginPath();c.moveTo(x+w-8,y);c.lineTo(x+w-8,y+8);c.lineTo(x+w,y+8);c.closePath();c.fill();
   c.fillStyle=paperPalette.teal;c.beginPath();c.moveTo(x+w/2-3,y+7);c.lineTo(x+w/2+4,y+11);c.lineTo(x+w/2-3,y+15);c.closePath();c.fill();
   c.font=paperFont(12);c.textAlign='center';c.fillText('+1',x+w/2,y+h-5);
  }
 }
 c.fillStyle='#f7ead1';c.fillRect(r.x,r.y+r.h-4,r.w,3);c.fillStyle='#c6ab80';c.fillRect(r.x+1,r.y+r.h-1,r.w-2,1);
 c.restore();
}
export function paperBundle(c:CanvasContext,art:ArtAssets,color:number,r:Rect,tie=1){
 for(let i=0;i<3;i++)smallPaperRoll(c,art,color,{x:r.x+i*r.w*.26,y:r.y+(i===1?0:r.h*.2),w:r.w*.48,h:r.h*.8});
 c.save();c.globalAlpha=tie;c.strokeStyle='#fff4d8';c.lineWidth=2;c.beginPath();c.moveTo(r.x+r.w*.15,r.y+r.h*.43);c.lineTo(r.x+r.w*.9,r.y+r.h*.5);c.moveTo(r.x+r.w*.58,r.y+r.h*.1);c.lineTo(r.x+r.w*.55,r.y+r.h*.9);c.stroke();
 const x=r.x+r.w*.55,y=r.y+r.h*.46;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x-19,y-15,x-20,y+9,x,y);c.bezierCurveTo(x+19,y-13,x+15,y+11,x,y);c.stroke();c.restore();
}
