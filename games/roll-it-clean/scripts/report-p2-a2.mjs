import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, mkdirSync, existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {checkBudget} from './wechat-budget.mjs';
import {sha256} from './p1-17-evidence.mjs';
import {auditP2A2Sources} from './p2-a2-scope.mjs';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const directory = 'artifacts/commercial/P2-A2';
mkdirSync(directory, {recursive: true});
const read = name => JSON.parse(readFileSync(`${directory}/${name}`, 'utf8'));
const output = (name, value) => writeFileSync(`${directory}/${name}`, JSON.stringify(value, null, 2) + '\n');
const compiled = await build({stdin: {contents: "export * from './src/core/recruitment';export * from './src/core/cat-collection';export * from './src/analysis/recruitment-proof';", resolveDir: process.cwd()},
  write: false, bundle: true, format: 'esm', platform: 'node'});
const {createRecruitmentLedger, emptyRecruitmentData, CAT_COLLECTION_PLAYTEST_V1_1: rules, LEGACY_PERMANENT_FIRST_RECRUITMENT_GRANT: grant,
  proveRecruitmentBound, replayRecruitmentWitness} = await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);
const bounds = [false, true].map(prompt => {
  const proof = proveRecruitmentBound(prompt), final = replayRecruitmentWitness(proof);
  assert.equal(proof.maxDraws, prompt ? 10 : 16);
  return {...proof, final: {collection: final.collection, draws: Object.keys(final.draws).length, exchanges: Object.keys(final.exchanges).length}};
});
output('bounds.json', bounds);
output('parameters.json', {rules, permanentFirstRecruitmentGrant: grant, authority: 'revision.json.cat_collection与free_recruitment_tickets.permanent_first_recruitment_grant'});

let durable = emptyRecruitmentData(), allow = true, samples = 0;
durable.collection.highestMainLevelCleared = 10;
const host = {random: () => {samples++; return .75;}, save: next => {if (!allow) return false; durable = structuredClone(next); return true;}};
const ledger = createRecruitmentLedger(durable, host), begin = ledger.beginDraw('p2-a2-frozen', 'video'), internal = structuredClone(durable.draws['p2-a2-frozen']);
assert(!('catId' in begin.request) && !('reward' in begin.request));
for (const n of [1, 3, 100]) assert.equal(ledger.completeMainLevel(n), 'ok');
const queued = structuredClone(durable);
assert.deepEqual(queued.pendingMainLevels, [1, 3, 100]); assert.equal(queued.collection.highestMainLevelCleared, 10);
allow = false; const failed = ledger.resolveDraw('p2-a2-frozen', 'rewarded');
assert.equal(failed.status, 'write-failed'); assert(!('catId' in failed.request)); assert.deepEqual(durable, queued);
allow = true;
const cold = createRecruitmentLedger(durable, {...host, random: () => {throw Error('冷恢复不得重抽');}}), resolved = cold.resolveDraw('p2-a2-frozen', 'rewarded');
assert.equal(resolved.request.catId, internal.catId); assert.equal(durable.collection.highestMainLevelCleared, 100);
assert.equal(durable.collection.freeTickets, 1); assert(durable.collection.ownedCats.includes('calico'));
const final = structuredClone(durable);
for (let i = 0; i < 100; i++) {assert.deepEqual(cold.resolveDraw('p2-a2-frozen', 'rewarded'), resolved); assert.equal(cold.completeMainLevel(3), 'ok');}
assert.deepEqual(durable, final); assert.equal(samples, 1);
output('queue-witness.json', {beginPublic: begin, preparedInternal: internal, queued, failedPublic: failed, resolvedPublic: resolved, final, randomCalls: samples, repeatedCallbacks: 100});

const sources = auditP2A2Sources();
const baseline = read('baseline.json'), evidenceChanged = Object.entries(baseline.protectedEvidence)
  .filter(([path, hash]) => !existsSync(path) || sha256(readFileSync(path)) !== hash).map(([path]) => path);
