import assert from 'node:assert/strict';
import { MeowVillageEngine } from '../src/core/engine.ts';
import { solvePlacementPuzzle } from '../src/core/solver.ts';
import { SAVE_STORAGE_KEY } from '../src/platform/storage.ts';
import { runCanvasChecks } from './browser-canvas-checks.mjs';

function riverbendSave(cleared) {
  let now = Date.now() - 3 * 3_600_000;
  const engine = new MeowVillageEngine({nowMs: () => now});
  engine.startTrip();
  now += 95_000;
  engine.settleActiveTrip();
  engine.startTrip({townId:'riverbend',charmId:'notebook',durationHours:2});
  now += 2 * 3_600_000 + 1000;
  assert.equal(engine.settleActiveTrip().discoveredBondCatId,'momo');
  if (cleared) {
    engine.chooseBondAct1('momo','dry_photo');
    engine.startBondPuzzle('momo');
    const puzzle = engine.getPuzzleById(engine.state.activeAttempt.puzzleId);
    for (const p of solvePlacementPuzzle(puzzle).solutions[0]) {
      engine.placeBoatPiece(p.pieceId,p.rotation,p.anchor);
    }
    assert.equal(engine.submitBoatAttempt().won,true);
    engine.closeBoatGame();
  }
  return engine.state;
}

await runCanvasChecks('momo-bond', async ({page,base,width,wait,click,shot,state}) => {
  async function openBond(cleared) {
    await page.goto(base+'/clock');
    await page.evaluate(([key,save]) => localStorage.setItem(key,JSON.stringify(save)),[SAVE_STORAGE_KEY,riverbendSave(cleared)]);
    await page.goto(base+'/?skipTitle=1&hour=11&weather=clear');
    await page.waitForFunction(() => window.__MVL_ASSETS_READY__);
    // 从普通入口打开名册；触区检查在本场专项覆盖的三幕中执行。
    for (const id of ['open_cat_modal','roster_pick_momo','roster_confirm_partner']) {
      await wait(id);
      assert.equal(await page.evaluate(id => window.__MVL_PILOT__.clickControl(id),id),true);
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    }
  }
  await openBond(false);
  await wait('bond_act1_choice_0');
  await shot('1-photo');
  const choice = width === 320 ? 1 : 0;
  await click('bond_act1_choice_'+choice);
  await wait('bond_start_puzzle');
  assert.equal((await state()).bondQuests.momo.chosenAct1OptionId,choice ? 'dry_photo' : 'compare_rail');
  await shot('2-cargo');
  await click('bond_start_puzzle');
  assert.ok((await state()).activeAttempt);
  await openBond(true);
  await wait('bond_complete_recruit');
  await shot('3-invite');
  const before = (await state()).paperBalance;
  await click('bond_complete_recruit');
  const done = await state();
  assert.ok(done.recruitedCatIds.includes('momo'));
  assert.equal(done.paperBalance,before+25);
});
