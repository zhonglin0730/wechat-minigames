import { blockers,available,type Level } from './game';
import { mistakeLimit } from './mistakes';
import {wholeRuleLevel,type WholeLevel} from './content';
import type { WholeEvent,WholeCheckpoint,WholeProgress } from './whole-run';
import type { ContinueData,ContinueRequest,FailureResolution } from './continue-ledger';
export interface ChallengeSnapshot {
 version:1|2;challengeId:string;levelId:number;contentVersion:string;rulesVersion:1|string;stageIndex:number;whole?:WholeCheckpoint;
 status:'playing'|'failed'|'pendingContinue'|'transition'|'completed';remaining:string[];opportunities:number|null;totalErrors:number;
 score:number;combo:number;maxCombo:number;hint:{used:boolean;target?:string};continue:{used:boolean;target?:string};
 failureResolution:FailureResolution|null;pendingReward:ContinueRequest|null;
}
export interface SnapshotDefinition {definition:WholeLevel;recordKey:string;levelId:number;}
export interface ChallengeStore {version:1;current:ChallengeSnapshot|null;pending:Record<string,ChallengeSnapshot>;}
export type SnapshotIssue='unsupported-save'|'unsupported-snapshot'|'invalid-snapshot'|'read-failed'|'write-failed';
export const emptyChallengeStore=():ChallengeStore=>({version:1,current:null,pending:{}});
/** 身份覆盖当前真实单幕坐标；不改旧关ID或最佳分，也不把多幕简报当作运行配置。 */
export function contentVersion(level:Level){let hash=2166136261;for(const c of JSON.stringify(level.ribbons))hash=Math.imul(hash^c.charCodeAt(0),16777619);return `single-v1:${(hash>>>0).toString(16)}`;}
export function snapshotReward(id:string,data:ContinueData){const f=data.failures[id],r=data.requests[f?.redemptionRequestId??f?.pendingRequestId??''];return r&&(!r.applied&&['requested','confirmed','granted'].includes(r.phase))?r:null;}
export function withResolution(s:ChallengeSnapshot,data:ContinueData):ChallengeSnapshot {
 const pendingReward=snapshotReward(s.challengeId,data);
 return {...s,failureResolution:data.failures[s.challengeId]??null,pendingReward,status:s.opportunities===0?(pendingReward?'pendingContinue':'failed'):s.whole?.phase??'playing'};
}
const obj=(v:unknown):v is Record<string,unknown>=>typeof v==='object'&&v!==null&&!Array.isArray(v);
const count=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
function validOpportunities(value:unknown,errors:number,used:boolean,limit:number|null){return limit===null?value===null&&!used:count(value)&&value===(used?5:limit)-errors&&value<=(used?2:limit)&&(!used||errors>=3);}
// 两个合同字段都是平面对象；按字段比较，不能把JSON键顺序当成权益变化。
const same=(a:unknown,b:unknown)=>a===b||obj(a)&&obj(b)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>a[k]===b[k]);
/** 已提交事件是恢复凭证；载入只核对，不再次发事件或调用完成处理。 */
function inspectWhole(raw:Record<string,unknown>,whole:WholeLevel,key:string,n:number,progress?:WholeProgress):SnapshotIssue|undefined {
 const limit=mistakeLimit(wholeRuleLevel(whole));
 const w=raw.whole as Record<string,unknown>,index=Number(raw.stageIndex),remaining=raw.remaining as string[];
 if(!['playing','transition','completed'].includes(String(w.phase))||!Array.isArray(w.events)||!count(w.delta)||typeof w.firstComplete!=='boolean')return 'invalid-snapshot';
 const end=w.phase==='completed',transition=w.phase==='transition',stages=index+(transition||end?1:0);
 if(!end&&(w.delta!==0||w.firstComplete)||Number(w.delta)>Number(raw.score))return 'invalid-snapshot';
 if(remaining.length===0?(w.phase==='playing'):w.phase!=='playing')return 'invalid-snapshot';
 if(transition&&index===whole.stages.length-1||end&&index!==whole.stages.length-1||w.phase!=='playing'&&raw.opportunities===0||w.events.length!==stages+(end?1:0))return 'invalid-snapshot';
 let moves=0,previousScore=0,previousErrors=0;
 for(let i=0;i<w.events.length;i++){
  const e=w.events[i];if(!obj(e))return 'invalid-snapshot';
  const stageIndex=Math.min(i,whole.stages.length-1);if(i<stages)moves+=whole.stages[i].level.ribbons.length;
  if(e.type!==(i<stages?'stage_completed':'level_completed')||e.challengeId!==raw.challengeId||e.levelId!==whole.id||e.recordKey!==key||e.stageIndex!==stageIndex||e.stageId!==whole.stages[stageIndex].stageId||!count(e.score)||!count(e.combo)||!count(e.maxCombo)||!count(e.errors)||typeof e.continueUsed!=='boolean'||!validOpportunities(e.opportunities,e.errors,e.continueUsed,limit)||e.opportunities===0||e.score%100||e.score<100*moves||e.score<50*e.maxCombo*(e.maxCombo+1)||e.maxCombo>Number(raw.maxCombo)||e.continueUsed&&!(raw.continue as {used:boolean}).used||e.combo>e.maxCombo||e.maxCombo>moves||e.score<previousScore||e.score>50*moves*(moves+1)||e.errors<previousErrors||e.errors>Number(raw.totalErrors)||e.score>Number(raw.score))return 'invalid-snapshot';
  previousScore=e.score;previousErrors=e.errors;
 }
 const last=(w.events as WholeEvent[])[w.events.length-1];
 if(w.phase!=='playing'&&(previousScore!==raw.score||last.combo!==raw.combo||last.maxCombo!==raw.maxCombo||last.errors!==raw.totalErrors||last.opportunities!==raw.opportunities||last.continueUsed!==(raw.continue as {used:boolean}).used))return 'invalid-snapshot';
 if(end&&(!progress?.completed.includes(key)||(progress.bests[key]??-1)<Number(raw.score)||last.firstComplete!==w.firstComplete||last.delta!==w.delta))return 'invalid-snapshot';
 if(Number(raw.maxCombo)>n)return 'invalid-snapshot';
}
export function inspectChallengeStore(value:unknown,levels:readonly Level[],data:ContinueData,wholes:readonly SnapshotDefinition[]=[],wholeProgress?:WholeProgress):{store:ChallengeStore;issue?:SnapshotIssue}{
 const empty=emptyChallengeStore();if(value===undefined)return {store:empty};
 if(!obj(value))return {store:empty,issue:'invalid-snapshot'};
 if(value.version!==1)return {store:empty,issue:'unsupported-snapshot'};
 if(!obj(value.pending)||value.current!==null&&!obj(value.current))return {store:empty,issue:'invalid-snapshot'};
 function inspect(raw:unknown):SnapshotIssue|undefined {
  if(!obj(raw))return 'invalid-snapshot';
  const w=raw.whole,definition=raw.version===2&&obj(w)?wholes.find(d=>d.recordKey===w.recordKey):undefined;
  const whole=definition?.definition,stage=whole&&count(raw.stageIndex)?whole.stages[raw.stageIndex]:undefined;
  const level=whole?stage?.level:levels.find(l=>l.id===raw.levelId);
  if(raw.version===2?(!whole||!stage||raw.levelId!==definition!.levelId||raw.contentVersion!==whole.contentVersion||raw.rulesVersion!==whole.rulesVersion||!obj(w)||w.stageId!==stage.stageId):raw.version!==1||raw.rulesVersion!==1||raw.stageIndex!==0||raw.whole!==undefined||!level||raw.contentVersion!==contentVersion(level))return 'unsupported-snapshot';
  if(!level)return 'invalid-snapshot';
  if(typeof raw.challengeId!=='string'||!/^challenge-[1-9]\d*$/.test(raw.challengeId)||Number(raw.challengeId.slice(10))>data.challengeSequence||!Array.isArray(raw.remaining)||(!whole&&!raw.remaining.length)||raw.remaining.some(id=>typeof id!=='string'||!level.ribbons.some(r=>r.id===id))||new Set(raw.remaining).size!==raw.remaining.length)return 'invalid-snapshot';
  if(!count(raw.totalErrors)||!count(raw.score)||!count(raw.combo)||!count(raw.maxCombo)||!obj(raw.hint)||typeof raw.hint.used!=='boolean'||!obj(raw.continue)||typeof raw.continue.used!=='boolean')return 'invalid-snapshot';
  const remaining=new Set(raw.remaining),removed=new Set(level.ribbons.filter(r=>!remaining.has(r.id)).map(r=>r.id)),n=removed.size+(whole?whole.stages.slice(0,Number(raw.stageIndex)).reduce((n,s)=>n+s.level.ribbons.length,0):0),limit=mistakeLimit(whole?wholeRuleLevel(whole):level.id);
  if(raw.score%100||raw.score<100*n||raw.score>50*n*(n+1)||raw.combo>raw.maxCombo||raw.maxCombo>n||raw.score<50*raw.maxCombo*(raw.maxCombo+1))return 'invalid-snapshot';
  // 固定依赖图中，removed对前置依赖闭合，就存在一个合法移除前缀；不靠随机回放验证。
  if(level.ribbons.some(r=>removed.has(r.id)&&blockers(level,r.id,new Set()).some(b=>!removed.has(b.id))))return 'invalid-snapshot';
  if(!validOpportunities(raw.opportunities,raw.totalErrors,raw.continue.used,limit)||limit===null&&!whole&&raw.status!=='playing')return 'invalid-snapshot';
  if(whole){
   const issue=inspectWhole(raw,whole,definition!.recordKey,n,wholeProgress);if(issue)return issue;
  }
  const choices=available(level,removed).map(r=>r.id);
  for(const h of [raw.hint,raw.continue])if(h.target!==undefined&&(typeof h.target!=='string'||!h.used||!choices.includes(h.target)))return 'invalid-snapshot';
  const s=raw as unknown as ChallengeSnapshot,expected=withResolution(s,data);
  if(!same(raw.failureResolution,expected.failureResolution)||!same(raw.pendingReward,expected.pendingReward)||raw.status!==expected.status||raw.opportunities===0&&(raw.combo!==0||!raw.failureResolution))return 'invalid-snapshot';
  const receipt=data.requests[data.failures[s.challengeId]?.redemptionRequestId??''];
  if(raw.continue.used!==!!receipt?.applied)return 'invalid-snapshot';
 }
 for(const [id,s] of Object.entries(value.pending)){const issue=inspect(s);if(issue)return {store:empty,issue};if(!obj(s)||s.challengeId!==id||!s.pendingReward)return {store:empty,issue:'invalid-snapshot'};}
 if(value.current!==null){const issue=inspect(value.current);if(issue)return {store:empty,issue};const current=value.current as unknown as ChallengeSnapshot,original=value.pending[current.challengeId] as ChallengeSnapshot|undefined;if(current.pendingReward&&original&&(current.levelId!==original.levelId||current.stageIndex!==original.stageIndex||current.whole?.recordKey!==original.whole?.recordKey))return {store:empty,issue:'invalid-snapshot'};}
 return {store:JSON.parse(JSON.stringify(value)) as ChallengeStore};
}
