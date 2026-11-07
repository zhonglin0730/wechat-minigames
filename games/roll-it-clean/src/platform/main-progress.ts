import type {Progress} from '../core/progress';
import {loadProgress,type ProgressStorage} from './progress';
/** 同一主线升级内容；旧档原文保留，账户、关卡解锁和收藏沿用，未完成旧盘不套新几何。 */
export function loadMainProgress(storage:ProgressStorage,previous:ProgressStorage,legacy:ProgressStorage,readSound:()=>unknown,count:number):Progress {
 let raw:unknown;try{raw=storage.read();}catch{return {...loadProgress(storage,legacy,readSound,count),loadIssue:'read-failed'};}
 if(raw!==undefined&&raw!=='')return loadProgress({read:()=>raw,write:storage.write},legacy,readSound,count);
 const old=loadProgress(previous,legacy,readSound,count);
 if(old.loadIssue)return old;
 const {challengeState,...rest}=old;
 return {...rest,...(challengeState!==undefined?{legacyUnmappedFields:{...old.legacyUnmappedFields,paperV2Challenge:challengeState}}:{})};
}
