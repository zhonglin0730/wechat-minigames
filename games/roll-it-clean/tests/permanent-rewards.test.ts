import {readFileSync} from 'node:fs';
import {describe,it,expect,vi} from 'vitest';
import {DECORATIONS,CHAPTER_TICKET_LEVELS,LOCAL_ACCOUNT_ID,PERMANENT_MIGRATION_ID,preparePermanentData,parsePermanentData,
  queueMainClear,settlePermanentRewards,mainFirstClearKey,chapterTicketKey,decorGrantKey,legacyMainId,type PermanentData} from '../src/core/permanent-rewards';
import {parseProgress,type Progress} from '../src/core/progress';
import {emptyRecruitmentData,parseRecruitmentData,createRecruitmentLedger,type RecruitmentData} from '../src/core/recruitment';
import {CAT_COLLECTION_V2} from '../src/core/cat-collection';
import {parseContinueData,createContinueLedger,TEACHING_MIGRATION_ID} from '../src/core/continue-ledger';
import {emptyDailyData,queueCompletion,acceptCompletion} from '../src/core/daily';
import {mainIdentity,sampleIdentity,recordAddress,canonicalContentIdentity,type WholeLevel} from '../src/core/content';
import {emptyWholeProgress} from '../src/core/whole-run';
import {levels} from '../src/core/levels';
import {twoStageFixture} from './fixtures/whole-levels';
import {createProduct} from '../src/render/product';
import {visibleEndPoint} from '../src/render/hit';
import {boardPoint} from '../src/render/layout';
import {loadProgress,saveProgress} from '../src/platform/progress';
import {createRecordStorage as webStorage} from '../src/platform/web/records';
import {createRecordStorage as wechatStorage} from '../src/platform/wechat/records';
import type {CanvasContext} from '../src/render/types';

const clone=<T>(v:T):T=>JSON.parse(JSON.stringify(v));
const empty=()=>emptyRecruitmentData(CAT_COLLECTION_V2);
const fixture=JSON.parse(readFileSync(new URL('./fixtures/legacy-p2-d.json',import.meta.url),'utf8'));
const definition=(n:number):WholeLevel=>({...twoStageFixture,...mainIdentity,id:legacyMainId(n)});
function boot(raw?:unknown,whole?:WholeLevel,index=0){
  let durable=raw===undefined?undefined:clone(raw),now=0,allow=true,online=false;
  const noop=()=>{},ctx={createLinearGradient:()=>({addColorStop:noop})} as unknown as CanvasContext;
  for(const k of ['save','restore','translate','rotate','scale','fillRect','strokeRect','clearRect','clip','beginPath','closePath','fill','stroke','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','setLineDash','fillText','drawImage'] as const)(ctx[k] as unknown)=noop;
  const save=vi.fn((p:Progress)=>{if(!allow)return false;durable=clone(p);return true;}),random=vi.fn(()=>0);
  const app=createProduct(ctx,{art:{status:'failed',images:{},failed:[]},progress:parseProgress(raw,{},'off',whole?whole.stages.length:20),save,random,now:()=>now,
    serverDay:()=>'2026-11-06',serverAccept:()=>({accepted:online,serverDay:'2026-11-06'}),sound:{enabled:false,unlock:noop,play:noop}},
    whole?whole.stages.map(s=>s.level):levels,whole?{definition:whole,index,count:120,progress:emptyWholeProgress()}:undefined);
  app.resize(390,844,8,8);
  function tick(){now+=500;app.draw(now);}
  function tap(id=app.state().available[0]){const s=app.state(),p=visibleEndPoint(s.ribbons,new Set(s.removed),id),q=boardPoint(p.x,p.y,s.layout);app.pointerDown(1,q.x,q.y);app.pointerUp(1,q.x,q.y);}
  function clear(){if(app.state().screen==='rule')app.activate('understood');const n=app.state().ribbons.length;for(let i=0;i<n&&app.state().removed.length<n;i++)tap();expect(app.state().removed).toHaveLength(n);}
  function finish(){for(let i=0;i<(whole?.stages.length??1);i++){clear();tick();}expect(app.state().screen).toBe('win');}
  function blocked(){const s=app.state(),id=s.blockers.find(b=>b.by.length&&!s.removed.includes(b.id))!.id;tap(id);tick();}
  function persist(){app.activate('settings');app.activate('sound');}
  return {app,save,random,tick,tap,clear,finish,blocked,persist,start:()=>app.activate('start'),durable:()=>clone(durable) as Progress,
    allow:(v:boolean)=>{allow=v;},online:(v:boolean)=>{online=v;}};
}
const recruitment=(p:Progress)=>parseRecruitmentData(p.recruitmentData);
const permanent=(p:Progress)=>parsePermanentData(p.permanentData,recruitment(p));
const count=(p:PermanentData,kind:string)=>p.grants.filter(g=>g.kind===kind).length;
function contract(initial?:{permanent:PermanentData;recruitment:RecruitmentData}){
  let current=initial?.permanent??preparePermanentData(parseProgress(undefined,{},'off',20),empty(),[]),candidate=current,allow=true;
  let durable=clone(initial??{permanent:current,recruitment:empty()});
  const random=vi.fn(()=>0),save=vi.fn((r:RecruitmentData)=>{if(!allow)return false;durable=clone({permanent:candidate,recruitment:r});current=candidate;return true;});
  const ledger=createRecruitmentLedger(durable.recruitment,{random,settle(r){const next=settlePermanentRewards(current,r);candidate=next.permanent;return next.recruitment;},save},CAT_COLLECTION_V2);
  function complete(n:number,id=legacyMainId(n)){const next=queueMainClear(current,{permanentId:id,mainLevel:n,recordKey:`record:${id}`},'whole-completion');if(next===current)return true;current=next;return ledger.flush();}
  return {ledger,complete,random,save,durable:()=>clone(durable),allow:(v:boolean)=>{allow=v;}};
}

