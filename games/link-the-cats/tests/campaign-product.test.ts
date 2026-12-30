import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createProduct, type Host} from '../src/render/product.ts';
import {campaignLevels, getLevel} from '../src/content/levels.ts';
import {freshProgress,loadProgress, type Progress} from '../src/platform/store.ts';
import {createGame} from '../src/core/game.ts';
import {legalPairs} from '../src/core/board.ts';
import {threadColor} from '../src/render/game-table.ts';
import {winMoment,welcomeMoment} from '../src/render/share.ts';

function fixture(progress=freshProgress(),video?:Host['rewardedVideo'],wallTime=1770000000000){
  let raw=JSON.stringify(progress),deny=false;
  const port={read:()=>raw,write:(value:string)=>{if(deny)throw Error('fixture');raw=value;}};
  const host={storage:port,wallTime:()=>wallTime,sound(){},rewardedVideo:video} as Host;
  return {app:createProduct({} as CanvasRenderingContext2D,host),port,setDenied:(value:boolean)=>{deny=value;}};
}
test('campaign advances via the start and next buttons, saves all 72 clears and opens the final room',()=>{
  const {app,port}=fixture();
  let clock=0;
  app.activate('start');app.advance(clock);
  for(const level of campaignLevels){
    assert.equal(app.state().run!.levelId,level.id);
    for(const stage of level.stages){
      for(const [a,b] of stage.witness){
        app.activate('tile-'+a);app.activate('tile-'+b);
      }
      clock+=800;app.advance(clock);
    }
    assert.equal(app.state().screen,'result');
    assert.equal(app.state().progress!.growth.cleared,level.number);
    assert.equal(app.state().gift,level.number===20);
    assert.deepEqual(app.state().progress!.owned,level.number<20?[0]:[0,1]);
    app.activate('next');
    assert.equal(app.state().progress!.companion,level.number<20?0:1);
  }
  assert.equal(app.state().screen,'room');
  const loaded=loadProgress(port);assert.ok(loaded.ok);assert.equal(Object.keys(loaded.progress.records).length,72);
  assert.equal(loaded.progress.growth.tickets,7);
});

test('an early legacy companion stays owned and is not granted again at level 20',()=>{
  const saved=freshProgress();saved.growth.cleared=19;saved.owned=[0,1,4];saved.companion=4;
  const {app,port}=fixture(saved);
  app.activate('start');
  for(const [a,b] of getLevel('20')!.stages[0].witness){
    app.activate('tile-'+a);app.activate('tile-'+b);
  }
  const loaded=loadProgress(port);assert.ok(loaded.ok);
  assert.deepEqual(loaded.progress.owned,saved.owned);
  assert.equal(loaded.progress.companion,4);
  assert.equal(app.state().gift,false);
});

test('第 3 关点新窗帘就能留下回忆，第 4 关不再要求重做',()=>{
  const saved=freshProgress();saved.growth.cleared=2;
  const {app,port}=fixture(saved);
  app.activate('level:3');
  for(const [a,b] of getLevel('3')!.stages[0].witness){app.activate('tile-'+a);app.activate('tile-'+b);}
  assert.equal(app.state().progress!.memories?.[0]?.at?.[0],3);
  app.activate('result-prop');
  assert.equal(app.state().screen,'room');
  app.activate('room-curtain');app.activate('room-back');
  const loaded=loadProgress(port);assert.ok(loaded.ok);
  assert.equal(loaded.progress.memories?.[0]?.savedMask,1);
  app.activate('next');
  for(const [a,b] of getLevel('4')!.stages[0].witness){app.activate('tile-'+a);app.activate('tile-'+b);}
  assert.deepEqual(app.state().progress!.memories,loaded.progress.memories);
  app.activate('result-memory');assert.equal(app.state().screen,'result');
});
test('visiting a room from a replay result returns to that result and its next level',()=>{
  const saved=freshProgress();saved.growth.cleared=28;
  const {app}=fixture(saved);
  app.activate('level:3');
  for(const [a,b] of getLevel('3')!.stages[0].witness){app.activate('tile-'+a);app.activate('tile-'+b);}
  app.activate('curtain-room');app.activate('room-curtain');app.activate('room-back');
  assert.equal(app.state().screen,'result');
  assert.equal(app.state().run!.levelId,'3');
  app.activate('next');assert.equal(app.state().run!.levelId,'4');
});

test('after both campaigns a daily review starting at level 72 goes to its second recommendation and awards one ticket',()=>{
  const saved=freshProgress();saved.growth.cleared=72;saved.growth.journeyCleared=68;
  const {app,port}=fixture(saved,undefined,Date.parse('2026-12-20T12:00:00+08:00'));
  app.activate('levels');app.activate('trip-review');
  for(const id of ['72','35']){
    assert.equal(app.state().run!.levelId,id);
    assert.equal(app.state().run!.dailyReview,true);
    for(const [a,b] of getLevel(id)!.stages[0].witness){app.activate('tile-'+a);app.activate('tile-'+b);}
    assert.equal(app.state().screen,'result');
    app.activate('next');
  }
  assert.equal(app.state().screen,'home');
  const loaded=loadProgress(port);assert.ok(loaded.ok);
  assert.equal(loaded.progress.growth.tickets,1);
  assert.deepEqual(loaded.progress.growth.dailyLevels,[72,35]);
});
function expired():Progress{
  const p=freshProgress();p.growth.cleared=3;p.sequence=1;p.firstContinueUsed=true;
  p.active=createGame(getLevel('4')!,'ltc-1').snapshot();p.active.phase='timeout';p.active.remainingMs=0;
  return p;
}
const settled=()=>new Promise<void>(resolve=>setImmediate(resolve));
function drawnFixture(progress:Progress,video?:Host['rewardedVideo'],now=()=>0){
  let paintedThreads=0;
  const sounds:string[]=[],captions:string[]=[];
  let gradients=0;
  const noop=()=>{};
  const ctx=new Proxy({stroke(this:CanvasRenderingContext2D){if(this.strokeStyle===threadColor)paintedThreads++;},
    fillText:(s:string)=>captions.push(s),
    measureText:(s:string)=>({width:s.length*12}),
    createRadialGradient:()=>{gradients++;return {addColorStop:noop};},createLinearGradient:()=>({addColorStop:noop})}, {
    get:(target,key)=>Reflect.get(target,key)??noop,
  }) as unknown as CanvasRenderingContext2D;
  const host={storage:{read:()=>JSON.stringify(progress),write:noop},wallTime:now,rewardedVideo:video,sound:(name:string)=>sounds.push(name),
    art:{roomProps:{width:512,height:512},laterRoomProps:{width:800,height:640},heads:{width:512,height:256},materials:{width:1024,height:512},
      courtyard:{width:768,height:1152},windowRoom:{width:768,height:1152},courtyardOrange:{width:646,height:646},
      windowOrange:{width:490,height:490},courtyardCats:{width:1680,height:840},courtyardWordmark:{width:750,height:235},
      homeInk:{width:640,height:356},windowPair:{width:470,height:520}},
    makeSurface:()=>({image:{},ctx})} as unknown as Host;
  const app=createProduct(ctx,host);
  return {app,ctx,host,art:host.art,paintedThreads:()=>paintedThreads,sounds,captions,gradients:()=>gradients};
}

test('分享只取本局手连峰值和真实命中，营救不虚报主线进度',()=>{
  const level=getLevel('4')!,run=createGame(level,'ltc-1').snapshot();
  run.companionAtStart=3;
  run.rush={charge:0,steps:0,cap:1,rounds:1,until:0,total:2,assists:0};
  const share=()=>winMoment(run,level,7);
  assert.equal(share().cat,3);
  assert.doesNotMatch(share().title,/必杀|暴走|糯糯/);
  run.rush.assists=1;
  assert.match(share().title,/暴走/);
  run.finalPairs=1;
  assert.doesNotMatch(share().title,/必杀/);
  run.fullHit=true;
  assert.match(share().title,/阿狸.*必杀/);
  run.peakCombo=16;run.combo=1;
  assert.match(share().title,/16对/);assert.equal(share().highlight,'16 连击');
  const rescue=getLevel('rescue-1')!;
  const rescued=winMoment({...run,levelId:rescue.id},rescue,7);
  assert.match(rescued.title,/小猫得救/);assert.doesNotMatch(rescued.title,/关/);
  assert.equal(welcomeMoment(undefined,7),undefined);
  assert.match(welcomeMoment(6,7)!.title,/银豆/);
  assert.equal(welcomeMoment(7,8)!.cat,undefined);
  assert.match(welcomeMoment(undefined,8)!.title,/全家福/);
});

test('八只猫各说各的话，探头只在指定局出现，不把未拥有的猫或同一只猫放入画面',()=>{
  const level=getLevel('4')!,run=createGame(level,'ltc-5').snapshot();
  run.peakCombo=40;
  const voice=new Set<string>();
  for(const id of [0,1,2,3,4,5,6,7] as const){
    run.companionAtStart=id;
    const m=winMoment(run,level,0,{owned:[0,1,2,3,4,5,6,7]});
    assert.equal(m.cat,id);assert.notEqual(m.guest,id);
    assert.match(m.title,/40对/);voice.add(m.title.slice(m.title.indexOf('40对')+3));
  }
  assert.equal(voice.size,8);
  run.companionAtStart=0;
  assert.equal(winMoment(run,level,0,{owned:[0]}).guest,undefined);
  for(let i=1;i<=30;i++){
    run.runId='ltc-'+i;
    const m=winMoment(run,level,0,{owned:[0,5]});
    assert.equal(m.guest,i%5?undefined:5);
    assert.deepEqual(winMoment(run,level,0,{owned:[0,5]}),m);
  }
  const bell=getLevel('12')!;
  assert.equal(winMoment({...run,levelId:bell.id},bell,0).bell,true);
  for(const [i,cat] of [1,3,5,4,2,6].entries()){
    const level=getLevel('rescue-'+(i+1))!;
    const m=winMoment({...run,levelId:level.id},level,0,{comboRecord:true,owned:[0,5]});
    assert.equal(m.kitten,cat);assert.equal(m.guest,undefined);assert.equal(m.record,40);
  }
});

