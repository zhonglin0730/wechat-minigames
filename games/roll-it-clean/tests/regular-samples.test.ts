import {describe,it,expect,vi} from 'vitest';
import {regularSamples} from '../src/content/regular-samples';
import {playableSamples} from '../src/content/playable-samples';
import {tutorialSamples} from '../src/content/tutorial-samples';
import {recordAddress,validateWholeLevel,wholeRuleLevel} from '../src/core/content';
import {available,auditOrders,obstruction,solve,tryRemove,type Level} from '../src/core/game';
import {dependencyAudit,exposureAudit,silhouetteSimilarity} from '../src/analysis/regular-samples';
import {createProduct} from '../src/render/product';
import {createHitMap} from '../src/render/hit';
import {boardPoint} from '../src/render/layout';
import {parseProgress,type Progress} from '../src/core/progress';
import {emptyWholeProgress} from '../src/core/whole-run';
import type {CanvasContext} from '../src/render/types';

function boot(sampleIndex:number,raw?:Progress,definition=regularSamples[sampleIndex],definitions=playableSamples){
 let now=0,durable:Progress|undefined;const noop=()=>{},ctx={createLinearGradient:()=>({addColorStop:noop})} as unknown as CanvasContext;
 for(const k of ['save','restore','translate','rotate','scale','fillRect','strokeRect','clearRect','clip','beginPath','closePath','fill','stroke','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','setLineDash','drawImage','fillText'] as const)(ctx[k] as unknown)=noop;
 const index=definitions.findIndex(s=>s.id===definition.id),save=vi.fn((p:Progress)=>{durable=structuredClone(p);return true;});
 const app=createProduct(ctx,{art:{status:'failed',images:{},failed:[]},progress:parseProgress(raw,{},'off',2),save,now:()=>now,serverDay:()=>'2026-11-05',sound:{enabled:false,unlock:noop,play:noop}},definition.stages.map(s=>s.level),{definition,index,count:definitions.length,definitions,progress:emptyWholeProgress()});
 app.resize(320,844,8,8);app.activate('start');
 function tap(id:string){const s=app.state(),p=createHitMap(s.ribbons,new Set(s.removed)).point(id),q=boardPoint(p.x,p.y,s.layout);app.pointerDown(1,q.x,q.y);app.pointerUp(1,q.x,q.y);}
 function tick(dt:number){now+=dt;app.draw(now);}
 function clear(){while(app.state().available.length){const id=app.state().available[0];tap(id);expect(app.state().removed).toContain(id);}}
 return {app,tap,tick,clear,save,durable:()=>structuredClone(durable!)};
}
it('只追加O样板，旧T1/T2目录索引/身份保留，规则不伪装教学',()=>{
 expect(playableSamples.slice(0,2)).toEqual(tutorialSamples);expect(playableSamples.slice(0,5).map(s=>s.id)).toEqual(['T1','T2','O1','O2','O3']);
 expect(regularSamples.map(s=>s.stages.map(t=>t.level.ribbons.length))).toEqual([[16,16],[16,16],[18,18]]);
 for(const s of regularSamples){expect(wholeRuleLevel(s)).toBe(4);expect(s.rulesPolicy).toBeUndefined();expect(s.stages.every(t=>t.level.id>20)).toBe(true);expect(s.progressSlot).toBe('roll-it-clean:save:samples:v1.1');}
});
it('原两教学目录中的未完快照，在追加O样板后仍可原样恢复',()=>{const t=boot(0,undefined,tutorialSamples[0],tutorialSamples);t.app.useHint();t.tap('free');const snapshot=t.app.state().snapshot,r=boot(0,t.durable(),tutorialSamples[0]);expect(r.app.state().snapshot).toEqual(snapshot);expect(r.app.state()).toMatchObject({screen:'playing',snapshotDiagnostic:{restored:true,writeBlocked:false},hint:{used:true},score:100});expect(r.save).not.toHaveBeenCalled();});
for(const [index,sample] of regularSamples.entries())describe(sample.id,()=>{
 it('两幕真实几何/任意合法顺序清空，完整状态无死局',()=>{expect(validateWholeLevel(sample)).toEqual([]);for(const stage of sample.stages){const d=dependencyAudit(stage.level),a=auditOrders(stage.level);expect(solve(stage.level)).toHaveLength(index===2?18:16);expect(a).toEqual({safe:true,states:d.reachableStates});expect(d.deadStates).toBe(0);if(index<2)expect(d.initialEntries).toHaveLength(2);}});
 for(const width of [320,390,460])it(`${width}px每个卷端的最差暴露下界达到12/24px与50%`,()=>{for(const stage of sample.stages){const e=exposureAudit(stage.level,width,width===460?900:844);expect(e.minAlongCssPx).toBeGreaterThanOrEqual(12);expect(e.minAcrossCssPx).toBeGreaterThanOrEqual(24);expect(e.minVisibleFraction).toBeGreaterThanOrEqual(.5);expect(e.targets.every(t=>t.ownsPoint)).toBe(true);}});
 it('真实输入连续清两幕，误卷/连击/提示跨幕保留并冷恢复，事件不串主线',()=>{
  const t=boot(index);expect(t.app.state()).toMatchObject({tutorial:false,mistakes:{remaining:3,errors:0}});t.app.useHint();
  const blocked=t.app.state().ribbons.find(r=>!t.app.state().available.includes(r.id))!;t.tap(blocked.id);t.clear();
  const transition=t.app.state();expect(transition).toMatchObject({screen:'stage-transition',combo:sample.stages[0].level.ribbons.length,mistakes:{errors:1,remaining:2},hint:{used:true}});
  t.tick(241);expect(t.app.state()).toMatchObject({screen:'playing',removed:[],score:transition.score,combo:transition.combo,maxCombo:transition.maxCombo,mistakes:{errors:1,remaining:2},hint:{used:true}});
  const raw=t.durable(),snapshot=t.app.state().snapshot,r=boot(index,raw);expect(r.app.state().snapshot).toEqual(snapshot);expect(r.save).not.toHaveBeenCalled();expect(r.app.state().snapshotDiagnostic).toMatchObject({restored:true,writeBlocked:false});
  const wrong=r.app.state().ribbons.find(b=>!r.app.state().available.includes(b.id))!;r.tap(wrong.id);expect(r.app.state()).toMatchObject({screen:'playing',combo:0,mistakes:{errors:2,remaining:1},hint:{used:true}});r.clear();r.tick(361);
  const s=r.app.state();expect(s).toMatchObject({screen:'win',mistakes:{errors:2,remaining:1,stars:2},progress:{bests:{},currentLevel:1,unlockedLevel:1}});expect(s.whole!.events.map(e=>[e.type,e.levelId,e.opportunities])).toEqual([['stage_completed',sample.id,2],['stage_completed',sample.id,1],['level_completed',sample.id,1]]);expect(Object.keys(s.whole!.progress.bests)).toEqual([recordAddress(sample).key]);
 });
 it('保留正式三次误卷失败，不能靠隐性无限容错通过',()=>{const t=boot(index),wrong=t.app.state().ribbons.find(r=>!t.app.state().available.includes(r.id))!;for(let i=0;i<3;i++){t.tick(400);t.tap(wrong.id);}expect(t.app.state()).toMatchObject({screen:'failure',mistakes:{errors:3,remaining:0}});});
});
it('O1两幕确实没有跨左右区域依赖，第二幕短条释放长条后六条可卷',()=>{
 for(const stage of regularSamples[0].stages)for(const [id,deps] of Object.entries(dependencyAudit(stage.level).dependencies))expect(deps.every(d=>d.split('-')[0]===id.split('-')[0])).toBe(true);
 const l=regularSamples[0].stages[1].level;expect(tryRemove(l,'left-key',new Set()).unlocked).toEqual(['left-long']);expect(tryRemove(l,'left-long',new Set(['left-key'])).unlocked).toHaveLength(6);
});
it('O2共享钥匙真实释放多分支；汇合长轴须两个分支都移走',()=>{
 const [a,b]=regularSamples[1].stages.map(s=>s.level);expect(tryRemove(a,'shared-key',new Set()).unlocked).toEqual(['left-branch','right-branch']);expect(available(b,new Set(['upper-entry'])).map(r=>r.id)).toEqual(['lower-entry']);expect(tryRemove(b,'lower-entry',new Set(['upper-entry'])).unlocked).toEqual(['common-long']);expect(tryRemove(b,'common-long',new Set(['upper-entry','lower-entry'])).unlocked).toHaveLength(13);
});
it('O3新幕有纸面无覆盖却跨区出口受阻的清楚实例',()=>{const l=regularSamples[2].stages[1].level,cause=obstruction(l,'left-b',new Set());expect(cause.covered).toEqual([]);expect(cause.path.map(r=>r.id)).toEqual(['cross-gate','right-a']);});
const boards=regularSamples.flatMap(s=>s.stages);
for(let i=0;i<boards.length;i++)for(let j=0;j<i;j++)it(`${boards[i].stageId}/${boards[j].stageId}归一化轮廓非近似模板`,()=>{expect(silhouetteSimilarity(boards[i].level,boards[j].level)).toBeLessThan(.70);});
it('相似度检查能识别换名/换色/反序/平移/尺度的同一布局',()=>{
 const a=boards[0].level,b:Level={...a,ribbons:[...a.ribbons].reverse().map((r,i)=>({...r,id:String(i),color:5,x:r.x*1.5+20,y:r.y*1.5+10,length:r.length*1.5,width:r.width*1.5}))};expect(silhouetteSimilarity(a,b)).toBeGreaterThan(.98);
});
