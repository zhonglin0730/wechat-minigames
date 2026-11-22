import { expect, it } from 'vitest';
import { mainTimeLimitMs } from '../src/core/main-tray';
import { beforeHardeningTrayMainLevels, trayMainLevels } from '../src/content/tray-main';
import { chapterBreathingMs } from '../src/content/paper-chapters';
import { auditMainlineDifficulty } from '../scripts/mainline-difficulty';
import { kraftCovers, tryRemove, validateLevel, type Level } from '../src/core/game';
import { createStorageSolver, emptyStorageBoard, storageAvailable, storageClear, storageStep, storageTakeFits, type StorageBoard } from '../src/core/storage-game';
import { createHitMap } from '../src/render/hit';

// 七格、无辅助。依次为关卡、最少点卷、可达盘面、首次死局、
// 三种模拟通过率（万分比）、通关至少占用格数、最早打包步数。
const expected = [
 [1,3,8,0,10000,10000,10000,2,3],
 [2,9,31,0,10000,10000,10000,4,5],
 [3,12,52,2,8292,10000,10000,4,5],
 [4,12,91,3,6986,10000,10000,5,5],
 [5,15,38,1,6134,10000,10000,6,6],
 [6,15,64,13,5437,10000,10000,6,7],
 [7,18,144,21,4725,10000,10000,6,6],
 [8,15,30,3,4258,10000,10000,6,7],
 [9,15,123,14,3650,9514,9973,5,6],
 [10,15,118,9,3322,9120,9947,5,5],
 [11,15,72,15,3188,9000,9750,6,5],
 [12,18,134,21,3054,8542,9909,6,7],
 [13,21,133,18,2845,8110,9647,5,4],
 [14,18,108,19,2600,8056,8999,5,5],
 [15,18,256,26,2457,7618,8678,6,4],
 [16,18,185,21,2182,7348,8165,5,4],
 [17,15,117,9,1935,7167,7534,5,4],
 [18,18,98,18,1700,6667,7292,6,5],
 [19,24,146,15,1465,6168,6896,5,6],
 [20,21,101,18,1222,5694,6876,5,5],
 [21,21,1749,411,1250,5109,6723,5,3],
 [22,18,492,45,1105,4562,6675,6,3],
 [23,17,259,44,949,4492,6677,5,4],
 [24,21,832,184,1033,3932,6422,5,3],
 [25,18,574,100,1110,3335,5981,6,3],
 [26,15,239,24,1168,3236,5865,6,4],
 [27,15,54,10,1262,3287,5687,6,6],
 [28,18,784,111,1143,3032,5630,6,3],
 [29,15,178,27,1210,3000,5584,5,3],
 [30,21,466,64,1181,3027,5564,6,5],
 [31,17,381,131,923,3042,5394,6,3],
 [32,15,223,49,935,3145,5249,5,3],
 [33,18,497,53,966,3248,5151,6,3],
 [34,15,166,40,797,2898,5200,6,6],
 [35,21,389,111,641,2907,5124,5,4],
 [36,18,485,96,562,2956,4971,5,4],
 [37,18,395,122,289,3006,4830,5,3],
 [38,18,91,17,211,3003,4854,6,7],
 [39,15,285,69,250,3000,4555,5,6],
 [40,18,185,59,350,2681,4595,6,4],
 [41,15,105,11,446,2662,4452,5,5],
 [42,13,65,12,530,2611,4387,6,4],
 [43,15,65,18,577,2593,4376,6,7],
 [44,15,112,19,672,2431,4375,5,6],
 [45,15,75,22,683,2392,4372,6,5],
 [46,15,190,43,631,2431,4319,5,6],
 [47,18,308,76,380,2384,4418,6,3],
 [48,15,671,205,391,2494,4223,5,5],
 [49,18,204,62,348,2319,4285,6,3],
 [50,18,453,49,319,2362,4181,5,3],
 [51,18,282,43,280,2330,4192,5,3],
 [52,18,100,29,294,2214,4233,6,5],
 [53,21,290,47,153,2156,4271,5,3],
 [54,17,375,118,37,2215,4269,6,3],
 [55,18,271,106,56,2193,4261,6,6],
 [56,16,393,145,62,2092,4277,5,4],
 [57,18,130,29,152,2060,4265,5,6],
 [58,18,718,313,30,2168,4229,6,5],
 [59,15,224,77,104,2021,4287,5,6],
 [60,18,129,53,29,2004,4238,6,6],
 [61,15,371,95,122,1837,4260,5,4],
 [62,15,116,40,71,1823,4281,6,7],
 [63,18,279,103,112,1849,4161,6,3],
 [64,15,36,12,143,1875,4033,6,7],
 [65,18,326,129,171,1851,4004,6,3],
 [66,18,404,64,181,1834,3975,5,3],
 [67,18,149,20,270,1597,4101,5,6],
 [68,18,473,150,73,1549,4193,5,4],
 [69,18,234,67,54,1519,4192,5,6],
 [70,18,80,27,124,1319,4299,6,3],
 [71,15,227,80,98,1420,4223,5,4],
 [72,18,1117,444,72,1539,4145,6,4],
 [73,18,133,36,87,1609,4079,6,6],
 [74,18,220,85,143,1438,4096,6,6],
 [75,21,990,379,6,1356,4190,5,4],
 [76,18,852,242,41,1384,4130,5,5],
 [77,18,308,85,89,1323,4089,5,5],
 [78,21,282,70,136,1366,4044,6,4],
 [79,18,316,105,81,1380,4026,5,5],
 [80,21,422,147,91,1356,4019,5,5],
 [81,20,2282,522,118,1343,3954,5,3],
 [82,21,324,83,94,1306,3867,6,7],
 [83,18,320,87,181,1251,3872,6,4],
 [84,16,173,57,68,1356,3808,6,5],
 [85,18,486,174,66,1313,3835,5,5],
 [86,18,720,327,55,1316,3836,5,4],
 [87,21,439,202,44,1386,3724,6,4],
 [88,18,149,63,27,1404,3705,6,4],
 [89,18,235,70,31,1340,3701,6,4],
 [90,21,482,154,6,1181,3793,5,5],
 [91,18,257,89,36,1134,3809,5,6],
 [92,21,800,372,26,1238,3742,5,4],
 [93,18,416,226,16,1278,3699,6,4],
 [94,18,541,168,48,1394,3603,5,3],
 [95,19,368,111,73,1394,3585,6,3],
 [96,21,1177,219,70,1334,3533,5,3],
 [97,18,180,41,135,1343,3481,5,6],
 [98,21,229,51,113,1251,3474,6,4],
 [99,18,635,193,122,1199,3415,5,4],
 [100,22,228,54,146,988,3358,6,4],
] as const;

