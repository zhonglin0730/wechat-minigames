import type {CatId} from './cat-collection';
import type {RecruitmentData} from './recruitment';

export const longlineCatGoals={featuredDays:14,packed:300,placedDecor:3,lastSlotSaves:5,pets:50} as const;
export interface LonglineCats {
 version:1;
 packed:number;
 lastSlotSaves:number;
 pets:number;
}
const counters=['packed','lastSlotSaves','pets'] as const;
type LonglineAction='pack'|'last-slot-save'|'pet';

export function parseLonglineCats(value:unknown):LonglineCats{
 if(value===undefined)return {version:1,packed:0,lastSlotSaves:0,pets:0};
 const row=value as Partial<LonglineCats>|null;
 if(!row||typeof row!=='object'||Array.isArray(row)||row.version!==1||
   counters.some(key=>typeof row[key]!=='number'||!Number.isSafeInteger(row[key])||row[key]!<0||row[key]!>longlineCatGoals[key])||
   row.lastSlotSaves!>row.packed!)throw Error('invalid-longline-cats');
 return {version:1,packed:row.packed!,lastSlotSaves:row.lastSlotSaves!,pets:row.pets!};
}

/** 末格救回本身就是一次打包，走一次计数入口。 */
export function recordLonglineAction(data:LonglineCats,action:LonglineAction):LonglineCats{
 const packed=action==='pet'?data.packed:Math.min(data.packed+1,longlineCatGoals.packed);
 const lastSlotSaves=action==='last-slot-save'?Math.min(data.lastSlotSaves+1,longlineCatGoals.lastSlotSaves):data.lastSlotSaves;
 const pets=action==='pet'?Math.min(data.pets+1,longlineCatGoals.pets):data.pets;
 return packed===data.packed&&lastSlotSaves===data.lastSlotSaves&&pets===data.pets?data:{...data,packed,lastSlotSaves,pets};
}

export function settleLonglineCats(recruitment:RecruitmentData,counters:LonglineCats,featuredDayCount:number,placedDecorCount:number):RecruitmentData{
 if(Object.values(recruitment.draws).some(draw=>draw.phase==='prepared'))return recruitment;
 const goals=longlineCatGoals,owned=recruitment.collection.ownedCats;
 const earned:CatId[]=[];
 if(featuredDayCount>=goals.featuredDays&&!owned.includes('siamese'))earned.push('siamese');
 if(counters.packed>=goals.packed&&placedDecorCount>=goals.placedDecor&&
   (counters.lastSlotSaves>=goals.lastSlotSaves||counters.pets>=goals.pets)&&!owned.includes('ragdoll'))earned.push('ragdoll');
 if(!earned.length)return recruitment;
 return {...recruitment,collection:{...recruitment.collection,ownedCats:[...owned,...earned]}};
}
