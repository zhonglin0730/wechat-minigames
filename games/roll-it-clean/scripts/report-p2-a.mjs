import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, mkdirSync, existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {checkBudget} from './wechat-budget.mjs';
import {sha256} from './p1-17-evidence.mjs';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const directory = 'artifacts/commercial/P2-A';
mkdirSync(directory, {recursive: true});
const read = name => JSON.parse(readFileSync(`${directory}/${name}`, 'utf8'));
const output = (name, value) => writeFileSync(`${directory}/${name}`, JSON.stringify(value, null, 2) + '\n');
const compiled = await build({stdin: {contents: "export * from './src/core/cat-collection';export * from './src/analysis/recruitment-proof';", resolveDir: process.cwd()},
  write: false, bundle: true, format: 'esm', platform: 'node'});
const {CAT_COLLECTION_PLAYTEST_V1_1: rules, initialCatCollection, recruitmentPool, proveRecruitmentBound, replayRecruitmentWitness} =
  await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);
const bounds = [false, true].map(prompt => {
  const proof = proveRecruitmentBound(prompt), final = replayRecruitmentWitness(proof);
  assert.equal(proof.maxDraws, prompt ? 10 : 16);
  return {...proof, replay: {ownedCats: final.collection.ownedCats, freeTickets: final.collection.freeTickets,
    duplicateMarks: final.collection.duplicateMarks, consecutiveDuplicates: final.collection.consecutiveDuplicates,
    grantedRequests: Object.keys(final.draws).length, exchanges: Object.keys(final.exchanges).length}};
});
output('bounds.json', bounds);
output('parameters.json', {authority: 'docs/commercial-v1/revision.json#cat_collection', kind: 'v1.1可调整样测基线', rules});
const pools = [0, 3, 10, 20, 40, 70, 100].map(level => {
  const collection = {...initialCatCollection(), highestMainLevelCleared: level}, pool = recruitmentPool(collection);
  return {highestMainLevelCleared: level, poolVersion: pool.poolVersion, normalProbabilities: pool.normalProbabilities,
    nextAchievement: pool.nextAchievement?.id ?? null};
});
const pityPool = recruitmentPool({...initialCatCollection(), highestMainLevelCleared: 100, ownedCats: ['orange', 'black', 'ragdoll'], consecutiveDuplicates: 2});
output('probabilities.json', {normal: pools, pityExample: {ownedPoolCats: ['black', 'ragdoll'], consecutiveDuplicates: 2, probabilities: pityPool.drawProbabilities}});

const baseline = read('baseline.json'), scope = {};
for (const [kind, files] of Object.entries({sources: baseline.protectedSources, evidence: baseline.protectedEvidence})) {
  const changed = Object.entries(files).filter(([path, hash]) => !existsSync(path) || sha256(readFileSync(path)) !== hash).map(([path]) => path);
  scope[kind] = {checked: Object.keys(files).length, changed};
  assert.deepEqual(changed, [], `${kind}开工保护文件改变`);
}
output('scope-comparison.json', scope);

const wechat = await build({entryPoints: ['src/platform/wechat/index.ts'], bundle: true, write: false, metafile: true,
  format: 'iife', platform: 'neutral', target: 'es2020', minify: true});
const bytes = wechat.outputFiles[0].contents, inputs = Object.keys(wechat.metafile.inputs);
const baselineBytes = execFileSync('git', ['show', 'd72452e:games/roll-it-clean/dist-wechat/game.js']);
const budget = await checkBudget('dist-wechat');
const packageData = {...budget, buildMode: 'write:false 内存重打包，不写dist-wechat', baseline: 'd72452e',
  gameJSBytes: bytes.length, baselineGameJSBytes: baselineBytes.length, deltaBytes: bytes.length - baselineBytes.length,
  sha256: sha256(bytes), matchesTrackedBundle: sha256(bytes) === sha256(readFileSync('dist-wechat/game.js')),
  offlineExcluded: inputs.every(path => !/(^|\/)(analysis|diagnostics|tests|scripts)\/|samples\.ts/.test(path)),
  recruitmentNotWired: inputs.every(path => !/(cat-collection|recruitment)\.ts$/.test(path)), wechatInputs: inputs};