test('首局建立连击基准，旧档重开沿用上局峰值，平纪录不盖章，保存失败重试只结算一次',()=>{
  for(const best of [undefined,2,4,9]){
    const initial=freshProgress();initial.comboBest=best;
    const {app,host,captions}=drawnFixture(initial);
    const titles:string[]=[];let saved='';
    host.photo={label:'分享照片',send(_image,title){titles.push(title);}};
    host.storage.write=raw=>{saved=raw;};
    app.draw(0);app.activate('start');
    const moves=getLevel('1')!.stages[0].witness;
    for(const [i,pair] of moves.entries()){
      if(i===moves.length-1&&best===2)host.storage.write=raw=>{
        if(JSON.parse(raw).active.phase==='won')throw Error('模拟保存失败');saved=raw;
      };
      for(const tile of pair)app.activate('tile-'+tile);
    }
    if(best===2){
      assert.equal(app.state().screen,'save-error');app.activate('share');assert.equal(titles.length,0);
      host.storage.write=raw=>{saved=raw;};app.activate('retry-save');
    }
    app.draw(140);app.activate('share');
    assert.equal(app.state().progress!.comboBest,Math.max(best??0,4));
    assert.equal(captions.includes('新纪录'),best===2);
    assert.equal(titles[0].includes('新纪录'),best===2);
    const loaded=loadProgress({read:()=>saved,write(){}});
    assert.ok(loaded.ok);assert.equal(loaded.progress.records['1'].clears,1);
    if(best===undefined){
      delete loaded.progress.comboBest;
      const next=drawnFixture(loaded.progress).app;
      next.draw(0);next.activate('start');
      assert.equal(next.state().progress!.comboBest,4);
    }
  }
});

test('结算分享只在点按时生成，失败可重试，连点、返回均不重复结算',()=>{
  const {app,host,captions}=drawnFixture(freshProgress());
  const calls:string[]=[];
  app.draw(0);app.activate('start');
  for(const pair of getLevel('1')!.stages[0].witness)for(const i of pair)app.activate('tile-'+i);
  app.draw(100);
  assert.equal(app.state().screen,'result');
  assert.ok(!app.ui().controls.some(c=>c.id==='share'));
  host.photo={label:'分享照片',send(_image,title){calls.push(title);if(calls.length===1)throw Error('导出失败');}};
  app.draw(200);
  const saved=app.state().progress;
  assert.ok(app.ui().controls.some(c=>c.id==='share'));
  assert.equal(calls.length,0);
  app.activate('share');app.draw(250);
  assert.ok(captions.includes('图片导出失败，请重试'));
  app.activate('share');app.draw(300);app.activate('share');
  app.pause();app.resetClock();app.draw(1200);
  assert.equal(calls.length,2);assert.match(calls[1],/第1关/);
  assert.deepEqual(app.state().progress,saved);
  app.activate('next');app.draw(1400);app.activate('share');
  assert.equal(app.state().run?.levelId,'2');assert.equal(calls.length,2);
});

function bondedOrange(clears=25){
  const p=freshProgress();
  p.growth.cleared=clears;
  for(let n=1;n<=clears;n++)p.records[n]={clears:1,score:1800,stars:3,lastRunId:'ltc-'+n,orange:14};
  p.sequence=clears;
  return p;
}

test('末对后奖励立刻入账，星星按实得数落下，跳页、减动、静音不补播',()=>{
  for(const mode of ['normal','skip','still','mute','slow']){
    const p=freshProgress();p.sound=mode!=='mute';p.reducedMotion=mode==='still';
    const {app,sounds}=drawnFixture(p);
    app.draw(0);app.activate('start');
    for(const pair of getLevel('1')!.stages[0].witness)for(const i of pair)app.activate('tile-'+i);
    const earned=app.state().progress.records['1'];
    assert.equal(earned.orange,10);
    app.draw(1);assert.ok(app.ui().controls.some(c=>c.id==='next'&&!c.disabled));
    if(mode==='skip')app.activate('next');
    if(mode==='slow')app.draw(1000);
    else for(let ms=20;ms<1100;ms+=20)app.draw(ms);
    assert.equal(sounds.filter(x=>x==='star').length,mode==='normal'?earned.stars:0);
    assert.equal(sounds.filter(x=>x==='seal').length,mode==='normal'?1:0);
    if(mode==='mute')assert.deepEqual(sounds,[]);
    assert.deepEqual(app.state().progress.records['1'],earned);
  }
});

test('新档结算可以直接看成长，未解锁的动作不落盘，重打第一关不叠亲密度',()=>{
  const {app,port}=fixture();
  app.activate('start');
  function clear(){
    for(const [a,b] of getLevel('1')!.stages[0].witness){app.activate('tile-'+a);app.activate('tile-'+b);}
    assert.equal(app.state().screen,'result');
  }
  clear();
  const earned=app.state().progress.records['1'].orange!;
  assert.ok(earned>=10&&earned<20);
  const saved=port.read();
  app.activate('orange');
  for(const id of ['orange-bell','orange-peel','orange-relay','orange-room','high-five'])app.activate(id);
  assert.equal(app.state().screen,'orange');assert.equal(port.read(),saved);
  app.activate('orange-back');assert.equal(app.state().screen,'result');
  app.activate('levels');app.activate('level:1');clear();
  assert.equal(app.state().progress.records['1'].orange,earned);
  assert.equal(app.state().progress.records['1'].clears,2);
});

test('图鉴里请小橘到窗台不会顶掉当前陪伴猫，金爪印写入失败可重试，铃铛和偏好随存档恢复',()=>{
  const p=bondedOrange();p.owned=[0,1];p.companion=1;
  const {app,port,setDenied}=fixture(p);
  app.activate('cats');app.activate('orange');app.activate('orange-bell');
  app.activate('orange-peel');assert.equal(app.state().progress.orangeWay,'peel');
  app.activate('orange-peel');assert.equal(app.state().progress.orangeWay,undefined);
  app.activate('orange-relay');app.activate('orange-room');app.advance(0);
  app.advance(6000);app.activate('high-five');assert.equal(app.state().progress.pawPrint,undefined);
  app.activate('pet');setDenied(true);app.activate('high-five');
  assert.equal(app.state().screen,'save-error');assert.equal(app.state().progress.pawPrint,undefined);
  setDenied(false);app.activate('retry-save');assert.equal(app.state().screen,'room');
  app.activate('room-back');app.activate('orange-back');assert.equal(app.state().screen,'cats');
  const loaded=loadProgress(port);assert.ok(loaded.ok);
  assert.equal(loaded.progress.companion,1);assert.equal(loaded.progress.pawPrint,true);
  assert.equal(loaded.progress.hideBell,true);assert.equal(loaded.progress.orangeWay,'relay');
});

test('成长页在短屏、长屏和桌面均能佩戴项圈、切换习惯及碰爪，各按钮互不遮挡',()=>{
  for(const [w,h,top,bottom] of [[320,480,12,12],[320,568,52,28],[390,844,44,28],[1440,900,0,0]]){
    const p=bondedOrange();p.reducedMotion=true;
    const {app,captions}=drawnFixture(p);
    app.resize(w,h,top,bottom);app.activate('orange');app.draw(0);
    const controls=app.ui().controls;
    assert.equal(controls.length,6);
    assert.ok(captions.some(s=>s.includes('千爪乱舞')));
    for(const [i,c] of controls.entries()){
      assert.ok(!c.disabled&&c.h>=44&&c.x>=0&&c.y>=top&&c.x+c.w<=w&&c.y+c.h<=h-bottom,c.id);
      for(const b of controls.slice(0,i))assert.ok(c.x>=b.x+b.w||c.x+c.w<=b.x||c.y>=b.y+b.h||c.y+c.h<=b.y);
    }
    app.activate('orange-room');app.draw(20);
    assert.ok(app.ui().controls.some(c=>c.id==='high-five'));
    app.activate('high-five');app.draw(60);
    assert.ok(!app.ui().controls.some(c=>c.id==='high-five'));
    assert.equal(app.state().progress.pawPrint,true);
  }
});

test('短屏保留六个独立的爪印兑换热区，视频寻访、用券和返回不会挤在一起',()=>{
  for(const [h,top,bottom] of [[480,12,12],[568,52,28],[560,32,20],[680,32,20]]){
    for(const video of [undefined,async()=>'unavailable' as const]){
      const p=freshProgress();
      p.growth.cleared=72;p.growth.journeyCleared=68;p.growth.paws=3;p.growth.tickets=1;
      p.owned=[0,1];
      const {app}=drawnFixture(p,video);
      app.resize(320,h,top,bottom);app.activate('cats');app.activate('recruit');app.draw(0);
      const controls=app.ui().controls.filter(c=>!c.disabled);
      assert.equal(controls.filter(c=>c.id.startsWith('redeem:')).length,6);
      assert.equal(controls.length,video?9:8);
      for(const [i,c] of controls.entries()){
        assert.ok(c.h>=44&&c.w>=44&&c.y>=top&&c.y+c.h<=h-bottom,c.id);
        for(const d of controls.slice(i+1))assert.ok(c.x+c.w<=d.x||d.x+d.w<=c.x||c.y+c.h<=d.y+.001||d.y+d.h<=c.y+.001,c.id+'/'+d.id);
      }
      const last=controls.find(c=>c.id==='redeem:7')!;
      app.pointerDown(1,last.x+8,last.y+43);app.pointerUp(1,last.x+8,last.y+43,8);app.draw(16);
      assert.deepEqual(app.state().progress!.owned,[0,1,7]);
      assert.equal(app.state().progress!.growth.tickets,1);
    }
  }
});

test('一次寻访扣一张券，下一帧前的第二次落指和键盘激活不能再扣券',()=>{
  const p=freshProgress();
  p.growth.cleared=72;p.growth.journeyCleared=8;p.growth.tickets=5;
  p.owned=[0,1];
  const {app}=drawnFixture(p);
  app.activate('cats');app.activate('recruit');app.draw(0);
  const c=app.ui().controls.find(c=>c.id==='use-ticket')!;
  const x=c.x+c.w/2,y=c.y+c.h/2;
  app.pointerDown(1,x,y);app.pointerUp(1,x,y,10);
  const got=app.state().progress!;
  assert.equal(got.growth.tickets,4);
  assert.equal(got.owned.length,3);
  app.pointerDown(2,x,y);app.pointerUp(2,x,y,13);
  app.activateControl('use-ticket',14);
  assert.deepEqual(app.state().progress,got);
  app.draw(16);
  assert.ok(app.ui().controls.some(c=>c.id==='greet'));
  assert.equal(app.ui().controls.some(c=>c.id==='use-ticket'),false);
});

