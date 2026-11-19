import {describe,it,expect,vi} from 'vitest';
import {parseProgress,type Progress} from '../src/core/progress';
import {emptyRecruitmentData,parseRecruitmentData} from '../src/core/recruitment';
import {CAT_COLLECTION_V2} from '../src/core/cat-collection';
import {emptyDailyData,parseDailyData,distinctCompleted,featuredDays,featuredQuestion,type ServerAccept,type ServerAcceptance} from '../src/core/daily';
import {createProduct} from '../src/render/product';
import {levels} from '../src/core/levels';
import {mainIdentity,type WholeLevel} from '../src/core/content';
import {emptyWholeProgress} from '../src/core/whole-run';
import {twoStageFixture} from './fixtures/whole-levels';
import {visibleEndPoint} from '../src/render/hit';
import {boardPoint} from '../src/render/layout';
import type {CanvasContext} from '../src/render/types';

const clone=<T>(v:T):T=>JSON.parse(JSON.stringify(v));
function boot(raw?:unknown,definition?:WholeLevel,accept?:ServerAccept){
 let durable=raw===undefined?undefined:clone(raw),now=0,day='2026-11-04',reply:ServerAcceptance={accepted:true,serverDay:day},allow=true;
 const noop=()=>{},ctx={createLinearGradient:()=>({addColorStop:noop})} as unknown as CanvasContext;
 for(const key of ['save','restore','translate','rotate','scale','fillRect','strokeRect','clearRect','clip','beginPath','closePath','fill','stroke','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','setLineDash','fillText','drawImage'] as const)(ctx[key] as unknown)=noop;
 const save=vi.fn((p:Progress)=>{if(!allow)return false;durable=clone(p);return true;});
 const serverAccept=vi.fn((e:Parameters<ServerAccept>[0])=>accept?accept(e):reply);
 const app=createProduct(ctx,{art:{status:'failed',images:{},failed:[]},progress:parseProgress(raw,{},'off',definition?2:20),save,now:()=>now,serverDay:()=>day,serverAccept,random:()=>0,
  sound:{enabled:false,unlock:noop,play:noop}},definition?definition.stages.map(s=>s.level):levels,definition?{definition,index:2,count:120,progress:emptyWholeProgress()}:undefined);
 app.resize(390,844,8,8);
 function tick(){now+=400;app.draw(now);}
 function tap(){const s=app.state(),p=visibleEndPoint(s.ribbons,new Set(s.removed),s.available[0]),q=boardPoint(p.x,p.y,s.layout);app.pointerDown(1,q.x,q.y);app.pointerUp(1,q.x,q.y);}
 function clear(){const n=app.state().ribbons.length;for(let i=0;i<n&&app.state().removed.length<n;i++)tap();expect(app.state().removed).toHaveLength(n);}
 function finish(){if(app.state().screen==='rule')app.activate('understood');for(let i=0;i<(app.state().whole?.stageCount??1);i++){clear();tick();}expect(app.state().screen).toBe('win');}
 return {app,save,serverAccept,tick,tap,clear,finish,start:()=>app.activate('start'),daily:()=>parseDailyData((durable as Progress).dailyData),
  durable:()=>clone(durable) as Progress,reply:(v:ServerAcceptance)=>{reply=v;},day:(v:string)=>{day=v;},allow:(v:boolean)=>{allow=v;}};
}
function unlocked(){const p=parseProgress(undefined,{},'off',20),r=emptyRecruitmentData(CAT_COLLECTION_V2);r.firstRecruitmentTicketGranted=true;r.collection.highestMainLevelCleared=8;r.collection.freeTickets=1;p.recruitmentData=r;return p;}

