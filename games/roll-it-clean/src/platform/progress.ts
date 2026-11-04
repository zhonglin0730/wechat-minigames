import { parseProgress, type Progress } from '../core/progress';
export interface ProgressStorage {read():unknown;write(value:unknown):void;}
export function loadProgress(storage:ProgressStorage,legacy:ProgressStorage,readSound:()=>unknown,count:number,previous?:ProgressStorage){
 const read=(fn:()=>unknown)=>{try{return fn();}catch{return undefined;}};
 const value=read(()=>storage.read());
 return parseProgress(value===undefined||value===null||typeof value==='object'&&Object.keys(value).length===0?read(()=>previous?.read()):value,read(()=>legacy.read()),read(readSound),count);
}
export function saveProgress(storage:ProgressStorage,progress:Progress){try{storage.write(progress);return true;}catch{return false;}}
