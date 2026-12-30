import test from 'node:test';
import assert from 'node:assert/strict';
import {arrange,bond,cloth,corners,discover,leave,meet,thresholds,validYard,weather,type Yard} from '../src/core/yard.ts';
import {chapter} from '../src/core/chapters.ts';
import {newGrowth} from '../src/core/growth.ts';
import type {CatId} from '../src/core/types.ts';
import {createProduct,type Host} from '../src/render/product.ts';
import {createRoomLife} from '../src/render/room-visits.ts';
import {freshProgress,loadProgress,type Progress} from '../src/platform/store.ts';
import {createGame} from '../src/core/game.ts';
import {getLevel} from '../src/content/levels.ts';
import {suggest} from '../src/core/suggestions.ts';

const day='2027-01-07',next='2027-01-08',cats:CatId[]=[0,1,2,3,4,5,6,7];
function fixture(p=freshProgress()){
  let raw=JSON.stringify(p),date=day,fail=false;
  const events:string[]=[];
  const storage={read:()=>raw,write:(s:string)=>{if(fail)throw Error('full');raw=s;}};
  const boot=()=>createProduct({} as CanvasRenderingContext2D,{storage,track:(s:string)=>events.push(s),
    sound(){},wallTime:()=>Date.parse(date+'T04:00:00Z')} as Host);
  const saved=()=>{const result=loadProgress(storage);assert.ok(result.ok);return result.progress;};
  return {boot,saved,storage,events,deny:(blocked:boolean)=>fail=blocked,day:(s:string)=>date=s};
}
function grown(){
  const p=freshProgress();p.growth=newGrowth(72);p.owned=[0,1,2];p.growth.tickets=10;return p;
}
test('同一只猫的六种选择都能过夜，不能当天领取、覆盖、倒拨或第二次记账',()=>{
  const lines=new Set<string>();
  for(const [i,corner] of corners.entries()){
    const y=leave({},day,i,0,1)!;
    assert.ok(!leave(y,next,3,0));assert.ok(!discover(y,day));assert.ok(!discover(y,'2027-01-06'));
    const hit=discover(y,'2028-05-01')!;
    assert.equal(hit.last.slot,i);
    assert.ok(!discover(hit,'2028-05-02'));assert.ok(!leave(hit,day,0,0));
    assert.ok(leave(hit,'2028-05-01',0,0));
    if(i===3)assert.equal(hit.visits?.['01'].days,1);
    lines.add(corner[4]);
  }
  assert.equal(lines.size,6);
});
test('28 对伙伴各自累计。一次同关算一次，重放、次序和长时间没回来都不扣分',()=>{
  let y:Yard={};
  for(const a of cats)for(const b of cats)if(a<b){
    y=meet(y,a,b,day);
    assert.equal(y,meet(y,b,a,day));
    assert.equal(bond(a,b,{records:{},yard:y}).tier,0);
  }
  assert.equal(Object.keys(y.visits!).length,28);
  for(let d=1;d<=14;d++){
    const stamp=new Date(Date.parse(day)+86400000*d).toISOString().slice(0,10);
    y=meet(y,1,0,stamp);
    assert.equal(bond(0,1,{yard:y,records:{}}).tier,d>=13?3:d>=5?2:1);
  }
  assert.equal(bond(2,0,{yard:y,records:{'3':{practice:65}}}).score,2);
  assert.equal(bond(2,1,{yard:y,records:{}}).score,1);
  assert.ok(validYard(y,cats,140));
});
test('六个位置各三种不同的预览，试摆和更换不扣券，制作留足待寻访和下一只的保底',()=>{
  const g={...newGrowth(72),tickets:12};
  for(let i=0;i<6;i++){
    const a=corners[i][5];assert.equal(new Set(a).size,3);
    assert.ok(a.every(id=>id>=0&&id<=24));
    assert.ok(arrange(newGrowth(thresholds[i]-1),[0],{},i,1).blocked);
    assert.equal(arrange(newGrowth(thresholds[i]),[0],{},i,1).blocked,'');
    assert.ok(arrange(g,[0,1],{},i,2).blocked);
    const t=arrange(g,[0,1,2],{},i,2);
    assert.equal(t.cost,4);assert.equal(t.blocked,'');assert.equal(t.reserve,6);
    assert.equal(cloth(t.next,i),2);assert.equal(g.tickets,12);
    const off=arrange(t.growth,[0,1,2],t.next,i,-1);
    assert.equal(arrange(off.growth,[0,1,2],off.next,i,2).cost,0);
  }
});
test('两次确认、落盘失败重试和跨日打开的真实产品流程只扣一次、只计一次',()=>{
  const f=fixture(grown()),a=f.boot();
  a.activate('room');a.activate('garden');a.activate('patio');
  a.activate('patio-style:2');a.activate('patio-place');assert.equal(f.saved().growth.tickets,10);
  f.deny(true);a.activate('patio-place');assert.equal(a.state().screen,'save-error');
  assert.equal(f.saved().growth.tickets,10);
  f.deny(false);a.activate('retry-save');assert.equal(f.saved().growth.tickets,6);
  a.activate('patio-task');a.activate('patio-task');assert.equal(f.saved().yard?.task?.when,day);
  f.day('2027-10-18');const b=f.boot();
  f.deny(true);b.activate('patio');assert.equal(b.state().screen,'save-error');
  assert.equal(f.events.includes('return'),false);f.deny(false);b.activate('retry-save');
  b.activate('patio-back');b.activate('patio');
  assert.deepEqual(f.events.filter(e=>e==='leave'||e==='return'),['leave','return']);
  assert.equal(f.saved().yard?.last?.when,day);assert.ok(!f.saved().yard?.task);
});
test('过一关可读一页，玩具重播不翻页；隔月接上，招募券仍需当天两关',()=>{
  const p=grown();p.growth.day=day;p.growth.dailyLevels=[7];
  const f=fixture(p),a=f.boot();a.activate('wish-day');a.activate('day-play');a.activate('day-toy');
  assert.equal(f.saved().yard?.chapters,1);assert.deepEqual(f.saved().growth,p.growth);
  f.day('2027-05-01');a.activate('day-play');assert.equal(f.saved().yard?.chapters,1);
  const lines=new Set<string>();
  for(let i=0;i<35;i++){
    const page=chapter(i,false);
    lines.add(page.line);assert.ok([3,4,5].includes(page.toy));
    assert.equal(chapter(i+1,true).line,page.line);
  }
  assert.equal(lines.size,35);assert.equal(chapter(35,false).i,0);
});
test('猫屋早晨和夜间表现不同，记得客人，减少动态不自动入睡',()=>{
  const life=createRoomLife();
  life.enter(0,[0],0,0,1,0,{hour:9,hello:'记得花盆'});
  assert.equal(life.message(300),'记得花盆');
  assert.equal(life.pose(4800,4800,false,false,3).basket,0);
  life.enter(0,[0],0,0,1,100,{hour:23,hello:'晚安'});
  assert.equal(life.pose(4800,4800,true,false,3).basket,0);
  assert.equal(life.pose(4800,4800,false,false,3).basket,1);
});
test('12 个月的庭院、练手文案和主题关使用同一季节',()=>{
  const p=grown();
  for(let i=1;i<=12;i++){
    const day='2027-'+String(i).padStart(2,'0')+'-01';
    const k=[3,3,0,0,0,1,1,1,2,2,2,3][i-1];
    assert.equal(weather(day).season,k);
    p.growth.cleared=6;
    assert.equal(suggest(p,day,'season').reason,['春日','夏夜','秋日','暖冬'][k]+'练手');
    p.growth.cleared=[14,12,44,22][k];
    assert.equal(suggest(p,day,'season').n,p.growth.cleared);
  }
});
test('沿用四季与对应的旧关，只有已通关的季景可选',()=>{
  const p=grown();
  for(const [i,n] of [14,12,44,22].entries()){
    assert.ok(!validYard({season:i},[0],n-1));
    assert.ok(validYard({season:i},[0],n));
    assert.equal(weather(day,i).season,i);
    p.yard={season:i};p.growth.cleared=n;
    assert.equal(suggest(p,day,'season').n,n);
  }
});
test('旧档不补空字段；无主猫、提前买、错误角色、错误日期都拒读',()=>{
  const p=grown();assert.deepEqual(fixture(p).saved(),p);
  for(const yard of [{task:{when:day,slot:1,cat:7}},{styles:[1,0,0,2,1,0]},{pair:[1,1]},
    {made:128},{visits:{'02':{days:4,last:'2027-02-29'}}},{chapters:-1}]){
    assert.equal(loadProgress(fixture({...p,yard} as Progress).storage).ok,false);
  }
});
test('超时换盘只对重温开放，取消保留原盘，确认不改通关进度和券',()=>{
  for(const review of [false,true]){
    const p=grown();p.sequence=1;
    p.active=createGame(getLevel('35')!,'ltc-1').snapshot();
    p.active.phase='timeout';p.active.remainingMs=0;
    if(review)p.active.dailyReview=true;
    const f=fixture(p),a=f.boot();
    a.activate('start');a.activate('another-review');
    assert.equal(a.state().screen,review?'confirm':'game');
    if(!review)continue;
    a.activate('cancel');assert.equal(a.state().run?.levelId,'35');
    a.activate('another-review');a.activate('confirm-restart');
    assert.notEqual(a.state().run?.levelId,'35');
    assert.ok(a.state().run?.dailyReview);assert.deepEqual(f.saved().growth,p.growth);
  }
});
