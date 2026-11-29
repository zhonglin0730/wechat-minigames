import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';
import {TOWN_NPCS_BY_ID} from '../src/content/npcs.ts';
import {ITEMS_CATALOG} from '../src/content/open-world.ts';
await runCanvasChecks('town-directory',async({base,page,width,state,click,shot,wait})=>{
  await page.addInitScript(()=>{
    const ctx=CanvasRenderingContext2D.prototype,clear=ctx.clearRect,fill=ctx.fillText;
    ctx.clearRect=function(...args){if(this.canvas.id==='game')window.words=[];return clear.apply(this,args);};
    ctx.fillText=function(label,x,y,...args){
      if(this.canvas.id==='game' && window.words){const m=this.measureText(label);window.words.push({label,left:x-m.actualBoundingBoxLeft,right:x+m.actualBoundingBoxRight,top:y-m.actualBoundingBoxAscent,bottom:y+m.actualBoundingBoxDescent});}
      return fill.call(this,label,x,y,...args);
    };
  });
  const file=process.argv[2];
  if(file){await page.context().setOffline(true);await page.goto(file);}
  else{
    await page.goto(base+'/?skipTitle=1');await click('nav_map');
    if(await page.locator('[data-control-id="welcome_together"]').count())await click('welcome_together');
    else{await click('map_town_riverbend');await click('map_go_town');}
    await click('town_npc_npc_otter');await click('npc_open_directory_btn');
  }
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  const before=await state();
  for(const [town,people] of Object.entries(TOWN_NPCS_BY_ID)){
    await click('npc_dir_town_'+town);
    for(const p of people)await wait('npc_dir_visit_'+p.id);
    const {words,buttons}=await page.evaluate(()=>({words:window.words,buttons:window.__MVL_PILOT__.getButtons()}));
    const text=words.map(t=>t.label).join('');
    for(const p of people)for(const item of p.favoriteItems)assert.ok(text.includes(ITEMS_CATALOG[item].name),town+' '+item);
    for(const row of words.filter(t=>!buttons.some(b=>b.label===t.label))){
      assert.ok(row.left>=0&&row.right<=width,row.label);
      for(const b of buttons)assert.ok(row.right<=b.x||row.left>=b.x+b.w||row.bottom<=b.y||row.top>=b.y+b.h,row.label+' / '+b.id);
    }
    if(town==='wheatfield'||town==='starhill')await shot(town);
  }
  assert.equal((await state()).paperBalance,before.paperBalance);
  assert.deepEqual((await state()).world.inventory,before.world.inventory);
  await click('npc_dir_town_wheatfield');await click('npc_dir_visit_npc_rabbit');
  await wait('bakery_details');await click('bakery_details');await click('npc_open_directory_btn');
  await wait('npc_dir_visit_npc_rabbit');await click('npc_dir_visit_npc_mole');await wait('npc_talk_btn');
  await click('close_npc_modal');await wait('town_npc_npc_mole');
});
