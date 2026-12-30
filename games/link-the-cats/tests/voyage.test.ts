import test from 'node:test';
import assert from 'node:assert/strict';
import {freshProgress,loadProgress,type Progress} from '../src/platform/store.ts';
import {createProduct,type Host} from '../src/render/product.ts';
import {getLevel} from '../src/content/levels.ts';
import {travelId,lastStop} from '../src/content/voyage.ts';
import {firstStop,stampAt,stampSlots,stationCount} from '../src/core/itinerary.ts';
import {craftFor} from '../src/core/craft.ts';
import {legalPairs,randomFrom} from '../src/core/board.ts';
import {postalRoute,postalStep,requiredStep} from '../src/core/post.ts';
import {letterText,letterScene} from '../src/render/post.ts';
import {createGame} from '../src/core/game.ts';
import {completeTrip,reached} from '../src/core/growth.ts';
import {bond,profile,markPartner,thresholds,trials} from '../src/core/orange.ts';
import {playSteps} from '../src/core/friends.ts';
import {roomPropActions} from '../src/core/memories.ts';
import type {CatId} from '../src/core/types.ts';

function journey(n=140){
  const p=freshProgress();
  p.growth.cleared=72;p.growth.journeyCleared=68;p.sequence=n;
  if(n>140)p.growth.voyage=n-140;
  p.owned=[0,1,2,3,4,5,6,7];
  for(let i=1;i<=n;i++)p.records[travelId(i)]={score:5300,stars:3,clears:1,lastRunId:'ltc-'+i};
  return p;
}
function fixture(p:Progress){
  let raw=JSON.stringify(p),denied=false;
  const storage={read:()=>raw,write:(s:string)=>{if(denied)throw Error();raw=s;}};
  const host={storage,wallTime:()=>1770000000000,sound(){},art:{materials:{width:512,height:256},heads:{width:512,height:256},roomProps:{width:512,height:512},laterRoomProps:{width:800,height:640}}} as unknown as Host;
  const noop=()=>{};
  const ctx=new Proxy({measureText:(s:string)=>({width:s.length*12}),
    createRadialGradient:()=>({addColorStop:noop}),createLinearGradient:()=>({addColorStop:noop})},
    {get:(v,k)=>Reflect.get(v,k)??noop}) as unknown as CanvasRenderingContext2D;
  host.makeSurface=()=>({image:{} as CanvasImageSource,ctx});
  const boot=()=>createProduct(ctx,host);
  return {app:boot(),ctx,storage,boot,deny:(on:boolean)=>denied=on};
}
test('第 538 关，枫叶目标让出必杀提示，出招结束后继续提示接叶',()=>{
  const {app,ctx}=fixture(journey(538)),captions:string[]=[];
  ctx.fillText=label=>captions.push(label);
  app.resize(390,844);app.activate('level:trip-538');app.draw(0);
  const frame=(time:number)=>{captions.length=0;app.draw(time);return captions.join(' ');};
  let t=0,ready=false,hit=false;
  for(let i=0;i<20&&!hit;i++){
    const {a,b}=legalPairs(app.state().run!.board)[0];
    app.activate('tile-'+a);app.activate('tile-'+b);
    const words=frame(t+=620);
    if(!i)assert.match(words,/枫叶/);
    if(words.includes('猫咪准备放千爪连击'))ready=true;
    if(words.includes('千爪连击 · 消掉'))hit=true;
  }
  assert.ok(ready&&hit);
  assert.match(frame(t+9000),/枫叶/);
});

const loads=(p:Progress)=>loadProgress({read:()=>JSON.stringify(p),write(){}}).ok;

test('每站两张不同明信片，来信和回信均不挤占印章、寻宝或前 140 关',()=>{
  const notes=new Set<string>();
  for(let n=1;n<=lastStop;n++){
    const route=postalRoute(n);
    if(!route)continue;
    assert.ok(n>140&&!stampAt(n)&&n%5!==0&&n%2===0);
    assert.equal(route.steps,n%20===4?3:5);
    assert.ok(letterText(n)&&letterScene(n)>=0&&letterScene(n)<6);
    notes.add(letterText(n));
  }
  assert.equal(notes.size,86);
  const p=journey(160);
  p.records['trip-144'].letter=0;assert.ok(loads(p));
  p.records['trip-145'].letter=0;assert.equal(loads(p),false);
  delete p.records['trip-145'].letter;p.owned=[0,1];
  p.records['trip-144'].letter=7;assert.equal(loads(p),false);
});

