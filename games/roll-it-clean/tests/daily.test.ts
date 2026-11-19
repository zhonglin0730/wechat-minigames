import {readFileSync} from 'node:fs';
import {describe,it,expect} from 'vitest';
import {canonicalContentIdentity} from '../src/core/content';
import {featuredPlaceholder} from '../src/core/content-catalog';
import {levels} from '../src/core/levels';
import {emptyDailyData,parseDailyData,queueCompletion,acceptCompletion,distinctCompleted,featuredDays,settleDailyTickets,dailyTicketKey,featuredQuestion,featuredRecordKey,completionDayFromAcceptance,DAILY_TICKET_RULE,type CompletionEvent,type ServerAcceptance} from '../src/core/daily';
import {emptyRecruitmentData,createRecruitmentLedger} from '../src/core/recruitment';
import {createLocalServerAccept} from '../src/platform/day';

const stages=(n:number)=>[{stageId:`stage-${n}`,level:levels[n-1]}];
const event=(id=1,n=1,entryMode:CompletionEvent['entryMode']='main'):CompletionEvent=>({type:'level_completed',eventId:`challenge-${id}:level_completed`,challengeId:`challenge-${id}`,canonicalIdentity:canonicalContentIdentity(stages(n)),entryMode,questionDate:entryMode==='daily_featured'?'2026-11-04':null});
const accepted=(events:CompletionEvent[],day='2026-11-05',unlocked=true)=>events.reduce((data,e)=>acceptCompletion(queueCompletion(data,e),e.eventId,{accepted:true,serverDay:day},unlocked),emptyDailyData());
const opened=()=>{const r=emptyRecruitmentData();r.firstRecruitmentTicketGranted=true;r.collection.highestMainLevelCleared=3;r.collection.freeTickets=1;r.collection.consecutiveDuplicates=2;return r;};

