import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';

await runCanvasChecks('weather-notebook',async({base,page,click,wait,shot})=>{
  const file=process.argv[2];
  await page.addInitScript(()=>{
    const ctx=CanvasRenderingContext2D.prototype,clear=ctx.clearRect,fill=ctx.fillText;
    ctx.clearRect=function(...a){if(this.canvas.id==='game')window.words=[];return clear.apply(this,a);};
    ctx.fillText=function(t,...a){if(this.canvas.id==='game')window.words?.push(t);return fill.call(this,t,...a);};
  });
  let reads=0;
  if(file)await page.context().setOffline(true);
  else await page.route('https://api.open-meteo.com/**',route=>{
    reads++;
    return route.fulfill({json:{current:{temperature_2m:7,apparent_temperature:4,relative_humidity_2m:88,weather_code:reads===1?71:51},
      hourly:{time:[],temperature_2m:[],weather_code:[]}}});
  });
  const has=text=>page.waitForFunction(t=>window.words?.some(w=>w.includes(t)),text);
  await page.goto(file||base+'/?skipTitle=1&hour=11');await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  await click('open_weather_modal');await has('下一班船');await has(file?'天气预览':'杭州实况');
  await has(file?'钓稀有河鲜':'小雪');await shot(file?'rain':'snow');
  await click('weather_turn_page');await has('未来六小时');
  const hours=await page.evaluate(()=>window.words.filter(s=>/^\d{1,2}时$/.test(s)));
  assert.equal(new Set(hours).size,6);await shot('forecast');
  await click('weather_refresh_btn');if(!file){await has('细雨');assert.ok(reads>=2);}
  await click('close_weather_modal');await wait('open_weather_modal');
  await click('open_weather_modal');await has('下一班船');await click('close_weather_modal');
});