test('第 164 关同一盘优先短线和优先送信都能手消 41 对，只有送信路线收齐三步',()=>{
  const play=(send:boolean)=>{
    const l=getLevel('trip-164')!,g=createGame(l,'ltc-1'),s=g.state,route=postalRoute(164)!;
    for(let i=0;i<45&&s.phase!=='won';i++){
      if(s.phase==='reshuffling')g.advance(800);
      const options=legalPairs(s.board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length);
      const pick=(send&&options.find(p=>postalStep(route,s.board,p.a,p.b)===requiredStep(s.post??0)))||options[0];
      g.select(pick.a);g.select(pick.b);
    }
    assert.equal(s.phase,'won');assert.equal(s.matchCount,41);
    return s;
  };
  const short=play(false),letter=play(true);
  assert.equal(short.post,1);assert.equal(letter.post,3);
  assert.equal(short.score,letter.score);assert.equal(short.remainingMs,letter.remainingMs);
});

test('回信不改原有分数、难度和棋盘，返程在第三步留档',()=>{
  const l=getLevel('trip-154')!,route=postalRoute(154)!;
  const a=createGame(l,'ltc-1'),b=createGame({...l,number:156},'ltc-1');
  const s=a.state;let checked=false;
  for(let i=0;i<45&&s.phase!=='won';i++){
    if(s.phase==='reshuffling'){a.advance(800);b.advance(800);}
    const moves=legalPairs(s.board);
    const p=moves.find(p=>postalStep(route,s.board,p.a,p.b)===requiredStep(s.post??0))??moves[0];
    for(const index of [p.a,p.b]){a.select(index);b.select(index);}
    assert.deepEqual(s.board,b.state.board);assert.equal(s.score,b.state.score);
    if(s.post===3){
      const resumed=createGame(l,'ltc-1',a.snapshot());
      const wrong=legalPairs(s.board).find(p=>postalStep(route,s.board,p.a,p.b)!==2);
      if(wrong){resumed.select(wrong.a);resumed.select(wrong.b);assert.equal(resumed.state.post,3);checked=true;}
    }
  }
  assert.ok(checked);assert.equal(s.phase,'won');assert.equal(s.post,5);assert.equal(b.state.post,undefined);
});

test('送信断点恢复、存盘失败重试、翻信和重进地图都保留首位陪伴猫，含编号 0',()=>{
  const p=journey(143),f=fixture(p),route=postalRoute(144)!;
  let app=f.app;
  app.resize(320,568);app.draw(0);app.activate('start');
  for(let step=0;step<60&&app.state().screen==='game';step++){
    const s=app.state().run!;
    if(s.phase==='reshuffling'){app.advance(1000*step);continue;}
    const moves=legalPairs(s.board);
    const move=moves.find(m=>postalStep(route,s.board,m.a,m.b)===requiredStep(s.post??0))??moves[0];
    app.activate('tile-'+move.a);
    if(s.board.cells.filter(v=>v!==null).length===2)f.deny(true);
    app.activate('tile-'+move.b);
    if(step===0){
      assert.equal(app.state().run!.post,1);
      app=f.boot();app.activate('start');assert.equal(app.state().run!.post,1);
    }
  }
  assert.equal(app.state().screen,'save-error');
  assert.equal(loadProgress(f.storage).progress.records['trip-144'],undefined);
  f.deny(false);app.activate('retry-save');
  assert.equal(app.state().screen,'result');
  assert.equal(loadProgress(f.storage).progress.records['trip-144'].letter,0);
  app.activate('read-mail');app.draw(90000);assert.match(app.ui().feedback!,/渔船/);
  app.activate('mail-back');assert.equal(app.state().screen,'result');
  const again=f.boot();again.activate('levels');again.draw(0);
  assert.ok(again.ui().controls.some(c=>c.id==='read-mail'));
  again.activate('read-mail');again.draw(1);assert.equal(again.state().screen,'mail');
  again.activate('mail-back');assert.equal(again.state().screen,'trip');
});

