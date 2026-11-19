import type { CatId } from '../core/cat-collection';
import { catPersonalityCopy,catInteractionCopy,catCatchCopy } from '../copy';
import type { Rect } from './layout';
import type { ArtAssets,ArtKey,CanvasContext } from './types';
export type CatMoment='greeting'|'combo'|'blocked'|'win'|'pet'|'hint'|'catch';
// 只负责表现；没有得分、误卷、抽取或存档能力。
export const catMotion:Record<CatId,{lean:number;lift:number;duration:number}>={
 orange:{lean:-.045,lift:1.5,duration:1050},calico:{lean:.025,lift:2,duration:680},
 black:{lean:-.07,lift:.5,duration:820},tabby:{lean:.06,lift:5,duration:460},
 british:{lean:.012,lift:.3,duration:1500},siamese:{lean:-.085,lift:3,duration:540},
 american:{lean:0,lift:1.5,duration:650},ragdoll:{lean:.035,lift:.8,duration:1200},
};
// 坐、抬爪和低伏三种落点沿用纸艺立绘的脚位。
export const catCatch:Partial<Record<CatId,{x:number;y:number;shift:number;bow:number}>>={
 orange:{x:.77,y:.82,shift:4,bow:2},calico:{x:.76,y:.74,shift:3,bow:-2},black:{x:.84,y:.85,shift:8,bow:4},
 tabby:{x:.8,y:.84,shift:8,bow:3},british:{x:.77,y:.84,shift:2,bow:1},
};
export const catCatchClips:Record<CatId,{
 asset:ArtKey; ready:number; contact:number; hold:number;
 point?:readonly [x:number,y:number]; lap?:boolean;
 placement?:readonly [start:number,end:number,x:number,y:number,angle:number];
}>={
 orange:{asset:'orangeCatch',ready:.82,contact:165,hold:515,point:[.63,.76],lap:true},
 calico:{asset:'calicoCatch',ready:.68,contact:280,hold:490},
 black:{asset:'blackCatch',ready:.48,contact:100,hold:340},
 tabby:{asset:'tabbyCatch',ready:.52,contact:115,hold:390,point:[.83,.87],placement:[0,140,-3,5,0]},
 british:{asset:'britishCatch',ready:.76,contact:310,hold:540,point:[.85,.86],placement:[0,265,3,4,.18]},
 siamese:{asset:'siameseCatch',ready:.58,contact:200,hold:475,point:[.77,.27],placement:[160,445,5,39,.03]},
 american:{asset:'americanCatch',ready:.68,contact:170,hold:420,point:[.63,.76],lap:true},
 ragdoll:{asset:'ragdollCatch',ready:.73,contact:245,hold:565,point:[.81,.84],placement:[45,425,-11,6,-.08]},
};
function easeBetween(age:number,start:number,end:number){
 const t=Math.max(0,Math.min(1,(age-start)/(end-start)));
 return t*t*(3-2*t);
}
export function catCatchSprite(art:ArtAssets,id:CatId,reach:number,age:number,reduced=false){
 if(art.images.catsPaperCut)return;
 if(id==='orange'&&art.images.orangeApproved)return;
 const {asset,ready,contact,hold}=catCatchClips[id],image=art.images[asset];
 if(!image||(reach<=0&&age>=680))return;
 const frame=reduced?5:reach>0?(reach<.18?0:reach<ready?1:2):age<contact?3:age<hold?4:5;
 let shift=0,lift=0;
 if(!reduced&&id==='black')shift=8*(reach>0?reach:1-easeBetween(age,65,320));
 if(!reduced&&id==='orange'&&reach<=0)shift=7*(easeBetween(age,140,360)-easeBetween(age,0,85));
 if(!reduced&&id==='tabby'){
  shift=9*(reach>0?reach:1-easeBetween(age,50,230));
  lift=reach>0?12*Math.sin(Math.PI*reach):0;
 }
 return {image,frame,shift,lift};
}
export function catBundlePose(art:ArtAssets,id:CatId,age:number,reduced=false){
 const {asset,placement}=catCatchClips[id];
 if(!art.images[asset])return {x:0,y:0,angle:0};
 if(placement){
  const [start,end,x,y,angle]=placement;
  const settle=reduced?1:easeBetween(age,start,end);
  return {x:x*settle,y:y*settle,angle:angle*settle};
 }
 if(id==='orange'){
  const hug=reduced?1:easeBetween(age,0,220);
  const dip=reduced?0:easeBetween(age,0,95)-easeBetween(age,95,240);
  return {x:-6*hug,y:8*dip-5*hug,angle:-.12*dip};
 }
 if(id==='black'){
  const pull=reduced?1:easeBetween(age,65,320);
  return {x:-15*pull,y:5*pull,angle:-.13*pull};
 }
 if(id==='american'){
  const square=reduced?1:easeBetween(age,165,350);
  const nudge=reduced?0:easeBetween(age,0,115)*(1-square);
  return {x:6*nudge-3*square,y:6*square,angle:-.15*nudge};
 }
 const straighten=reduced?1:easeBetween(age,120,265);
 const tip=reduced?0:easeBetween(age,0,95)*(1-straighten);
 return {x:4*straighten,y:-3*tip,angle:.29*tip};
}
export function drawCatCatch(ctx:CanvasContext,{image,frame,shift,lift}:NonNullable<ReturnType<typeof catCatchSprite>>,r:Rect){
 const cell=image.width/3,scale=Math.min(r.w/210,r.h/224),size=240*scale;
 ctx.drawImage(image,frame%3*cell,Math.floor(frame/3)*cell,cell,cell,r.x+(r.w-size)/2+shift,r.y+r.h-232*scale-lift,size,size);
}
const atPhase=(age:number,start:number,end:number)=>Math.max(0,Math.min(1,(age-start)/(end-start)));
function gesture(age:number,duration:number,contact=.24){
 const q=atPhase(age,0,duration);
 const t=q<contact?q/contact:(1-q)/(1-contact);
 return t*t*(3-2*t);
}
function catGesture(id:CatId,moment:CatMoment,age:number,reduced:boolean){
 const idle={shift:0,lean:0,lift:0,squash:0,affection:0};
 if(reduced||age<0)return idle;
 const m=catMotion[id],p=gesture(age,m.duration);
 switch(moment){
  case 'pet':
   return {shift:p*(m.lean<0?3:-3),lean:m.lean*p*1.65,lift:p*(m.lift+3),squash:-.025*p,affection:Math.max(0,1-age/950)};
  case 'blocked':{
   const recoil=gesture(age,Math.min(420,m.duration),.17);
   return {...idle,shift:-recoil*2.8,lean:-recoil*(.038+Math.abs(m.lean)*.45),lift:-recoil*1.8,squash:recoil*.018};
  }
  case 'hint':{
   const look=gesture(age,Math.min(900,m.duration+200),.29);
   return {...idle,shift:look*(id==='black'||id==='siamese'?5:3),lean:look*(.043+m.lean*.28),lift:look*m.lift*.55};
  }
  case 'catch':{
   const press=gesture(age,Math.min(640,m.duration),.17);
   return {...idle,shift:press*(id==='black'?4:1.5),lean:press*(.038+m.lean*.45),lift:-press*(2+m.lift*.35),squash:.036*press};
  }
  case 'combo':
  case 'win':{
   const hop=gesture(age,Math.min(830,m.duration),.37);
   const weight=moment==='win'?1:.55;
   return {...idle,lean:m.lean*hop*weight,lift:(2+m.lift)*hop*weight,squash:-.022*hop*weight};
  }
  default:return idle;
 }
}
export function createCatPerformance(){
 let cat:CatId='orange',moment:CatMoment='greeting',at=-Infinity,serial=0,line='';
 const counts:Partial<Record<CatMoment,number>>={};
 function react(id:CatId,next:CatMoment,now:number){
  if(id!==cat){cat=id;at=-Infinity;}
  if(next==='pet'&&moment==='pet'&&now-at<700)return false;
  if(!['win','greeting','pet','hint','catch'].includes(next)&&moment!=='greeting'&&now-at<6000)return false;
  cat=id;moment=next;at=now;serial++;
  const lines=next==='catch'?catCatchCopy[id]:next==='pet'||next==='hint'?catInteractionCopy[id][next]:catPersonalityCopy[id][next],count=counts[next]??0;line=lines[count%lines.length];counts[next]=count+1;return true;
 }
 return {react,reset(id:CatId,now:number){for(const key of Object.keys(counts) as CatMoment[])delete counts[key];at=-Infinity;react(id,'greeting',now);},
  view(now:number,reduced=false){const age=now-at;
   return {cat,moment,serial,age,line:age>=0&&age<(moment==='pet'?1400:3200)?line:'',...catGesture(cat,moment,age,reduced)};
  }};
}
