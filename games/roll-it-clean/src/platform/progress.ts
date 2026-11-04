import { parseProgress, type Progress } from '../core/progress';
export interface ProgressStorage {read():unknown;write(value:unknown):void;}
export function loadProgress(storage:ProgressStorage,legacy:ProgressStorage,readSound:()=>unknown,count:number,previous?:ProgressStorage){
 let failed=false;const read=(fn:()=>unknown,critical=false)=>{try{return fn();}catch{if(critical)failed=true;return undefined;}};
 const value=read(()=>storage.read(),true);
 const progress=parseProgress(value===undefined||value===null||typeof value==='object'&&Object.keys(value).length===0?read(()=>previous?.read(),true):value,read(()=>legacy.read()),read(readSound),count);
 return failed?{...progress,loadIssue:'read-failed' as const}:progress;
}
export function saveProgress(storage:ProgressStorage,progress:Progress){try{storage.write(progress);return true;}catch{return false;}}