test('旧档 140 关可开启远行；不跳关，换页、断点续玩和跨百关都保留记录',()=>{
  for(const n of [140,199,599,999]){
    const f=fixture(journey(n)),a=f.app;
    a.activate('level:'+travelId(n+2));assert.equal(a.state().screen,'home');
    a.activate('levels');assert.equal(a.state().screen,'trip');
    a.activate('trip-return');assert.equal(a.state().screen,'levels');
    a.activate('levels-trip');a.activate('back');a.activate('start');
    const next=travelId(n+1);
    assert.equal(a.state().run?.levelId,next);
    const route=getLevel(next)!.stages[0].witness;
    for(const id of route[0])a.activate('tile-'+id);
    const b=f.boot();b.activate('start');assert.equal(b.state().run!.matchCount,1);
    // A real finisher can change the board. Choose from current legal moves.
    for(let i=0;i<50&&b.state().screen==='game';i++){
      b.advance(3000*i);
      const pair=legalPairs(b.state().run!.board)[0];
      if(pair){b.activate('tile-'+pair.a);b.activate('tile-'+pair.b);}
    }
    assert.equal(b.state().screen,'result');
    const loaded=loadProgress(f.storage);assert.ok(loaded.ok);
    assert.equal(reached(loaded.progress.growth),n+1);
    assert.ok(loaded.progress.records[next].practice!&1);
    if(n===999){
      assert.match(b.ui().feedback!,/千关/);
      b.activate('book');b.activate('book-thousand');assert.equal(b.state().screen,'souvenir');
      b.activate('souvenir-back');b.activate('book-back');
      assert.equal(Buffer.byteLength(f.storage.read())<256*1024,true);
    }
    b.activate('next');
    if(n===999)assert.equal(b.state().screen,'home');
    else assert.equal(b.state().run?.levelId,travelId(n+2));
  }
});

test('每站四种盖章玩法，旧档按原章继续，新开局不接受错章进度',()=>{
  for(let page=0;page<stationCount;page++){
    const kinds=stampSlots.map(i=>stampAt(firstStop(page)+i-1));
    assert.equal(new Set(kinds).size,4);assert.ok(kinds.every(Boolean));
  }
  const p=journey(146),level=getLevel('trip-147')!;
  p.active=createGame(level,'ltc-146').snapshot();
  assert.equal(p.active.stampKind,2);
  p.active.craft={marks:2};
  assert.equal(loads(p),false);
  p.active.stampKind=1;assert.equal(loads(p),false);
  delete p.active.stampKind;assert.ok(loads(p));
  const a=fixture(p).app;a.activate('start');
  assert.equal(craftFor(level,a.state().run!),1);
  a.activate('pause');a.activate('restart');a.activate('confirm-restart');
  assert.equal(a.state().run!.stampKind,2);
  assert.equal(a.state().run!.craft,undefined);
});

test('新关连胜可续存，重温不刷次数，跨篇后仍按首通记',()=>{
  const f=fixture(freshProgress()),a=f.app;
  let now=0;
  for(const id of ['1','2','3','1']){
    if(id==='1'&&now)a.activate('level:1');else a.activate('start');
    assert.equal(a.state().run?.levelId,id);
    for(let i=0;i<50&&a.state().screen==='game';i++){
      a.advance(now+=2000);
      const pair=legalPairs(a.state().run!.board)[0];
      if(pair){a.activate('tile-'+pair.a);a.activate('tile-'+pair.b);}
    }
    assert.equal(a.state().screen,'result');
  }
  assert.deepEqual(f.boot().state().progress!.growth.streak,{current:3,best:3});
  const p=journey(159);
  p.growth.streak={current:9,best:8};assert.equal(loads(p),false);
  p.growth.streak={current:12,best:160};assert.equal(loads(p),false);
});

test('只有放弃已超时的新关才中断连胜，重试写盘不丢最佳纪录',()=>{
  for(const n of [141,160]){
    const p=journey(159);
    p.growth.streak={current:9,best:12};
    p.active=createGame(getLevel(travelId(n))!,'ltc-159').snapshot();
    p.active.remainingMs=0;p.active.phase='timeout';
    assert.ok(loads(p));
    const f=fixture(p),a=f.app;
    a.activate('start');a.activate('home');
    const b=f.boot();b.activate('start');
    assert.equal(b.state().progress!.growth.streak?.current,9);
    b.activate('restart');b.activate('cancel');
    f.deny(true);b.activate('restart');b.activate('confirm-restart');
    assert.equal(b.state().screen,'save-error');
    assert.equal(f.boot().state().progress!.growth.streak?.current,9);
    f.deny(false);b.activate('retry-save');
    assert.deepEqual(f.boot().state().progress!.growth.streak,{current:n===160?0:9,best:12});
    const c=fixture(p).app;c.activate('start');c.activate('continue');
    assert.ok(c.state().run!.continued);assert.equal(c.state().progress!.growth.streak?.current,9);
  }
});

