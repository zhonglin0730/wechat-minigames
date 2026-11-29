import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';
await runCanvasChecks('neighbor-chat',async({base,page,click,shot,state,wait})=>{
  const file=process.argv.includes('--offline');
  if(file)await page.context().setOffline(true);
  await page.addInitScript(()=>{
    const canvas=CanvasRenderingContext2D.prototype;
    const fill=canvas.fillText,clear=canvas.clearRect;
    canvas.clearRect=function(...args){if(this.canvas.id==='game')window.spokenLines=[];return clear.apply(this,args);};
    canvas.fillText=function(label,x,y,...args){
      if(this.canvas.id==='game' && window.spokenLines && this.fillStyle==='#354435'){
        const m=this.measureText(label);
        window.spokenLines.push({label,left:x-m.actualBoundingBoxLeft,right:x+m.actualBoundingBoxRight,bottom:y+m.actualBoundingBoxDescent});
      }
      return fill.call(this,label,x,y,...args);
    };
  });
  if(file)await page.goto(new URL('../artifacts/courtyard-life/bakery.html',import.meta.url).href);
  else{
    await page.goto(base+'/?yard=directory&fresh=1');await click('npc_dir_town_wheatfield');await click('npc_dir_visit_npc_mole');
  }
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  if(file)await click('town_npc_npc_mole');
  await wait('npc_talk_btn');await shot('hello');
  const before=await state();
  for(let i=0;i<7;i++){
    await click('npc_talk_btn');
    const {lines,b}=await page.evaluate(()=>({lines:window.spokenLines,b:window.__MVL_PILOT__.getButtons().find(b=>b.id==='npc_talk_btn')}));
    assert.ok(lines.length);
    assert.ok(lines.every(l=>l.left>=0 && l.right<=page.viewportSize().width && l.bottom+6<=b.y));
    if(i===3)await shot('story');
  }
  assert.equal((await state()).paperBalance,before.paperBalance+4);
  await click('npc_tab_quest');await click('npc_tab_chat');await wait('npc_talk_btn');
  await click('npc_tab_gift');await click('close_npc_modal');await wait('npc_talk_btn');
  await click('close_npc_modal');await wait('town_npc_npc_mole');
});
