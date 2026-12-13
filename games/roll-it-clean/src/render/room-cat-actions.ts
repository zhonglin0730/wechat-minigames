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
 let reaction:{frame:RoomCatFrame;at:number;touched:boolean;combo?:boolean}|undefined;
 return {
  reset(at:number){lastActivity=at;lastTap=-Infinity;count=0;reaction=undefined;},
  tap(area:RoomCatTouch,at:number){
   count=at-lastTap<=450?count+1:1;
   lastTap=lastActivity=at;
   const combo=count===3;
   const frame=combo?2:area;
   if(combo)count=0;
   reaction={frame,at,touched:true,combo};
  },
  prop(frame:2|3,at:number){
   lastActivity=at;lastTap=-Infinity;count=0;
   reaction={frame,at,touched:false,combo:false};
  },
  view(cat:CatId,at:number){
   if(reaction&&at-reaction.at<1700)return {...reaction,age:at-reaction.at};
   if(at-lastActivity>=idleMs[cat])return {frame:3 as const,age:Infinity,touched:false,combo:false};
  },
 };
}

export function drawRoomCatFrame(c:CanvasContext,art:ArtAssets,cat:CatId,stage:Rect,frame:RoomCatFrame,age:number,reduced:boolean){
 const image=roomCatAtlas(art,cat);
 if(!image)return false;
 const size=Math.min(stage.w,stage.h*1.08);
 // The lowest opaque pixel of every delivered frame is aligned at y=229.
 const bottom=stage.y+stage.h;
 const cx=stage.x+stage.w/2;
 if(!reduced&&age>=0&&age<300){
  const t=age/300;
  const wave=Math.sin(Math.PI*t)*(1-t*.35);
  const bounce=wave*Math.min(11,size*.052);
  const squash=Math.sin(Math.PI*2*t)*Math.exp(-t*2.4)*.085;
  const tilt=(frame===0?-.05:frame===1?.045:.06)*wave;
  c.save();
  c.translate(cx,bottom-bounce);
  c.rotate(tilt);
  c.scale(1+squash,1-squash);
  c.drawImage(image,frame*240,0,240,240,-size/2,-size*230/240,size,size);
  c.restore();
  return true;
 }
 c.drawImage(image,frame*240,0,240,240,stage.x+(stage.w-size)/2,bottom-size*230/240,size,size);
 return true;
}
