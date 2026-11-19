import type { Rect } from './layout';
import type { ArtImage,CanvasContext } from './types';

const cell=384;
export type PaperCatchCat='orange'|'calico';
const grips={
 orange:[[323,323],[300,319],[277,315]],
 calico:[[318,286],[282,266],[274,268]],
} as const;
const recoilEnd=90,holdStart=220,poseEnd=420;

function box(r:Rect,cat:PaperCatchCat){
 const size=Math.min(r.w,r.h);
 return {size,x:r.x+(r.w-size)/2,y:r.y+r.h-size+(cat==='calico'?18/cell*size:0)};
}

export function paperCatContact(r:Rect,cat:PaperCatchCat){
 const anchors=grips[cat],{x,y,size}=box(r,cat);
 return {x:x+size*anchors[0][0]/cell,y:y+size*anchors[0][1]/cell};
}

export function paperCatGrip(r:Rect,age:number,cat:PaperCatchCat){
 const anchors=grips[cat];
 if(cat==='calico'){
  const anchor=anchors[age<recoilEnd?0:age<holdStart?1:2],scale=box(r,cat).size/cell;
  return {x:(anchor[0]-anchors[0][0])*scale,y:(anchor[1]-anchors[0][1])*scale,angle:0};
 }
 const from=age<recoilEnd?0:1;
 const start=from===0?0:recoilEnd,end=from===0?recoilEnd:holdStart;
 const fraction=Math.max(0,Math.min(1,(age-start)/(end-start)));
 const t=fraction*fraction*(3-2*fraction),size=Math.min(r.w,r.h)/cell;
 const a=anchors[from],b=anchors[from+1];
 return {x:(a[0]+(b[0]-a[0])*t-anchors[0][0])*size,y:(a[1]+(b[1]-a[1])*t-anchors[0][1])*size,angle:0};
}

export function drawPaperCatCatch(c:CanvasContext,image:ArtImage,r:Rect,reach:number,age:number,cat:PaperCatchCat){
 const frame=reach>0?0:age<0||age>=poseEnd?-1:age<recoilEnd?1:age<holdStart?2:3;
 if(frame<0)return false;
 const {x,y,size}=box(r,cat);
 c.drawImage(image,frame%2*cell,Math.floor(frame/2)*cell,cell,cell,x,y,size,size);
 return true;
}
