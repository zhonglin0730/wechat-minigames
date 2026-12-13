import {PAPER_COLOR_COUNT,clipPairs,type Level} from './game';
import {before81TrayMainLevels,beforeOpeningTrayMainLevels,beforeVaseTrayMainLevels,beforeWindowTrayMainLevels,beforeDifficultyTrayMainLevels,beforeHardeningTrayMainLevels,beforeSixthRetuneTrayMainLevels,beforeCurveRetuneTrayMainLevels,beforeChapterTrayMainLevels,trayMainLevels} from '../content/tray-main';
import {TRAY_MAIN_EXTENSION_SECONDS} from '../content/tray-main-extension';
import {campaignRounds} from '../content/campaign-rounds';
import type {CampaignRevision} from '../content/campaign-palette';
import {chapterBreathingMs} from '../content/paper-chapters';
import {replayStorage,storageClear,type Capacity,type StorageEvent} from './storage-game';
import {strategyIdentity} from './strategy-session';
export interface MainTrayRun {campaignPalette?:CampaignRevision;palette81?:7|8;roundIndex?:number;completedScore?:number;completedPacks?:number;completedBundleColors?:number[];completedMaxCombo?:number;completedPeakSlots?:number;usedShuffle?:true;usedUndo?:true;usedHint?:true;assisted?:true;level:number;challengeId:string;initialCapacity:Capacity;slotTarget?:number;events:StorageEvent[];elapsedMs:number;hint?:string;previousPalette?:true;beforeClip?:true;beforeOpening?:true;before81?:true;beforeVase?:true;beforeWindow?:true;beforeDifficulty?:true;beforeHardening?:true;beforeSixthRetune?:true;beforeCurveRetune?:true;beforeChapter?:true;}
export function roundsForRun(run: MainTrayRun) {
  const current = run.campaignPalette === 1 || run.campaignPalette === 2 || run.campaignPalette === 3 || run.campaignPalette === 4 || run.campaignPalette === 5;
  return campaignRounds(run.level, run.palette81 ?? (current ? 8 : 6), current, run.campaignPalette);
}

