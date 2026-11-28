import type { ArtAssets,CanvasContext } from './types';
import type { Rect } from './layout';
import type { CatId } from '../core/cat-collection';
export const paperPalette={background:'#f5f2e9',ink:'#263e38',muted:'#72796d',line:'#d8d3c5',teal:'#285b52',red:'#b64d34',ochre:'#c79b43'};
export const ribbonColors=['#d9633d','#c59b46','#28584d','#374e91','#e9dfc7','#aa89bb','#b04469'];
const atlasOrder:CatId[]=['orange','calico','black','tabby','british','siamese','american','ragdoll'];
export function paperMaterial(c:CanvasContext,art:ArtAssets|undefined,index:number,r:Rect){
 const image=art?.images.materials;if(!image)return false;
 const cell=image.width/4,tile=112,source=cell-4,sx=index%4*cell+2,sy=Math.floor(index/4)*image.height/2+2;
 // 等比平铺而非把一张正方形拉成长条；收卷时纹理保持在原纸面坐标。
 for(let y=r.y;y<r.y+r.h;){const iy=((y%tile)+tile)%tile,h=Math.min(tile-iy,r.y+r.h-y);
  for(let x=r.x;x<r.x+r.w;){const ix=((x%tile)+tile)%tile,w=Math.min(tile-ix,r.x+r.w-x);c.drawImage(image,sx+ix/tile*source,sy+iy/tile*source,w/tile*source,h/tile*source,x,y,w,h);x+=w;}
  y+=h;
 }
 return true;
}
// 深色纤维原片的平均 RGB 为 26/80/73；加到染底后保留其真实的亮暗纹路。
const dyeUndercoats:Readonly<Record<number,string>>={3:'#220e57',5:'#954980',6:'#9b042f'};
export function ribbonMaterial(c:CanvasContext,art:ArtAssets|undefined,color:number,r:Rect){
 const undercoat=dyeUndercoats[color];
 if(!undercoat)return paperMaterial(c,art,color,r);
 if(!art?.images.materials)return false;
 c.save();
 c.fillStyle=undercoat;c.fillRect(r.x,r.y,r.w,r.h);
 c.globalAlpha*=.8;c.globalCompositeOperation='lighter';
 paperMaterial(c,art,3,r);
 c.restore();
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
 c.save();paperCutPath(c,r,9);c.shadowColor='#49302138';c.shadowBlur=8;c.shadowOffsetY=4;
 c.fillStyle='#ffefd4';c.fill();c.shadowColor='transparent';c.strokeStyle='#b99b755e';c.lineWidth=.8;c.stroke();c.restore();
}
export function paperCutPath(c:CanvasContext,{x,y,w,h}:Rect,cut:number){
 const edge=Math.max(0,Math.min(cut,w*.24,h*.44));
 c.beginPath();c.moveTo(x+edge,y);c.lineTo(x+w-edge,y);c.lineTo(x+w,y+edge);
 c.lineTo(x+w,y+h-edge);c.lineTo(x+w-edge,y+h);c.lineTo(x+edge,y+h);
 c.lineTo(x,y+h-edge);c.lineTo(x,y+edge);c.closePath();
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
export function paperButton(c:CanvasContext,r:Rect,primary=false,art?:ArtAssets,disabled=false){
 const skin=primary?art?.images.uiBtnPrimary:art?.images.uiBtnSecondary;
 if(skin){
  // 横向拉伸纸芯，保留切角、手工压边与纸层厚度。
  const sourceEdge=Math.min(skin.height*.46,skin.width/3);
  const edge=Math.min(sourceEdge*r.h/skin.height,r.w/3);
  const middle=skin.width-2*sourceEdge;
  c.save();
  if(disabled)c.globalAlpha*=.56;
  c.drawImage(skin,0,0,sourceEdge,skin.height,r.x,r.y,edge,r.h);
  c.drawImage(skin,sourceEdge,0,middle,skin.height,r.x+edge,r.y,r.w-2*edge,r.h);
  c.drawImage(skin,skin.width-sourceEdge,0,sourceEdge,skin.height,r.x+r.w-edge,r.y,edge,r.h);
  c.restore();
  return;
 }
 const {x,y,w,h}=r,cut=primary?Math.min(11,h*.21):Math.min(6,h*.14);
 c.save();
 if(!disabled){paperCutPath(c,{x,y:y+2,w,h},cut);c.fillStyle=primary?'#0e2f22':'#d2b78e';c.fill();}
 paperCutPath(c,r,cut);
 c.shadowColor=primary?'#16382b3a':'#6e522f22';c.shadowBlur=primary?6:4;c.shadowOffsetY=primary?3:2;
 const grad=c.createLinearGradient(x,y,x,y+h);
 if(disabled){grad.addColorStop(0,'#f3e7d2');grad.addColorStop(1,'#eadbc1');}
 else if(primary){grad.addColorStop(0,'#225641');grad.addColorStop(.55,'#174633');grad.addColorStop(1,'#113728');}
 else{grad.addColorStop(0,'#fffcf4');grad.addColorStop(.6,'#fcf2e0');grad.addColorStop(1,'#f4e3c6');}
 c.fillStyle=grad;c.fill();c.shadowColor='transparent';
 c.strokeStyle=disabled?'#cbb89988':primary?'#133a2c':'#c6aa80';c.lineWidth=primary?1:1.05;c.stroke();
 c.clip();c.globalAlpha=primary?.28:.22;paperMaterial(c,art,primary?2:6,r);c.globalAlpha=1;
 c.strokeStyle=primary?'#cde2d238':'#ffffffd4';c.lineWidth=.9;
 const inset=cut;
 c.beginPath();c.moveTo(x+inset,y+3.5);c.lineTo(x+w-inset,y+3.5);c.stroke();
 c.restore();
}
export function paperCat(c:CanvasContext,art:ArtAssets,id:CatId,r:Rect){
 const paperCut=art.images.catsPaperCut;
 if(paperCut){
  const index=atlasOrder.indexOf(id),cell=paperCut.width/4,size=Math.min(r.w,r.h);
  c.drawImage(paperCut,index%4*cell,Math.floor(index/4)*cell,cell,cell,r.x+(r.w-size)/2,r.y+r.h-size,size,size);
  return true;
 }
 if(id==='orange'&&art.images.orangeApproved){
  const image=art.images.orangeApproved,w=Math.min(r.w,r.h*image.width/image.height),h=w*image.height/image.width;
  c.drawImage(image,r.x+(r.w-w)/2,r.y+r.h-h,w,h);return true;
 }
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
