import assert from 'node:assert/strict';
import {MeowVillageEngine} from '../src/core/engine.ts';
import {SAVE_STORAGE_KEY} from '../src/platform/storage.ts';
import {ALL_PHOTOS} from '../src/content/catalog.ts';
import {runCanvasChecks} from './browser-canvas-checks.mjs';

await runCanvasChecks('trip-album',async({page,base,width,state,click,wait,shot})=>{
  const offline=!!process.argv[2];
  async function loadSave(save){
    await page.goto(base+'/clock');
    await page.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[SAVE_STORAGE_KEY,save]);
    await page.goto(base+'/?skipTitle=1');
    await click('open_album_shortcut');
  }
  await page.addInitScript(()=>{
    const original=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(label,...args){
      if(this.canvas.id==='game' && typeof label==='string' && label.includes(' · ')) window.albumCaptions.add(label);
      return original.call(this,label,...args);
    };
    window.albumCaptions=new Set();
  });
  if(offline){
    await page.context().setOffline(true);
    await page.goto(process.argv[2]);
  }else{
    let now=Date.now()-20*3600000;
    const engine=new MeowVillageEngine({nowMs:()=>now});
    engine.startTrip();now+=95_000;engine.settleActiveTrip();
    for(let i=0;i<7;i++){
      assert.ok(engine.startTrip({townId:i%2?'wheatfield':'riverbend',durationHours:2}).ok);
      now+=2*3600000+1000;
      assert.ok(engine.settleActiveTrip().ok);
    }
    await loadSave(engine.state);
  }
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  const before=await state(), trips=before.historyTrips;
  for(const [idx,t] of trips.entries()){
    if(idx) await click('album_trip_older');
    await wait('reopen_letter_'+t.tripId);
    const title=ALL_PHOTOS[t.photoId].title;
    await page.waitForFunction(title=>Array.from(window.albumCaptions).some(s=>s.endsWith(' · '+title)),title);
    if(idx===0 || idx===trips.length-1){
      await shot(idx?'first-trip':'latest');
      await click('reopen_letter_'+t.tripId);
      await wait('letter_next');
      await click('close_letter_modal');
      await wait('reopen_letter_'+t.tripId);
    }
    await page.evaluate(()=>window.albumCaptions.clear());
  }
  await click('album_trip_newer');
  await click('album_tab_photos');
  await click('album_town_next');
  await click('album_town_prev');
  await click('album_tab_boat_memory');
  await wait('album_play_boat_memory');
  await click('close_album_modal');
  assert.deepEqual((await state()).historyTrips,trips);
  assert.equal((await state()).paperBalance,before.paperBalance);
  await click('open_album_shortcut');
  await wait('reopen_letter_'+trips[0].tripId);
  if(!offline){
    const fresh=new MeowVillageEngine({nowMs:Date.now});
    fresh.startTrip();
    await loadSave(fresh.state);
    await wait('album_tab_stories');
    assert.equal((await state()).historyTrips.length,0);
    await shot('empty');
  }
  console.log(width+'px · '+trips.length+' 趟照片与信件配对、合信返回、回忆和照片入口通过');
});
