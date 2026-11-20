import type {Level} from './game';
import {TRAY_MAIN_EXTENSION_SECONDS} from '../content/tray-main-extension';
import {replayStorage,storageClear,type Capacity,type StorageEvent} from './storage-game';
import {strategyIdentity} from './strategy-session';
export interface MainTrayRun {level:number;challengeId:string;initialCapacity:Capacity;events:StorageEvent[];elapsedMs:number;hint?:string;previousPalette?:true;}
export interface MainTrayData {version:1;content:string;current:MainTrayRun|null;expandedLevels:number[];bestTimes:Record<number,number>;}
const identity=(levels:Level[])=>strategyIdentity(levels.map(l=>({id:l.id,stages:[l]})));
export function parseMainTray(raw:unknown,levels:Level[],previous?:Level[],compatible?:Level[]):MainTrayData {
 const content=identity(levels);
 if(raw===undefined)return {version:1,content,current:null,expandedLevels:[],bestTimes:{}};
 const d=raw as MainTrayData;
 const migrating=!!previous&&d?.content!==content&&d?.content===identity(previous);
 // 扩关前的 v4 保留相同的色序和遮挡，只新增可见效果，原操作记录可直接回放。
 const sameRules=!!compatible&&d?.content!==content&&d?.content===identity(compatible);
 if(!d||d.version!==1||d.content!==content&&!migrating&&!sameRules||!Array.isArray(d.expandedLevels)||new Set(d.expandedLevels).size!==d.expandedLevels.length||d.expandedLevels.some(n=>!Number.isInteger(n)||n<1||n>levels.length)||!d.bestTimes||typeof d.bestTimes!=='object'||Array.isArray(d.bestTimes))throw Error('invalid-main-tray');
 for(const [n,t] of Object.entries(d.bestTimes))if(!levels.some(l=>l.id===Number(n))||!Number.isFinite(t)||t<0)throw Error('invalid-best-time');
 let current=d.current;
 if(current!==null){const r=current,n=r.level-1,changed=!!previous?.[n]&&previous[n]!==levels[n];
  if(r.previousPalette!==undefined&&(r.previousPalette!==true||!changed))throw Error('invalid-tray-palette');
  if(migrating&&changed)current={...r,previousPalette:true};
  const l=(current.previousPalette?previous!:levels)[n];
  if(!l||!Number.isInteger(r.level)||!/^challenge-\d+$/.test(r.challengeId)||![7,8].includes(r.initialCapacity)||!Number.isFinite(r.elapsedMs)||r.elapsedMs<0||!Array.isArray(r.events)||r.events.length>20000||r.hint!==undefined&&!l.ribbons.some(p=>p.id===r.hint))throw Error('invalid-tray-run');
  for(const e of r.events)if(!e||!['take','blocked','undo','expand','shuffle'].includes(e.kind)||('id' in e&&typeof e.id!=='string'))throw Error('invalid-tray-event');
  const b=replayStorage(l,r.events,r.initialCapacity);
  if(!storageClear(l,b)&&d.expandedLevels.includes(r.level)!==(b.capacity===8))throw Error('invalid-tray-expansion');
 }
 return JSON.parse(JSON.stringify({...d,content,current}));
}
export function formatRunTime(ms:number){const seconds=Math.floor(ms/1000);return `${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;}
// 每关独立时限，存档仍保存已用时间；退出和辅助不能刷新倒计时。
const timeLimits=[45,50,55,65,75,75,80,90,90,90,95,100,100,105,110,115,115,120,120,120,...TRAY_MAIN_EXTENSION_SECONDS];
export const mainTimeLimitMs=(level:number,previousPalette=false)=>(previousPalette&&level===5?70:previousPalette&&level===8?85:timeLimits[level-1])*1000;
export const formatCountdown=(ms:number)=>formatRunTime(Math.ceil(Math.max(0,ms)/1000)*1000);
