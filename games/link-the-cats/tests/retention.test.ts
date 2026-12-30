import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createRetention,reportRetention,retentionSample,RETENTION_KEY,type RetentionEvent} from '../src/platform/retention.ts';
import {SAVE_KEY,localDay} from '../src/platform/store.ts';
import {createProduct,type Host} from '../src/render/product.ts';
import {legalPairs} from '../src/core/board.ts';

const day=86400000,first=Date.parse('2026-12-31T15:59:59.999Z');
function fixture(existing=false){
  let raw:string|null=null,now=first,writes=0;
  const storage={read:()=>raw,write(value:string){raw=value;writes++;}};
  const make=()=>createRetention(storage,()=>existing,()=>now);
  const track=make();
  function visit(offset:number,...events:RetentionEvent[]){
    now=first+offset*day;
    track('open');
    for(const key of events)track(key);
  }
  return {storage,make,visit,track,get writes(){return writes;},
    sample:(after:number)=>retentionSample(raw!,first+after*day)};
}

test('北京时间跨年计一次活跃，两页切换会读到彼此最新计数',()=>{
  assert.notEqual(SAVE_KEY,RETENTION_KEY);
  const f=fixture(),other=f.make();
  f.visit(0,'open','open');
  assert.equal(f.writes,1);
  other('start');f.track('start');other('room');f.track('room');
  f.visit(1/day,'win');
  const sample=f.sample(1);
  assert.deepEqual(sample.ledger.days,[{day:localDay(first),start:2,room:2},{day:'2027-01-01',win:1}]);
  const [a,b]=reportRetention([sample]).daily;
  assert.deepEqual([a.active,a.startsPerActive,a.roomUsers,a.roomRate,b.start,b.win],[1,2,1,1,0,1]);
});
test('留存使用完整的目标日，跳日不补，老档和未成熟档不稀释新档',()=>{
  const a=fixture(),b=fixture(),c=fixture(),d=fixture(true);
  for(const n of [0,1,7,30])a.visit(n);
  for(const n of [0,2,8,29,31])b.visit(n);
  c.visit(0);c.visit(1);c.visit(7);
  d.visit(0);d.visit(1);
  const stats=reportRetention([a.sample(31),b.sample(31),c.sample(7),d.sample(35)]);
  assert.deepEqual([stats.samples,stats.newProfiles,stats.existingProfiles],[4,3,1]);
  assert.deepEqual(stats.cohort,{
    D1:{eligible:3,retained:2,rate:2/3},D7:{eligible:2,retained:1,rate:.5},D30:{eligible:2,retained:1,rate:.5},
  });
  assert.deepEqual(reportRetention([c.sample(7)]).cohort.D7,{eligible:0,retained:0,rate:null});
  assert.deepEqual(stats.byFirstDay['2026-12-31'],stats.cohort);
});
test('次日回访按前一天留下动作的档案配对，晚到、同日重复和未成熟都分开算',()=>{
  const a=fixture(),b=fixture(true),c=fixture(),d=fixture();
  a.visit(0,'leave','leave','garden','room','room','wish','ad','shown','ad','shown','reward');a.visit(1,'return');
  b.visit(0,'leave','garden','ad');b.visit(2,'return');
  c.visit(0);c.visit(1,'return');
  d.visit(0,'leave');d.visit(1,'return');
  const [row,next]=reportRetention([a.sample(2),b.sample(2),c.sample(2),d.sample(1)]).daily;
  assert.deepEqual([row.leave,row.nextDayEligible,row.nextDayReturns,row.nextDayRate,next.return],[4,2,1,.5,3]);
  assert.deepEqual([row.gardenRate,row.roomRate,row.wishRate,row.adUsers,row.adRate,row.ad,row.reward],[.5,.25,.25,2,.5,3,1]);
  assert.deepEqual([row.shown,row.shownRate,row.rewardRate],[2,.25,.25]);
});
test('首月数据不随滚动窗口丢失，微信主存档不参与统计',()=>{
  const a=fixture();
  for(let i=0;i<420;i++)a.visit(i,'start','win');
  const sample=a.sample(419),stats=reportRetention([sample]);
  assert.equal(sample.ledger.days.length,122);
  assert.equal(stats.daily.length,91);
  assert.equal(stats.cohort.D30.rate,1);
  assert.ok(JSON.stringify(sample).length<10000);
});
test('跳过损坏、未来、禁用或写满的统计存储，不代写失败记录',()=>{
  const f=fixture();f.visit(0);f.visit(6);f.visit(4,'win');
  assert.equal(f.writes,2);
  const sample=f.sample(7);
  assert.throws(()=>f.sample(2));
  f.storage.write('{');f.track('win');assert.equal(f.storage.read(),'{');
  sample.ledger.days[0].start=-1;
  assert.throws(()=>reportRetention([sample]));
  const errors=()=>{throw Error('denied');};
  assert.doesNotThrow(()=>createRetention({read:errors,write:errors},errors)('open'));
  assert.doesNotThrow(()=>createRetention({read:()=>null,write:errors},()=>false)('room'));
});
test('离线命令合并不同首日快照，识别带 BOM 的 UTF-8 文件',()=>{
  const a=fixture(),b=fixture();
  a.visit(0);a.visit(1);b.visit(7);
  const cli=fileURLToPath(new URL('../scripts/retention-report.mjs',import.meta.url));
  const result=spawnSync(process.execPath,['--experimental-strip-types',cli,'-'],{
    input:'\uFEFF'+JSON.stringify([a.sample(12),{row:{name:'回放'},sample:b.sample(12)}]),encoding:'utf8',
  });
  assert.equal(result.status,0,result.stderr);
  const report=JSON.parse(result.stdout);
  assert.equal(report.cohort.D1.rate,.5);
  assert.equal(report.byFirstDay['2026-12-31'].D1.rate,1);
  assert.equal(report.byFirstDay['2027-01-07'].D1.rate,0);
});

