import type {CatId} from './types.ts';

export const pieces=['落樱','萤火','星芒'];
export const price=2;
// Eight sets of three brooches, plus the one currently worn by each cat.
export interface Wardrobe { box:number; outfit:number }
export const dressed=(w:Wardrobe|undefined,id:CatId)=>((w?.outfit??0)>>(2*id))&3;
export const collected=(w:Wardrobe|undefined,id:CatId,style:number)=>
  style===0||!!((w?.box??0)&1<<(3*id+style-1));
export function validWardrobe(w:Wardrobe){
  if(!w||!Number.isInteger(w.box)||w.box<1||w.box>0xffffff||
    !Number.isInteger(w.outfit)||w.outfit<0||w.outfit>0xffff)return false;
  for(let i=0;i<8;i++)if(!collected(w,i as CatId,dressed(w,i as CatId)))return false;
  return true;
}
export function fit(w:Wardrobe|undefined,id:CatId,style:number,tickets:number,all:boolean){
  if(!all||!Number.isInteger(style)||style<0||style>3||style===dressed(w,id))return;
  const cost=collected(w,id,style)?0:price;
  if(cost>tickets)return;
  const box=(w?.box??0)|(style?1<<(3*id+style-1):0);
  const outfit=((w?.outfit??0)&~(3<<(id*2)))|style<<(id*2);
  return {wardrobe:{box,outfit},tickets:tickets-cost};
}
