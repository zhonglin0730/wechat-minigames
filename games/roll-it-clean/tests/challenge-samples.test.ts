import {describe,it,expect,vi} from 'vitest';
import {challengeSamples} from '../src/content/challenge-samples';
import {freeTailWitness,mixedReasonWitness} from '../src/analysis/challenge-samples';
import {midgameSamples} from '../src/content/midgame-samples';
import {playableSamples} from '../src/content/playable-samples';
import {validateWholeLevel,recordAddress} from '../src/core/content';
import {available,auditOrders,obstruction,solve} from '../src/core/game';
import {dependencyAudit,exposureAudit,silhouetteSimilarity} from '../src/analysis/regular-samples';
import {combAudit} from '../src/analysis/midgame-samples';
import {createProduct} from '../src/render/product';
import {createHitMap} from '../src/render/hit';
import {boardPoint} from '../src/render/layout';
import {parseProgress,type Progress} from '../src/core/progress';
import {emptyWholeProgress} from '../src/core/whole-run';
import type {CanvasContext} from '../src/render/types';

function boot(index:number,raw?:Progress,definition=challengeSamples[index],definitions=playableSamples){
 let now=0,durable:Progress|undefined;const noop=()=>{},ctx={createLinearGradient:()=>({addColorStop:noop})} as unknown as CanvasContext;
 for(const k of ['save','restore','translate','rotate','scale','fillRect','strokeRect','clearRect','clip','beginPath','closePath','fill','stroke','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','setLineDash','drawImage','fillText'] as const)(ctx[k] as unknown)=noop;
 const save=vi.fn((p:Progress)=>{durable=structuredClone(p);return true;}),catalogIndex=definitions.findIndex(s=>s.id===definition.id),app=createProduct(ctx,{art:{status:'failed',images:{},failed:[]},progress:parseProgress(raw,{},'off',definition.stages.length),save,now:()=>now,serverDay:()=>'2026-11-05',sound:{enabled:false,unlock:noop,play:noop}},definition.stages.map(s=>s.level),{definition,index:catalogIndex,count:definitions.length,definitions,progress:emptyWholeProgress()});
 app.resize(320,844,8,8);app.activate('start');
 function tap(id:string){const s=app.state(),p=createHitMap(s.ribbons,new Set(s.removed)).point(id),q=boardPoint(p.x,p.y,s.layout);app.pointerDown(1,q.x,q.y);app.pointerUp(1,q.x,q.y);}
 function tick(dt=241){now+=dt;app.draw(now);}
 function clear(){while(app.state().available.length){const id=app.state().available[0];tap(id);expect(app.state().removed).toContain(id);}}
 function fail(n:number){const s=app.state(),blocked=s.ribbons.filter(r=>!s.removed.includes(r.id)&&!s.available.includes(r.id)).slice(0,n);expect(blocked).toHaveLength(n);for(const r of blocked)tap(r.id);expect(app.state().screen).toBe('failure');}
 return {app,tap,tick,clear,fail,save,durable:()=>structuredClone(durable!)};
}
const boards=challengeSamples.flatMap(s=>s.stages),oldBoards=playableSamples.slice(0,8).flatMap(s=>s.stages),expected=[[43,12,2],[204,8,2],[36,11,1],[66,9,1],[671,4,1]];
it('只追加C1/C2，旧八关身份与索引不变，内部号不冒充主线进度',()=>{
 expect(playableSamples.slice(0,10).map(s=>s.id)).toEqual(['T1','T2','O1','O2','O3','M1','M2','M3','C1','C2']);expect(challengeSamples.map(s=>s.stages.map(t=>t.level.ribbons.length))).toEqual([[18,18],[16,16,16]]);
 expect(boards.map(s=>s.level.id)).toEqual([1301,1302,1303,1304,1305]);for(const sample of challengeSamples){expect(validateWholeLevel(sample)).toEqual([]);expect(sample.rulesPolicy).toBeUndefined();expect(sample.progressSlot).toBe('roll-it-clean:save:samples:v1.1');}
});
for(const [i,stage] of boards.entries())describe(stage.stageId,()=>{
 it('真实几何、全部合法顺序无死局，冻结完整深度与开局入口，不比M最紧2/18更松',()=>{const d=dependencyAudit(stage.level);expect(solve(stage.level)).toHaveLength(stage.level.ribbons.length);expect(auditOrders(stage.level)).toEqual({safe:true,states:expected[i][0]});expect(d.depthEdges).toBe(expected[i][1]);expect(d.initialEntries).toHaveLength(expected[i][2]);expect(d.initialAvailableRatio).toBeLessThanOrEqual(2/18);expect(d.deadStates).toBe(0);expect(d.entryHistogram[0]).toBe(1);expect(Object.values(d.entryHistogram).reduce((n,v)=>n+v,0)).toBe(d.reachableStates);expect(d.singleEntryStateRatio).toBe((d.entryHistogram[1]??0)/(d.reachableStates-1));expect(combAudit(stage.level).dominantSpines).toEqual([]);});
 for(const width of [320,390,460])it(`${width}px可见卷端≥12/24 CSS px/50%，含受阻目标`,()=>{const e=exposureAudit(stage.level,width,width===460?900:844);expect(e.targets).toHaveLength(stage.level.ribbons.length);expect(e.minAlongCssPx).toBeGreaterThanOrEqual(12);expect(e.minAcrossCssPx).toBeGreaterThanOrEqual(24);expect(e.minVisibleFraction).toBeGreaterThanOrEqual(.5);expect(e.targets.every(t=>t.ownsPoint)).toBe(true);});
});
for(const [index,sample] of challengeSamples.entries())describe(sample.id,()=>{
 it('三错失败→唯一续玩→连续清完，误卷/机会/连击/提示/凭证跨幕及冷恢复保持',()=>{
  let t=boot(index);t.app.useHint();t.fail(3);const challenge=t.app.state().challengeId;t.app.activate('free-continue');expect(t.app.state()).toMatchObject({screen:'playing',mistakes:{errors:3,remaining:2,continueUsed:true},hint:{used:true}});
  for(let stage=0;stage<sample.stages.length;stage++){
   if(stage){const before=t.app.state(),r=boot(index,t.durable());expect(r.app.state().snapshot).toEqual(before.snapshot);expect(r.app.state()).toMatchObject({challengeId:challenge,snapshotDiagnostic:{restored:true,writeBlocked:false},mistakes:{errors:3,remaining:2,continueUsed:true},hint:{used:true}});expect(r.save).not.toHaveBeenCalled();expect(r.app.useHint()).toBe(false);t=r;}
   t.clear();const complete=t.app.state();if(stage<sample.stages.length-1){t.tick();expect(t.app.state()).toMatchObject({screen:'playing',removed:[],score:complete.score,combo:complete.combo,maxCombo:complete.maxCombo,mistakes:{errors:3,remaining:2,continueUsed:true},hint:{used:true}});expect(t.app.state().progress.continueData).toEqual(complete.progress.continueData);}
  }
  t.tick(361);const n=index===0?36:48,s=t.app.state();expect(s).toMatchObject({screen:'win',score:100*n*(n+1)/2,combo:n,mistakes:{errors:3,remaining:2,continueUsed:true},progress:{bests:{},currentLevel:1,unlockedLevel:1}});expect(s.whole!.events).toHaveLength(sample.stages.length+1);expect(s.whole!.events.every(e=>e.levelId===sample.id)).toBe(true);expect(Object.keys(s.whole!.progress.bests)).toEqual([recordAddress(sample).key]);expect(Object.keys(s.progress.continueData.requests)).toHaveLength(1);
 });
 it('唯一续玩在末幕耗尽，失败冷恢复及重复点击不能再兑付',()=>{const t=boot(index);t.app.useHint();t.fail(3);t.app.activate('free-continue');for(let stage=0;stage<sample.stages.length-1;stage++){t.clear();t.tick();}t.fail(2);let s=t.app.state();expect(s).toMatchObject({screen:'failure',mistakes:{errors:5,remaining:0,continueUsed:true,canContinue:false}});expect(s.controls.map(c=>c.id)).not.toContain('free-continue');const r=boot(index,t.durable());expect(r.app.state().snapshot).toEqual(s.snapshot);r.app.activate('free-continue');s=r.app.state();expect(s.mistakes.remaining).toBe(0);expect(Object.keys(s.progress.continueData.requests)).toHaveLength(1);});
 it('未使用的续玩也跨幕保留，能在第二幕首次失败后领取',()=>{const t=boot(index);t.clear();t.tick();expect(t.app.state().mistakes).toMatchObject({remaining:3,errors:0,continueUsed:false});t.fail(3);t.app.activate('free-continue');expect(t.app.state()).toMatchObject({screen:'playing',mistakes:{remaining:2,errors:3,continueUsed:true}});});
});
it('M组旧八关目录的幕内快照在追加C后按原身份恢复',()=>{const old=playableSamples.slice(0,8),t=boot(0,undefined,midgameSamples[1],old);t.app.useHint();t.tap(t.app.state().available[0]);const before=t.app.state().snapshot,r=boot(0,t.durable(),midgameSamples[1]);expect(r.app.state().snapshot).toEqual(before);expect(r.app.state().snapshotDiagnostic).toMatchObject({restored:true,writeBlocked:false});expect(r.save).not.toHaveBeenCalled();});
it('C2首幕首手后解开多个入口，每个分支均安全，不偷偷替玩家选路线',()=>{const level=boards[2].level,root=available(level,new Set());expect(root.map(r=>r.id)).toEqual(['cross-key']);expect(available(level,new Set(['cross-key'])).map(r=>r.id).sort()).toEqual(['kite-upper-left','spine-upper']);});
it('C1次幕保留交叉，但局部已露出仍需核对远端真实出口',()=>{const level=boards[1].level,w=mixedReasonWitness(level)!;expect(w).not.toBeNull();expect(w.initial.covered.length).toBeGreaterThan(0);expect(w.initial.path.length).toBeGreaterThan(0);expect(obstruction(level,w.target,new Set(w.before)).covered).toEqual([]);expect(obstruction(level,w.target,new Set(w.before)).path.length).toBeGreaterThan(0);expect(available(level,new Set([...w.before,...w.exitClear])).map(r=>r.id)).toContain(w.target);});
it('C2末幕合用→共享连接释放六条→八条自由尾段，真实确认链及正连击冷恢复',()=>{
 let t=boot(1);t.app.useHint();t.fail(3);t.app.activate('free-continue');t.clear();t.tick();t.clear();t.tick();const level=boards[4].level,m=mixedReasonWitness(level,'shared')!,f=freeTailWitness(level,'shared')!;expect(m).not.toBeNull();expect(f).not.toBeNull();expect(m.before).toEqual(f.before.slice(0,m.before.length));expect(m.initial.covered.length).toBeGreaterThan(0);expect(m.initial.path.length).toBeGreaterThan(0);
 for(const id of m.before)t.tap(id);t.tap(m.target);expect(t.app.state()).toMatchObject({screen:'playing',mistakes:{errors:4,remaining:1},feedback:{blocked:{reason:'exit'},path:m.target}});for(const id of f.before.slice(m.before.length))t.tap(id);t.tap(f.connector);expect(f.newlyReleased).toHaveLength(6);expect(f.tailSize).toBe(8);expect(t.app.state().available.sort()).toEqual([...f.tail].sort());expect(t.app.state().combo).toBeGreaterThan(0);
 const before=t.app.state(),r=boot(1,t.durable());expect(r.app.state().snapshot).toEqual(before.snapshot);expect(r.app.state().progress.continueData).toEqual(before.progress.continueData);expect(r.save).not.toHaveBeenCalled();t=r;for(const id of [...f.tail].reverse())t.tap(id);t.tick(361);expect(t.app.state().screen).toBe('win');expect(dependencyAudit(level).depthEdges).toBeLessThan(dependencyAudit(boards[3].level).depthEdges);
});
for(let i=0;i<boards.length;i++)for(const other of [...oldBoards,...boards.slice(0,i)])it(`${boards[i].stageId}/${other.stageId}轮廓相似度低于0.70警戒线`,()=>{expect(silhouetteSimilarity(boards[i].level,other.level)).toBeLessThan(.7);});
