import type {CatId} from './types.ts';

export const frames=['原木','玉竹','胭脂','星河'];
export const frameGoals=[0,3,18,53];
export const charms=['风铃','纸花','绒球','吊兰','茶盏','月牙'];
export const lanternLevel=120;
export const photoLevels=[84,96,108,120,132,140];

export function goldCount(records:Record<string,{paw?:true}>){
  return Object.values(records).filter(r=>r.paw).length;
}
export type Photos=Partial<Record<number,[CatId,CatId]>>;
export function photoPair(owned:readonly CatId[],photos:Photos|undefined,i:number):CatId[]{
  const saved=photos?.[i];
  if(saved)return saved;
  const [a,b]=[[0,1],[2,3],[4,1],[5,0],[6,2],owned.includes(7)?[7,0]:[6,3]][i] as CatId[];
  return Array.from(new Set([a,b,...owned].filter(c=>owned.includes(c)))).slice(0,2);
}

// 在两只已到家的猫之间换位。第三只到家后，保留另一侧，依次试拍。
export function switchCat(owned:readonly CatId[],pair:CatId[],side:number):[CatId,CatId]{
  if(owned.length===2)return [pair[1],pair[0]];
  const other=pair[1-side],choices=owned.filter(c=>c!==other);
  const id=choices[(choices.indexOf(pair[side])+1)%choices.length];
  return side===0?[id,other]:[other,id];
}
