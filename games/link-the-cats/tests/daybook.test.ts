import assert from 'node:assert/strict';
import test from 'node:test';
import {createProduct,type Host} from '../src/render/product.ts';
import {freshProgress,loadProgress} from '../src/platform/store.ts';
import {bringHome,collections,duet,fitting,passingCat,playTogether,revealVisit,seed,titles} from '../src/core/daybook.ts';
import {chapter} from '../src/core/chapters.ts';
import {newWishes} from '../src/core/wishes.ts';
import {printKinds,validYard,type Yard} from '../src/core/yard.ts';
import {legalPairs} from '../src/core/board.ts';
import type {CatId} from '../src/core/types.ts';
import type {RetentionEvent} from '../src/platform/retention.ts';

const cats:CatId[]=[0,1,2,3,4,5,6,7],day='2027-04-17',tomorrow='2027-04-18';
function fixture(){
  const events:RetentionEvent[]=[];
  let fail=false,now=day,s:string|null=null;
  const storage={read:()=>s,write:(v:string)=>{if(fail)throw Error('full');s=v;}};
  const boot=()=>createProduct({} as CanvasRenderingContext2D,{storage,wallTime:()=>Date.parse(now+'T02:00:00Z'),
    sound(){},track:(e:RetentionEvent)=>events.push(e)} as Host);
  const read=()=>{const result=loadProgress(storage);assert.ok(result.ok);return result.progress;};
  return {events,boot,read,deny:(v:boolean)=>fail=v,advance:()=>now=tomorrow};
}
function play(a:ReturnType<typeof createProduct>){
  a.activate('start');
  for(let i=0;i<30&&a.state().screen==='game';i++){
    const p=legalPairs(a.state().run!.board)[0];
    a.activate('tile-'+p.a);a.activate('tile-'+p.b);
  }
  assert.equal(a.state().screen,'result');
}
test('同一首胜，直接离开、一起种花或改放纸船。次日原盘相同，揭晓、统计和相片不同',()=>{
  for(const path of ['pass','pet','boat']){
    const f=fixture(),a=f.boot();play(a);
    assert.equal(f.read().yard?.chapters,1);
    if(path==='pet'){
      f.deny(true);a.activate('pet-winner');assert.equal(a.state().screen,'save-error');
      assert.ok(!f.events.includes('leave'));
      f.deny(false);a.activate('retry-save');a.activate('pet-winner');
    }
    if(path==='boat'){a.activate('patio');a.activate('patio-prev');a.activate('patio-task');}
    const hand=path!=='pass';
    assert.equal(f.events.filter(e=>e==='leave').length,Number(hand));
    f.advance();
    const b=f.boot();
    if(hand){
      b.activate('patio');b.activate('patio-back');b.activate('patio');b.activate('patio-back');
      assert.equal(f.events.filter(e=>e==='return').length,1);
    }
    play(b);
    const p=f.read();assert.equal(p.growth.cleared,2);assert.equal(p.growth.tickets,0);
    assert.equal(p.yard?.prints?.length,1);assert.equal(p.yard!.prints![0].slot,path==='boat'?5:0);
    assert.equal(p.yard?.chapters,2);assert.deepEqual(p.wishes!.tracks[0],[1,2]);
    assert.equal(f.events.filter(e=>e==='giftReturn').length,Number(!hand));
    assert.equal(f.events.filter(e=>e==='story').length,0);
    b.activate('wish-day');b.activate('day-play');b.activate('day-play');
    assert.equal(f.read().yard?.chapters,2);assert.equal(f.events.filter(e=>e==='story').length,1);
  }
});
test('只摆薄荷盆也会发芽，改选其他心愿不抢进度，不把图册试玩预览算成好友互动',()=>{
  const f=fixture(),a=f.boot();play(a);a.activate('patio');a.activate('patio-place');
  assert.equal(f.read().yard?.styles?.[0],1);f.advance();
  const b=f.boot();b.activate('patio');
  assert.equal(f.read().yard!.prints![0].style,1);
  b.activate('patio-page:3');b.activate('patio-back');
  assert.ok(!f.read().yard?.visits);
  b.activate('wishes');b.activate('wish-2');b.activate('wish-back');play(b);
  assert.deepEqual(f.read().wishes?.tracks,[[1],[],[2],[],[],[]]);
});
test('当天换摆件后，手动留的花种使用新花盆，跨日再看不还原',()=>{
  const f=fixture(),a=f.boot();play(a);
  a.activate('pet-winner');a.activate('patio');
  a.activate('patio-style:1');a.activate('patio-place');
  assert.equal(f.read().yard?.task?.style,1);
  f.advance();f.boot().activate('patio');
  assert.equal(f.read().yard?.prints?.[0].style,1);
});
test('六处惊喜均有三种，猫咪自发的照片不会替玩家拿齐，用旧档也不补签到',()=>{
  assert.equal(titles.length,printKinds);
  for(let slot=0;slot<6;slot++){
    const chosen=new Set(),auto=new Set();
    for(let i=1;i<=28;i++){
      const when='2027-04-'+String(i).padStart(2,'0'),t=seed({},when,slot,0,1,i%2);
      for(const direct of [false,true]){
        const y=revealVisit(direct?{task:t}:{seed:t},'2027-05-01')!;
        assert.equal(y.prints!.length,1);
        assert.ok(validYard(y,cats,140));
        (direct?chosen:auto).add(y.lastPrint);
        assert.equal(revealVisit(y,'2027-06-01'),undefined);
      }
    }
    assert.equal(chosen.size,3);assert.equal(auto.size,2);
    let y:Yard={};
    for(let i=1;i<=3;i++){
      const t=seed(y,'2027-04-0'+i,slot,0);
      y=revealVisit(i===3?{...y,task:t}:{...y,seed:t},'2027-04-0'+(i+1))!;
      assert.equal(y.prints!.length,i);
    }
  }
  assert.equal(new Set(Array.from({length:70},(_,i)=>chapter(i,false).line)).size,70);
  const p=freshProgress();p.growth.day=day;p.growth.dailyLevels=[1];
  p.wishes={...newWishes(),played:day};p.yard={chapters:5};
  bringHome(p,1,0);assert.equal(p.yard.chapters,5);
});
test('窗台只预告刚能寻访的猫，已经招到就不再预告',()=>{
  for(let i=2;i<8;i++){
    const n=i*20;
    assert.equal(passingCat(n-1,[0,1]),undefined);
    assert.equal(passingCat(n,[0,1]),i);
    assert.equal(passingCat(n+4,[0,1]),i);
    assert.equal(passingCat(n+5,[0,1]),undefined);
    assert.equal(passingCat(n,cats),undefined);
  }
});
test('八猫收藏先预览，用券确认后永久保留，切换不改游戏成长',()=>{
  let y:Yard={},tickets=128;
  assert.equal(collections.length,16);
  for(let id=0;id<16;id++){
    assert.equal(fitting(y,id,100,cats.slice(0,7)),undefined);
    assert.equal(fitting(y,id,0,cats)?.canBuy,false);
    const t=fitting(y,id,tickets,cats)!;
    assert.ok(t.canBuy);y=t.next;tickets=t.tickets;
    assert.ok(validYard(y,cats,140));
    const off=fitting(y,id,tickets,cats)!;assert.ok(off.equipped);assert.equal(off.cost,0);
    assert.equal(fitting(off.next,id,tickets,cats)!.cost,0);
  }
  assert.equal(tickets,0);
  assert.ok(!validYard({theme:2},cats,140));
  assert.ok(!validYard({prints:[{slot:0,cat:1,sky:0,kind:21,when:day}]},[0,1],20));
  assert.ok(!validYard({prints:[{slot:1,cat:1,sky:0,kind:0,when:day}]},[0,1],20));
  assert.ok(!validYard({pageDay:day},cats,140));
});
test('双猫动作和回忆不分左右，重播不加天数，临时换猫不改战斗伙伴',()=>{
  assert.equal(duet(2,0),duet(0,2));assert.notEqual(duet(2,0),duet(6,7));
  const y=playTogether({},day,2,0,1);
  assert.equal(y.prints![0].kind,19);
  assert.equal(playTogether(y,day,0,2,2),y);
  const z=playTogether(y,tomorrow,2,0,3);
  assert.equal(z.prints![1].kind,20);assert.equal(z.visits!['02'].days,2);
  assert.ok(validYard(z,cats,140));
});
