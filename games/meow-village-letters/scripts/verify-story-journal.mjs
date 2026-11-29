import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';
import {EXPEDITION_STORIES_CATALOG as catalog} from '../src/content/open-world.ts';
import {WORLD_TOWNS_MAP} from '../src/content/catalog.ts';
import {SAVE_STORAGE_KEY} from '../src/platform/storage.ts';
import {MeowVillageEngine} from '../src/core/engine.ts';

await runCanvasChecks('story-journal',async ({base,page,click,shot,state,wait}) => {
  await page.addInitScript(()=>{
    const ctx=CanvasRenderingContext2D.prototype, clear=ctx.clearRect, paint=ctx.fillText;
    ctx.clearRect=function(...args){if(this.canvas.id==='game')window.ink=[];return clear.apply(this,args);};
    ctx.fillText=function(txt,x,y,...args){
      if(this.canvas.id==='game')window.ink?.push({txt,y});
      return paint.call(this,txt,x,y,...args);
    };
  });
  const file=process.argv[2];
  if(file){await page.context().setOffline(true);await page.goto(file);}
  else {
    await page.goto(base+'/?skipTitle=1');await click('nav_quest');await click('quest_tab_stories');
    await shot('empty');await click('go_expedition_from_quest');await wait('map_town_riverbend');
    const engine=new MeowVillageEngine({nowMs:Date.now});
    engine.state.activeCatId='xiaoju';
    for(const town of WORLD_TOWNS_MAP){
      for(let i=0;i<4;i++){
        engine.state.world.stamina=10;
        assert.ok(engine.goTownExpedition(town.id).report.isNewStory);
      }
    }
    engine.state.activeCatId='momo';
    delete engine.state.world.storyDiscoverers[engine.state.world.discoveredStories[0]];
    await page.evaluate(([key,s])=>localStorage.setItem(key,JSON.stringify(s)),[SAVE_STORAGE_KEY,engine.state]);
    await page.reload();await click('nav_quest');await click('quest_tab_stories');
  }
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);await wait('story_next_page');
  const before=await state(), ids=before.world.discoveredStories.slice().reverse();
  assert.equal(ids.length,file?2:24);
  for(const [i,id] of ids.entries()){
    const story=catalog.find(s=>s.id===id);
    const ink=await page.evaluate(()=>window.ink);
    const text=ink.map(r=>r.txt).join('');
    assert.ok(text.includes(story.title),id);
    assert.ok(text.includes(story.body.replaceAll('{cat}',before.world.storyDiscoverers?.[id]?'小橘':'小猫')),id);
    const reward=ink.find(r=>r.txt.startsWith('初次发现 ·'));
    const footer=await page.evaluate(()=>window.__MVL_PILOT__.getButtons().find(b=>b.id==='story_next_page').y);
    assert.ok(reward.y<=footer-12);
    if(!i)await shot(file?'sample':'collected');
    await click('story_next_page');
  }
  await click('story_prev_page');await click('story_next_page');
  assert.equal((await state()).paperBalance,before.paperBalance);
  assert.deepEqual((await state()).world.discoveredStories,before.world.discoveredStories);
});
