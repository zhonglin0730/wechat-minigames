import type {CatId} from '../core/cat-collection';
import type {Rect} from './layout';
import type {ArtAssets,CanvasContext} from './types';

const idleMs:Record<CatId,number>={orange:7600,calico:8100,black:7400,tabby:7800,british:7000,siamese:8800,american:8500,ragdoll:7950};
export type RoomCatTouch=0|1|2;
type RoomCatFrame=RoomCatTouch|3;

export function roomCatAtlas(art:ArtAssets,cat:CatId){
 return art.images[`roomCat-${cat}`];
}

export function createRoomCatActions(){
 let lastActivity=0,lastTap=-Infinity,count=0;
 let reaction:{frame:RoomCatFrame;at:number;touched:boolean}|undefined;
 return {
  reset(at:number){lastActivity=at;lastTap=-Infinity;count=0;reaction=undefined;},
  tap(area:RoomCatTouch,at:number){
   count=at-lastTap<=380?count+1:1;
   lastTap=lastActivity=at;
   const frame=count===3?2:area;
   if(count===3)count=0;
   reaction={frame,at,touched:true};
  },
  prop(frame:2|3,at:number){
   lastActivity=at;lastTap=-Infinity;count=0;
   reaction={frame,at,touched:false};
  },
  view(cat:CatId,at:number){
   if(reaction&&at-reaction.at<1700)return {...reaction,age:at-reaction.at};
   if(at-lastActivity>=idleMs[cat])return {frame:3 as const,age:Infinity,touched:false};
  },
 };
}

export function drawRoomCatFrame(c:CanvasContext,art:ArtAssets,cat:CatId,stage:Rect,frame:RoomCatFrame,age:number,reduced:boolean){
 const image=roomCatAtlas(art,cat);
 if(!image)return false;
 const size=Math.min(stage.w,stage.h*1.08);
 const bounce=!reduced&&age>=0&&age<140?Math.sin(Math.PI*age/140)*Math.min(5,size*.024):0;
 // The lowest opaque pixel of every delivered frame is aligned at y=229.
 const bottom=stage.y+stage.h;
 c.drawImage(image,frame*240,0,240,240,stage.x+(stage.w-size)/2,bottom-size*230/240-bounce,size,size);
 return true;
}