describe('P2-D永久奖励数量、来源与业务唯一键',()=>{
  it('24装饰/6章券逐字段对照revision.json，不设星级或资源价格',()=>{
    const revision=JSON.parse(readFileSync(new URL('../docs/commercial-v1/revision.json',import.meta.url),'utf8'));
    expect(DECORATIONS.map(d=>({id:d.id,name:d.name,chapter_id:d.chapterId,slot_index:d.slotIndex,grant_on_main_first_clear:d.mainLevel})))
      .toEqual(revision.decorations.items.map((d:Record<string,unknown>)=>({id:d.id,name:d.name,chapter_id:d.chapter_id,slot_index:d.slot_index,grant_on_main_first_clear:d.grant_on_main_first_clear})));
    expect(CHAPTER_TICKET_LEVELS.map(main_level=>({main_level,tickets:1}))).toEqual(revision.free_recruitment_tickets.chapter_first_clear_tickets);
  });
  it('起始小橘独立初始所有权，冷载只读且不创建历史通关',()=>{
    const t=boot();expect(t.save).not.toHaveBeenCalled();expect(t.app.state().permanent.grants).toHaveLength(1);
    expect(t.app.state().permanent.grants[0]).toMatchObject({kind:'initial-cat',itemId:'orange',source:'initial',clearKey:null});
    expect(t.app.state().permanent.firstClears).toEqual([]);expect(t.app.state().recruitment!.data.collection.ownedCats).toEqual(['orange']);
  });
  it.each(DECORATIONS)('$id仅第$mainLevel关真实完成赠送，拥有键独立，事件100次不重发',decor=>{
    const t=contract();for(let i=0;i<100;i++)t.complete(decor.mainLevel);
    const {permanent:p}=t.durable();expect(p.firstClears).toHaveLength(1);expect(count(p,'decor')).toBe(1);
    expect(p.grants.find(g=>g.kind==='decor')).toEqual({key:decorGrantKey(decor.id),kind:'decor',itemId:decor.id,clearKey:mainFirstClearKey(legacyMainId(decor.mainLevel)),source:'completion'});
    expect(JSON.parse(decorGrantKey(decor.id))).toEqual([LOCAL_ACCOUNT_ID,decor.id]);
  });
  it.each(CHAPTER_TICKET_LEVELS)('关%s章券只有本章1券，不推断前章或关8',n=>{
    const t=contract();for(let i=0;i<100;i++)t.complete(n);
    const p=t.durable();expect(p.recruitment.collection.freeTickets).toBe(1);expect(p.recruitment.firstRecruitmentTicketGranted).toBe(false);
    expect(count(p.permanent,'chapter-ticket')).toBe(1);expect(p.permanent.grants.find(g=>g.kind==='chapter-ticket')!.key).toBe(chapterTicketKey(n/20));
    expect(JSON.parse(chapterTicketKey(n/20))).toEqual([LOCAL_ACCOUNT_ID,n/20,'chapter_first_clear_ticket']);
  });
  it('第8关首券和两只招募猫恰好在同一首通开放；券消费后重玩不补发',()=>{
    const t=contract();
    for(const level of [1,3,7])t.complete(level);
    expect(t.ledger.pool().unlocked).toEqual([]);expect(t.durable().recruitment.collection.freeTickets).toBe(0);
    t.complete(8);const before=t.durable();
    expect(count(before.permanent,'first-ticket')).toBe(1);expect(t.ledger.pool().unlocked.map(cat=>cat.id)).toEqual(['black','british']);
    t.ledger.beginDraw('consume','ticket');t.ledger.resolveDraw('consume');
    const cold=contract(t.durable());for(let i=0;i<100;i++)cold.complete(8);
    expect(cold.durable().recruitment.collection.freeTickets).toBe(0);expect(cold.durable().permanent).toEqual(before.permanent);
  });
  it('300条首通记录保留装饰和章券；20/80/100直赠每只猫一次',()=>{
    const t=contract();for(let n=1;n<=300;n++){
      t.complete(n);
      if(n===19)expect(t.durable().recruitment.collection.ownedCats).toEqual(['orange']);
      if(n===79)expect(t.durable().recruitment.collection.ownedCats).toEqual(['orange','calico']);
      if(n===99)expect(t.durable().recruitment.collection.ownedCats).toEqual(['orange','calico','tabby']);
      if(n===100)expect(t.durable().recruitment.collection.ownedCats).toEqual(['orange','calico','tabby','american']);
    }
    const p=t.durable();expect(p.permanent.firstClears).toHaveLength(300);expect(count(p.permanent,'decor')).toBe(24);expect(count(p.permanent,'chapter-ticket')).toBe(6);
    expect(p.recruitment.collection).toMatchObject({freeTickets:7,ownedCats:['orange','calico','tabby','american'],duplicateMarks:0,consecutiveDuplicates:0});
    expect(parsePermanentData(p.permanent,p.recruitment)).toEqual(p.permanent);
    const cold=contract(p);for(let i=0;i<10;i++)for(let n=1;n<=300;n++)cold.complete(n);
    expect(cold.durable()).toEqual(p);
  });
  it('旧百关档冷启动补发银豆，拒写后能重试，券和摆件不重发',()=>{
    const t=contract();t.complete(99);t.complete(100);
    const {permanent,recruitment}=t.durable();
    const old=parseProgress(undefined,{},'off',20);
    old.permanentData={...permanent,grants:permanent.grants.filter(g=>g.itemId!=='american')};
    old.recruitmentData={...recruitment,collection:{...recruitment.collection,ownedCats:['orange']}};
    const expected={...permanent,grants:[...permanent.grants.filter(g=>g.itemId!=='american'),permanent.grants.find(g=>g.itemId==='american')!]};
    const restored=boot(old,definition(100),99);
    expect(restored.save).toHaveBeenCalledTimes(1);
    expect(restored.durable().permanentData).toEqual(expected);
    expect(restored.durable().recruitmentData).toEqual(recruitment);
    expect(boot(restored.durable(),definition(100),99).save).not.toHaveBeenCalled();

    const retry=contract({permanent:parsePermanentData(old.permanentData,parseRecruitmentData(old.recruitmentData,CAT_COLLECTION_V2)),
      recruitment:parseRecruitmentData(old.recruitmentData,CAT_COLLECTION_V2)});
    retry.allow(false);expect(retry.ledger.flush()).toBe(false);
    expect(retry.durable().recruitment).toEqual(old.recruitmentData);
    retry.allow(true);expect(retry.ledger.flush()).toBe(true);
    expect(retry.durable()).toEqual({permanent:expected,recruitment});
    retry.ledger.flush();expect(retry.durable()).toEqual({permanent:expected,recruitment});
  });
  it('旧版已记录第200关赠送银豆时，保留原回执，无需再次发放',()=>{
    const t=contract();t.complete(100);t.complete(200);
    const {permanent,recruitment}=t.durable();
    const grant=permanent.grants.find(g=>g.itemId==='american')!;
    grant.clearKey=mainFirstClearKey(legacyMainId(200));
    const parsed=parsePermanentData(permanent,recruitment);
    expect(settlePermanentRewards(parsed,recruitment)).toEqual({permanent,recruitment});
  });
  it('永久ID不含设备、入口、挑战/重试和内容版本；版本成绩仍分开',()=>{
    const t=contract();t.complete(20,'stable-main-id');t.complete(20,'stable-main-id');
    expect(t.durable().permanent.firstClears[0].key).toBe(JSON.stringify([LOCAL_ACCOUNT_ID,'stable-main-id']));
    expect(()=>t.complete(40,'stable-main-id')).toThrow('identity-conflict');
    expect(count(t.durable().permanent,'chapter-ticket')).toBe(1);
  });
});