const start=(level:number)=>({type:'start' as const,level});
const lost=(level:number)=>({type:'timeout' as const,level});

test('首周主动行为与系统礼物分开，旧计数原样读入，不把升级当天当成新玩家',()=>{
  const a=fixture(),b=fixture(),c=fixture(),d=fixture();
  a.visit(0,start(1),'win','firstWin','giftLeave','giftStory','giftWish');
  a.visit(1,'giftReturn','garden','garden','leave','story','story');
  a.visit(2,'return');
  b.visit(0,'giftStory','giftLeave');b.visit(1,'return');b.visit(7,'story');
  c.visit(0,'garden','story');
  const legacy={first:'2026-12-31',fresh:true,days:[{day:'2026-12-31',garden:3,leave:1}]};
  d.storage.write(JSON.stringify(legacy));
  const prior=d.sample(9);d.visit(1,'win','story');
  const stats=reportRetention([a.sample(7),b.sample(8),c.sample(6),prior,d.sample(8)]);
  const {fresh,existing,unobserved}=stats.behavior;
  assert.deepEqual([fresh.profiles,existing.profiles,unobserved],[3,1,1]);
  assert.deepEqual(fresh.firstWeek.garden,{eligible:2,retained:1,rate:.5,meanDay:1});
  assert.equal(fresh.firstWeek.giftStory.meanDay,0);
  assert.equal(fresh.firstWeek.wish.meanDay,null);
  assert.deepEqual([fresh.firstWeek.leave.rate,fresh.firstWeek.story.rate,fresh.firstWeek.giftStory.rate,
    fresh.firstWeek.giftWish.rate,fresh.firstWeek.wish.rate],[.5,.5,1,.5,0]);
  assert.deepEqual([existing.firstWeek.story.rate,existing.firstWeek.garden.rate],[1,0]);
  assert.deepEqual([stats.daily[0].giftEligible,stats.daily[0].giftReturns,stats.daily[0].giftRate],[2,1,.5]);
  assert.equal(stats.daily[1].nextDayRate,1);
  assert.equal(stats.daily[0].garden,7);
});

test('首通、暴走、完播按实际先后配对，完播续玩与新开互斥，赠送续玩不冒充完播',()=>{
  const a=fixture(),b=fixture(),c=fixture(true),d=fixture();
  a.visit(0,start(1),'giftRush','win','firstWin',start(2),'rush','ad','shown','reward');
  a.visit(1,'videoContinue',start(3),'rush');
  b.visit(0,start(1),'win','firstWin','ad','shown','reward','giftContinue');
  b.visit(2,start(2));
  c.visit(0,'ad','shown','reward',start(2));
  d.visit(0,start(1),'rush','win','firstWin',start(2));
  const {fresh,existing}=reportRetention([a.sample(2),b.sample(3),c.sample(2),d.sample(1)]).behavior;
  const after=fresh.throughNextDay;
  assert.deepEqual(after.firstWin,{eligible:2,retained:1,rate:.5,start:1,videoContinue:0});
  assert.equal(after.giftRush.start,1);assert.equal(after.rush.start,1);assert.equal(after.rush.videoContinue,0);
  assert.deepEqual(after.reward,{eligible:2,retained:1,rate:.5,start:0,videoContinue:1});
  assert.equal(existing.throughNextDay.reward.start,1);
});

