import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';

await runCanvasChecks('courtyard-settings',async({page,base,click,shot,state,wait})=>{
  await page.addInitScript(()=>{
    window.startedTones=0;
    const start=OscillatorNode.prototype.start;
    OscillatorNode.prototype.start=function(...args){window.startedTones++;return start.apply(this,args);};
  });
  const file=process.argv[2];
  if(file){await page.context().setOffline(true);await page.goto(file);}
  else {await page.goto(base+'/?skipTitle=1');await click('open_settings');}
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  const first=await state();
  await shot('open');
  await click('set_toggle_sfx');
  assert.equal((await state()).settings.muted,true);
  const count=await page.evaluate(()=>window.startedTones);
  await click('set_toggle_motion');await click('set_toggle_bgm');
  assert.equal(await page.evaluate(()=>window.startedTones),count);
  await click('set_toggle_ad_guard');
  await shot('quiet');
  const settings=(await state()).settings;
  assert.equal(settings.reducedMotion,!first.settings.reducedMotion);
  assert.equal(settings.bgmMuted,!first.settings.bgmMuted);
  await click('set_reset_save');await shot('confirm');await click('set_cancel_reset');
  await click('set_open_weather');await click('close_weather_modal');await wait('set_toggle_sfx');
  await click('close_settings_modal');
  if(!file)await page.reload();
  await click('open_settings');
  assert.deepEqual((await state()).settings,settings);
  assert.equal((await state()).paperBalance,first.paperBalance);
  const beforeUnmute=await page.evaluate(()=>window.startedTones);
  await click('set_toggle_sfx');
  await page.waitForFunction(n=>window.startedTones>n,beforeUnmute);
  await click('set_back_title');await click('title_open_settings');await wait('set_toggle_sfx');
});
