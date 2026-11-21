import type {ArtAssets,CanvasContext} from './types';
import type {Rect} from './layout';
import {paperCutPath,paperMaterial,paperPalette,paperPanel} from './paper';
import {paperFont} from './typography';

export function paperTitle(c:CanvasContext,label:string,x:number,y:number,size:number,align='center'){
 c.save();c.font=paperFont(size);c.textAlign=align;
 c.fillStyle='#8a68444f';c.fillText(label,x+1,y+2);
 c.fillStyle=paperPalette.ink;c.fillText(label,x,y);c.restore();
}

function roundRectPath(c:CanvasContext,{x,y,w,h}:Rect,r:number){
 const radius=Math.min(r,w/2,h/2);
 c.beginPath();c.moveTo(x+radius,y);c.lineTo(x+w-radius,y);c.quadraticCurveTo(x+w,y,x+w,y+radius);
 c.lineTo(x+w,y+h-radius);c.quadraticCurveTo(x+w,y+h,x+w-radius,y+h);c.lineTo(x+radius,y+h);
 c.quadraticCurveTo(x,y+h,x,y+h-radius);c.lineTo(x,y+radius);c.quadraticCurveTo(x,y,x+radius,y);c.closePath();
}

/** 薄纸签用于页眉、页签与索引。柔和圆角纸边，不抢主按钮。 */
export function paperSlip(c:CanvasContext,art:ArtAssets,r:Rect,tone:'light'|'selected'|'recessed'|'active-soft'='light'){
 c.save();
 roundRectPath(c,r,8);
 if(tone!=='recessed'){
  c.shadowColor='#70563722';
  c.shadowBlur=4;
  c.shadowOffsetY=2;
 }
 c.fillStyle=tone==='selected'?'#174633':tone==='active-soft'?'#e3efe8':tone==='recessed'?'#efe1c8a8':'#fbf2e0';
 c.fill();
 c.shadowColor='transparent';
 c.strokeStyle=tone==='selected'?'#174633':tone==='active-soft'?'#3a6e5b99':'#cbb38c88';
 c.lineWidth=tone==='active-soft'?1.1:.85;
 c.stroke();
 if(tone!=='recessed'&&tone!=='active-soft'){
  c.clip();
  c.globalAlpha=tone==='selected'?.26:.22;
  paperMaterial(c,art,tone==='selected'?2:6,r);
 }
 c.restore();
}

/** 统一弹窗厚纸卡：柔和圆角、纸纤维肌理与细内压框。 */
export function paperModalCard(c:CanvasContext,art:ArtAssets,r:Rect){
 c.save();
 roundRectPath(c,r,14);
 c.shadowColor='#33241848';c.shadowBlur=16;c.shadowOffsetY=8;
 c.fillStyle='#fcf4e4';c.fill();c.shadowColor='transparent';
 c.strokeStyle='#c8ae86aa';c.lineWidth=1.1;c.stroke();
 c.clip();c.globalAlpha=.24;paperMaterial(c,art,6,r);c.globalAlpha=1;
 c.strokeStyle='#d5be9766';c.lineWidth=.8;
 roundRectPath(c,{x:r.x+6,y:r.y+6,w:r.w-12,h:r.h-12},10);c.stroke();
 c.restore();
}

export type PaperNavIcon='book'|'letter'|'settings'|'left'|'right'|'pause'|'room'|'lock';
export function paperNavIcon(c:CanvasContext,icon:PaperNavIcon,x:number,y:number,color=paperPalette.teal){
 c.save();
 c.translate(x,y);
 c.strokeStyle=color;
 c.fillStyle=color;
 c.lineWidth=1.25;
 c.beginPath();
 switch(icon){
  case 'book':
   c.moveTo(0,-5);c.quadraticCurveTo(-4,-8,-8,-6);c.lineTo(-8,5);c.quadraticCurveTo(-4,3,0,6);
   c.quadraticCurveTo(4,3,8,5);c.lineTo(8,-6);c.quadraticCurveTo(4,-8,0,-5);c.lineTo(0,6);
   break;
  case 'letter':
   c.moveTo(-8,-5);c.lineTo(8,-5);c.lineTo(8,6);c.lineTo(-8,6);c.closePath();
   c.moveTo(-8,-5);c.lineTo(0,1);c.lineTo(8,-5);
   break;
  case 'settings':
   for(const [line,notch] of [[-5,2],[0,-3],[5,4]]){
    c.moveTo(-8,line);c.lineTo(8,line);c.moveTo(notch,line-2);c.lineTo(notch,line+2);
   }
   break;
  case 'left':case 'right':{
   const direction=icon==='left'?-1:1;
   c.moveTo(-3*direction,-5);c.lineTo(2*direction,0);c.lineTo(-3*direction,5);
   break;
  }
  case 'pause':
   c.fillRect(-4,-5,2.7,10);c.fillRect(1.3,-5,2.7,10);
   break;
  case 'room':
   c.moveTo(-7,-1);c.lineTo(0,-7);c.lineTo(7,-1);
   c.moveTo(-5,-2);c.lineTo(-5,6);c.lineTo(5,6);c.lineTo(5,-2);
   c.moveTo(-1.5,6);c.lineTo(-1.5,1);c.lineTo(1.5,1);c.lineTo(1.5,6);
   break;
  case 'lock':
   c.moveTo(-3,-1);c.lineTo(-3,-3);c.quadraticCurveTo(0,-8,3,-3);c.lineTo(3,-1);
   c.moveTo(-4.5,-1);c.lineTo(4.5,-1);c.lineTo(4.5,5);c.lineTo(-4.5,5);c.closePath();
   break;
 }
 c.stroke();
 c.restore();
}

