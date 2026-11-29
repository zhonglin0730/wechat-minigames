import assert from 'node:assert/strict';
import {MeowVillageEngine} from '../src/core/engine.ts';
import {SAVE_STORAGE_KEY} from '../src/platform/storage.ts';
import {runCanvasChecks} from './browser-canvas-checks.mjs';

await runCanvasChecks('window-frame',async({page,base,width,wait,state,click,shot})=>{
  const offline=!!process.argv[2];
  await page.addInitScript(()=>{
    const fill=CanvasRenderingContext2D.prototype.fillRect;
    CanvasRenderingContext2D.prototype.fillRect=function(x,y,w,h){
      if(this.canvas.id==='game' && this.fillStyle==='#704c35' && w===44 && h===35 && x>=0){
        window.framePosition=[x,y];
      }
      return fill.call(this,x,y,w,h);
    };
  });
  if(offline){
    await page.context().setOffline(true);
    await page.goto(process.argv[2]);
  }else{
    let now=Date.now()-4*3600000;
    const engine=new MeowVillageEngine({nowMs:()=>now});
    engine.startTrip();now+=95000;engine.settleActiveTrip();
    engine.startTrip({townId:'riverbend',durationHours:2});now+=2*3600000+1;engine.settleActiveTrip();
    await page.goto(base+'/clock');
    await page.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[SAVE_STORAGE_KEY,engine.state]);
    await page.goto(base+'/?skipTitle=1');
    await click('open_album_shortcut');
  }
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  const before=await state();
  const [recent,old]=before.historyTrips;
  await click('album_frame_photo');
  const previewPosition=await page.evaluate(()=>window.framePosition);
  await shot('try');
  await click('display_close');
  assert.equal((await state()).world.neighbors.wall,null);
  await wait('reopen_letter_'+recent.tripId);
  await click('album_frame_photo');
  await click('frame_place');
  await wait('yard_display_wall');
  assert.ok(previewPosition);
  assert.deepEqual(await page.evaluate(()=>window.framePosition),previewPosition);
  assert.equal((await state()).world.neighbors.wall.id,recent.photoId);
  await shot('hung');
  await click('open_album_shortcut');
  await click('album_trip_older');
  await click('album_frame_photo');
  await click('frame_place');
  if(!offline) await page.reload();
  await wait('yard_display_wall');
  assert.equal((await state()).world.neighbors.wall.id,old.photoId);
  await click('yard_display_wall');
  await click('frame_next');
  await click('display_close');
  assert.equal((await state()).world.neighbors.wall.id,old.photoId);
  await click('yard_display_wall');
  await click('frame_prev');
  await click('frame_place');
  assert.equal((await state()).world.neighbors.wall,null);
  assert.deepEqual((await state()).ownedPhotoIds,before.ownedPhotoIds);
  assert.equal((await state()).deskPhotoId,before.deskPhotoId);
  console.log(width+'px · 试挂、放回、换照、收框与保留原照片通过');
});
