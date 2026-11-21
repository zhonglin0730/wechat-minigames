import type {Level} from './game';
import {before81TrayMainLevels,beforeOpeningTrayMainLevels,beforeVaseTrayMainLevels,beforeWindowTrayMainLevels,beforeDifficultyTrayMainLevels,beforeHardeningTrayMainLevels,trayMainLevels} from '../content/tray-main';
import {TRAY_MAIN_EXTENSION_SECONDS} from '../content/tray-main-extension';
import {replayStorage,storageClear,type Capacity,type StorageEvent} from './storage-game';
import {strategyIdentity} from './strategy-session';
export interface MainTrayRun {level:number;challengeId:string;initialCapacity:Capacity;events:StorageEvent[];elapsedMs:number;hint?:string;previousPalette?:true;beforeClip?:true;beforeOpening?:true;before81?:true;beforeVase?:true;beforeWindow?:true;beforeDifficulty?:true;beforeHardening?:true;}
export interface MainTrayData {version:1;content:string;current:MainTrayRun|null;expandedLevels:number[];bestTimes:Record<number,number>;}
const identity=(levels:Level[])=>strategyIdentity(levels.map(l=>({id:l.id,stages:[l]})));
const oldClipBoards=new WeakMap<Level,Level>();
export function beforeClipLevel(level:Level):Level {
 if(!level.clip)return level;
 let old=oldClipBoards.get(level);
 if(!old){const {clip,...board}=level;old=board;oldClipBoards.set(level,old);}
 return old;
}
export function parseMainTray(raw:unknown,levels:Level[],previous?:Level[],...compatible:Level[][]):MainTrayData {
 const content=identity(levels);
 if(raw===undefined)return {version:1,content,current:null,expandedLevels:[],bestTimes:{}};
 const d=raw as MainTrayData;
 const migrating=!!previous&&d?.content!==content&&d?.content===identity(previous);
 const oldOpeningDeck=levels===trayMainLevels?beforeOpeningTrayMainLevels:undefined;
 const openingMigration=!!oldOpeningDeck&&d?.content!==content&&d?.content===identity(oldOpeningDeck);
 // 先区分上一版百关与更早的无夹版本，避免旧双卷事件被当作两次单卷。
 const old81Run=levels===trayMainLevels&&d?.content!==content&&d?.content===identity(before81TrayMainLevels);
 const vaseMigration=levels===trayMainLevels&&d?.content!==content&&d?.content===identity(beforeVaseTrayMainLevels);
 const windowMigration=levels===trayMainLevels&&d?.content!==content&&d?.content===identity(beforeWindowTrayMainLevels);
 const difficultyMigration=levels===trayMainLevels&&d?.content!==content&&d?.content===identity(beforeDifficultyTrayMainLevels);
 const hardeningMigration=levels===trayMainLevels&&d?.content!==content&&d?.content===identity(beforeHardeningTrayMainLevels);
 const otherVersion=d?.content!==content&&!migrating&&!openingMigration&&!old81Run&&!vaseMigration&&!windowMigration&&!difficultyMigration&&!hardeningMigration;
 const historicalWithoutClip=otherVersion&&(compatible.some(deck=>d?.content===identity(deck))||
   !!oldOpeningDeck&&d?.content===identity(oldOpeningDeck.map(beforeClipLevel)));
 const beforeClipDeck=historicalWithoutClip||otherVersion&&levels.some(l=>l.clip)&&d?.content===identity(levels.map(beforeClipLevel));
 if(!d||d.version!==1||otherVersion&&!beforeClipDeck||!Array.isArray(d.expandedLevels)||new Set(d.expandedLevels).size!==d.expandedLevels.length||d.expandedLevels.some(n=>!Number.isInteger(n)||n<1||n>levels.length)||!d.bestTimes||typeof d.bestTimes!=='object'||Array.isArray(d.bestTimes))throw Error('invalid-main-tray');
 for(const [n,t] of Object.entries(d.bestTimes))if(!levels.some(l=>l.id===Number(n))||!Number.isFinite(t)||t<0)throw Error('invalid-best-time');
 let current=d.current;
 if(current!==null){const r=current,n=r.level-1,changed=!!previous?.[n]&&previous[n]!==levels[n];
  const openingChanged=!!oldOpeningDeck?.[n]&&oldOpeningDeck[n]!==levels[n];
  if(r.beforeOpening!==undefined&&(r.beforeOpening!==true||!openingChanged||r.previousPalette))throw Error('invalid-tray-opening');
  if(r.previousPalette!==undefined&&(r.previousPalette!==true||!changed))throw Error('invalid-tray-palette');
  if(migrating&&changed)current={...r,previousPalette:true};
  if(r.beforeClip!==undefined&&(r.beforeClip!==true||!levels[n]?.clip))throw Error('invalid-tray-clip');
  if(beforeClipDeck&&levels[n]?.clip)current={...current,beforeClip:true};
  if((openingMigration||historicalWithoutClip)&&openingChanged&&!current.previousPalette)current={...current,beforeOpening:true};
  if(r.before81!==undefined&&(r.before81!==true||r.level!==81||r.beforeOpening||r.previousPalette||!oldOpeningDeck))throw Error('invalid-tray-81');
  if(old81Run&&r.level===81&&!current.beforeOpening&&!current.previousPalette)current={...current,before81:true};
  const vaseChanged=levels===trayMainLevels&&beforeVaseTrayMainLevels[n]!==beforeWindowTrayMainLevels[n];
  if(r.beforeVase!==undefined&&(r.beforeVase!==true||!vaseChanged||r.beforeOpening||r.previousPalette||r.before81))throw Error('invalid-tray-vase');
  if((vaseMigration||old81Run)&&vaseChanged&&!current.beforeOpening&&!current.previousPalette)current={...current,beforeVase:true};
  const windowChanged=levels===trayMainLevels&&beforeWindowTrayMainLevels[n]!==beforeDifficultyTrayMainLevels[n];
  const earlierBoard=current.beforeOpening||current.previousPalette||current.before81||current.beforeVase;
  if(r.beforeWindow!==undefined&&(r.beforeWindow!==true||!windowChanged||earlierBoard))throw Error('invalid-tray-window');
  if((windowMigration||vaseMigration||old81Run)&&windowChanged&&!earlierBoard)current={...current,beforeWindow:true};
  if(r.beforeDifficulty!==undefined&&(r.beforeDifficulty!==true||earlierBoard||current.beforeWindow||!oldOpeningDeck))throw Error('invalid-tray-difficulty');
  // A historical run keeps its former clock as well as its original geometry and colors.
  if((difficultyMigration||windowMigration||vaseMigration||old81Run)&&!earlierBoard&&!current.beforeWindow)
   current={...current,beforeDifficulty:true};
  const olderClock=earlierBoard||current.beforeWindow||current.beforeDifficulty;
  if(r.beforeHardening!==undefined&&(r.beforeHardening!==true||olderClock||!oldOpeningDeck))throw Error('invalid-tray-hardening');
  if(hardeningMigration&&!olderClock)current={...current,beforeHardening:true};
  const active=(current.previousPalette?previous!:current.beforeOpening?oldOpeningDeck!:current.before81?before81TrayMainLevels:
   current.beforeVase?beforeVaseTrayMainLevels:current.beforeWindow?beforeWindowTrayMainLevels:current.beforeDifficulty?beforeDifficultyTrayMainLevels:
   current.beforeHardening?beforeHardeningTrayMainLevels:levels)[n];
  const l=active&&current.beforeClip?beforeClipLevel(active):active;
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
export function mainTimeLimitMs(level:number,previousPalette=false,legacyBoard=false,beforeHardening=false){
 if(previousPalette||legacyBoard||level<9)return (previousPalette&&level===5?70:previousPalette&&level===8?85:timeLimits[level-1])*1000;
 const board=(beforeHardening?beforeHardeningTrayMainLevels:trayMainLevels)[level-1];
 const moves=board.ribbons.length-Number(!!board.clip);
 const secondsPerMove=5-(level-9)*.006;
 if(beforeHardening)return Math.round(moves*secondsPerMove)*1000;
 const timeFactor=1-Math.min(.51,.14+(level-9)*.031);
 // The shortest mid/late board is 15 moves; three seconds per move keeps the 45-second floor.
 return Math.floor(moves*Math.max(3,secondsPerMove*timeFactor)*1000);
}
export const formatCountdown=(ms:number)=>formatRunTime(Math.ceil(Math.max(0,ms)/1000)*1000);