/** 页面共用的剪纸边、压纹、封套；文字由产品层排版。 */
export function paperSprig(c:CanvasContext,x:number,y:number,size=1,color='#82917a'){
 c.save();c.translate(x,y);c.scale(size,size);c.strokeStyle=color;c.lineWidth=1;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(18,-24,12,-53);c.stroke();c.fillStyle=color;
 for(let i=0;i<4;i++){c.save();c.translate(8+i*2,-10-i*10);c.rotate(i%2?-.65:.7);c.beginPath();c.ellipse(i%2?-5:5,-4,4,9,.4,0,Math.PI*2);c.fill();c.restore();}c.restore();
}
export function paperPaw(c:CanvasContext,x:number,y:number,size:number,color=paperPalette.teal){
 c.save();c.translate(x,y);c.scale(size/24,size/24);c.fillStyle=color;c.beginPath();c.ellipse(0,3,8,6,0,0,Math.PI*2);c.fill();
 for(const [px,py,rot] of [[-9,-5,-.4],[-3,-10,-.1],[4,-10,.1],[10,-4,.4]]){c.beginPath();c.ellipse(px,py,3,4,rot,0,Math.PI*2);c.fill();}c.restore();
}
export function paperMount(c:CanvasContext,art:ArtAssets,r:Rect,accent=paperPalette.teal){
 paperPanel(c,r);c.save();paperCutPath(c,r,9);c.clip();c.globalAlpha=.33;paperMaterial(c,art,6,r);c.globalAlpha=1;
 const fold=Math.min(29,r.h*.28,r.w*.2);
 c.fillStyle=accent;c.beginPath();c.moveTo(r.x+r.w-fold,r.y);c.lineTo(r.x+r.w,r.y);c.lineTo(r.x+r.w,r.y+fold);c.closePath();c.fill();
 c.strokeStyle='#fffaf0b0';c.lineWidth=1;c.beginPath();c.moveTo(r.x+8,r.y+r.h-10);c.lineTo(r.x+r.w-8,r.y+r.h-10);c.stroke();c.restore();
}
export function paperSpeech(c:CanvasContext,art:ArtAssets,r:Rect){
 c.save();c.shadowColor='#604c3024';c.shadowBlur=6;c.shadowOffsetY=3;c.fillStyle='#fbf6e8';
 c.beginPath();c.moveTo(r.x+20,r.y);c.lineTo(r.x+r.w-18,r.y);c.quadraticCurveTo(r.x+r.w,r.y,r.x+r.w,r.y+18);c.lineTo(r.x+r.w,r.y+r.h-18);c.quadraticCurveTo(r.x+r.w,r.y+r.h,r.x+r.w-18,r.y+r.h);c.lineTo(r.x+18,r.y+r.h);c.quadraticCurveTo(r.x,r.y+r.h,r.x,r.y+r.h-18);c.lineTo(r.x,r.y+r.h*.65);c.lineTo(r.x-10,r.y+r.h*.57);c.lineTo(r.x,r.y+r.h*.4);c.lineTo(r.x,r.y+18);c.quadraticCurveTo(r.x,r.y,r.x+20,r.y);c.closePath();c.fill();c.shadowColor='transparent';c.strokeStyle='#d8c9ad';c.lineWidth=.7;c.stroke();c.clip();c.globalAlpha=.12;paperMaterial(c,art,6,r);c.restore();
}
export function paperTicket(c:CanvasContext,art:ArtAssets,r:Rect){
 const image=art.images.uiTicketKraft;
 if(image){
  const scale=Math.min(r.w/image.width,r.h/image.height),w=image.width*scale,h=image.height*scale;
  c.drawImage(image,r.x+(r.w-w)/2,r.y+(r.h-h)/2,w,h);
  return;
 }
 c.save();c.shadowColor='#70512a30';c.shadowBlur=5;c.shadowOffsetY=3;c.fillStyle='#e8c680';c.fillRect(r.x,r.y,r.w,r.h);c.shadowColor='transparent';
 c.globalAlpha=.25;paperMaterial(c,art,1,r);c.globalAlpha=1;c.strokeStyle='#ab823a';c.lineWidth=.8;c.strokeRect(r.x+5,r.y+5,r.w-10,r.h-10);
 c.setLineDash([2,3]);c.beginPath();c.moveTo(r.x+r.w*.25,r.y+5);c.lineTo(r.x+r.w*.25,r.y+r.h-5);c.stroke();c.setLineDash([]);paperPaw(c,r.x+r.w*.13,r.y+r.h*.53,Math.min(22,r.h*.52),'#987031');c.restore();
}
export function paperCraftStamp(c:CanvasContext,art:ArtAssets,r:Rect,label:string){
 const image=art.images.uiStampCraft;
 if(!image)return;
 c.save();
 c.drawImage(image,r.x,r.y,r.w,r.h);
 c.fillStyle='#a33725';
 c.font=paperFont(r.h*.59,700);
 c.textAlign='center';
 c.fillText(label,r.x+r.w/2,r.y+r.h*.72);
 c.restore();
}
export function paperInvitation(c:CanvasContext,art:ArtAssets,r:Rect){
 const image=art.images.invitation;
 if(image){
  const scale=Math.min(r.w/381,r.h/436);c.save();c.translate(r.x+(r.w-381*scale)/2,r.y+(r.h-436*scale)/2);c.scale(scale,scale);
  // 已认可稿的丝带与信封；原稿文字所在纸面由空白信纸完整覆盖。
  c.save();c.beginPath();c.moveTo(4,33);c.bezierCurveTo(4,-12,67,-9,80,26);c.bezierCurveTo(83,49,68,67,45,76);c.lineTo(24,72);c.bezierCurveTo(63,58,70,32,55,19);c.bezierCurveTo(45,8,24,7,15,17);c.lineTo(24,31);c.closePath();c.moveTo(78,54);c.bezierCurveTo(132,10,160,32,174,58);c.lineTo(155,63);c.bezierCurveTo(136,49,124,53,104,65);c.lineTo(47,88);c.bezierCurveTo(7,98,8,133,35,143);c.lineTo(41,161);c.bezierCurveTo(4,153,-7,119,8,95);c.bezierCurveTo(10,78,45,73,78,54);c.closePath();
  c.moveTo(317,137);c.lineTo(317,106);c.bezierCurveTo(315,83,316,68,328,51);c.bezierCurveTo(335,72,329,88,322,102);c.bezierCurveTo(333,71,356,61,374,53);c.bezierCurveTo(367,76,348,94,326,105);c.bezierCurveTo(341,93,359,91,375,93);c.bezierCurveTo(369,109,348,119,323,116);c.bezierCurveTo(338,117,350,122,355,128);c.bezierCurveTo(340,138,326,140,317,137);c.closePath();c.clip();c.drawImage(image,0,0,381,436);c.restore();
  c.save();c.translate(180,215);c.rotate(-.13);paperPanel(c,{x:-134,y:-153,w:268,h:288});c.globalAlpha=.25;paperMaterial(c,art,6,{x:-132,y:-151,w:264,h:284});c.globalAlpha=1;c.strokeStyle='#c2a578';c.lineWidth=1;c.strokeRect(-122,-141,244,260);paperPaw(c,0,-24,72,'#bea476');paperSprig(c,-81,41,1.45,'#b6a179');paperSprig(c,81,41,-1.45,'#b6a179');c.restore();
  c.save();c.beginPath();c.moveTo(20,244);c.lineTo(200,341);c.lineTo(357,243);c.lineTo(357,387);c.lineTo(42,418);c.closePath();
  c.moveTo(171,369);c.bezierCurveTo(147,388,124,412,111,436);c.lineTo(103,436);c.bezierCurveTo(113,412,133,385,158,368);c.closePath();c.moveTo(257,367);c.bezierCurveTo(280,387,287,411,295,436);c.lineTo(282,436);c.bezierCurveTo(277,415,269,395,250,377);c.closePath();
  c.moveTo(357,280);c.bezierCurveTo(393,295,378,326,369,340);c.bezierCurveTo(332,350,300,342,307,374);c.bezierCurveTo(312,393,345,394,353,429);c.lineTo(339,436);c.bezierCurveTo(338,415,301,407,293,384);c.bezierCurveTo(280,340,314,323,354,324);c.bezierCurveTo(374,322,373,300,357,297);c.closePath();c.clip();c.drawImage(image,0,0,381,436);c.restore();c.restore();return;
 }
 const x=r.x,y=r.y,w=r.w,h=r.h;c.save();
 paperSprig(c,x+w*.92,y+h*.83,h/85);paperSprig(c,x+w*.06,y+h*.79,-h/110,'#b9a67e');
 c.shadowColor='#4b4b3028';c.shadowBlur=8;c.shadowOffsetY=5;c.fillStyle='#50796b';c.beginPath();c.moveTo(x,y+h*.35);c.lineTo(x+w*.5,y);c.lineTo(x+w,y+h*.35);c.lineTo(x+w,y+h);c.lineTo(x,y+h);c.closePath();c.fill();c.shadowColor='transparent';
 paperPanel(c,{x:x+w*.08,y:y+h*.12,w:w*.84,h:h*.77});
 c.strokeStyle='#c4ad7d';c.lineWidth=1;c.strokeRect(x+w*.12,y+h*.17,w*.76,h*.61);
 paperPaw(c,x+w*.5,y+h*.43,h*.36,'#c6aa73');
 c.fillStyle=paperPalette.teal;c.beginPath();c.moveTo(x,y+h*.37);c.lineTo(x+w*.5,y+h*.74);c.lineTo(x+w,y+h*.37);c.lineTo(x+w,y+h);c.lineTo(x,y+h);c.closePath();c.fill();
 c.save();c.beginPath();c.moveTo(x,y+h*.37);c.lineTo(x+w*.5,y+h*.74);c.lineTo(x+w,y+h*.37);c.lineTo(x+w,y+h);c.lineTo(x,y+h);c.closePath();c.clip();c.globalAlpha=.32;paperMaterial(c,art,2,r);c.restore();
 c.strokeStyle='#c9d5ba';c.lineWidth=.8;c.beginPath();c.moveTo(x,y+h);c.lineTo(x+w*.43,y+h*.68);c.moveTo(x+w,y+h);c.lineTo(x+w*.57,y+h*.68);c.stroke();
 c.fillStyle='#d4764d';c.beginPath();c.ellipse(x+w*.5,y+h*.77,h*.12,h*.12,0,0,Math.PI*2);c.fill();paperPaw(c,x+w*.5,y+h*.775,h*.15,'#ffe5b8');c.restore();
}
export function paperHourglass(c:CanvasContext,r:Rect,ratio:number){
 const x=r.x+r.w*.25,y=r.y+5,w=r.w*.5,h=r.h-10;c.save();c.strokeStyle='#b5a586';c.lineWidth=2;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x,y+h*.4,x+w,y+h*.6,x+w,y+h);c.moveTo(x+w,y);c.bezierCurveTo(x+w,y+h*.4,x,y+h*.6,x,y+h);c.stroke();
 c.fillStyle='#cfa256';c.beginPath();c.moveTo(x+5,y+9);c.lineTo(x+w-5,y+9);c.lineTo(x+w/2,y+h*.48*Math.max(.15,ratio));c.closePath();c.fill();c.beginPath();c.moveTo(x+5,y+h-6);c.lineTo(x+w-5,y+h-6);c.lineTo(x+w/2,y+h*.65);c.closePath();c.fill();
 c.fillStyle=paperPalette.teal;c.fillRect(x-7,y-3,w+14,7);c.fillRect(x-7,y+h-3,w+14,7);c.restore();
}
export function paperParcel(c:CanvasContext,art:ArtAssets,r:Rect){
 const box={x:r.x+r.w*.12,y:r.y+r.h*.2,w:r.w*.76,h:r.h*.7};
 paperPanel(c,box);c.save();c.globalAlpha=.75;paperMaterial(c,art,1,box);c.globalAlpha=1;
 c.fillStyle='#6b8772';c.fillRect(box.x+box.w*.43,box.y,box.w*.15,box.h);c.fillRect(box.x,box.y+box.h*.35,box.w,box.h*.14);
 const x=box.x+box.w*.5,y=box.y+box.h*.42;c.strokeStyle='#e6dab7';c.lineWidth=1.8;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x-17,y-18,x-22,y+2,x,y);c.bezierCurveTo(x+17,y-18,x+22,y+2,x,y);c.stroke();c.restore();
}
