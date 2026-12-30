import test from 'node:test';
import assert from 'node:assert/strict';
import {favoriteSlot,familiar,partnerSlot,playSlot,rememberTouch,touchLine,validYard,type Yard} from '../src/core/yard.ts';
import {newGrowth} from '../src/core/growth.ts';
import type {CatId} from '../src/core/types.ts';
import {freshProgress,loadProgress} from '../src/platform/store.ts';
import {createProduct,type Host} from '../src/render/product.ts';
import {patioScreen} from '../src/render/patio.ts';
import {windowsill} from '../src/render/daybook.ts';
import type {Cast,Control} from '../src/render/types.ts';

const cats:CatId[]=[0,1,2,3,4,5,6,7];
const day='2027-01-03',later='2027-03-15';
const full={styles:[0,0,0,0,0,0]};

test('同一座庭院，八只猫各有偏好。同一只猫跨日熟悉新玩法，同日多点、倒拨和换猫都不冒领',()=>{
  assert.deepEqual(cats.map(c=>playSlot(full,c)),[1,0,4,5,3,2,4,3]);
  for(const cat of cats){
    for(let slot=0;slot<=6;slot++){
      const y=rememberTouch(full,cat,slot,day);
      assert.equal(rememberTouch(y,cat,slot,day),y);
      assert.equal(rememberTouch(y,cat,slot,'2027-01-02'),y);
      assert.equal(familiar(y,cat),-1);
      const next=rememberTouch(y,cat,slot,later);
      assert.equal(familiar(next,cat),slot);
      assert.equal(familiar(next,cats[(cat+1)%8]),-1);
      assert.equal(playSlot(next,cat),slot===6?favoriteSlot(cat):slot);
      assert.ok(touchLine(next,cat,slot));assert.ok(touchLine(next,cat,6));
      assert.equal(touchLine(next,cat,(slot+1)%6),'');
      assert.ok(validYard(next,cats,140));
    }
  }
  assert.deepEqual(full,{styles:[0,0,0,0,0,0]});
});

test('只看布置或撤下其一不触发。换成另一件摆件继续联动，保留相处记忆',()=>{
  for(let slot=0;slot<6;slot++){
    const styles=Array(6).fill(-1),partner=partnerSlot(slot);
    assert.equal(partnerSlot(partner),slot);
    const y=rememberTouch(rememberTouch({styles},0,slot,day),0,slot,later);
    styles[slot]=0;
    assert.equal(playSlot(y,0),-1);
    styles[partner]=1;
    assert.equal(playSlot(y,0),slot);
    styles[slot]=-1;
    assert.equal(playSlot(y,0),-1);
    assert.equal(familiar(y,0),slot);
  }
});

test('每只猫只记最近十四次，习惯能改变。老存档不用迁移，非法数据不进入渲染',()=>{
  assert.ok(validYard({},cats,1));
  assert.equal(familiar(undefined,0),-1);
  let y:Yard={};
  for(let d=1;d<=24;d++)y=rememberTouch(y,0,d<10?3:4,'2027-03-'+String(d).padStart(2,'0'));
  assert.equal(y.touches?.[0]?.recent.length,14);
  assert.equal(familiar(y,0),4);
  assert.ok(validYard(y,cats,1));
  const row={day,mask:4,recent:[2]};
  for(const touches of [{1:row},{0:{...row,day:'2027-02-30'}},{0:{...row,recent:[2,7]}},
    {0:{...row,recent:Array(15).fill(2)}},{0:{...row,mask:6,recent:[2,2,1]}},{0:{...row,mask:128}}])
    assert.ok(!validYard({touches},[0],140));
});

test('实走首页和布置，失败重试只记一次。看相册、试摆和围观不算互动，不动出战猫和关卡',()=>{
  const p=freshProgress();p.owned=[0,1];p.growth=newGrowth(40);p.yard={...full,pair:[1,0]};
  let raw=JSON.stringify(p),writes=0,fail=false,date=day;
  const storage={read:()=>raw,write:(s:string)=>{if(fail)throw Error('full');writes++;raw=s;}};
  const boot=()=>createProduct({} as CanvasRenderingContext2D,{storage,sound(){},wallTime:()=>Date.parse(date+'T04:00:00Z')} as Host);
  const read=()=>{const r=loadProgress(storage);assert.ok(r.ok);return r.progress;};
  const open=()=>{const a=boot();a.activate('room');a.activate('garden');a.activate('yard-spot:2');return a;};
  const a=open();
  a.activate('patio-page:3');a.activate('patio-pet');a.activate('patio-page:0');a.activate('patio-style:0');
  assert.equal(writes,0);
  fail=true;a.activate('patio-pet');assert.equal(a.state().screen,'save-error');assert.equal(writes,0);
  fail=false;a.activate('retry-save');a.activate('patio-pet');assert.equal(writes,1);
  assert.deepEqual(read().yard?.touches?.[1]?.recent,[2]);
  date=later;
  const b=open();b.activate('patio-pet');b.activate('patio-task');
  assert.equal(familiar(read().yard,1),2);
  const c=boot();c.activate('pet');c.activate('pet');
  const after=read();assert.deepEqual(after.yard?.touches?.[0]?.recent,[6]);
  assert.equal(after.companion,p.companion);assert.deepEqual(after.growth,p.growth);
  assert.deepEqual(after.records,p.records);
});

test('布置近景和首页互动在小屏、长屏都有固定触点，减少动态后停在同一帧，绘制不改存档',()=>{
  const img={width:800,height:800};
  const art={heads:img,courtyard:img,courtyardOrange:img,courtyardCats:img,garden:img,actions:img,
    materials:img,roomProps:img,laterRoomProps:img} as Cast;
  const p=freshProgress();p.growth=newGrowth(12);
  const pick={n:3,reason:'窗台'},ops:unknown[]=[];
  const gradient=()=>({addColorStop(){}});
  const ctx=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,measureText:()=>({width:80})},
    {get:(o,k)=>Reflect.get(o,k)??((...args:unknown[])=>{ops.push([k,...args]);})}) as unknown as CanvasRenderingContext2D;
  for(const [w,h,top] of [[320,568,46],[390,844,60]])for(let slot=0;slot<6;slot++){
    p.yard=rememberTouch(rememberTouch(full,0,slot,day),0,slot,later);
    p.reducedMotion=true;
    const before=JSON.stringify(p);
    const render=(age:number)=>{
      const buttons:Control[]=[];
      ops.length=0;
      patioScreen(ctx,art,p,{mode:0,slot,style:0,lead:0,at:0,line:'',found:false,confirm:false},
        later,12,false,w,top,h-14,h,age,buttons,pick,pick);
      const pet=buttons.find(b=>b.id==='patio-pet')!;
      assert.match(pet.label,/追金蝶|牵线头|接星光/);
      assert.ok(pet.y>=top&&pet.h>=44&&pet.y+pet.h<buttons.find(b=>b.id==='patio-style:0')!.y);
      windowsill(ctx,art,p.yard,0,[0],12,later,w,h*.28,h*.61,age,age,p.reducedMotion);
      return JSON.stringify(ops);
    };
    assert.equal(render(660),render(1560));
    assert.equal(JSON.stringify(p),before);
    p.reducedMotion=false;
    assert.notEqual(render(660),render(1560));
  }
});
