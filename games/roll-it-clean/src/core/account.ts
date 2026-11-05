import {LOCAL_ACCOUNT_ID} from './permanent-rewards';

export interface LocalAccount {kind:'local-development';accountId:typeof LOCAL_ACCOUNT_ID;}
export interface FormalAccount {kind:'formal';accountId:string;}
export type Account=LocalAccount|FormalAccount;
export const LOCAL_DEVELOPMENT_ACCOUNT:LocalAccount={kind:'local-development',accountId:LOCAL_ACCOUNT_ID};

export function parseAccount(value:unknown):Account {
 if(typeof value!=='object'||value===null)throw Error('invalid-account');
 const row=value as Record<string,unknown>;
 if(row.kind==='local-development'&&row.accountId===LOCAL_ACCOUNT_ID)return {...LOCAL_DEVELOPMENT_ACCOUNT};
 if(row.kind==='formal'&&typeof row.accountId==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,127}$/.test(row.accountId)&&row.accountId!==LOCAL_ACCOUNT_ID)return {kind:'formal',accountId:row.accountId};
 throw Error('invalid-account');
}