test('用券后跨帧连点不会再扣券或跳过新猫初见，稍后可以主动继续',t=>{
  t.mock.method(Math,'random',()=>0);
  for(const duplicate of [false,true]){
    const p=freshProgress();
    p.growth.cleared=72;p.growth.tickets=5;p.owned=duplicate?[0,1,2]:[0,1];
    const {app}=drawnFixture(p);
    app.resize(320,480);app.activate('cats');app.activate('recruit');app.draw(0);
    const c=app.ui().controls.find(c=>c.id==='use-ticket')!;
    const x=c.x+c.w/2,y=c.y+c.h/2;
    app.pointerDown(1,x,y);app.pointerUp(1,x,y,10);app.draw(150);
    const one=app.state().progress!;
    const next=duplicate?'use-ticket':'greet';
    assert.equal(one.growth.tickets,4);assert.equal(one.growth.paws,Number(duplicate));
    assert.match(app.ui().feedback!,/墨墨/);
    app.pointerDown(2,x,y);app.pointerUp(2,x,y,170);
    app.activateControl(next,190);app.draw(210);
    assert.equal(app.state().screen,'recruit');assert.deepEqual(app.state().progress,one);
    app.draw(480);app.activateControl(next,500);
    const after=app.state();
    assert.equal(after.screen,duplicate?'recruit':'room');
    assert.equal(after.progress!.growth.tickets,duplicate?3:4);
    assert.equal(after.progress!.growth.paws,duplicate?2:0);
    assert.equal(after.progress!.companion,duplicate?0:2);
  }
});

test('确认重开只换一次牌局，首帧内仍能连续点完一对，拿到提示后也能立刻接着点',()=>{
  const {app}=drawnFixture(freshProgress());
  app.activate('start');app.activate('pause');app.activate('restart');app.draw(0);
  let t=0;
  const tap=(id:string)=>{
    const c=app.ui().controls.find(c=>c.id===id)!;
    const x=c.x+c.w/2,y=c.y+c.h/2;
    app.pointerDown(1,x,y);app.pointerUp(1,x,y,t+=2);
  };
  tap('confirm-restart');tap('confirm-restart');
  assert.equal(app.state().run?.runId,'ltc-2');
  app.draw(t+=16);
  tap('hint');tap('tile-6');tap('tile-7');
  assert.equal(app.state().run?.matchCount,1);
  assert.equal(app.state().run?.hintsUsed[0],true);
});

test('旅行册按画框比例切换六幅构图，换猫和挂灯不串格，未解锁时不提前展示',()=>{
  const progress=freshProgress();
  progress.growth.cleared=72;progress.growth.journeyCleared=68;
  progress.owned=[0,1,2,3,4,5,6,7];
  const postcards={width:1080,height:720},landscapes={width:640,height:540};
  for(const [w,h,wide] of [[320,568,true],[375,667,true],[390,844,false],[440,900,false]] as const){
    const {app,ctx,art}=drawnFixture(progress);
    Object.assign(art,{postcards,landscapes});
    let page=0,prints=0;
    Object.assign(ctx,{drawImage(image:unknown,...a:number[]){
      if(image!==postcards&&image!==landscapes)return;
      assert.equal(image,wide?landscapes:postcards);
      const [x,y,sw,sh,,,dw,dh]=a,cols=wide?2:3,cw=wide?320:360,ch=wide?180:360;
      assert.equal(Math.floor(y/ch)*cols+Math.floor(x/cw),page);
      assert.ok(x%cw>0&&y%ch>0&&x%cw+sw<cw&&y%ch+sh<ch);
      assert.ok(Math.abs(sw/sh-dw/dh)<1e-6);
      prints++;
    }});
    app.resize(w,h);app.activate('cats');app.activate('album');
    for(;page<6;page++){
      app.activate('page:'+page);app.draw(page*100);
      app.activate('swap:0');app.activate('swap:1');app.activate('lantern');app.draw(page*100+50);
      assert.equal(new Set(app.state().progress!.photos![page]).size,2);
      assert.equal(app.state().progress!.lantern,page%2===0);
      assert.equal(prints,2*(page+1));
    }
  }
  const early=freshProgress();early.growth.cleared=12;
  const {app,ctx,art}=drawnFixture(early);
  Object.assign(art,{postcards,landscapes});
  let prints=0;
  Object.assign(ctx,{drawImage(image:unknown){if(image===postcards||image===landscapes)prints++;}});
  app.activate('cats');app.activate('album');app.activate('page:5');app.draw(0);
  assert.equal(prints,0);
  app.activate('page:0');app.draw(50);
  assert.equal(prints,1);
});

test('旅行册切到方窗再回到竖屏，合影与灯笼始终可画、可点',()=>{
  const progress=freshProgress();
  progress.growth.cleared=72;progress.growth.journeyCleared=68;progress.owned=[0,1,2];
  const {app,ctx}=drawnFixture(progress);
  Object.assign(ctx,{ellipse(_x:number,_y:number,rx:number,ry:number){
    assert.ok(rx>=0&&ry>=0,'猫影半径无效 '+rx+' / '+ry);
  }});
  app.activate('cats');app.activate('album');
  let ms=0;
  for(const [w,h] of [[390,844],[320,320],[440,320],[440,430],[320,568]]){
    app.resize(w,h);app.draw(++ms);
    const buttons=app.ui().controls;
    const left=buttons.find(c=>c.id==='swap:0')!;
    assert.ok((left.w*2-20)/(left.h-47)<=2.21);
    assert.equal(left.x+left.w,w/2);
    for(const r of buttons){
      assert.ok(r.x>=0&&r.y>=0&&r.x+r.w<=w+1&&r.y+r.h<=h+1,r.id);
      assert.ok(r.w>=44&&r.h>=44,r.id);
    }
    for(const id of ['swap:0','lantern']){
      const c=buttons.find(v=>v.id===id)!,x=c.x+c.w/2,y=c.y+c.h/2;
      const before=app.state().progress!;
      app.pointerDown(1,x,y);app.pointerUp(1,x,y,++ms);app.draw(++ms);
      const after=app.state().progress!;
      if(id==='lantern')assert.equal(after.lantern,!before.lantern);
      else assert.notDeepEqual(after.photos,before.photos);
    }
  }
});

test('第一章结算显示真实连击，只在还没拿到下一件摆件时预告',()=>{
  for(const [n,prop] of [[5,'小花盆'],[11,'风铃']] as const)for(const replay of [false,true]){
    const p=freshProgress();p.growth.cleared=replay?n+1:n-1;
    const mask=n===5?1:3;
    p.memories={0:{readyMask:mask,savedMask:mask,at:{0:3}}};
    p.records['3']={stars:3,score:3200,clears:1,lastRunId:'ltc-1'};
    if(n===11)p.records['9']={stars:3,score:5000,clears:1,lastRunId:'ltc-2'};
    const {app,captions}=drawnFixture(p);
    app.activate('level:'+n);
    for(const [a,b] of getLevel(String(n))!.stages[0].witness){
      app.activate('tile-'+a);app.activate('tile-'+b);
    }
    app.draw(1800);
    const run=app.state().run!;
    assert.equal(captions.some(s=>s.includes(prop)),!replay,n+' '+captions.join('/'));
    assert.ok(captions.some(s=>s.includes('最高 '+run.peakCombo+' 连')));
    assert.ok(captions.includes(n===11?'两只猫都醒啦':'一口气连了 '+run.peakCombo+' 对'));
  }
});

test('第 117 关结算能回到本关补章，重玩不预告已开放或已到家的银豆',()=>{
  const level=getLevel('journey-45')!;
  const game=createGame(level,'ltc-1');
  for(let i=1;i<level.stages[0].witness.length;i++){
    const [{a,b}]=legalPairs(game.state.board);
    game.select(a);game.select(b);
    if(game.state.phase==='reshuffling')game.advance(800);
  }
  assert.equal(game.state.edges,3);
  const [{a,b}]=legalPairs(game.state.board);
  for(const mode of ['first','owned','replay','earned']){
    const p=freshProgress();p.sequence=1;p.active=game.snapshot();
    p.growth.cleared=72;p.growth.journeyCleared=mode==='replay'||mode==='earned'?58:44;
    p.owned=mode==='owned'?[0,1,2,3,4,5,6]:[0,1,2,3,4,5];
    if(mode==='earned')p.records[level.id]={stars:3,score:120000,clears:1,paw:true,lastRunId:'ltc-0'};
    const {app,captions}=drawnFixture(p);
    app.activate('start');app.activate('tile-'+a);app.activate('tile-'+b);app.draw(750);
    assert.equal(app.state().screen,'result');
    for(const text of [captions.join(' '),app.ui().feedback??'']){
      assert.equal(text.includes('可以寻访银豆'),mode==='first',mode+' '+text);
      assert.equal(text.includes('外圈连线 3/4'),mode!=='earned',mode+' '+text);
    }
    const records=app.state().progress!.records;
    app.activate('album');app.draw(900);
    assert.ok(app.ui().controls.find(c=>c.id==='album-goal')?.label.includes(mode==='earned'?'35':'117'));
    app.activate('album-goal');
    assert.equal(app.state().run!.levelId,mode==='earned'?'35':level.id);
    assert.equal(app.state().run!.matchCount,0);
    assert.deepEqual(app.state().progress!.records,records);
  }
});

test('重玩不把已有的台灯和月色说成新奖励，参观屋顶后能再进第 73 关',()=>{
  for(const [id,notice] of [['23','给书桌添一盏灯'],['72','再访篇开启'],['journey-4','再过 2 关，解锁']] as const){
    const p=freshProgress();p.growth.cleared=72;p.growth.journeyCleared=12;
    const {app,captions}=drawnFixture(p);
    app.activate('level:'+id);
    for(const [a,b] of getLevel(id)!.stages[0].witness){
      app.activate('tile-'+a);app.activate('tile-'+b);
    }
    app.draw(500);assert.equal(app.state().screen,'result');
    assert.ok(!captions.some(t=>t.includes(notice))&&!app.ui().feedback?.includes(notice));
    if(id==='72'){
      app.activate('next');app.activate('room-back');app.draw(600);
      assert.equal(app.ui().controls.find(c=>c.id==='next')?.label,'去第 73 关');
      app.activate('next');
      assert.equal(app.state().run!.levelId,'journey-1');
      assert.equal(app.state().progress!.growth.journeyCleared,12);
    }
  }
});