assert.deepEqual(evidenceChanged, [], 'P1/P2-A旧证据未保持原字节');
const scope = {...sources, evidenceFilesChecked: Object.keys(baseline.protectedEvidence).length, evidenceChanged};
assert(scope.sampleCoordinatesUnchanged.length >= 10);
output('scope-comparison.json', scope);

const wechat = await build({entryPoints: ['src/platform/wechat/index.ts'], bundle: true, write: false, metafile: true,
  format: 'iife', platform: 'neutral', target: 'es2020', minify: true});
const bytes = wechat.outputFiles[0].contents, inputs = Object.keys(wechat.metafile.inputs), verified = read('runtime/wechat-build.json');
const baselineBytes = execFileSync('git', ['show', '2fd1f87:games/roll-it-clean/dist-wechat/game.js']);
const oldBudget = await checkBudget('dist-wechat'), mainBytes = oldBudget.mainBytes - readFileSync('dist-wechat/game.js').length + bytes.length;
const packageData = {...oldBudget, mainBytes, totalBytes: mainBytes + oldBudget.subpackages.reduce((n, row) => n + row.bytes, 0),
  baseline: '2fd1f87', baselineGameJSBytes: baselineBytes.length, gameJSBytes: bytes.length, deltaBytes: bytes.length - baselineBytes.length, sha256: sha256(bytes),
  buildMode: '真实构建并跑微信桩后恢复旧产物；再以write:false比对已验证构建', matchesVerifiedBundle: sha256(bytes) === verified.sha256,
  offlineExcluded: inputs.every(path => !/(^|\/)(analysis|diagnostics|tests|scripts)\/|samples\.ts/.test(path)),
  recruitmentWired: ['cat-collection', 'recruitment'].every(name => inputs.includes(`src/core/${name}.ts`)), wechatInputs: inputs};