assert(packageData.matchesTrackedBundle && packageData.offlineExcluded && packageData.recruitmentNotWired && packageData.deltaBytes === 0, '默认微信包或依赖边界改变');
output('wechat-build.json', packageData);

const methods = {
  parameterAuthority: 'revision.json.cat_collection；测试逐字段对照。源码仅实现有版本的样测基线，不把整份设计规格当运行配置。规则版本变化拒绝旧合同，迁移不属本片。',
  model: '8猫：小橘初始拥有，花花只由completeMainLevel(1)本地整关完成事实直赠；其余6猫按主线最高已通关档永久入池。普通池含已拥有，按当前已开放权重和归一；未开放及两赠猫概率0。',
  integration: '新核心未接任何平台或P1运行入口。completeMainLevel只接受调用方已核实的正式主线整关完成关号；样板sourceProgress、单幕完成、失败、弃局不能作为该事实。此接口不是正式奖励迁移或事件接线。券余额由测试夹具提供，不实现关3券、章券、日券或券迁移。',
  lifecycle: [
    'beginDraw用调用方提供的唯一draw_request_id和来源创建请求，注入random()只取样一次，冻结poolVersion、候选猫、新/重属性和保底属性；准备落盘前不允许对外启动视频。准备本身不扣资源、不计实际抽取。',
    'resolveDraw(ticket默认rewarded，video由合同注入rewarded/dismissed/unavailable)提交一次整条同步替换；扣券、授猫或1印、保底和granted回执一起提交。非完成广告仅结束请求，不动猫/券/印/保底。取消终态不被迟到rewarded推翻，重试视频要用新请求。',
    '同一已接纳请求返回冻结结果；换来源重用ID报冲突。stopped/no-ticket/busy为未接纳，不占用ID。prepared未解决前其他抽取、兑换及进度/赠送返回busy，保持冻结状态；不实现多设备/多实例并发。',
    '准备写失败在本进程保留同ID与候选，只可重试，不授予。授予写失败保留已存prepared，重载补原候选而不重新随机。准备从未成功落盘时不承诺杀进程后恢复该请求。',
    'host.save必须以单次同步替换提交整条合同，false/抛错表示未写入；核心无法替不满足此语义的存储提供原子性。载入未知版本或坏结构报错，不覆盖正式进度或降级空档。',
  ],
  pityAndExchange: '连续两次实际重复后下一次只在已开放未拥有猫中按权重抽；抽中新猫清零。重复+1印，3印可任选已开放未拥有池猫，扣印/授猫/兑换回执同写，赠送/兑换都不清保底。当前池全拥有时两来源停抽，券/印/保底保留；下一成就只读。',
  proof: {
    assumptions: '6池猫全部开放，起始池猫拥有0、印0、保底0；小橘/花花不参与池或证明。票充足，计数仅含已实际兑付抽取；及时兑换指有3印且尚有候选就立即兑换。',
    enumeration: '用真实核心在每个合法权重区间中点执行一次，每个正权重猫都枚举；及时兑换分支枚举所有可选未拥有猫，含可能连续兑换。按6猫拥有位集+印数+保底合并等价状态，递归取所有后继的最大抽数，不用随机样本估计上界。',
    equivalence: '固定全开放规则下未来概率与所有权、印、保底有关；拥有数组顺序、已完成请求历史和充足票余额不影响新请求的候选或上界。每次拥有增加，或在下一次必新前有限增加保底，因此状态图无环。',
    independentCheck: '单测另用新/重复类别独立枚举核对10抽；两条最长见证再用一个持续账本按记录sample回放，逐步核对授予、兑换、印与保底。',
    reasoning: '不兑换：首抽必新，其余5只每只最多3抽，1+5×3=16。及时兑换：10抽至少4新；若4新6重复可兑换2只，若5新5重复可兑换至少1只，故至多10抽。实际穷举与最长见证均达到该上界。',
    limit: '仅为已满足全部解锁、余额和兑换条件时的抽数上界；不跳过关卡，不保证任何日历天数，不推断广告供给、日券供应、留存或收入。',
  },
  boundaries: [
    'D07仅本地合同，无真实广告、账户、服务端、可信随机、跨设备可消费权益或日额。prepared候选可在开发数据中查看，不能用于正式商业抽取。',
    '不实现P2-B图鉴/概率页/陪伴/兑换UI、P2-C每日精选、P2-D永久赠品/券迁移，不改12样板盘面或开始P4。',
    '游戏无UI改动；HTML只是离线验收文档。未测微信真机、低端性能、真实广告或多人并发。无新依赖或资源，默认微信入口未导入新规则及证明工具。',
  ],
};
output('methods.json', methods);
const validation = read('validation/result.json'), tests = read('validation/tests.json');
assert(validation.jobs.length >= 4 && validation.jobs.slice(0, 4).every((job, index) => job.id === ['related-tests', 'tsc', 'check', 'p2-a-tests'][index] && job.exitCode === 0), '四项核心检查未按序通过');
assert(tests.success && tests.numFailedTests === 0, '定向测试未通过');
const items = [
  ['8猫与6池猫、进池档和权重', '做到', 'parameters.json；recruitment.test.ts逐项对照revision.json，含关1直赠和重放。'],
  ['普通/保底归一、未开放0、两赠猫不入池', '做到', 'probabilities.json；recruitment.test.ts的14个主线边界及权重区间测试。'],
  ['随机注入、poolVersion与请求冻结、同请求只授予一次', '做到', 'recruitment.test.ts：同种子重放、Math.random禁入、100次回调、重载、来源冲突、串行冻结与拒写补原结果。'],
  ['免费/视频共保底，取消/不可用不计抽', '做到', 'recruitment.test.ts：两重第三抽必新、0/1/2计数新猫清零、两取消终态及迟到回调。'],
  ['重复1印、3印任选、兑换原子且不清保底', '做到', 'recruitment.test.ts：糯糯可选、锁定/已有/非池拒绝、不足/拒写、同回执重载、保底继承。'],
  ['当前池全拥有停抽并保留券/印/保底', '做到', 'recruitment.test.ts：部分池/全六池停止、零随机/写入、下一目标与再次解锁继承保底。'],
  ['≤16/≤10条件上界与可复现见证', '做到', `bounds.json：不兑换${bounds[0].states}状态、及时兑换${bounds[1].states}状态；全身份分支与兑换选择枚举，持续账本回放及独立类别枚举。`],
  ['固定顺序验收门及methods/边界证据', '做到', `validation/result.json：相关单测→tsc→check→${tests.numPassedTests}项定向测试→报告→报告实渲染；methods.json说明方法与未验证边界。`],
  ['旧证据与12样板坐标保护、微信包开销', '做到', `scope-comparison.json：${scope.sources.checked}个旧源码/配置及${scope.evidence.checked}份旧产物哈希不变；wechat-build.json：game.js ${packageData.gameJSBytes}字节，较d72452e增量${packageData.deltaBytes}，主包${packageData.mainBytes}，预算${packageData.budget}。`],
  ['只做本地合同，无P2-B/C/D、服务端或P4扩量', '做到', '仅新增core规则、analysis离线证明、测试/验收脚本；旧平台入口哈希未变，wechatInputs无离线/样板/新招募模块。'],
  ['真实广告/微信真机/跨设备及低端性能验证', '没做到', '不在P2-A1范围；未把本地测试、Chrome报告检查或内存打包当作这些验收。'],
].map(([requirement, status, evidence]) => ({requirement, status, evidence}));
output('self-acceptance.json', items);

