import type {CanvasContext,ArtAssets} from './types';
import type {Rect} from './layout';
import {ribbonMaterial,ribbonColors} from './paper';
/** 颜色之外保留不同压纹，窄卷端仍可辨认。 */
export function paperMark(c:CanvasContext,color:number,x:number,y:number,size:number){
 c.save();c.translate(x,y);c.beginPath();
 if(color===0)c.ellipse(0,0,size*.75,size*.75,0,0,Math.PI*2);
 else if(color===1){c.moveTo(-size*.65,-size*.65);c.lineTo(size*.65,-size*.65);c.lineTo(size*.65,size*.65);c.lineTo(-size*.65,size*.65);c.closePath();}
 else if(color===2){for(let i=0;i<5;i++){const a=i*Math.PI*2/5;c.moveTo(Math.cos(a)*size*.35+size*.36,Math.sin(a)*size*.35);c.ellipse(Math.cos(a)*size*.35,Math.sin(a)*size*.35,size*.36,size*.36,0,0,Math.PI*2);}}
 else if(color===4){c.moveTo(0,-size*.8);c.lineTo(size*.8,size*.65);c.lineTo(-size*.8,size*.65);c.closePath();}
 else if(color===5){c.moveTo(-size*.75,size*.75);c.quadraticCurveTo(-size,-size*.8,size*.8,-size*.8);c.quadraticCurveTo(size*.8,size*.8,-size*.75,size*.75);c.moveTo(-size*.75,size*.75);c.lineTo(size*.65,-size*.65);}
 else if(color===6){
  c.moveTo(0,size*.86);
  c.bezierCurveTo(-size*.55,size*.33,-size*1.25,-size*.25,-size*.64,-size*.73);
  c.quadraticCurveTo(-size*.28,-size,0,-size*.49);
  c.quadraticCurveTo(size*.28,-size,size*.64,-size*.73);
  c.bezierCurveTo(size*1.25,-size*.25,size*.55,size*.33,0,size*.86);c.closePath();
 }
 else {
  // 四个尖角用圆接，避免深色底线在小号卷头上伸出纸面。
  c.lineJoin='round';c.moveTo(0,-size);
  c.quadraticCurveTo(size*.1,-size*.1,size,0);
  c.quadraticCurveTo(size*.1,size*.1,0,size);
  c.quadraticCurveTo(-size*.1,size*.1,-size,0);
  c.quadraticCurveTo(-size*.1,-size*.1,0,-size);c.closePath();
 }
 paperEmboss(c,color,Math.max(1,size*.15));c.restore();
}
// Paired strokes give the mark a shadowed cut and a warmer reflected lip.
export function paperEmboss(c:CanvasContext,color:number,width:number){
 c.strokeStyle=color===4?'#765e47':'#48331e9e';c.lineWidth=width+1;c.stroke();
 c.strokeStyle=color===4?'#b59a72':'#f5dfb3';c.lineWidth=width;c.stroke();
}

