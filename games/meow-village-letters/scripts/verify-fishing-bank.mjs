import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';
import {MeowVillageEngine} from '../src/core/engine.ts';
import {SAVE_STORAGE_KEY} from '../src/platform/storage.ts';
import {ITEMS_CATALOG} from '../src/content/open-world.ts';

await runCanvasChecks('fishing-bank',async({page,base,width,wait,state,click,shot})=>{
  if(process.argv[2]) {
    await page.context().setOffline(true);
    await page.goto(process.argv[2]);
  } else {
    const engine=new MeowVillageEngine({nowMs:Date.now});
    engine.state.settings.reducedMotion=true;
    engine.state.settings.bgmMuted=true;
    engine.state.settings.muted=true;
    engine.state.world.stamina=2;
    await page.goto(base+'/clock');
    await page.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[SAVE_STORAGE_KEY,engine.state]);
    await page.goto(base+'/?map=0&skipTitle=1');
    await click('nav_map');
    const buttons=await page.evaluate(()=>window.__MVL_PILOT__.getButtons());
    if(buttons.some(b=>b.id==='welcome_together')) await click('welcome_together');
    else {await click('map_town_riverbend');await click('map_go_town');}
    await click('town_fish_btn');
  }
  await wait('fish_touch_float');
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  await shot('waiting');
  const count=s=>Object.values(s.world.inventory).reduce((a,b)=>a+b,0);
  const initial=await state();
  if(!process.argv[2]) assert.ok(initial.settings.muted && initial.settings.reducedMotion);
  for(const [id,biting,expected] of [['fish_touch_float',true,2],['fish_pull_btn',false,1]]){
    const before=await state();
    const latency=await page.evaluate(async({id,biting})=>{
      const canvas=document.querySelector('#game');
      const draw=CanvasRenderingContext2D.prototype.fillText;
      let start;
      return new Promise(resolve=>{
        CanvasRenderingContext2D.prototype.fillText=function(label,...args){
          const result=draw.call(this,label,...args);
          if(start!==undefined && this.canvas===canvas && label.includes(' × ')){
            CanvasRenderingContext2D.prototype.fillText=draw;
            resolve(performance.now()-start);
          }
          return result;
        };
        const hit=()=>{
          const rows=window.__MVL_PILOT__.getButtons();
          if(rows.find(b=>b.id==='fish_touch_float')?.label.startsWith('双圈')!==biting){requestAnimationFrame(hit);return;}
          const b=rows.find(b=>b.id===id),rect=canvas.getBoundingClientRect();
          const init={pointerId:1,isPrimary:true,pointerType:'touch',bubbles:true,
            clientX:rect.left+b.x+b.w/2,clientY:rect.top+b.y+b.h/2};
          start=performance.now();
          canvas.dispatchEvent(new PointerEvent('pointerdown',init));
          canvas.dispatchEvent(new PointerEvent('pointerup',init));
        };
        requestAnimationFrame(hit);
      });
    },{id,biting});
    const after=await state();
    const caught=Object.keys(after.world.inventory).find(id=>after.world.inventory[id]>(before.world.inventory[id]??0));
    const qty=ITEMS_CATALOG[caught].category==='quest'?1:expected;
    assert.equal(count(after)-count(before),qty);
    assert.equal(after.world.stamina,before.world.stamina-1);
    console.log(width+'px '+id+' '+caught+' × '+qty+'，按下至结果文字绘制 '+latency.toFixed(1)+' ms');
    await shot(expected===2?'double':'single');
  }
  if(!process.argv[2]){
    const inventory=(await state()).world.inventory;
    await click('fish_pull_btn');
    assert.equal((await state()).world.stamina,0);
    assert.deepEqual((await state()).world.inventory,inventory);
    await shot('tired');
  }
  await click('close_fish_modal');
  await wait('town_fish_btn');
  if(!process.argv[2]){
    const full=new MeowVillageEngine({nowMs:Date.now});
    full.state.world.inventory={wheat_flour:full.getMaxBagSlots()};
    await page.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[SAVE_STORAGE_KEY,full.state]);
    await page.goto(base+'/?skipTitle=1');
    await click('nav_map');
    await click(width===320?'map_town_bambooshade':'map_town_breezeport');
    await click('map_go_town');
    await click('town_fish_btn');
    await click('fish_touch_float');
    assert.equal((await state()).world.stamina,full.state.world.stamina);
    assert.deepEqual((await state()).world.inventory,full.state.world.inventory);
    await shot('full');
  }
});
