import type { ArtAssets,CanvasContext } from './types';
import type { Rect } from './layout';
import type { CatId } from '../core/cat-collection';
export const paperPalette={background:'#f5f2e9',ink:'#263e38',muted:'#72796d',line:'#d8d3c5',teal:'#285b52',red:'#b64d34',ochre:'#c79b43'};
export const ribbonColors=['#d9633d','#c59b46','#28584d','#173844','#e9dfc7','#6c8175'];
const atlasOrder:CatId[]=['orange','calico','black','tabby','british','siamese','american','ragdoll'];
export function paperMaterial(c:CanvasContext,art:ArtAssets|undefined,index:number,r:Rect){
 const image=art?.images.materials;if(!image)return false;
 const cell=image.width/4,tile=112,source=cell-4,sx=index%4*cell+2,sy=Math.floor(index/4)*image.height/2+2;
 // 等比平铺而非把一张正方形拉成长条；收卷时纹理保持在原纸面坐标。
 for(let y=r.y;y<r.y+r.h;){const iy=((y%tile)+tile)%tile,h=Math.min(tile-iy,r.y+r.h-y);
  for(let x=r.x;x<r.x+r.w;){const ix=((x%tile)+tile)%tile,w=Math.min(tile-ix,r.x+r.w-x);c.drawImage(image,sx+ix/tile*source,sy+iy/tile*source,w/tile*source,h/tile*source,x,y,w,h);x+=w;}
  y+=h;
 }
 if(index===3){c.save();c.fillStyle='#14294077';c.fillRect(r.x,r.y,r.w,r.h);c.restore();}
 return true;
}
export function paperTexture(c:CanvasContext,r:Rect,art?:ArtAssets){
 c.fillStyle=paperPalette.background;c.fillRect(r.x,r.y,r.w,r.h);
 if(paperMaterial(c,art,6,r))return;
 // 固定种子的稀疏纤维；产品层缓存整张底纸，不在逐帧重新生成。
 let seed=19;
 for(let i=0;i<2100;i++){seed=(seed*1664525+1013904223)>>>0;const x=r.x+(seed%10000)/10000*r.w;seed=(seed*1664525+1013904223)>>>0;const y=r.y+(seed%10000)/10000*r.h;c.fillStyle=i%3?'#786c5210':'#ffffff70';c.fillRect(x,y,i%4===0?1.5:.65,.5);}
}
export function paperPanel(c:CanvasContext,r:Rect){
 c.save();c.shadowColor='#342b2020';c.shadowBlur=10;c.shadowOffsetY=4;c.fillStyle='#faf8f0';c.fillRect(r.x,r.y,r.w,r.h);c.shadowColor='transparent';c.strokeStyle='#ded8c7';c.lineWidth=.7;c.strokeRect(r.x+.5,r.y+.5,r.w-1,r.h-1);c.restore();
}
/** 概念图的阳台和茶室底边画入了猫；场景层只取完整的上半部环境。 */
export function paperRoomTile(image:{width:number;height:number},scene:number):Rect{
 const w=image.width/3,h=image.height/2,i=Math.max(0,Math.min(5,scene-1));
 return {x:(i%3)*w,y:Math.floor(i/3)*h,w,h:h*(i===3?.74:i===4?.81:1)};
}
/** 复用已确认环境图，只在背景缓存重建时绘制。 */
export function paperRoom(c:CanvasContext,r:Rect,art:ArtAssets,scene:number,createSurface:(w:number,h:number)=>{image:unknown;ctx:CanvasContext}){
 paperTexture(c,r,art);const image=art.images.environments,details=art.images.roomDetails;
 if(details&&(scene===1||scene===2)){
  // 裁片等比合成，仅柔化接缝；窗框和物件本身保留完整对比度。
  const piece=(index:number,sw:number,sh:number,x:number,y:number,w:number,edge:'right'|'left'|'floor')=>{
   const layer=createSurface(sw,sh),m=layer.ctx;
   m.drawImage(details,index%4*256,Math.floor(index/4)*288,sw,sh,0,0,sw,sh);
   m.globalCompositeOperation='destination-in';
   const horizontal=m.createLinearGradient(0,0,sw,0);
   horizontal.addColorStop(0,edge==='left'?'#0000':'#000');horizontal.addColorStop(edge==='left'?.2:.78,'#000');horizontal.addColorStop(1,edge==='right'?'#0000':'#000');
   m.fillStyle=horizontal;m.fillRect(0,0,sw,sh);
   const vertical=m.createLinearGradient(0,0,0,sh);vertical.addColorStop(0,'#0000');vertical.addColorStop(edge==='floor'?.22:.12,'#000');vertical.addColorStop(.86,'#000');vertical.addColorStop(1,'#0000');m.fillStyle=vertical;m.fillRect(0,0,sw,sh);
   c.drawImage(layer.image,x,y,w,w*sh/sw);
  };
  if(scene===1){
   piece(0,148,260,-56,-12,158,'right');
   piece(1,87,201,311,81,59,'left');
   piece(2,86,195,302,Math.max(244,r.h-342),67,'left');
   piece(3,167,38,0,r.h-53,360,'floor');
  }else{
   piece(4,102,234,-16,81,90,'right');piece(6,136,73,267,-44,104,'left');
   piece(5,120,126,290,r.h-318,83,'left');piece(7,220,44,0,r.h-57,360,'floor');
  }
 }else if(image){const tile=paperRoomTile(image,scene),h=Math.round(218*tile.h/tile.w),layer=createSurface(218,h),m=layer.ctx;
  m.drawImage(image,tile.x,tile.y,tile.w,tile.h,0,0,218,h);
  m.globalCompositeOperation='destination-in';
  const fade=m.createLinearGradient(70,0,218,0);fade.addColorStop(0,'#000');fade.addColorStop(1,'#0000');m.fillStyle=fade;m.fillRect(0,0,218,h);
  const down=m.createLinearGradient(0,h*.46,0,h);down.addColorStop(0,'#000');down.addColorStop(1,'#0000');m.fillStyle=down;m.fillRect(0,0,218,h);m.globalCompositeOperation='source-over';
  c.save();c.globalAlpha=.62;c.drawImage(layer.image,r.x,r.y,218,h);c.restore();
 }
 c.save();const light=c.createLinearGradient(0,0,360,r.h);light.addColorStop(0,'#fffbee08');light.addColorStop(.5,'#fff9e700');light.addColorStop(1,'#c9ac7920');c.fillStyle=light;c.fillRect(r.x,r.y,r.w,r.h);c.restore();
}
export function paperButton(c:CanvasContext,r:Rect,primary=false,art?:ArtAssets){
 const skin=art?.images.paperLabels;
 if(skin&&r.w>=70&&r.h>=32){
  const {x,y,w,h}=r,sw=primary?226:197,sy=primary?0:80,sh=primary?66:56,cap=Math.min(h*.52,w*.22),s=h/sh;
  c.save();c.beginPath();c.moveTo(x+cap,y+2);c.lineTo(x+w-cap,y+2);c.bezierCurveTo(x+w-cap*.35,y-1,x+w-cap*.38,y+h*.16,x+w-5,y+h*.27);c.bezierCurveTo(x+w+2,y+h*.35,x+w+2,y+h*.64,x+w-5,y+h*.74);c.bezierCurveTo(x+w-cap*.4,y+h*.84,x+w-cap*.35,y+h-1,x+w-cap,y+h-2);c.lineTo(x+cap,y+h-2);c.bezierCurveTo(x+cap*.35,y+h-1,x+cap*.4,y+h*.84,x+5,y+h*.74);c.bezierCurveTo(x-2,y+h*.64,x-2,y+h*.35,x+5,y+h*.27);c.bezierCurveTo(x+cap*.38,y+h*.16,x+cap*.35,y-1,x+cap,y+2);c.closePath();
  c.shadowColor='#57402732';c.shadowBlur=3;c.shadowOffsetY=2;c.fillStyle=primary?'#245747':'#f8e8ce';c.fill();c.shadowColor='transparent';c.clip();
  c.drawImage(skin,0,sy,37,sh,x,y,cap,h);
  c.fillStyle=primary?'#295b40':'#fae1c2';c.fillRect(x+cap,y,w-cap*2,h);c.globalAlpha=.055;paperMaterial(c,art,primary?2:6,{x:x+cap,y,w:w-cap*2,h});c.globalAlpha=1;
  // 中部只复用无文字的上下纸边，避免窄纹理条重复成栅格。
  c.drawImage(skin,37,sy,sw-74,9,x+cap,y,w-cap*2,9*s);
  c.drawImage(skin,37,sy+sh-9,sw-74,9,x+cap,y+h-9*s,w-cap*2,9*s);
  c.drawImage(skin,sw-37,sy,37,sh,x+w-cap,y,cap,h);c.restore();return;
 }
 c.save();const {x,y,w,h}=r,radius=Math.min(20,h*.42);
 c.beginPath();c.moveTo(x+radius,y+1);c.lineTo(x+w-radius,y+1);c.quadraticCurveTo(x+w-1,y+1,x+w-1,y+radius);c.lineTo(x+w-1,y+h-radius-2);c.quadraticCurveTo(x+w-1,y+h-2,x+w-radius,y+h-2);c.lineTo(x+radius,y+h-2);c.quadraticCurveTo(x+1,y+h-2,x+1,y+h-radius-2);c.lineTo(x+1,y+radius);c.quadraticCurveTo(x+1,y+1,x+radius,y+1);c.closePath();
 c.shadowColor=primary?'#30453738':'#70522d25';c.shadowBlur=4;c.shadowOffsetY=2;c.fillStyle=primary?paperPalette.teal:'#fcf2dd';c.fill();c.shadowColor='transparent';
 c.strokeStyle=primary?'#214c42':'#d3ba92';c.lineWidth=.9;c.stroke();
 c.clip();c.globalAlpha=primary?.22:.2;paperMaterial(c,art,primary?2:6,r);c.globalAlpha=1;
 c.strokeStyle=primary?'#b6c8ab40':'#fffaf2c0';c.lineWidth=.7;c.beginPath();c.moveTo(x+radius,y+3);c.lineTo(x+w-radius,y+3);c.quadraticCurveTo(x+w-4,y+3,x+w-4,y+radius);c.stroke();c.restore();
}
export function paperCat(c:CanvasContext,art:ArtAssets,id:CatId,r:Rect){
 const image=art.images.cats;if(!image)return false;
 const index=atlasOrder.indexOf(id),unit=image.width/1774,sh=image.height/2;
 // 角色 v2 以源图 1774 px 的透明间隙分格，保留小橘的宽肚、团团和糯糯的尾巴。
 const [left,right]=catAtlasColumns[id],sx=left*unit,sw=(right-left)*unit,scale=Math.min(r.w/sw,r.h/sh),w=sw*scale,h=sh*scale;
 c.drawImage(image,sx,Math.floor(index/4)*sh,sw,sh,r.x+(r.w-w)/2,r.y+r.h-h,w,h);return true;
}
const catAtlasColumns:Record<CatId,readonly[number,number]>={
 orange:[0,480],calico:[510,840],black:[880,1320],tabby:[1320,1774],
 british:[0,490],siamese:[520,840],american:[880,1280],ragdoll:[1280,1774],
};
