import {parseAccount,type FormalAccount} from '../core/account';

export interface PlatformIdentity {platform:'wechat';appId:string;platformUserId:string;}
export type IdentityReply={status:'resolved';account:FormalAccount}|{status:'not-integrated'|'unmapped'};
export interface PlatformIdentityPort {resolve(identity:PlatformIdentity):Promise<IdentityReply>;}
export const notIntegratedIdentity:PlatformIdentityPort={async resolve(){return {status:'not-integrated'};}};

function identityKey(value:PlatformIdentity){
 if(value?.platform!=='wechat'||typeof value.appId!=='string'||!value.appId||typeof value.platformUserId!=='string'||!value.platformUserId)throw Error('invalid-platform-identity');
 return JSON.stringify([value.platform,value.appId,value.platformUserId]);
}
export function createFixtureIdentityPort(bindings:readonly {identity:PlatformIdentity;account:FormalAccount}[]):PlatformIdentityPort {
 const accounts=new Map<string,FormalAccount>();
 for(const binding of bindings){
  const key=identityKey(binding.identity),account=parseAccount(binding.account);
  if(account.kind!=='formal')throw Error('formal-account-required');
  const existing=accounts.get(key);
  if(existing&&existing.accountId!==account.accountId)throw Error('identity-binding-conflict');
  accounts.set(key,account);
 }
 return {async resolve(identity){const account=accounts.get(identityKey(identity));return account?{status:'resolved',account:{...account}}:{status:'unmapped'};}};
}
