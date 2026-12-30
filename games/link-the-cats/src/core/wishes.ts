export const gifts=['红格围巾','暖绒睡篮','小鱼逗猫棒','彩羽毽子','风车小花','星星纸船'];
export const costs=[8,12,15,16,20,24];

export interface Wishes {
  target?:number;
  tracks:number[][];
  worn?:boolean;
  rescued?:number;
  played?:string;
}
export function newWishes():Wishes{return {tracks:gifts.map(()=>[])};}
export function fulfilled(w:Wishes,i:number){return w.tracks[i].length===costs[i];}

// A level contributes once across the whole list, even when switching wishes.
export function earnWish(w:Wishes,n:number){
  const i=w.target;
  if(i===undefined||w.tracks.some(row=>row.includes(n)))return;
  w.tracks[i].push(n);
  if(fulfilled(w,i)){
    delete w.target;
    if(i===0)w.worn=true;
  }
  return i;
}
