import {completedWindmillQuestion,featuredRecordKey,isDay,isFeaturedTrayQuestion,isWindmillVersion,previousDay,windmillDeal,EXIT_RULE_WINDMILL_VERSION,FIXED_GOAL_WINDMILL_VERSION,type DailyData,type FeaturedQuestion,type FeaturedTrayQuestion} from './daily';
import {featuredTrayLevel} from '../content/featured-tray';
import type {StorageBoard,StorageEvent} from './storage-game';

export type DailyCraftGoal={kind:'firstPack'|'secondPack'|'slots';limit:number};
const dailyCraftGoals:Record<number,DailyCraftGoal>={
 7:{kind:'slots',limit:5},9:{kind:'firstPack',limit:4},12:{kind:'slots',limit:6},11:{kind:'firstPack',limit:5},
 17:{kind:'firstPack',limit:5},16:{kind:'slots',limit:6},8:{kind:'firstPack',limit:7},
 10:{kind:'slots',limit:4},22:{kind:'slots',limit:6},13:{kind:'slots',limit:5},29:{kind:'slots',limit:4},
 27:{kind:'firstPack',limit:6},31:{kind:'slots',limit:5},19:{kind:'firstPack',limit:3},14:{kind:'firstPack',limit:3},48:{kind:'slots',limit:4},
 36:{kind:'firstPack',limit:3},18:{kind:'slots',limit:6},40:{kind:'firstPack',limit:4},23:{kind:'slots',limit:5},54:{kind:'slots',limit:5},15:{kind:'firstPack',limit:4},
 33:{kind:'slots',limit:5},20:{kind:'firstPack',limit:4},45:{kind:'firstPack',limit:6},26:{kind:'firstPack',limit:3},60:{kind:'firstPack',limit:5},42:{kind:'slots',limit:5},
};
const revisedGoals:Partial<Record<number,DailyCraftGoal>>={
 8:{kind:'secondPack',limit:9},13:{kind:'slots',limit:6},29:{kind:'slots',limit:5},
 31:{kind:'slots',limit:6},23:{kind:'slots',limit:6},60:{kind:'firstPack',limit:6},
};
export function dailyCraftGoal(question:FeaturedQuestion){
 if(!isFeaturedTrayQuestion(question)||!isWindmillVersion(question.listVersion))return;
 const deal=windmillDeal(question);
 if(deal)return {kind:deal.kind,limit:deal.limit};
 const id=featuredTrayLevel(question).id;
 if(question.listVersion===FIXED_GOAL_WINDMILL_VERSION){
  if(id===16)return {kind:'firstPack' as const,limit:4};
  if(id===27)return {kind:'firstPack' as const,limit:3};
 }
 return (question.listVersion===FIXED_GOAL_WINDMILL_VERSION||question.listVersion===EXIT_RULE_WINDMILL_VERSION?revisedGoals[id]:undefined)??dailyCraftGoals[id];
}
export function dailyCraftMeasure(goal:DailyCraftGoal,board:StorageBoard){
 if(goal.kind==='slots')return board.peakSlots;
 return goal.kind==='firstPack'?board.firstPackAt:board.secondPackAt;
}
export function completesDailyCraftGoal(goal:DailyCraftGoal,board:StorageBoard,events:readonly StorageEvent[]){
 return (dailyCraftMeasure(goal,board)??Infinity)<=goal.limit&&events.every(event=>event.kind==='take'||event.kind==='blocked');
}

export function windmillWeek(data:DailyData,today:string){
 const days:{day:string;cleared:boolean;achieved:boolean}[]=[];
 for(let day:string|undefined=today;day&&days.length<7;day=previousDay(day)){
  const question=completedWindmillQuestion(data.featuredRecords,day);
  days.unshift({day,cleared:!!question,achieved:!!question&&data.featuredCraftGoals?.[featuredRecordKey(question)]===true});
 }
 return days;
}

export const WINDMILL_LEAVES=3;
interface WindmillLeaf {day:string;color:number;}
export interface WindmillData {version:1;leaves:WindmillLeaf[];placed:boolean;}

function windmillPaper(question:FeaturedTrayQuestion){
 const board=featuredTrayLevel(question);
 return [...new Set(board.ribbons.map(ribbon=>ribbon.color))].sort((a,b)=>a-b);
}

export function parseWindmillData(raw:unknown,records:DailyData['featuredRecords']):WindmillData {
 if(raw===undefined)return {version:1,leaves:[],placed:false};
 const data=raw as Partial<WindmillData>|null;
 if(!data||data.version!==1||!Array.isArray(data.leaves)||data.leaves.length>WINDMILL_LEAVES||typeof data.placed!=='boolean'
  ||data.placed&&data.leaves.length!==WINDMILL_LEAVES
  ||!data.leaves.every((leaf,index)=>{
   if(!leaf||!isDay(leaf.day)||index&&data.leaves![index-1].day>=leaf.day)return false;
   const question=completedWindmillQuestion(records,leaf.day);
   return !!question&&windmillPaper(question).includes(leaf.color);
  }))throw Error('unsupported-windmill-data');
 return {version:1,leaves:data.leaves.map(({day,color})=>({day,color})),placed:data.placed};
}

export function nextWindmillPaper(data:WindmillData,records:DailyData['featuredRecords']){
 if(data.leaves.length===WINDMILL_LEAVES)return;
 const after=data.leaves.at(-1)?.day??'';
 const days=Object.keys(records).map(key=>JSON.parse(key) as [string,string,string]);
 const day=days.filter(([date,version])=>isWindmillVersion(version)&&date>after).map(([date])=>date).sort()[0];
 const question=day&&completedWindmillQuestion(records,day);
 if(question)return {day,colors:windmillPaper(question)};
}
