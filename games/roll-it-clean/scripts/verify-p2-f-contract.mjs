import assert from 'node:assert/strict';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {runtime, sourceCalculation, probabilityTables, lastCatGate, stoppedPool, exchangeAndReplay, migrationCoexistence, freeFlow, SAMPLE_PARAMETERS} from './p2-f-contract.mjs';
import {legacyScan, resourceWriters} from './p2-f-source-audit.mjs';
import {auditP2FSources} from './p2-f-scope.mjs';

const root = 'artifacts/commercial/P2-F'; mkdirSync(root, {recursive: true});
const output = (name, value) => writeFileSync(`${root}/${name}`, JSON.stringify(value, null, 2) + '\n');
const m = await runtime(), r = JSON.parse(readFileSync('docs/commercial-v1/revision.json', 'utf8'));
assert.deepEqual(m.CAT_COLLECTION_PLAYTEST_V1_1.cats.map(c => [c.id, c.unlockMainLevel, c.poolWeight]), r.cat_collection.cats.map(c => [c.id, c.unlock_main_level, c.pool_weight]));
output('scope-comparison.json', auditP2FSources()); output('sample-parameters.json', SAMPLE_PARAMETERS);
output('resource-sources.json', sourceCalculation(m)); output('resource-writers.json', resourceWriters());
const tables = probabilityTables(m); output('probabilities.json', tables);
const csv = [['阶段', ...tables.normal[0].cats.map(c => c.name), '开放总权重'], ...tables.normal.map(row => [row.stage, ...row.cats.map(c => c.disclosedPercent.toFixed(2)), row.totalWeight])];
writeFileSync(`${root}/probabilities.csv`, '\uFEFF' + csv.map(row => row.join(',')).join('\n') + '\n');
output('last-cat-gate.json', lastCatGate(m));
output('all-owned-stop.json', [0, 3, 10, 20, 40, 70, 100].map(n => stoppedPool(m, n)));
output('duplicate-exchange.json', exchangeAndReplay(m));
output('migration-coexistence.json', [false, true].map(known => migrationCoexistence(m, known)));
output('legacy-scan.json', legacyScan());
output('bounds.json', [false, true].map(prompt => {const proof = m.proveRecruitmentBound(prompt), replay = m.replayRecruitmentWitness(proof); return {...proof, replay,
  assumptions: '六池全开放，起始0池猫/0印/0保底、资源足够；及时兑换指有3印且仍有未拥有候选就兑换。不是解锁前抽数或日历供应保证。'};}));
output('free-flow-samples.json', SAMPLE_PARAMETERS.seedValues.flatMap(seed => [[false, true], [true, true], [false, false]].map(([progressive, prompt]) => freeFlow(m, seed, progressive, prompt))));
output('revision-check.json', {authority: 'revision.json', conflicts: [], runtimeChanged: false,
  d01d02: '沿用建议默认，待钟麟确认；本片不改变政策', parameters: SAMPLE_PARAMETERS});
console.log('P2-F合同证据：6+4来源、202门禁、127保底条件、七阶段停抽、100次重放、迁移并存、v1.0扫描、≤16/≤10与12条种子流程。');