assert(packageData.matchesVerifiedBundle && packageData.offlineExcluded && packageData.recruitmentWired);
assert.equal(packageData.mainBytes, verified.mainBytes); assert(packageData.mainBytes < packageData.budget);
output('wechat-build.json', packageData);
const validation = read('validation/result.json'), tests = read('validation/tests.json');
assert(validation.jobs.length >= 8 && validation.jobs.slice(0, 8).every(job => job.exitCode === 0)); assert(tests.success && tests.numFailedTests === 0);
const methods = {
  authority: '规则逐字段核对revision.json的cat_collection与永久关3券。只实现关3首通1券、max_per_account=1的单机合同；章券/日券未实现。',
  identity: '默认正式levels的onComplete是真实单幕整关清空，将level_completed/首次bests事实交给同一完成适配；多幕只有whole-run末幕的level_completed且firstComplete=true才调用completeMainLevel(index+1)。多幕正式档位为mainIdentity.progressSlot，样板/fixture/其他槽与baseline入口均无招募账本，不用sourceProgress或幕内几何ID当主线关号。正式多幕接线由真实盘面测试验证，当前平台可玩内容仍为旧1–20和原样板。',
  queue: [
    'completeMainLevel先把唯一关号合并到pendingMainLevels；无prepared则在同次替换中推进最高关、关1赠花花、关3发券并置firstRecruitmentTicketGranted。较高关事实不推断低关赠品。重复完成与已排队事实不重复写入。',
    'prepared期间只持久化队列，highestMainLevelCleared/所有权/券/奖池均保持冻结；成功排队返回ok，另一个抽取/兑换仍busy。resolveDraw的rewarded/dismissed/unavailable终态在同次提交中清队列并补进度和赠品；取消仍不授予抽卡结果。',
    'Progress.version=3追加recruitmentData.version=2；招募准备、授予、完成队列与wholeProgress/challengeState/continueData使用原存储键的一次同步整条替换，不分键先标首通再发赠品。两平台仍使用既有同步存储适配。',
    '主线完成拒写时不提交整关半档，关号保留在当前实例completionIntents；所有Progress保存经recruitment.flush合并重试事实，避免firstComplete已在内存消耗后丢掉赠品。grant拒写保留已存prepared+队列，重载补原结果，不取新随机。持续拒写且杀进程，只能恢复最后成功快照，未提交的新操作不能承诺跨进程保留。',
  ],
  visibility: 'beginDraw、同ID重放、拒写回包及state().data.draws只在phase=granted时包含catId/reward；prepared和dismissed/unavailable都剔除。Product公开progress移除原始recruitmentData，单独暴露已脱敏recruitment。内部save参数保留候选供恢复；P2-B必须消费此公开视图，视频只能在准备保存成功后启动。D07本地档可被开发工具读取，不声称客户端存储或随机可信。',
  persistence: '仅recruitmentData字段确实缺失时初始化新合同，不据旧数字bests推发历史猫券。已存在字段为null/坏结构、未知版本/规则时阻止所有写入，不用空档覆盖。A1无正式存档接线，本片不迁移其version=1内存合同，也不实现P2-D历史权益迁移。',
  proof: '保留P2-A1同随机/同请求/保底/兑换/全拥有停抽回归；离线证明通过host.save捕获内部快照，不能为证明重新开放UI原始候选。六池全开放、0拥有/0印/0保底且资源足够下，不兑换16抽、及时兑换10抽；不保证任何日历天数。',
  performance: '无每帧账本写入或随机取样；仅既有输入/保存/完成及招募动作触发同步替换。无新资源/SDK；game.js体积与主包预算见wechat-build.json。未测微信真机及低端设备耗时，历史draw回执随本地操作累积，本片不预建裁剪/云同步机制。',
  validation: '相关旧回归→tsc→check→P2-A/A2定向→Web构建→Chrome既有全流程→微信构建/四组桩→恢复旧证据→报告→Chrome报告320/390/1280实渲染。旧validate-p2-a.mjs为本门兼容入口，只写P2-A2目录；P2-A1旧报告保持原字节。',
  boundaries: ['D07仍为单实例单机本地合同，无真实广告、云账号、服务端或跨设备可消费正式权益。',
    '无P2-B图鉴/招募UI、章券/日券、历史奖励迁移、P4或12样板坐标修改；离线证明未进默认微信包。',
    '微信真机、低端设备性能、Cocos编辑器、真实广告与生产部署没做到；Chrome及API桩不能代替这些验收。'],
};
output('methods.json', methods);
const items = [
  ['关1花花与关3永久券幂等', '通过', 'recruitment-integration：各100次、冷恢复、耗券后重放、规则逐字段对照；章20/40等不额外发券。'],
  ['主线level_completed且firstComplete推进及池资格', '通过', '产品真实清空默认1–3和正式两幕；中间幕/退出/已存完成恢复/重玩不补发，关3开放墨墨资格。'],
  ['样板/fixture槽隔离', '通过', '三种非主线槽index=99清空不创建招募档；scope-comparison核对12样板原坐标。'],
  ['prepared及写失败不丢已完成事实', '通过', '持久化pendingMainLevels；三种终态+重载、直接完成/排队/授予拒写与保存重试。queue-witness记录固定候选和补记。'],
  ['视频前公开结果隐藏', '通过', '两来源、同ID100次、拒写与取消终态均无catId/reward；Product移除原始存档字段；granted才可读。'],
  ['同请求/保底/兑换及16/10上界回归', '通过', `旧64规则+3证明回归保留，新增${tests.numPassedTests - 67}项；bounds.json重放全部最长见证。`],
  ['整条同步存档、坏档/未知版本不覆盖', '通过', '两平台真实适配往返；原存储键追加version=2合同，坏档阻止开局及设置写入；不推发旧档历史权益。'],
  ['新旧验收门与旧证据保护', '通过', `${scope.evidenceFilesChecked}份既有产物哈希一致；P2-A兼容入口指向A2门，methods/日志/逐条表在本目录。`],
  ['微信包体、预算及离线工具排除', '通过', `game.js ${packageData.gameJSBytes}字节，较2fd1f87增加${packageData.deltaBytes}；主包${packageData.mainBytes}/${packageData.budget}字节；当前构建四组桩已验证。`],
  ['真人/微信真机/低端性能与真实广告', '未验证', '超出本片范围；本地合同通过不代表正式账号事务、广告链路或真机性能完成。'],
].map(([requirement, status, evidence]) => ({requirement, status, evidence}));
output('self-acceptance.json', items);
const h = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const list = rows => `<ul>${rows.map(row => `<li>${h(row)}</li>`).join('')}</ul>`;
const table = (headers, rows) => `<div class="table"><table><thead><tr>${headers.map(value => `<th>${h(value)}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(value => `<td>${h(value)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
writeFileSync(`${directory}/index.html`, `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>P2-A2 主线完成与关3券验收</title><style>
body{max-width:1100px;margin:24px auto;padding:0 16px;font:16px/1.65 system-ui;color:#34281b;background:#fffaf1}h1{font-size:28px}h2{font-size:22px;margin-top:32px}a{color:#005b87}code,p,li{overflow-wrap:anywhere}.table{overflow-x:auto}table{border-collapse:collapse;width:100%;min-width:760px;font-size:14px}th,td{text-align:left;vertical-align:top;padding:9px;border-bottom:1px solid #dacbb8}th{background:#f4e8d6;white-space:nowrap}td:nth-child(2){white-space:nowrap}li{margin-bottom:8px}@media(max-width:600px){body{margin:16px auto;padding:0 12px}h1{font-size:24px}}
</style></head><body><h1>P2-A2 主线完成与关3券</h1><p>单机本地合同，无游戏UI改动。${tests.numPassedTests}项招募定向测试通过；默认主线、两幕完成、存档、Chrome全流程与微信API桩均已验证。</p><p>game.js ${packageData.gameJSBytes}字节，较2fd1f87增加${packageData.deltaBytes}字节；主包${packageData.mainBytes}/${packageData.budget}字节。旧P1/P2-A证据和dist-wechat已恢复原字节。</p>
<p><a href="validation/result.json">验收顺序与日志</a> · <a href="self-acceptance.json">逐条自验</a> · <a href="methods.json">方法与边界</a> · <a href="queue-witness.json">排队与拒写见证</a> · <a href="wechat-build.json">包体与依赖</a> · <a href="scope-comparison.json">旧文件保护</a> · <a href="protection.json">恢复检查</a> · <a href="../P2-A/index.html">原P2-A1报告</a></p>
<h2>逐条自我验收</h2>${table(['验收项', '状态', '证据'], items.map(item => [item.requirement, item.status, item.evidence]))}
<h2>主线完成与存档</h2><p>${h(methods.authority)}</p><p>${h(methods.identity)}</p>${list(methods.queue)}<p>${h(methods.persistence)}</p>
<h2>公开结果边界</h2><p>${h(methods.visibility)}</p>${table(['阶段', '公开结果', '内账状态'], [['beginDraw / prepared', '隐藏猫与reward', '候选已冻结'], ['主线完成排队', '隐藏猫与reward', '只存关号，奖池不变'], ['resolveDraw拒写', '隐藏猫与reward', '原prepared与队列不变'], ['granted', '公开已授予猫与reward', '抽卡及排队赠品同次提交'], ['dismissed / unavailable', '始终隐藏候选', '只补主线进度与赠品']])}
<h2>旧合同上界回归</h2><p>${h(methods.proof)}</p><p>不兑换：${bounds[0].maxDraws}抽，${bounds[0].states}状态；及时兑换：${bounds[1].maxDraws}抽，${bounds[1].states}状态。完整结果见<a href="bounds.json">bounds.json</a>。</p>
<h2>验证与开销</h2><p>${h(methods.validation)}</p><p>${h(methods.performance)}</p><p><a href="runtime/browser-result.json">Chrome全流程结果</a> · <a href="runtime/wechat-result.json">微信四组桩结果</a> · <a href="validation/tests.json">定向测试明细</a></p>
<h2>验证边界</h2>${list(methods.boundaries)}<p>answer-me-with-html与frontend-quality-loop未安装，使用普通HTML报告并以Chrome实渲染检查。</p><p>未执行Git写操作。<code>commit message: feat(roll-it-clean): 接通主线首通招募账本与关3永久券</code></p></body></html>`);
console.log(`P2-A2报告：${tests.numPassedTests}项招募测试；game.js ${bytes.length}字节（+${packageData.deltaBytes}）；旧证据${scope.evidenceFilesChecked}份不变。`);