describe('P2-C真实完成与Progress整条合同',()=>{
 it('第8关前不可领；主线事实先接纳，关8开放回看并发日券，重玩不重发',()=>{
  const t=boot();expect(t.app.state().daily).toMatchObject({unlocked:false,count:0,claimed:false});t.start();t.finish();
  expect(t.app.state().daily).toMatchObject({unlocked:false,count:1,claimed:false});t.app.activate('next');t.finish();
  for(let n=2;n<8;n++){
   expect(t.app.state().daily).toMatchObject({unlocked:false,count:2,claimed:false});
   t.app.activate('next');t.finish();
  }
  expect(t.app.state().daily).toMatchObject({unlocked:true,count:2,claimed:true,pending:0});
  expect(parseRecruitmentData(t.durable().recruitmentData).collection.freeTickets).toBe(2);
  for(let i=0;i<100;i++)t.app.syncDaily();expect(t.daily().ticketGrants).toHaveLength(1);
  t.app.activate('replay');t.finish();expect(parseRecruitmentData(t.durable().recruitmentData).collection.freeTickets).toBe(2);
  expect(t.app.state().daily!.duplicate).toBe(true);expect(t.daily().accepted.map(r=>r.event.entryMode)).toEqual([...Array(8).fill('main'),'replay']);
 });
 it('精选真实通关不改主线、首通、花花、关8券、章奖或额外货币；独立记录可重来',()=>{
  const t=boot(),before=t.app.state().progress;t.app.activate('featured');t.app.activate('featured-start');t.finish();
  const p=t.durable(),r=parseRecruitmentData(p.recruitmentData);expect(p.bests).toEqual({});
  for(const k of ['currentLevel','unlockedLevel','tutorialDone'] as const)expect(p[k]).toBe(before[k]);
  expect(r.collection).toEqual(emptyRecruitmentData().collection);expect(Object.keys(t.daily().featuredRecords)).toHaveLength(1);
  expect(t.app.state().daily).toMatchObject({completed:true,count:1,claimed:false});
  t.app.activate('replay');t.finish();expect(t.daily().accepted).toHaveLength(2);expect(t.app.state().daily!.count).toBe(1);
  t.app.activate('daily-home');t.start();t.finish();expect(t.app.state().daily!.count).toBe(1);expect(t.app.state().daily!.duplicate).toBe(true);
  expect(parseRecruitmentData(t.durable().recruitmentData).collection.ownedCats).toEqual(['orange']);
 });
 it('14 个不连续精选题日实玩解锁点点，同题日重玩无重复，冷启动保留',()=>{
  const t=boot();
  for(let i=0;i<14;i++){
   const day=`2026-11-${String(1+i*2).padStart(2,'0')}`;
   t.day(day);t.reply({accepted:true,serverDay:day});
   t.app.activate('featured');t.app.activate('featured-start');t.finish();
   expect(featuredDays(t.daily())).toBe(i+1);
   expect(parseRecruitmentData(t.durable().recruitmentData).collection.ownedCats.includes('siamese')).toBe(i===13);
   if(i===13){t.app.activate('replay');t.finish();expect(featuredDays(t.daily())).toBe(14);}
   t.app.activate('daily-home');
  }
  const cold=boot(t.durable());
  expect(cold.app.state().collection!.cats.find(cat=>cat.id==='siamese')?.status).toBe('owned');
  expect(parseRecruitmentData(cold.durable().recruitmentData).collection.ownedCats).toEqual(['orange','siamese']);
 });
 it('糯糯在第3件摆件落盘时解锁，拆掉摆件及冷启动也不收回',()=>{
  const raw={...parseProgress(undefined,{5:100,10:100,15:100},'off',20),currentLevel:1,longlineCats:{version:1,packed:300,pets:50,lastSlotSaves:0}};
  const t=boot(raw);
  t.start();t.app.pause();t.app.activate('home');t.app.activate('cats');t.app.activate('memorial');
  for(const i of [1,2])t.app.activate(`decor-decor_c1_${i}`);
  expect(t.app.state().longlineCats.placedDecorCount).toBe(2);
  expect(parseRecruitmentData(t.durable().recruitmentData).collection.ownedCats).not.toContain('ragdoll');
  const before=t.durable();
  t.allow(false);t.app.activate('decor-decor_c1_3');
  expect(t.durable()).toEqual(before);expect(t.app.state().longlineCats.placedDecorCount).toBe(2);
  t.allow(true);t.app.activate('decor-decor_c1_3');
  expect(parseRecruitmentData(t.durable().recruitmentData).collection.ownedCats).toContain('ragdoll');
  t.app.activate('decor-decor_c1_3');
  const cold=boot(t.durable());
  expect(cold.app.state().longlineCats.placedDecorCount).toBe(2);
  expect(cold.app.state().collection!.cats.find(cat=>cat.id==='ragdoll')?.status).toBe('owned');
 });
 it('摸猫达到门槛时与猫咪奖励一起持久化，拒写后可以重试',()=>{
  const raw={...parseProgress(undefined,{5:100,10:100,15:100},'off',20),currentLevel:1,longlineCats:{version:1,packed:300,pets:49,lastSlotSaves:0}};
  const t=boot(raw);
  t.start();t.app.pause();t.app.activate('home');t.app.activate('cats');t.app.activate('memorial');
  for(const i of [1,2,3])t.app.activate(`decor-decor_c1_${i}`);
  t.app.activate('cats');t.app.activate('collection-home');
  expect(t.app.state().longlineCats.placedDecorCount).toBe(3);
  expect(parseRecruitmentData(t.durable().recruitmentData).collection.ownedCats).not.toContain('ragdoll');
  t.allow(false);t.app.activate('pet-cat');
  expect(t.app.state().longlineCats.pets).toBe(49);
  t.allow(true);t.app.activate('pet-cat');
  expect(t.app.state().longlineCats.pets).toBe(50);
  expect(parseRecruitmentData(t.durable().recruitmentData).collection.ownedCats).toContain('ragdoll');
 });
 it('同一集合主线/重玩/精选都只有1种，不同集合第2种才发券',()=>{
  const t=boot(unlocked());t.start();t.finish();t.app.activate('replay');t.finish();
  t.app.activate('replay');t.app.pause();t.app.activate('home');t.app.activate('featured');t.app.activate('featured-start');t.finish();
  expect(t.app.state().daily).toMatchObject({count:1,claimed:false,duplicate:true});
  t.app.activate('daily-home');t.app.activate('levels');t.app.activate('level-2');t.finish();expect(t.app.state().daily).toMatchObject({count:2,claimed:true});
 });
 it('单幕、中间幕、弃局不计；正式整关只在终幕入队并接纳',()=>{
  const definition={...twoStageFixture,...mainIdentity},t=boot(undefined,definition);t.start();t.tap();t.app.pause();t.app.activate('home');
  expect(t.daily().pending).toEqual([]);expect(t.daily().accepted).toEqual([]);t.start();t.clear();
  expect(t.app.state().whole!.events.map(e=>e.type)).toEqual(['stage_completed']);expect(t.serverAccept).not.toHaveBeenCalled();
  t.tick();t.clear();t.tick();expect(t.daily().accepted).toHaveLength(1);expect(t.daily().accepted[0].event.type).toBe('level_completed');
 });
 it('失败、续玩中途均不计日券',()=>{
  const definition={...twoStageFixture,...mainIdentity},t=boot(undefined,definition);t.start();t.clear();t.tick();
  for(let i=0;i<3;i++){
   const s=t.app.state(),id=s.blockers.find(row=>row.by.length&&!s.removed.includes(row.id))!.id,p=visibleEndPoint(s.ribbons,new Set(s.removed),id),q=boardPoint(p.x,p.y,s.layout);
   t.app.pointerDown(1,q.x,q.y);t.app.pointerUp(1,q.x,q.y);t.tick();
  }
  expect(t.app.state().screen).toBe('failure');expect(t.serverAccept).not.toHaveBeenCalled();t.app.activate('free-continue');
  expect(t.app.state().screen).toBe('playing');expect(t.daily().accepted).toEqual([]);expect(t.daily().pending).toEqual([]);
 });
 it('11月4日精选跨午夜与冷恢复仍冻结4日题单，5日完成只计服务器5日',()=>{
  const t=boot(unlocked());t.app.activate('featured');t.app.activate('featured-start');t.tap();t.app.pause();
  const frozen=t.durable(),q=t.app.state().daily!.question;t.day('2026-11-05');t.reply({accepted:true,serverDay:'2026-11-05'});
  const cold=boot(frozen);cold.day('2026-11-05');cold.reply({accepted:true,serverDay:'2026-11-05'});cold.app.activate('featured');cold.app.activate('featured-start');
  expect(cold.app.state().daily!.question).toEqual(q);expect(cold.app.state().removed).toHaveLength(1);cold.finish();
  expect(cold.daily().accepted[0]).toMatchObject({completionDay:'2026-11-05',event:{questionDate:'2026-11-04',entryMode:'daily_featured'}});
  expect(distinctCompleted(cold.daily(),'2026-11-04')).toBe(0);expect(distinctCompleted(cold.daily(),'2026-11-05')).toBe(1);
 });
 it('只看题页不提前冻结开局日；跨日免费重来创建当天新挑战',()=>{
  const t=boot();t.app.activate('featured');t.day('2026-11-05');t.app.activate('featured-start');
  expect(t.app.state().daily!.question.questionDate).toBe('2026-11-05');const id=t.app.state().challengeId;
  t.app.pause();t.day('2026-11-06');t.app.activate('restart');expect(t.app.state().daily!.question.questionDate).toBe('2026-11-06');expect(t.app.state().challengeId).not.toBe(id);
 });
 it('离线完成冷启动保留待同步，次日联网出队且计接纳日；拒绝保持可见',()=>{
  const t=boot(unlocked());t.reply({accepted:false});t.app.activate('featured');t.app.activate('featured-start');t.finish();
  expect(t.app.state().daily).toMatchObject({pending:1,count:0,completed:true});const p=t.durable();
  const cold=boot(p,undefined,()=>({accepted:false}));expect(cold.app.state().daily!.pending).toBe(1);cold.app.syncDaily();expect(cold.daily().pending).toHaveLength(1);
  const connected=boot(p,undefined,()=>({accepted:true,serverDay:'2026-11-06'}));
  expect(connected.daily().pending).toEqual([]);expect(connected.daily().accepted[0].completionDay).toBe('2026-11-06');
 });
 it('设备回拨不当奖日凭证，注入接纳日始终胜过serverDay显示日',()=>{
  const t=boot(unlocked());t.day('2026-11-03');t.reply({accepted:true,serverDay:'2026-11-05'});t.start();t.finish();
  expect(t.daily().accepted[0].completionDay).toBe('2026-11-05');expect(distinctCompleted(t.daily(),'2026-11-03')).toBe(0);
 });
 it('接纳保存拒写不提交半档；同进程次日重试仍使用首次接纳回执',()=>{
  const t=boot(unlocked());t.reply({accepted:false});t.start();t.finish();const queued=t.durable();t.reply({accepted:true,serverDay:'2026-11-05'});t.allow(false);t.app.syncDaily();
  expect(t.durable()).toEqual(queued);expect(t.app.state().daily!.pending).toBe(1);t.reply({accepted:true,serverDay:'2026-11-06'});t.allow(true);t.app.syncDaily();
  expect(t.daily().accepted[0].completionDay).toBe('2026-11-05');expect(t.app.state().daily!.pending).toBe(0);
 });
 it('接纳拒写同时冻结当时开放状态，次日才过关8不能把昨日事实误当昨日已开放发券',()=>{
  let t:ReturnType<typeof boot>,calls=0,day='2026-11-04';
  t=boot(undefined,undefined,()=>{if(++calls===2)t.allow(false);return {accepted:true,serverDay:day};});
  t.start();t.finish();t.app.activate('next');t.finish();expect(t.app.state().daily!.pending).toBe(1);
  t.allow(true);day='2026-11-05';t.day(day);
  for(let n=3;n<=8;n++){t.app.activate('next');t.finish();}
  expect(t.daily().accepted[1]).toMatchObject({completionDay:'2026-11-04',taskUnlocked:false});
  expect(t.daily().ticketGrants).toEqual([JSON.stringify(['local-development-account','2026-11-05','daily_two_distinct_ticket'])]);
  expect(parseRecruitmentData(t.durable().recruitmentData).collection.freeTickets).toBe(2);
 });
 it.each(['rewarded','dismissed','unavailable'] as const)('真实完成日券与prepared共存，冷恢复%s后同档发券，重试100次不重发',result=>{
  const raw=unlocked(),r=parseRecruitmentData(raw.recruitmentData);r.collection.highestMainLevelCleared=10;r.collection.freeTickets=3;raw.recruitmentData=r;
  const t=boot(raw);t.app.recruitment!.beginDraw('busy','video');t.start();t.finish();t.app.activate('next');t.finish();
  expect(t.app.state().daily).toMatchObject({count:2,claimed:false,waitingForDraw:true});expect(t.daily().ticketGrants).toEqual([]);
  const cold=boot(t.durable());for(let i=0;i<100;i++)cold.app.recruitment!.resolveDraw('busy',result);
  expect(cold.daily().ticketGrants).toHaveLength(1);expect(parseRecruitmentData(cold.durable().recruitmentData).collection.freeTickets).toBe(4);
 });
 it('券prepared的授予拒写保持原券与未发日券；冷恢复同次扣券和补日券，余额不丢不重',()=>{
  const raw=unlocked(),r=parseRecruitmentData(raw.recruitmentData);r.collection.freeTickets=3;raw.recruitmentData=r;
  const t=boot(raw);t.app.recruitment!.beginDraw('ticket-busy','ticket');t.start();t.finish();t.app.activate('next');t.finish();
  const before=t.durable();t.allow(false);expect(t.app.recruitment!.resolveDraw('ticket-busy').status).toBe('write-failed');expect(t.durable()).toEqual(before);
  const cold=boot(before);for(let i=0;i<100;i++)cold.app.recruitment!.resolveDraw('ticket-busy');
  expect(cold.daily().ticketGrants).toHaveLength(1);expect(parseRecruitmentData(cold.durable().recruitmentData).collection.freeTickets).toBe(3);
 });
 it('主线未完成快照与精选快照分开，返回主线仍恢复原挑战，不重放成绩',()=>{
  const t=boot();t.start();t.tap();t.app.pause();t.app.activate('home');const main=t.durable().challengeState;
  t.app.activate('featured');t.app.activate('featured-start');t.tap();t.app.pause();t.app.activate('home');
  expect(t.durable().challengeState).toEqual(main);t.start();expect(t.app.state().snapshot!.challengeId).toBe((main as {current:{challengeId:string}}).current.challengeId);expect(t.app.state().removed).toHaveLength(1);
 });
 it('精选中主线续玩迟到回执仍更新原pending快照，冷启动可回原幕兑现，不套到精选',()=>{
  const definition={...twoStageFixture,...mainIdentity},t=boot(undefined,definition);t.start();t.clear();t.tick();
  for(let i=0;i<3;i++){const s=t.app.state(),id=s.blockers.find(r=>r.by.length)!.id,p=visibleEndPoint(s.ribbons,new Set(s.removed),id),q=boardPoint(p.x,p.y,s.layout);t.app.pointerDown(1,q.x,q.y);t.app.pointerUp(1,q.x,q.y);t.tick();}
  const request=t.app.requestContinue('tutorial')!.request,cold=boot(t.durable(),definition);cold.app.activate('featured');cold.app.activate('featured-start');
  expect(cold.app.resolveContinue({...request,result:'rewarded'})).toBe('pending-original');expect(cold.app.state().screen).toBe('playing');
  const again=boot(cold.durable(),definition);expect(again.app.state().snapshotDiagnostic.writeBlocked).toBe(false);again.app.activate('featured');again.app.activate('featured-start');
  expect(again.app.resumePending(request.requestId)).toBe(true);expect(again.app.state().screen).toBe('failure');expect(again.app.state().snapshot!.stageIndex).toBe(1);
  again.app.activate('free-continue');expect(again.app.state().mistakes.remaining).toBe(2);expect(again.daily().accepted).toEqual([]);
 });
 it.each(['P2-A2','P2-B'])('%s旧档缺dailyData只读迁移，载入不写不补历史券',version=>{
  const raw=unlocked();if(version==='P2-B')raw.companionCat='orange';const t=boot(raw);
  expect(t.save).not.toHaveBeenCalled();expect(t.app.state().daily).toMatchObject({pending:0,count:0,claimed:false});expect(t.durable()).toEqual(raw);
 });
 it.each([null,{}, {version:99}, {...emptyDailyData(),pending:'bad'}, {...emptyDailyData(),active:{question:featuredQuestion('2026-11-04'),challengeId:'challenge-1',snapshot:{}}}])('坏dailyData %j拒绝所有写入，不降级空档',bad=>{
  const raw={...unlocked(),dailyData:bad},t=boot(raw);t.app.activate('settings');t.app.activate('sound');t.app.activate('close');t.app.activate('featured');
  expect(t.app.state().screen).toBe('storage-notice');expect(t.save).not.toHaveBeenCalled();expect(t.durable()).toEqual(raw);
 });
});
