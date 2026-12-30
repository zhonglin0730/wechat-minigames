import assert from 'node:assert/strict';
import test from 'node:test';
import {createRoomLife} from '../src/render/room-visits.ts';
import {createProduct,type Host} from '../src/render/product.ts';
import {freshProgress} from '../src/platform/store.ts';
import type {Cast} from '../src/render/types.ts';

function paper(){
  const noop=()=>{},gradient=()=>({addColorStop:noop});
  const ctx=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,
    measureText:(s:string)=>({width:s.length*10})},{get:(o,p)=>Reflect.get(o,p)??noop}) as unknown as CanvasRenderingContext2D;
  const art={windowOrange:{width:334,height:334},courtyardCats:{width:1680,height:840},
    roomProps:{width:512,height:512},laterRoomProps:{width:800,height:640},
    heads:{width:512,height:256},materials:{width:1024,height:512}} as Cast;
  return {ctx,art};
}

test('来客只从家里其他猫中选，没画出来和正在玩玩具时不留触区',()=>{
  const life=createRoomLife(),{ctx,art}=paper();
  life.enter(0,[0],0,0,1);
  assert.equal(life.pose(2000,2000,false,false,4).draw(ctx,art),undefined);
  life.enter(1,[0,1],0,0,9);
  assert.equal(life.pose(2000,2000,false,false,4).draw(ctx,{} as Cast),undefined);
  assert.ok(!life.greet(2000));
  assert.match(life.pose(3000,3000,false,false,4).draw(ctx,art)!.label,/小橘和花花/);
  assert.equal(life.pose(3000,3000,false,true,4).draw(ctx,art),undefined);
  assert.ok(!life.greet(3000));
});

test('八猫各有独处动作。小橘不进空篮，花花听铃，墨墨拨笔，主动摸猫能接住小橘',()=>{
  const life=createRoomLife(),poses=new Set<string>();
  for(const cat of [0,1,2,3,4,5,6,7] as const){
    life.enter(cat,[cat],cat===2?1:0,0,1);
    const trace:number[]=[];
    for(const t of [12600,13820,14500,15100]){
      const f=life.pose(t,t,false,false,4);
      trace.push(f.basket,f.bell,f.pencil,f.lid);
      f.move(new Proxy({},{get:()=>((...a:number[])=>trace.push(...a))}) as CanvasRenderingContext2D);
    }
    poses.add(JSON.stringify(trace));
    if(cat===1)assert.equal(life.pose(13000,13000,false,false,4).bell,800);
    if(cat===2)assert.equal(life.pose(12500,12500,false,false,4).pencil,300);
  }
  assert.equal(poses.size,8);
  life.enter(0,[0],0,0,1);
  assert.equal(life.pose(14000,14000,false,false,2).basket,0);
  assert.equal(life.pose(14000,14000,false,false,3).basket,1);
  life.interrupt();
  assert.equal(life.pose(100,14100,false,false,3).basket,1);
  assert.equal(life.pose(4000,18000,false,false,3).basket,0);
  assert.equal(life.pose(14000,28000,true,false,4).basket,0);
});

test('长时间后再进屋才有欢迎动作，快速翻页不重复',()=>{
  const life=createRoomLife();
  life.enter(0,[0],0,0,1,100);
  assert.equal(life.message(0),'');
  life.enter(0,[0],0,10,1,1200200);
  assert.match(life.message(10),/等到你/);
  life.enter(0,[0],1,20,1,1200210);
  assert.equal(life.message(20),'');
});

test('访客临走时点到它也先接完球，跨过原定小橘进篮时刻不瞬移',()=>{
  const life=createRoomLife(),{ctx,art}=paper();
  life.enter(0,[0,1],0,0,9);
  assert.ok(life.pose(10900,10900,false,false,4).draw(ctx,art));
  assert.ok(life.greet(10900));
  assert.ok(!life.greet(11000));
  const last=life.pose(12700,12700,false,false,4);
  assert.ok(last.draw(ctx,art));assert.equal(last.basket,0);
  assert.equal(life.pose(14000,14000,false,false,4).basket,0);
  life.interrupt();
  assert.equal(life.message(14000),'');
  assert.ok(!life.greet(14000));
});

test('六处来客都能点，接球不发回忆、不写存档，开减少动态也可玩',()=>{
  for(const [w,h] of [[320,568],[390,844],[1280,800]])for(const reducedMotion of [true,false]){
    const {ctx,art}=paper(),progress=freshProgress();
    progress.growth.cleared=72;progress.owned=[0,1];progress.reducedMotion=reducedMotion;
    const raw=JSON.stringify(progress);
    let writes=0;
    const app=createProduct(ctx,{art,storage:{read:()=>raw,write(){writes++;}},makeSurface:()=>({image:{},ctx}),
      sound(){},wallTime:()=>1770000000000} as unknown as Host);
    app.resize(w,h);app.activate('room');app.draw(0);
    for(let i=0;i<6;i++){
      const now=2000+i*6000;
      app.draw(now);
      const b=app.ui().controls.find(c=>c.id==='room-guest');
      const tag=w+'px room '+(6-i)+' reduced '+reducedMotion;
      assert.ok(b,tag);assert.ok(b.w>=44&&b.h>=44);
      const x=b.x+b.w/2,y=b.y+b.h/2;
      app.pointerDown(1,x,y);app.pointerUp(1,x,y,now+10);
      app.draw(now+100);app.draw(now+1000);app.draw(now+1700);
      assert.match(app.ui().feedback??'',/毛线球/,tag);
      assert.equal(writes,0);
      app.draw(now+4000);
      if(i<5)app.activate('room-prev');
    }
  }
});