test('从档案往返习惯、回忆后，补最早漏章不会擅自换猫',()=>{
  const p=journey(160);p.records['trip-142'].stamp=true;
  const a=fixture(p).app;
  a.activate('start');const pair=legalPairs(a.state().run!.board)[0];
  a.activate('tile-'+pair.a);a.activate('tile-'+pair.b);
  a.activate('pause');a.activate('home');a.activate('book');
  a.activate('book-habit');a.activate('orange-back');assert.equal(a.state().screen,'journal');
  a.activate('book-next');a.activate('book-memory');assert.equal(a.state().screen,'memories');
  a.activate('memories-back');a.activate('book-tab-2');a.activate('book-missing');
  assert.equal(a.state().screen,'confirm');a.activate('confirm-restart');
  assert.equal(a.state().run?.levelId,'trip-147');assert.equal(a.state().run?.companionAtStart,0);
});

test('折纸挑战和金爪章同盘时先提示折纸，不让绕行计数盖住步骤',()=>{
  const a=fixture(journey(146)).app;
  a.resize(320,480);a.activate('start');a.draw(500);
  assert.equal(a.state().run?.stampKind,2);
  assert.match(a.ui().feedback!,/先直连/);
  assert.doesNotMatch(a.ui().feedback!,/外圈连线/);
});

test('已续玩的试炼明确告知限制，清盘可以再试，不发毕业奖励',()=>{
  const p=journey();
  for(let n=1;n<=100;n++){
    const r=p.records[travelId(n)];
    r.orange=14;r.practice=7;
  }
  p.memories={0:{readyMask:7,savedMask:7}};
  p.active=createGame(getLevel('71')!,'ltc-140').snapshot();
  p.active.companionAtStart=0;p.active.continued=true;
  assert.ok(profile(p,0).ready);
  const a=fixture(p).app;
  a.activate('start');a.advance(0);a.advance(4500);
  assert.match(a.ui().feedback!,/不续玩/);
  for(let i=0;i<55&&a.state().screen==='game';i++){
    a.advance(7000+2500*i);
    const pair=legalPairs(a.state().run!.board)[0];
    if(pair){a.activate('tile-'+pair.a);a.activate('tile-'+pair.b);}
  }
  assert.equal(a.state().screen,'result');
  assert.equal(profile(a.state().progress!,0).tier,9);
  a.resize(390,844);a.draw(150000);
  assert.ok(a.ui().controls.some(c=>c.id==='trial-retry'));
  a.activate('trial-retry');
  const next=a.state().run!;
  assert.equal(next.levelId,'71');assert.equal(next.continued,false);
  assert.equal(next.companionAtStart,0);
});

test('第 182 关同一起手，第二步改走外圈就能盖章，清盘对数和时限相同',()=>{
  const level=getLevel('trip-182')!;
  function play(outside:boolean){
    const g=createGame(level,'ltc-1'),s=g.state;
    while(s.phase!=='won'){
      if(s.phase==='reshuffling')g.advance(800);
      const [pair]=legalPairs(s.board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length);
      const [a,b]=s.matchCount===1&&outside?[50,62]:[pair.a,pair.b];
      if(!s.matchCount)assert.deepEqual([a,b],[45,85]);
      g.select(a);assert.equal(g.select(b).kind,'matched');
    }
    return s;
  }
  const quick=play(false),stamp=play(true);
  assert.equal(quick.matchCount,42);assert.equal(quick.matchCount,stamp.matchCount);
  assert.equal(quick.remainingMs,stamp.remainingMs);
  assert.equal(quick.craft?.marks,1);assert.equal(stamp.craft?.marks,3);
  assert.equal(stamp.score-quick.score,300);
});

