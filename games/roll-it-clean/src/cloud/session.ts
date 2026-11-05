import {parseAccount,type LocalAccount} from '../core/account';
import type {Progress} from '../core/progress';
import type {ProgressSavePort,ProgressStorage} from '../platform/progress';
import {clone,object,sameValue,validateLocalProgress,documentFromProgress,parseCloudDocument,CloudSaveError,type CloudSaveDocument,type CloudSavePort,type CloudSaveIssue} from './contract';

export interface CloudDeviceState {version:1;account:LocalAccount;known:CloudSaveDocument|null;progress:Progress;conflictBackup:Progress|null;}
export type SyncReply={status:'restored'|'saved'|'unchanged'|'missing'|CloudSaveIssue};
export interface CloudSaveSession extends ProgressSavePort {pull():Promise<SyncReply>;push():Promise<SyncReply>;state():CloudDeviceState;}
export function createCloudSaveSession(account:LocalAccount,storage:ProgressStorage,cloud:CloudSavePort,initial:Progress):CloudSaveSession {
 const parsedAccount=parseAccount(account);
 if(parsedAccount.kind!=='local-development')throw new CloudSaveError('not-integrated');
 const identity:LocalAccount=parsedAccount;
 const raw=storage.read();let state:CloudDeviceState;
 if(raw===undefined)state={version:1,account:identity,known:null,progress:validateLocalProgress(initial),conflictBackup:null};
 else{
  if(!object(raw)||raw.version!==1||!sameValue(raw.account,identity))throw new CloudSaveError('invalid-document');
  state={version:1,account:identity,known:raw.known===null?null:parseCloudDocument(raw.known,identity),progress:validateLocalProgress(raw.progress),conflictBackup:raw.conflictBackup===null?null:validateLocalProgress(raw.conflictBackup)};
 }
 let busy=false;
 function persist(next:CloudDeviceState){try{storage.write(clone(next));state=next;return true;}catch{return false;}}
 function inspectRemote(raw:unknown){
  const next=parseCloudDocument(raw,identity),known=state.known;
  if(known&&next.revision<known.revision)throw new CloudSaveError('rollback');
  if(known&&next.revision===known.revision&&!sameValue(next,known))throw new CloudSaveError('revision-reused');
  return next;
 }
 async function sync(kind:'pull'|'push'):Promise<SyncReply>{
  if(busy)return {status:'busy'};busy=true;
  try{
   if(cloud.integration!=='fake')return {status:'not-integrated'};
   const reply=await cloud.read(identity);
   if(reply.status!=='found'&&reply.status!=='missing')return {status:reply.status};
   if(reply.status==='missing'&&state.known)return {status:'rollback'};
   const remote=reply.status==='found'?inspectRemote(reply.document):null;
   if(kind==='pull'){
    if(!remote)return {status:'missing'};
    const dirty=!sameValue(state.progress,state.known?.progress??remote.progress);
    const next={...state,known:remote,progress:remote.progress,conflictBackup:dirty?state.progress:state.conflictBackup};
    return {status:persist(next)?'restored':'write-failed'};
   }
   if((remote?.revision??0)!==(state.known?.revision??0))return {status:'conflict'};
   if(remote&&sameValue(remote.progress,state.progress))return {status:'unchanged'};
   const candidate=documentFromProgress(identity,(state.known?.revision??0)+1,state.progress);
   const written=await cloud.compareAndSwap(identity,state.known?.revision??0,candidate);
   if(written.status!=='saved')return {status:written.status};
   const committed=inspectRemote(written.document);
   if(!sameValue(committed,candidate))throw new CloudSaveError('invalid-document');
   return {status:persist({...state,known:committed})?'saved':'write-failed'};
  }catch(error){if(error instanceof CloudSaveError)return {status:error.issue};throw error;}finally{busy=false;}
 }
 return {account:{...identity},read:()=>clone(state.progress),save(progress){if(busy)return false;return persist({...state,progress:validateLocalProgress(progress)});},
  pull:()=>sync('pull'),push:()=>sync('push'),state:()=>clone(state)};
}
