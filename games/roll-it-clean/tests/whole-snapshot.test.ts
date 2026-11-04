import {describe,it,expect,vi} from 'vitest';
import {createProduct} from '../src/render/product';
import {parseProgress,type Progress} from '../src/core/progress';
import {emptyWholeProgress,type WholeProgress} from '../src/core/whole-run';
import type {ChallengeStore} from '../src/core/snapshot';
import {twoStageFixture,threeStageFixture,wholeLevelFixtures} from './fixtures/whole-levels';
import {paperPoint} from '../src/core/geometry';
import {pickRibbon} from '../src/render/hit';
import {boardPoint} from '../src/render/layout';
import type {CanvasContext} from '../src/render/types';
const clone=<T>(x:T):T=>JSON.parse(JSON.stringify(x));
function boot(raw?:unknown,definition=threeStageFixture,fallback=emptyWholeProgress()){
 let durable=raw?clone(raw):undefined,now=0,policy=(_p:Progress)=>true;
 const noop=()=>{},ctx={createLinearGradient:()=>({addColorStop:noop})} as unknown as CanvasContext;
 for(const key of ['save','restore','translate','rotate','scale','fillRect','strokeRect','clearRect','clip','beginPath','closePath','fill','stroke','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','setLineDash','fillText','drawImage'] as const)(ctx[key] as unknown)=noop;
 const save=vi.fn((p:Progress)=>{if(!policy(p))return false;durable=clone(p);return true;});
 const progress=parseProgress(raw,{},'off',definition.stages.length),app=createProduct(ctx,{art:{status:'failed',images:{},failed:[]},progress,save,now:()=>now,serverDay:()=>'2026-11-05',sound:{enabled:false,unlock:noop,play:noop}},definition.stages.map(s=>s.level),{definition,index:wholeLevelFixtures.indexOf(definition),count:2,definitions:wholeLevelFixtures,progress:fallback});
 app.resize(390,844,8,8);
 function point(id:string){const s=app.state(),r=s.ribbons.find(r=>r.id===id)!;for(const u of [.5,.3,.7,.1,.9])for(const v of [.5,.25,.75]){const p=paperPoint(r,r.length*u,r.width*v),hit=pickRibbon(s.ribbons,new Set(s.removed),p.x,p.y);if(hit?.confirmed&&hit.ribbon.id===id)return boardPoint(p.x,p.y,s.layout);}throw Error('无可见纸面');}
 function tap(id:string){expect(app.state().screen).toBe('playing');const q=point(id);app.pointerDown(1,q.x,q.y);app.pointerUp(1,q.x,q.y);}
 function blocked(){const s=app.state();for(const r of s.ribbons.filter(r=>!s.removed.includes(r.id)&&!s.available.includes(r.id))){try{point(r.id);}catch{continue;}tap(r.id);return;}throw Error('无受阻纸面');}
 function tick(dt=16){now+=dt;app.draw(now);}
 const next=()=>tap(app.state().available[0]);
 function clear(){const n=app.state().ribbons.length;for(let i=0;i<n&&app.state().removed.length<n;i++)next();expect(app.state().removed).toHaveLength(n);}
 function fail(){for(let i=0;i<3&&!app.state().mistakes.failed;i++){tick(900);blocked();}expect(app.state().screen).toBe('failure');}
 return {app,save,tap,next,blocked,tick,clear,fail,durable:()=>clone(durable) as Progress,policy:(f:typeof policy)=>{policy=f;},start:()=>app.activate('start')};
}
const snap=(t:ReturnType<typeof boot>)=>clone(t.app.state().snapshot!);
function stageTwo(t:ReturnType<typeof boot>){t.clear();t.tick(240);expect(t.app.state().stageIndex).toBe(1);}
describe('P1-07三幕四个恢复边界',()=>{
 it('幕内：同challenge逐字段恢复score/combo/max/errors/机会/提示，直接装载而非重放',()=>{
  const t=boot();t.start();t.tap('side');t.tick(900);t.blocked();t.next();t.app.activate('hint');const before=snap(t);expect(before).toMatchObject({version:2,stageIndex:0,score:200,combo:1,maxCombo:1,totalErrors:1,opportunities:2,hint:{used:true}});
  for(let i=0;i<3;i++){const r=boot(t.durable());r.start();expect(snap(r)).toEqual(before);expect(r.save).not.toHaveBeenCalled();expect(r.app.useHint()).toBe(false);expect(r.app.state().snapshotDiagnostic.restored).toBe(true);}
  const r=boot(t.durable());r.start();r.next();expect(r.app.state().score).toBe(400);expect(r.app.state().mistakes.remaining).toBe(2);
 });
 it('切幕前：保存退出保留清空盘面/已提交事件；恢复过渡不再提交旧幕',()=>{
  const t=boot();t.start();t.clear();t.tick(100);t.app.activate('pause');t.app.activate('home');const before=snap(t);expect(before).toMatchObject({status:'transition',stageIndex:0,remaining:[],whole:{phase:'transition'}});expect(before.whole!.events).toHaveLength(1);
  const r=boot(t.durable());r.start();expect(snap(r)).toEqual(before);expect(r.app.state().screen).toBe('stage-transition');expect(r.save).not.toHaveBeenCalled();r.tick(239);expect(r.app.state().stageIndex).toBe(0);r.tick(1);expect(r.app.state()).toMatchObject({stageIndex:1,score:600,combo:3,maxCombo:3});expect(r.app.state().whole!.events).toEqual(before.whole!.events);
  const again=boot(r.durable());again.start();expect(snap(again)).toEqual(snap(r));expect(again.save).not.toHaveBeenCalled();
 });
 it('切幕后：保存退出/冷恢复同ID，幕1已用提示到幕2/3不刷新，提示不扣星',()=>{
  const t=boot();t.start();t.app.activate('hint');stageTwo(t);expect(t.app.useHint()).toBe(false);t.next();t.app.activate('pause');t.app.activate('home');const before=snap(t);expect(before).toMatchObject({stageIndex:1,score:1000,combo:4,maxCombo:4,hint:{used:true}});
  const r=boot(t.durable());r.start();expect(snap(r)).toEqual(before);expect(r.app.useHint()).toBe(false);r.clear();r.tick(240);expect(r.app.useHint()).toBe(false);r.clear();r.tick(1100);expect(r.app.state()).toMatchObject({screen:'win',score:7800,mistakes:{stars:3}});
 });
 it('失败待兑付：原幕原ID/原请求恢复，剩余机会0；成功后只设为2且不补连击',()=>{
  const t=boot();t.start();t.blocked();stageTwo(t);t.next();t.fail();t.policy(p=>!Object.values(p.continueData.requests).some(r=>r.phase==='granted'));t.app.activate('free-continue');const before=snap(t);expect(before).toMatchObject({stageIndex:1,status:'pendingContinue',opportunities:0,totalErrors:3,combo:0,pendingReward:{phase:'confirmed'}});
  const r=boot(t.durable());r.start();expect(snap(r)).toEqual(before);expect(r.save).not.toHaveBeenCalled();r.app.activate('free-continue');expect(r.app.state()).toMatchObject({stageIndex:1,challengeId:before.challengeId,score:before.score,combo:0,mistakes:{remaining:2,errors:3,continueUsed:true}});
  for(let i=0;i<100;i++)r.app.resolveContinue({...before.pendingReward!,result:'rewarded'});expect(r.app.state().mistakes.remaining).toBe(2);expect(Object.keys(r.durable().continueData.requests)).toEqual([before.pendingReward!.requestId]);
  r.clear();r.tick(240);r.blocked();expect(r.app.state().mistakes.remaining).toBe(1);const again=boot(r.durable());again.start();expect(snap(again)).toEqual(snap(r));again.tick(450);again.blocked();expect(again.app.state()).toMatchObject({stageIndex:2,screen:'failure',mistakes:{remaining:0,errors:5,canContinue:false}});
 });
});
describe('提示/完成回执与原请求边界',()=>{
 it('提示只高亮当前available，不移除、不计分、不计错；用完按钮无操作',()=>{const t=boot();t.start();const before=t.app.state();t.app.activate('hint');const s=t.app.state();expect(s.available).toContain(s.hint.target);expect(s.removed).toEqual(before.removed);expect([s.score,s.combo,s.maxCombo,s.mistakes.errors,s.mistakes.remaining]).toEqual([0,0,0,0,3]);expect(s.controls.find(c=>c.id==='hint')?.disabled).toBe(true);const after=snap(t);t.app.activate('hint');expect(snap(t)).toEqual(after);});
 it('只有重开刷新提示、机会和挑战ID，跨恢复不刷新',()=>{const t=boot();t.start();t.app.activate('hint');stageTwo(t);const r=boot(t.durable());r.start();expect(r.app.useHint()).toBe(false);const old=r.app.state().challengeId;r.app.activate('pause');r.app.activate('restart');expect(r.app.state()).toMatchObject({stageIndex:0,score:0,mistakes:{remaining:3,errors:0,continueUsed:false},hint:{used:false}});expect(r.app.state().challengeId).not.toBe(old);expect(r.app.useHint()).toBe(true);});
 it('终幕完成快照恢复到结算，不再提交最佳/首通/stage或level事件',()=>{
  const t=boot();t.start();for(let i=0;i<3;i++){t.clear();if(i<2)t.tick(240);}const before=snap(t),progress=t.durable().wholeProgress;expect(before.status).toBe('completed');expect(before.whole!.events.map(e=>e.type)).toEqual(['stage_completed','stage_completed','stage_completed','level_completed']);
  for(let i=0;i<3;i++){const r=boot(t.durable());r.start();r.tick(2000);expect(r.app.state()).toMatchObject({screen:'win',score:7800,maxCombo:12,mistakes:{stars:3}});expect(snap(r)).toEqual(before);expect(r.durable().wholeProgress).toEqual(progress);expect(r.save).not.toHaveBeenCalled();}
 });
 it('grant已提交但未应用时中断，按原凭证仅恢复原幕2次，不再消耗资格',()=>{
  const t=boot();t.start();stageTwo(t);t.fail();let checkpoint:Progress|undefined;t.policy(p=>{if(Object.values(p.continueData.requests).some(r=>r.phase==='granted'&&!r.applied))checkpoint=clone(p);return true;});t.app.activate('free-continue');expect(checkpoint).toBeDefined();
  const r=boot(checkpoint);r.start();expect(r.app.state()).toMatchObject({stageIndex:1,mistakes:{remaining:0,continueUsed:false}});r.app.activate('free-continue');expect(r.app.state()).toMatchObject({stageIndex:1,mistakes:{remaining:2,errors:3,continueUsed:true}});expect(Object.keys(r.durable().continueData.requests)).toHaveLength(1);expect(r.durable().continueData.tutorial.claimed).toBe(true);
 });
 it('原视频未知终态只保留待兑付，不伪造完成或发机会',()=>{const p=parseProgress(undefined,{},'off',3);p.continueData.tutorial={eligible:false,claimed:true};const t=boot(p);t.start();stageTwo(t);t.fail();const req=t.app.requestContinue('video',()=>'available')!.request;t.app.resolveContinue({...req,result:'unknown'});const before=snap(t),r=boot(t.durable());r.start();expect(snap(r)).toEqual(before);expect(r.app.state().mistakes.remaining).toBe(0);expect(r.app.state().controls.map(c=>c.id)).not.toContain('free-continue');});
 it('重开后的迟到回调不切新局；显式恢复原请求才回原幕与原ID',()=>{
  const p=parseProgress(undefined,{},'off',3);p.continueData.tutorial={eligible:false,claimed:true};const t=boot(p);t.start();stageTwo(t);t.next();t.fail();const original=snap(t),req=t.app.requestContinue('video',()=>'available')!.request;t.app.activate('restart');const current=snap(t);
  for(let i=0;i<100;i++)t.app.resolveContinue({...req,result:'rewarded'});expect(snap(t)).toEqual(current);const r=boot(t.durable());r.start();expect(snap(r)).toEqual(current);expect(r.app.resumePending(req.requestId)).toBe(true);expect(r.app.state()).toMatchObject({challengeId:original.challengeId,stageIndex:1,score:original.score,mistakes:{remaining:0}});r.app.activate('free-continue');expect(r.app.state().mistakes.remaining).toBe(2);
 });
 it('不同幕数的入口不能兑现另一整关/幕的旧请求',()=>{
  const p=parseProgress(undefined,{},'off',3);p.continueData.tutorial={eligible:false,claimed:true};const t=boot(p);t.start();stageTwo(t);t.fail();const req=t.app.requestContinue('video',()=>'available')!.request;
  const other=boot(t.durable(),twoStageFixture);other.start();other.app.resolveContinue({...req,result:'rewarded'});const before=snap(other);expect(other.app.resumePending(req.requestId)).toBe(false);expect(snap(other)).toEqual(before);
 });
});
describe('同条记录原子保存与旧档保护',()=>{
 it('同请求拼接两个分别有效但幕不同的快照也必须拒绝，不能重新绑定请求',()=>{
  const a=boot();a.start();stageTwo(a);a.fail();a.app.requestContinue('tutorial');const b=boot();b.start();b.fail();b.app.requestContinue('tutorial');const raw=a.durable();(raw.challengeState as ChallengeStore).current=(b.durable().challengeState as ChallengeStore).current;const r=boot(raw);r.start();expect(r.app.state().snapshotDiagnostic.issue).toBe('invalid-snapshot');expect(r.save).not.toHaveBeenCalled();
 });
 it('幕事件/现场/本地续玩合同/整关完成在同一记录提交，不混合两个写入点',()=>{const t=boot();t.start();for(let i=0;i<3;i++){t.clear();if(i<2)t.tick(240);}for(const [p] of t.save.mock.calls){const s=(p.challengeState as ChallengeStore).current;if(s?.status==='completed'){expect((p.wholeProgress as WholeProgress).completed).toContain(s.whole!.recordKey);expect((p.wholeProgress as WholeProgress).bests[s.whole!.recordKey]).toBe(s.score);}}expect((t.durable().wholeProgress as WholeProgress).completed).toHaveLength(1);});
 it('拒写保留最后成功快照；保存退出失败停留现场，重试后同ID恢复',()=>{const t=boot();t.start();t.next();const durable=t.durable(),before=snap(t);t.policy(()=>false);t.next();t.app.activate('pause');t.app.activate('home');expect(t.app.state().screen).toBe('save-error');expect(t.durable()).toEqual(durable);const r=boot(durable);r.start();expect(snap(r)).toEqual(before);t.policy(()=>true);t.app.activate('retry-save');t.start();expect(t.app.state().score).toBe(300);expect(t.app.state().challengeId).toBe(before.challengeId);});
 it('P1-06旧成绩和D01迁移记录多次导入不重复授予或丢记录',()=>{let p=parseProgress({version:3,freeContinueUsed:true},{},'off',3);const fallback={...emptyWholeProgress(),bests:{old:4500},completed:['old'],unlockedLevel:2};for(let i=0;i<3;i++){const t=boot(p,threeStageFixture,fallback);t.start();p=t.durable();expect(p.continueData.migrationIds).toHaveLength(1);expect((p.wholeProgress as WholeProgress).bests).toEqual({old:4500});expect(p.continueData.tutorial.eligible).toBe(true);}});
 it.each(['content','rules','stageId','events','event-owner','peak','phase','hint-target','progress'] as const)('损坏/未知%s不会覆盖原记录',kind=>{
  const t=boot();t.start();stageTwo(t);const raw=t.durable(),s=(raw.challengeState as ChallengeStore).current!;
  if(kind==='content')s.contentVersion='future';if(kind==='rules')s.rulesVersion='future';if(kind==='stageId')s.whole!.stageId='missing';if(kind==='events')s.whole!.events=[];if(kind==='event-owner')s.whole!.events[0].challengeId='other';if(kind==='peak')s.maxCombo=1;if(kind==='phase')s.whole!.phase='completed';if(kind==='hint-target')s.hint={used:true,target:'north'};if(kind==='progress')(raw.wholeProgress as {version:number}).version=99;
  const original=clone(raw),r=boot(raw);r.start();expect(r.app.state()).toMatchObject({screen:'storage-notice',storageSaved:false});expect(r.save).not.toHaveBeenCalled();expect(r.durable()).toEqual(original);
 });
});