test('过站招募券只发一次，损坏的里程、信物、印章和未到达的家具不写回',()=>{
  const p=journey(159),day='2026-10-30';
  const win=completeTrip(p.growth,160,day);
  assert.equal(win.growth.tickets,1);
  assert.deepEqual(completeTrip(win.growth,160,day).growth,win.growth);
  assert.deepEqual(completeTrip(win.growth,162,day).growth,win.growth);
  assert.equal(loads(p),true);
  assert.equal(loads({...p,hiddenCharms:1}),false);
  assert.equal(loads({...p,display:64}),false);
  p.records['trip-142'].stamp=true;assert.equal(loads(p),true);
  p.records['trip-141'].stamp=true;assert.equal(loads(p),false);
  delete p.records['trip-141'];assert.equal(loads(p),false);
  p.records['trip-141']=p.records['trip-143'];
  p.growth.voyage=860;assert.equal(loads(p),false);
  assert.equal(getLevel('trip-'+(lastStop+1)),undefined);
});

test('亲密度满仍要满足专长、完整必杀、回忆和同行，八猫各有可完成的毕业试炼',()=>{
  assert.deepEqual(thresholds.map(n=>bond(n).tier),[1,2,3,4,5,6,7,8,9,9]);
  for(const c of [0,1,2,3,4,5,6,7] as CatId[]){
    const n=trials[c],p=journey(),id=travelId(n);
    for(let i=1;i<=110;i++){
      const r=p.records[travelId(i)];
      if(!c)r.orange=15;
      r.practice=(1+(i<=19?2:0)+(i<=30?4:0))<<(3*c);
    }
    assert.equal(profile(p,c).ready,false);
    p.memories={[c]:{readyMask:7,savedMask:7}};
    assert.equal(profile(p,c).ready,false);
    p.records['20'].practice!|=2<<(3*c);
    const before=profile(p,c);assert.equal(before.ready,true);assert.equal(before.tier,9);
    assert.ok(before.evolved);
    const g=createGame(getLevel(id)!,'ltc-188'),s=g.state,r=randomFrom(n*71);
    s.companionAtStart=c;
    while(s.phase!=='won'){
      if(s.phase==='reshuffling')g.advance(800);
      let ms=Math.round(1700+r()*3100);
      while(ms>0){
        const dt=Math.min(ms,s.rush&&s.rush.until>s.elapsedMs?175:ms);
        g.advance(dt);ms-=dt;g.assist(c,undefined,undefined,true,true);
      }
      const choices=legalPairs(s.board).sort((x,y)=>x.path.turns-y.path.turns||x.path.length-y.path.length);
      const pick=choices[Math.floor(r()**2*Math.min(5,choices.length))];
      g.select(pick.a,true,c);
      assert.equal(g.select(pick.b,true,c,true,true,true).kind,'matched');
    }
    assert.ok(s.talent&&s.fullHit&&s.finalPairs);
    const row=p.records[id];
    markPartner(row,{...s,toolUsed:true},before);
    markPartner(row,{...s,continued:true},before);
    assert.equal(row.laurel,undefined);
    markPartner(row,s,before);
    assert.equal(profile(p,c).tier,10);
    const earned=profile(p,c);
    markPartner(row,s,earned);assert.deepEqual(profile(p,c),earned);
    assert.equal(earned.boards,110);assert.ok(loads(p));
    assert.equal(profile(p,((c+1)%8) as CatId).skill,0);
  }
});

test('专属互动中摸猫或切灯不退步，完成后才能重新开始',()=>{
  for(const id of [2,4,6] as const){
    const p=journey();p.companion=id;
    for(let i=1;i<=60;i++)p.records[travelId(i)].practice=1<<(3*id);
    const a=fixture(p).app;a.resize(320,480);
    a.activate('friend');a.activate('pal-room');a.activate('pal-touch-0');
    const step=()=>{
      a.draw(500);
      return a.ui().controls.find(c=>c.id.startsWith('pal-touch-'))?.id;
    };
    for(const key of ['pet','room-light','wishes','wish-back','pet']){
      a.activate(key);
      if(key!=='wishes')assert.equal(step(),'pal-touch-1',key+' '+id);
    }
    assert.equal(a.state().progress!.friends?.[id]?.seal,undefined);
    for(let i=1;i<playSteps[id];i++)a.activate('pal-touch-'+i);
    assert.equal(step(),undefined);
    assert.ok(a.state().progress!.friends![id]!.seal);
    a.activate('pet');assert.equal(step(),'pal-touch-0');
  }
});

