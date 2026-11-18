import type {ArtAssets,CanvasContext} from './types';
import type {Rect} from './layout';
import type {CatMoment} from './cat-personality';
import {paperCat} from './paper';
const clips={
 idle:{key:'orangeIdle',durations:[1100,850,95,150,100,1700],bounds:[[17,21,468,436],[12,22,470,435],[10,22,470,435],[16,22,470,436],[13,22,469,436]]},
 pet:{key:'orangePet',durations:[70,100,160,220,140,240],bounds:[[20,27,465,438],[17,39,468,426],[17,43,468,422],[18,43,467,422],[18,38,467,427]]},
 win:{key:'orangeWin',durations:[80,120,140,180,160,240],bounds:[[19,32,461,425],[21,57,459,400],[22,31,459,426],[21,22,446,409],[22,39,457,417]]},
} as const;
export function orangePose(clock:number,moment:CatMoment,age:number,reduced=false){
 const selected=!reduced&&moment==='pet'&&age<930?'pet':!reduced&&(moment==='win'||moment==='catch')&&age<920?'win':'idle';
 const clip=clips[selected],total=clip.durations.reduce((n,d)=>n+d,0);let time=reduced?0:(selected==='idle'?clock:Math.max(0,age))%total,index=0;
 while(index<5&&time>=clip.durations[index]){time-=clip.durations[index];index++;}
 return {selected,clip,frame:index===5?0:index};
}
export function drawOrangeMotion(ctx:CanvasContext,art:ArtAssets,r:Rect,clock:number,moment:CatMoment='greeting',age=Infinity,reduced=false){
 if(art.images.catsPaperCut)return paperCat(ctx,art,'orange',r);
 const approved=art.images.orangeApproved;
 if(approved){
  const w=Math.min(r.w,r.h*approved.width/approved.height),h=w*approved.height/approved.width;
  const breath=reduced?0:Math.sin(clock/3600*Math.PI*2)*.009;
  ctx.save();ctx.translate(r.x+r.w/2,r.y+r.h);ctx.scale(1,1+breath);
  ctx.drawImage(approved,-w/2,-h,w,h);ctx.restore();return true;
 }
 const poseMoment=moment==='catch'&&art.images.orangeCatch?'greeting':moment;
 const p=orangePose(clock,poseMoment,age,reduced),image=art.images[p.clip.key];if(!image)return false;
 const [x,y,w,h]=p.clip.bounds[p.frame],unit=image.width/1536,scale=Math.min(r.w/480,r.h/460),breath=!reduced&&p.selected==='idle'?Math.sin(clock/4200*Math.PI*2)*.008:0;
 const hop=!reduced&&p.selected==='win'?Math.sin(Math.max(0,Math.min(1,(age-200)/350))*Math.PI)*r.h*.025:0;
 ctx.save();ctx.translate(r.x+r.w/2,r.y+r.h-hop);ctx.scale(1,1+breath);
 ctx.drawImage(image,p.frame%3*512*unit,Math.floor(p.frame/3)*512*unit,512*unit,512*unit,-(x+w/2)*scale,-(y+h)*scale,512*scale,512*scale);ctx.restore();return true;
}
