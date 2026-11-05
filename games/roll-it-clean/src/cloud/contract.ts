import {parseAccount,type Account,type LocalAccount} from '../core/account';
import {parseProgress,type Progress} from '../core/progress';
import {levels} from '../core/levels';
import {contentVersion,inspectChallengeStore} from '../core/snapshot';
import {parseWholeProgress} from '../core/whole-run';
import {emptyRecruitmentData,parseRecruitmentData} from '../core/recruitment';
import {parseDailyData} from '../core/daily';
import {preparePermanentData} from '../core/permanent-rewards';
import {parseCompanionCat} from '../core/cat-collection';
import {parseSceneDisplay,ownedDecorIds} from '../core/scene-display';
import {featuredPlaceholder} from '../core/content-catalog';

export const CLOUD_SAVE_VERSIONS={generation:1,contentVersion:`main-20:${levels.map(contentVersion).join(',')}`,rulesVersion:'commercial-v1.1-local-a1',progressVersion:3} as const;
export interface PendingReferences {continueRequests:string[];dailyCompletions:string[];recruitmentDraws:string[];permanentClearKeys:string[];recruitmentMainLevels:number[];}
export interface CloudSaveDocument {schemaVersion:1;authority:'development-fixture';account:LocalAccount;revision:number;versions:typeof CLOUD_SAVE_VERSIONS;progress:Progress;pending:PendingReferences;}
export type CloudSaveIssue='not-integrated'|'offline'|'unsupported-version'|'invalid-document'|'account-mismatch'|'conflict'|'rollback'|'revision-reused'|'write-failed'|'busy';
export type CloudReadReply={status:'found';document:unknown}|{status:'missing'}|{status:CloudSaveIssue};
export type CloudWriteReply={status:'saved';document:unknown}|{status:CloudSaveIssue};
export interface CloudSavePort {
 readonly integration:'fake'|'not-integrated';
 read(account:Account):Promise<CloudReadReply>;
 compareAndSwap(account:Account,expectedRevision:number,document:unknown):Promise<CloudWriteReply>;
}
export class CloudSaveError extends Error {constructor(readonly issue:CloudSaveIssue){super(issue);}}
export const clone=<T>(value:T):T=>JSON.parse(JSON.stringify(value));
export const object=(value:unknown):value is Record<string,unknown>=>typeof value==='object'&&value!==null&&!Array.isArray(value);
export function sameValue(a:unknown,b:unknown):boolean {
 if(a===b)return true;
 if(Array.isArray(a)&&Array.isArray(b))return a.length===b.length&&a.every((v,i)=>sameValue(v,b[i]));
 return object(a)&&object(b)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.prototype.hasOwnProperty.call(b,k)&&sameValue(a[k],b[k]));
}
export function validateLocalProgress(value:unknown):Progress {
 try{
  if(!object(value)||value.version!==3||value.loadIssue!==undefined)throw Error('invalid-progress');
  const p=parseProgress(value,undefined,undefined,levels.length);
  if(p.loadIssue||!sameValue(p.continueData,value.continueData))throw Error('invalid-progress');
  const whole=p.wholeProgress===undefined?undefined:parseWholeProgress(p.wholeProgress);
  if(inspectChallengeStore(p.challengeState,levels,p.continueData,[],whole).issue)throw Error('invalid-snapshot');
  const recruitment=p.recruitmentData===undefined?emptyRecruitmentData():parseRecruitmentData(p.recruitmentData);
  const permanent=preparePermanentData(p,recruitment,[]);
  parseCompanionCat(p.companionCat,recruitment.collection.ownedCats);
  parseSceneDisplay(p.sceneDisplayData,ownedDecorIds(permanent));
  if(p.dailyData!==undefined){
   const daily=parseDailyData(p.dailyData);
   if([...daily.pending.map(e=>e.challengeId),...daily.accepted.map(r=>r.event.challengeId),...(daily.active?[daily.active.challengeId]:[])].some(id=>Number(id.slice(10))>p.continueData.challengeSequence))throw Error('invalid-daily-challenge');
   if(daily.active?.snapshot&&inspectChallengeStore({version:1,current:daily.active.snapshot,pending:{}},featuredPlaceholder.stages.map(s=>s.level),p.continueData).issue)throw Error('invalid-featured-snapshot');
  }
  return clone(p);
 }catch{throw new CloudSaveError('invalid-document');}
}
export function pendingReferences(p:Progress):PendingReferences {
 const daily=p.dailyData as ReturnType<typeof parseDailyData>|undefined,recruitment=p.recruitmentData as ReturnType<typeof parseRecruitmentData>|undefined,permanent=p.permanentData as ReturnType<typeof preparePermanentData>|undefined;
 return {continueRequests:Object.values(p.continueData.requests).filter(r=>!r.applied&&['requested','confirmed','granted'].includes(r.phase)).map(r=>r.requestId).sort(),
  dailyCompletions:(daily?.pending??[]).map(e=>e.eventId).sort(),recruitmentDraws:Object.values(recruitment?.draws??{}).filter(r=>r.phase==='prepared').map(r=>r.draw_request_id).sort(),
  permanentClearKeys:[...(permanent?.pendingClearKeys??[])].sort(),recruitmentMainLevels:[...(recruitment?.pendingMainLevels??[])].sort((a,b)=>a-b)};
}
export function documentFromProgress(account:LocalAccount,revision:number,progress:Progress):CloudSaveDocument {
 const p=validateLocalProgress(progress);
 return parseCloudDocument({schemaVersion:1,authority:'development-fixture',account,revision,versions:CLOUD_SAVE_VERSIONS,progress:p,pending:pendingReferences(p)},account);
}
export function parseCloudDocument(value:unknown,expected:Account):CloudSaveDocument {
 if(!object(value)||value.schemaVersion!==1||!sameValue(value.versions,CLOUD_SAVE_VERSIONS))throw new CloudSaveError('unsupported-version');
 let account:Account;
 try{account=parseAccount(value.account);}catch{throw new CloudSaveError('invalid-document');}
 if(!sameValue(account,expected))throw new CloudSaveError('account-mismatch');
 if(account.kind!=='local-development')throw new CloudSaveError('not-integrated');
 if(value.authority!=='development-fixture'||!Number.isSafeInteger(value.revision)||Number(value.revision)<1)throw new CloudSaveError('invalid-document');
 const progress=validateLocalProgress(value.progress),pending=pendingReferences(progress);
 if(!sameValue(value.pending,pending))throw new CloudSaveError('invalid-document');
 return {schemaVersion:1,authority:'development-fixture',account,revision:Number(value.revision),versions:{...CLOUD_SAVE_VERSIONS},progress,pending};
}
export const notIntegratedCloud:CloudSavePort={integration:'not-integrated',async read(){return {status:'not-integrated'};},async compareAndSwap(){return {status:'not-integrated'};}};