test('同一局两次超时只记一次，读档后重开同关失败才算连败，重试与换盘分别归因',()=>{
  const a=fixture(),b=fixture(),c=fixture(),d=fixture();
  a.visit(0,start(22),lost(22),'giftContinue',lost(22));
  a.make()(lost(22));
  assert.equal(a.sample(0).ledger.days[0].timeout,1);
  a.visit(1,start(22),lost(22));
  a.visit(2,start(22),lost(22),start(50),lost(50),start(50),lost(50),start(44));
  b.visit(0,start(22),lost(22),start(22),lost(22));
  b.visit(2,start(12));
  c.visit(0,start(22),lost(22),'videoContinue','win',start(22),lost(22),start(67),lost(67));
  d.visit(0,start(22),lost(22),start(22),lost(22),start(2));
  const {fresh}=reportRetention([a.sample(4),b.sample(4),c.sample(4),d.sample(1)]).behavior;
  assert.deepEqual(fresh.stuckByLevel[22],{eligible:2,retained:1,rate:.5,same:1,other:0,unknown:0});
  assert.deepEqual(fresh.throughNextDay.stuck,fresh.stuckByLevel[22]);
  assert.equal(fresh.stuckByLevel[50].other,1);
  assert.equal(fresh.stuckByLevel[67],undefined);
});

test('花花、全猫前后各七个完整日配对，过早遇见只统计次日，滚动裁剪仍保留结果',()=>{
  const a=fixture(),b=fixture(),c=fixture();
  a.visit(0);a.visit(1);a.visit(5);a.visit(6);
  a.visit(8,'flower');a.visit(9,'garden','garden');a.visit(15,'garden');
  a.visit(16,'allCats');a.visit(18);a.visit(21);a.visit(23);a.visit(24);
  a.visit(420);
  b.visit(0,'flower');b.visit(2);
  c.visit(0);c.visit(8,'flower','allCats');c.visit(9);
  const {flower,allCats}=reportRetention([a.sample(420),b.sample(31),c.sample(9)]).behavior.fresh.arrivals;
  assert.deepEqual(flower.D1,{eligible:2,retained:1,rate:.5});
  assert.deepEqual([flower.fullWeeks,flower.meanBefore,flower.meanAfter],[1,3,2]);
  assert.deepEqual([allCats.fullWeeks,allCats.meanBefore,allCats.meanAfter,allCats.D1.rate],[1,2,3,0]);
});

test('产品实走第一关到第二关，写盘失败时不抢记，补存和故事重播不重计',()=>{
  const f=fixture();f.visit(0);
  let raw:string|null=null,deny=true;
  const host={storage:{read:()=>raw,write:(s:string)=>{if(deny)throw Error('full');raw=s;}},
    track:f.track,sound(){},wallTime:()=>first} as unknown as Host;
  const app=createProduct({} as CanvasRenderingContext2D,host);
  const act=(...ids:string[])=>ids.forEach(id=>app.activate(id));
  const log=()=>f.sample(2).ledger.days[0];
  act('start');assert.equal(app.state().screen,'save-error');assert.equal(log().start,undefined);
  deny=false;act('retry-save');
  for(let i=0;i<16&&app.state().screen==='game';i++){
    const p=legalPairs(app.state().run!.board)[0];act('tile-'+p.a,'tile-'+p.b);
  }
  assert.equal(app.state().screen,'result');
  assert.deepEqual([log().start,log().firstWin,log().giftRush,log().giftLeave,log().giftStory],[1,1,1,1,1]);
  assert.deepEqual([log().story,log().rush,log().leave],[undefined,undefined,undefined]);
  act('home','wishes','wish-day');deny=true;act('day-play');assert.equal(log().story,undefined);
  deny=false;act('retry-save','day-play','wish-back','start');
  assert.deepEqual([log().story,log().start,log().win],[1,2,1]);
  assert.equal(reportRetention([f.sample(2)]).behavior.fresh.throughNextDay.firstWin.rate,1);
});
