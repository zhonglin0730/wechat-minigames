import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';
import {MeowVillageEngine} from '../src/core/engine.ts';

const offline=process.argv.includes('--offline');
await runCanvasChecks('hill-telescope',async({base,page,state,click,shot,wait})=>{
  await page.clock.setFixedTime(new Date(offline?'2026-11-28T11:30:00+08:00':'2026-11-28T20:30:00+08:00'));
  if(offline){
    await page.context().setOffline(true);
    const url=new URL('../artifacts/courtyard-life/play.html',import.meta.url);
    url.search='?yard=hill-telescope&weather=clear';await page.goto(url.href);
  }else{
    await page.goto(base+'/?map=1&weather=clear');
    await click('map_town_starhill');await click('map_go_town');
  }
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  await click('scenic_spot_sh_obs');await shot(offline?'day-dome':'night-dome');
  await click(offline?'scope_glass':'scope_look');await shot(offline?'day-lens':'night-lens');
  await click('scope_close');await click('scenic_spot_sh_obs');
  assert.equal(await page.evaluate(()=>window.__MVL_PILOT__.getButtons().find(b=>b.id==='scope_look').label),'凑近镜筒');
  await click('scope_play');
  const att=(await state()).activeObserveAttempt;
  const engine=new MeowVillageEngine({nowMs:()=>Date.now()});
  const puzzle=engine.getObservePuzzleById(att.puzzleId);
  for(const round of puzzle.rounds)await click('obs_opt_'+round.correctIndex);
  assert.equal((await state()).activeObserveAttempt.correctCount,3);
  await click('obs_exit');await wait('scenic_spot_sh_obs');
});