test('同一关另选陪伴猫时，取消保留原盘，确认后再由新猫开局',()=>{
  const a=fixture(journey()).app;a.resize(390,844);
  a.activate('start');
  const pair=legalPairs(a.state().run!.board)[0];
  a.activate('tile-'+pair.a);a.activate('tile-'+pair.b);
  const before=a.state().run!;
  a.activate('pause');a.activate('home');a.activate('book');a.activate('book-next');
  a.activate('book-trial');a.draw(600);
  assert.equal(a.ui().controls.find(c=>c.id==='confirm-restart')?.label,'换猫重来');
  a.activate('cancel');
  assert.equal(a.state().screen,'journal');
  assert.deepEqual(a.state().run!.board.cells,before.board.cells);
  assert.equal(a.state().progress!.companion,0);
  a.activate('book-trial');a.activate('confirm-restart');
  assert.equal(a.state().run!.levelId,before.levelId);
  assert.equal(a.state().run!.matchCount,0);
  assert.equal(a.state().run!.companionAtStart,1);
});

test('花花刚到八级时根据专长和完整必杀次数展示实际进阶结果',()=>{
  for(const trained of [false,true]){
    const p=journey();p.companion=1;
    // Both histories start at 780 XP, including 10 points for arrival.
    for(let n=1;n<=(trained?71:77);n++)p.records[travelId(n)].practice=(trained&&n<=15?7:1)<<3;
    assert.equal(profile(p,1).xp,780);
    const a=fixture(p).app;
    a.resize(390,844);a.activate('cats');a.draw(100);
    assert.match(a.ui().controls.find(c=>c.id==='cat:1')!.label,/Lv.7.*花瓣二重奏/);
    a.activate('back');a.activate('start');
    for(let i=0;i<55&&a.state().screen==='game';i++){
      a.advance(1000+2900*i);
      const move=legalPairs(a.state().run!.board)[0];
      if(move){a.activate('tile-'+move.a);a.activate('tile-'+move.b);}
    }
    assert.equal(a.state().screen,'result');a.draw(168000);
    const cat=profile(a.state().progress!,1);
    assert.equal(cat.tier,8);assert.equal(cat.evolved,trained);
    const gain=a.ui().controls.find(c=>c.id==='friend')!.label;
    assert.equal(gain.includes('进阶追扑'),trained);
    if(!trained)assert.match(gain,/Lv.8.*默契十足/);
  }
});

test('旧档可按猫分别保存饰品、习惯和印记，切换与失败重试不串猫',()=>{
  const p=journey();
  for(let n=1;n<=90;n++){
    const row=p.records[travelId(n)];
    row.practice=0xffffff;row.orange=14;
  }
  p.orangeWay='relay';
  assert.ok(loads(p));
  const f=fixture(p),a=f.app;
  a.activate('book');
  const cs=[1,2,3,4,5,6,7] as const;
  for(const cat of cs){
    a.activate('book-next');a.activate('book-habit');
    assert.equal(a.state().screen,'friend');
    for(const [w,h,t,b] of [[320,480,12,12],[320,568,55,34],[390,844,44,28],[1440,900,0,0]]){
      a.resize(w,h,t,b);a.draw(200);
      const list=a.ui().controls;
      for(const [i,c] of list.entries()){
        assert.ok(c.w>=44&&c.h>=44&&c.x>=0&&c.y>=t&&c.x+c.w<=w&&c.y+c.h<=h-b,c.id);
        for(const d of list.slice(0,i))assert.ok(c.x>=d.x+d.w-.01||d.x>=c.x+c.w-.01||c.y>=d.y+d.h-.01||d.y>=c.y+c.h-.01,c.id+' '+d.id);
      }
    }
    a.activate('pal-way-1');a.activate('pal-way-1');
    assert.equal(a.state().progress!.friends?.[cat]?.way,undefined);
    a.activate('pal-way-'+(1+cat%2));
    a.activate('pal-pin');a.activate('pal-room');
    assert.equal(a.state().screen,'room');
    for(let i=0;i<playSteps[cat];i++){
      if(i===playSteps[cat]-1)f.deny(true);
      a.activate('pal-touch-'+i);
      a.activate('pal-touch-'+i);
    }
    assert.equal(a.state().screen,'save-error');
    assert.equal(f.boot().state().progress!.friends?.[cat]?.seal,undefined);
    f.deny(false);a.activate('retry-save');
    assert.equal(a.state().screen,'room');
    a.activate('room-back');a.activate('pal-back');
    assert.equal(a.state().screen,'journal');
  }
  const loaded=f.boot().state().progress!;
  assert.equal(loaded.companion,0);assert.equal(loaded.orangeWay,'relay');
  for(const id of cs)assert.deepEqual(loaded.friends![id],{way:1+id%2,pinOff:true,seal:true});
  assert.equal(loaded.growth.tickets,p.growth.tickets);
});

