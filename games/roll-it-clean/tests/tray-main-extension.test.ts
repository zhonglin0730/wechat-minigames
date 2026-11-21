import { expect, it } from 'vitest';
import { mainTimeLimitMs } from '../src/core/main-tray';
import { beforeHardeningTrayMainLevels, trayMainLevels } from '../src/content/tray-main';
import { auditMainlineDifficulty } from '../scripts/mainline-difficulty';
import { kraftCovers, tryRemove, validateLevel, type Level } from '../src/core/game';
import { createStorageSolver, emptyStorageBoard, storageAvailable, storageClear, storageStep, storageTakeFits, type StorageBoard } from '../src/core/storage-game';
import { createHitMap } from '../src/render/hit';

// 七格、无辅助、忽略倒计时。最后三列是随机、优先凑同色、看下一手的通过率（万分比）。
// 前四列为关卡、最少取卷数、可达盘面数、首次死局盘面数。
const expected = [
 [1,3,8,0,10000,10000,10000],
 [2,9,31,0,10000,10000,10000],
 [3,12,52,2,8292,10000,10000],
 [4,12,91,3,6986,10000,10000],
 [5,15,38,1,6134,10000,10000],
 [6,12,178,13,5485,10000,10000],
 [7,18,144,21,4725,10000,10000],
 [8,15,30,3,4258,10000,10000],
 [9,15,113,18,3763,9583,9896],
 [10,15,115,13,3467,9074,9873],
 [11,15,72,15,3188,9000,9750],
 [12,18,256,20,3098,8472,9918],
 [13,21,133,18,2845,8110,9647],
 [14,18,108,19,2600,8056,8999],
 [15,18,256,26,2457,7618,8678],
 [16,18,180,22,2221,7348,8165],
 [17,15,117,9,1935,7167,7534],
 [18,18,103,17,1709,6667,7292],
 [19,24,146,15,1465,6134,6749],
 [20,21,101,18,1222,5694,6876],
 [21,21,1836,325,1202,5128,7272],
 [22,18,492,45,1105,4562,6675],
 [23,18,493,76,966,4109,6507],
 [24,21,839,181,1069,3945,6994],
 [25,18,542,118,982,3676,6923],
 [26,15,231,30,1096,3598,6096],
 [27,15,50,12,1188,3472,4748],
 [28,18,802,113,1198,3472,5126],
 [29,15,161,32,1072,3472,5311],
 [30,21,417,90,1006,3383,5479],
 [31,17,384,75,943,3376,5904],
 [32,15,201,43,907,3322,5508],
 [33,18,494,85,826,3322,5630],
 [34,15,180,28,928,3268,5782],
 [35,21,416,76,946,3238,5734],
 [36,18,572,51,1093,3191,5822],
 [37,18,424,56,944,3166,5888],
 [38,18,92,9,743,3151,6434],
 [39,15,295,35,794,3000,5781],
 [40,18,187,30,842,3000,5542],
 [41,15,111,18,649,2905,4830],
 [42,15,184,21,618,2823,5055],
 [43,15,64,13,412,2813,5247],
 [44,15,109,19,524,2778,5001],
 [45,15,93,13,584,2716,5582],
 [46,15,168,34,623,2674,5588],
 [47,18,349,55,721,2649,5080],
 [48,15,743,174,578,2633,5458],
 [49,18,221,25,567,2590,4698],
 [50,18,394,88,468,2575,4447],
 [51,18,280,25,310,2559,4457],
 [52,18,94,22,388,2552,4513],
 [53,21,338,36,403,2533,5079],
 [54,17,487,79,302,2508,5567],
 [55,18,339,94,356,2507,5987],
 [56,18,379,117,326,2494,6328],
 [57,18,122,36,97,2451,6032],
 [58,18,793,237,167,2440,5438],
 [59,15,221,70,294,2426,5598],
 [60,18,171,33,246,2407,5450],
 [61,15,429,106,245,2345,4827],
 [62,15,102,29,298,2344,4353],
 [63,18,295,43,406,2317,4367],
 [64,15,37,9,538,2292,4580],
 [65,18,352,30,518,2271,4386],
 [66,18,419,69,301,2241,4376],
 [67,18,142,15,367,2213,4700],
 [68,18,489,144,466,2192,4663],
 [69,18,258,61,396,2177,3754],
 [70,18,103,10,364,2164,3693],
 [71,15,221,73,387,2146,4234],
 [72,18,1060,413,243,2144,4756],
 [73,18,132,39,174,2106,4795],
 [74,18,234,54,311,2103,4682],
 [75,21,1199,299,317,2015,4826],
 [76,18,921,199,483,1988,4748],
 [77,18,321,83,561,1964,4758],
 [78,21,283,86,378,1901,4637],
 [79,18,287,77,237,1887,4522],
 [80,21,397,127,274,1870,4405],
 [81,20,2318,524,222,1830,4848],
 [82,21,555,89,396,1785,5007],
 [83,18,332,82,343,1779,4395],
 [84,18,323,141,68,1773,4592],
 [85,18,471,183,43,1772,4271],
 [86,18,888,270,141,1771,4105],
 [87,21,443,98,195,1769,3874],
 [88,18,184,23,240,1753,4185],
 [89,18,216,69,18,1740,4006],
 [90,21,528,121,88,1739,4138],
 [91,18,358,90,126,1722,4438],
 [92,21,1179,225,208,1631,4603],
 [93,18,476,173,211,1625,4413],
 [94,18,504,239,53,1583,4138],
 [95,21,1069,235,99,1578,4268],
 [96,21,1186,258,95,1556,4744],
 [97,18,222,60,58,1553,4573],
 [98,21,275,72,109,1552,4249],
 [99,18,548,155,46,1500,4299],
 [100,24,931,199,141,1467,4162],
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
  expect(chance-priorChance,`第 ${id} 关随机取卷回升`).toBeLessThanOrEqual(180);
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

it.each([20,30,40,50,60,70,80,90])('第 %i 关后十关的优先凑色通过率至多为旧版的一半',offset=>{
 const baseline=beforeHardeningTrayMainLevels.slice(offset,offset+10).reduce((total,level)=>total+auditMainlineDifficulty(level).matching,0);
 const matching=expected.slice(offset,offset+10).reduce((total,row)=>total+row[5],0);
 expect(matching).toBeLessThanOrEqual(baseline/2);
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