describe('P2-D真实主线事件与prepared、日券共存',()=>{
  it.each([5,20,40,60,80,100,120])('正式多幕关%s只有终幕触发本关赠品/章奖，恢复不重放',n=>{
    const t=boot(undefined,definition(n),n-1);t.start();t.clear();
    expect(t.app.state().whole!.events.map(e=>e.type)).toEqual(['stage_completed']);expect(permanent(t.durable()).firstClears).toEqual([]);
    t.tick();t.clear();t.tick();expect(permanent(t.durable()).firstClears).toHaveLength(1);expect(count(permanent(t.durable()),'decor')).toBe(1);
    expect(recruitment(t.durable()).collection.freeTickets).toBe(n===5?0:1);
    const cold=boot(t.durable(),definition(n),n-1);expect(cold.save).not.toHaveBeenCalled();cold.start();expect(cold.save).not.toHaveBeenCalled();
    cold.app.activate('replay');cold.finish();expect(permanent(cold.durable())).toEqual(permanent(t.durable()));
  });
  it('失败、弃局和单幕不发；续玩中途不发，终幕低分才赠',()=>{
    const t=boot(undefined,definition(20),19);t.start();t.tap();t.app.pause();t.app.activate('home');expect(permanent(t.durable()).firstClears).toEqual([]);
    t.start();t.clear();t.tick();for(let i=0;i<3;i++)t.blocked();expect(t.app.state().screen).toBe('failure');
    expect(count(permanent(t.durable()),'decor')).toBe(0);t.app.activate('free-continue');expect(t.app.state().screen).toBe('playing');
    expect(count(permanent(t.durable()),'chapter-ticket')).toBe(0);t.clear();t.tick();expect(count(permanent(t.durable()),'chapter-ticket')).toBe(1);
    expect(t.app.state().mistakes.errors).toBe(3);
  });
  it.each([twoStageFixture,{...twoStageFixture,...sampleIdentity}])('样板/fixture槽$progressSlot没有永久奖励账本',whole=>{
    const t=boot(undefined,whole,19);t.start();t.finish();expect(t.app.state().permanent).toBeUndefined();expect(t.durable()).not.toHaveProperty('permanentData');
  });
  it('精选整关不推进主线，不补首通、猫、章奖或装饰',()=>{
    const t=boot();t.app.activate('featured');t.app.activate('featured-start');t.finish();const p=permanent(t.durable());
    expect(p.firstClears).toEqual([]);expect(p.grants.map(g=>g.kind)).toEqual(['initial-cat']);expect(t.durable().bests).toEqual({});
  });
  it('有误卷的低分整关同样开关8成就并满足两集合日券，不补精通星级',()=>{
    const raw=parseProgress(undefined,{},'off',20);raw.continueData.challengeSequence=1;
    raw.dailyData=acceptCompletion(queueCompletion(emptyDailyData(),{type:'level_completed',eventId:'challenge-1:level_completed',challengeId:'challenge-1',canonicalIdentity:canonicalContentIdentity([{stageId:'a',level:levels[0]}]),entryMode:'main',questionDate:null}),'challenge-1:level_completed',{accepted:true,serverDay:'2026-11-06'},false);
    const t=boot(raw,definition(8),7);t.online(true);t.start();t.clear();t.tick();t.blocked();t.clear();t.tick();
    expect(t.app.state().score).toBeLessThan(4500);expect(t.app.recruitment!.pool().unlocked.map(c=>c.id)).toContain('black');
    expect(recruitment(t.durable()).collection.freeTickets).toBe(2);expect((t.durable().dailyData as {ticketGrants:string[]}).ticketGrants).toHaveLength(1);
    expect(JSON.stringify(t.durable())).not.toMatch(/stars|zeroError|mastery/);
  });
  it.each(['rewarded','dismissed','unavailable'] as const)('prepared繁忙队列冷恢复%s，原候选隐藏，章券/装饰与日券不丢不重',result=>{
    const raw=parseProgress(undefined,{},'off',20),r=empty();Object.assign(r.collection,{highestMainLevelCleared:10,freeTickets:2,consecutiveDuplicates:2});r.collection.ownedCats.push('black');r.firstRecruitmentTicketGranted=true;raw.recruitmentData=r;
    raw.continueData.challengeSequence=1;raw.dailyData=queueCompletion(emptyDailyData(),{type:'level_completed',eventId:'challenge-1:level_completed',challengeId:'challenge-1',canonicalIdentity:canonicalContentIdentity([{stageId:'a',level:levels[0]}]),entryMode:'main',questionDate:null});
    const t=boot(raw,definition(20),19);t.start();t.app.recruitment!.beginDraw('frozen','video');t.online(true);const frozen=recruitment(t.durable()).draws.frozen;t.finish();
    expect(recruitment(t.durable()).pendingMainLevels).toEqual([20]);expect(count(permanent(t.durable()),'decor')).toBe(0);
    expect(t.app.state().recruitment!.data.draws.frozen).not.toHaveProperty('catId');
    const cold=boot(t.durable(),definition(20),19);cold.allow(false);const before=cold.durable();expect(cold.app.recruitment!.resolveDraw('frozen',result).status).toBe('write-failed');expect(cold.durable()).toEqual(before);
    cold.allow(true);const reply=cold.app.recruitment!.resolveDraw('frozen',result);expect(reply.status).toBe('ok');
    if(result==='rewarded')expect(reply.request).toMatchObject({catId:frozen.catId,poolVersion:frozen.poolVersion});else expect(reply.request).not.toHaveProperty('catId');
    const done=cold.durable();expect(count(permanent(done),'chapter-ticket')).toBe(1);expect(count(permanent(done),'decor')).toBe(1);
    expect(recruitment(done).collection).toMatchObject({freeTickets:4,consecutiveDuplicates:result==='rewarded'?0:2});
    expect((done.dailyData as {ticketGrants:string[]}).ticketGrants).toHaveLength(1);
    for(let i=0;i<100;i++)cold.app.recruitment!.resolveDraw('frozen','rewarded');expect(cold.durable()).toEqual(done);expect(cold.random).not.toHaveBeenCalled();
  });
  it.each([false,true])('完成拒写prepared=%s保留最近成功全档，重试赠品/迁移回执同时提交',prepared=>{
    const raw=parseProgress(undefined,{},'off',20),r=empty();r.collection.highestMainLevelCleared=10;raw.recruitmentData=r;
    const t=boot(raw,definition(20),19);t.start();if(prepared)t.app.recruitment!.beginDraw('busy','video');t.clear();t.tick();const before=t.durable();t.allow(false);t.clear();t.tick();
    expect(t.durable()).toEqual(before);expect(t.app.state().storageSaved).toBe(false);expect(count(permanent(t.durable()),'chapter-ticket')).toBe(0);
    t.allow(true);t.app.pause();const cold=boot(t.durable(),definition(20),19);if(prepared)cold.app.recruitment!.resolveDraw('busy','dismissed');
    expect(count(permanent(cold.durable()),'chapter-ticket')).toBe(1);expect(permanent(cold.durable()).migration.id).toBe(PERMANENT_MIGRATION_ID);
  });
});

