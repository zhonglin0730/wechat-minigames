import { parseProgress, type Progress } from '../core/progress';
export interface ProgressStorage {read():unknown;write(value:unknown):void;}
export function loadProgress(storage:ProgressStorage,legacy:ProgressStorage,readSound:()=>unknown,count:number,previous?:ProgressStorage){
 let failed=false;const read=(fn:()=>unknown,critical=false)=>{try{return fn();}catch{if(critical)failed=true;return undefined;}};
 const value=read(()=>storage.read(),true),selected=value===undefined||value===''?read(()=>previous?.read(),true):value;
 const progress=parseProgress(selected,read(()=>legacy.read(),selected===undefined||selected===''),read(readSound),count);
 return failed?{...progress,loadIssue:'read-failed' as const}:progress;
}
export function saveProgress(storage:ProgressStorage,progress:Progress){try{storage.write(progress);return true;}catch{return false;}}
