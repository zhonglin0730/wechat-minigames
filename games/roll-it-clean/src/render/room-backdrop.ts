import type {ArtAssets,ArtImage,CanvasContext,RoomBackdropArtKey} from './types';
import type {Rect} from './layout';

const roomBackdropKeys:Readonly<Record<number,RoomBackdropArtKey>>={
 1:'roomBackdrop1',2:'roomBackdrop2',3:'roomBackdrop3',
 4:'roomBackdrop4',5:'roomBackdrop5',6:'roomBackdrop6',
};

export function roomBackdropImage(art:ArtAssets,scene:number){
 return art.images[roomBackdropKeys[scene]];
}

/** Keep room details visible behind the play area and put the tabletop under the memorial cat. */
export function drawRoomBackdrop(ctx:CanvasContext,image:ArtImage,r:Rect,playing=false,floorY?:number){
 const top=r.h*(playing?.34:.26);
 const middle=floorY===undefined?r.h*(playing?.65:.68):Math.max(top+1,floorY-r.y-r.h*.07);
 const floor=floorY===undefined?r.h*(playing?.73:.76):Math.max(middle+1,floorY-r.y);
 const from=[0,.26,.68,.76,1];
 const to=[0,top,middle,floor,r.h];
 for(let i=0;i<4;i++){
  const sy=Math.round(image.height*from[i]),end=Math.round(image.height*from[i+1]);
  ctx.drawImage(image,0,sy,image.width,end-sy,r.x,r.y+to[i],r.w,to[i+1]-to[i]);
 }
}

export function drawRoomThumb(ctx:CanvasContext,image:ArtImage,r:Rect){
 const h=Math.min(image.height,image.width*r.h/r.w);
 ctx.drawImage(image,0,0,image.width,h,r.x,r.y,r.w,r.h);
}
