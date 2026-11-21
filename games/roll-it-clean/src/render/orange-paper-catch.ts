import type { Rect } from './layout';
import type { CatId } from '../core/cat-collection';
import type { ArtAssets,ArtImage,ArtKey,CanvasContext } from './types';

const cell=384;
const grips={
 orange:[[323,323],[300,319],[277,315]],
 calico:[[312,248],[306,286],[286,266]],
 black:[[314,272],[284,268],[278,268]],
 tabby:[[316,276],[284,266],[280,268]],
 british:[[314,246],[286,270],[282,270]],
 siamese:[[318,236],[298,280],[288,302]],
 american:[[316,256],[284,266],[280,268]],
 ragdoll:[[316,260],[286,268],[282,268]],
} as const;
type PaperCatchCat=keyof typeof grips;
const catchKeys:Record<CatId,ArtKey>={
 orange:'orangePaperCatch',calico:'calicoPaperCatchV2',black:'blackPaperCatch',
 tabby:'tabbyPaperCatch',british:'britishPaperCatch',siamese:'siamesePaperCatch',
 american:'americanPaperCatch',ragdoll:'ragdollPaperCatch',
};
// The second and third thresholds are shared by the hand pose and parcel anchor.
const catchTiming:Record<CatId,readonly [contact:number,settle:number]>={
 orange:[90,220],calico:[115,230],black:[65,175],tabby:[65,160],
 british:[135,280],siamese:[85,245],american:[100,205],ragdoll:[125,265],
};
export const paperCatchPoseEnd=420;

export function paperCatchAsset(art:ArtAssets,cat:CatId){
 return art.images[catchKeys[cat]];
}

function box(r:Rect,cat:PaperCatchCat){
 const size=Math.min(r.w,r.h);
 return {size,x:r.x+(r.w-size)/2,y:r.y+r.h-size+(cat==='orange'?0:18/cell*size)};
}

export function paperCatContact(r:Rect,cat:PaperCatchCat){
 const anchors=grips[cat],{x,y,size}=box(r,cat);
 return {x:x+size*anchors[0][0]/cell,y:y+size*anchors[0][1]/cell};
}

export function paperCatGrip(r:Rect,age:number,cat:PaperCatchCat){
 const anchors=grips[cat];
 const [recoilEnd,holdStart]=catchTiming[cat];
 if(cat!=='orange'){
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

export function drawPaperCatCatch(c:CanvasContext,image:ArtImage,r:Rect,reach:number,age:number,cat:PaperCatchCat,keepHold=false){
 const [recoilEnd,holdStart]=catchTiming[cat];
 const frame=reach>0?0:age<0||age>=paperCatchPoseEnd&&!keepHold?-1:age<recoilEnd?1:age<holdStart?2:3;
 if(frame<0)return false;
 const {x,y,size}=box(r,cat);
 c.drawImage(image,frame%2*cell,Math.floor(frame/2)*cell,cell,cell,x,y,size,size);
 return true;
}
