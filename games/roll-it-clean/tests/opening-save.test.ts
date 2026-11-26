import {campaignRounds} from '../src/content/campaign-rounds';
import {describe,expect,it} from 'vitest';
import {before81TrayMainLevels,beforeVaseTrayMainLevels,beforeWindowTrayMainLevels,beforeOpeningTrayMainLevels as oldDeck,trayMainLevels as newDeck} from '../src/content/tray-main';
import {beforeClipLevel,parseMainTray} from '../src/core/main-tray';
import {parseProgress,type Progress} from '../src/core/progress';
import {createStorageSolver} from '../src/core/storage-game';
import {createProduct} from '../src/render/product';
import type {CanvasContext} from '../src/render/types';

function open(progress:Progress){
 let saved=progress;
 const app=createProduct({} as CanvasContext,{progress,now:()=>0,serverDay:()=>'2026-11-20',
  save(next){saved=structuredClone(next);return true;},reducedMotion:true,art:{images:{},failed:[],status:'failed'},
  sound:{enabled:false,unlock(){},play(){}}},newDeck);
 app.activate('start');
 return {app,saved:()=>saved};
}

describe('调整开局难度后续玩旧盘',()=>{
 it.each([11,13])('第 %i 关正在进行的旧盘可续玩，重来才使用新版',level=>{
  const deck=beforeWindowTrayMainLevels,board=deck[level-1];
  const id=createStorageSolver(board).solve()![0];
  const base=parseProgress({version:3,currentLevel:level,unlockedLevel:level},undefined,'off',100);
  const current={level,challengeId:'challenge-1',initialCapacity:7 as const,elapsedMs:2800,events:[{kind:'take' as const,id}]};
  const first=open({...base,continueData:{...base.continueData,challengeSequence:1},
   mainTray:{...parseMainTray(undefined,deck),current}});
  expect(first.app.state()).toMatchObject({screen:'playing',ribbons:board.ribbons,removed:[id]});
  first.app.activate('exit');
  expect(first.saved().mainTray).toMatchObject({current:{beforeWindow:true}});
  const cold=open(first.saved());
  cold.app.pause();cold.app.activate('restart');
  expect(cold.app.state()).toMatchObject({screen:'playing',ribbons:campaignRounds(level)[0].ribbons,mainTray:{roundIndex:0},removed:[]});
 });
 it.each([{old:beforeVaseTrayMainLevels},{old:before81TrayMainLevels}])('花瓶段改盘后，继续使用当前挑战已记录的纸卷',({old})=>{
  const level=6,id=createStorageSolver(old[level-1]).solve()![0];
  const base=parseProgress({version:3,currentLevel:level,unlockedLevel:level},undefined,'off',100);
  const current={level,challengeId:'challenge-1',initialCapacity:7 as const,elapsedMs:2900,events:[{kind:'take' as const,id}]};
  const first=open({...base,continueData:{...base.continueData,challengeSequence:1},
   mainTray:{...parseMainTray(undefined,old),current}});
  expect(first.app.state()).toMatchObject({screen:'playing',elapsedMs:2900,ribbons:old[level-1].ribbons,removed:[id]});
  first.app.activate('exit');
  expect(first.saved().mainTray).toMatchObject({current:{beforeVase:true}});
  const cold=open(first.saved());
  cold.app.pause();cold.app.activate('restart');
  expect(cold.app.state()).toMatchObject({screen:'playing',ribbons:campaignRounds(level)[0].ribbons,mainTray:{roundIndex:0},removed:[]});
 });
 it('上一次试玩中的第 81 关可接着玩，重开进入新盘',()=>{
  const old=before81TrayMainLevels[80],id=createStorageSolver(old).solve()![0];
  const initial=parseMainTray(undefined,before81TrayMainLevels);
  expect(initial.content).toBe('storage-7-dual-undo-unpacked-v1:6775c65d');
  const base=parseProgress({version:3,currentLevel:81,unlockedLevel:81},undefined,'off',100);
  const current={level:81,challengeId:'challenge-1',initialCapacity:7 as const,elapsedMs:4300,events:[{kind:'take' as const,id}]};
  const first=open({...base,continueData:{...base.continueData,challengeSequence:1},mainTray:{...initial,current}});
  expect(first.app.state()).toMatchObject({screen:'playing',elapsedMs:4300,ribbons:old.ribbons,removed:[id]});
  first.app.activate('exit');
  const cold=open(first.saved());
  expect(cold.app.state().ribbons).toEqual(old.ribbons);
  cold.app.pause();cold.app.activate('restart');
  expect(cold.app.state()).toMatchObject({screen:'playing',elapsedMs:0,ribbons:campaignRounds(81)[0].ribbons,mainTray:{roundIndex:0},removed:[]});
 });
 it.each([2,3,4,5,6,7,9,18,21,54,100])('第 %i 关旧存档保留卷位、槽位和剩余用时，重玩后启用新盘',level=>{
  const old=oldDeck[level-1],id=createStorageSolver(old).solve()![0];
  const base=parseProgress({version:3,currentLevel:level,unlockedLevel:level},undefined,'off',100);
  const data={...parseMainTray(undefined,oldDeck),bestTimes:{1:3000},current:{
   level,challengeId:'challenge-1',initialCapacity:7 as const,elapsedMs:2100,events:[{kind:'take' as const,id}],
  }};
  const first=open({...base,continueData:{...base.continueData,challengeSequence:1},mainTray:data});
  expect(first.app.state()).toMatchObject({screen:'playing',elapsedMs:2100,ribbons:old.ribbons,mainTray:{tray:[id]},removed:[id]});
  first.app.activate('exit');
  expect(first.saved().mainTray).toMatchObject({bestTimes:{1:3000},current:{beforeOpening:true}});
  const cold=open(first.saved());
  expect(cold.app.state()).toMatchObject({screen:'playing',elapsedMs:2100,ribbons:old.ribbons,removed:[id]});
  cold.app.pause();cold.app.activate('restart');
  expect(cold.app.state()).toMatchObject({screen:'playing',elapsedMs:0,ribbons:campaignRounds(level)[0].ribbons,mainTray:{roundIndex:0},removed:[]});
  const updated=parseMainTray(cold.saved().mainTray,newDeck);
  expect(updated.current?.beforeOpening).toBeUndefined();
  expect(updated.bestTimes).toEqual({});
  expect(updated.multiRoundRecords).toBe(true);
 });
 it('上一版含夹与无夹的第 31 关按各自原规则恢复',()=>{
  const id=oldDeck[30].clip![0];
  for(const [deck,beforeClip] of [[oldDeck,undefined],[oldDeck.map(beforeClipLevel),true]] as const){
   const data={...parseMainTray(undefined,deck),current:{level:31,challengeId:'challenge-1',initialCapacity:7,elapsedMs:900,events:[{kind:'take',id}]}};
   const migrated=parseMainTray(data,newDeck);
   expect(migrated.current?.beforeClip).toBe(beforeClip);
   expect(migrated.current?.beforeOpening).toBe(true);
   expect(parseMainTray(migrated,newDeck)).toEqual(migrated);
  }
 });
});