describe('P2-D有来源的历史迁移及D01建议默认',()=>{
  it('20关历史分的明细事实对应4装饰、章1券和关8券',()=>{
    const t=boot(fixture.completed20);expect(t.save).not.toHaveBeenCalled();t.persist();const p=t.durable(),m=permanent(p);
    expect(p.bests).toEqual(fixture.completed20.bests);expect(p.currentLevel).toBe(20);expect(p.unlockedLevel).toBe(20);
    expect(m.migration.legacyBests).toEqual(p.bests);expect(m.firstClears).toHaveLength(20);expect(m.firstClears.every(c=>c.source==='legacy-best')).toBe(true);
    expect(count(m,'decor')).toBe(4);expect(count(m,'chapter-ticket')).toBe(1);expect(recruitment(p).collection).toMatchObject({freeTickets:2,ownedCats:['orange','calico'],duplicateMarks:0});
    let stored=p;for(let i=0;i<100;i++){const cold=boot(stored);expect(cold.save).not.toHaveBeenCalled();stored=cold.durable();}expect(stored).toEqual(p);
    expect(JSON.stringify(m)).not.toMatch(/stars|zeroError|mastery/);
  });
  it('最高解锁/最高成就不补缺失历史领取事实，只迁档中明确的20关',()=>{
    const raw={...fixture.completed20,bests:{20:100}},t=boot(raw);t.persist();const p=permanent(t.durable());
    expect(p.firstClears.map(c=>c.mainLevel)).toEqual([20]);expect(count(p,'decor')).toBe(1);expect(count(p,'chapter-ticket')).toBe(1);
    expect(recruitment(t.durable()).collection.ownedCats).toEqual(['orange','calico']);expect(recruitment(t.durable()).firstRecruitmentTicketGranted).toBe(false);
  });
  it('已发猫/已消费券、印、保底、抽取/兑换回执原样保留，不再补关8券',()=>{
    const r=empty();r.collection.highestMainLevelCleared=10;r.collection.freeTickets=1;r.collection.ownedCats.push('calico');r.firstRecruitmentTicketGranted=true;
    let saved=r;const l=createRecruitmentLedger(r,{random:()=>0,save:v=>{saved=v;return true;}},CAT_COLLECTION_V2);l.beginDraw('already-spent','ticket');l.resolveDraw('already-spent');
    saved.collection.duplicateMarks=2;saved.collection.consecutiveDuplicates=1;
    const t=boot({...fixture.completed20,bests:{1:600,8:1000},recruitmentData:saved});t.persist();
    expect(recruitment(t.durable())).toEqual(saved);expect(permanent(t.durable()).grants.filter(g=>g.source==='recruitment-receipt')).toHaveLength(2);
  });
  it('没有已知写入来源的旧币/旧猫券字段原样封存，绝不1:1转重复印',()=>{
    const t=boot({...fixture.completed20,bests:{},coins:500,catTickets:8,ownedCats:['unknown-legacy-cat']});t.persist();
    expect(permanent(t.durable()).migration.unmappedFields).toEqual({coins:500,catTickets:8,ownedCats:['unknown-legacy-cat']});
    expect(recruitment(t.durable()).collection).toMatchObject({freeTickets:0,duplicateMarks:0,ownedCats:['orange']});
  });
  it('旧满分与新多幕同显示名成绩分档；永久ID只发一次章券',()=>{
    const whole=definition(20),t=boot(fixture.completed20,whole,19);t.start();t.finish();
    const p=t.durable();expect(p.bests).toEqual(fixture.completed20.bests);expect((p.wholeProgress as {bests:Record<string,number>}).bests[recordAddress(whole).key]).toBe(4500);
    expect(p.bests[20]).not.toBe(4500);expect(count(permanent(p),'chapter-ticket')).toBe(1);
  });
  it('有版本正式wholeProgress.completed可以迁移；样板和仅最佳分无completed不能冒充',()=>{
    const whole=definition(40),key=recordAddress(whole).key,raw=parseProgress(undefined,{},'off',20);
    raw.wholeProgress={version:1,bests:{[key]:100},completed:[key],unlockedLevel:41};const t=boot(raw,whole,39);t.persist();
    expect(permanent(t.durable()).firstClears[0]).toMatchObject({source:'whole-record',recordKey:key,mainLevel:40});
    expect(recruitment(t.durable()).collection.freeTickets).toBe(1);
    const unproven=boot({...raw,wholeProgress:{version:1,bests:{[key]:100},completed:[],unlockedLevel:41}},whole,39);unproven.persist();expect(permanent(unproven.durable()).firstClears).toEqual([]);
  });
  it.each(['flagOnly','afterClaim'] as const)('D01真实旧%s无领取证据：按同一迁移ID恢复资格且100次只读迁移不重置',kind=>{
    let p=parseProgress(fixture[kind],{},'off',20);for(let i=0;i<100;i++)p=parseProgress(clone(p),{},'off',20);
    expect(p.continueData.tutorial).toEqual({eligible:true,claimed:false});expect(p.continueData.migrationIds).toEqual([TEACHING_MIGRATION_ID]);
    expect(p.continueData.teachingMigration).toEqual({id:TEACHING_MIGRATION_ID,evidence:'legacy-flag-only',restored:true});
  });
  it.each(['claimed','granted-request'] as const)('D01明确%s凭证者不补资格、不追加迁移ID',evidence=>{
    let c=parseContinueData(undefined),durable=c;const ledger=createContinueLedger(c,{save:v=>{durable=v;return true;},serverDay:()=>'2026-11-06',canApply:()=>true,apply:()=>true});
    const id=ledger.newChallenge();ledger.fail(id);const req=ledger.begin(id,'tutorial')!.request;ledger.resolve({...req,result:'rewarded'});c=clone(durable);
    if(evidence==='claimed'){c.requests={};c.failures={};}else c.tutorial={eligible:false,claimed:false};delete c.teachingMigration;
    let p=parseProgress({...fixture.flagOnly,continueData:c},{},'off',20);for(let i=0;i<100;i++)p=parseProgress(clone(p),{},'off',20);
    expect(p.continueData.tutorial).toEqual({eligible:false,claimed:true});expect(p.continueData.migrationIds).toEqual([TEACHING_MIGRATION_ID]);
    expect(p.continueData.teachingMigration).toEqual({id:TEACHING_MIGRATION_ID,evidence,restored:false});
  });
  it('D01迁移拒写不吞资格/不留下半个回执，冷恢复后成功领取不再恢复',()=>{
    const t=boot(fixture.flagOnly);t.allow(false);t.persist();expect(t.durable()).toEqual(fixture.flagOnly);
    const cold=boot(t.durable());cold.start();for(let i=0;i<3;i++)cold.blocked();cold.app.activate('free-continue');
    expect(cold.durable().continueData.tutorial.claimed).toBe(true);expect(permanent(cold.durable()).migration.id).toBe(PERMANENT_MIGRATION_ID);
    const again=boot(cold.durable());expect(again.save).not.toHaveBeenCalled();expect(again.app.state().progress.continueData.tutorial).toEqual({eligible:false,claimed:true});
  });
  it('迁移与prepared持久队列共存：不先补赠/清保底，取消后一次提交',()=>{
    const r=empty();r.collection.highestMainLevelCleared=10;r.collection.consecutiveDuplicates=2;
    let saved=r;const l=createRecruitmentLedger(r,{random:()=>0,save:v=>{saved=v;return true;}},CAT_COLLECTION_V2);l.beginDraw('legacy-busy','video');l.completeMainLevel(20);
    const t=boot({...fixture.completed20,recruitmentData:saved});t.persist();expect(count(permanent(t.durable()),'chapter-ticket')).toBe(0);
    const cold=boot(t.durable());cold.app.recruitment!.resolveDraw('legacy-busy','dismissed');const p=cold.durable();
    expect(count(permanent(p),'decor')).toBe(4);expect(recruitment(p).collection).toMatchObject({freeTickets:2,consecutiveDuplicates:2,duplicateMarks:0});
    for(let i=0;i<100;i++)cold.app.recruitment!.resolveDraw('legacy-busy','rewarded');expect(cold.durable()).toEqual(p);
  });
  it('关8事实在prepared中接纳两集合，终态同次补首券和日券，不丢开放日资格',()=>{
    const raw=parseProgress(fixture.completed20,{},'off',20),r=empty();r.collection.highestMainLevelCleared=10;
    let saved=r;const l=createRecruitmentLedger(r,{random:()=>0,save:v=>{saved=v;return true;}},CAT_COLLECTION_V2);l.beginDraw('migration-daily','video');raw.recruitmentData=saved;raw.continueData.challengeSequence=2;
    let daily=emptyDailyData();for(let n=1;n<=2;n++)daily=queueCompletion(daily,{type:'level_completed',eventId:`challenge-${n}:level_completed`,challengeId:`challenge-${n}`,canonicalIdentity:canonicalContentIdentity([{stageId:'a',level:levels[n-1]}]),entryMode:'main',questionDate:null});raw.dailyData=daily;
    const t=boot(raw);t.online(true);t.app.syncDaily();expect((t.durable().dailyData as {accepted:{taskUnlocked:boolean}[]}).accepted.every(row=>row.taskUnlocked)).toBe(true);
    expect(recruitment(t.durable()).collection.freeTickets).toBe(0);t.app.recruitment!.resolveDraw('migration-daily','dismissed');
    expect(recruitment(t.durable()).collection.freeTickets).toBe(3);expect((t.durable().dailyData as {ticketGrants:string[]}).ticketGrants).toHaveLength(1);
  });
});

