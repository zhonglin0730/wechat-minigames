import { blockers,available,type Level } from './game';
import { mistakeLimit } from './mistakes';
import type { ContinueData,ContinueRequest,FailureResolution } from './continue-ledger';
export interface ChallengeSnapshot {
 version:1;challengeId:string;levelId:number;contentVersion:string;rulesVersion:1;stageIndex:0;
 status:'playing'|'failed'|'pendingContinue';remaining:string[];opportunities:number|null;totalErrors:number;
 score:number;combo:number;maxCombo:number;hint:{used:boolean;target?:string};continue:{used:boolean;target?:string};
 failureResolution:FailureResolution|null;pendingReward:ContinueRequest|null;
}
export interface ChallengeStore {version:1;current:ChallengeSnapshot|null;pending:Record<string,ChallengeSnapshot>;}
export type SnapshotIssue='unsupported-save'|'unsupported-snapshot'|'invalid-snapshot'|'read-failed'|'write-failed';
export const emptyChallengeStore=():ChallengeStore=>({version:1,current:null,pending:{}});
/** 身份覆盖当前真实单幕坐标；不改旧关ID或最佳分，也不把多幕简报当作运行配置。 */
export function contentVersion(level:Level){let hash=2166136261;for(const c of JSON.stringify(level.ribbons))hash=Math.imul(hash^c.charCodeAt(0),16777619);return `single-v1:${(hash>>>0).toString(16)}`;}
export function snapshotReward(id:string,data:ContinueData){const f=data.failures[id],r=data.requests[f?.redemptionRequestId??f?.pendingRequestId??''];return r&&(!r.applied&&['requested','confirmed','granted'].includes(r.phase))?r:null;}
export function withResolution(s:ChallengeSnapshot,data:ContinueData):ChallengeSnapshot {
 const pendingReward=snapshotReward(s.challengeId,data);
 return {...s,failureResolution:data.failures[s.challengeId]??null,pendingReward,status:s.opportunities===0?(pendingReward?'pendingContinue':'failed'):'playing'};
}
const obj=(v:unknown):v is Record<string,unknown>=>typeof v==='object'&&v!==null&&!Array.isArray(v);
const count=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
// 两个合同字段都是平面对象；按字段比较，不能把JSON键顺序当成权益变化。
const same=(a:unknown,b:unknown)=>a===b||obj(a)&&obj(b)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>a[k]===b[k]);
export function inspectChallengeStore(value:unknown,levels:readonly Level[],data:ContinueData):{store:ChallengeStore;issue?:SnapshotIssue}{
 const empty=emptyChallengeStore();if(value===undefined)return {store:empty};
 if(!obj(value))return {store:empty,issue:'invalid-snapshot'};
 if(value.version!==1)return {store:empty,issue:'unsupported-snapshot'};
 if(!obj(value.pending)||value.current!==null&&!obj(value.current))return {store:empty,issue:'invalid-snapshot'};
 function inspect(raw:unknown):SnapshotIssue|undefined {
  if(!obj(raw))return 'invalid-snapshot';
  const level=levels.find(l=>l.id===raw.levelId);
  if(raw.version!==1||raw.rulesVersion!==1||raw.stageIndex!==0||!level||raw.contentVersion!==contentVersion(level))return 'unsupported-snapshot';
  if(typeof raw.challengeId!=='string'||!/^challenge-[1-9]\d*$/.test(raw.challengeId)||Number(raw.challengeId.slice(10))>data.challengeSequence||!Array.isArray(raw.remaining)||!raw.remaining.length||raw.remaining.some(id=>typeof id!=='string'||!level.ribbons.some(r=>r.id===id))||new Set(raw.remaining).size!==raw.remaining.length)return 'invalid-snapshot';
  if(!count(raw.totalErrors)||!count(raw.score)||!count(raw.combo)||!count(raw.maxCombo)||!obj(raw.hint)||typeof raw.hint.used!=='boolean'||!obj(raw.continue)||typeof raw.continue.used!=='boolean')return 'invalid-snapshot';
  const remaining=new Set(raw.remaining),removed=new Set(level.ribbons.filter(r=>!remaining.has(r.id)).map(r=>r.id)),n=removed.size,limit=mistakeLimit(level.id);
  if(raw.score%100||raw.score<100*n||raw.score>50*n*(n+1)||raw.combo>raw.maxCombo||raw.maxCombo>n||raw.score<50*raw.maxCombo*(raw.maxCombo+1))return 'invalid-snapshot';
  // 固定依赖图中，removed对前置依赖闭合，就存在一个合法移除前缀；不靠随机回放验证。
  if(level.ribbons.some(r=>removed.has(r.id)&&blockers(level,r.id,new Set()).some(b=>!removed.has(b.id))))return 'invalid-snapshot';
  if(limit===null?(raw.opportunities!==null||raw.continue.used||raw.status!=='playing'):raw.opportunities!==(raw.continue.used?5:3)-raw.totalErrors||!count(raw.opportunities)||raw.opportunities>(raw.continue.used?2:3)||raw.continue.used&&raw.totalErrors<3)return 'invalid-snapshot';
  const choices=available(level,removed).map(r=>r.id);
  for(const h of [raw.hint,raw.continue])if(h.target!==undefined&&(typeof h.target!=='string'||!h.used||!choices.includes(h.target)))return 'invalid-snapshot';
  const s=raw as unknown as ChallengeSnapshot,expected=withResolution(s,data);
  if(!same(raw.failureResolution,expected.failureResolution)||!same(raw.pendingReward,expected.pendingReward)||raw.status!==expected.status||raw.opportunities===0&&(raw.combo!==0||!raw.failureResolution))return 'invalid-snapshot';
  const receipt=data.requests[data.failures[s.challengeId]?.redemptionRequestId??''];
  if(raw.continue.used!==!!receipt?.applied)return 'invalid-snapshot';
 }
 for(const [id,s] of Object.entries(value.pending)){const issue=inspect(s);if(issue)return {store:empty,issue};if(!obj(s)||s.challengeId!==id||!s.pendingReward)return {store:empty,issue:'invalid-snapshot'};}
 if(value.current!==null){const issue=inspect(value.current);if(issue)return {store:empty,issue};}
 return {store:JSON.parse(JSON.stringify(value)) as ChallengeStore};
}
