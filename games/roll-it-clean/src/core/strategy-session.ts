import type {Level} from './game';
import {emptyStorageBoard,replayStorage,storageClear,storageStep,type Capacity,type StorageBoard,type StorageEvent} from './storage-game';

export interface StrategyDefinition {id:number;stages:Level[];}
export interface StrategyRun {cycle:number;level:number;initialCapacity:Capacity;stages:StorageEvent[][];hints:(string|null)[];}
export interface StrategySave {version:1;content:string;revision:number;sequence:number;current:StrategyRun|null;bests:Record<number,number>;expandedLevels:number[];}
export const STRATEGY_SAVE_KEY='roll-it-clean:strategy:v1';
export function strategyIdentity(levels:StrategyDefinition[]){let n=2166136261;for(const c of JSON.stringify(levels))n=Math.imul(n^c.charCodeAt(0),16777619);return `storage-7-dual-undo-unpacked-v1:${(n>>>0).toString(16)}`;}
export function strategyBoards(run:StrategyRun,levels:StrategyDefinition[]){
 const definition=levels.find(l=>l.id===run.level)!;let capacity=run.initialCapacity;
 return run.stages.map((events,i)=>{const state=replayStorage(definition.stages[i],events,capacity);capacity=state.capacity;return state;});
}
export function parseStrategySave(raw:unknown,levels:StrategyDefinition[]):StrategySave {
 const content=strategyIdentity(levels);
 if(raw===undefined||raw==='')return {version:1,content,revision:0,sequence:0,current:null,bests:{},expandedLevels:[]};
 const s=typeof raw==='string'?JSON.parse(raw):raw;
 if(!s||s.version!==1||s.content!==content||!Number.isSafeInteger(s.revision)||s.revision<0||!Number.isSafeInteger(s.sequence)||s.sequence<0||!s.bests||typeof s.bests!=='object'||Array.isArray(s.bests)||!Array.isArray(s.expandedLevels)||new Set(s.expandedLevels).size!==s.expandedLevels.length||s.expandedLevels.some((id:number)=>!levels.some(l=>l.id===id)))throw Error('unsupported-strategy-save');
 for(const [id,score] of Object.entries(s.bests))if(!levels.some(l=>l.id===Number(id))||!Number.isSafeInteger(score)||Number(score)<0)throw Error('invalid-strategy-best');
 if(s.current!==null){const r=s.current as StrategyRun,d=levels.find(l=>l.id===r.level);
  if(!d||!Number.isSafeInteger(r.cycle)||r.cycle<1||r.cycle>s.sequence||![7,8].includes(r.initialCapacity)||!Array.isArray(r.stages)||r.stages.length<1||r.stages.length>d.stages.length||!Array.isArray(r.hints)||r.hints.length!==r.stages.length)throw Error('invalid-strategy-run');
  r.stages.forEach((events,i)=>{if(!Array.isArray(events)||events.length>20000||events.some(e=>!e||!['take','blocked','undo','expand'].includes(e.kind)||(['take','blocked'].includes(e.kind)&&typeof (e as {id:string}).id!=='string')))throw Error('invalid-strategy-events');
   if(r.hints[i]!==null&&!d.stages[i].ribbons.some(p=>p.id===r.hints[i]))throw Error('invalid-strategy-hint');});
  const boards=strategyBoards(r,levels);boards.slice(0,-1).forEach((b,i)=>{if(!storageClear(d.stages[i],b))throw Error('incomplete-previous-stage');});
  const last=boards[boards.length-1],complete=boards.length===d.stages.length&&storageClear(d.stages[d.stages.length-1],last);
  if(s.expandedLevels.includes(r.level)!==(!complete&&last.capacity===8))throw Error('invalid-expansion-cycle');
 }
 return JSON.parse(JSON.stringify(s));
}
/** 独立试玩档；保存成功后替换状态，失败保留原现场与原权益请求。 */
export function createStrategySession(levels:StrategyDefinition[],initial:StrategySave,save:(s:StrategySave)=>boolean){
 let data=initial,saved=true;
 function commit(next:StrategySave){next={...next,revision:data.revision+1};if(!save(next)){saved=false;return false;}data=next;saved=true;return true;}
 let cached:ReturnType<typeof compute>|undefined,cachedRevision=-1;
 function view(){if(cachedRevision!==data.revision){cached=compute();cachedRevision=data.revision;}return {...cached!,saved};}
 function compute(){const run=data.current,definition=run?levels.find(l=>l.id===run.level)!:undefined,boards=run?strategyBoards(run,levels):[];
  const stageIndex=boards.length-1,board=boards[stageIndex]??emptyStorageBoard(),stageClear=!!definition&&storageClear(definition.stages[stageIndex],board),complete=stageClear&&boards.length===definition!.stages.length;
  return {data,run,definition,stageIndex,board,boards,stageClear,complete,saved,totalScore:boards.reduce((n,b)=>n+b.score,0)};
 }
 function event(event:StorageEvent,expectedRevision=data.revision){
  if(expectedRevision!==data.revision||!data.current)return false;
  const v=view(),run=data.current;let nextBoard:StorageBoard;
  try{nextBoard=storageStep(v.definition!.stages[v.stageIndex],v.board,event);}catch{return false;}
  const stages=run.stages.map((events,i)=>i===v.stageIndex?[...events,event]:events),next={...data,current:{...run,stages}};
  if(event.kind==='expand')next.expandedLevels=[...data.expandedLevels,run.level];
  if(storageClear(v.definition!.stages[v.stageIndex],nextBoard)&&stages.length===v.definition!.stages.length){const score=v.totalScore-v.board.score+nextBoard.score;next.bests={...data.bests,[run.level]:Math.max(data.bests[run.level]??0,score)};next.expandedLevels=data.expandedLevels.filter(id=>id!==run.level);}
  return commit(next);
 }
 return {view,event,
  start(level:number){if(!levels.some(l=>l.id===level))return false;
   return commit({...data,sequence:data.sequence+1,current:{cycle:data.sequence+1,level,initialCapacity:data.expandedLevels.includes(level)?8:7,stages:[[]],hints:[null]}});},
  restart(){const v=view();if(!v.run||v.complete)return false;
   // 只重玩当前幕；已完成幕和本关容量保留。继承扩格只是规则恢复，不是再次发广告权益。
   const prior=v.run.stages.slice(0,-1),inherited=v.stageIndex>0?v.boards[v.stageIndex-1].capacity:v.board.capacity;
   const events:StorageEvent[]=inherited===7&&v.board.capacity===8?[{kind:'expand'}]:[];
   return commit({...data,current:{...v.run,initialCapacity:v.stageIndex===0?v.board.capacity:v.run.initialCapacity,stages:[...prior,events],hints:v.run.hints.map((h,i)=>i===v.stageIndex?null:h)}});},
  advance(){const v=view();if(!v.stageClear||v.complete||!v.run)return false;return commit({...data,current:{...v.run,stages:[...v.run.stages,[]],hints:[...v.run.hints,null]}});},
  hint(id:string){const v=view();if(!v.run||v.run.hints.some(h=>h!==null))return false;return commit({...data,current:{...v.run,hints:v.run.hints.map((h,i)=>i===v.stageIndex?id:h)}});},
 };
}
