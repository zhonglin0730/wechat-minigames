import { build } from 'esbuild';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const out = process.env.AUDIT_OUT ?? 'artifacts/paper-v1/mainline/audit-20261110';
const limit = Number(process.env.AUDIT_STATE_LIMIT ?? 20000);
const timeLimitMs = Number(process.env.AUDIT_TIME_LIMIT_MS ?? 450000);
assert.ok(Number.isSafeInteger(limit) && limit > 0);
assert.ok(Number.isSafeInteger(timeLimitMs) && timeLimitMs > 0 && timeLimitMs <= 450000);
const compiled = await build({stdin:{contents:`export {trayMainLevels,beforeOpeningTrayMainLevels} from './src/content/tray-main'; export * from './src/core/storage-game';`, resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const {trayMainLevels,beforeOpeningTrayMainLevels,storageStep,storageAvailable,storageTakeFits,storageClear,emptyStorageBoard,createStorageSolver} = await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].contents).toString('base64')}`);
const sourceFiles = ['scripts/audit-mainline.mjs','src/content/tray-main.ts','src/content/tray-main-extension.ts','src/content/tray-campaign-curve.ts','src/content/tray-vase.ts','src/content/tray-window.ts','src/core/storage-game.ts','src/core/game.ts','src/core/geometry.ts','src/render/product.ts'];
const sources = Object.fromEntries(await Promise.all(sourceFiles.map(async path=>[path,createHash('sha256').update(await readFile(path)).digest('hex')])));

function audit(level, capacity, assists) {
  const started = performance.now();
  const solvers = new WeakMap();
  function route(board, cap=board.capacity) {
    const active=board.shuffledLevel??level;
    let solver=solvers.get(active);
    if (!solver) { solver=createStorageSolver(active); solvers.set(active,solver); }
    return solver.solve(board.removed,cap,!!board.fullMatch && cap===board.capacity);
  }
  const mask = board => level.ribbons.reduce((bits,r,i)=>bits|(board.removed.includes(r.id)?1<<i:0),0);
  function key(board) {
    if (!assists) return String(mask(board));
    const undo=[];
    for(let u=board.undo;u;u=u.previous)undo.push(u.id);
    // 得分、连击和误触不改变合法后继。保留架序与打包后撤回链。
    return JSON.stringify([mask(board),board.tray,undo,board.capacity,!!board.fullMatch,board.shuffledLevel?.ribbons.map(r=>r.color)]);
  }
  function recovery(board) {
    const prefix=[];
    for(let current=board;;) {
      const solution=route(current);
      if(solution)return [...prefix,...solution.map(id=>({kind:'take',id}))];
      if(current.capacity===7 && route(current,8)) {
        const expanded=storageStep(level,current,{kind:'expand'});
        return [...prefix,{kind:'expand'},...route(expanded).map(id=>({kind:'take',id}))];
      }
      if(!current.shuffledLevel) {
        let shuffled;
        try { shuffled=storageStep(level,current,{kind:'shuffle'}); }
        catch(error) { if(error.message!=='invalid-shuffle')throw error; }
        if(shuffled)return [...prefix,{kind:'shuffle'},...route(shuffled).map(id=>({kind:'take',id}))];
      }
      if(!current.undo)return null;
      current=storageStep(level,current,{kind:'undo'}); prefix.push({kind:'undo'});
    }
  }
  const start=emptyStorageBoard(capacity),nodes=[{board:start,parent:-1,event:null}],seen=new Set([key(start)]);
  const pending=[0];
  let truncated=false,timedOut=false,processed=0,deadlocks=0,spentDeadlocks=0,unrecoverable=0,firstDeadlock=null,firstSpent=null,counterexample=null;
  function events(index) {
    const sequence=[];
    for(let n=nodes[index];n.parent>=0;n=nodes[n.parent])sequence.push(n.event);
    return sequence.reverse();
  }
  function witness(index, recoveryPath) {
    const sequence=events(index);
    let replay=emptyStorageBoard(capacity);
    for(const event of sequence)replay=storageStep(level,replay,event);
    assert.equal(key(replay),key(nodes[index].board));
    if(recoveryPath) {
      for(const event of recoveryPath)replay=storageStep(level,replay,event);
      assert.ok(storageClear(replay.shuffledLevel??level,replay));
    } else assert.equal(recovery(replay),null);
    return {events:sequence,removed:nodes[index].board.removed,tray:nodes[index].board.tray,capacity:nodes[index].board.capacity,recovery:recoveryPath};
  }
  // DFS 优先到达打包检查点后继。达到上限仍处理已发现状态，统计均为下界。
  while(pending.length) {
    if(performance.now()-started>=timeLimitMs) { truncated=true; timedOut=true; break; }
    const index=assists?pending.pop():pending.shift(),board=nodes[index].board,solution=route(board);
    processed++;
    if(!solution) {
      deadlocks++;
      const path=recovery(board);
      firstDeadlock??=witness(index,path);
      if(board.shuffledLevel) { spentDeadlocks++; firstSpent??=witness(index,path); }
      if(!path) { unrecoverable++; counterexample??=witness(index,null); }
    }
    const active=board.shuffledLevel??level;
    if(storageClear(active,board))continue;
    const choices=[];
    // 产品在无完整解时进入死局页，不能继续取卷。
    if(solution)for(const r of storageAvailable(active,board.removed)) {
      if(!storageTakeFits(active,board,r.id))continue;
      choices.push({kind:'take',id:r.id});
    }
    if(assists) {
      if(board.undo)choices.push({kind:'undo'});
      if(board.capacity===7 && (solution || route(board,8)))choices.push({kind:'expand'});
      if(!board.shuffledLevel && (!solution || active.ribbons.length-board.removed.length>1))choices.push({kind:'shuffle'});
    }
    for(const event of choices) {
      let next;
      try { next=storageStep(level,board,event); }
      catch(error) { if(event.kind==='shuffle' && error.message==='invalid-shuffle')continue; throw error; }
      const identity=key(next);
      if(seen.has(identity))continue;
      if(nodes.length===limit) { truncated=true; continue; }
      seen.add(identity);nodes.push({board:next,parent:index,event});pending.push(nodes.length-1);
    }
  }
  return {complete:!truncated,limit,timeLimitMs,timedOut,elapsedMs:Math.round(performance.now()-started),reachableStates:nodes.length,processedStates:processed,deadlockStates:deadlocks,shuffleSpentDeadlockStates:spentDeadlocks,unrecoverableStates:unrecoverable,allHaveFreeRecovery:unrecoverable?false:truncated?null:true,firstDeadlock,firstSpent,counterexample};
}

await mkdir(out,{recursive:true});
const results=[];
for(const level of trayMainLevels) {
  const counts=Array.from({length:6},(_,color)=>level.ribbons.filter(r=>r.color===color).length);
  const row={level:level.id,ribbons:level.ribbons.length,colorCounts:counts,balanced:counts.every(n=>n%3===0),capacities:[]};
  assert.ok(row.balanced,`第 ${level.id} 关配色未凑足三卷`);
  for(const capacity of [7,8]) {
    const solution=createStorageSolver(level).solve([],capacity);
    assert.ok(solution,`第 ${level.id} 关 ${capacity} 格无解`);
    const result={capacity,solvable:!!solution,minTakeSteps:solution?.length??null,solution,unassisted:audit(level,capacity,false),withAssists:audit(level,capacity,true)};
    row.capacities.push(result);
    console.log(`关 ${level.id} / ${capacity} 格：基础 ${result.unassisted.reachableStates}，死局 ${result.unassisted.deadlockStates}，辅助 ${result.withAssists.reachableStates}${result.withAssists.complete?' 完整':' 截断'}，无恢复 ${result.withAssists.unrecoverableStates}`);
  }
  results.push(row);
  await writeFile(`${out}/audit.json`,JSON.stringify({sources,limit,method:'基础状态按已取集合合并，辅助状态另含架序、撤回检查点、容量、打乱配色和满架匹配权。死局页停止取卷。免费恢复允许撤回、扩格和本局一次打乱，不含重来。七格辅助图包含局内扩格后的八格。忽略墙钟倒计时、存储失败及动画。截断计数均为下界，null 为未知。',results},null,2));
}

// 路线图点名的实际操作见证，逐步使用运行转移核验。
const probes=[];
for(const [number,capacity,sequence,solvable] of [
  [18,8,[15,18,16,17,7,9,14,10,13,12],true],
  [18,8,[15,18,16,17,7,13,12,3,6,9],false],
  [8,7,[4,1,2,8,11,9,15,7,12,14],false]
]) {
  // 第 18 关两份留档截图来自重排难度之前，按截图对应的盘面重放。
  const historical=number===18;
  const level=(historical?beforeOpeningTrayMainLevels:trayMainLevels)[number-1],events=sequence.map(n=>({kind:'take',id:`m${number}-${n}`}));
  const board=events.reduce((s,e)=>storageStep(level,s,e),emptyStorageBoard(capacity));
  assert.equal(!!createStorageSolver(level).solve(board.removed,capacity),solvable);
  let shuffleRecovery=null;
  if(!solvable) {
    const shuffled=storageStep(level,board,{kind:'shuffle'});
    const path=createStorageSolver(shuffled.shuffledLevel).solve(shuffled.removed,capacity,!!shuffled.fullMatch);
    assert.ok(path);
    const cleared=path.reduce((s,id)=>{
      const next=storageStep(level,s,{kind:'take',id});
      assert.ok(next.tray.length<=capacity);
      return next;
    },shuffled);
    assert.ok(storageClear(shuffled.shuffledLevel,cleared));
    shuffleRecovery=[{kind:'shuffle'},...path.map(id=>({kind:'take',id}))];
  }
  probes.push({level:number,deck:historical?'before-opening':'current',capacity,events,solvable,occupied:board.tray.length,shuffleRecovery});
}
await writeFile(`${out}/probes.json`,JSON.stringify(probes,null,2));
const truncated=results.filter(r=>r.capacities.some(c=>!c.withAssists.complete)).map(r=>r.level);
const totalStates=results.reduce((sum,r)=>sum+r.capacities.reduce((n,c)=>n+c.withAssists.reachableStates,0),0);
const counterexamples=results.flatMap(r=>r.capacities.filter(c=>c.withAssists.counterexample).map(c=>`${r.level}/${c.capacity}`));
const rows=results.map(r=>{
  const pair=fn=>r.capacities.map(fn).join(' / ');
  return `| ${r.level} | ${pair(c=>c.minTakeSteps)} | ${pair(c=>c.unassisted.reachableStates)} | ${pair(c=>c.unassisted.deadlockStates)} | ${pair(c=>(c.withAssists.complete?'':'≥')+c.withAssists.reachableStates)} | ${pair(c=>(c.withAssists.complete?'':'≥')+c.withAssists.deadlockStates)} | ${pair(c=>(c.withAssists.complete?'':'≥')+c.withAssists.shuffleSpentDeadlockStates)} | ${pair(c=>c.withAssists.allHaveFreeRecovery===null?'未知':c.withAssists.allHaveFreeRecovery?'是':'否')} |`;
});
await writeFile(`${out}/summary.md`, `---
title: 主线 ${results.length} 关可解性与恢复审计
template: doc
theme: paper
lang: zh
---
本次 ${results.length} 关的七格与八格起点均可解，颜色数量均为三的倍数。辅助图共发现 ${totalStates} 个状态。无免费原地恢复路径的反例组合为 ${counterexamples.join('、')||'无'}。