function audit(level: Level) {
 const targets=new WeakMap<StorageBoard,ReturnType<typeof createHitMap>>();
 return auditMainlineDifficulty(level,(board,id)=>{
  let hit=targets.get(board);
  if(!hit){hit=createHitMap(level.ribbons,new Set(board.removed));targets.set(board,hit);}
  const point=hit.point(id);
  expect(hit.pick(point.x,point.y)?.ribbon.id).toBe(id);
 });
}

it('百关相邻难度同时检查三种策略、收纳压力和每步时限',()=>{
 expect(expected.map(row=>row[0])).toEqual(Array.from({length:100},(_,i)=>i+1));
 for(let i=1;i<expected.length;i++){
  const [id,moves,,,chance,matching,lookahead,minPeak,firstPack]=expected[i];
  const [priorId,priorMoves,,,priorChance,priorMatching,priorLookahead]=expected[i-1];
  const randomChange=chance-priorChance,matchChange=matching-priorMatching,planChange=lookahead-priorLookahead;
  expect(randomChange,`第 ${id} 关随机取卷回升`).toBeLessThanOrEqual(100);
  expect(matchChange,`第 ${id} 关优先凑色回升`).toBeLessThanOrEqual(120);
  expect(planChange,`第 ${id} 关看下一手通过率回升`).toBeLessThanOrEqual(160);
  // 预判开路与配色的权重高于随手点击，仍分别约束三种通过率。
  expect(randomChange+2*matchChange+3*planChange,`第 ${id} 关整体难度回落`).toBeLessThanOrEqual(0);
  if(id>=5)expect(minPeak,`第 ${id} 关最低留格压力`).toBeGreaterThanOrEqual(id<=8?6:5);
  if(id>=5)expect(firstPack,`第 ${id} 关最早打包`).toBeGreaterThanOrEqual(3);
  if(id>=6){
   const basePace=(level:number,count:number)=>(mainTimeLimitMs(level)-chapterBreathingMs(level))/count;
   const floorExtra=Math.max(0,45000/moves-3000);
   expect(basePace(id,moves)-basePace(priorId,priorMoves)).toBeLessThanOrEqual(50+floorExtra);
  }
  if(id>=10){
   expect(-randomChange,`第 ${id} 关随手取卷难度跳升`).toBeLessThanOrEqual(330);
   expect(-matchChange,`第 ${id} 关凑色难度跳升`).toBeLessThanOrEqual(650);
   expect(-planChange,`第 ${id} 关预判难度跳升`).toBeLessThanOrEqual(1400);
  }
  if(id>=11)expect(priorMoves-moves,`第 ${id} 关缩短的点击数`).toBeLessThanOrEqual([31,54].includes(id)?4:3);
 }
 for(let i=10;i<expected.length;i+=10){
  const prior=expected.slice(i-10,i),next=expected.slice(i,i+10);
  for(const column of [5,6] as const){
   expect(next.reduce((sum,row)=>sum+row[column],0),`第 ${i+1}–${i+10} 关组难度`)
    .toBeLessThanOrEqual(prior.reduce((sum,row)=>sum+row[column],0));
  }
 }
});