test('未到等级的档案不能提前学习、戴夹子或取印记，损坏数据拒绝加载',()=>{
  const p=journey();p.companion=1;
  const a=fixture(p).app;a.activate('friend');
  a.activate('pal-way-1');a.activate('pal-pin');a.activate('pal-room');
  assert.equal(a.state().screen,'friend');
  assert.equal(a.state().progress!.friends,undefined);
  for(const friends of [{0:{way:1}},{8:{}},{1:{way:2}},{1:{pinOff:true}},{1:{seal:true}},{1:{way:3}}]){
    assert.equal(loads({...p,friends} as Progress),false);
  }
  a.activate('pal-book');a.activate('book-back');
  assert.equal(a.state().screen,'home');
});

test('六件珍藏和原来 24 个摆件在窄屏上都能点到自己的中心',()=>{
  const p=journey();
  p.display=63;
  const a=fixture(p).app;
  a.activate('book');a.activate('book-tab-1');
  for(const [i,props] of roomPropActions.entries()){
    a.activate('book-room-'+i);a.activate('book-visit');
    for(const [w,h,top,bottom] of [[320,480,12,12],[320,568,55,34],[390,844,44,28]]){
      a.resize(w,h,top,bottom);a.draw(500);
      const cs=a.ui().controls;
      for(const key of [...props,'room-keepsake']){
        const c=cs.find(k=>k.id===key)!;
        assert.ok(c&&c.w>=44&&c.h>=44,key);
        const x=c.x+c.w/2,y=c.y+c.h/2;
        const hit=[...cs].reverse().find(k=>!k.disabled&&x>=k.x&&x<k.x+k.w&&y>=k.y&&y<k.y+k.h);
        assert.equal(hit?.id,key,w+'×'+h+' '+key);
      }
    }
    a.activate('room-back');
  }
});

test('收藏、饰品和合影经窄屏点按可达，写入失败后重试，回猫屋不会丢失进度',()=>{
  const p=journey();
  for(let i=1;i<=60;i++)p.records[String(i)].orange=14;
  const f=fixture(p),a=f.app;
  for(const [w,h,top,bottom] of [[320,480,12,12],[320,568,55,34],[390,844,44,28],[1440,900,0,0]]){
    a.resize(w,h,top,bottom);
    const check=()=>{
      a.draw(500);
      const list=a.ui().controls;
      for(const [i,c] of list.entries()){
        assert.ok(c.w>=44&&c.h>=44&&c.x>=0&&c.y>=top&&c.x+c.w<=w&&c.y+c.h<=h-bottom,c.id);
        for(const b of list.slice(0,i))
          assert.ok(c.x>=b.x+b.w-.01||c.x+c.w<=b.x+.01||c.y>=b.y+b.h-.01||c.y+c.h<=b.y+.01,c.id+' '+b.id);
      }
    };
    a.activate('levels');check();a.activate('book');check();
    a.activate('book-tab-0');check();a.activate('book-poster');check();
    a.activate('souvenir-back');a.activate('book-tab-1');check();
    a.activate('book-back');a.activate('back');
  }
  a.activate('book');a.activate('book-wear');a.activate('book-tab-1');
  f.deny(true);a.activate('book-place');assert.equal(a.state().screen,'save-error');
  f.deny(false);a.activate('retry-save');a.activate('book-visit');
  assert.equal(a.state().screen,'room');a.activate('room-keepsake');assert.match(a.ui().feedback!,/星轨仪/);
  a.activate('room-back');assert.equal(a.state().screen,'journal');
  const b=f.boot();assert.equal(b.state().progress!.hiddenCharms,1);assert.equal(b.state().progress!.display,32);
});
