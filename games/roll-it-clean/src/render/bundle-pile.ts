import type {CatId} from '../core/cat-collection';
import {emptyColorCounts,type Level} from '../core/game';
import type {Rect} from './layout';
import type {ArtAssets,CanvasContext} from './types';
import {paperBundle} from './storage-art';

export interface DeliveredBundle {color:number;at:number;hold:number;}
const carry=230,tidy=160;
export const pileRestBeforeClear=220;
export const pileSettledAfter=(hold:number)=>hold+carry+tidy;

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
  const y=paws.y+(floor.y+floor.h/2-paws.y)*blend-6*hop-1.8*bounce;
  c.save();c.translate(x,y);c.rotate(paws.angle*(1-blend)+tilt);
  paperBundle(c,art,parcel.color,{x:-w/2,y:-h/2,w,h});c.restore();
 }
}