test('各章结算里的摆件与陪伴猫能分开点，长屏窗帘也不盖住猫脸',()=>{
  for(const n of [3,6,9,11,12,18,24,27,35,48,50,60,67,72]){
    const p=freshProgress();p.growth.cleared=n-1;
    const {app}=drawnFixture(p);
    app.activate('level:'+n);
    for(const [a,b] of getLevel(String(n))!.stages[0].witness){
      app.activate('tile-'+a);app.activate('tile-'+b);
    }
    for(const [w,h] of [[320,568],[360,740],[390,844],[1440,900]]){
      app.resize(w,h);app.draw(1800);
      const buttons=app.ui().controls;
      const pet=buttons.find(c=>c.id==='pet-winner')!,prop=buttons.find(c=>c.id==='result-prop');
      assert.ok(prop&&pet&&pet.x+pet.w<=prop.x&&prop.x+prop.w<=w&&prop.w>=44,'第 '+n+' 关 '+w);
    }
    const c=app.ui().controls.find(v=>v.id==='result-prop')!;
    const x=c.x+c.w/2,y=c.y+c.h/2;
    app.pointerDown(1,x,y);app.pointerUp(1,x,y,1810);
    assert.equal(app.state().screen,'room','第 '+n+' 关');
  }
});

test('八猫结算第一帧可继续，摸猫会重演动作且不改分、不重发奖励',()=>{
  const actions={width:768,height:384};
  for(const id of [0,1,2,3,4,5,6,7] as const){
    const {app,art,ctx,sounds}=drawnFixture({...freshProgress(),owned:[0,1,2,3,4,5,6,7],companion:id});
    Object.assign(art,{actions});
    let sheetCell=-1;
    Object.assign(ctx,{drawImage(img:unknown,x:number,y:number){if(img===actions)sheetCell=(y*4+x)/192;}});
    app.resize(320,568);app.draw(0);app.activate('start');
    for(const [a,b] of getLevel('1')!.stages[0].witness){app.activate('tile-'+a);app.activate('tile-'+b);}
    app.draw(1);assert.equal(app.state().screen,'result');
    assert.ok(app.ui().controls.some(b=>b.id==='next'&&!b.disabled));assert.equal(sheetCell,id);
    const earned=app.state().progress;
    app.draw(2100);sheetCell=-1;
    const cat=app.ui().controls.find(c=>c.id==='pet-winner')!,x=cat.x+cat.w/2,y=cat.y+cat.h/2;
    app.pointerDown(1,x,y);app.pointerUp(1,x,y,2101);app.draw(2200);
    assert.equal(sheetCell,id);
    assert.deepEqual(app.state().progress,earned);
    assert.equal(sounds.filter(s=>s==='win').length,1);
    app.activate('next');assert.equal(app.state().run?.levelId,'2');
  }
});

test('藤架捉迷藏时叶片在猫前面，探头不会突然翻面，闻薄荷时藤架回到猫后面',()=>{
  for(const cat of [0,1,2,3,4,5,6,7] as const){
    const p=freshProgress();p.growth.cleared=48;p.owned=[0,1,2,3,4,5,6,7];p.companion=cat;
    const {app,art,ctx}=drawnFixture(p);
    const layers:string[]=[],stack:number[]=[];
    let facing=1;
    ctx.save=()=>{stack.push(facing);};
    ctx.restore=()=>{facing=stack.pop()!;};
    ctx.scale=x=>{facing*=Math.sign(x);};
    ctx.drawImage=(image,sx,sy,...args:number[])=>{
      if(image===art.laterRoomProps&&sx===600&&sy===256&&args[4]>100)layers.push('藤架');
      if(image===(cat===0?art.windowOrange:art.courtyardCats))layers.push(facing===1?'原向':'翻转');
    };
    app.activate('room');app.draw(0);
    app.activate('room-trellis');
    for(const at of [555,1040,1065,1090]){
      layers.length=0;app.draw(at);
      assert.deepEqual(layers,[cat===4?'原向':'翻转','藤架'],cat+' / '+at);
    }
    app.activate('room-mint');layers.length=0;app.draw(1660);
    assert.equal(layers[0],'藤架');
  }
});

test('六只寻访猫初见即能进屋，再点猫不重复消耗爪印和券',()=>{
  for(const id of [2,3,4,5,6,7] as const){
    const progress=freshProgress();progress.owned=[0,1];
    Object.assign(progress.growth,{cleared:72,journeyCleared:68,paws:3,tickets:1});
    const {app,art}=drawnFixture(progress);Object.assign(art,{actions:{width:768,height:384}});
    app.draw(0);app.activate('cats');app.activate('recruit');app.activate('redeem:'+id);app.draw(10);
    const saved=app.state().progress!;
    assert.equal(saved.growth.paws,0);assert.equal(saved.growth.tickets,1);
    assert.ok(app.ui().controls.some(c=>c.id==='greet'&&!c.disabled));
    app.activate('pet-arrival');app.draw(600);app.activate('pet-arrival');app.draw(680);
    assert.deepEqual(app.state().progress,saved);
    app.activate('greet');assert.equal(app.state().screen,'room');assert.equal(app.state().progress?.companion,id);
  }
});

test('首页耳动、甩尾与哈欠保持触区不动，摸猫立刻接管，减动时只画静态立绘',()=>{
  for(const reducedMotion of [false,true]){
    const {app,art,ctx}=drawnFixture({...freshProgress(),reducedMotion});
    const actions={width:768,height:384};
    Object.assign(art,{actions});
    let layers=0,poses=0;
    Object.assign(ctx,{drawImage(image:unknown){
      if(image===art.courtyardOrange)layers++;
      if(image===actions)poses++;
    }});
    app.draw(0);
    const controls=structuredClone(app.ui().controls);
    for(const ms of [845,1250,5130]){
      layers=0;app.draw(ms);
      assert.deepEqual(app.ui().controls,controls);
      assert.equal(poses,0);
      if(reducedMotion)assert.equal(layers,1);else assert.ok(layers>1);
    }
    const pet=controls.find(c=>c.id==='pet')!,x=pet.x+pet.w/2,y=pet.y+pet.h/2;
    app.pointerDown(1,x,y);app.pointerUp(1,x,y,5131);
    layers=0;app.draw(5211);
    assert.equal(poses,1);assert.equal(layers,0);
    app.draw(7000);assert.equal(layers,1);
  }
});

test('首页只在眨眼期间画眼睑，开启减少动态时不绘制',()=>{
  for(const reducedMotion of [false,true]){
    const {app,gradients}=drawnFixture({...freshProgress(),reducedMotion});
    app.draw(0);
    const sample=(ms:number)=>{const n=gradients();app.draw(ms);return gradients()-n;};
    const open=sample(1100),closed=sample(1780);
    assert.equal(sample(2180),open);
    if(reducedMotion)assert.equal(closed,open);else assert.ok(closed>open);
  }
});

test('第 11 关叫醒反馈退场后只保留进度，倒数从最后五对开始',()=>{
  const progress=freshProgress();progress.growth.cleared=10;
  const {app,captions}=drawnFixture(progress);
  app.resize(360,740);app.activate('start');app.draw(0);
  for(const [a,b] of [[54,57],[27,56],[30,58],[15,34]]){
    app.activate('tile-'+a);app.activate('tile-'+b);
  }
  app.draw(100);
  assert.ok(captions.includes('两只猫都醒啦，继续清盘'));
  captions.length=0;app.draw(1600);
  assert.ok(captions.includes('叫醒 2 / 2'));
  assert.ok(!captions.some(s=>s.includes('继续清盘')));
  const replay=drawnFixture(progress);
  replay.app.resize(360,740);replay.app.activate('start');replay.app.draw(0);
  const moves=getLevel('11')!.stages[0].witness;
  for(const [i,[a,b]] of moves.slice(0,-1).entries()){
    replay.app.activate('tile-'+a);replay.app.activate('tile-'+b);
    const now=replay.app.state().run!;
    const next=Math.max(now.elapsedMs+150,now.rush?.until??0);
    replay.captions.length=0;replay.app.draw(next);
    const left=replay.app.state().run!.board.cells.filter(v=>v!==null).length;
    assert.equal(left,(moves.length-i-1)*2);
    assert.equal(replay.captions.includes('最后几对'),left<=10,replay.captions.join('/'));
  }
});

test('首页原画还没到时只画一对同款猫片，原画到达后原位就能开局',()=>{
  for(const [w,h,id] of [[320,480,0],[390,844,6],[440,900,7]] as const){
    const progress=freshProgress();
    if(id){progress.growth.cleared=72;progress.growth.journeyCleared=68;progress.owned=[0,1,2,3,4,5,6,7];progress.companion=id;}
    const {app,ctx,art}=drawnFixture(progress);
    const portrait=id?art.courtyardCats:art.courtyardOrange;
    delete art.courtyardOrange;delete art.courtyardCats;delete art.windowOrange;
    const faces:number[][]=[];
    let painted=0;
    Object.assign(ctx,{drawImage(image:unknown,...args:number[]){
      if(image===art.heads)faces.push(args);
      if(image===portrait)painted++;
    }});
    app.resize(w,h);app.draw(0);
    const start=app.ui().controls.find(c=>c.id==='start')!;
    assert.equal(faces.length,2);
    for(const [x,y,,,,,width] of faces){
      assert.equal(x,128*(id%4));assert.equal(y,128*Math.floor(id/4));
      assert.ok(width<w*.34);
    }
    app.pointerDown(7,start.x+20,start.y+20);
    if(id)art.courtyardCats=portrait;else art.courtyardOrange=portrait;
    app.draw(50);
    assert.ok(painted);
    assert.deepEqual(app.ui().controls.find(c=>c.id==='start'),start);
    app.pointerUp(7,start.x+20,start.y+20,80);app.draw(100);
    assert.equal(app.state().screen,'game');
  }
});

