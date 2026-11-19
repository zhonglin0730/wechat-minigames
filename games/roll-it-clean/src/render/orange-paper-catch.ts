import type { Rect } from './layout';
import type { ArtImage,CanvasContext } from './types';

const cell=384;
const anchors=[[323,323],[300,319],[277,315]] as const;
const recoilEnd=90,holdStart=220,poseEnd=420;

function box(r:Rect){
 const size=Math.min(r.w,r.h);
 return {size,x:r.x+(r.w-size)/2,y:r.y+r.h-size};
}

export function orangePaperContact(r:Rect){
 const {x,y,size}=box(r);
 return {x:x+size*anchors[0][0]/cell,y:y+size*anchors[0][1]/cell};
}

export function orangePaperGrip(r:Rect,age:number){
 const from=age<recoilEnd?0:1;
 const start=from===0?0:recoilEnd,end=from===0?recoilEnd:holdStart;
 const fraction=Math.max(0,Math.min(1,(age-start)/(end-start)));
 const t=fraction*fraction*(3-2*fraction),size=Math.min(r.w,r.h)/cell;
 const a=anchors[from],b=anchors[from+1];
 return {x:(a[0]+(b[0]-a[0])*t-anchors[0][0])*size,y:(a[1]+(b[1]-a[1])*t-anchors[0][1])*size,angle:0};
}

export function drawOrangePaperCatch(c:CanvasContext,image:ArtImage,r:Rect,reach:number,age:number){
 const frame=reach>0?0:age<0||age>=poseEnd?-1:age<recoilEnd?1:age<holdStart?2:3;
 if(frame<0)return false;
 const {x,y,size}=box(r);
 c.drawImage(image,frame%2*cell,Math.floor(frame/2)*cell,cell,cell,x,y,size,size);
 return true;
}
