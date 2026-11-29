import assert from 'node:assert/strict';
import {MeowVillageEngine} from '../src/core/engine.ts';
import {SAVE_STORAGE_KEY} from '../src/platform/storage.ts';
import {runCanvasChecks} from './browser-canvas-checks.mjs';

const offline=process.argv.includes('--offline');
await runCanvasChecks('momo-letter',async({base,page,state,wait,click,shot})=>{
  await page.addInitScript(()=>{
    window.letterText=new Set();
    const paint=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(label,...args){
      if(this.canvas.id==='game')window.letterText.add(label);
      return paint.call(this,label,...args);
    };
  });
  if(offline){
    await page.context().setOffline(true);
    await page.goto(new URL('../artifacts/courtyard-life/momo-letter.html',import.meta.url).href);
    await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
    await wait('letter_unseal');
    await shot('sealed');await click('letter_unseal');
    await page.waitForTimeout(500);await shot('front');
  }else{
    let now=Date.now()-4*3600000;
    const engine=new MeowVillageEngine({nowMs:()=>now});
    engine.selectOrSwitchCat('momo');engine.startTrip();now+=95000;engine.settleActiveTrip();
    engine.startTrip({townId:'riverbend',durationHours:2,charmId:'notebook'});now+=2*3600000+1000;engine.settleActiveTrip();
    assert.equal(engine.state.historyTrips[0].catId,'momo');
    engine.selectOrSwitchCat('xiaoju');
    await page.goto(base+'/clock');await page.evaluate(([key,data])=>localStorage.setItem(key,JSON.stringify(data)),[SAVE_STORAGE_KEY,engine.state]);
    await page.goto(base+'/?skipTitle=1');await click('open_album_shortcut');
    await click('reopen_letter_'+engine.state.historyTrips[0].tripId);
  }
  const before=await state(),trip=before.historyTrips[0];
  assert.equal(trip.catId,'momo');
  const has=id=>page.evaluate(id=>window.__MVL_PILOT__.getButtons().some(b=>b.id===id),id);
  async function nextPages(){
    let n=0;
    while(await has('letter_next')){assert.ok(n++<20);await click('letter_next');}
    assert.ok(n>0);
  }
  await nextPages();await shot(offline?'reply':'archive-reply');
  await click('letter_reply_0');
  await page.waitForFunction(()=>window.letterText.has('你回给墨墨：看看栏杆底下'));
  await page.waitForTimeout(1800);await shot(offline?'answered':'archive-answered');await click('letter_finish_back');
  if(offline)await click('open_album_shortcut');
  await page.evaluate(()=>window.letterText.clear());
  await click('reopen_letter_'+trip.tripId);await nextPages();
  await page.waitForFunction(()=>window.letterText.has('你回给墨墨：看看栏杆底下'));
  assert.equal(await has('letter_reply_0'),false);
  assert.equal((await state()).cats.momo.replies['1_1'],'rail');
  assert.equal((await state()).paperBalance,before.paperBalance);
  assert.equal((await state()).historyTrips.length,before.historyTrips.length);
  await click('letter_finish_back');await wait('reopen_letter_'+trip.tripId);
});
