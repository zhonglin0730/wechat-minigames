import {describe,it,expect,vi} from 'vitest';
import {calmSamples} from '../src/content/calm-samples';
import {challengeSamples} from '../src/content/challenge-samples';
import {midgameSamples} from '../src/content/midgame-samples';
import {playableSamples} from '../src/content/playable-samples';
import {consecutiveClearMetrics} from '../src/analysis/calm-samples';
import {freeTailWitness} from '../src/analysis/challenge-samples';
import {validateWholeLevel,recordAddress} from '../src/core/content';
import {available,auditOrders,obstruction,solve,tryRemove} from '../src/core/game';
import {dependencyAudit,exposureAudit,silhouetteSimilarity} from '../src/analysis/regular-samples';
import {combAudit,reasonAudit} from '../src/analysis/midgame-samples';
import {createProduct} from '../src/render/product';
import {createHitMap} from '../src/render/hit';
import {boardPoint} from '../src/render/layout';
import {parseProgress,type Progress} from '../src/core/progress';
import {emptyWholeProgress} from '../src/core/whole-run';
import type {CanvasContext} from '../src/render/types';

function boot(index:number,raw?:Progress,definition=calmSamples[index],definitions=playableSamples){
 let now=0,durable:Progress|undefined;const noop=()=>{},ctx={createLinearGradient:()=>({addColorStop:noop})} as unknown as CanvasContext;
 for(const k of ['save','restore','translate','rotate','scale','fillRect','strokeRect','clearRect','clip','beginPath','closePath','fill','stroke','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','setLineDash','drawImage','fillText'] as const)(ctx[k] as unknown)=noop;
 const save=vi.fn((p:Progress)=>{durable=structuredClone(p);return true;}),catalogIndex=definitions.findIndex(s=>s.id===definition.id),app=createProduct(ctx,{art:{status:'failed',images:{},failed:[]},progress:parseProgress(raw,{},'off',definition.stages.length),save,now:()=>now,serverDay:()=>'2026-11-05',sound:{enabled:false,unlock:noop,play:noop}},definition.stages.map(s=>s.level),{definition,index:catalogIndex,count:definitions.length,definitions,progress:emptyWholeProgress()});
 app.resize(320,844,8,8);app.activate('start');
 function tap(id:string){const s=app.state(),p=createHitMap(s.ribbons,new Set(s.removed)).point(id),q=boardPoint(p.x,p.y,s.layout);app.pointerDown(1,q.x,q.y);app.pointerUp(1,q.x,q.y);}
 function tick(dt=241){now+=dt;app.draw(now);}
 function clear(){while(app.state().available.length){const id=app.state().available.at(-1)!;tap(id);expect(app.state().removed).toContain(id);}}
 function wrong(n:number){const s=app.state(),blocked=s.ribbons.filter(r=>!s.removed.includes(r.id)&&!s.available.includes(r.id)).slice(0,n);expect(blocked).toHaveLength(n);for(const r of blocked)tap(r.id);}
 return {app,tap,tick,clear,wrong,save,durable:()=>structuredClone(durable!)};
}
const boards=calmSamples.flatMap(s=>s.stages),oldBoards=playableSamples.slice(0,10).flatMap(s=>s.stages);
const expected=[{states:625,entries:4,covered:8,exit:0},{states:432,entries:7,covered:3,exit:0},{states:516,entries:3,covered:0,exit:7}];
it('仅在旧十关之后追加R1/R2，冻结12及10＋10预算，内部号不冒充进度',()=>{
 expect(playableSamples.map(s=>s.id)).toEqual(['T1','T2','O1','O2','O3','M1','M2','M3','C1','C2','R1','R2']);expect(calmSamples.map(s=>s.stages.map(t=>t.level.ribbons.length))).toEqual([[12],[10,10]]);expect(boards.map(s=>s.level.id)).toEqual([1401,1402,1403]);
 for(const sample of calmSamples){expect(validateWholeLevel(sample)).toEqual([]);expect(sample.rulesPolicy).toBeUndefined();expect(sample.progressSlot).toBe('roll-it-clean:save:samples:v1.1');expect(sample.stages.length).toBe(sample.id==='R1'?1:2);}
});
for(const [i,stage] of boards.entries())describe(stage.stageId,()=>{
 it('每幕有真实浅层阻挡，穷举所有合法顺序均可清空，入口明显松于M/C且单入口占比更低',()=>{
  const d=dependencyAudit(stage.level),n=stage.level.ribbons.length;expect(solve(stage.level)).toHaveLength(n);expect(auditOrders(stage.level)).toEqual({safe:true,states:expected[i].states});expect(d.depthEdges).toBe(1);expect(d.initialEntries).toHaveLength(expected[i].entries);expect(d.initialAvailableRatio).toBeGreaterThanOrEqual(.3);expect(d.initialAvailableRatio).toBeLessThan(1);expect(d.deadStates).toBe(0);expect(d.entryHistogram[0]).toBe(1);expect(Object.values(d.entryHistogram).reduce((sum,k)=>sum+k,0)).toBe(d.reachableStates);expect(d.singleEntryStateRatio).toBe((d.entryHistogram[1]??0)/(d.reachableStates-1));
  expect(reasonAudit(stage.level).counts).toEqual({available:expected[i].entries,covered:expected[i].covered,exit:expected[i].exit,both:0});expect(combAudit(stage.level).dominantSpines).toEqual([]);
  for(const other of [...midgameSamples,...challengeSamples].flatMap(s=>s.stages)){const c=dependencyAudit(other.level);expect(d.depthEdges).toBeLessThan(c.depthEdges);expect(d.initialAvailableRatio).toBeGreaterThan(c.initialAvailableRatio);expect(d.singleEntryStateRatio).toBeLessThan(c.singleEntryStateRatio);}
 });
 for(const width of [320,390,460])it(`${width}px所有卷端含受阻目标达到12/24 CSS px、50%暴露`,()=>{const e=exposureAudit(stage.level,width,width===460?900:844);expect(e.targets).toHaveLength(stage.level.ribbons.length);expect(e.minAlongCssPx).toBeGreaterThanOrEqual(12);expect(e.minAcrossCssPx).toBeGreaterThanOrEqual(24);expect(e.minVisibleFraction).toBeGreaterThanOrEqual(.5);expect(e.targets.every(t=>t.ownsPoint)).toBe(true);});
});
it('R1四片独立浅结，每个入口真实释放两条，玩家可任选片区',()=>{const level=boards[0].level;for(const key of available(level,new Set())){const change=tryRemove(level,key.id,new Set());expect(change.unlocked).toHaveLength(2);expect(change.unlocked.every(id=>obstruction(level,id,new Set()).covered.map(r=>r.id).includes(key.id))).toBe(true);expect(available(level,change.removed)).toHaveLength(5);}});
it('R2首幕是三个短释放，第二幕一次新释放七条且剩余九条同时可卷，尾段反序也可清空',()=>{
 const first=dependencyAudit(boards[1].level),level=boards[2].level,release=freeTailWitness(level,'release',7)!;expect(first.maxRelease).toBe(1);expect(release).not.toBeNull();expect(release.before).toEqual([]);expect(release.newlyReleased).toHaveLength(7);expect(release.tailSize).toBe(9);
 const gate=level.ribbons.find(r=>r.id==='release')!;expect(gate.length).toBe(65);for(const id of release.newlyReleased){const reason=obstruction(level,id,new Set());expect(reason.covered).toEqual([]);expect(reason.path.map(r=>r.id)).toEqual(['release']);}
 let removed=new Set(['release']);for(const id of [...release.tail].reverse()){const change=tryRemove(level,id,removed);expect(change.ok).toBe(true);removed=change.removed;}expect(removed.size).toBe(10);
});
for(const [index,sample] of calmSamples.entries())describe(sample.id,()=>{
 it('真实确认链三错失败→一次续玩2次→清空，跨幕与恢复保留误卷/连击/提示/凭证，不发正式奖励',()=>{
  let t=boot(index);t.app.useHint();t.wrong(3);expect(t.app.state().screen).toBe('failure');const challenge=t.app.state().challengeId;t.app.activate('free-continue');expect(t.app.state()).toMatchObject({screen:'playing',mistakes:{errors:3,remaining:2,continueUsed:true},hint:{used:true}});
  for(let stage=0;stage<sample.stages.length;stage++){
   if(stage){const before=t.app.state(),r=boot(index,t.durable());expect(r.app.state().snapshot).toEqual(before.snapshot);expect(r.app.state().progress.continueData).toEqual(before.progress.continueData);expect(r.app.state()).toMatchObject({challengeId:challenge,snapshotDiagnostic:{restored:true,writeBlocked:false},mistakes:{errors:3,remaining:2,continueUsed:true},hint:{used:true}});expect(r.save).not.toHaveBeenCalled();expect(r.app.useHint()).toBe(false);t=r;}
   t.clear();const complete=t.app.state();if(stage<sample.stages.length-1){t.tick();expect(t.app.state()).toMatchObject({screen:'playing',removed:[],score:complete.score,combo:complete.combo,maxCombo:complete.maxCombo,mistakes:{errors:3,remaining:2,continueUsed:true},hint:{used:true}});expect(t.app.state().progress.continueData).toEqual(complete.progress.continueData);}
  }
  t.tick(361);const n=index===0?12:20,s=t.app.state();expect(s).toMatchObject({screen:'win',score:50*n*(n+1),combo:n,mistakes:{errors:3,remaining:2,continueUsed:true},progress:{bests:{},currentLevel:1,unlockedLevel:1}});expect(s.whole!.events).toHaveLength(sample.stages.length+1);expect(s.whole!.events.every(e=>e.levelId===sample.id)).toBe(true);expect(Object.keys(s.whole!.progress.bests)).toEqual([recordAddress(sample).key]);expect(Object.keys(s.progress.continueData.requests)).toHaveLength(1);
 });
 it('续玩后再次用尽即失败，冷恢复与重复点击不能刷新名额',()=>{const t=boot(index);t.app.useHint();t.wrong(3);t.app.activate('free-continue');for(let stage=0;stage<sample.stages.length-1;stage++){t.clear();t.tick();}t.wrong(2);const s=t.app.state();expect(s).toMatchObject({screen:'failure',mistakes:{errors:5,remaining:0,continueUsed:true,canContinue:false}});expect(s.controls.map(c=>c.id)).not.toContain('free-continue');const r=boot(index,t.durable());expect(r.app.state().snapshot).toEqual(s.snapshot);r.app.activate('free-continue');expect(r.app.state().mistakes.remaining).toBe(0);expect(Object.keys(r.app.state().progress.continueData.requests)).toHaveLength(1);});
});
it('未用续玩跨R2切幕保留，第二幕首次失败可以恢复2次',()=>{const t=boot(1);t.clear();t.tick();expect(t.app.state().mistakes).toMatchObject({remaining:3,errors:0,continueUsed:false});t.wrong(3);t.app.activate('free-continue');expect(t.app.state()).toMatchObject({screen:'playing',mistakes:{remaining:2,errors:3,continueUsed:true}});});
it('R2出口短释放后正连击、1次剩余机会与唯一续玩凭证冷恢复不回放',()=>{
 let t=boot(1);t.app.useHint();t.wrong(3);t.app.activate('free-continue');t.clear();t.tick();t.wrong(1);expect(t.app.state().feedback.blocked?.reason).toBe('exit');t.tap('release');const before=t.app.state();expect(before.available).toHaveLength(9);expect(before).toMatchObject({combo:1,mistakes:{errors:4,remaining:1}});const r=boot(1,t.durable());expect(r.app.state().snapshot).toEqual(before.snapshot);expect(r.app.state().progress.continueData).toEqual(before.progress.continueData);expect(r.save).not.toHaveBeenCalled();t=r;t.clear();t.tick(361);expect(t.app.state()).toMatchObject({screen:'win',score:11000,combo:10,maxCombo:10,mistakes:{errors:4,remaining:1,continueUsed:true}});
});
it('旧十关目录生成的C幕内快照，在追加R后按原目录身份恢复',()=>{const old=playableSamples.slice(0,10),t=boot(0,undefined,challengeSamples[1],old);t.app.useHint();t.tap(t.app.state().available[0]);const before=t.app.state().snapshot,r=boot(0,t.durable(),challengeSamples[1]);expect(r.app.state().snapshot).toEqual(before);expect(r.app.state().snapshotDiagnostic).toMatchObject({restored:true,writeBlocked:false});expect(r.save).not.toHaveBeenCalled();});
it('连卷指标区分已可卷与刚释放；误卷和切幕断开相邻对，冷恢复不虚增输入',()=>{
 const a=(stageId:string,id:string,availableBefore:string[],successful=true)=>({stageId,id,availableBefore,successful});
 expect(consecutiveClearMetrics([a('s1','key',['key','free']),a('s1','base',['base','free']),a('s1','free',['free']),a('s1','blocked',[],false),a('s1','last',['last']),a('s2','first',['first'])])).toEqual({successfulClears:5,eligiblePairs:2,consecutiveAvailableClears:1,ratio:.5,clearsNeedingRelease:1,longestConsecutiveAvailableClears:2});expect(consecutiveClearMetrics([]).ratio).toBeNull();
});
for(let i=0;i<boards.length;i++)for(const other of [...oldBoards,...boards.slice(0,i)])it(`${boards[i].stageId}/${other.stageId}联合纸面8向最大IoU低于0.70`,()=>{expect(silhouetteSimilarity(boards[i].level,other.level)).toBeLessThan(.7);});