test('第 4 关绿角最后两秒提醒，跨过时限仍保留选中并照常消牌',()=>{
  for(const [w,h,reducedMotion] of [[320,480,true],[390,844,false]] as const){
    for(const at of [5000,5087,5750,5751]){
      const p=freshProgress();p.growth.cleared=3;p.reducedMotion=reducedMotion;
      const {app,captions}=drawnFixture(p);
      const draw=(t:number)=>{captions.length=0;app.draw(t);};
      app.resize(w,h);app.activate('start');draw(0);
      app.activate('tile-28');app.activate('tile-29');
      draw(2999);assert.ok(!captions.includes('绿角 2 秒'));
      draw(3000);assert.ok(captions.includes('绿角 2 秒'));
      assert.match(app.ui().feedback!,/下一对带上绿角牌/);
      assert.ok(!captions.some(t=>t.includes('限时 5 秒')));
      draw(4550);app.activate('tile-15');draw(4580);
      assert.ok(captions.includes('绿角 1 秒'));
      draw(at);assert.equal(app.state().run?.selected,15);
      assert.equal(captions.includes('快连同款'),at>5000&&at<=5750);
      app.activate('tile-14');draw(at+120);
      const r=app.state().run!;
      assert.deepEqual([r.matchCount,r.score,r.relayPoints??0],at===5000?[2,400,100]:at<=5750?[2,300,100]:[2,200,0]);
      assert.equal(captions.includes('接力时间到，继续配对'),at>5750);
      assert.ok(!captions.includes('绿角 1 秒'));
      draw(at+1000);assert.doesNotMatch(app.ui().feedback??'',/接力时间到/);
    }
  }
});

test('第 4 关连续大揭牌也能看到绿角玩法，接上后不重复教学',()=>{
  for(const reducedMotion of [false,true]){
    const p=freshProgress();p.growth.cleared=3;p.reducedMotion=reducedMotion;
    const {app}=drawnFixture(p);
    app.resize(320,480);app.activate('start');app.draw(0);
    const hand=(a:number,b:number)=>{app.activate('tile-'+a);app.activate('tile-'+b);};
    hand(28,29);app.draw(150);assert.match(app.ui().feedback!,/揭开 6 张/);
    app.draw(910);assert.match(app.ui().feedback!,/绿角牌限时 5 秒，接上加 100 分/);
    const run=app.state().run!,pairs=legalPairs(run.board);
    // 7 has no route yet. A green corner marks a new face, not a promised match.
    for(const id of [7,14]){
      assert.ok(run.relay?.tiles.includes(id));
      assert.equal(pairs.some(p=>p.a===id||p.b===id),id===14);
      app.activate('tile-'+id);
      assert.match(app.ui().feedback!,/找能连的绿角牌，接力 \+100/);
      app.activate('tile-'+id);
    }
    hand(30,31);app.draw(1060);assert.match(app.ui().feedback!,/揭开 8 张/);
    hand(18,26);app.draw(2050);assert.equal(app.state().run!.relayPoints,100);
    assert.doesNotMatch(app.ui().feedback??'',/绿角牌限时/);
  }
});

test('首次在第 4 关带小橘回来，回忆邀请和接力明细各占一行',()=>{
  const p=freshProgress();p.growth.cleared=3;
  const {app,ctx}=drawnFixture(p);
  app.resize(390,844);app.activate('start');app.draw(0);
  const steps=[[28,29],[30,31],[18,26]];
  while(app.state().screen==='game'){
    const run=app.state().run!;
    assert.equal(run.phase,'playing');
    const next=legalPairs(run.board)[0];
    const [a,b]=steps.shift()??[next.a,next.b];
    app.activate('tile-'+a);app.activate('tile-'+b);
    assert.ok(app.state().run!.matchCount>run.matchCount);
  }
  const rows=new Map<string,number>();
  ctx.fillText=(value,x,y)=>{rows.set(value,y);};
  app.draw(1500);
  const y=[...rows].find(([s])=>s.includes('含翻牌接力'))?.[1];
  const y2=[...rows].find(([s])=>s.includes('和小橘回猫屋'))?.[1];
  assert.ok(y!==undefined&&y2!==undefined&&y2-y>=18,JSON.stringify([...rows]));
  assert.match(app.ui().feedback!,/含翻牌接力 100 分/);
});

test('短屏五连和接力分并存，关掉声音和动态仍能看清分数',()=>{
  for(const quiet of [false,true]){
    const p=freshProgress();p.growth.cleared=72;p.growth.journeyCleared=50;
    p.reducedMotion=quiet;p.sound=!quiet;
    const {app,captions,sounds}=drawnFixture(p);
    app.resize(320,480);app.activate('level:journey-51');app.draw(0);
    for(const [i,[a,b]] of [[50,62],[4,77],[49,76],[46,3],[5,83]].entries()){
      app.activate('tile-'+a);app.activate('tile-'+b);
      captions.length=0;app.draw((i+1)*640);
    }
    for(const label of ['5连','接力 +300'])assert.ok(captions.includes(label),captions.join('/'));
    assert.equal(sounds.includes('relay'),!quiet);
    captions.length=0;app.draw(8400);
    assert.ok(!captions.some(t=>t==='5连'||t.includes('接力 +')));
  }
});

test('第 6 关接力成功恰好重排，收起旧牌角，保留已到手的加分反馈',()=>{
  const p=freshProgress();p.growth.cleared=5;p.sequence=1;
  const s=p.active=createGame(getLevel('6')!,'ltc-1').snapshot();
  const left=[7,11,19,21,22,23,26,27,28,29,30,31,34,37];
  s.board.cells=s.board.cells.map((cat,i)=>left.includes(i)?cat:null);
  s.matchCount=13;s.score=9500;
  const {app,captions}=drawnFixture(p);
  app.resize(390,844);app.activate('start');app.draw(0);
  app.activate('tile-34');app.activate('tile-37');app.draw(300);
  assert.ok(app.state().run!.relay?.tiles.includes(27));
  app.activate('tile-23');app.activate('tile-27');
  const now=app.state().run!;
  assert.equal(now.phase,'reshuffling');assert.equal(now.relayPoints,100);assert.equal(now.relay,undefined);
  captions.length=0;app.draw(1020);
  assert.ok(captions.some(t=>/接力\s*\+100/.test(t)),captions.join('/'));
});

test('第 25 关暴走结束断连只交接一次，重排后同款清除收尾不冒领三连章',()=>{
  const p=freshProgress();p.growth.cleared=24;p.sequence=1;
  const s=p.active=createGame(getLevel('25')!,'ltc-1').snapshot();
  // 花花第二轮结束时的 7 对残局，手动再消 3 对将触发重排。
  const left=[0,8,10,14,22,23,27,29,35,39,48,51,56,57];
  s.board.cells=s.board.cells.map((cat,i)=>left.includes(i)?cat:null);
  s.matchCount=26;s.score=19600;s.relayPoints=500;s.elapsedMs=58460;s.remainingMs=199815;
  s.rush={charge:0,until:56602,cap:56602,steps:1,assists:2,total:5,need:2,rounds:2};
  const {app,captions}=drawnFixture(p);
  app.resize(390,844);app.activate('start');app.draw(0);
  assert.equal(captions.filter(t=>t==='交给你啦').length,1,captions.join('/'));
  assert.ok(captions.includes('已帮消 5 对'));
  const hand=(a:number,b:number)=>{app.activate('tile-'+a);app.activate('tile-'+b);};
  hand(51,56);hand(0,35);hand(10,22);
  assert.equal(app.state().run!.phase,'reshuffling');
  app.draw(720);hand(48,57);hand(29,39);hand(8,14);
  assert.deepEqual(app.state().run!.tail,[6,7]);
  app.activate('tool-cat-clear');app.activate('tile-23');app.activate('tool-confirm');
  captions.length=0;app.draw(2100);
  assert.equal(app.state().screen,'result');
  assert.equal(app.state().run!.score,21900);
  assert.equal(app.state().run!.tail,undefined);
  assert.ok(captions.includes('含翻牌接力 600 分'));
  assert.ok(!captions.some(t=>t==='三连收尾'||t==='一连到底'));
});

test('收尾先集齐三张猫片再盖章，落章前下一关按钮已可用',()=>{
  for(const reducedMotion of [false,true]){
    const p=freshProgress();p.growth.cleared=3;p.reducedMotion=reducedMotion;
    const {app,captions}=drawnFixture(p);
    app.resize(390,844);app.activate('start');app.draw(0);
    const {witness}=getLevel('4')!.stages[0];
    let now=0;
    for(const [i,[a,b]] of witness.entries()){
      app.activate('tile-'+a);app.activate('tile-'+b);captions.length=0;
      app.draw(now+=60);
      const left=witness.length-i-1;
      if(left===3||left===2)assert.ok(captions.includes('连消盖章'),captions.join('/'));
      if(left===1)assert.ok(captions.includes('最后一对'));
    }
    assert.equal(app.state().run?.tail?.length,3);
    assert.ok(app.ui().controls.some(c=>c.id==='next'&&!c.disabled));
    assert.equal(captions.includes('一连到底'),reducedMotion);
    captions.length=0;app.draw(now+600);
    assert.ok(captions.includes('一连到底'));
  }
});

test('muted reduced-motion matches keep the line and count without glow, delayed input or duplicate rewards',()=>{
  const progress=freshProgress();progress.growth.cleared=3;
  progress.reducedMotion=true;progress.sound=false;
  const {app,sounds,captions,paintedThreads,gradients}=drawnFixture(progress);
  app.activate('start');app.draw(0);
  const {witness}=getLevel('4')!.stages[0];
  const before=gradients();
  for(const [i,[a,b]] of witness.entries()){
    app.activate('tile-'+a);app.activate('tile-'+b);
    app.draw(60*(i+1));
    if(!i){assert.ok(paintedThreads());assert.ok(captions.includes('揭开 6 张猫片'));}
    if(i===5){assert.ok(captions.includes('6 连击'));assert.equal(gradients(),before);}
  }
  assert.equal(app.state().screen,'result');assert.deepEqual(sounds,[]);
  assert.ok(app.ui().controls.some(c=>c.id==='next'&&!c.disabled));
  app.activate('next');app.draw(1000);
  assert.equal(app.state().run?.levelId,'5');
  assert.equal(app.state().progress?.records['4'].clears,1);
});