export interface MainTrayData {multiRoundRecords?:true;version:1;content:string;current:MainTrayRun|null;expandedLevels:number[];bestTimes:Record<number,number>;bestSevenSlots?:Record<number,number>;}
const identity=(levels:Level[])=>strategyIdentity(levels.map(l=>({id:l.id,stages:[l]})));
const oldClipBoards=new WeakMap<Level,Level>();
export function beforeClipLevel(level:Level):Level {
 if(!clipPairs(level).length)return level;
 let old=oldClipBoards.get(level);
 if(!old){const {clip,clips,...board}=level;old=board;oldClipBoards.set(level,old);}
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
 const sixthMigration=levels===trayMainLevels&&d?.content!==content&&d?.content===identity(beforeSixthRetuneTrayMainLevels);
 const curveMigration=levels===trayMainLevels&&d?.content!==content&&d?.content===identity(beforeCurveRetuneTrayMainLevels);
 const chapterMigration=levels===trayMainLevels&&d?.content!==content&&d?.content===identity(beforeChapterTrayMainLevels);
 const otherVersion=d?.content!==content&&!migrating&&!openingMigration&&!old81Run&&!vaseMigration&&!windowMigration&&!difficultyMigration&&!hardeningMigration&&!sixthMigration&&!curveMigration&&!chapterMigration;
 const historicalWithoutClip=otherVersion&&(compatible.some(deck=>d?.content===identity(deck))||
   !!oldOpeningDeck&&d?.content===identity(oldOpeningDeck.map(beforeClipLevel)));
 const beforeClipDeck=historicalWithoutClip||otherVersion&&levels.some(l=>clipPairs(l).length)&&d?.content===identity(levels.map(beforeClipLevel));
 if(!d||d.version!==1||otherVersion&&!beforeClipDeck||!Array.isArray(d.expandedLevels)||new Set(d.expandedLevels).size!==d.expandedLevels.length||d.expandedLevels.some(n=>!Number.isInteger(n)||n<1||n>levels.length)||!d.bestTimes||typeof d.bestTimes!=='object'||Array.isArray(d.bestTimes))throw Error('invalid-main-tray');
 for(const [n,t] of Object.entries(d.bestTimes))if(!levels.some(l=>l.id===Number(n))||!Number.isFinite(t)||t<0)throw Error('invalid-best-time');
 if(d.bestSevenSlots!==undefined&&(!d.bestSevenSlots||typeof d.bestSevenSlots!=='object'||Array.isArray(d.bestSevenSlots)||Object.entries(d.bestSevenSlots).some(([key,n])=>!levels.some(l=>String(l.id)===key)||!Number.isInteger(n)||n<3||n>7)))throw Error('invalid-best-seven-slots');
 let current=d.current;
 if(current!==null){const r=current,n=r.level-1,changed=!!previous?.[n]&&previous[n]!==levels[n];
  if(r.slotTarget!==undefined&&(!Number.isInteger(r.slotTarget)||r.slotTarget<3||r.slotTarget>7))throw Error('invalid-slot-target');
  const openingChanged=!!oldOpeningDeck?.[n]&&oldOpeningDeck[n]!==levels[n];
  if(r.beforeOpening!==undefined&&(r.beforeOpening!==true||!openingChanged||r.previousPalette))throw Error('invalid-tray-opening');
  if(r.previousPalette!==undefined&&(r.previousPalette!==true||!changed))throw Error('invalid-tray-palette');
  if(migrating&&changed)current={...r,previousPalette:true};
  const supportsClips=!!levels[n]&&clipPairs(levels[n]).length>0;
  if(r.beforeClip!==undefined&&(r.beforeClip!==true||!supportsClips))throw Error('invalid-tray-clip');
  if(beforeClipDeck&&supportsClips)current={...current,beforeClip:true};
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
  const sixthChanged=levels===trayMainLevels&&r.level===6&&!olderClock&&!current.beforeHardening;
  if(r.beforeSixthRetune!==undefined&&(r.beforeSixthRetune!==true||!sixthChanged))throw Error('invalid-tray-sixth-retune');
  if(sixthMigration&&sixthChanged)current={...current,beforeSixthRetune:true};
  const preCurve=levels===trayMainLevels&&!olderClock&&!current.beforeHardening&&!current.beforeSixthRetune;
  const chapterChanged=beforeChapterTrayMainLevels[n]!==levels[n]||chapterBreathingMs(r.level)>0;
  const curveChanged=preCurve&&(beforeCurveRetuneTrayMainLevels[n]!==levels[n]||r.level===8||chapterChanged);
  if(r.beforeCurveRetune!==undefined&&(r.beforeCurveRetune!==true||!curveChanged))throw Error('invalid-tray-curve-retune');
  if((curveMigration||sixthMigration)&&curveChanged)current={...current,beforeCurveRetune:true};
  const chapterChangedForRun=preCurve&&chapterChanged&&!current.beforeCurveRetune;
  if(r.beforeChapter!==undefined&&(r.beforeChapter!==true||!chapterChangedForRun))throw Error('invalid-tray-chapter');
  if(chapterMigration&&chapterChangedForRun)current={...current,beforeChapter:true};
  const active=(current.previousPalette?previous!:current.beforeOpening?oldOpeningDeck!:current.before81?before81TrayMainLevels:
   current.beforeVase?beforeVaseTrayMainLevels:current.beforeWindow?beforeWindowTrayMainLevels:current.beforeDifficulty?beforeDifficultyTrayMainLevels:
   current.beforeHardening?beforeHardeningTrayMainLevels:current.beforeSixthRetune?beforeSixthRetuneTrayMainLevels:
   current.beforeCurveRetune?beforeCurveRetuneTrayMainLevels:current.beforeChapter?beforeChapterTrayMainLevels:levels)[n];
  let l=active&&current.beforeClip?beforeClipLevel(active):active;
  if(r.palette81!==undefined&&((r.palette81!==7&&r.palette81!==8)||r.level!==81||r.roundIndex===undefined))throw Error('invalid-tray-palette-81');
  let migratedRounds=false;
  if(current.roundIndex!==undefined){
   const rounds=Number.isInteger(r.level)&&r.level>=1&&r.level<=levels.length&&levels===trayMainLevels?roundsForRun(r):[];
   const round=current.roundIndex;
   if(!Number.isInteger(round)||round<0||current.beforeClip||olderClock||current.beforeHardening||current.beforeCurveRetune||current.beforeSixthRetune||current.beforeChapter)
    throw Error('invalid-campaign-round');
   if(!Number.isInteger(current.completedMaxCombo??0)||(current.completedMaxCombo??0)<0||
      !Number.isInteger(current.completedPeakSlots??0)||(current.completedPeakSlots??0)<0||(current.completedPeakSlots??0)>8||
      (current.usedShuffle!==undefined&&current.usedShuffle!==true)||(current.usedUndo!==undefined&&current.usedUndo!==true)||(current.usedHint!==undefined&&current.usedHint!==true)||(current.assisted!==undefined&&current.assisted!==true))
    throw Error('invalid-campaign-round-stats');
   if(!Number.isSafeInteger(current.completedScore??0)||(current.completedScore??0)<0||!Number.isInteger(current.completedPacks??0)||(current.completedPacks??0)<0)
    throw Error('invalid-campaign-round-totals');
   const colors=current.completedBundleColors;
   if(colors!==undefined&&(!Array.isArray(colors)||colors.some(c=>!Number.isInteger(c)||c<0||c>=PAPER_COLOR_COUNT)))
    throw Error('invalid-campaign-bundle-colors');
   const packs=round<rounds.length?rounds.slice(0,round).reduce((sum,board)=>sum+board.ribbons.length/3,0):-1;
   if(round>=rounds.length||(current.completedPacks??0)!==packs||(colors!==undefined&&colors.length>Math.min(8,packs))){
    if(!rounds.length||round>12)throw Error('invalid-campaign-round');
    if(!Number.isInteger(r.level)||!/^challenge-\d+$/.test(r.challengeId)||![7,8].includes(r.initialCapacity)||!Number.isFinite(r.elapsedMs)||r.elapsedMs<0||!Array.isArray(r.events)||r.events.length>20000)throw Error('invalid-tray-run');
    for(const e of r.events)if(!e||!['take','blocked','undo','expand','shuffle'].includes(e.kind)||('id' in e&&typeof e.id!=='string'))throw Error('invalid-tray-event');
    current={level:r.level,challengeId:r.challengeId,roundIndex:0,initialCapacity:d.expandedLevels.includes(r.level)?8:7,...(r.slotTarget!==undefined?{slotTarget:r.slotTarget}:{}),events:[],elapsedMs:0};
    migratedRounds=true;
    l=rounds[0];
   }else l=rounds[round];
  }
  const activeRun=migratedRounds?current:r;
  if(!l||!Number.isInteger(activeRun.level)||!/^challenge-\d+$/.test(activeRun.challengeId)||![7,8].includes(activeRun.initialCapacity)||!Number.isFinite(activeRun.elapsedMs)||activeRun.elapsedMs<0||!Array.isArray(activeRun.events)||activeRun.events.length>20000||activeRun.hint!==undefined&&!l.ribbons.some(p=>p.id===activeRun.hint))throw Error('invalid-tray-run');
  for(const e of activeRun.events)if(!e||!['take','blocked','undo','expand','shuffle'].includes(e.kind)||('id' in e&&typeof e.id!=='string'))throw Error('invalid-tray-event');
  const b=replayStorage(l,activeRun.events,activeRun.initialCapacity);
  if(!storageClear(l,b)&&d.expandedLevels.includes(activeRun.level)!==(b.capacity===8))throw Error('invalid-tray-expansion');
  // 未取卷也未使用道具的旧局可以直接换盘。已发生的操作仍照原盘回放。
  if((current.beforeSixthRetune||current.beforeCurveRetune||current.beforeChapter)&&r.initialCapacity===7&&r.events.every(e=>e.kind==='blocked'))
   current={level:r.level,challengeId:r.challengeId,initialCapacity:7,events:[],elapsedMs:0};
 }
 return JSON.parse(JSON.stringify({...d,content,current,bestSevenSlots:d.content===content?d.bestSevenSlots:undefined}));
}
export function formatRunTime(ms:number){const seconds=Math.floor(ms/1000);return `${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;}
// 每关独立时限，存档仍保存已用时间；退出和辅助不能刷新倒计时。
const timeLimits=[45,50,55,65,75,75,80,90,90,90,95,100,100,105,110,115,115,120,120,120,...TRAY_MAIN_EXTENSION_SECONDS];
export function mainTimeLimitMs(level:number,previousPalette=false,legacyBoard=false,beforeHardening=false,beforeCurveRetune=false,beforeChapter=false){
 if(level===8&&!previousPalette&&!legacyBoard&&!beforeHardening&&!beforeCurveRetune)return 67000;
 if(previousPalette||legacyBoard||level<9)return (previousPalette&&level===5?70:previousPalette&&level===8?85:timeLimits[level-1])*1000;
 const board=(beforeHardening?beforeHardeningTrayMainLevels:beforeCurveRetune?beforeCurveRetuneTrayMainLevels:beforeChapter?beforeChapterTrayMainLevels:trayMainLevels)[level-1];
 const moves=board.ribbons.length-clipPairs(board).length;
 const secondsPerMove=5-(level-9)*.006;
 if(beforeHardening)return Math.round(moves*secondsPerMove)*1000;
 const timeFactor=1-Math.min(.51,.14+(level-9)*.031);
 const base=Math.max(45000,Math.floor(moves*Math.max(3,secondsPerMove*timeFactor)*1000));
 return base+(beforeChapter||beforeCurveRetune?0:chapterBreathingMs(level));
}
export const formatCountdown=(ms:number)=>formatRunTime(Math.ceil(Math.max(0,ms)/1000)*1000);

// 按整关实际可点击的卷数留出观察时间，回形针双卷算一次操作；第 15 关起逐关平滑收紧单步耗时。
const campaignTimes=new Map<number,number>();
export function campaignTimeLimitMs(level:number){
 const cached=campaignTimes.get(level);
 if(cached!==undefined)return cached;
 const moves=campaignRounds(level).reduce((total,board)=>total+board.ribbons.length-clipPairs(board).length,0);
 const perMove=level<=14?4:4-Math.min(1.5,((level-14)/86)*1.5);
 const base=level<=14?30:25;
 const limit=Math.max(60,Math.round(base+moves*perMove))*1000;
 campaignTimes.set(level,limit);
 return limit;
}
