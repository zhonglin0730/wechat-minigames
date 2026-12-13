import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { checkJourney } from '../scripts/check-journey.ts';

test('all 68 permanent journey boards retain their verified geometry and clear under both greedy strategies',async()=>{
  const actual=checkJourney(0);
  const expected=JSON.parse(await readFile(new URL('../artifacts/journey/level-metrics.json',import.meta.url),'utf8'));
  const structural=(report:typeof actual)=>report.rows.map(({strategies,completed,runsNeedingReshuffle,deadlocks,sampledDeadlockRate,...row})=>row);
  assert.deepEqual(structural(actual),structural(expected));
  assert.equal(actual.completedRuns,68*2);
  assert.equal(expected.passed,true);
  assert.equal(expected.completedRuns,68*52);
  assert.ok(expected.maximumSampledDeadlockRate<=.30);
  assert.ok(expected.maximumAdjacentDeadlockRateChange<=.25);
});