test('纸花只在最后一折联动当前陪伴猫，减动和暂停恢复都不会重演或重奖',()=>{
  for(const reducedMotion of [false,true]){
    const p=freshProgress();p.growth.cleared=13;p.reducedMotion=reducedMotion;
    p.owned=[0,1,2,3];p.companion=3;
    const {app,art,ctx,captions}=drawnFixture(p);
    const actions={width:768,height:384};Object.assign(art,{actions});
    let frame=-1;
    Object.assign(ctx,{drawImage(img:unknown,x:number,y:number){if(img===actions)frame=(y*4+x)/192;}});
    app.resize(320,568);app.activate('start');app.draw(0);
    const link=(a:number,b:number)=>{app.activate('tile-'+a);app.activate('tile-'+b);};
    link(55,59);link(56,57);app.draw(80);
    assert.ok(!captions.some(t=>t.includes('纸花折好')));
    const button=()=>app.ui().controls.find(c=>c.id==='cats');
    const spot=button();
    frame=-1;link(6,45);app.draw(580);
    assert.equal(frame,reducedMotion?-1:3);
    assert.ok(captions.some(t=>t.includes('纸花折好')));
    assert.equal(app.state().run?.score,900);
    assert.deepEqual(button(),spot);
    app.activate('pause');app.activate('resume');
    frame=-1;captions.length=0;app.draw(700);
    assert.equal(frame,-1);assert.ok(!captions.some(t=>t.includes('纸花折好')));
    assert.equal(app.state().run?.score,900);
    assert.equal(app.state().run?.craft?.marks,7);
  }
});

test('短视窗满盘保留 44 像素热区，茶笺提示、炸弹瞄准和按钮都不压底排',()=>{
  const p=freshProgress();p.growth.cleared=72;p.growth.journeyCleared=67;
  const {app,ctx}=drawnFixture(p);
  const labels=new Map<string,number>();
  ctx.fillText=(s,_x,y)=>{labels.set(s,y);};
  app.activate('level:journey-68');
  for(const [h,top,bottom] of [[480,12,12],[495,12,12],[500,12,12],[520,12,12],[568,64,12],[568,48,8],[568,12,12]]){
    app.resize(320,h,top,bottom);
    for(const tool of [false,true]){
      if(tool)app.activate('tool-bomb');
      labels.clear();app.draw(0);
      const controls=app.ui().controls;
      const board=controls.filter(c=>c.id.startsWith('tile-'));
      assert.ok(board.length>0&&board.every(c=>c.w>=44&&c.h>=44));
      const a=Math.min(...board.map(c=>c.y)),b=Math.max(...board.map(c=>c.y+c.h));
      const note=labels.get(tool?'点选中心，优先拆开盖牌':'揭开笺印猫牌，配对后才收下');
      const button=controls.find(c=>c.id===(tool?'tool-cancel':'hint'))!;
      assert.ok(button.y>=b+10&&button.y+button.h<=h-bottom);
      const compressed=a===top+44;
      assert.ok(note!==undefined&&(compressed?note<=a-11&&note>=top+33:note<a-14&&note>=top+36||note>b+23&&note<=button.y-10));
      if(tool)app.activate('tool-cancel');
    }
  }
});

test('第 67 关星牌目标保留，暴走与必杀各报各的进度，第三连能看到来源',()=>{
  const p=freshProgress();p.growth.cleared=66;
  const {app,captions}=drawnFixture(p);
  app.resize(390,844);app.activate('start');app.draw(0);
  for(const s of ['暴走 0/14','必杀 0/6','三连蓄力'])assert.ok(captions.includes(s),captions.join('/'));
  for(const i of [46,86])app.activate('tile-'+i);
  const check=(ms:number,...labels:string[])=>{
    captions.length=0;app.draw(ms);
    for(const s of labels)assert.ok(captions.includes(s),captions.join('/'));
  };
  check(60,'必杀 拆星 +1','星牌 1 / 6');
  for(const i of [4,83,3,49])app.activate('tile-'+i);
  check(400,'星牌 1 / 6','暴走 3/14','必杀 3连 +1','3 连击');
  app.resize(320,480);
  check(500,'3连蓄力+1','星牌 1 / 6');
  check(1600,'必杀 3/6');
  app.resize(390,844);
  check(1800,'必杀 3/6','暴走 3/14');
});

test('第 100 关花花连扑时，花瓣和猫都避开棋盘上方或下方的连击提示',()=>{
  const p=freshProgress();p.growth.cleared=72;p.growth.journeyCleared=27;
  p.owned=[0,1];p.companion=1;
  const {app,ctx}=drawnFixture(p);
  app.resize(354,662);app.activate('level:journey-28');app.draw(0);
  for(const i of [74,76,75,79,83,86,80,87,81,82,78,85,84,88,77,89,60,63,57,68])app.activate('tile-'+i);
  app.draw(200);app.draw(610);
  assert.equal(app.state().run!.rush!.rounds,1);
  assert.equal(app.state().run!.rush!.primed,true);
  for(const [w,h] of [[354,662],[320,480],[390,844]]){
    app.resize(w,h);
    const bounds:{top:number;bottom:number}[]=[];
    let caption=NaN;
    ctx.rect=(x,y,width,height)=>{
      if(x===0&&width===w&&y>10&&height>230)bounds.push({top:y,bottom:y+height});
    };
    ctx.fillText=(s,x,y)=>{if(x===w/2&&s.endsWith('猫咪准备放花海回旋'))caption=y;};
    app.draw(885);
    const area=bounds.at(-1);
    assert.ok(area&&Number.isFinite(caption),w+'×'+h+' 应有暴走动作和连击提示');
    assert.ok(caption+7<=area.top||caption-7>=area.bottom,w+'×'+h+' 连扑应避开文字');
  }
});

test('短屏点到底排最后一个像素不打开图鉴，不消耗提示',()=>{
  for(const [w,n,tile] of [[320,140,40],[375,67,32]]){
    const p=freshProgress();p.growth.cleared=72;p.growth.journeyCleared=67;
    const {app}=drawnFixture(p);
    app.resize(w,480);
    app.activate('level:'+(n===140?'journey-68':'67'));app.draw(0);
    const c=app.ui().controls.find(c=>c.id==='tile-'+tile)!;
    assert.ok(!c.disabled&&c.h>=44);
    const x=c.x+c.w/2,y=c.y+c.h-1;
    app.pointerDown(1,x,y);app.pointerUp(1,x,y,32);app.draw(48);
    const {run,screen}=app.state();
    assert.equal(screen,'game');
    assert.equal(run!.selected,tile);
    assert.equal(run!.hintsUsed[0],false);
  }
});

test('第 10 关只剩左边盖牌时，画布和读屏都不再要求同时翻开两边',()=>{
  const p=freshProgress();p.growth.cleared=9;
  const {app,captions}=drawnFixture(p);
  app.resize(360,710);app.activate('start');app.draw(0);
  assert.match(app.ui().feedback!,/同时揭开左右/);
  for(const i of [42,51,43,13,31,54,50,52,49,53,41,55,45,47,28,35])app.activate('tile-'+i);
  captions.length=0;app.draw(2000);
  assert.equal(app.state().run!.craft?.marks,1);
  assert.ok(captions.includes('右边已揭完，接着清盘'));
  assert.equal(app.ui().feedback,'右边已揭完，接着清盘');
  app.activate('pause');app.activate('restart');app.activate('confirm-restart');app.draw(2020);
  assert.match(app.ui().feedback!,/同时揭开左右/);
});

test('回甘茶完成后可以立刻开炸弹预览，退出瞄准不改牌面与挑战分',()=>{
  const p=freshProgress();p.growth.cleared=51;
  const {app,captions}=drawnFixture(p);
  app.resize(390,844);app.activate('start');app.draw(0);
  for(const i of [5,59,4,13,8,80])app.activate('tile-'+i);
  app.draw(260);
  const board=app.state().run!.board;
  assert.ok(captions.some(t=>t.includes('回甘茶泡好')));
  assert.equal(captions.filter(t=>t.includes('+300')).length,1);
  captions.length=0;app.activate('tool-bomb');app.draw(300);
  assert.ok(app.ui().controls.some(c=>c.id==='tool-cancel'));
  assert.ok(!captions.some(t=>t.includes('回甘茶泡好')));
  app.activate('tool-cancel');app.draw(350);
  assert.deepEqual(app.state().run?.board,board);
  assert.equal(app.state().run?.score,900);
});

test('late frame timestamps do not charge time twice after a fast tap',()=>{
  const progress=freshProgress();progress.growth.cleared=3;
  const {app}=drawnFixture(progress);
  app.activate('start');app.draw(1000);
  const c=app.ui().controls.find(c=>c.id.startsWith('tile-')&&!c.disabled)!;
  const x=c.x+c.w/2,y=c.y+c.h/2;
  app.pointerDown(1,x,y);app.pointerUp(1,x,y,1025);
  app.draw(1014);app.draw(1040);
  assert.equal(app.state().run?.elapsedMs,40);
});

test('落指时牌面内反复两像素抖动仍能点选，拖出再返回和按钮抖动照常取消',()=>{
  const progress=freshProgress();progress.growth.cleared=3;
  const {app}=drawnFixture(progress);
  app.activate('level:4');app.draw(0);
  const [a,b]=getLevel('4')!.stages[0].witness[0];
  let now=0;
  const press=(id:string,moves:number[],end=0)=>{
    const c=app.ui().controls.find(c=>c.id===id)!;
    const x=c.x+c.w/2,y=c.y+c.h/2;
    app.pointerDown(1,x,y);
    for(const dx of moves)app.pointerMove(1,x+dx,y);
    app.pointerUp(1,x+end,y,now+=20);
  };
  const tremor=[2,-2,2,-2,0];
  press('pause',tremor);
  assert.equal(app.state().screen,'game');
  for(const moves of [[9,0],[8,0],[1,2,3,4,5,6,7,8,9,0],[20,0]]){
    press('tile-'+a,moves);
    assert.equal(app.state().run?.selected,null);
  }
  press('tile-'+a,tremor);
  assert.equal(app.state().run?.selected,a);
  press('tile-'+b,tremor,8);
  assert.equal(app.state().run?.matchCount,1);
});

test('quick tile selections keep both completed match threads visible on the next frame',()=>{
  const progress=freshProgress();progress.growth.cleared=3;
  const {app,paintedThreads}=drawnFixture(progress);
  app.activate('level:4');app.draw(0);
  const {witness}=getLevel('4')!.stages[0];
  const center=(id:number)=>{
    const control=app.ui().controls.find(c=>c.id==='tile-'+id)!;
    return [control.x+control.w/2,control.y+control.h/2] as const;
  };
  for(const [move,[a,b]] of witness.slice(0,2).entries()){
    const left=center(a),right=center(b);
    app.pointerDown(1,...left);app.pointerUp(1,...left,move*40+10);
    app.pointerDown(1,...right);app.pointerUp(1,...right,move*40+20);
  }
  app.pointerDown(1,...center(witness[2][0]));app.pointerUp(1,...center(witness[2][0]),62);
  assert.equal(app.state().run?.matchCount,2);
  app.draw(65);
  assert.equal(paintedThreads(),2);
});