export function smallPaperRoll(c:CanvasContext,art:ArtAssets,color:number,r:Rect){
 c.save();const cx=r.x+r.w*.30,cy=r.y+r.h*.55,rx=r.w*.27,ry=Math.min(r.h*.39,r.w*.49);
 const y=cy-ry,edge=r.x+r.w*.85;
 c.save();c.beginPath();c.moveTo(cx,y);c.lineTo(edge,y);c.bezierCurveTo(edge+r.w*.2,y,edge+r.w*.2,cy+ry,edge,cy+ry);c.lineTo(cx,cy+ry);c.closePath();
 c.shadowColor='#55351f45';c.shadowBlur=4;c.shadowOffsetY=3;c.fillStyle=ribbonColors[color];c.fill();c.shadowColor='transparent';c.clip();
 ribbonMaterial(c,art,color,{x:cx,y,w:r.w*.7,h:ry*2});
 const shade=c.createLinearGradient(0,y,0,cy+ry);
 shade.addColorStop(0,'#fff6df28');shade.addColorStop(.23,'#fff1d245');shade.addColorStop(.5,'#ffffff00');shade.addColorStop(1,'#321d167e');
 c.fillStyle=shade;c.fillRect(cx,y,r.w*.7,ry*2);c.restore();
 // 和桌上卷头一样，外缘只留薄薄的几层纸，弧线在纸边接缝处错开。
 c.fillStyle=ribbonColors[color];c.beginPath();c.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);c.fill();
 const lip=c.createLinearGradient(cx-rx,cy-ry,cx+rx,cy+ry);
 lip.addColorStop(0,'#fff0ccdc');lip.addColorStop(.52,'#fff3d6a8');lip.addColorStop(1,'#3a241ea0');
 c.strokeStyle=lip;c.lineWidth=Math.min(.95,r.w*.03);c.stroke();
 const inside=c.createLinearGradient(cx-rx,cy-ry,cx+rx*.5,cy+ry);
 inside.addColorStop(0,'#25160eff');inside.addColorStop(.46,'#26160fd9');inside.addColorStop(1,'#3e241937');
 c.fillStyle=inside;c.beginPath();c.ellipse(cx,cy,rx*.69,ry*.74,0,0,Math.PI*2);c.fill();
 c.beginPath();c.ellipse(cx,cy,rx*.68,ry*.74,0,.9,Math.PI*1.91);c.stroke();
 c.beginPath();c.ellipse(cx+.35,cy,rx*.84,ry*.87,0,-.36,Math.PI*1.5);c.stroke();
 paperMark(c,color,r.x+r.w*.72,cy,r.w*.16);c.restore();
}
export const rackCellWidth=(r:Rect)=>(r.w-12)/8;
export function storageRack(c:CanvasContext,art:ArtAssets,r:Rect,colors:number[],capacity:7|8){
 c.save();c.shadowColor='#68452a30';c.shadowBlur=7;c.shadowOffsetY=4;c.fillStyle='#e3cba4';c.fillRect(r.x,r.y,r.w,r.h);c.shadowColor='transparent';
 c.fillStyle='#fcf2dc';c.fillRect(r.x+1,r.y+1,r.w-2,3);
 const cell=rackCellWidth(r);
 for(let i=0;i<8;i++){
  const x=r.x+6+i*cell,y=r.y+5,w=cell-2,h=r.h-10;
  const g=c.createLinearGradient(x,y,x,y+h);g.addColorStop(0,'#a98b6680');g.addColorStop(.35,'#dac5a3');g.addColorStop(1,'#eddfc2');c.fillStyle=g;c.fillRect(x,y,w,h);
  c.fillStyle='#fff5df';c.fillRect(x+w,y,2,h);c.fillRect(x,y+h-1,w,1);
  if(i<colors.length)smallPaperRoll(c,art,colors[i],{x:x+1,y,w:w-1,h});
  if(i===7&&capacity===7){
   // 第八格与首页架图中的浅橄榄绿折纸信封盖保持一致（对齐等宽八格 x=697..787）。
   const rackImg=art.images.homePaperRack;
   if(rackImg){
    const sx=rackImg.width*697/804,sy=rackImg.height*17/165,sw=rackImg.width*90/804,sh=rackImg.height*132/165;
    c.drawImage(rackImg,sx,sy,sw,sh,x,y,w,h);
   }else{
    c.fillStyle='#9ca979';c.fillRect(x,y,w,h);
    c.save();c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);
    c.quadraticCurveTo(x+w-2,y+h*.34,x+w/2,y+h*.38);
    c.quadraticCurveTo(x+2,y+h*.34,x,y);c.closePath();
    c.shadowColor='#34442a77';c.shadowBlur=2;c.shadowOffsetY=2;c.fillStyle='#c4ce9b';c.fill();
    c.shadowColor='transparent';c.beginPath();c.ellipse(x+w/2,y+h*.37,w*.15,w*.12,0,0,Math.PI*2);c.fill();
    c.restore();
   }
  }
 }
 c.fillStyle='#f7ead1';c.fillRect(r.x,r.y+r.h-4,r.w,3);c.fillStyle='#c6ab80';c.fillRect(r.x+1,r.y+r.h-1,r.w-2,1);
 c.restore();
}
export function paperBundleCells(r:Rect):Rect[]{
 return [{x:r.x+r.w*.21,y:r.y+r.h*.04,w:r.w*.68,h:r.h*.62},
  {x:r.x+r.w*.03,y:r.y+r.h*.35,w:r.w*.61,h:r.h*.62},
  {x:r.x+r.w*.37,y:r.y+r.h*.34,w:r.w*.61,h:r.h*.62}];
}
export function printedBundle(c:CanvasContext,art:ArtAssets,color:number,r:Rect):boolean{
 const image=art.images.packedBundles;
 if(!image)return false;
 c.drawImage(image,color*283,0,283,213,r.x,r.y,r.w,r.h);
 return true;
}
export function paperBundle(c:CanvasContext,art:ArtAssets,color:number,r:Rect,tie=1){
 if(tie>=1&&printedBundle(c,art,color,r))return;
 const printBlend=art.images.packedBundles?Math.max(0,(tie-.7)/.3):0;
 if(printBlend>0){c.save();c.globalAlpha*=1-printBlend;}
 // 接地柔和投影，消除纸包漂浮感
 c.save();
 c.fillStyle='#5c3a1d30';
 c.beginPath();c.ellipse(r.x+r.w*.51,r.y+r.h*.94,r.w*.46,r.h*.11,0,0,Math.PI*2);c.fill();
 c.restore();
 const cells=paperBundleCells(r);
 // 先画顶卷，再画下方两卷，并在夹缝处补柔和接触阴影
 smallPaperRoll(c,art,color,cells[0]);
 c.save();
 c.fillStyle='#3b241226';
 c.beginPath();c.ellipse(r.x+r.w*.52,r.y+r.h*.52,r.w*.34,r.h*.14,0,0,Math.PI*2);c.fill();
 c.restore();
 smallPaperRoll(c,art,color,cells[1]);
 smallPaperRoll(c,art,color,cells[2]);
 if(tie<=0)return;
 // 温润双股亚麻绳 + 饱满蝴蝶结与圆润绳结
 c.save();
 c.globalAlpha*=Math.min(1,tie*3);
 c.translate(r.x+r.w*.66,r.y+r.h*.32);
 c.scale(r.w/62,r.h/44);
 const drawStrands=(ox:number,oy:number,stroke:string,w:number)=>{
  c.strokeStyle=stroke;c.lineWidth=w;c.beginPath();
  const loose=10*(1-tie);
  c.moveTo(-5+ox-loose,-11+oy);c.bezierCurveTo(3+ox-loose,-5+oy,5+ox-loose,11+oy,-1+ox,24+oy);
  c.moveTo(-1+ox+loose,-11+oy);c.bezierCurveTo(7+ox+loose,-5+oy,9+ox+loose,11+oy,3+ox,24+oy);
  c.stroke();
 };
 // 麻绳在纸卷上的柔和投影 + 主体 + 浅高光
 drawStrands(1.2,1.6,'#52321944',3.2);
 drawStrands(0,0,'#b89872',2.7);
 drawStrands(-0.3,-0.3,'#f7ebd1',1.6);
 // 饱满蝴蝶结耳环 + 柔软垂尾
 const wing=7.5+3.5*(1-tie);
 c.beginPath();
 c.moveTo(0,-2);c.bezierCurveTo(-wing-2,-11,-wing-5,1,-1,0);
 c.moveTo(1,-2);c.bezierCurveTo(wing+2,-12,wing+5,0,2,0);
 c.moveTo(0,0);c.quadraticCurveTo(-5,5,-8,9);
 c.moveTo(1,0);c.quadraticCurveTo(6,4,10,7);
 c.strokeStyle='#52321944';c.lineWidth=3.4;c.stroke();
 c.strokeStyle='#c9ab84';c.lineWidth=2.5;c.stroke();
 c.strokeStyle='#faf0da';c.lineWidth=1.45;c.stroke();
 // 中心饱满绳结
 c.fillStyle='#c9ab84';c.beginPath();c.ellipse(0.5,-1,2.8,2.2,0,0,Math.PI*2);c.fill();
 c.fillStyle='#fbf2de';c.beginPath();c.ellipse(0.2,-1.3,1.8,1.3,0,0,Math.PI*2);c.fill();
 c.restore();
 if(printBlend>0){
  c.restore();c.save();c.globalAlpha*=printBlend;printedBundle(c,art,color,r);c.restore();
 }
}