it.each([21,41,61,81])('第 %i 关起三步缩短宽限，手作与章末回到基础节奏',start=>{
 expect([0,1,2].map(i=>chapterBreathingMs(start+i))).toEqual([6000,4000,2000]);
 for(const offset of [4,9,14,18,19])expect(chapterBreathingMs(start+offset)).toBe(0);
});

it('第 42 关的章节宽限叠加在 45 秒保底上',()=>{
 expect(mainTimeLimitMs(42)).toBe(49000);
});

it.each([20,30,40,50,60,70,80,90])('第 %i 关后十关的优先凑色通过率至多为旧版的一半',offset=>{
 const baseline=beforeHardeningTrayMainLevels.slice(offset,offset+10).reduce((total,level)=>total+auditMainlineDifficulty(level).matching,0);
 const matching=expected.slice(offset,offset+10).reduce((total,row)=>total+row[5],0);
 expect(matching).toBeLessThanOrEqual(baseline/2);
});

it.each(expected)('第 %i 关的几何、七格最短解、死局数和可触控卷头', async (id, steps, states, deadlocks, chance, matching, lookahead, minPeak, firstPack) => {
 // 每关穷举之间让出一次事件循环，避免连续验满百关时阻塞测试进度回传。
 await new Promise(resolve=>setTimeout(resolve,0));
 const level = trayMainLevels[id - 1];
 expect(level.id).toBe(id);
 expect(validateLevel(level)).toEqual([]);
 expect(new Set(level.ribbons.map(ribbon => ribbon.z)).size).toBe(level.ribbons.length);
 expect(mainTimeLimitMs(id)/1000).toBeGreaterThanOrEqual(45);
 expect(mainTimeLimitMs(id)/1000).toBeLessThanOrEqual(120);
 for (const ribbon of level.ribbons.filter(ribbon => ribbon.kraft)) {
  expect(kraftCovers(level, ribbon)).not.toHaveLength(0);
 }
 const route = createStorageSolver(level).solve([], 7);
 // 每条都要取完，每个回形针省一次点击。
 expect(route).toHaveLength(steps);
 const cleared = route!.reduce((board, id) => storageStep(level, board, {kind:'take', id}), emptyStorageBoard());
 expect(storageClear(level, cleared)).toBe(true);
 expect(audit(level)).toMatchObject({moves:steps,states,deadlocks,sixSingles:0,chance,matching,lookahead,minPeak,firstPack});
}, 30_000); // 第 81 关遍历两千余个盘面的所有可点击卷头。

it('第 15 关至少六格解，开局连续三卷无法直接打包',()=>{
 const {moves,firstPack,minPeak}=auditMainlineDifficulty(trayMainLevels[14]);
 expect(moves).toBeGreaterThanOrEqual(18);
 expect(firstPack).toBeGreaterThanOrEqual(4);
 expect(minPeak).toBeGreaterThanOrEqual(6);
});

it('第 11 关横纸卷走后，左右两边各有能通关的走法',()=>{
 const level=trayMainLevels[10],solver=createStorageSolver(level);
 const bridge='m11-6',opened=tryRemove(level,bridge,new Set());
 expect(opened.unlocked).toEqual(['m11-5','m11-7','m11-11']);
 for(const id of ['m11-5','m11-7'])expect(solver.solve([bridge,id])).toHaveLength(13);
});