const h = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const list = rows => `<ul>${rows.map(row => `<li>${h(row)}</li>`).join('')}</ul>`;
const table = (headers, rows) => `<div class="table"><table><thead><tr>${headers.map(value => `<th>${h(value)}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(value => `<td>${h(value)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const witness = proof => `<h2>${proof.promptExchange ? '及时兑换' : '不兑换'}：最长${proof.maxDraws}抽</h2><p>枚举${proof.states}状态、${proof.drawBranches}抽取分支、${proof.exchangeBranches}兑换分支；以下为最长见证，sample可直接回放。</p>`
  + table(['抽数', 'sample', '抽中', '实际结果', '抽后兑换', '拥有池猫', '爪印', '保底'], proof.witness.map(step => [step.draw, step.sample, rules.cats.find(cat => cat.id === step.catId).name,
    step.outcome === 'new-cat' ? (step.pityUsed ? '保底新猫' : '新猫') : '重复+1印', step.exchanges.map(id => rules.cats.find(cat => cat.id === id).name).join('、') || '无', step.ownedAfter.length, step.marksAfter, step.pityAfter]));
const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>P2-A1 招募与保底纯规则验收</title><style>
body{max-width:1100px;margin:24px auto;padding:0 16px;font:16px/1.65 system-ui;color:#34281b;background:#fffaf1}h1{font-size:28px}h2{font-size:22px;margin-top:32px}a{color:#005b87}code{overflow-wrap:anywhere}.table{overflow-x:auto}table{border-collapse:collapse;width:100%;min-width:760px;font-size:14px}th,td{text-align:left;vertical-align:top;padding:9px;border-bottom:1px solid #dacbb8}th{background:#f4e8d6;white-space:nowrap}td:nth-child(2){white-space:nowrap}li{margin-bottom:8px}@media(max-width:600px){body{margin:16px auto;padding:0 12px}h1{font-size:24px}}
</style></head><body><h1>P2-A1 招募与保底纯规则</h1><p>本地合同与离线证明。${tests.numPassedTests}项定向测试通过；无游戏UI接线或正式权益。</p><p>game.js ${packageData.gameJSBytes}字节，较d72452e增加${packageData.deltaBytes}字节；主包${packageData.mainBytes}/${packageData.budget}字节。使用内存打包，dist-wechat保持原字节。</p>
<p><a href="validation/result.json">固定顺序验证日志</a> · <a href="self-acceptance.json">逐条自验</a> · <a href="methods.json">方法与边界</a> · <a href="bounds.json">上界及见证JSON</a> · <a href="wechat-build.json">包体与依赖</a> · <a href="scope-comparison.json">旧文件保护</a></p>
<h2>逐条自我验收</h2>${table(['验收项', '状态', '证据'], items.map(item => [item.requirement, item.status, item.evidence]))}
<h2>权威参数与概率</h2><p>${h(methods.parameterAuthority)}</p>${table(['猫咪', 'ID', '获得方式', '主线门槛', '池权重'], rules.cats.map(cat => [cat.name, cat.id, cat.acquisition === 'initial_owned' ? '初始拥有' : cat.acquisition === 'first_clear_direct_grant' ? '首通直赠' : '成就入池', cat.unlockMainLevel, cat.poolWeight]))}<p>部分池与保底的逐猫概率见<a href="probabilities.json">probabilities.json</a>；全六池普通概率25/25/15/15/15/5%，两赠猫始终0。</p>
<h2>事务合同</h2>${list(methods.lifecycle)}<p>${h(methods.pityAndExchange)}</p><p>${h(methods.integration)}</p>
<h2>上界证明的条件与方法</h2><p>${h(methods.proof.assumptions)}</p><p>${h(methods.proof.enumeration)}</p><p>${h(methods.proof.equivalence)}</p><p>${h(methods.proof.independentCheck)}</p><p>${h(methods.proof.reasoning)}</p><p><strong>${h(methods.proof.limit)}</strong></p>${bounds.map(witness).join('')}
<h2>验证边界</h2>${list(methods.boundaries)}<p>未安装answer-me-with-html，使用普通本地HTML组织验收。未安装frontend-quality-loop，文档沿用仓库报告样式，由Chrome检查手机与桌面。</p><p><code>commit message: feat(roll-it-clean): 实现P2-A1招募保底本地规则与上界验证</code></p></body></html>`;
writeFileSync(`${directory}/index.html`, html);
console.log(`P2-A1报告：${tests.numPassedTests}项定向测试，16/10抽上界见证，旧证据哈希不变。`);
