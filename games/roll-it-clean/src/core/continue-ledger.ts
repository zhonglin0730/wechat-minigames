import type { RewardedResult } from './continue';
export const TEACHING_MIGRATION_ID='commercial-v1.1-teaching-continue-v1';
export type ContinueSource='tutorial'|'emergency'|'video';
export type UnavailableReason='no-fill'|'technical'|'frequency';
export type VideoAvailability='available'|UnavailableReason;
export interface ContinueToken {requestId:string;challengeId:string;}
export interface ContinueResponse extends ContinueToken {result:RewardedResult|'unknown';reason?:UnavailableReason;}
export interface ContinueRequest extends ContinueToken {key:string;source:ContinueSource;phase:'requested'|'confirmed'|'granted'|'dismissed'|'unavailable'|'superseded';applied:boolean;reason?:UnavailableReason;grantedDay?:string;}
export interface FailureResolution {branch:ContinueSource;cancelledVideo:boolean;pendingRequestId?:string;redemptionRequestId?:string;emergencyReason?:UnavailableReason;}
export interface TeachingMigration {id:typeof TEACHING_MIGRATION_ID;evidence:'granted-request'|'claimed'|'legacy-flag-only'|'no-claim-evidence';restored:boolean;}
export interface ContinueData {version:1;migrationIds:string[];tutorial:{eligible:boolean;claimed:boolean};challengeSequence:number;requestSequence:number;failures:Record<string,FailureResolution>;requests:Record<string,ContinueRequest>;emergencyDays:Record<string,string>;teachingMigration?:TeachingMigration;}
const clone=<T>(value:T):T=>JSON.parse(JSON.stringify(value));
const object=(value:unknown):Record<string,unknown>=>typeof value==='object'&&value!==null&&!Array.isArray(value)?value as Record<string,unknown>:{};
const counter=(n:unknown)=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0?n:0;
const source=(s:unknown):s is ContinueSource=>s==='tutorial'||s==='emergency'||s==='video';
const reason=(s:unknown):s is UnavailableReason=>s==='no-fill'||s==='technical'||s==='frequency';
const challengeNumber=(id:string)=>/^challenge-[1-9]\d*$/.test(id)?counter(Number(id.slice(10))):0;
const requestNumber=(id:string)=>/^request-[1-9]\d*$/.test(id)?counter(Number(id.slice(8))):0;
export const continueKey=(challengeId:string)=>`${challengeId}:continue_index_1`;
/** save:v3保留旧字段；新合同独立版本化。旧used只说明曾展示，不能作为领取凭证。 */
export function parseContinueData(value:unknown,legacyUsed=false):ContinueData {
 const row=object(value),current=row.version===1,tutorial=object(current?row.tutorial:undefined);
 if(value!==undefined&&(!current||!Array.isArray(row.migrationIds)||!row.migrationIds.every(id=>typeof id==='string')||new Set(row.migrationIds).size!==row.migrationIds.length
  ||typeof tutorial.eligible!=='boolean'||typeof tutorial.claimed!=='boolean'
  ||!['failures','requests','emergencyDays'].every(k=>typeof row[k]==='object'&&row[k]!==null&&!Array.isArray(row[k]))
  ||!['challengeSequence','requestSequence'].every(k=>Number.isSafeInteger(row[k])&&Number(row[k])>=0)))throw Error('invalid-continue-data');
 const data:ContinueData={version:1,migrationIds:current&&Array.isArray(row.migrationIds)?row.migrationIds.filter((x):x is string=>typeof x==='string'):[],tutorial:{eligible:current&&tutorial.eligible===true,claimed:current&&tutorial.claimed===true},challengeSequence:current?counter(row.challengeSequence):0,requestSequence:current?counter(row.requestSequence):0,failures:{},requests:{},emergencyDays:{}};
 if(current){
  for(const [id,raw] of Object.entries(object(row.failures))){const r=object(raw);if(!challengeNumber(id)||!source(r.branch)||typeof r.cancelledVideo!=='boolean'
   ||r.pendingRequestId!==undefined&&!requestNumber(String(r.pendingRequestId))||r.redemptionRequestId!==undefined&&!requestNumber(String(r.redemptionRequestId))
   ||r.emergencyReason!==undefined&&!reason(r.emergencyReason))throw Error('invalid-continue-failure');data.challengeSequence=Math.max(data.challengeSequence,challengeNumber(id));data.failures[id]={branch:r.branch,cancelledVideo:r.cancelledVideo===true,...(typeof r.pendingRequestId==='string'?{pendingRequestId:r.pendingRequestId}:{}),...(typeof r.redemptionRequestId==='string'?{redemptionRequestId:r.redemptionRequestId}:{}),...(reason(r.emergencyReason)?{emergencyReason:r.emergencyReason}:{})};}
  for(const [id,raw] of Object.entries(object(row.requests))){const r=object(raw);if(!requestNumber(id)||r.requestId!==id||typeof r.challengeId!=='string'||!challengeNumber(r.challengeId)||r.key!==continueKey(r.challengeId)||!source(r.source)||typeof r.applied!=='boolean'||!['requested','confirmed','granted','dismissed','unavailable','superseded'].includes(String(r.phase))
   ||r.reason!==undefined&&!reason(r.reason)||r.grantedDay!==undefined&&(typeof r.grantedDay!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(r.grantedDay)))throw Error('invalid-continue-request');
   const request:ContinueRequest={requestId:id,challengeId:r.challengeId,key:continueKey(r.challengeId),source:r.source,phase:r.phase as ContinueRequest['phase'],applied:r.applied===true,...(reason(r.reason)?{reason:r.reason}:{}),...(typeof r.grantedDay==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(r.grantedDay)?{grantedDay:r.grantedDay}:{})};data.requests[id]=request;data.requestSequence=Math.max(data.requestSequence,requestNumber(id));data.challengeSequence=Math.max(data.challengeSequence,challengeNumber(r.challengeId));
  }
  for(const [day,id] of Object.entries(object(row.emergencyDays))){if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||typeof id!=='string'||data.requests[id]?.source!=='emergency'||data.requests[id]?.phase!=='granted')throw Error('invalid-emergency-receipt');data.emergencyDays[day]=id;}
  // 已有兑付凭证不能因旁边字段缺失而重新放出资格/名额；取消分支也是粘性的。
  for(const r of Object.values(data.requests)){
   const f=data.failures[r.challengeId]??={branch:r.source,cancelledVideo:false};
   if(r.phase==='dismissed'&&r.source==='video')f.cancelledVideo=true;
   if(r.phase==='granted'){f.redemptionRequestId??=r.requestId;if(r.source==='tutorial')data.tutorial.claimed=true;if(r.source==='emergency'&&r.grantedDay)data.emergencyDays[r.grantedDay]??=r.requestId;}
  }
  for(const [id,f]of Object.entries(data.failures))if(f.pendingRequestId&&data.requests[f.pendingRequestId]?.challengeId!==id
   ||f.redemptionRequestId&&(data.requests[f.redemptionRequestId]?.challengeId!==id||data.requests[f.redemptionRequestId]?.phase!=='granted'))throw Error('invalid-continue-reference');
 }
 if(!data.migrationIds.includes(TEACHING_MIGRATION_ID)){if(legacyUsed&&!data.tutorial.claimed)data.tutorial.eligible=true;data.migrationIds.push(TEACHING_MIGRATION_ID);}
 if(data.tutorial.claimed)data.tutorial.eligible=false;else if(Object.keys(data.failures).length)data.tutorial.eligible=true;
 if(row.teachingMigration!==undefined){const m=object(row.teachingMigration);if(m.id!==TEACHING_MIGRATION_ID||!['granted-request','claimed','legacy-flag-only','no-claim-evidence'].includes(String(m.evidence))||typeof m.restored!=='boolean'||m.restored&&m.evidence!=='legacy-flag-only')throw Error('invalid-teaching-migration');data.teachingMigration=clone(m) as unknown as TeachingMigration;}
 else data.teachingMigration={id:TEACHING_MIGRATION_ID,evidence:Object.values(data.requests).some(r=>r.source==='tutorial'&&r.phase==='granted')?'granted-request':data.tutorial.claimed?'claimed':legacyUsed?'legacy-flag-only':'no-claim-evidence',restored:legacyUsed&&!data.tutorial.claimed&&data.tutorial.eligible};
 return data;
}
export interface ContinueHost {save(data:ContinueData):boolean;serverDay():string;canApply(challengeId:string):boolean;apply(challengeId:string):boolean;}
export function createContinueLedger(initial:ContinueData,host:ContinueHost){
 let data=clone(initial),saved=true;
 function write(next:ContinueData){try{saved=host.save(clone(next));}catch{saved=false;}return saved;}
 // 请求/完成信号写失败仍留在内存，重试复用同一ID；资格和日额只在grant事务成功后更新。
 function remember(){return write(data);}
 function pending(f:FailureResolution){const r=f.pendingRequestId?data.requests[f.pendingRequestId]:undefined;return r&&(r.phase==='requested'||r.phase==='confirmed')?r:undefined;}
 function redeem(requestId:string):'granted'|'already-granted'|'pending-original'|'write-failed'|'ineligible'{
  const r=data.requests[requestId];if(!r)return 'ineligible';
  const f=data.failures[r.challengeId];if(!f)return 'ineligible';
  if(r.phase==='granted'){
   if(r.applied)return 'already-granted';
   if(!host.canApply(r.challengeId))return 'pending-original';
   if(!host.apply(r.challengeId))return 'pending-original';
   r.applied=true;remember();return 'granted';
  }
  if(r.phase!=='confirmed')return 'ineligible';
  if(f.redemptionRequestId){r.phase='superseded';remember();return 'ineligible';}
  if(!host.canApply(r.challengeId))return 'pending-original';
  const day=host.serverDay();
  if(r.source==='tutorial'&&(!data.tutorial.eligible||data.tutorial.claimed)||r.source==='emergency'&&(f.cancelledVideo||!f.emergencyReason||data.emergencyDays[day]))return 'ineligible';
  const next=clone(data),grant=next.requests[requestId];grant.phase='granted';grant.grantedDay=day;next.failures[r.challengeId].redemptionRequestId=requestId;
  if(r.source==='tutorial')next.tutorial={eligible:false,claimed:true};
  if(r.source==='emergency')next.emergencyDays[day]=requestId;
  if(!write(next))return 'write-failed';
  data=next;
  if(!host.apply(r.challengeId))return 'pending-original';
  data.requests[requestId].applied=true;remember();return 'granted';
 }
 function begin(challengeId:string,kind:ContinueSource,checkVideo?:()=>VideoAvailability){
  const f=data.failures[challengeId];if(!f||f.redemptionRequestId)return;
  const old=pending(f);if(old){if(old.source!==kind)return;return {request:clone(old),saved:remember()};}
  if(f.branch!==kind||kind==='tutorial'&&(!data.tutorial.eligible||data.tutorial.claimed)||kind==='emergency'&&(f.cancelledVideo||!f.emergencyReason||data.emergencyDays[host.serverDay()]))return;
  const availability=kind==='video'?checkVideo?.()??'technical':'available';
  const requestId=`request-${++data.requestSequence}`,r:ContinueRequest={requestId,challengeId,key:continueKey(challengeId),source:kind,phase:'requested',applied:false};data.requests[requestId]=r;f.pendingRequestId=requestId;
  if(availability!=='available'){r.phase='unavailable';r.reason=availability;delete f.pendingRequestId;if(!f.cancelledVideo){f.branch='emergency';f.emergencyReason=availability;}}
  return {request:clone(r),saved:remember()};
 }
 return {
  newChallenge(){const id=`challenge-${++data.challengeSequence}`;remember();return id;},
  fail(challengeId:string){if(!data.failures[challengeId]){if(!data.tutorial.claimed)data.tutorial.eligible=true;data.failures[challengeId]={branch:data.tutorial.eligible&&!data.tutorial.claimed?'tutorial':'video',cancelledVideo:false};}remember();},
  begin,
  resolve(response:ContinueResponse){
   const r=data.requests[response.requestId];if(!r||r.challengeId!==response.challengeId)return 'ineligible';
   if(r.phase==='granted')return redeem(r.requestId);
   if(r.phase==='confirmed')return redeem(r.requestId);
   if(r.phase!=='requested')return 'ineligible';
   const f=data.failures[r.challengeId];
   if(response.result==='unknown'){remember();return 'pending-original';}
   if(response.result==='rewarded'){r.phase='confirmed';if(!remember())return 'write-failed';return redeem(r.requestId);}
   if(r.source!=='video')return 'ineligible';
   delete f.pendingRequestId;
   if(response.result==='dismissed'){r.phase='dismissed';f.cancelledVideo=true;f.branch='video';delete f.emergencyReason;}
   else{r.phase='unavailable';r.reason=response.reason??'technical';if(!f.cancelledVideo){f.branch='emergency';f.emergencyReason=r.reason;}}
   remember();return 'ineligible';
  },
  retry:redeem,
  offer(challengeId:string){const f=data.failures[challengeId];if(!f)return;const receipt=f.redemptionRequestId?data.requests[f.redemptionRequestId]:undefined;if(receipt)return receipt.applied?undefined:receipt.source;const r=pending(f);if(r?.phase==='confirmed'&&r.source==='video')return 'video' as const;if(f.branch==='tutorial'&&data.tutorial.eligible&&!data.tutorial.claimed)return 'tutorial' as const;if(f.branch==='emergency'&&!f.cancelledVideo&&f.emergencyReason&&!data.emergencyDays[host.serverDay()])return 'emergency' as const;},
  flush:remember,
  state:()=>({data:clone(data),saved}),
 };
}
