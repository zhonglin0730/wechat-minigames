import { copy } from '../copy';
import { desk,lettering,tag } from './art';
import { nextButton } from './layout';
import type { ArtAssets,ArtKey,CanvasContext } from './types';

export function sprite(ctx:CanvasContext,art:ArtAssets|undefined,key:ArtKey,x:number,y:number,w:number,h:number){
 const img=art?.images[key];if(!img)return false;
 const ratio=Math.min(w/img.width,h/img.height),dw=img.width*ratio,dh=img.height*ratio;
 ctx.drawImage(img,x+(w-dw)/2,y+h-dh,dw,dh);return true;
}
export function scene(ctx:CanvasContext,w:number,h:number,art?:ArtAssets,section:'stage'|'header'|'footer'='stage'){
 const img=art?.images.background;if(!img){desk(ctx,w,h);return;}
 const [start,end]=section==='header'?[0,.19]:section==='footer'?[.96,1]:[.19,.96];
 ctx.drawImage(img,0,img.height*start,img.width,img.height*(end-start),0,0,w,h);
}
export function plaque(ctx:CanvasContext,art:ArtAssets|undefined,key:ArtKey,x:number,y:number,w:number,h:number){
 const img=art?.images[key];if(img)ctx.drawImage(img,x,y,w,h);else tag(ctx,x,y,w,h);
}
export function clayHeader(ctx:CanvasContext,w:number,h:number,level:number,enabled:boolean,art?:ArtAssets){
 scene(ctx,w,h,art,'header');const u=w/360;ctx.save();ctx.scale(u,h/100);
 plaque(ctx,art,'title',65,0,230,66);lettering(ctx,copy.title,180,46,31,'#62300e',true);
 plaque(ctx,art,'pill',0,65,100,33);lettering(ctx,copy.level(level),50,87,16,'#62300e',true);
 plaque(ctx,art,'pill',278,65,82,33);lettering(ctx,copy.restart,319,87,15,'#62300e',true);
 plaque(ctx,art,'pill',139,65,82,33);lettering(ctx,enabled?copy.soundOn:copy.soundOff,180,87,15,'#62300e',true);ctx.restore();
}
export function scoreCards(ctx:CanvasContext,art:ArtAssets|undefined,w:number,y:number,h:number,score:number,combo:number,total:number,best=false){
 const gap=6,cw=(w-gap*2)/3;
 const labels=[copy.scoreLabel,best?copy.bestComboLabel:copy.comboLabel,copy.totalLabel];
 const values=[String(score),`×${combo}`,String(total)];
 for(let i=0;i<3;i++){const x=i*(cw+gap);plaque(ctx,art,'score',x,y,cw,h);lettering(ctx,labels[i],x+cw/2,y+h*.38,Math.min(15,cw*.14),'#653612',true);lettering(ctx,values[i],x+cw/2,y+h*.79,Math.min(29,cw/(values[i].length*.64)),'#61300e',true);}
}
// 猫的包围盒全在纸面设计边界之外。成功时只做有限时长的位移/旋转，无额外动作图集。
export const catSlots=[{key:'orange',x:0,y:0,w:132,h:85},{key:'ragdoll',x:228,y:0,w:132,h:85},{key:'siamese',x:0,y:617,w:138,h:83},{key:'black',x:230,y:617,w:130,h:83}] as const;
export function cats(ctx:CanvasContext,art:ArtAssets|undefined,age:number,combo:number){
 const pulse=age>=0&&age<520?Math.sin(age/520*Math.PI):0;
 for(const slot of catSlots){ctx.save();const cx=slot.x+slot.w/2,cy=slot.y+slot.h;ctx.translate(cx,cy);
  if(slot.key==='orange'){ctx.translate(0,-pulse*(combo%5===0?15:7));ctx.scale(1+pulse*.04,1-pulse*.025);}
  if(slot.key==='ragdoll'){ctx.rotate(-pulse*.09);ctx.translate(0,-pulse*5);}
  if(slot.key==='siamese')ctx.rotate(pulse*.045);
  if(slot.key==='black')ctx.translate(0,-pulse*4);
  sprite(ctx,art,slot.key,-slot.w/2,-slot.h,slot.w,slot.h);ctx.restore();
 }
}
export function clayWin(ctx:CanvasContext,art:ArtAssets|undefined,score:number,maxCombo:number,total:number,delta:number,newRecord:boolean){
 plaque(ctx,art,'banner',14,7,332,127);lettering(ctx,copy.clear,180,92,49,'#69300c',true);
 sprite(ctx,art,'celebration',2,128,356,254);
 scoreCards(ctx,art,360,457,101,score,maxCombo,total,true);
 if(newRecord){ctx.save();ctx.translate(292,419);ctx.rotate(-.16);ctx.strokeStyle='#b4482c';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,57,32,0,0,Math.PI*2);ctx.stroke();lettering(ctx,copy.newRecordLabel,0,-2,16,'#a83b22',true);lettering(ctx,copy.float(delta),0,20,23,'#a83b22',true);ctx.restore();}
 plaque(ctx,art,'button',nextButton.x,nextButton.y,nextButton.w,nextButton.h);lettering(ctx,copy.next,180,663,31,'#683211',true);
}
