import type {CatId} from '../core/cat-collection';
import type {Rect} from './layout';
import type {ArtImage,CanvasContext} from './types';

type Companion=Exclude<CatId,'orange'>;
const frameSize=320;
const rows:Record<Companion,number>={calico:0,black:1,tabby:2,british:3,siamese:4,american:5,ragdoll:6};

export function homeCompanionFrame(id:Companion,tapped=false){
 return {x:tapped?frameSize:0,y:rows[id]*frameSize,w:frameSize,h:frameSize};
}

export function homeCompanionGesture(age:number,reduced=false){
 const tapped=age>=0&&age<1150;
 const lift=tapped&&!reduced&&age<180?Math.sin(Math.PI*age/180)*.038:0;
 return {tapped,lift};
}

export function drawHomeCompanionFrame(ctx:CanvasContext,image:ArtImage,id:Companion,rect:Rect,tapped=false){
 const frame=homeCompanionFrame(id,tapped);
 const topInset=2; // Padding keeps filtered samples from leaking in from the previous row.
 const pixelInset=rect.h*topInset/frame.h;
 ctx.drawImage(image,frame.x,frame.y+topInset,frame.w,frame.h-topInset,rect.x,rect.y+pixelInset,rect.w,rect.h-pixelInset);
}

export function drawHomeCompanion(ctx:CanvasContext,image:ArtImage,id:Companion,pose:ReturnType<typeof homeCompanionGesture>){
 const edgeX=231,edgeSlope=.42;
 ctx.save();
 // The backdrop masks the part of the sprite immediately below this paper edge.
 ctx.translate(edgeX,879-edgeSlope*edgeX+2);
 ctx.rotate(-Math.atan(edgeSlope));
 ctx.scale(.84,.84*(1+pose.lift));
 drawHomeCompanionFrame(ctx,image,id,{x:-frameSize/2,y:-frameSize,w:frameSize,h:frameSize},pose.tapped);
 ctx.restore();
}
