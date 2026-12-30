import test from 'node:test';
import assert from 'node:assert/strict';
import {keepsakeLevel,keepsakes} from '../src/core/landmark.ts';
import {travelId} from '../src/core/itinerary.ts';
import {gardenScene,createGardenLife} from '../src/render/garden.ts';
import type {Cast,Control} from '../src/render/types.ts';
import {createProduct,type Host} from '../src/render/product.ts';
import {freshProgress} from '../src/platform/store.ts';

const records=Object.fromEntries(keepsakes.map((_,i)=>[travelId(keepsakeLevel(i)),{keepsake:true as const}]));
test('庭院只挂亲手带回的纪念物，旧档不补领，所有页都能翻回原点',()=>{
  const life=createGardenLife();
  const frame=()=>life.frame(0,Infinity,false,false,[0,1]);
  life.enter(1000,{},0);
  assert.deepEqual(frame().pins,[]);
  assert.equal(life.press('yard-charm:0',0),false);
  life.enter(180,{'trip-160':{},'trip-180':{keepsake:true},'trip-200':{keepsake:true}},0);
  assert.deepEqual(frame().pins,[1]);
  assert.equal(life.press('yard-charm-next',0),false);
  const original=structuredClone(records);
  life.enter(1000,records,0);
  const pages=[];
  for(let i=0;i<15;i++){
    pages.push(...frame().pins);
    if(i===14)assert.equal(life.press('yard-charm:1',0),false);
    assert.equal(life.press('yard-charm-next',0),true);
  }
  assert.deepEqual(pages,keepsakes.map((_,i)=>i).reverse());
  assert.deepEqual(frame().pins,[42,41,40]);
  assert.deepEqual(original,records);
});
test('同一站檐下的挂坠按实物回应，点猫会打断追逐，减少动态时仍能查看来处',()=>{
  const life=createGardenLife();
  const frame=(clock:number,still=false)=>life.frame(clock,Infinity,still,false,[0,1]);
  life.enter(200,records,0);
  assert.equal(frame(4800).kind,'butterfly');
  assert.equal(frame(4800).rest,false);
  assert.equal(frame(15000).rest,true);
  assert.equal(frame(4800,true).t,1);
  life.press('yard-charm:0',4800);
  assert.equal(frame(5100).kind,'petal');
  assert.match(frame(5100).line,/莓果小院.*红莓果/);
  life.press('yard-charm:1',5050);
  assert.equal(frame(5090).kind,'kite');
  life.press('yard-charm:2',5100);
  assert.equal(frame(5200).kind,'fish');
  assert.match(frame(5200,true).line,/晚风渔港.*银尾鱼/);
  assert.equal(frame(5200,true).t,1);
  assert.equal(life.press('yard-cat:0',5300),false);
  assert.equal(life.frame(5300,0,false,false,[0,1]).t,1);
  assert.equal(frame(5300).pin,undefined);
  life.enter(1000,records,0);life.press('yard-charm:0',0);
  assert.equal(frame(200).kind,'spark');
  assert.match(frame(200).line,/归家灯/);
});

function paper(){
  const noop=()=>{},gradient=()=>({addColorStop:noop});
  const c=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,measureText:()=>({width:80})},
    {get:(o,k)=>Reflect.get(o,k)??noop}) as unknown as CanvasRenderingContext2D;
  const img={width:840,height:840};
  const art={heads:img,courtyardCats:img,windowOrange:img,garden:img,actions:img,materials:img,roomProps:img,
    laterRoomProps:img,gardenProps:img} as Cast;
  return {c,art};
}

test('第三只猫只在第 700 关后探访。挂坠、窗子与猫独立点按，合影时收起挂坠和来客',()=>{
  const {c,art}=paper();
  const life=createGardenLife();
  for(const [w,h,top,bottom] of [[320,480,12,12],[320,568,0,0],[320,568,56,20],[390,844,72,30],[1280,900,0,0]]){
    for(const n of [699,700,800,900,1000])for(const group of [true,false]){
      life.enter(n,records,0);
      const buttons:Control[]=[];
      gardenScene(c,art,n,[0,1,2,3,4,5,6,7],0,true,group,undefined,Infinity,4550,false,w,h,top,bottom,buttons,'',life,{},'2027-03-15',9);
      const charms=buttons.filter(b=>b.id.startsWith('yard-charm'));
      assert.equal(charms.length,group?0:4);
      assert.equal(buttons.filter(b=>b.id.startsWith('yard-cat:')).length,group?8:n<700?2:3);
      for(const a of buttons){
        assert.ok(a.x>=0&&a.y>=0&&a.x+a.w<=w+1&&a.y+a.h<=h+1,a.id);
        for(const b of buttons){
          if(a===b)continue;
          assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y,
            [a.id,b.id,w,top,group].join(' '));
        }
      }
    }
  }
});

test('有纪念物的存档可在庭院轮换、拨动、摸猫和进屋，原关卡进度与藏品不动',()=>{
  const {c,art}=paper();
  const p=freshProgress();
  p.growth.cleared=72;p.growth.journeyCleared=68;p.growth.voyage=860;p.sequence=1000;
  p.owned=[0,1,2,3,4,5,6,7];
  for(let i=1;i<=1000;i++)p.records[travelId(i)]={score:5300,stars:3,clears:1,lastRunId:'ltc-'+i};
  for(const n of [160,180,200,1000])p.records[travelId(n)].keepsake=true;
  const saved=JSON.stringify(p);let raw=saved;
  const storage={read:()=>raw,write:(s:string)=>{raw=s;}};
  const host={art,storage,sound(){},wallTime:()=>1770000000000} as Host;
  const a=createProduct(c,host);
  a.resize(320,568);a.advance(0);a.activate('room');a.activate('garden');a.draw(0);
  const pin=()=>a.ui().controls.find(c=>c.id==='yard-charm:0')?.label;
  assert.match(pin()!,/归家灯/);
  a.activate('yard-charm:0');a.advance(850);a.draw(850);
  a.activate('yard-charm-next');a.draw(860);
  assert.match(pin()!,/银尾鱼/);
  a.activate('yard-charm:0');a.activate('yard-cat:0');a.draw(935);
  a.activate('yard-pose');a.draw(1200);assert.equal(pin(),undefined);
  a.activate('yard-door:2');assert.equal(a.state().screen,'room');
  assert.equal(raw,saved);
});

test('六个前景摆件各自可点，不遮住窗子、挂坠、伙伴和来客的中心',()=>{
  const {c,art}=paper(),life=createGardenLife();
  for(const [w,h,top,bottom] of [[320,480,12,12],[320,568,12,12],[320,568,56,20],[390,844,72,30],[1280,900,0,0]]){
    for(const n of [1,20,300,1000]){
      life.enter(n,records,0);
      const buttons:Control[]=[];
      gardenScene(c,art,n,n===1?[0]:[0,1,2],0,false,false,undefined,Infinity,1250,false,w,h,top,bottom,buttons,'',life,
        {styles:[0,0,0,0,0,0]},'2027-04-17',10);
      for(const a of buttons){
        const x=Math.round(a.x+a.w/2),y=Math.round(a.y+a.h/2);
        const hit=buttons.slice().reverse().find(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h);
        assert.equal(hit?.id,a.id,[w,h,n,a.id,hit?.id].join(' '));
      }
    }
  }
});