## A 逐关指标

每项按七格／八格起点排列。基础图固定容量、配色，只含取卷。辅助图包含撤回、扩格、一次打乱，七格起点可转到八格。≥ 表示已截断的下界。

| 关 | 最少取卷 | 基础可达 | 基础死局 | 辅助可达 | 辅助死局 | 打乱用尽死局 | 全局免费恢复 |
|---|---|---|---|---|---|---|---|
${rows.join('\n')}

## B 审计边界与复现

状态上限为每关、每起始容量、每种图 ${limit} 个，每图时限 ${timeLimitMs/1000} 秒。辅助图存在截断的关卡为 ${truncated.join('、')||'无'}。基础图完整度、逐图耗时与 timedOut 见 audit.json。没有达到完整枚举的组合，无法判定全局免费恢复能力。

死局指剩余棋盘无法仅靠取卷清空，产品进入死局页后禁止继续取卷。撤回链止于最近打包或打乱检查点。恢复检查逐次撤回，在每个节点核验直接解、可用扩格和剩余打乱。死局页允许的这三类动作已覆盖，重来不计恢复。忽略误触与计分，它们不改变合法后继。

每条纸带都要收起一次，每对回形针双卷算一次点击。基础反例以 BFS 找到最短到达序列，辅助 DFS 见证不保证最短。audit.json 保存源码 SHA-256、逐关完整度、计数和可回放见证。firstSpent 保存打乱用尽后的死局及恢复步骤，counterexample 为 null 表示本次未发现反例。probes.json 保存旧版第 18 关截图的两种 7/8 盘面，以及当前第 8 关满架打乱的清空路径。

重跑命令为 AUDIT_OUT=artifacts/paper-v1/mainline/audit-20261110b AUDIT_STATE_LIMIT=${limit} node --max-old-space-size=6144 scripts/audit-mainline.mjs（PowerShell 用 $env: 设置环境变量）。AUDIT_TIME_LIMIT_MS 默认 450000，每个起始容量的单图最多 7.5 分钟。此次沿用 A1 状态键，未引入新的状态合并或对称约简。

## C A2 输入，按严重度排列

${truncated.length?`- P1 证据缺口。第 ${truncated.join('、')} 关辅助组合截断，所有可达状态均有恢复路径的承诺尚未获得完整证明。`:'- 所有关卡的辅助图均完整，免费恢复结论逐项见表。'}
- P2 恢复体验。一次打乱后仍有死局，逐关数量见表。已处理的此类状态都能免费恢复，复现与恢复路线见 firstSpent。打乱提供一条解，后续选择仍会影响可解性。
- P2 验收边界。倒计时、保存失败、退出冷恢复与真实触控不纳入本状态图。已有定向测试和微信桩分别记录，真人和微信真机待验。

关卡与规则使用任务开始时的源码。无恢复反例与截断状态以上述表格及 audit.json 为准。
`);