describe('P2-D未知、损坏档零写保护',()=>{
  it.each([null,[],false,'damaged',{}, {version:99},{version:3,bests:null},{version:3,bests:{1:'600'}},
    {version:3,freeContinueUsed:'yes'},{version:3,continueData:null},{version:3,continueData:{version:99}},
    {version:3,wholeProgress:null},{version:3,wholeProgress:{}},{version:3,wholeProgress:{version:1,bests:{},completed:[recordAddress(definition(20)).key],unlockedLevel:21}},{version:3,permanentData:{version:99}},
    {version:3,recruitmentData:{version:99}},{version:3,dailyData:{version:99}}])('损坏档%j拒绝设置/开局/同步，原档零写',raw=>{
    const t=boot(raw);t.persist();t.start();t.app.syncDaily();expect(t.save).not.toHaveBeenCalled();expect(t.durable()).toEqual(raw);expect(t.app.state().snapshotDiagnostic.writeBlocked).toBe(true);
  });
  it.each([null,{},[],false,'bad'])('主键明确有损坏值%j不能读旧v2当空档覆盖',raw=>{
    const previous=vi.fn(()=>fixture.completed20),source={read:()=>raw,write:vi.fn()};const p=loadProgress(source,{read:()=>({}),write:vi.fn()},()=> 'off',20,{read:previous,write:vi.fn()});
    expect(p.loadIssue).toBe('unsupported-save');expect(previous).not.toHaveBeenCalled();
  });
  it.each(['rulesVersion','duplicate-grant','unknown-decor','missing-migration','missing-initial','bad-clears','missing-direct-receipt','pending-without-prepared'] as const)('坏永久档%s零写',kind=>{
    const whole=kind==='missing-direct-receipt'?definition(20):undefined;
    const t=boot(undefined,whole,whole?19:0);t.start();t.finish();const raw=t.durable(),p=raw.permanentData as PermanentData;
    if(kind==='rulesVersion')(p as {rulesVersion:string}).rulesVersion='future';
    if(kind==='duplicate-grant')p.grants.push(clone(p.grants[0]));
    if(kind==='unknown-decor')p.grants.push({key:decorGrantKey('future'),kind:'decor',itemId:'future',clearKey:p.firstClears[0].key,source:'completion'});
    if(kind==='missing-migration')delete (p as Partial<PermanentData>).migration;
    if(kind==='missing-initial')p.grants=p.grants.filter(g=>g.kind!=='initial-cat');
    if(kind==='bad-clears')p.firstClears[0].key='wrong';
    if(kind==='missing-direct-receipt')p.grants=p.grants.filter(g=>g.kind!=='direct-cat');
    if(kind==='pending-without-prepared')p.pendingClearKeys.push(p.firstClears[0].key);
    const cold=boot(raw,whole,whole?19:0);cold.persist();cold.start();expect(cold.save).not.toHaveBeenCalled();expect(cold.durable()).toEqual(raw);
  });
  it.each(['decor','chapter-ticket'] as const)('已结算%s凭证缺失不能静默再发',kind=>{
    const t=boot(undefined,definition(20),19);t.start();t.finish();const raw=t.durable(),p=raw.permanentData as PermanentData;
    p.grants=p.grants.filter(g=>g.kind!==kind);const cold=boot(raw,definition(20),19);cold.persist();expect(cold.save).not.toHaveBeenCalled();expect(cold.durable()).toEqual(raw);
  });
  it.each(['web','wechat'] as const)('%s原同步存储保持旧键：迁移整档原子替换、拒写和冷恢复',platform=>{
    const values=new Map<string,unknown>();let allow=true;
    vi.stubGlobal('localStorage',{getItem:(k:string)=>values.get(k)??null,setItem:(k:string,v:string)=>{if(!allow)throw Error('refused');values.set(k,v);}});
    vi.stubGlobal('wx',{getStorageSync:(k:string)=>values.get(k),setStorageSync:(k:string,v:unknown)=>{if(!allow)throw Error('refused');values.set(k,clone(v));}});
    try{
      const storage=(platform==='web'?webStorage:wechatStorage)('roll-it-clean:save:v3'),legacy={read:()=>undefined,write(){}};
      storage.write(fixture.flagOnly);const original=clone(values.get('roll-it-clean:save:v3'));
      const loaded=loadProgress(storage,legacy,()=> 'off',20),t=boot(loaded);t.persist();const migrated=t.durable();
      allow=false;expect(saveProgress(storage,migrated)).toBe(false);expect(values.get('roll-it-clean:save:v3')).toEqual(original);
      allow=true;expect(saveProgress(storage,migrated)).toBe(true);const cold=boot(loadProgress(storage,legacy,()=> 'off',20));
      expect(cold.save).not.toHaveBeenCalled();expect(permanent(cold.durable())).toEqual(permanent(migrated));expect(cold.durable().continueData.teachingMigration!.restored).toBe(true);
    }finally{vi.unstubAllGlobals();}
  });
  it('Web明确保存的JSON空字符串不能混作微信缺键，不能回退v2覆盖原值',()=>{
    const previous=vi.fn(()=>fixture.completed20),values=new Map([['roll-it-clean:save:v3','""']]);
    vi.stubGlobal('localStorage',{getItem:(k:string)=>values.get(k)??null,setItem:vi.fn()});
    try{
      const p=loadProgress(webStorage('roll-it-clean:save:v3'),{read:()=>undefined,write(){}},()=> 'off',20,{read:previous,write(){}}),t=boot(p);
      t.persist();t.start();expect(p.loadIssue).toBe('read-failed');expect(t.save).not.toHaveBeenCalled();expect(values.get('roll-it-clean:save:v3')).toBe('""');
    }finally{vi.unstubAllGlobals();}
  });
});
