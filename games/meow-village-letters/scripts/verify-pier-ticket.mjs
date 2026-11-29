import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';

await runCanvasChecks('pier-ticket',async({page,time,click,shot,state,wait})=>{
  await time('28T08:30:00');
  await page.context().setOffline(true);
  await page.goto(new URL('../artifacts/courtyard-life/pier.html',import.meta.url).href);
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  await wait('pier_buy_ticket');
  const before=(await state()).world;
  await shot('counter');
  await click('pier_buy_ticket');
  const bought=(await state()).world;
  assert.equal(bought.coins,before.coins-40);
  assert.equal(bought.islands.tickets,before.islands.tickets+1);
  await page.waitForTimeout(3200);await shot('ticket');
  await click('pier_board');await wait('island_return');
  const boarded=(await state()).world;
  assert.equal(boarded.islands.tickets,before.islands.tickets);
  assert.equal(boarded.islands.day.visits,1);
  assert.equal(boarded.islands.active.islandId,bought.islands.day.islandId);
});
