import assert from 'node:assert/strict';
import {createProduct} from '../src/render/product.ts';
import {loadProgress} from '../src/platform/store.ts';
import {travelId,lastStop} from '../src/core/itinerary.ts';
import {reached} from '../src/core/growth.ts';
import {legalPairs} from '../src/core/board.ts';

// 走产品层的新档、开局、点牌、结算和读档。每手推进 2.71 秒游戏时间，
// 只按转弯数和距离选牌，不优先完成印章，也不模拟画面或人眼找牌。
let raw=null,app,clock=0,hands=0,auto=0,stamps=0,comboBest=0;
const storage={read:()=>raw,write:s=>{raw=s}};
const boot=()=>{app=createProduct({},{storage,sound(){},wallTime:()=>1770000000000});app.advance(clock)};
boot();
for(let n=1;n<=lastStop;n++){
  app.activate('start');
  let s=app.state().run;
  assert.equal(s?.levelId,travelId(n),'n='+n);
  for(let i=0;s.phase!=='won'&&i<80;i++){
    for(let t=0;t<8;t++)app.advance(clock+=325);
    s=app.state().run;
    const p=legalPairs(s.board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length)[0];
    assert.ok(p,'level '+n+' phase '+s.phase);
    app.activate('tile-'+p.a);app.advance(clock+=110);app.activate('tile-'+p.b);
    s=app.state().run;hands++;
  }
  assert.equal(s.phase,'won','unfinished '+n);
  const loaded=loadProgress(storage);
  assert.ok(loaded.ok,'unreadable '+n);
  comboBest=Math.max(comboBest,s.peakCombo??0);
  assert.equal(loaded.progress.comboBest,comboBest,'best combo at '+n);
  assert.equal(loaded.progress.growth.streak.current,n);
  assert.equal(reached(loaded.progress.growth),n,'n='+n);
  assert.equal(app.state().screen,'result');
  auto+=s.rush?.total??0;
  if(loaded.progress.records[s.levelId].stamp)stamps++;
  if(n%100===0||n===140){
    const bytes=Buffer.byteLength(raw);
    assert.ok(bytes<256*1024,'save size '+bytes);
    console.log(JSON.stringify({n,bytes,hands,auto,stamps,comboBest,streak:loaded.progress.growth.streak}));
    boot();
    assert.equal(app.state().screen,'home');
  }
}
