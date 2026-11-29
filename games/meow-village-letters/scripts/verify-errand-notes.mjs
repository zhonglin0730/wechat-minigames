import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';
import {SIDE_QUESTS_CATALOG} from '../src/content/open-world.ts';
import {MeowVillageEngine} from '../src/core/engine.ts';
import {SAVE_STORAGE_KEY} from '../src/platform/storage.ts';

await runCanvasChecks('errand-notes', async ({page,base,click,wait,shot,state}) => {
  await page.addInitScript(() => {
    const proto=CanvasRenderingContext2D.prototype, clear=proto.clearRect, paint=proto.fillText;
    proto.clearRect=function(...args){if(this.canvas.id==='game')window.ink=[];return clear.apply(this,args);};
    proto.fillText=function(label,x,y,...args){
      if(this.canvas.id==='game')window.ink?.push({label,y});
      return paint.call(this,label,x,y,...args);
    };
  });
  if(process.argv[2]){
    await page.context().setOffline(true);await page.goto(process.argv[2]);
  } else {
    const engine=new MeowVillageEngine({nowMs:Date.now});
    engine.state.world.inventory.otter_watch=1;
    await page.goto(base+'/clock');
    await page.evaluate(([key,s])=>localStorage.setItem(key,JSON.stringify(s)),[SAVE_STORAGE_KEY,engine.state]);
    await page.goto(base+'/?skipTitle=1');await click('nav_quest');
  }
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  const seen=new Set();
  for(let town=0;town<6;town++){
    const tabs=await page.evaluate(()=>window.__MVL_PILOT__.getButtons().filter(b=>b.id.startsWith('sq_note_')).map(b=>b.id));
    assert.equal(tabs.length,3);
    for(const tab of tabs){
      await click(tab);
      const id=tab.slice(8), quest=SIDE_QUESTS_CATALOG.find(q=>q.id===id);
      seen.add(id);
      const {text,lastY,actionY}=await page.evaluate(id=>{
        const text=window.ink.map(r=>r.label).join('');
        const actionY=window.__MVL_PILOT__.getButtons().find(b=>b.id==='sq_act_'+id).y;
        const reward=window.ink.findIndex(r=>r.label.startsWith('谢礼 ·'));
        const lastY=window.ink.slice(reward).filter(r=>r.y<actionY+15).at(-1)?.y;
        return {text,lastY,actionY};
      },id);
      assert.ok(text.includes(quest.prompt), id+' 截断对白');
      if(quest.rewardSpecialLabel)assert.ok(text.includes(quest.rewardSpecialLabel));
      assert.ok(lastY<=actionY-12,id+' 谢礼紧贴按钮');
      if(id==='sq_bs_bridge')await shot('bridge');
    }
    await click('sq_next_page');
  }
  assert.equal(seen.size,SIDE_QUESTS_CATALOG.length);
  await click('sq_note_sq_rb_watch');await shot('watch');
  const before=await state();
  await click('sq_act_sq_rb_watch');
  const after=await state();
  assert.ok(after.world.completedSideQuests.includes('sq_rb_watch'));
  assert.equal(after.world.inventory.otter_watch??0,0);
  assert.equal(after.world.coins-before.world.coins,85);
  assert.equal(after.paperBalance-before.paperBalance,25);
  assert.equal(after.world.rodLevel,2);
  await shot('reply');
  await click('sq_note_sq_rb_soup');await click('sq_act_sq_rb_soup');await wait('scenic_to_quest');
});
