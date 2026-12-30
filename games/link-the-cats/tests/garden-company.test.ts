import assert from 'node:assert/strict';
import test from 'node:test';
import {createGardenLife} from '../src/render/garden.ts';
import {gardenCompany,habitArt} from '../src/render/garden-company.ts';
import {createProduct,type Host} from '../src/render/product.ts';
import {freshProgress} from '../src/platform/store.ts';

test('庭院访客优先选有共同经历的猫，重玩同一关与各过一关有别，不能凭同一局虚构同时同行',()=>{
  const separate={'3':{orange:10},'21':{practice:8},'56':{practice:64}};
  const alone=gardenCompany(56,separate);
  assert.equal(alone.affinity[0][1],1);
  assert.equal(alone.affinity[0][4],0);
  assert.equal(alone.recall(0,1,0)?.line,'小橘陪你闯过了 1 关');
  const saves={...separate,'57':{orange:10,practice:64},'trip-144':{letter:1 as const}};
  const replay=gardenCompany(144,saves);
  assert.deepEqual(replay.friends(0,[0,1,2]),[2,1]);
  assert.deepEqual(replay.friends(0,[0,1]),[1]);
  assert.equal(replay.affinity[0][2],2);
  assert.equal(replay.recall(0,2,0)?.line,'小橘和墨墨都闯过第 57 关');
  assert.equal(replay.recall(2,0,1)?.line,'墨墨陪你闯过了 2 关');
  assert.equal(replay.recall(1,0,0)?.line,'花花曾在晚风渔港送信');
  assert.equal(replay.recall(3,0,0),undefined);
  const three=gardenCompany(1000,{'trip-996':{practice:1|8|(1<<21)}});
  for(const id of [0,1] as const)assert.match(three.recall(id,7,0)!.line,/996/);
});

test('只有已收藏的回忆能点亮来源窗，同一物件让两只猫靠近，新旧回忆沿用各自场景',()=>{
  const ready={readyMask:2,savedMask:0,at:{1:28}};
  const saved={...ready,savedMask:2};
  const pair=gardenCompany(140,{},{
    1:ready,0:{readyMask:2,savedMask:2},4:{readyMask:1,savedMask:1,at:{0:0}},
  });
  assert.equal(pair.recall(1,0,0),undefined);
  assert.equal(pair.affinity[0][4],2);
  assert.equal(pair.affinity[0][1],0);
  assert.deepEqual(pair.friends(0,[0,1,4]),[4,1]);
  assert.equal(gardenCompany(140,{},{1:{readyMask:2,savedMask:2}}).recall(1,0,0)?.room,0);
  assert.equal(gardenCompany(140,{},{1:saved}).recall(1,0,0)?.room,2);
  const life=createGardenLife();
  life.enter(140,{'35':{practice:9}},0,{1:saved});
  assert.equal(life.guide(2,0,[0,1],false,1,100),1);
  assert.equal(life.guide(2,0,[0,1],false,1,2500),0);
  assert.equal(life.guide(2,0,[0],false,1,100),0);
  assert.equal(life.guide(0,0,[0,1],false,1,100),0);
  for(const expected of [/梅花印/,/都闯过第 35 关/,/陪你闯过了 1 关/,/梅花印/]){
    life.press('yard-cat:1',0);
    assert.match(life.story(1,0)!.line,expected);
  }
  life.enter(0,{},0);
  assert.equal(life.story(1,0),undefined);
});

test('八猫闲时的物件轨迹不同，点访客立即换主角。挂坠、日常、减少动态和双猫小憩互不抢动作',()=>{
  const life=createGardenLife(),traces=new Set<string>();
  life.enter(200,{'35':{practice:9},'trip-160':{keepsake:true}},0);
  for(const id of [0,1,2,3,4,5,6,7] as const){
    const ops:string[]=[];
    const canvas=new Proxy({globalAlpha:1,createRadialGradient:()=>({addColorStop(){}})},
      {get:(o,p)=>Reflect.get(o,p)??((...v:number[])=>ops.push(String(p)+v.join(',')))}) as unknown as CanvasRenderingContext2D;
    const daily=life.frame(4540,Infinity,false,false,[id]);
    assert.equal(daily.routine,id);
    for(const t of [.15,.47,.76])habitArt(canvas,id,t,142,false,true,false);
    assert.ok(ops.length>8&&!ops.some(v=>v.includes('NaN')));
    traces.add(ops.join('|'));
  }
  assert.equal(traces.size,8);
  const play=(t:number,who?:0|1,quiet=Infinity,still=false)=>life.frame(t,quiet,still,false,[0,1],who);
  assert.equal(play(4960).bond,2);
  assert.equal(play(4960).routine,0);
  assert.equal(play(15000).rest,true);
  assert.equal(play(25000).routine,1);
  assert.equal(play(4960,undefined,Infinity,true).routine,undefined);
  life.press('yard-charm:0',4800);
  assert.equal(play(5300,undefined,500).routine,undefined);
  assert.equal(play(5300,undefined,500).kind,'fish');
  life.press('yard-cat:1',5300);
  assert.equal(play(5600,1,300).pin,undefined);
  assert.equal(play(5600,1,300).routine,1);
  assert.equal(play(5600,1,300).right,true);
  assert.equal(play(5600,1,300,true).t,play(6600,1,1300,true).t);
  assert.equal(play(7900,1,2600).routine,undefined);
});

test('真实庭院入口。摸花花点亮记忆里的风铃窗，跟进屋去只带她听风铃，仍由小橘陪伴闯关',()=>{
  const text:string[]=[],noop=()=>{},gradient=()=>({addColorStop:noop});
  const c=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,fillText:(s:string)=>text.push(s),
    measureText:()=>({width:80})},{get:(o,k)=>Reflect.get(o,k)??noop}) as unknown as CanvasRenderingContext2D;
  const img={width:840,height:840},p=freshProgress();
  p.sequence=36;p.growth.cleared=35;p.owned=[0,1];
  for(let n=1;n<=35;n++)p.records[n]={score:5300,stars:3,clears:1,lastRunId:'ltc-'+n};
  p.records[35].practice=9;p.records[35].clears=2;
  p.memories={1:{readyMask:1,savedMask:1,at:{0:0}}};
  const original=JSON.stringify(p);let raw=original;
  const host={art:{heads:img,windowOrange:img,courtyardCats:img,garden:img,actions:img,materials:img},
    storage:{read:()=>raw,write:(s:string)=>{raw=s;}},sound(){},wallTime:()=>1770000000000} as unknown as Host;
  const app=createProduct(c,host);
  app.resize(320,568);app.advance(0);app.activate('room');app.activate('garden');
  const touch=(ms:number)=>{
    text.length=0;app.activate('yard-cat:1');app.advance(ms);app.draw(ms);
    return app.ui().controls.find(t=>t.id==='yard-door:0')?.label;
  };
  assert.equal(touch(600),'带花花去阳光窗台');
  assert.ok(text.some(line=>line.includes('风里的叮当')&&line.includes('阳光窗台')));
  assert.equal(touch(1200),'阳光窗台');
  assert.ok(text.some(line=>line.includes('花花和小橘都闯过第 35 关')));
  touch(1800);
  assert.equal(touch(2400),'带花花去阳光窗台');
  app.activate('yard-door:0');app.activate('room-chime');
  assert.match(app.ui().feedback!,/花花竖起耳朵/);
  assert.equal(app.state().progress?.companion,0);
  assert.equal(raw,original);
});
