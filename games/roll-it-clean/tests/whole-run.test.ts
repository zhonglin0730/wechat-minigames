import {describe,it,expect,vi} from 'vitest';
import {createProduct} from '../src/render/product';
import {parseProgress,type Progress} from '../src/core/progress';
import {createWholeRun,emptyWholeProgress,parseWholeProgress,type StageResult} from '../src/core/whole-run';
import {recordAddress,type WholeLevel} from '../src/core/content';
import {twoStageFixture,threeStageFixture} from './fixtures/whole-levels';
import {paperPoint} from '../src/core/geometry';
import {pickRibbon} from '../src/render/hit';
import {boardPoint} from '../src/render/layout';
import type {CanvasContext} from '../src/render/types';
const clone=<T>(x:T):T=>JSON.parse(JSON.stringify(x));
function boot(definition:WholeLevel=twoStageFixture){
 let now=0;const noop=()=>{},ctx={createLinearGradient:()=>({addColorStop:noop})} as unknown as CanvasContext;
 for(const key of ['save','restore','translate','rotate','scale','fillRect','strokeRect','clearRect','clip','beginPath','closePath','fill','stroke','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','setLineDash','fillText','drawImage'] as const)(ctx[key] as unknown)=noop;
 let lastRecord=JSON.stringify(emptyWholeProgress());const wholeSave=vi.fn(()=>true),sessionSave=vi.fn((p:Progress)=>{if(p.wholeProgress&&JSON.stringify(p.wholeProgress)!==lastRecord){lastRecord=JSON.stringify(p.wholeProgress);wholeSave();}return true;});
 const app=createProduct(ctx,{art:{status:'failed',images:{},failed:[]},progress:parseProgress(undefined,{},'off',definition.stages.length),save:sessionSave,now:()=>now,serverDay:()=>'2026-11-05',sound:{enabled:false,unlock:noop,play:noop}},definition.stages.map(s=>s.level),{definition,index:0,count:2,progress:emptyWholeProgress()});
 app.resize(390,844,8,8);app.activate('start');
 function point(id:string){const s=app.state(),r=s.ribbons.find(r=>r.id===id)!;for(const u of [.5,.3,.7,.1,.9])for(const v of [.5,.25,.75]){const p=paperPoint(r,r.length*u,r.width*v),hit=pickRibbon(s.ribbons,new Set(s.removed),p.x,p.y);if(hit?.confirmed&&hit.ribbon.id===id)return boardPoint(p.x,p.y,s.layout);}throw Error('无可见纸面');}
 function tap(id:string){const p=point(id);app.pointerDown(1,p.x,p.y);app.pointerUp(1,p.x,p.y);}
 function blocked(){const s=app.state();for(const r of s.ribbons.filter(r=>!s.removed.includes(r.id)&&!s.available.includes(r.id))){try{point(r.id);}catch{continue;}tap(r.id);return;}throw Error('无受阻纸面');}
 function clearStage(){const initial=app.state();for(let i=0;i<initial.ribbons.length&&app.state().removed.length<initial.ribbons.length;i++)tap(app.state().available[0]);expect(app.state().removed).toHaveLength(initial.ribbons.length);}
 function tick(dt:number){now+=dt;app.draw(now);}
 function finish(){for(let i=0;i<definition.stages.length;i++){clearStage();if(i<definition.stages.length-1)tick(240);}tick(1100);}
 return {app,point,tap,blocked,clearStage,tick,finish,sessionSave,wholeSave};
}
const carried=(s:ReturnType<ReturnType<typeof boot>['app']['state']>)=>({score:s.score,combo:s.combo,maxCombo:s.maxCombo,errors:s.mistakes.errors,remaining:s.mistakes.remaining,continued:s.mistakes.continueUsed});
const result=(s:ReturnType<ReturnType<typeof boot>['app']['state']>):StageResult=>({score:s.score,combo:s.combo,maxCombo:s.maxCombo,errors:s.mistakes.errors,opportunities:s.mistakes.remaining,continueUsed:s.mistakes.continueUsed});
describe('P1-06真实盘面连续清理',()=>{
 for(const def of [twoStageFixture,threeStageFixture])it(`${def.stages.length}幕满连击按整关总条数计分`,()=>{
  const t=boot(def);t.finish();const s=t.app.state(),n=def.stages.reduce((n,s)=>n+s.level.ribbons.length,0),key=recordAddress(def).key;
  expect(s).toMatchObject({screen:'win',score:50*n*(n+1),combo:n,maxCombo:n,mistakes:{errors:0,remaining:3,stars:3}});
  expect(s.score).not.toBe(def.stages.reduce((sum,s)=>sum+50*s.level.ribbons.length*(s.level.ribbons.length+1),0));
  expect(s.whole!.events.map(e=>e.type)).toEqual([...def.stages.map(()=>'stage_completed'),'level_completed']);expect(s.whole!.progress.bests[key]).toBe(s.score);expect(t.wholeSave).toHaveBeenCalledTimes(1);
 });
 it('中间幕只发stage_completed，无整关最佳/首通/解锁/奖励写入',()=>{
  const t=boot();t.clearStage();const s=t.app.state();expect(s.screen).toBe('stage-transition');expect(s.mistakes.completed).toBe(false);expect(s.mistakes.stars).toBeNull();
  expect(s.whole!.events.map(e=>e.type)).toEqual(['stage_completed']);expect(s.whole!.progress).toEqual(emptyWholeProgress());expect(t.wholeSave).not.toHaveBeenCalled();
  for(const [p] of t.sessionSave.mock.calls){expect(p.bests).toEqual({});expect(p.unlockedLevel).toBe(1);const snapshot=(p.challengeState as {current:{version:number}|null}).current;if(snapshot)expect(snapshot.version).toBe(2);expect(p.wholeProgress).toEqual(emptyWholeProgress());for(const k of ['cats','tickets','decorations','firstComplete'])expect(p).not.toHaveProperty(k);}
 });
 it('240ms过渡只换盘面，不重建计分/误卷；既有连击和峰值逐字段保留',()=>{
  const t=boot();t.blocked();t.clearStage();const before=carried(t.app.state());expect(before).toMatchObject({score:600,combo:3,maxCombo:3,errors:1,remaining:2});
  t.tick(239);expect(t.app.state()).toMatchObject({screen:'stage-transition',stageIndex:0});t.tick(1);expect(t.app.state()).toMatchObject({screen:'playing',stageIndex:1,removed:[]});expect(carried(t.app.state())).toEqual(before);
  t.tap(t.app.state().available[0]);expect(t.app.state().score).toBe(1000);expect(t.app.state().combo).toBe(4);
 });
 it('第一幕错1次、第二幕再错2次即失败，无整关记录',()=>{
  const t=boot();t.blocked();t.clearStage();t.tick(240);t.blocked();t.tick(450);t.blocked();expect(t.app.state()).toMatchObject({screen:'failure',stageIndex:1,mistakes:{errors:3,remaining:0,completed:false}});expect(t.wholeSave).not.toHaveBeenCalled();expect(t.app.state().whole!.events).toHaveLength(1);
 });
 it('已使用续玩及恢复后的机会跨幕保留，第二次失败不能再续',()=>{
  const t=boot(threeStageFixture);for(let i=0;i<3;i++){t.tick(450);t.blocked();}t.app.activate('free-continue');expect(t.app.state().mistakes).toMatchObject({remaining:2,errors:3,continueUsed:true});
  t.clearStage();const before=carried(t.app.state());t.tick(240);expect(carried(t.app.state())).toEqual(before);t.blocked();expect(t.app.state().mistakes.remaining).toBe(1);t.clearStage();const again=carried(t.app.state());t.tick(240);expect(carried(t.app.state())).toEqual(again);t.blocked();
  expect(t.app.state()).toMatchObject({screen:'failure',stageIndex:2,mistakes:{remaining:0,errors:5,continueUsed:true,canContinue:false}});expect(t.app.state().controls.map(c=>c.id)).not.toContain('free-continue');expect(t.wholeSave).not.toHaveBeenCalled();
 });
 it('收卷动画尚未结束，其他合法目标立即响应',()=>{const t=boot();t.tap(t.app.state().available[0]);const first=t.app.state();expect(first.rolling).toHaveLength(1);t.tap(t.app.state().available[0]);const second=t.app.state();expect(second.rolling).toHaveLength(2);expect(second.score).toBe(300);expect(second.combo).toBe(2);});
 it('切幕取消悬挂手势，旧幕抬起不穿透新幕同名纸带',()=>{
  const t=boot();while(t.app.state().available.length&&t.app.state().removed.length<2)t.tap(t.app.state().available[0]);const id=t.app.state().available[0],p=t.point(id);t.app.pointerDown(42,p.x,p.y);t.tap(id);t.tick(240);t.app.pointerUp(42,p.x,p.y);expect(t.app.state()).toMatchObject({stageIndex:1,removed:[],score:600,combo:3});
 });
 it('过渡暂停冻结，恢复后按剩余240ms切幕',()=>{const t=boot();t.clearStage();t.app.pause();t.tick(5000);expect(t.app.state()).toMatchObject({screen:'pause',stageIndex:0});t.app.activate('resume');t.tick(239);expect(t.app.state().stageIndex).toBe(0);t.tick(1);expect(t.app.state()).toMatchObject({screen:'playing',stageIndex:1,score:600});});
 it('过渡顶栏与横幅都显示即将进入的幕，暂停恢复也不回退编号',()=>{const t=boot();t.clearStage();expect(t.app.state()).toMatchObject({stageIndex:0,levelLabel:'第 2 / 2 幕'});t.app.pause();expect(t.app.state().levelLabel).toBe('第 2 / 2 幕');t.app.activate('resume');t.tick(240);expect(t.app.state()).toMatchObject({stageIndex:1,levelLabel:'第 2 / 2 幕'});});
 it('重开创建新挑战并回第一幕，P1-07保存整关现场并重置提示',()=>{const t=boot();t.clearStage();t.tick(240);const old=t.app.state().challengeId;t.app.activate('pause');t.app.activate('restart');expect(t.app.state()).toMatchObject({screen:'playing',stageIndex:0,score:0,combo:0,maxCombo:0,mistakes:{errors:0,remaining:3,continueUsed:false}});expect(t.app.state().snapshot).toMatchObject({version:2,stageIndex:0,hint:{used:false}});expect(t.app.state().challengeId).not.toBe(old);expect(t.app.useHint()).toBe(true);});
});
describe('整关完成边界与幂等',()=>{
 it('真实清空结果的每幕回调重复100次，终幕只提交一次',()=>{
  const t=boot(),save=vi.fn(()=>true),run=createWholeRun(twoStageFixture,0,2,emptyWholeProgress(),save);run.start('challenge-1');
  t.clearStage();const first=result(t.app.state());expect(run.completeStage('challenge-1',0,first)).toBe(true);for(let i=0;i<100;i++)expect(run.completeStage('challenge-1',0,first)).toBe(false);expect(save).not.toHaveBeenCalled();run.advance();t.tick(240);t.clearStage();const last=result(t.app.state());expect(run.completeStage('challenge-1',1,last)).toBe(true);for(let i=0;i<100;i++)expect(run.completeStage('challenge-1',1,last)).toBe(false);
  expect(save).toHaveBeenCalledTimes(1);expect(run.state().events.map(e=>e.type)).toEqual(['stage_completed','stage_completed','level_completed']);expect(run.state().progress.completed).toHaveLength(1);expect(run.state().progress.unlockedLevel).toBe(2);
 });
 it('乱序/旧挑战/失败结果不能误完成当前挑战',()=>{const run=createWholeRun(twoStageFixture,0,2,emptyWholeProgress(),()=>true),r={score:600,combo:3,maxCombo:3,errors:0,opportunities:3,continueUsed:false};run.start('new');expect(run.completeStage('old',0,r)).toBe(false);expect(run.completeStage('new',1,r)).toBe(false);expect(run.completeStage('new',0,{...r,opportunities:0})).toBe(false);expect(run.advance()).toBe(false);expect(run.state().events).toEqual([]);});
 it('首通只登记一次，低分重玩保留最佳；不同幕数同名记录互不覆盖',()=>{
  const a=createWholeRun(twoStageFixture,0,2,emptyWholeProgress(),()=>true),r={score:4500,combo:9,maxCombo:9,errors:0,opportunities:3,continueUsed:false};a.start('a');a.completeStage('a',0,{...r,score:600});a.advance();a.completeStage('a',1,r);
  const saved=clone(a.state().progress),b=createWholeRun(twoStageFixture,0,2,saved,()=>true);b.start('b');b.completeStage('b',0,{...r,score:300});b.advance();b.completeStage('b',1,{...r,score:1200});expect(b.state()).toMatchObject({delta:0,firstComplete:false});expect(b.state().progress.bests[recordAddress(twoStageFixture).key]).toBe(4500);expect(b.state().progress.completed).toHaveLength(1);
  const c=createWholeRun(threeStageFixture,1,2,b.state().progress,()=>true);c.start('c');for(let i=0;i<3;i++){c.completeStage('c',i,{...r,score:i===2?7800:600});c.advance();}expect(Object.values(c.state().progress.bests).sort((a,b)=>a-b)).toEqual([4500,7800]);
 });
 it('整关成绩拒写有真实诊断，重试保存不重发完成事件',()=>{let allow=false;const save=vi.fn(()=>allow),run=createWholeRun(twoStageFixture,0,2,emptyWholeProgress(),save),r={score:600,combo:3,maxCombo:3,errors:0,opportunities:3,continueUsed:false};run.start('x');run.completeStage('x',0,r);run.advance();run.completeStage('x',1,{...r,score:4500});expect(run.state().saved).toBe(false);const events=run.state().events;allow=true;expect(run.flush()).toBe(true);expect(run.state().events).toEqual(events);expect(run.state().progress.completed).toHaveLength(1);});
 it('新成绩档解析不走旧数字键过滤，未知/坏版本不假装空档',()=>{const p={...emptyWholeProgress(),bests:{[recordAddress(twoStageFixture).key]:4500}};expect(parseWholeProgress(clone(p))).toEqual(p);expect(()=>parseWholeProgress({...p,version:2})).toThrow('unsupported');expect(()=>parseWholeProgress({...p,bests:{x:-1}})).toThrow('invalid');});
});
