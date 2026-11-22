import type {ArtAssets,ArtImage,CanvasContext,RoomBackdropArtKey} from './types';
import type {Rect} from './layout';

const roomBackdropKeys:Readonly<Record<number,RoomBackdropArtKey>>={
 1:'roomBackdrop1',2:'roomBackdrop2',3:'roomBackdrop3',
 4:'roomBackdrop4',5:'roomBackdrop5',6:'roomBackdrop6',
};
const roomTones=[
 {wash:'#f4d29428',ink:'#365846',accent:'#b59d61',border:'#d2bd8c'},
 {wash:'#d393582a',ink:'#80563a',accent:'#b98350',border:'#d3ad83'},
 {wash:'#df998d2d',ink:'#805255',accent:'#bc8275',border:'#d3a394'},
 {wash:'#8db0872e',ink:'#3f644c',accent:'#76936c',border:'#b0be92'},
 {wash:'#efae522e',ink:'#79512f',accent:'#bf8b47',border:'#deb371'},
] as const;
export const roomTone=(scene:number)=>roomTones[scene-1]??roomTones[0];

export function drawRoomTint(ctx:CanvasContext,scene:number,r:Rect){
 const tone=roomTones[scene-1];
 if(!tone)return;
 const wash=ctx.createLinearGradient(0,r.y,0,r.y+r.h);
 wash.addColorStop(0,tone.wash);
 wash.addColorStop(.24,'#fff0');
 wash.addColorStop(.76,'#fff0');
 wash.addColorStop(1,tone.wash);
 ctx.fillStyle=wash;
 ctx.fillRect(r.x,r.y,r.w,r.h);
}

export function roomBackdropImage(art:ArtAssets,scene:number){
 return art.images[roomBackdropKeys[scene]];
}

// The usable lip of the sill is at 177px in the 960px room painting.
export function windowLedgeY(height:number,playing:boolean){
 return height*(playing?.34:.26)*177/(960*.26);
}

/** Keep room details visible behind the play area and put the tabletop under the memorial cat. */
export function drawRoomBackdrop(ctx:CanvasContext,image:ArtImage,r:Rect,playing=false,floorY?:number,tableStart=.76){
 const top=r.h*(playing?.34:.26);
 const middle=floorY===undefined?r.h*(playing?.65:.68):Math.max(top+1,floorY-r.y-r.h*.07);
 const floor=floorY===undefined?r.h*(playing?.73:.76):Math.max(middle+1,floorY-r.y);
 const from=[0,.26,.68,tableStart,1];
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
