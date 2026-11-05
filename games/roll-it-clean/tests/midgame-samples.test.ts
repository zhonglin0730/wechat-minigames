import {describe,it,expect,vi} from 'vitest';
import {midgameSamples} from '../src/content/midgame-samples';
import {regularSamples} from '../src/content/regular-samples';
import {playableSamples} from '../src/content/playable-samples';
import {validateWholeLevel,recordAddress} from '../src/core/content';
import {available,auditOrders,obstruction,solve} from '../src/core/game';
import {dependencyAudit,exposureAudit,silhouetteSimilarity} from '../src/analysis/regular-samples';
import {combAudit,reasonAudit,shortReleaseWitness,oppositeReleaseWitness} from '../src/analysis/midgame-samples';
import {createProduct} from '../src/render/product';
import {createHitMap} from '../src/render/hit';
import {boardPoint} from '../src/render/layout';
import {parseProgress,type Progress} from '../src/core/progress';
import {emptyWholeProgress} from '../src/core/whole-run';
import type {CanvasContext} from '../src/render/types';

function boot(index:number,raw?:Progress,definition=midgameSamples[index],definitions=playableSamples){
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
const boards=midgameSamples.flatMap(s=>s.stages),oldBoards=regularSamples.flatMap(s=>s.stages),expected=[[168,7],[85,10],[49,5],[58,7],[68,6],[159,9],[180,7]];
it('只追加M身份，2×18/3×12/2×18，旧目录索引保留且不伪装教学',()=>{
 expect(playableSamples.slice(0,8).map(s=>s.id)).toEqual(['T1','T2','O1','O2','O3','M1','M2','M3']);expect(midgameSamples.map(s=>s.stages.map(t=>t.level.ribbons.length))).toEqual([[18,18],[12,12,12],[18,18]]);
 expect(new Set(boards.map(s=>s.level.id)).size).toBe(7);for(const s of midgameSamples){expect(s.rulesPolicy).toBeUndefined();expect(s.progressSlot).toBe('roll-it-clean:save:samples:v1.1');expect(s.stages.every(t=>t.level.id>20)).toBe(true);expect(s.stages.reduce((n,t)=>n+t.level.ribbons.length,0)).toBe(36);}
});
for(const [i,stage] of boards.entries())describe(stage.stageId,()=>{
 it('真实几何/最少步数/全状态无死局，保留进阶依赖深度和两个入口',()=>{const d=dependencyAudit(stage.level);expect(solve(stage.level)).toHaveLength(stage.level.ribbons.length);expect(auditOrders(stage.level)).toEqual({safe:true,states:expected[i][0]});expect(d.reachableStates).toBe(expected[i][0]);expect(d.depthEdges).toBe(expected[i][1]);expect(d.deadStates).toBe(0);expect(d.initialEntries).toHaveLength(2);expect(d.singleEntryStateRatio).toBeGreaterThan(.09);});
 for(const width of [320,390,460])it(`${width}px真实卷端暴露下界≥12/24px/50%，含受阻目标`,()=>{const e=exposureAudit(stage.level,width,width===460?900:844);expect(e.targets).toHaveLength(stage.level.ribbons.length);expect(e.minAlongCssPx).toBeGreaterThanOrEqual(12);expect(e.minAcrossCssPx).toBeGreaterThanOrEqual(24);expect(e.minVisibleFraction).toBeGreaterThanOrEqual(.5);expect(e.targets.every(t=>t.ownsPoint)).toBe(true);});
 it('没有O组式主梳骨，保留真实短条释放长条的实例',()=>{expect(combAudit(stage.level).dominantSpines).toEqual([]);expect(shortReleaseWitness(stage.level)).not.toBeNull();});
});
for(const [index,sample] of midgameSamples.entries())describe(sample.id,()=>{
 it('整关定义合法，续玩后跨幕误卷/机会/连击/提示/唯一凭证保留并冷恢复',()=>{
  expect(validateWholeLevel(sample)).toEqual([]);let t=boot(index);t.app.useHint();t.fail(3);const challenge=t.app.state().challengeId;t.app.activate('free-continue');expect(t.app.state()).toMatchObject({screen:'playing',mistakes:{errors:3,remaining:2,continueUsed:true},hint:{used:true}});
  for(let stage=0;stage<sample.stages.length;stage++){
   if(stage){const before=t.app.state(),r=boot(index,t.durable());expect(r.app.state().snapshot).toEqual(before.snapshot);expect(r.app.state()).toMatchObject({screen:'playing',challengeId:challenge,snapshotDiagnostic:{restored:true,writeBlocked:false},mistakes:{errors:3,remaining:2,continueUsed:true},hint:{used:true}});expect(r.save).not.toHaveBeenCalled();expect(r.app.useHint()).toBe(false);t=r;}
   t.clear();const complete=t.app.state();if(stage<sample.stages.length-1){t.tick();expect(t.app.state()).toMatchObject({screen:'playing',removed:[],score:complete.score,combo:complete.combo,maxCombo:complete.maxCombo,mistakes:{errors:3,remaining:2,continueUsed:true},hint:{used:true}});expect(t.app.state().progress.continueData).toEqual(complete.progress.continueData);}
  }
  t.tick(361);const s=t.app.state();expect(s).toMatchObject({screen:'win',score:66600,combo:36,mistakes:{stars:1,errors:3,remaining:2,continueUsed:true},progress:{bests:{},currentLevel:1,unlockedLevel:1}});expect(s.whole!.events).toHaveLength(sample.stages.length+1);expect(s.whole!.events.every(e=>e.levelId===sample.id)).toBe(true);expect(Object.keys(s.whole!.progress.bests)).toEqual([recordAddress(sample).key]);expect(Object.keys(s.progress.continueData.requests)).toHaveLength(1);
 });
 it('已用续玩名额过幕再失败仍为0次，冷恢复不能刷新',()=>{
  const t=boot(index);t.app.useHint();t.fail(3);t.app.activate('free-continue');t.clear();t.tick();t.fail(2);let s=t.app.state();expect(s).toMatchObject({screen:'failure',mistakes:{errors:5,remaining:0,continueUsed:true,canContinue:false}});expect(s.controls.map(c=>c.id)).not.toContain('free-continue');const r=boot(index,t.durable());expect(r.app.state().snapshot).toEqual(s.snapshot);r.app.activate('free-continue');s=r.app.state();expect(s.mistakes.remaining).toBe(0);expect(Object.keys(s.progress.continueData.requests)).toHaveLength(1);
 });
 it('未用续玩名额也跨幕保留，可在第二幕首次使用',()=>{const t=boot(index);t.clear();t.tick();expect(t.app.state().mistakes).toMatchObject({remaining:3,errors:0,continueUsed:false});t.fail(3);t.app.activate('free-continue');expect(t.app.state()).toMatchObject({screen:'playing',mistakes:{remaining:2,errors:3,continueUsed:true}});});
});
it('O组旧五关目录的幕内档，追加M后身份与现场不变',()=>{const old=playableSamples.slice(0,5),t=boot(0,undefined,regularSamples[0],old);t.app.useHint();t.tap(t.app.state().available[0]);const before=t.app.state().snapshot,r=boot(0,t.durable(),regularSamples[0]);expect(r.app.state().snapshot).toEqual(before);expect(r.app.state().snapshotDiagnostic).toMatchObject({restored:true,writeBlocked:false});expect(r.save).not.toHaveBeenCalled();});
it('M1首幕两片没有跨区依赖，能自主先清任一片',()=>{const d=dependencyAudit(midgameSamples[0].stages[0].level);for(const [id,deps] of Object.entries(d.dependencies))expect(deps.every(b=>id.split('-')[0]===b.split('-')[0])).toBe(true);expect(d.initialEntries.map(id=>id.split('-')[0]).sort()).toEqual(['lower','upper']);});
it('M2三幕分别辨层、查出口、合用，不用第三幕重复加条',()=>{const [a,b,c]=midgameSamples[1].stages.map(s=>s.level);expect(reasonAudit(a).counts).toEqual({available:2,covered:10,exit:0,both:0});expect(reasonAudit(b).counts).toEqual({available:2,covered:0,exit:10,both:0});expect(reasonAudit(c).counts.both).toBeGreaterThan(0);expect(obstruction(c,'link-1',new Set()).covered.map(r=>r.id)).toEqual(['step-2']);expect(obstruction(c,'link-1',new Set(['step-2']))).toMatchObject({covered:[],path:[expect.objectContaining({id:'step-3'})]});});
it('M2第三幕真实确认链：同时受压/出口→移走上层仍受阻→跨片清通出口才可卷',()=>{const t=boot(1);t.clear();t.tick();t.clear();t.tick();t.tap('link-1');expect(t.app.state().feedback.blocked?.reason).toBe('both');t.tap('step-2');t.tap('link-1');expect(t.app.state()).toMatchObject({screen:'playing',mistakes:{errors:2,remaining:1},feedback:{blocked:{reason:'exit'},path:'link-1',highlighted:expect.arrayContaining(['step-3'])}});expect(t.app.state().feedback.highlighted.filter(id=>!t.app.state().removed.includes(id))).toEqual(['step-3']);t.tap('step-5');t.tap('link-3');t.tap('step-3');expect(t.app.state().available).toContain('link-1');t.tap('link-1');expect(t.app.state().removed).toContain('link-1');t.clear();t.tick(361);expect(t.app.state().screen).toBe('win');});
it('M3两幕均有无覆盖出口诱饵及跨中线卷端释放，第二幕不是镜像前幕',()=>{for(const s of midgameSamples[2].stages){expect(reasonAudit(s.level).decoys.length).toBeGreaterThan(0);expect(oppositeReleaseWitness(s.level)?.distance).toBeGreaterThanOrEqual(120);}expect(silhouetteSimilarity(midgameSamples[2].stages[0].level,midgameSamples[2].stages[1].level)).toBeLessThan(.7);});
it('主梳骨检查能复现Mika指出的O组问题，不只检查形状标签',()=>{expect(combAudit(regularSamples[0].stages[1].level).dominantSpines).toEqual(['left-long','right-long']);});
for(let i=0;i<boards.length;i++)for(const other of [...oldBoards,...boards.slice(0,i)])it(`${boards[i].stageId}/${other.stageId}归一化轮廓不近似`,()=>{expect(silhouetteSimilarity(boards[i].level,other.level)).toBeLessThan(.7);});
