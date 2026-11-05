import { parseProgress, type Progress } from '../core/progress';
import {LOCAL_DEVELOPMENT_ACCOUNT,type LocalAccount} from '../core/account';
export interface ProgressStorage {read():unknown;write(value:unknown):void;}
export interface ProgressSavePort {readonly account:LocalAccount;read():unknown;save(progress:Progress):boolean;}
export function createLocalSavePort(storage:ProgressStorage):ProgressSavePort {
 return {account:{...LOCAL_DEVELOPMENT_ACCOUNT},read:()=>storage.read(),save(progress){try{storage.write(progress);return true;}catch{return false;}}};
}
export function loadProgress(storage:ProgressStorage,legacy:ProgressStorage,readSound:()=>unknown,count:number,previous?:ProgressStorage){
 let failed=false;const read=(fn:()=>unknown,critical=false)=>{try{return fn();}catch{if(critical)failed=true;return undefined;}};
 const value=read(()=>createLocalSavePort(storage).read(),true),selected=value===undefined||value===''?read(()=>previous?.read(),true):value;
 const progress=parseProgress(selected,read(()=>legacy.read(),selected===undefined||selected===''),read(readSound),count);
 return failed?{...progress,loadIssue:'read-failed' as const}:progress;
}
export function saveProgress(storage:ProgressStorage,progress:Progress){return createLocalSavePort(storage).save(progress);}
