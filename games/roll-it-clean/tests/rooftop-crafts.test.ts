import {expect,it} from 'vitest';
import {rooftopBoard,rooftopCrafts} from '../src/content/rooftop-crafts';
import {parseRooftopData} from '../src/core/rooftop-crafts';
import {clipPairs,validateLevel} from '../src/core/game';
import {createStorageSolver,emptyStorageBoard,storageClear,storageStep} from '../src/core/storage-game';
import {minimumSevenSlots} from '../scripts/minimum-seven-slots';

it('屋顶六个部件使用不同的盘，保持材料三卷成包并能在七格内收完',()=>{
 const ids=new Set<number>(),peaks:number[]=[];
 for(const craft of rooftopCrafts)for(const [step,part] of craft.parts.entries()){
  const board=rooftopBoard(craft.id,step);
  ids.add(board.id);
  expect(validateLevel(board)).toEqual([]);
  const materials=board.ribbons.filter(ribbon=>ribbon.color===part.color);
  expect(materials.length).toBeGreaterThanOrEqual(3);
  expect(materials.length%3).toBe(0);
  const route=createStorageSolver(board).solve()!;
  expect(route).toBeTruthy();
  expect(storageClear(board,route.reduce((state,id)=>storageStep(board,state,{kind:'take',id}),emptyStorageBoard()))).toBe(true);
  peaks.push(minimumSevenSlots(board));
 }
 expect(ids.size).toBe(6);
 expect(peaks).toEqual([6,6,7,7,7,6]);
 expect(clipPairs(rooftopBoard('lamp',0))).toHaveLength(2);
});

it('冷恢复保留已做部件，拒绝让完成过的局再发一次部件',()=>{
 const board=rooftopBoard('tent',1),id=createStorageSolver(board).solve()![0];
 const run={craft:'tent',step:1,challengeId:'challenge-3',events:[{kind:'take',id}],elapsedMs:1500};
 const saved={version:1,parts:{tent:1,lamp:0},selected:'tent',run};
 expect(parseRooftopData(saved,3)).toEqual(saved);
 expect(parseRooftopData({...saved,parts:{tent:2,lamp:0}},3)).toEqual({version:1,parts:{tent:2,lamp:0},selected:'tent'});
 expect(parseRooftopData(saved,2).run).toBeUndefined();
});
