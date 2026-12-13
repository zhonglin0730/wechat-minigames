import type {CatId} from '../core/cat-collection';
import {clipPartner,emptyColorCounts,type Level} from '../core/game';
import type {StorageBoard,StorageEvent} from '../core/storage-game';
import type {Rect} from './layout';
import type {ArtAssets,CanvasContext} from './types';
import {paperBundle} from './storage-art';

export interface DeliveredBundle {color:number;at:number;hold:number;streak?:number;}
const carry=230,tidy=160;
export const pileRestBeforeClear=220;
export const pileSettledAfter=(hold:number)=>hold+carry+tidy;

// 爪子先接住重量再弹起。猫和怀里的纸包共用位移，放到桌上的纸包不跟着动。
export function catchLift(age:number,streak=1){
 if(streak<2||age<0||age>=270)return 0;
 const strength=streak===2?1:1.6;
 return strength*(age<80?-2.5*Math.sin(Math.PI*age/80):5*Math.sin(Math.PI*(age-80)/190));
}

// Removed ids are kept in physical rack order, including both ends of a clip.
// Shuffle changes only the colours of paper still on the board.
export function packedColors(level:Level,removed:readonly string[]){
 const colors=new Map(level.ribbons.map(r=>[r.id,r.color]));
 const counts=emptyColorCounts(),packed:number[]=[];
 for(const id of removed){
  const color=colors.get(id)!;
  if(++counts[color]===3){packed.push(color);counts[color]=0;}
 }
 return packed;
}

export type ClearMoment={kind:'streak';colors:number[]}|{kind:'tidy';slots:number}|{kind:'rescue'};

// 只在无辅助结算时算一次。按实际入架顺序处理回形针的两卷，误点断连，续玩不丢前半盘。
export function clearMoment(level:Level,board:StorageBoard,events:readonly StorageEvent[],target:number):ClearMoment|undefined{
 const colors=new Map(level.ribbons.map(r=>[r.id,r.color]));
 const counts=emptyColorCounts(),chain:number[]=[];
 let cursor=0;
 for(const event of events){
  if(event.kind==='blocked'){chain.length=0;continue;}
  if(event.kind!=='take')return;
  const end=cursor+(clipPartner(level,event.id)?2:1);
  while(cursor<end){
   const color=colors.get(board.removed[cursor++])!;
   if(++counts[color]===3){
    counts[color]=0;chain.push(color);
    if(chain.length===3)return {kind:'streak',colors:chain};
   }else chain.length=0;
  }
 }
 if(board.peakSlots===target&&target<7)return {kind:'tidy',slots:target};
 if(board.peakSlots===7)return {kind:'rescue'};
}

export function pileSlot(cat:Rect,index:number):Rect{
 const w=cat.w*.32,h=w*213/283,row=index%4,column=Math.floor(index/4);
 const x=cat.x-w*1.55+column*w*.88;
 const y=cat.y+cat.h-4-h-row*h*.59-column*2;
 return {x,y,w,h};
}

const clamp=(value:number)=>Math.max(0,Math.min(1,value));
const smooth=(value:number)=>{const t=clamp(value);return t*t*(3-2*t);};

export function drawBundlePile(c:CanvasContext,art:ArtAssets,cat:Rect,id:CatId,
 deliveries:readonly DeliveredBundle[],now:number,grip:(age:number)=>{x:number;y:number;angle:number},
 held:{w:number;h:number},reduced:boolean){
 for(const [index,parcel] of deliveries.entries()){
  const floor=pileSlot(cat,index),age=now-parcel.at;
  if(reduced||age>=pileSettledAfter(parcel.hold)){
   paperBundle(c,art,parcel.color,floor);
   continue;
  }
  const t=clamp((age-parcel.hold)/carry),blend=smooth(t);
  const align=smooth((age-parcel.hold-carry)/tidy);
  const hop=Math.sin(Math.PI*t);
  const bounce=Math.sin(Math.PI*clamp((age-parcel.hold-carry)/tidy));
  const paws=grip(Math.min(age,parcel.hold));
  const catchPress=Math.sin(Math.PI*clamp(age/210))*(1-blend);
  const w=held.w+(floor.w-held.w)*blend+catchPress*3;
  const h=held.h+(floor.h-held.h)*blend-catchPress*4;
  const nudge=id==='tabby'?5*blend*(1-align):0;
  const tilt=id==='orange'?-Math.PI/45*blend*(1-align):0;
  const x=paws.x+(floor.x+floor.w/2-paws.x)*blend+nudge;
  const y=paws.y+(floor.y+floor.h/2-paws.y)*blend-6*hop-1.8*bounce-catchLift(age,parcel.streak);
  c.save();c.translate(x,y);c.rotate(paws.angle*(1-blend)+tilt);
  paperBundle(c,art,parcel.color,{x:-w/2,y:-h/2,w,h});c.restore();
 }
}