it('第 13 关还剩两格时，可先凑一包再揭盒，也可揭盒后处理满架风险',()=>{
 const level=trayMainLevels[12],solver=createStorageSolver(level);
 const take=(board:StorageBoard,n:number)=>storageStep(level,board,{kind:'take',id:`m13-${n}`});
 const fork=[18,15,20,21,8].reduce(take,emptyStorageBoard());
 const kraft=level.ribbons[2];
 expect(kraftCovers(level,kraft).filter(r=>!fork.removed.includes(r.id)).map(r=>r.id)).toEqual(['m13-13']);
 expect(fork.tray).toHaveLength(5);
 const pack=take(fork,19),reveal=take(fork,13);
 expect(pack.tray).toHaveLength(3);
 expect(reveal.tray).toHaveLength(6);
 expect(storageAvailable(level,reveal.removed)).toContain(kraft);
 for(const route of [pack,reveal])expect(solver.solve(route.removed)).not.toBeNull();
});

it('第 20 关可在最后一格打包回到四格，余盘仍可清完',()=>{
 const level=trayMainLevels[19],solver=createStorageSolver(level);
 const take=(board:StorageBoard,n:number)=>storageStep(level,board,{kind:'take',id:`m20-${n}`});
 const fork=[19,20,8,10,9,21].reduce(take,emptyStorageBoard());
 expect(fork.tray).toHaveLength(6);
 const packed=take(fork,14);
 expect(packed.packed).toBe(fork.packed+1);
 expect(packed.tray).toHaveLength(4);
 expect(solver.solve(packed.removed)).toHaveLength(14);
});

it('第 21 关三个直接可及的朱橘卷连收后立刻扎出第一包', () => {
 const level = trayMainLevels[20];
 const immediatePicks = ['m21-1','m21-2','m21-3'];
 const available = storageAvailable(level, []);
 expect(available.filter(ribbon => ribbon.color === 0).map(ribbon => ribbon.id)).toEqual(immediatePicks);
 const firstBundle = immediatePicks.reduce((board, id) => storageStep(level, board, {kind:'take', id}), emptyStorageBoard());
 expect(firstBundle).toMatchObject({packed:1, tray:[], capacity:7});
 expect(storageClear(level, firstBundle)).toBe(false);
});

it('第 6 关分两步开左右两路，比第 5 关晚一手打包',()=>{
 const level=trayMainLevels[5], bridge='m6-11',lower='m6-14';
 const atStart=storageAvailable(level,[]).map(r=>r.id);
 expect(atStart).toEqual([bridge,'m6-12']);
 expect(tryRemove(level,bridge,new Set()).unlocked).toEqual(['m6-2']);
 const released=tryRemove(level,bridge,new Set([lower]));
 expect(released.unlocked).toEqual(['m6-1','m6-2']);
 const [left,right]=released.unlocked.map(id=>level.ribbons.find(r=>r.id===id)!);
 expect(left.x).toBeLessThan(180);expect(right.x).toBeGreaterThan(180);
 expect(left.color).not.toBe(right.color);
 const fifth=auditMainlineDifficulty(trayMainLevels[4]),sixth=auditMainlineDifficulty(level);
 expect(sixth).toMatchObject({moves:15,firstPack:fifth.firstPack+1,minPeak:6});
 expect(sixth.chance).toBeLessThan(fifth.chance);
});

it('第 7 关开场可从上中下三个卷头切入，牛皮卷仍由最后一根竖纸压住',()=>{
 const level=trayMainLevels[6];
 expect(storageAvailable(level,[]).map(r=>r.id)).toEqual(['m7-13','m7-14','m7-15']);
 const kraft=level.ribbons.filter(r=>r.kraft);
 expect(kraft.map(r=>r.id)).toEqual(['m7-5']);
 expect(kraftCovers(level,kraft[0]).map(r=>r.id)).toEqual(['m7-4']);
 expect(tryRemove(level,'m7-4',new Set(['m7-13','m7-14'])).ok).toBe(false);
 expect(tryRemove(level,'m7-4',new Set(['m7-13','m7-14','m7-15','m7-16'])).unlocked).toContain('m7-5');
});

