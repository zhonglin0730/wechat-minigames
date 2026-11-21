import {describe,expect,it} from 'vitest';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {kraftCovers,tryRemove,validateLevel} from '../src/core/game';
import {createStorageSolver,emptyStorageBoard,replayStorage,storageClear,storageStep} from '../src/core/storage-game';
import {kraftLevel} from '../src/diagnostics/kraft-level';
import {baseTrayMainLevels,beforeOpeningTrayMainLevels,previousTrayMainLevels,trayMainLevels} from '../src/content/tray-main';
import {mainTimeLimitMs,parseMainTray} from '../src/core/main-tray';

describe('盲盒牛皮卷',()=>{
 const level=kraftLevel, hidden=level.ribbons[0];
 const covers=kraftCovers(level,hidden).map(r=>r.id);
 const take=(id:string)=>({kind:'take' as const,id});
 it('正式资源与验收图稿一致',()=>{
  const {assets}=JSON.parse(readFileSync('assets/paper/manifest.json','utf8'));
  const reference=JSON.parse(readFileSync('assets/kraft-preview/manifest.json','utf8')).assets;
  for(const name of ['kraftPaper','kraftPeel']){
   const {file,bytes,sha256}=assets.find((a:{name:string})=>a.name===name);
   const image=readFileSync(`public/assets/paper/${file}`);
   expect({bytes,sha256}).toEqual({bytes:reference[file].bytes,sha256:reference[file].sha256});
   expect(image.length).toBe(bytes);
   expect(createHash('sha256').update(image).digest('hex')).toBe(sha256);
  }
 });
 it('两张上层纸都要离开，卷才可收；撤回会恢复最后一张压纸',()=>{
  expect(validateLevel(level)).toEqual([]);
  expect(covers).toEqual(['cover-left','cover-right']);
  let state=emptyStorageBoard();
  expect(()=>storageStep(level,state,take(hidden.id))).toThrow('invalid-take');
  for(const [i,id] of covers.entries()){
   state=storageStep(level,state,take(id));
   expect(tryRemove(level,hidden.id,new Set(state.removed)).ok).toBe(i===covers.length-1);
  }
  state=storageStep(level,state,{kind:'undo'});
  expect(tryRemove(level,hidden.id,new Set(state.removed)).ok).toBe(false);
 });
 it('按七格解回放，用真实颜色凑成两包',()=>{
  const route=createStorageSolver(level).solve();
  expect(route).toHaveLength(6);
  for(const id of covers)expect(route!.indexOf(id)).toBeLessThan(route!.indexOf(hidden.id));
  const result=replayStorage(level,route!.map(take));
  expect(result.packed).toBe(2);
  expect(storageClear(level,result)).toBe(true);
 });
});

describe('主线第 5 关的牛皮卷',()=>{
 const level=trayMainLevels[4];
 const hidden=level.ribbons.find(r=>r.kraft)!;
 const opening=['m5-8','m5-10','m5-11'];
 const take=(id:string)=>({kind:'take' as const,id});

 it('保留原关卡规则，显示两根压纸，撤回压纸后重新遮住',()=>{
  expect(validateLevel(level)).toEqual([]);
  expect(level.ribbons.filter(r=>r.kraft).map(r=>r.id)).toEqual(['m5-6']);
  expect(kraftCovers(level,hidden).map(r=>r.id)).toEqual(['m5-8','m5-11']);
  const once=replayStorage(level,[take(opening[0])]);
  expect(tryRemove(level,hidden.id,new Set(once.removed)).ok).toBe(false);
  const opened=replayStorage(level,opening.map(take));
  expect(tryRemove(level,hidden.id,new Set(opened.removed)).ok).toBe(true);
  const undone=storageStep(level,opened,{kind:'undo'});
  expect(tryRemove(level,hidden.id,new Set(undone.removed)).ok).toBe(false);
  const route=createStorageSolver(level).solve(opened.removed)!;
  const result=replayStorage(level,[...opening,...route].map(take));
  expect(result.packed).toBe(5);
  expect(storageClear(level,result)).toBe(true);
 });

 it('旧版 v4 存档保留操作、时间及第 5 关配色',()=>{
  const run={level:5,challengeId:'challenge-1',elapsedMs:12800,initialCapacity:7 as const,events:opening.map(take)};
  const old={...parseMainTray(undefined,baseTrayMainLevels),current:run,bestTimes:{4:6088}};
  const saved=parseMainTray(old,trayMainLevels,previousTrayMainLevels,baseTrayMainLevels);
  expect(saved.current).toEqual({...run,beforeOpening:true});
  expect(saved.content).not.toBe(old.content);
  expect(saved.bestTimes).toEqual(old.bestTimes);
  expect(beforeOpeningTrayMainLevels[4].ribbons.map(r=>r.color)).toEqual(baseTrayMainLevels[4].ribbons.map(r=>r.color));
  expect(replayStorage(beforeOpeningTrayMainLevels[4],run.events)).toEqual(replayStorage(baseTrayMainLevels[4],run.events));
  expect(mainTimeLimitMs(5,saved.current?.previousPalette)).toBe(75000);
 });
});
