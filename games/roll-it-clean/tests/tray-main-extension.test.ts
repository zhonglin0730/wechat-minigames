import { expect, it } from 'vitest';
import { mainTimeLimitMs } from '../src/core/main-tray';
import { trayMainLevels } from '../src/content/tray-main';
import { auditMainlineDifficulty } from '../scripts/mainline-difficulty';
import { kraftCovers, tryRemove, validateLevel, type Level } from '../src/core/game';
import { createStorageSolver, emptyStorageBoard, storageAvailable, storageClear, storageStep, storageTakeFits, type StorageBoard } from '../src/core/storage-game';
import { createHitMap } from '../src/render/hit';

// 七格、无辅助、忽略倒计时。最后三列是随机、优先凑同色、看下一手的通过率（万分比）。
// 前四列为关卡、最少取卷数、可达盘面数、首次死局盘面数。
const expected = [
 [1,3,8,0,10000,10000,10000],
 [2,6,15,0,10000,10000,10000],
 [3,12,52,1,8417,10000,10000],
 [4,12,88,7,7495,10000,10000],
 [5,15,38,4,7373,10000,10000],
 [6,12,178,12,6673,10000,10000],
 [7,15,144,12,6095,10000,10000],
 [8,15,32,2,5322,10000,10000],
 [9,15,126,13,4448,10000,10000],
 [10,15,116,11,4440,10000,10000],
 [11,15,71,11,4402,10000,10000],
 [12,18,225,21,4397,10000,10000],
 [13,21,137,7,4368,10000,10000],
 [14,18,136,16,4304,9639,9791],
 [15,18,245,31,4279,9068,9972],
 [16,18,189,18,4256,8837,9668],
 [17,15,102,14,4214,8819,9455],
 [18,18,114,8,4185,8750,9922],
 [19,24,148,4,4064,8750,9922],
 [20,21,104,5,4029,8750,9993],
 [21,21,1846,126,3894,8744,9875],
 [22,18,496,12,3863,8708,9893],
 [23,18,573,64,3818,8474,9630],
 [24,21,886,43,3817,8125,9637],
 [25,18,577,65,3767,8107,9615],
 [26,15,243,9,3713,8092,9587],
 [27,15,58,6,3708,8056,9638],
 [28,18,828,42,3646,8034,9715],
 [29,15,174,17,3632,8000,9615],
 [30,21,468,45,3451,7846,9969],
 [31,17,388,11,3378,7841,9693],
 [32,15,203,24,3369,7778,9782],
 [33,18,495,45,3253,7644,9868],
 [34,15,180,12,3095,7621,9819],
 [35,21,457,49,3059,7512,9316],
 [36,18,520,34,2992,7512,9844],
 [37,18,391,59,2955,7501,9781],
 [38,18,96,9,2903,7500,9844],
 [39,15,293,22,2823,7483,9774],
 [40,18,186,18,2771,7444,9818],
 [41,15,115,11,2505,7407,9558],
 [42,15,209,11,2429,7333,9790],
 [43,15,76,12,2310,7292,9623],
 [44,15,115,12,2203,7222,9195],
 [45,15,70,14,2143,7083,9491],
 [46,15,217,18,2136,7037,9738],
 [47,18,340,44,2136,7009,9713],
 [48,15,806,127,2133,6989,9908],
 [49,18,226,11,2123,6872,9493],
 [50,18,440,54,2122,6819,9529],
 [51,18,273,18,2101,6500,9698],
 [52,18,126,18,2097,6493,9055],
 [53,21,206,29,2093,6098,9541],
 [54,17,501,53,2058,6075,9872],
 [55,18,395,25,2036,6075,9422],
 [56,18,464,29,1899,6050,9528],
 [57,18,133,20,1735,6049,9539],
 [58,18,838,59,1647,5992,9288],
 [59,15,225,40,1612,5990,9629],
 [60,18,190,21,1600,5972,9651],
 [61,15,456,56,1591,5972,9091],
 [62,15,139,20,1590,5694,9247],
 [63,18,274,59,1567,5177,8740],
 [64,15,46,7,1554,5069,8770],
 [65,18,345,40,1469,5056,8757],
 [66,18,387,46,1413,5001,8774],
 [67,18,141,8,1400,5000,8750],
 [68,18,536,106,1399,4957,8639],
 [69,18,267,38,1384,4907,8809],
 [70,18,88,18,1369,4861,8722],
 [71,15,263,53,1350,4825,8713],
 [72,18,1374,237,1286,4797,8773],
 [73,18,112,28,1261,4780,8921],
 [74,18,245,37,1240,4690,8983],
 [75,21,1397,161,1193,4653,8510],
 [76,18,982,123,1136,4630,7780],
 [77,18,366,47,1061,4583,7872],
 [78,21,344,75,1037,4579,7901],
 [79,18,433,59,1019,4578,7008],
 [80,21,582,72,910,4507,6597],
 [81,20,2272,498,869,4504,7053],
 [82,21,536,96,845,4477,7192],
 [83,18,373,55,844,4439,7728],
 [84,18,311,68,830,4315,8024],
 [85,18,714,108,827,4129,8206],
 [86,18,902,176,823,4121,8238],
 [87,21,485,51,808,4111,7736],
 [88,18,187,18,786,4051,8177],
 [89,18,262,20,683,4003,8239],
 [90,21,450,86,610,3953,8266],
 [91,18,283,85,579,3876,8300],
 [92,21,1198,179,551,3874,7822],
 [93,18,522,47,539,3860,8098],
 [94,18,511,76,520,3823,7384],
 [95,21,1047,217,463,3802,7455],
 [96,21,1022,246,444,3782,6984],
 [97,18,229,33,442,3780,6999],
 [98,21,296,60,442,3652,5921],
 [99,18,421,143,366,3597,6074],
 [100,24,1002,61,281,3557,5781],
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

it('百关相邻难度同时核对随手取卷、优先凑色、看下一手和每次操作的时间',()=>{
 expect(expected.map(row=>row[0])).toEqual(Array.from({length:100},(_,i)=>i+1));
 for(let i=1;i<expected.length;i++){
  const [id,moves,,,chance,matching,lookahead]=expected[i];
  const [priorId,priorMoves,,,priorChance,priorMatching,priorLookahead]=expected[i-1];
  expect(chance,`第 ${id} 关随手取卷`).toBeLessThanOrEqual(priorChance);
  expect(matching,`第 ${id} 关优先凑色`).toBeLessThanOrEqual(priorMatching);
  expect(lookahead-priorLookahead,`第 ${id} 关看下一手的难度回落`).toBeLessThanOrEqual(600);
  if(id>=10){
   expect(priorChance-chance,`第 ${id} 关随手取卷难度跳升`).toBeLessThanOrEqual(300);
   expect(priorMatching-matching,`第 ${id} 关凑色难度跳升`).toBeLessThanOrEqual(600);
   expect(mainTimeLimitMs(id)/moves-mainTimeLimitMs(priorId)/priorMoves).toBeLessThanOrEqual(50);
  }
  if(id>=11)expect(priorMoves-moves,`第 ${id} 关缩短的点击数`).toBeLessThanOrEqual([31,54].includes(id)?4:3);
 }
});

it.each(expected)('第 %i 关的几何、七格最短解、死局数和可触控卷头', async (id, steps, states, deadlocks, chance, matching, lookahead) => {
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
 expect(audit(level)).toMatchObject({moves:steps,states,deadlocks,sixSingles:0,chance,matching,lookahead});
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

it('第 6 关收掉一根横桥，同时开放左右两条取卷路线',()=>{
 const level=trayMainLevels[5], bridge='m6-11';
 const atStart=storageAvailable(level,[]).map(r=>r.id);
 expect(atStart).toEqual([bridge,'m6-12']);
 const released=tryRemove(level,bridge,new Set());
 expect(released.unlocked).toEqual(['m6-1','m6-2']);
 const [left,right]=released.unlocked.map(id=>level.ribbons.find(r=>r.id===id)!);
 expect(left.x).toBeLessThan(180);expect(right.x).toBeGreaterThan(180);
 expect(left.color).not.toBe(right.color);
});

it('第 7 关开场可从上中下三个卷头切入，牛皮卷仍由最后一根竖纸压住',()=>{
 const level=trayMainLevels[6];
 expect(storageAvailable(level,[]).map(r=>r.id)).toEqual(['m7-13','m7-14','m7-15']);
 const kraft=level.ribbons.filter(r=>r.kraft);
 expect(kraft.map(r=>r.id)).toEqual(['m7-5']);
 expect(kraftCovers(level,kraft[0]).map(r=>r.id)).toEqual(['m7-4']);
 expect(tryRemove(level,'m7-4',new Set(['m7-13','m7-14'])).unlocked).toContain('m7-5');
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
