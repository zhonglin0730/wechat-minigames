import { recordAddress,type WholeLevel } from './content';
export const STAGE_TRANSITION_MS=240;
export interface WholeCheckpoint {recordKey:string;stageId:string;phase:'playing'|'transition'|'completed';events:WholeEvent[];delta:number;firstComplete:boolean;}
export interface WholeProgress {version:1;bests:Record<string,number>;completed:string[];unlockedLevel:number;}
export interface StageResult {score:number;combo:number;maxCombo:number;errors:number;opportunities:number|null;continueUsed:boolean;}
export interface WholeEvent extends StageResult {type:'stage_completed'|'level_completed';challengeId:string;levelId:string;recordKey:string;stageIndex:number;stageId:string;firstComplete?:boolean;delta?:number;}
export const emptyWholeProgress=():WholeProgress=>({version:1,bests:{},completed:[],unlockedLevel:1});
export function parseWholeProgress(value:unknown):WholeProgress {
 if(value===undefined||value===null||typeof value==='object'&&!Array.isArray(value)&&!Object.keys(value).length)return emptyWholeProgress();
 if(typeof value!=='object'||Array.isArray(value)||value===null)throw Error('invalid-whole-progress');
 const row=value as Record<string,unknown>;
 if(row.version!==1)throw Error('unsupported-whole-progress');
 if(!row.bests||typeof row.bests!=='object'||Array.isArray(row.bests)||!Object.entries(row.bests).every(([k,n])=>k.length>0&&typeof n==='number'&&Number.isSafeInteger(n)&&n>=0)||!Array.isArray(row.completed)||!row.completed.every(k=>typeof k==='string')||new Set(row.completed).size!==row.completed.length||!Number.isSafeInteger(row.unlockedLevel)||Number(row.unlockedLevel)<1)throw Error('invalid-whole-progress');
 return {version:1,bests:{...row.bests as Record<string,number>},completed:[...row.completed as string[]],unlockedLevel:Number(row.unlockedLevel)};
}
/** 接收真实单幕清空信号；不持有盘面，不创建第二套移除或计分规则。 */
export function createWholeRun(definition:WholeLevel,index:number,count:number,initial:WholeProgress,save:(p:WholeProgress)=>boolean){
 const address=recordAddress(definition);let progress=initial,stageIndex=0,phase:'playing'|'transition'|'completed'='playing',challengeId='',events:WholeEvent[]=[],dirty=false,saved=true,delta=0,firstComplete=false;
 function flush(){if(!dirty)return saved;try{saved=save(progress);}catch{saved=false;}if(saved)dirty=false;return saved;}
 return {
  start(id:string){challengeId=id;stageIndex=0;phase='playing';events=[];delta=0;firstComplete=false;},
  restore(id:string,index:number,s:WholeCheckpoint){challengeId=id;stageIndex=index;phase=s.phase;events=[...s.events];delta=s.delta;firstComplete=s.firstComplete;dirty=false;saved=true;},
  completeStage(id:string,stage:number,result:StageResult){
   if(!challengeId||id!==challengeId||phase!=='playing'||stage!==stageIndex||result.opportunities===0)return false;
   const last=stage===definition.stages.length-1;
   // 先关闭本幕，再登记事件/提交，重入或迟到的同一回调不能重复完成。
   phase=last?'completed':'transition';
   const event={...result,challengeId,levelId:definition.id,recordKey:address.key,stageIndex:stage,stageId:definition.stages[stage].stageId};
   events.push({...event,type:'stage_completed'});
   if(last){
    delta=Math.max(0,result.score-(progress.bests[address.key]??0));firstComplete=!progress.completed.includes(address.key);
    progress={version:1,bests:{...progress.bests,[address.key]:Math.max(result.score,progress.bests[address.key]??0)},completed:firstComplete?[...progress.completed,address.key]:progress.completed,unlockedLevel:Math.max(progress.unlockedLevel,Math.min(count,index+2))};
    events.push({...event,type:'level_completed',firstComplete,delta});dirty=true;flush();
   }
   return true;
  },
  advance(){if(phase!=='transition')return false;stageIndex++;phase='playing';return true;},
  flush,
  state:()=>({address,progress,stageIndex,stageCount:definition.stages.length,phase,challengeId,events:[...events],dirty,saved,delta,firstComplete,total:Object.values(progress.bests).reduce((a,b)=>a+b,0)}),
 };
}
