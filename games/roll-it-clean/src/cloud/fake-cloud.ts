import {parseAccount,type Account} from '../core/account';
import {clone,parseCloudDocument,CloudSaveError,type CloudSavePort,type CloudSaveIssue} from './contract';

export function createFakeCloud(seed?:unknown){
 let document:unknown=seed===undefined?undefined:clone(seed),online=true,reads=0,writes=0;
 function access(account:Account):CloudSaveIssue|undefined {
  if(parseAccount(account).kind!=='local-development')return 'not-integrated';
  if(!online)return 'offline';
 }
 const port:CloudSavePort={integration:'fake',async read(account){
  reads++;const issue=access(account);if(issue)return {status:issue};
  return document===undefined?{status:'missing'}:{status:'found',document:clone(document)};
 },async compareAndSwap(account,expectedRevision,candidate){
  const issue=access(account);if(issue)return {status:issue};
  try{
   const current=document===undefined?undefined:parseCloudDocument(document,account);
   if(!Number.isSafeInteger(expectedRevision)||expectedRevision<0)return {status:'invalid-document'};
   if((current?.revision??0)!==expectedRevision)return {status:'conflict'};
   const next=parseCloudDocument(candidate,account);
   if(next.revision!==expectedRevision+1)return {status:'invalid-document'};
   document=clone(next);writes++;return {status:'saved',document:clone(next)};
  }catch(error){if(error instanceof CloudSaveError)return {status:error.issue};throw error;}
 }};
 return {port,setOnline(value:boolean){online=value;},restoreFixture(value:unknown){document=value===undefined?undefined:clone(value);},inspect:()=>({document:document===undefined?undefined:clone(document),reads,writes})};
}