test('overlapping tile touches clear the top pair and can immediately target a newly exposed card',()=>{
  const progress=freshProgress();progress.growth.cleared=3;
  const {app}=drawnFixture(progress);
  app.activate('level:4');app.draw(0);
  const [a,b]=getLevel('4')!.stages[0].witness[0];
  const tile=(id:number)=>app.ui().controls.find(c=>c.id==='tile-'+id)!;
  const center=(id:number)=>[tile(id).x+tile(id).w/2,tile(id).y+tile(id).h/2] as const;
  app.pointerDown(1,...center(a));app.pointerDown(2,...center(b));
  app.pointerUp(1,...center(a),10);app.pointerUp(2,...center(b),11);
  assert.equal(app.state().run?.matchCount,1);
  const lower=tile(9),cover=tile(b);
  const x=Math.max(lower.x,cover.x)+4,y=Math.max(lower.y,cover.y)+4;
  app.pointerDown(3,x,y);app.pointerUp(3,x,y,12);
  assert.equal(app.state().run?.selected,9);
});
test('第一关开局放大，点到没有搭档的牌会收起教学虚线，按提示再换一对',()=>{
  const {app,paintedThreads,captions}=drawnFixture(freshProgress());
  app.resize(390,844);app.activate('start');app.draw(0);
  const get=()=>app.ui().controls.find(c=>c.id==='tile-6')!;
  const first=get();
  assert.ok(first.w>=72&&first.x>0&&first.y>0);
  const count=paintedThreads();
  assert.ok(count>0);
  app.activate('tile-4');app.draw(50);
  assert.equal(paintedThreads(),count);
  assert.match(app.ui().feedback!,/换一张/);
  assert.ok(captions.includes(app.ui().feedback!));
  app.activate('hint');app.draw(120);
  assert.match(app.ui().feedback!,/换一对/);
  assert.deepEqual(get(),first);
  app.activate('tile-6');app.draw(150);
  assert.match(app.ui().feedback!,/另一张/);
  app.activate('tile-7');app.draw(160);
  assert.equal(app.state().run!.matchCount,1);
  assert.equal(app.ui().controls.find(c=>c.id==='tile-0')!.w,first.w);
});

test('教学跟着第二关自己选的猫走，点底牌只标示挡牌，下一手立刻恢复',()=>{
  for(const reducedMotion of [false,true]){
    const p=freshProgress();p.growth.cleared=1;p.reducedMotion=reducedMotion;
    const {app,ctx,paintedThreads}=drawnFixture(p);
    let arrows=0;
    const stroke=ctx.stroke.bind(ctx);
    ctx.stroke=()=>{if(ctx.strokeStyle==='#ff995c')arrows++;stroke();};
    app.resize(320,568);app.activate('start');app.draw(0);
    app.activate('tile-16');app.draw(120);
    assert.match(app.ui().feedback!,/另一张/);
    const before=app.state().run!,count=paintedThreads();
    const bottom=app.ui().controls.find(c=>c.disabled&&c.id.startsWith('tile-'))!;
    app.activate(bottom.id);app.draw(170);
    assert.ok(arrows>0);
    assert.equal(paintedThreads(),count);
    assert.match(app.ui().feedback!,/箭头/);
    assert.equal(app.state().run!.selected,16);
    assert.deepEqual(app.state().run!.board,before.board);
    arrows=0;app.activate('tile-18');app.draw(185);
    assert.equal(arrows,0);
    assert.equal(app.state().run!.matchCount,1);
    assert.deepEqual(app.state().run!.hintsUsed,[false]);
  }
});

test('高层配对提示在虚线出现期间解释为什么能越过低牌',()=>{
  const p=freshProgress();p.growth.cleared=3;
  const {app,captions}=drawnFixture(p);
  app.resize(320,568);app.activate('level:4');app.draw(10);app.activate('hint');app.draw(40);
  assert.ok(captions.some(c=>c.includes('高层能跨过低层')));
  captions.length=0;app.draw(1600);
  assert.ok(!captions.some(c=>c.includes('高层能跨过低层')));
});

test('一次提示的虚线收起后只留牌边，慢点第二张或改选都不再扣提示',()=>{
  for(const act of ['match','switch','wait']){
    const p=freshProgress();p.growth.cleared=3;
    const {app,ctx,paintedThreads}=drawnFixture(p);
    let outlines=0;
    const stroke=ctx.stroke.bind(ctx);
    ctx.stroke=()=>{if(ctx.strokeStyle==='#ffce51')outlines++;stroke();};
    app.activate('level:4');app.draw(0);
    const {a,b}=createGame(getLevel('4')!,'ltc-1').hint();
    app.activate('hint');app.draw(100);
    assert.equal(outlines,2);
    const lines=paintedThreads();
    if(act!=='wait')app.activate('tile-'+a);
    outlines=0;app.draw(1850);
    assert.equal(outlines,act==='wait'?2:1);
    assert.equal(paintedThreads(),lines);
    if(act==='match'){
      app.activate('tile-'+b);
      assert.equal(app.state().run!.matchCount,1);
    }else if(act==='switch'){
      app.activate('board-blank');
      assert.equal(app.state().run!.selected,null);
    }
    outlines=0;app.draw(act==='wait'?3100:2000);
    assert.equal(outlines,0);
    assert.deepEqual(app.state().run!.hintsUsed,[true]);
  }
});

test('第 12 关两张铃印都露出后仍需通路，找回时只响一次并可立即续连',()=>{
  for(const reducedMotion of [false,true]){
    const p=freshProgress();p.growth.cleared=11;p.reducedMotion=reducedMotion;
    const {app,captions,sounds}=drawnFixture(p);
    app.resize(320,reducedMotion?480:640);app.activate('start');app.draw(0);
    const play=(...tiles:number[])=>tiles.forEach(i=>app.activate('tile-'+i));
    play(54,55,57,58,56,59,43,44,42,45);
    app.draw(1300);
    assert.match(app.ui().feedback!,/再揭开另一张/);
    play(47,52);app.draw(2600);
    assert.equal(app.ui().controls.filter(c=>!c.disabled&&c.label.includes('有铃印')).length,2);
    assert.match(app.ui().feedback!,/给铃印猫让路/);
    play(16,20);app.draw(2700);
    assert.equal(app.state().run!.matchCount,6);
    assert.match(app.ui().feedback!,/挡住/);
    app.draw(4200);
    assert.match(app.ui().feedback!,/给铃印猫让路/);
    play(16,9,48,3,15,10,14);app.draw(5200);
    assert.match(app.ui().feedback!,/连起两张铃印/);
    play(16,20);app.draw(5216);
    assert.equal(app.state().run!.matchCount,10);
    assert.ok(captions.some(s=>s.endsWith('风铃找回来了')));
    assert.ok(captions.some(s=>s.startsWith('清完这盘，去窗边挂风铃')));
    assert.equal(sounds.filter(s=>s==='bell').length,1);
    play(49,51);app.draw(5312);
    assert.equal(app.state().run!.matchCount,11);
    captions.length=0;app.draw(6600);
    assert.ok(captions.some(s=>s.endsWith('收好猫片')));
    assert.equal(sounds.filter(s=>s==='bell').length,1);
  }
});

test('首关小橘瞄准中点提示，金边这对留给玩家，另一对重新预警再扑',()=>{
  for(const reducedMotion of [false,true]){
    const {app,ctx,captions}=drawnFixture({...freshProgress(),reducedMotion});
    let outlines=0,previews=0;
    const stroke=ctx.stroke.bind(ctx);
    ctx.stroke=()=>{
      if(ctx.strokeStyle==='#ffce51')outlines++;
      if(ctx.strokeStyle==='#aaeeff')previews++;
      stroke();
    };
    app.activate('start');app.draw(0);
    const tap=(i:number)=>app.activate('tile-'+i);
    tap(6);tap(7);app.draw(190);
    app.activate('hint');app.draw(240);
    assert.ok(captions.includes('金边这对留给你'));
    outlines=previews=0;app.draw(1600);
    assert.equal(outlines,2);
    assert.equal(previews,2);
    app.draw(1919);
    assert.equal(app.state().run!.matchCount,1);
    app.draw(1920);
    const run=app.state().run!;
    assert.equal(run.rush?.total,1);
    assert.equal(run.board.cells[0],null);assert.equal(run.board.cells[2],null);
    assert.equal(run.board.cells[3],0);assert.equal(run.board.cells[4],0);
    tap(3);app.draw(3180);tap(4);
    assert.equal(app.state().run!.combo,2);
    assert.equal(app.state().run!.matchCount,3);
  }
});

test('第 67 关星牌露出后区分能连和堵住，自动重排后重新找搭档',()=>{
  const p=freshProgress();p.growth.cleared=66;p.sequence=1;
  const s=p.active=createGame(getLevel('67')!,'ltc-1').snapshot();
  // 第 67 关实玩残局。5 和 21 都能连 46，先把这两张连掉就会压住最后的搭档。
  const left=[2,4,5,8,21,23,24,26,33,34,35,39,41,44,45,46,47,48];
  s.board.cells=s.board.cells.map((cat,i)=>left.includes(i)?cat:null);
  s.toolUsed=true;s.goalMask=15;s.matchCount=(s.board.cells.length-left.length)/2;
  const {app,captions}=drawnFixture(p);
  app.resize(360,740);app.activate('start');app.draw(0);
  const check=(t:number,line:string)=>{
    captions.length=0;app.draw(t);
    assert.ok(captions.includes(line),captions.join('/'));
    assert.ok(app.ui().feedback?.includes(line));
  };
  const pair=(a:number,b:number)=>{app.activate('tile-'+a);app.activate('tile-'+b);};
  check(1,'先给带星的猫配对');
  app.activate('tile-5');check(85,'这只猫能连到星牌');
  app.activate('tile-21');check(1400,'先清几对，给星牌让路');
  pair(35,45);pair(39,41);pair(2,47);pair(8,23);
  assert.equal(app.state().run!.phase,'reshuffling');
  app.draw(2000);check(3300,'先给带星的猫配对');
  app.activate('tile-46');check(3400,'再点同款，收下星牌');
  app.activate('tile-48');assert.equal(app.state().run!.goalMask,63);
  check(4700,'星垛拆开了，继续清盘');
});

