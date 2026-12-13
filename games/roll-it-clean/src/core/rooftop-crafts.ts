import {rooftopBoard,rooftopCrafts,type RooftopCraftId} from '../content/rooftop-crafts';
import {replayStorage,storageStep,type StorageEvent} from './storage-game';

export interface RooftopRun {
 craft:RooftopCraftId;
 step:number;
 challengeId:string;
 events:StorageEvent[];
 liftFromEvent?:number;
 colorVersion?:2;
 elapsedMs:number;
 hint?:string;
}
export interface RooftopData {
 version:1;
 parts:Record<RooftopCraftId,number>;
 selected?:RooftopCraftId;
 run?:RooftopRun;
}
export function rooftopRunBoard(run:RooftopRun){return rooftopBoard(run.craft,run.step,run.colorVersion??1);}

export function replayRooftopRun(run:RooftopRun){
 if(run.colorVersion!==undefined&&run.colorVersion!==2)throw Error('invalid-rooftop-colors');
 const level=rooftopRunBoard(run);
 const {events,liftFromEvent=run.colorVersion===2?0:events.length}=run;
 if(!Number.isInteger(liftFromEvent)||liftFromEvent<0||liftFromEvent>events.length||run.colorVersion===2&&liftFromEvent!==0)throw Error('invalid-rooftop-rule-boundary');
 if(liftFromEvent===0)return replayStorage(level,events);
 // 旧挡路事件、撤回与打乱按当时的盘面重建，续玩的操作使用当前卷纸规则。
 const previous={...level,liftAfterRoll:undefined};
 let board=replayStorage(previous,events.slice(0,liftFromEvent));
 if(board.shuffledLevel)board={...board,shuffledLevel:{...board.shuffledLevel,liftAfterRoll:true}};
 return events.slice(liftFromEvent).reduce((state,event)=>storageStep(level,state,event),board);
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
  try{
   replayRooftopRun(run);
   result.run=run.colorVersion===2?run:{...run,liftFromEvent:run.liftFromEvent??run.events.length};
  }catch{/* 已做成的部件仍可继续使用。 */}
 }
 return result;
}
