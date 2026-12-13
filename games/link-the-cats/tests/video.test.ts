import test from 'node:test';
import assert from 'node:assert/strict';
import {createWechatVideo,type VideoControl} from '../src/platform/wechat-ads.ts';
import {canShow,markShown,newGrowth,videoWait,todayGrowth} from '../src/core/growth.ts';
import {createProduct,type Host} from '../src/render/product.ts';
import {freshProgress,loadProgress} from '../src/platform/store.ts';
import {getLevel} from '../src/content/levels.ts';

const flush=()=>new Promise(resolve=>setImmediate(resolve));
const pending=()=>new Promise<void>(()=>{});
function fixture(phase:'reserve'|'load'|'show'|'close'){
  let used=0,shown=0,created=0;
  const settled:[string,boolean][]=[];
  const reservation=Promise.withResolvers<string>();
  let close:((event?:{isEnded?:boolean})=>void)|undefined;
  const play=createWechatVideo(()=>{
    created++;
    return {
      load:async()=>{if(phase==='load')await pending();},
      show:async()=>{used++;if(phase==='show')await pending();},
      onError(){},offError(){},onClose(fn){close=fn;},offClose(){close=undefined;},
    };
  },{async reserve(){return phase==='reserve'?reservation.promise:'a';},
     async settle(key,seen){settled.push([key,seen]);}});
  const control:VideoControl={};
  const watch=()=>play('recruit',()=>shown++,control);
  return {watch,control,reservation,settled,get close(){return close;},stats:()=>[created,used,shown]};
}
test('aborting during quota reservation releases a late token without opening a video',async()=>{
  const f=fixture('reserve'),first=f.watch();await flush();assert.ok(f.control.cancel);
  f.control.cancel();assert.equal(await first,'aborted');
  f.reservation.resolve('late');await flush();
  assert.deepEqual(f.stats(),[1,0,0]);assert.deepEqual(f.settled,[['late',false]]);
});
test('load, reserve, show and close cannot leave an unrecoverable loading screen',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  for(const phase of ['load','reserve','show','close'] as const){
    const f=fixture(phase),first=f.watch();await flush();
    const closing=phase==='close',oldClose=f.close;
    if(phase==='show'||closing)assert.equal(f.control.cancel,undefined);
    t.mock.timers.tick(closing?120000:9000);
    assert.equal(await first,closing?'cancelled':'unavailable');
    assert.equal(f.close,undefined);
    f.reservation.resolve('late');oldClose?.({isEnded:true});await flush();
    assert.deepEqual(f.settled,phase==='load'?[]:[[phase==='reserve'?'late':'a',closing]]);
    assert.equal(f.stats()[2],Number(closing));
    const next=f.watch();await flush();
    oldClose?.({isEnded:true});assert.equal(f.stats()[0],2);
    if(f.control.cancel)f.control.cancel();else t.mock.timers.tick(120000);
    assert.notEqual(await next,'completed');
  }
});
test('the wait label and the eligible action use the same cross-day window and allowance',()=>{
  const now=5000000,one=markShown(newGrowth(60),'recruit',now);
  assert.equal(videoWait(one,'continue',now+1),119999);
  const two=markShown(one,'continue',now+120000);
  const after=todayGrowth(two,'2026-12-12');
  assert.equal(videoWait(after,'recruit',now+120001),479999);
  assert.ok(canShow(after,'continue',now+600000));
  for(const slot of ['continue','recruit'] as const){
    const max={...two,continueViews:3,recruitViews:2};
    assert.equal(videoWait(max,slot,now+600000),Infinity);
    assert.equal(canShow(max,slot,now+600000),false);
  }
});

test('the last non-video milestone gives everyone the same lanterns, without changing tickets',()=>{
  const p=freshProgress();p.growth.cleared=72;p.growth.journeyCleared=47;p.owned=[0,1];
  let raw=JSON.stringify(p);
  const storage={read:()=>raw,write:(v:string)=>{raw=v;}};
  const host={wallTime:()=>1770000000000,sound(){},storage} as Host;
  const app=createProduct({} as CanvasRenderingContext2D,host);
  app.activate('cats');app.activate('album');app.activate('lantern');
  assert.equal(app.state().progress!.lantern,undefined);
  app.activate('album-back');app.activate('back');app.activate('start');
  for(const pair of getLevel('journey-48')!.stages[0].witness)for(const i of pair)app.activate('tile-'+i);
  assert.equal(app.state().screen,'result');assert.match(app.ui().feedback!,/花灯相纸/);
  const won=app.state().progress!;
  app.activate('album');app.activate('lantern');
  const loaded=loadProgress(storage);assert.ok(loaded.ok);
  assert.equal(loaded.progress.lantern,true);
  assert.deepEqual(loaded.progress.growth,won.growth);assert.deepEqual(loaded.progress.records,won.records);
  assert.equal(app.state().videos.recruit.requested,0);
  raw=JSON.stringify({...won,lantern:'true'});assert.ok(!loadProgress(storage).ok);
});