test('第 11 关同一只月牙猫露出时按眼前路线提示，不能把露出当成可配对',()=>{
  for(const [a,tip] of [[30,'给月牙猫配一对，叫它起床'],[56,'先清几对，给月牙猫让路']] as const){
    const p=freshProgress();p.growth.cleared=10;
    const {app,captions}=drawnFixture(p);
    app.activate('level:11');app.draw(0);
    app.activate('tile-'+a);app.activate('tile-58');
    captions.length=0;app.draw(1250);
    assert.ok(captions.includes(tip),captions.join('/'));
    assert.equal(app.state().run?.goalMask,undefined);
  }
});

test('小招结束后本关帮消数同时算普通扑抓和小招，连击只算手消',()=>{
  for(const reducedMotion of [false,true]){
    const p=freshProgress();p.growth.cleared=1;p.reducedMotion=reducedMotion;
    const {app,captions}=drawnFixture(p);
    app.resize(320,568);app.activate('level:2');app.draw(0);
    const pair=(a:number,b:number)=>{app.activate('tile-'+a);app.activate('tile-'+b);};
    pair(5,18);app.draw(620);pair(1,6);
    app.draw(860);app.draw(1190);
    assert.equal(app.state().run!.rush?.assists,1);
    app.draw(2140);pair(16,19);app.draw(3850);pair(8,13);
    const run=app.state().run!;
    assert.equal(run.finalPairs,1);assert.equal(run.rush?.total,2);
    captions.length=0;app.draw(4050);
    assert.ok(captions.includes('飞爪 · 消掉 1 对  +600'),captions.join('/'));
    captions.length=0;app.draw(4760);
    assert.ok(captions.includes('飞爪 · 消掉 1 对  +600'),captions.join('/'));
    assert.match(app.ui().feedback!,/飞爪 · 消掉 1 对/);
    captions.length=0;app.draw(5100);
    assert.ok(captions.includes('本关帮消 2 对 · 4 连击'),captions.join('/'));
  }
});

test('第 140 关按住牌面让糯糯让牌，第二轮接得快放星阵三对，过八秒补扑一对',()=>{
  for(const late of [true,false]){
    const p=freshProgress();p.growth.cleared=72;p.growth.journeyCleared=68;
    p.owned=[0,1,2,3,4,5,6,7];p.companion=7;
    const {app,captions}=drawnFixture(p);
    app.resize(360,740);app.activate('level:journey-68');app.draw(0);
    let now=0;
    const advance=(ms:number)=>{
      while(ms>0){
        const dt=Math.min(ms,110);now+=dt;ms-=dt;
        app.advance(now);
      }
    };
    const tap=(...ids:number[])=>{for(const id of ids){app.activate('tile-'+id);advance(36);}};
    // Hold through the last second of a cast, leaving the same marked
    // board for the fast hand-finisher and late-pounce regression paths.
    const hold=(ms:number)=>{
      advance(6500);app.draw(now);
      const t=app.ui().controls.find(c=>c.id.startsWith('tile-'))!;
      app.pointerDown(1,t.x+t.w/2,t.y+t.h/2);
      advance(ms-6500);app.pointerCancel(1);
    };
    // Follow the same upper-layer choices, including the two marked notes.
    tap(80,84,83,91,82,90);advance(9000);
    tap(57,62,81,89,85,74);advance(9000);
    tap(43,88,75,64,60,79);advance(9000);
    tap(22,40,72,44,56,77,86,67);hold(8600);
    tap(33,73);hold(9000);
    tap(34,42,48,78,61,87,28,63);
    const run=()=>app.state().run!;
    assert.equal(run().goalMask,3);
    assert.equal(run().rush?.rounds,2);
    assert.equal(run().rush?.steps,1);
    if(late)hold(8300);else advance(1900);
    const before=run().remainingMs!;
    tap(21,26,53,54,76,50,18,49);
    advance(145);captions.length=0;app.draw(now);
    const label=late?'糯糯补扑 · 消掉 1 对  +600':'星阵共鸣 · 再扑 3 对  +800';
    assert.ok(captions.includes(label),captions.join('/'));
    assert.equal(run().finalPairs,late?1:3);
    assert.equal(before-run().remainingMs!,late?433:0);
    const count=run().matchCount;
    tap(19,46);
    assert.equal(run().matchCount,count+1);
    assert.equal(run().shuffleCount,0);
  }
});

test('取消炸弹预览后重新显示猫爪预警，不补抓遮住期间瞄准的牌',()=>{
  const progress=freshProgress();progress.growth.cleared=24;
  const {app,ctx}=drawnFixture(progress);
  let warnings=0;
  ctx.stroke=()=>{if(ctx.strokeStyle==='#aaeeff')warnings++;};
  app.activate('start');app.draw(0);
  for(const [a,b] of getLevel('25')!.stages[0].witness){
    app.activate('tile-'+a);app.activate('tile-'+b);
    if(app.state().run!.rush?.until)break;
  }
  app.draw(220);
  assert.equal(warnings,2);warnings=0;
  const before=app.state().run!;
  app.activate('tool-bomb');app.draw(1400);
  assert.equal(warnings,0);
  assert.ok(app.ui().controls.some(c=>c.id==='tool-cancel'));
  app.activate('tool-cancel');app.draw(1450);app.draw(1769);
  assert.equal(warnings,4);
  assert.deepEqual(app.state().run!.board,before.board);
  app.draw(1770);
  assert.equal(app.state().run!.matchCount,before.matchCount+1);
  assert.ok(!app.state().run!.toolUsed);
});

test('reopening a hinted challenge keeps the board and a cancelled level switch keeps its hint use',()=>{
  const p=freshProgress();p.growth.cleared=4;
  const {app}=fixture(p);
  app.activate('level:4');app.activate('hint');app.activate('pause');app.activate('home');app.activate('levels');
  const original=app.state().run!;
  app.activate('level:3');assert.equal(app.state().screen,'confirm');
  app.activate('cancel');assert.equal(app.state().screen,'levels');
  app.activate('level:4');assert.equal(app.state().screen,'game');
  assert.equal(app.state().run!.runId,original.runId);assert.deepEqual(app.state().run!.hintsUsed,original.hintsUsed);
  app.activate('home');app.activate('levels');app.activate('level:3');app.activate('confirm-restart');
  assert.equal(app.state().run!.levelId,'3');assert.notEqual(app.state().run!.runId,original.runId);
});
test('input crossing the timeout cannot open the old pause control',()=>{
  for(const input of ['touch','keyboard']){
    const p=expired();p.active!.phase='playing';p.active!.remainingMs=40;
    const {app}=drawnFixture(p);
    app.activate('start');app.draw(0);
    const pause=app.ui().controls.find(c=>c.id==='pause')!;
    if(input==='keyboard')app.activateControl('pause',41);
    else{
      app.pointerDown(1,pause.x+10,pause.y+10);
      app.pointerUp(1,pause.x+10,pause.y+10,41);
    }
    assert.equal(app.state().screen,'game');assert.equal(app.state().run!.phase,'timeout');
    app.draw(42);
    assert.ok(app.ui().controls.some(c=>c.id==='continue'));
    assert.ok(app.ui().controls.find(c=>c.id==='home')!.h>=44);
  }
});
test('holding a direct continue button cannot consent to an ad when cooldown ends',async()=>{
  for(const redraw of [true,false]){
    const p=expired();let now=1770000000000,shows=0;
    p.growth.shown=[now-119900];
    const {app}=drawnFixture(p,async()=>{shows++;return 'unavailable';},()=>now);
    app.activate('start');app.draw(0);
    const c=app.ui().controls.find(c=>c.id==='continue')!;
    assert.equal(c.label,'再给我两分钟');
    const x=c.x+c.w/2,y=c.y+c.h/2;
    app.pointerDown(1,x,y);now+=101;
    if(redraw)app.draw(101);
    app.pointerUp(1,x,y,110);
    assert.equal(shows,0);assert.equal(app.state().run!.phase,'timeout');
    app.draw(120);app.draw(135);
    assert.equal(app.state().videos.continue.offered,1);
    app.pointerDown(1,x,y+14);app.pointerUp(1,x,y+14,150);
    await settled();assert.equal(shows,1);
  }
});
test('closed video prevents same-attempt emergency, unavailable video offers it, completed video grants once',async()=>{
  for(const outcome of ['cancelled','unavailable','completed'] as const){
    let shows=0;
    const {app}=fixture(expired(),async(_placement,shown)=>{
      shows++;if(outcome!=='unavailable')shown();
      return outcome;
    });
    app.activate('start');app.activate('continue');app.activate('continue');await settled();
    app.activate('continue');await settled();
    const p=app.state().progress!;
    assert.equal(shows,1);
    assert.equal(p.active!.continued,outcome!=='cancelled');
    assert.equal(p.growth.continueViews,Number(outcome!=='unavailable'));
    assert.equal(!!p.emergencyDay,outcome==='unavailable');
  }
});
test('rewarded recruitment survives write retry without a second video or consuming a ticket',async()=>{
  const p=freshProgress();p.growth.cleared=40;p.growth.tickets=2;
  let shows=0;
  const f=fixture(p,async(_placement,shown)=>{shows++;shown();f.setDenied(true);return 'completed';});
  f.app.activate('cats');f.app.activate('recruit');f.app.activate('recruit-video');
  await settled();assert.equal(f.app.state().screen,'save-error');
  assert.equal(f.app.state().videos.recruit.completed,1);assert.equal(f.app.state().videos.recruit.granted,0);
  assert.equal(f.app.state().progress!.lantern,undefined);
  f.setDenied(false);f.app.activate('retry-save');f.app.activate('retry-save');
  const loaded=loadProgress(f.port);assert.ok(loaded.ok);assert.deepEqual(loaded.progress.owned,[0,2]);
  assert.equal(loaded.progress.lantern,true);assert.equal(f.app.state().videos.recruit.granted,1);
  assert.equal(loaded.progress.growth.tickets,2);assert.equal(loaded.progress.growth.recruitViews,1);assert.equal(shows,1);
});