describe('P2-C canonical与冻结题单',()=>{
 it('v2日券随第8关招募开放，其余题单与日券合同仍按revision',()=>{
  const revision=JSON.parse(readFileSync(new URL('../docs/commercial-v1/revision.json',import.meta.url),'utf8'));
  const r=revision.free_recruitment_tickets.daily_two_distinct_level_grant;
  expect(DAILY_TICKET_RULE).toEqual({tickets:r.tickets,requiredDistinct:r.required_distinct_completed_content_sets,maxClaimsPerDay:r.max_claims_per_account_day,unlocksAfterMainLevel:8});
  expect(revision.daily_featured.levels_offered_per_day).toBe(1);expect(r.can_include_same_day_completions_before_task_unlock).toBe(true);
  expect(revision.daily_featured.identity_ignores).toEqual(['entry_mode','display_date','retry_id','skin_or_palette','order_of_the_same_layout_set']);
  expect(JSON.parse(dailyTicketKey('account','2026-11-05'))).toEqual(['account','2026-11-05','daily_two_distinct_ticket']);
  expect(r.reward_unique_key).toEqual(revision.reward_consistency.daily_ticket_unique_key);
 });
 it.each(['entry_mode','display_date','retry_id','skin_or_palette','order_of_the_same_layout_set'])('canonical忽略%s',field=>{
  const source=[...stages(1),...stages(2)],changed=source.map(s=>({...s,level:{...s.level,ribbons:s.level.ribbons.map(r=>({...r}))}}));
  if(field==='skin_or_palette')changed.forEach(s=>s.level.ribbons.forEach(r=>{r.color=(r.color+1)%6;}));
  if(field==='order_of_the_same_layout_set')changed.reverse().forEach(s=>s.level.ribbons.reverse());
  expect(canonicalContentIdentity(Object.assign(changed,{[field]:'changed'}))).toBe(canonicalContentIdentity(source));
 });
 it('布局重命名、同集合重复幕不造新身份，不同底层坐标集合有不同身份',()=>{
  expect(canonicalContentIdentity([...stages(1),...stages(2),...stages(1)])).toBe(canonicalContentIdentity([...stages(2),...stages(1)]));
  expect(canonicalContentIdentity(stages(1))).not.toBe(canonicalContentIdentity(stages(2)));
  expect(canonicalContentIdentity(stages(1))).toBe(canonicalContentIdentity(featuredPlaceholder.stages));
 });
 it('每天同一题单版本和只读占位题；日期分开，不借旧简报生产题库',()=>{
  expect(featuredQuestion('2026-11-04')).toEqual(featuredQuestion('2026-11-04'));
  expect(featuredQuestion('2026-11-05').questionId).toBe(featuredQuestion('2026-11-04').questionId);
  expect(featuredRecordKey(featuredQuestion('2026-11-05'))).not.toBe(featuredRecordKey(featuredQuestion('2026-11-04')));
  expect(featuredPlaceholder.stages[0].level).toBe(levels[0]);
 });
});
describe('P2-C接纳、事实与日券原子候选',()=>{
 it('点点统计已接纳的不同精选题日，忽略主线、拒绝、重复及跨日重玩',()=>{
  const dates=Array.from({length:14},(_,i)=>`2026-11-${String(1+i*2).padStart(2,'0')}`);
  let data=accepted([event(1),event(2,1,'replay')],'2026-11-01',false);
  for(const [i,questionDate] of dates.entries()){
   const e={...event(i+3,1,'daily_featured'),questionDate};
   data=queueCompletion(data,e);
   expect(featuredDays(acceptCompletion(data,e.eventId,{accepted:false},false))).toBe(i);
   data=acceptCompletion(data,e.eventId,{accepted:true,serverDay:'2026-11-29'},false);
  }
  const duplicate={...event(17,1,'daily_featured'),questionDate:dates[0]};
  data=acceptCompletion(queueCompletion(data,duplicate),duplicate.eventId,{accepted:true,serverDay:'2026-11-30'},false);
  expect(featuredDays(parseDailyData(data))).toBe(14);
  expect(settleDailyTickets(data,opened()).daily.ticketGrants).toEqual([]);
 });
 it('同集合多入口1种，不同集合2种；题日不参与奖日',()=>{
  let d=accepted([event(1),event(2,1,'replay'),event(3,1,'daily_featured')]);expect(distinctCompleted(d,'2026-11-05')).toBe(1);
  d=acceptCompletion(queueCompletion(d,event(4,2)),event(4).eventId,{accepted:true,serverDay:'2026-11-05'},true);expect(distinctCompleted(d,'2026-11-05')).toBe(2);
  expect(settleDailyTickets(d,opened()).recruitment.collection.freeTickets).toBe(2);expect(distinctCompleted(d,'2026-11-04')).toBe(0);
 });
 it('未开放事实保留；开放当天能回看同日事实，不补此前其他日',()=>{
  const d=accepted([event(1),event(2,2)],'2026-11-04',false);
  expect(settleDailyTickets(d,opened()).daily.ticketGrants).toEqual([]);
  const today=acceptCompletion(queueCompletion(d,event(3)),event(3).eventId,{accepted:true,serverDay:'2026-11-04'},true);
  expect(settleDailyTickets(today,opened()).daily.ticketGrants).toEqual([dailyTicketKey(d.accountId,'2026-11-04')]);
  const tomorrow=acceptCompletion(queueCompletion(d,event(3)),event(3).eventId,{accepted:true,serverDay:'2026-11-05'},true);
  expect(settleDailyTickets(tomorrow,opened()).daily.ticketGrants).toEqual([]);
 });
 it('离线/拒绝保持原队列，次日接纳才出队并按接纳日计数',()=>{
  const e=event(1,1,'daily_featured'),queued=queueCompletion(emptyDailyData(),e);
  expect(acceptCompletion(queued,e.eventId,{accepted:false},true)).toBe(queued);
  const d=acceptCompletion(queued,e.eventId,{accepted:true,serverDay:'2026-11-06'},true);
  expect(d.pending).toEqual([]);expect(d.accepted[0]).toMatchObject({completionDay:'2026-11-06',event:{questionDate:'2026-11-04'}});
 });
 it('事件与回执重放100次只发1券；发券不清保底，也不产生印或猫',()=>{
  let d=accepted([event(1),event(2,2)]),r=opened();
  for(let i=0;i<100;i++){
   d=queueCompletion(d,event(1));d=acceptCompletion(d,event(1).eventId,{accepted:true,serverDay:'2026-11-06'},true);
   const next=settleDailyTickets(d,r);d=next.daily;r=next.recruitment;
  }
  expect(r.collection).toEqual({...opened().collection,freeTickets:2});expect(d.ticketGrants).toHaveLength(1);expect(d.accepted).toHaveLength(2);
 });
 it('跨日计数重置，每日各最多1券；已花掉昨日券也不重新领取',()=>{
  let next=settleDailyTickets(accepted([event(1),event(2,2)]),opened());next.recruitment.collection.freeTickets=0;
  let d=acceptCompletion(queueCompletion(next.daily,event(3)),event(3).eventId,{accepted:true,serverDay:'2026-11-06'},true);
  expect(settleDailyTickets(d,next.recruitment).recruitment.collection.freeTickets).toBe(0);
  d=acceptCompletion(queueCompletion(d,event(4,2)),event(4).eventId,{accepted:true,serverDay:'2026-11-06'},true);
  next=settleDailyTickets(d,next.recruitment);expect(next.recruitment.collection.freeTickets).toBe(1);expect(next.daily.ticketGrants).toHaveLength(2);
 });
 it('同事件ID改变内容拒绝，不用新入口覆盖旧事实',()=>{
  const d=queueCompletion(emptyDailyData(),event(1));expect(()=>queueCompletion(d,event(1,2))).toThrow('completion-event-conflict');
 });
 it('平面事件字段顺序改变仍是同一事件，100次重放不冲突或重复入队',()=>{
  const e=event(),reordered=Object.fromEntries(Object.entries(e).reverse()) as unknown as CompletionEvent,d=queueCompletion(emptyDailyData(),reordered);
  for(let i=0;i<100;i++)expect(queueCompletion(d,e)).toBe(d);expect(d.pending).toHaveLength(1);
 });
 it.each(['rewarded','dismissed','unavailable'] as const)('prepared期间先存事实，%s终态同步发券，冷恢复/重放不丢不重',result=>{
  let d=accepted([event(1),event(2,2)]),durableR=opened(),durableD=d;
  const host={random:()=>0,settle:(r:ReturnType<typeof opened>)=>{const next=settleDailyTickets(d,r);durableD=next.daily;return next.recruitment;},save:(r:ReturnType<typeof opened>)=>{durableR=r;d=durableD;return true;}};
  // 模拟P2-A2的prepared已先落盘，此时完成事实才到达。
  const first=createRecruitmentLedger(opened(),{random:()=>0,save:r=>{durableR=r;return true;}});first.beginDraw('busy','video');
  const cold=createRecruitmentLedger(durableR,host);cold.flush();expect(durableR.collection.freeTickets).toBe(1);expect(d.ticketGrants).toEqual([]);
  for(let i=0;i<100;i++)cold.resolveDraw('busy',result);
  expect(durableR.collection.freeTickets).toBe(2);expect(d.ticketGrants).toHaveLength(1);expect(durableR.collection.consecutiveDuplicates).toBe(result==='rewarded'?0:2);
 });
 it('本地接纳桩离线不接纳，同事件首次接纳日冻结，不因时钟变动改回执',()=>{
  let online=false,day='2026-11-05';const accept=createLocalServerAccept(()=>day,()=>online),e=event(1);
  expect(accept(e)).toEqual({accepted:false});online=true;expect(accept(e).serverDay).toBe(day);day='2026-11-04';expect(accept(e).serverDay).toBe('2026-11-05');
 });
 it.each([{accepted:true},{accepted:true,serverDay:'2026-02-30'},{accepted:true,serverDay:'yesterday'},{accepted:'yes',serverDay:'2026-11-05'},null])('坏接纳回执拒绝：%j',reply=>{
  expect(()=>completionDayFromAcceptance(reply as ServerAcceptance)).toThrow();
 });
 it.each([null,{version:99}, {pending:null}, {pending:[{...event(),type:'stage_completed'}]}, {pending:[event(),event()]}, {accepted:[{event:event(),completionDay:'2026-02-30',taskUnlocked:true}]}, {ticketGrants:['fake']}, {featuredRecords:{bad:100}}, {active:{question:featuredQuestion('2026-11-04'),challengeId:'bad',snapshot:null}}])('未知/坏档拒绝，旧版缺字段由调用方初始化：%j',patch=>{
  expect(()=>parseDailyData(patch===null?null:{...emptyDailyData(),...patch})).toThrow();
 });
 it('有效队列、已接纳事实和发券唯一键可冷载往返',()=>{
  const d=settleDailyTickets(accepted([event(1),event(2,2)]),opened()).daily;
  expect(parseDailyData(JSON.parse(JSON.stringify(d)))).toEqual(d);
  expect(parseDailyData(queueCompletion(d,event(3,1,'daily_featured'))).pending).toHaveLength(1);
 });
});
