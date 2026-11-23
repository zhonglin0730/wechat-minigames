import {rooftopBoard,rooftopCrafts,type RooftopCraftId} from '../content/rooftop-crafts';
import {replayStorage,type StorageEvent} from './storage-game';

export interface RooftopRun {
 craft:RooftopCraftId;
 step:number;
 challengeId:string;
 events:StorageEvent[];
 elapsedMs:number;
 hint?:string;
}
export interface RooftopData {
 version:1;
 parts:Record<RooftopCraftId,number>;
 selected?:RooftopCraftId;
 run?:RooftopRun;
}
export function parseRooftopData(raw:unknown,sequence:number):RooftopData {
 const empty:RooftopData={version:1,parts:{tent:0,lamp:0}};
 if(!raw||typeof raw!=='object')return empty;
 const data=raw as Partial<RooftopData>;
 if(data.version!==1||!data.parts||!rooftopCrafts.every(({id})=>Number.isInteger(data.parts![id])&&data.parts![id]>=0&&data.parts![id]<=3))return empty;
 const result:RooftopData={...empty,parts:{tent:data.parts.tent,lamp:data.parts.lamp}};
 if(rooftopCrafts.some(({id})=>id===data.selected))result.selected=data.selected;
 const run=data.run;
 if(run&&run.craft===result.selected&&run.step===result.parts[run.craft]&&run.step<3&&
  /^challenge-[1-9]\d*$/.test(run.challengeId)&&Number(run.challengeId.slice(10))<=sequence&&
  Number.isFinite(run.elapsedMs)&&run.elapsedMs>=0&&Array.isArray(run.events)){
  try{replayStorage(rooftopBoard(run.craft,run.step),run.events);result.run=run;}catch{/* 已做成的部件仍可继续使用。 */}
 }
 return result;
}
