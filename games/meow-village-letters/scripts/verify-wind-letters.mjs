import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';

await runCanvasChecks('wind-letters',async({page,click,wait,shot})=>{
  await page.addInitScript(()=>{
    const proto=CanvasRenderingContext2D.prototype, clear=proto.clearRect, paint=proto.fillText;
    proto.clearRect=function(...args){if(this.canvas.id==='game')window.ink=[];return clear.apply(this,args);};
    proto.fillText=function(label,x,y,...args){if(this.canvas.id==='game')window.ink?.push({label,y});return paint.call(this,label,x,y,...args);};
  });
  await page.context().setOffline(true);
  await page.goto(new URL('../artifacts/courtyard-life/wind-letters.html',import.meta.url).href);
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  await click('map_town_breezeport');
  const markers=()=>page.evaluate(()=>window.__MVL_PILOT__.getButtons().map(({id,x,y,w,h,label})=>[id,x,y,w,h,label]));
  const before=await markers();await shot('map');
  for(const [region,ending] of [['snow','第一盏灯。'],['coral','更远的岛上。'],['tea','一层青石茶梯。']]){
    await click('map_mist_'+region);await wait('map_close_wind');
    const ink=await page.evaluate(()=>window.ink);
    const status=ink.findIndex(r=>r.label==='第二卷开航后可前往');
    assert.ok(ink.slice(0,status).map(r=>r.label).join('').endsWith(ending));
    assert.ok(ink[status].y-ink[status-1].y>=25);
    assert.deepEqual((await markers()).map(b=>b[0]),['map_close_wind']);
    await shot(region);await click('map_close_wind');
    assert.deepEqual(await markers(),before);
  }
});
