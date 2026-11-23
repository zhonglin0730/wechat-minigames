import { parseRecords, type Records } from './records';
import { parseContinueData,type ContinueData } from './continue-ledger';
import type { SnapshotIssue } from './snapshot';
export interface Progress {version:3;bests:Records;currentLevel:number;unlockedLevel:number;tutorialDone:boolean;soundEnabled:boolean;musicEnabled?:boolean;musicVolume?:number;soundVolume?:number;freeContinueUsed:boolean;failureStreaks:Record<number,number>;mistakeRuleSeen:boolean;continueData:ContinueData;challengeState?:unknown;wholeProgress?:unknown;recruitmentData?:unknown;companionCat?:unknown;dailyData?:unknown;permanentData?:unknown;sceneDisplayData?:unknown;mainTray?:unknown;longlineCats?:unknown;rooftopData?:unknown;windmillData?:unknown;legacyUnmappedFields?:Record<string,unknown>;loadIssue?:SnapshotIssue;}
const boundedLevel=(value:unknown,count:number)=>typeof value==='number'&&Number.isInteger(value)&&value>=1&&value<=count?value:1;
const audioVolume=(value:unknown)=>typeof value==='number'&&Number.isFinite(value)?Math.max(0,Math.min(100,Math.round(value))):undefined;
export function parseProgress(value:unknown,legacy:unknown,legacySound:unknown,count:number):Progress {
 const row=typeof value==='object'&&value!==null&&!Array.isArray(value)?value as Record<string,unknown>:{};
 const current=row.version===2||row.version===3;
 const bests=parseRecords(current?row.bests:legacy);
 const completed=Object.keys(bests).map(Number).filter(n=>n<=count);
 const unlockedLevel=Math.min(count,Math.max(1,...completed.map(n=>n+1),current?boundedLevel(row.unlockedLevel,count):1));
 const failureStreaks:Record<number,number>={};
 if(row.version===3&&typeof row.failureStreaks==='object'&&row.failureStreaks!==null&&!Array.isArray(row.failureStreaks)){
  for(const [key,n] of Object.entries(row.failureStreaks))if(/^\d+$/.test(key)&&Number(key)>=11&&Number(key)<=count&&typeof n==='number'&&Number.isSafeInteger(n)&&n>=0)failureStreaks[Number(key)]=Math.min(n,2);
 }
 // 旧版最后一关已完成时，新内容发布后继续到11；基线十关仍留在10。
 const currentLevel=row.version===2&&row.currentLevel===10&&bests[10]!==undefined&&count>10?11:current?Math.min(boundedLevel(row.currentLevel,count),unlockedLevel):unlockedLevel;
 const records=current?row.bests:legacy===''?undefined:legacy;
 let unsupported=value!==undefined&&value!==''&&!current
  ||records!==undefined&&(typeof records!=='object'||records===null||Array.isArray(records)||Object.keys(records).length!==Object.keys(bests).length)
  ||['tutorialDone','soundEnabled','musicEnabled','freeContinueUsed','mistakeRuleSeen'].some(k=>row[k]!==undefined&&typeof row[k]!=='boolean')
  ||['currentLevel','unlockedLevel'].some(k=>row[k]!==undefined&&(!Number.isSafeInteger(row[k])||Number(row[k])<1||Number(row[k])>Math.max(300,count)))
  ||row.failureStreaks!==undefined&&(typeof row.failureStreaks!=='object'||row.failureStreaks===null||Array.isArray(row.failureStreaks)
   ||Object.entries(row.failureStreaks).some(([k,n])=>!/^\d+$/.test(k)||Number(k)<1||Number(k)>Math.max(300,count)||typeof n!=='number'||!Number.isSafeInteger(n)||n<0||n>2))
  ||row.legacyUnmappedFields!==undefined&&(typeof row.legacyUnmappedFields!=='object'||row.legacyUnmappedFields===null||Array.isArray(row.legacyUnmappedFields));
 let continueData:ContinueData;
 try{continueData=parseContinueData(row.continueData,row.version===3&&row.freeContinueUsed===true);}catch{unsupported=true;continueData=parseContinueData(undefined);}
 const known=['version','bests','currentLevel','unlockedLevel','tutorialDone','soundEnabled','musicEnabled','musicVolume','soundVolume','freeContinueUsed','failureStreaks','mistakeRuleSeen','continueData','challengeState','wholeProgress','recruitmentData','companionCat','dailyData','permanentData','sceneDisplayData','mainTray','longlineCats','rooftopData','windmillData','legacyUnmappedFields','loadIssue'];
 const legacyUnmappedFields={...(typeof row.legacyUnmappedFields==='object'&&row.legacyUnmappedFields!==null?row.legacyUnmappedFields:{}),...Object.fromEntries(Object.entries(row).filter(([key])=>!known.includes(key)))};
 const musicVolume=audioVolume(row.musicVolume),soundVolume=audioVolume(row.soundVolume);
 return {version:3,bests,currentLevel,unlockedLevel,tutorialDone:current?row.tutorialDone===true:completed.length>0,soundEnabled:current?row.soundEnabled!==false:legacySound!=='off',...(typeof row.musicEnabled==='boolean'?{musicEnabled:row.musicEnabled}:{}),...(musicVolume===undefined?{}:{musicVolume}),...(soundVolume===undefined?{}:{soundVolume}),freeContinueUsed:row.version===3&&row.freeContinueUsed===true,failureStreaks,mistakeRuleSeen:row.version===3&&row.mistakeRuleSeen===true,continueData,...(row.challengeState!==undefined?{challengeState:row.challengeState}:{}),...(row.wholeProgress!==undefined?{wholeProgress:row.wholeProgress}:{}),...(row.recruitmentData!==undefined?{recruitmentData:row.recruitmentData}:{}),...(row.companionCat!==undefined?{companionCat:row.companionCat}:{}),...(row.dailyData!==undefined?{dailyData:row.dailyData}:{}),...(row.permanentData!==undefined?{permanentData:row.permanentData}:{}),...(row.sceneDisplayData!==undefined?{sceneDisplayData:row.sceneDisplayData}:{}),...(row.mainTray!==undefined?{mainTray:row.mainTray}:{}),...(row.windmillData!==undefined?{windmillData:row.windmillData}:{}),...(row.rooftopData!==undefined?{rooftopData:row.rooftopData}:{}),...(row.longlineCats!==undefined?{longlineCats:row.longlineCats}:{}),...(Object.keys(legacyUnmappedFields).length?{legacyUnmappedFields}:{}),...(unsupported?{loadIssue:'unsupported-save' as const}:row.loadIssue?{loadIssue:row.loadIssue as SnapshotIssue}:{})};
}
