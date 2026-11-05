import{describe,it,expect,vi}from'vitest';
import{tutorialSamples}from'../src/content/tutorial-samples';
import{recordAddress,validateWholeLevel,type WholeLevel}from'../src/core/content';
import{available,auditOrders,obstruction,solve,validateLevel}from'../src/core/game';
import{measureLevel}from'../src/core/metrics';
import{createHitMap}from'../src/render/hit';
import{localPoint,polygonArea}from'../src/core/geometry';
import{fitBoard,productLayout,boardPoint}from'../src/render/layout';
import{createProduct}from'../src/render/product';
import{parseProgress,type Progress}from'../src/core/progress';
import{emptyWholeProgress}from'../src/core/whole-run';
import type{CanvasContext}from'../src/render/types';

function boot(index=0,raw?:Progress,definition=tutorialSamples[index] as WholeLevel){
 let now=0,durable:Progress|undefined;const noop=()=>{},ctx={createLinearGradient:()=>({addColorStop:noop})}as unknown as CanvasContext,labels:string[]=[],play=vi.fn();
 for(const key of['save','restore','translate','rotate','scale','fillRect','strokeRect','clearRect','clip','beginPath','closePath','fill','stroke','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','setLineDash','drawImage']as const)(ctx[key]as unknown)=noop;
 ctx.fillText=(text:string)=>{labels.push(text);};
 const save=vi.fn((p:Progress)=>{durable=structuredClone(p);return true;});
 const definitions=tutorialSamples.map((s,i)=>i===index?definition:s),app=createProduct(ctx,{art:{status:'failed',images:{},failed:[]},progress:parseProgress(raw,{},'off',1),save,now:()=>now,serverDay:()=>'2026-11-05',sound:{enabled:false,unlock:noop,play}},definition.stages.map(s=>s.level),{definition,index,count:2,definitions,progress:emptyWholeProgress()});
 app.resize(390,844,8,8);app.activate('start');
 function tap(id:string){const s=app.state(),map=createHitMap(s.ribbons,new Set(s.removed)),p=map.point(id),q=boardPoint(p.x,p.y,s.layout);app.pointerDown(1,q.x,q.y);app.pointerUp(1,q.x,q.y);}
 function tick(dt:number){now+=dt;labels.length=0;app.draw(now);}
 function clear(){const n=app.state().ribbons.length;for(let i=0;i<n&&app.state().removed.length<n;i++){const id=app.state().available[0];tap(id);expect(app.state().removed).toContain(id);}tick(361);}
 return{app,tap,tick,clear,save,labels,play,durable:()=>structuredClone(durable!)};
}
for(const[index,sample]of tutorialSamples.entries())describe(`${sample.id}教学样板`,()=>{
 const level=sample.stages[0].level,blockedId=index===0?'lower':'diagonal';
 it('独立整关/幕身份与冻结条数，真实几何可解且无死局',()=>{
  expect(sample.id).toBe(index===0?'T1':'T2');expect(sample.stages[0].stageId).toBe(`${sample.id}-s1`);expect(sample.stages).toHaveLength(1);expect(level.ribbons).toHaveLength(index===0?3:6);expect(validateWholeLevel(sample)).toEqual([]);expect(validateLevel(level)).toEqual([]);
  expect(solve(level)).toHaveLength(level.ribbons.length);expect(auditOrders(level)).toEqual({safe:true,states:index===0?6:36});
  const m=measureLevel(level);expect([m.solvable,m.minMoves,m.deadStates,m.terminalDeadStates,m.firstChoices]).toEqual([true,level.ribbons.length,0,0,index===0?2:4]);
 });
 for(const width of[320,390,460])it(`${width}px所有合法状态：每个在场卷端沿卷向≥12/横向≥24px、面积≥50%`,()=>{
  const p=productLayout(width,844,8,8),fit=fitBoard(level.ribbons,p.board.w,p.board.h),scale=fit.boardScale*p.unit,seen=new Set<string>();
  function visit(removed:Set<string>){const key=[...removed].sort().join(',');if(seen.has(key))return;seen.add(key);const map=createHitMap(level.ribbons,removed,44/scale);
   for(const target of map.targets){const pts=target.exposed.flat().map(p=>localPoint(target.ribbon,p.x,p.y)),along=(Math.max(...pts.map(p=>p.x))-Math.min(...pts.map(p=>p.x)))*scale,across=(Math.max(...pts.map(p=>p.y))-Math.min(...pts.map(p=>p.y)))*scale,ratio=target.exposed.reduce((n,p)=>n+polygonArea(p),0)/target.outline.reduce((n,p)=>n+polygonArea(p),0);
    expect(along).toBeGreaterThanOrEqual(12);expect(across).toBeGreaterThanOrEqual(24);expect(ratio).toBeGreaterThanOrEqual(.5);const q=map.point(target.ribbon.id);expect(map.pick(q.x,q.y)).toMatchObject({kind:'end',ribbon:target.ribbon});
   }
   for(const r of available(level,removed))visit(new Set(removed).add(r.id));
  }visit(new Set());expect(seen.size).toBe(index===0?6:36);
 });
 it('移走真实上层后卷端暴露增加，受压与出口原因不混淆',()=>{
  const before=createHitMap(level.ribbons,new Set()).targets.find(t=>t.ribbon.id===blockedId)!,after=createHitMap(level.ribbons,new Set(['cover'])).targets.find(t=>t.ribbon.id===blockedId)!;
  expect(before.exposed.reduce((n,p)=>n+polygonArea(p),0)).toBeLessThan(after.exposed.reduce((n,p)=>n+polygonArea(p),0));
  expect(obstruction(level,blockedId,new Set()).covered.map(r=>r.id)).toEqual(['cover']);expect(obstruction(level,blockedId,new Set()).path).toEqual([]);
  if(index===1){const cause=obstruction(level,'outlet',new Set());expect(cause.covered).toEqual([]);expect(cause.path.map(r=>r.id)).toEqual(['gate']);expect(obstruction(level,'outlet',new Set(['gate'])).path).toEqual([]);}
 });
 it('首次引导及免费提示不锁目标，所有合法入口都可先卷',()=>{
  for(const first of available(level,new Set())){const t=boot(index);expect(t.app.state().tutorial).toBe(true);const choices=t.app.state().available;t.app.useHint();expect(t.app.state().available).toEqual(choices);t.tap(first.id);expect(t.app.state()).toMatchObject({removed:[first.id],score:100,tutorial:false,mistakes:{errors:0,limit:null,remaining:null}});t.clear();expect(t.app.state().screen).toBe('win');}
 });
 it('真实确认链误卷10次仍不失败，原因文字/高亮正确且不触发续玩资格',()=>{
  const t=boot(index);for(let i=0;i<10;i++){t.tick(400);t.tap(blockedId);expect(t.app.state()).toMatchObject({screen:'playing',removed:[],mistakes:{errors:i+1,remaining:null,failed:false,canContinue:false},feedback:{shaken:blockedId,highlighted:['cover'],blocked:{reason:'covered'}}});}
  t.tick(1);expect(t.labels).toContain('还被压着');expect(t.app.state().progress.continueData.tutorial).toEqual({eligible:false,claimed:false});
  const before=t.app.state();t.tap(blockedId);expect(t.app.state().mistakes.errors).toBe(before.mistakes.errors);t.clear();expect(t.app.state()).toMatchObject({screen:'win',mistakes:{errors:10,stars:1},progress:{bests:{}}});
 });
 it('一次误卷后连续清空，完成事件/最佳只属于T样板，不写主线分数',()=>{
  const t=boot(index);t.tap(blockedId);t.clear();const s=t.app.state();expect(s).toMatchObject({screen:'win',mistakes:{errors:1,remaining:null,failed:false,stars:2},progress:{bests:{},unlockedLevel:1,currentLevel:1}});
  expect(s.whole!.events.map(e=>[e.type,e.levelId,e.opportunities])).toEqual([['stage_completed',sample.id,null],['level_completed',sample.id,null]]);expect(Object.keys(s.whole!.progress.bests)).toEqual([recordAddress(sample).key]);
 });
 it('教学误卷的幕内/完成快照都能冷恢复，不刷新提示或重放事件',()=>{
  const t=boot(index);t.tap(blockedId);t.app.useHint();const before=t.app.state().snapshot,r=boot(index,t.durable());expect(r.app.state().snapshot).toEqual(before);expect(r.app.state()).toMatchObject({screen:'playing',snapshotDiagnostic:{restored:true,writeBlocked:false},mistakes:{errors:1,remaining:null},hint:{used:true}});expect(r.save).not.toHaveBeenCalled();r.clear();const completed=r.app.state().snapshot,again=boot(index,r.durable());expect(again.app.state().snapshot).toEqual(completed);expect(again.app.state()).toMatchObject({screen:'win',mistakes:{remaining:null,errors:1,stars:2}});expect(again.save).not.toHaveBeenCalled();
 });
});
it('T2明确出口误卷显示原因与虚线路径，移除挡路条后立即可卷',()=>{
 const t=boot(1);t.tap('outlet');expect(t.app.state()).toMatchObject({screen:'playing',removed:[],mistakes:{errors:1,remaining:null},feedback:{path:'outlet',highlighted:['gate'],blocked:{reason:'exit'}}});t.tick(1);expect(t.labels).toContain('出口被挡住了');expect(t.labels).not.toContain('还被压着');t.tap('gate');t.tap('outlet');expect(t.app.state()).toMatchObject({removed:['gate','outlet'],score:300,combo:2,mistakes:{errors:1}});
});
it('教学策略参与地址，常规整关仍严格3次失败，伪空机会档拒绝',()=>{
 const tutorial=tutorialSamples[0],regular:WholeLevel={...tutorial};delete regular.rulesPolicy;
 expect(recordAddress(regular).key).not.toBe(recordAddress(tutorial).key);expect(JSON.parse(recordAddress(regular).key)).toHaveLength(5);expect(validateWholeLevel({...tutorial,rulesPolicy:'unknown'}).join()).toContain('rulesPolicy');
 const t=boot(0,undefined,regular);for(let i=0;i<3;i++){t.tick(400);t.tap('lower');}expect(t.app.state()).toMatchObject({screen:'failure',mistakes:{errors:3,remaining:0}});
 const raw=t.durable();(raw.challengeState as {current:{opportunities:number|null}}).current.opportunities=null;
 const r=boot(0,raw,regular);expect(r.app.state().snapshotDiagnostic).toMatchObject({writeBlocked:true,issue:'invalid-snapshot'});
});