it('第 10 关掀开牛皮卷后，要留一格给挡住第三卷的纸带',()=>{
 const level=trayMainLevels[9],solver=createStorageSolver(level);
 const take=(board:StorageBoard,n:number)=>storageStep(level,board,{kind:'take',id:`m10-${n}`});
 const kraft=level.ribbons.filter(r=>r.kraft);
 expect(kraft.map(r=>r.id)).toEqual(['m10-7']);
 expect(tryRemove(level,'m10-8',new Set()).unlocked).toContain('m10-7');
 const fork=[2,4,8,7,9].reduce(take,emptyStorageBoard());
 expect(fork.tray).toHaveLength(5);
 const wrong=take(fork,11),right=take(fork,6);
 expect(wrong.tray).toHaveLength(6);expect(right.tray).toHaveLength(6);
 expect(solver.solve(wrong.removed)).toBeNull();
 expect(tryRemove(level,'m10-6',new Set(fork.removed)).unlocked).toEqual(['m10-10']);
 expect(take(right,10).packed).toBe(fork.packed+1);
 expect(solver.solve(right.removed)).not.toBeNull();
});
it('第81关两次都要为露出的第三卷留格，两个同样能配成双的选项走向不同',()=>{
 const level=trayMainLevels[80], solver=createStorageSolver(level);
 const id=(n:number)=>'m81-'+n;
 const take=(board:StorageBoard,n:number)=>storageStep(level,board,{kind:'take',id:id(n)});
 const color=(key:string)=>level.ribbons.find(r=>r.id===key)!.color;
 const forks=[
  {prefix:[4,7,11,16,14],safe:15,spare:18,trap:17},
  {prefix:[4,7,11,15,16,14,18,21],safe:13,spare:17,trap:19},
 ];
 for(const {prefix,safe,spare,trap} of forks){
  const board=prefix.reduce(take,emptyStorageBoard());
  expect(board.tray).toHaveLength(5);
  for(const n of [safe,trap])expect(board.tray.filter(key=>color(key)===color(id(n)))).toHaveLength(1);
  const visible=storageAvailable(level,board.removed);
  expect(visible.map(r=>r.id)).toEqual(expect.arrayContaining([id(safe),id(spare),id(trap)]));
  expect(color(id(spare))).toBe(color(id(safe)));
  expect(visible.filter(r=>r.color===color(id(trap))).map(r=>r.id)).toEqual([id(trap)]);
  const packed=take(take(board,safe),spare), stuck=take(board,trap);
  expect(packed.packed).toBe(board.packed+1);
  expect(solver.solve(packed.removed,7)).not.toBeNull();
  expect(stuck.tray).toHaveLength(6);
  expect(solver.solve(stuck.removed,7)).toBeNull();
  expect(solver.solve(stuck.removed,8)).not.toBeNull();
 }
});

it('第81关只看下一手能否打包的玩家仍要读盘',()=>{
 const level=trayMainLevels[80], byId=new Map(level.ribbons.map(r=>[r.id,r]));
 const memo=new Map<string,number>();
 function rank(board:StorageBoard,id:string){
  const targets=level.clip?.includes(id)?level.clip:[id];
  return Math.max(...targets.map(target=>board.tray.filter(key=>byId.get(key)!.color===byId.get(target)!.color).length));
 }
 function chance(board:StorageBoard):number{
  if(storageClear(level,board))return 1;
  if(board.tray.length===7)return 0;
  const key=[...board.removed].sort().join(',');
  const known=memo.get(key);if(known!==undefined)return known;
  let best=-1,sum=0,choices=0;
  for(const r of storageAvailable(level,board.removed)){
   if(!storageTakeFits(level,board,r.id))continue;
   const next=storageStep(level,board,{kind:'take',id:r.id});
   // 两步内能否打包，只读取这一步看得见的颜色。并列选项等概率。
   const nextPack=next.tray.length<7 && storageAvailable(level,next.removed).some(target=>
    kraftCovers(level,target).every(cover=>board.removed.includes(cover.id)) && rank(next,target.id)===2);
   const inRack=rank(board,r.id);
   const score=(inRack===2?8:0)+(nextPack?4:0)+inRack;
   if(score<best)continue;
   if(score>best){best=score;choices=0;sum=0;}
   sum+=chance(next);choices++;
  }
  const value=choices?sum/choices:0;
  memo.set(key,value);
  return value;
 }
 expect(chance(emptyStorageBoard())).toBeLessThanOrEqual(.75);
});