/** 纸艺封面和首页共用的松卷静物。使用与实盘相同的纸纹和卷口压纹。 */
export function paperShowpiece(c:CanvasContext,art:ArtAssets,r:Rect){
 c.save();c.translate(r.x,r.y);c.scale(r.w/144,r.h/112);
 function strip(x:number,y:number,angle:number,length:number,w:number,color:number){
  c.save();c.translate(x,y);c.rotate(angle);
  c.beginPath();c.moveTo(2,-w/2);c.bezierCurveTo(length*.34,-w*.64,length*.69,-w*.57,length-2,-w*.47);
  c.quadraticCurveTo(length+7,-w*.41,length+3,0);c.quadraticCurveTo(length+1,w*.3,length-4,w*.45);
  c.bezierCurveTo(length*.68,w*.35,length*.38,w*.5,2,w/2);c.closePath();
  c.fillStyle=ribbonColors[color];c.shadowColor='#46342258';c.shadowBlur=10;c.shadowOffsetX=3;c.shadowOffsetY=6;c.fill();
  c.shadowColor='transparent';c.save();c.clip();ribbonMaterial(c,art,color,{x:0,y:-w*.68,w:length+8,h:w*1.3});
  const face=c.createLinearGradient(9,0,length,0);face.addColorStop(0,'#39271956');face.addColorStop(.31,'#fff5d818');face.addColorStop(.8,'#fff5d82b');face.addColorStop(1,'#47301d3d');c.fillStyle=face;c.fillRect(0,-w*.7,length+8,w*1.4);c.restore();
  c.strokeStyle='#fff2d85c';c.lineWidth=.7;c.stroke();
  c.beginPath();c.moveTo(-6,-w*.53);c.quadraticCurveTo(4,-w*.8,16,-w*.53);c.lineTo(16,w*.44);
  c.quadraticCurveTo(3,w*.32,-6,w*.46);c.closePath();c.fillStyle=ribbonColors[color];c.fill();
  c.save();c.clip();ribbonMaterial(c,art,color,{x:-6,y:-w*.8,w:22,h:w*1.4});
  const roll=c.createLinearGradient(-6,0,17,0);roll.addColorStop(0,'#2e2b2068');roll.addColorStop(.46,'#fff5df44');roll.addColorStop(1,'#352a1d34');c.fillStyle=roll;c.fillRect(-6,-w*.8,23,w*1.4);c.restore();
  c.beginPath();c.ellipse(5,w*.44,11,w*.21,0,0,Math.PI*2);c.fillStyle=ribbonColors[color];c.fill();c.strokeStyle='#fff2d8bb';c.stroke();
  c.beginPath();c.ellipse(5,w*.44,9.2,w*.16,0,0,Math.PI*2);c.fillStyle='#302c21b0';c.fill();paperMark(c,color,5,-w*.18,4.2);
  c.restore();
 }
 strip(25,38,-.25,98,31,2);
 strip(29,53,.17,94,29,1);
 strip(13,84,-.19,98,32,0);
 c.restore();
}
