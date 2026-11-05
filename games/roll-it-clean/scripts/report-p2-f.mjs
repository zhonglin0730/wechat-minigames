import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync, existsSync, readdirSync} from 'node:fs';
import {build} from 'esbuild';
import {checkBudget} from './wechat-budget.mjs';
import {sha256} from './p1-17-evidence.mjs';
import {auditP2FSources} from './p2-f-scope.mjs';

const root = 'artifacts/commercial/P2-F', read = name => JSON.parse(readFileSync(`${root}/${name}`, 'utf8'));
const output = (name, value) => writeFileSync(`${root}/${name}`, JSON.stringify(value, null, 2) + '\n');
const tests = read('validation/tests.json'), validation = read('validation/result.json'), baseline = read('baseline.json');
assert(tests.success && tests.numFailedTests === 0);
assert(validation.jobs.length >= 21 && validation.jobs.slice(0, 21).every(j => j.exitCode === 0));
const evidenceChanged = Object.entries(baseline.protectedEvidence).filter(([path, hash]) => !existsSync(path) || sha256(readFileSync(path)) !== hash).map(([path]) => path);
assert.deepEqual(evidenceChanged, []); assert(read('protection.json').unchanged);
output('scope-comparison.json', {...auditP2FSources(), evidenceFilesChecked: Object.keys(baseline.protectedEvidence).length, evidenceChanged});
const compiled = await build({entryPoints: ['src/platform/wechat/index.ts'], bundle: true, write: false, metafile: true, format: 'iife', platform: 'neutral', target: 'es2020', minify: true});
const bytes = compiled.outputFiles[0].contents, inputs = Object.keys(compiled.metafile.inputs), verified = read('runtime/wechat-build.json');
const previous = execFileSync('git', ['show', '2498556:games/roll-it-clean/dist-wechat/game.js']), restored = readFileSync('dist-wechat/game.js'), old = await checkBudget('dist-wechat');
const pack = {...verified, baseline: '2498556', baselineGameJSBytes: previous.length, baselineSHA256: sha256(previous),
  gameJSBytes: bytes.length, deltaBytes: bytes.length - previous.length, sha256: sha256(bytes),
  mainBytes: old.mainBytes - restored.length + bytes.length, restoredDistBytes: restored.length, restoredDistSHA256: sha256(restored),
  matchesVerifiedBundle: sha256(bytes) === verified.sha256 && sha256(readFileSync(`${root}/runtime/game.js`)) === verified.sha256,
  offlineExcluded: inputs.every(path => !/(^|\/)(analysis|diagnostics|tests|scripts)\/|samples\.ts/.test(path)), wechatInputs: inputs,
  policy: '捕获本次真实构建及桩使用的runtime/game.js后，保护器恢复开工两端dist与clay-package；write:false再次核对，不拿恢复包冒充新构建。'};
assert.equal(previous.length, 114922); assert.equal(sha256(previous), '1ebb4b6e28baab33f5821c2543ff68fc3500740965f076bd67a44f0d6b6a60b0');
assert.equal(pack.restoredDistSHA256, pack.baselineSHA256); assert.equal(pack.mainBytes, verified.mainBytes);
assert(pack.matchesVerifiedBundle && pack.offlineExcluded && pack.mainBytes < pack.budget); output('wechat-build.json', pack);
const targeted = tests.testResults.filter(file => file.name.endsWith('/p2-f.test.mjs')).reduce((n, file) => n + file.assertionResults.length, 0);
const source = read('resource-sources.json'), probability = read('probabilities.json'), samples = read('free-flow-samples.json'), scan = read('legacy-scan.json');
const attempts = existsSync(`${root}/attempts`) ? readdirSync(`${root}/attempts`).map(name => {
  const result = read(`attempts/${name}/validation/result.json`);
  return {directory: `attempts/${name}`, status: result.status, errors: result.errors, result: `attempts/${name}/validation/result.json`, log: `attempts/${name}/validation/full.log`};
}) : []; output('attempt-summary.json', attempts);
assert.deepEqual(read('bounds.json').map(b => b.maxDraws), [16, 10]);
assert.equal(source.afterDaily.recruitment.collection.freeTickets, 10); assert.equal(probability.conditional.length, 127);
assert.deepEqual(scan.runtimeHits, []); assert.equal(read('last-cat-gate.json').checks.length, 202);
const unverified = [
  {item: '真实广告与频控', status: '未通过', reason: '招募视频默认not-integrated；这里只测试rewarded/dismissed/unavailable合同，不代表有广告可供给、真实完播或频控。', next: 'P3真实账号/广告接入及真机录像'},
  {item: '服务端日券与归日', status: '未通过', reason: 'createLocalServerAccept使用设备日期模拟首次接纳；四个日标签为注入数据，没有服务端时间凭证。D02建议默认不变。', next: 'P3-E权威首次接纳日、跨午夜/离线/双设备事务'},
  {item: '权威抽取与平台适用要求', status: '未通过', reason: '样测用LCG32注入随机，运行平台仍为本地Math.random接线；不是正式平台抽取或合规验收。', next: 'D06核实随机奖励/概率公示适用要求；P3-D权威事务'},
  {item: '100/120关实际内容', status: '未通过', reason: '正式入口仍20关，12样板未改。100关门禁、后章券和赠品只做离线合同；120章券明确不计本片6+4来源。', next: 'P4独立内容生产与逐关求解/视觉验收'},
  {item: '供应方差与真实玩家天数', status: '未通过', reason: '四个种子、12条条件流程用于复现与对照，不是随机总体样本；未测玩家达标频率、留存、重试耗时或供应分布。', next: '正式内容、服务端和玩家样本就绪后另测；不得换算保证历时或保证抽数'},
  {item: '跨进程/跨设备经济事务', status: '未通过', reason: 'D07仍为单实例本地整档替换；拒写且杀进程只保证最近成功档，不代表P3事务完成。', next: 'P3账户与服务器幂等/并发/拒写恢复'},
  {item: '微信真机、低端性能与Cocos', status: '待真机', reason: 'Chrome与微信API桩已跑，微信真机、低端P95/帧率/内存及Cocos编辑器未运行。审计工具不进运行包，game.js增量0。', next: '对应设备和编辑器验收'},
  {item: '样测参数与D01/D02最终政策', status: '未通过', reason: 'Mika建议默认，待钟麟确认；本片按已授权样测继续，不更改既有兼容与首次接纳日政策。', next: '钟麟后续调整参数时重跑本门；以revision为准并记录差异'},
]; output('unverified.json', unverified);
const methods = {
  '规则与目标': 'revision.json为准据，已读backlog P2-A至F、旧经济废除说明和design-principles。没有发现需修复的运行实现冲突；src全原字节。收集与外观不设精通门槛，不加条数或等待。',
  '样测来源口径': `${source.parameters.authority}。关3首券1 + 20/40/60/80/100章券各1 = 6；另计最多4个达标日，每日两不同集合1券 = 来源上限10。${source.parameters.boundary}`,
  '日券身份': '只在完整关完成后登记内容集合；主线、重玩、精选共用集合排重。关3开放可回看同日事实；[account,completionDay,daily_two_distinct_ticket]每天只给一次。题日冻结与奖日首次接纳分离；真实服务端留P3-E。',
  '券与印来源消耗': 'AST枚举赋值/自增/对象字段，逐点核对永久首券、章券、日券、重复+1印、券抽扣1、兑换扣3。A2关3券与D永久回执共享防重标记。视频只给额外抽取机会，不发券；取消/不可用不改资源或保底。',
  '门禁证明': '0–100每个整数进度、普通与保底两种状态，共202组。检查糯糯普通/保底/实际权重及概率；对每个正权重候选区间取中点，再检查0和1−EPSILON边界并通过真实ledger抽取。未到100始终0，不可兑换；100才进池。',
  '概率公示': probability.disclosure + probability.rounding,
  '幂等与停抽': '首通[account,permanentMainId]、章券[account,chapterId,rewardKind]、日券[account,completionDay,daily_two_distinct_ticket]、抽取[account,draw_request_id]；本地account固定，抽取/兑换ID为本档映射键。首通/章券/日券、抽取及兑换均100次重放；七阶段全拥有时票/印/保底保留，RNG、保存和视频host均0次。赠送与兑换不清保底。',
  '迁移并存': '使用P2-D真实旧20关fixture，另加明确标记的未知coins/pawMarks/oldWallet字段。无已有账本与已有账本两种状态均冷载0写入、100次正常保存不重复补券。未知字段保存在legacyUnmappedFields与P2-D迁移回执；已知猫/券/印/保底保留。再加入真实settleDailyTickets生成的日券回执和已拥有固定槽，100次仍并存。不是仓库外实际账户审计。',
  '可复现流程': 'LCG32固定种子1/2/43/20261106，每个种子执行留券到100并及时兑换、随进度用券并及时兑换、留券到100不兑换三种流程。每种实际生成6+4来源；不向随机源请求正式平台抽取。种子2的不兑换对照可出现10券用完仍未集齐。样测不估计总体概率、供应方差或真实天数。',
  '条件上界': '沿用P2-A逐身份正权重分支与全部兑换选择枚举、按拥有位集/印/保底合并状态，并用持续账本回放最长见证。不兑换942状态/4500抽取分支≤16；及时兑换483状态/2382抽取分支/900兑换分支≤10。前提：六猫全开放、初始0池猫/0印/0保底、资源足够，及时兑换为有3印且有未拥有就换。来源10与数学10是两个口径，不将其写成玩家供应保证。',
  '旧经济扫描': `只读扫描${scan.scanned.length}份src/docs文本及DOCX正文，运行路径无旧经济字段或旧spec导入。850ms反馈时长不属于旧货币成本，有回归断言。${scan.uncleared.length}份历史规格或差异核对仍含旧经济内容，详见未清理项；保留历史原文件，不将其作为当前文档参数依赖。关键词扫描存在语义覆盖边界。`,
  '保护与回归': '沿用P1-17保护器，开工全部artifacts/dist-wechat含未跟踪/忽略文件逐字节备份；另备份Web dist。所有旧专项临时目录运行，P1输入/Chrome仅复用P2-D已验适配，业务断言/超时不改。捕获新包及桩证据后、报告前及finally恢复。P1/P2-A至E历史报告、12样板、依赖和素材不改。',
  '验证边界': '全测、tsc/check、levels、双端构建、通用Chrome/P1恢复/P2-B/C/E交互、P2-D/E合同及微信通用/P2-B/C/D/E桩。报告四页均在Chrome 320/390/1280检查溢出、表格可滚动、状态/数字不逐字换行、断链和零外网，再人工目检截图。',
  '性能与发布': '审计脚本、证明、fixture、测试与HTML不在默认微信依赖图；运行源码无变化、无新依赖或素材。预算严格<262144，真实设备性能未推断。没有git add/commit/push、对外消息、账户变更、部署或发布。',
  '技能可用性': 'answer-me-with-html与frontend-quality-loop未安装，本片直接生成可打开HTML与Chrome实渲染，不声称调用缺失技能。',
}; output('methods.json', {methods, tests: {all: tests.numPassedTests, targeted, historical: tests.numPassedTests - targeted, levels: 642, gateSteps: 23}, unverified});
if (!existsSync(`${root}/visual-review.json`)) output('visual-review.json', {status: '未通过', reason: '待本轮Chrome截图产生后人工目检，完成后重新生成报告与复核。', screenshots: []});
const visual = read('visual-review.json');
const acceptance = [
  ['样测参数记录Mika建议默认，待钟麟确认；以revision为准', '通过', 'sample-parameters.json；revision-check.json'],
  ['券/重复印合法来源与消费枚举；6+4只作来源上限', '通过', 'resource-sources.json；resource-writers.json'],
  ['首通/章券/日券及抽取/兑换100次重放不重发', '通过', 'resource-sources.json；duplicate-exchange.json；validation/tests.json'],
  ['100前糯糯普通/保底/实际概率0且不可抽出、不可兑换', '通过', 'last-cat-gate.json；validation/tests.json'],
  ['全当前池拥有停抽，券/印/保底保留，视频host不调用', '通过', 'all-owned-stop.json；regression/commercial/P2-B/'],
  ['重复+1印、3印兑换，赠送/兑换不重置保底', '通过', 'duplicate-exchange.json；validation/tests.json'],
  ['旧币不1:1换印，P2-D回执/日券/固定槽并存', '通过', 'migration-coexistence.json；regression/commercial/P2-D/'],
  ['七阶段普通概率与127组条件保底公示可复现', '通过', 'probabilities.html；probabilities.json；probabilities.csv'],
  ['P2-A有限条件上界≤16/≤10，最长见证持续账本回放', '通过', 'bounds.json；validation/tests.json'],
  ['运行源码不依赖旧购猫/通关币/旧收益表', '通过', 'legacy-scan.json；scope-comparison.json'],
  ['历史v1.0规格残留已全部删除', '未通过', 'legacy-scan.json：原始规格及旧差异核对未清理；本片保护历史，不沿用参数'],
  ['P1与P2-A至E旧业务断言和专项回归', '通过', 'validation/result.json；validation/full.log；regression/'],
  ['Chrome报告320/390/1280真实渲染与人工目检', visual.status, 'report-render.json；visual-review.json；screenshots/'],
  ['全测、tsc/check、levels、双端构建与桩', '通过', 'validation/；wechat-build.json'],
  ['旧证据/两端dist/clay恢复，12样板/依赖/素材原字节', '通过', 'baseline.json；protection.json；scope-comparison.json'],
  ['新构建字节/sha捕获，主包严格<262144，离线审计不进包', '通过', 'runtime/game.js；wechat-build.json'],
  ['真实广告/服务端日券/权威RNG/供应方差/120内容', '未通过', 'unverified.json：范围外，未冒称完成'],
  ['微信真机、低端性能与Cocos', '待真机', 'unverified.json'],
].map(([requirement, status, evidence]) => ({requirement, status, evidence})); output('self-acceptance.json', acceptance);
const reasons = {
  'HANDOFF.md': '新增P2-F当前节，P2-E标历史；记录默认参数、口径、未验证事项及850ms扫描误报坑。',
  'tests/p2-a2-scope.test.mjs': '原中文路径/大图保护只转当前授权范围，断言保留。',
  'tests/p2-b-scope.test.mjs': '原12样板/依赖/平台/奖励保护只转当前范围，断言保留。',
  'tests/p2-f.test.mjs': `${targeted}项来源/门禁/停抽/兑换/视频/迁移/扫描/上界与复现回归。`,
  'scripts/p2-f-contract.mjs': '只在离线工具中用真实规则/账本构造可复现来源、状态与流程。',
  'scripts/p2-f-source-audit.mjs': 'AST资源写入与旧经济文本/DOCX只读扫描，保留未清理清单。',
  'scripts/p2-f-scope.mjs': '基于2498556保护全部现有运行代码、素材和12样板。',
  'scripts/verify-p2-f-contract.mjs': '生成可重放合同证据与概率CSV，不写运行包。',
  'scripts/validate-p2-f.mjs': '沿用保护器的固定23步、完整日志、临时旧回归、finally字节恢复。',
  'scripts/report-p2-f.mjs': '中文HTML/JSON、条件与缺口、构建字节/sha、逐条自验与diff必要性。',
  'scripts/verify-p2-f.mjs': 'Chrome四页三宽度、数字/状态/断链/离线/溢出和截图复核。',
}; output('diff-review.json', {review: '逐处必要性自审；未修改src、关卡、既有历史文档、依赖、素材或旧业务断言。',
  files: Object.entries(reasons).map(([path, reason]) => ({path, reason})), unverified});
const h = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const link = (path, label = path) => `<a href="${path}">${h(label)}</a>`;
const table = (heads, rows) => `<div class="table" tabindex="0" aria-label="表格可横向滚动"><table${heads[0] === '验收项' ? ' class="acceptance"' : ''}><thead><tr>${heads.map(x => `<th>${h(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(x => `<td>${h(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
function page(name, title, body) {
  writeFileSync(`${root}/${name}`, `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${h(title)}</title><style>body{max-width:1080px;margin:28px auto;padding:0 18px;color:#39291d;background:#fffaf1;font:16px/1.65 system-ui}h1{font-size:28px;line-height:1.3}h2{font-size:21px;margin-top:28px}h3{font-size:17px}p,li,code,a{overflow-wrap:anywhere}a{color:#075c7c}li{margin-bottom:8px}.table{overflow-x:auto;max-width:100%;margin:16px 0}table{border-collapse:collapse;min-width:740px;width:100%;font-size:14px}th,td{padding:10px;text-align:left;vertical-align:top;border-bottom:1px solid #d9c8b2}th{background:#efe2d0;white-space:nowrap}td:nth-child(2){white-space:nowrap}.number{white-space:nowrap}details{margin:16px 0}summary{cursor:pointer;font-weight:600}@media(max-width:600px){body{margin:18px auto;padding:0 12px}h1{font-size:24px}table.acceptance{table-layout:fixed}table.acceptance th:first-child{width:174px}table.acceptance th:nth-child(2){width:52px}}</style></head><body><h1>${h(title)}</h1>${body}<p>${link('index.html', '审查报告')} · ${link('methods.html', '方法与边界')} · ${link('probabilities.html', '概率公示')} · ${link('resource-sources.html', '资源来源')}</p></body></html>`);
}
const probabilityBody = `<p>${h(probability.disclosure)}</p><p>${h(probability.rounding)}</p><p>小橘和花花在所有阶段均为0，分别通过初始拥有和关1首通直赠。下表为普通池模型，单位为%；全当前池拥有时实际招募关闭。</p>` +
  table(['主线完成进度', ...probability.normal[0].cats.filter(c => !['orange', 'calico'].includes(c.catId)).map(c => c.name), '总权重'], probability.normal.map(row => [row.stage, ...row.cats.filter(c => !['orange', 'calico'].includes(c.catId)).map(c => c.disclosedPercent.toFixed(2)), row.totalWeight])) +
  `<p>例：到100且只缺糯糯时，普通模型仍为糯糯5.00%；保底抽取只剩糯糯，条件概率100.00%。未到100时，糯糯权重和概率始终为0。保底表随已有猫变化，完整127组见${link('probabilities.json')}；${link('probabilities.csv', '普通池CSV')}。</p><p>规则版：<code>${h(probability.rulesVersion)}</code>；每阶段完整poolVersion保留于JSON，与实际账本使用同一规则。</p>`;
const sourceBody = `<p>Mika建议默认，待钟麟确认。永久券到100关共6券；另计最多4个达标日，共10券。${h(source.parameters.boundary)}</p>` +
  table(['资源', '来源', '数量', '唯一键', '验证边界'], source.sourceRows.map(row => [row.resource, row.source, row.amount, row.key, row.status])) +
  `<p>日标签仅用于离线复现四个不同接纳日；不代表四个必得天数。正式可玩内容仍20关，40–100章券和最后猫门槛以合同事实输入测试。120章券存在于revision与实现，但不计本片样测。</p>` +
  table(['资源/机会', '来源或消耗', '合同状态'], [
    ['重复印', '实际重复猫+1；3印兑换已开放未拥有猫', '抽取/兑换请求100次不重复授予/扣除'],
    ['券', '仅实际ticket抽取扣1', 'prepared/取消/不可用/全拥有不扣'],
    ['视频机会', '完整视频给额外抽取，不发券，与券共池共保底', '默认not-integrated；只测试回调合同'],
    ['旧档余额', '已知账本保留；未知旧币封存', '不按1:1变印，不创造新来源'],
    ['直赠与外观', '起始小橘、关1花花、装饰首通赠品、场景随章开放', '不消耗券/印，不清保底'],
  ]) + `<p>${link('resource-writers.json', '全部AST写入点与排除来源')} · ${link('resource-sources.json', '永久/每日回执与100次重放')}</p>`;
page('probabilities.html', 'P2-F 概率公示', probabilityBody);
page('resource-sources.html', 'P2-F 资源来源', sourceBody);
page('methods.html', 'P2-F 方法与边界', Object.entries(methods).map(([title, text]) => `<h2>${h(title)}</h2><p>${h(text)}</p>`).join('') +
  `<h2>未验证问题</h2><ul>${unverified.map(u => `<li><strong>${h(u.item)}（${u.status}）</strong>：${h(u.reason)} 后续：${h(u.next)}</li>`).join('')}</ul>`);
const evidenceLinks = ['self-acceptance.json', 'methods.json', 'sample-parameters.json', 'revision-check.json', 'probabilities.json', 'resource-sources.json', 'resource-writers.json', 'last-cat-gate.json', 'all-owned-stop.json', 'duplicate-exchange.json', 'migration-coexistence.json', 'bounds.json', 'free-flow-samples.json', 'legacy-scan.json', 'unverified.json', 'wechat-build.json', 'validation/result.json', 'validation/tests.json', 'validation/full.log', 'baseline.json', 'protection.json', 'scope-comparison.json', 'diff-review.json', 'regression-adapters.json', 'visual-review.json', 'attempt-summary.json', ...attempts.map(a => a.log)];
page('index.html', 'P2-F 免费路径审查', `<p>本地合同审计与可复现样测。未发现需要修改运行实现的revision冲突，游戏代码保持原字节。</p><p><strong>6+4是来源上限计算，不是十券保证历时，也不是玩家必得天数。</strong> Mika建议默认，待钟麟确认；120章券与视频机会不计入来源。第100关前不能抽到糯糯。</p><p>全量${tests.numPassedTests}项，P2-F定向${targeted}项，levels 642项；固定23步。上界≤16/≤10只在六猫全开放、初始0池猫/0印/0保底且资源足够等条件下成立，不是保证天数或保证抽数。未执行git add、commit、push，未发消息或发布。</p><p>本次game.js <strong>${pack.gameJSBytes}字节（增量${pack.deltaBytes}）</strong>，相对2498556 / 114922；主包${pack.mainBytes}/${pack.budget}，clay ${pack.subpackages.find(p => p.root === 'clay').bytes}。SHA-256：<code>${pack.sha256}</code>。${link('runtime/game.js', '本次捕获的新包')}；开工dist/clay已恢复。</p><h2>随开放阶段变化的概率</h2>${probabilityBody}<h2>资源来源与消耗</h2>${sourceBody}<h2>12条注入随机样测</h2><p>四个种子，三种策略；日标签和高关进度都是离线输入。下表只报告这12条流程，不估计成功率或玩家天数。</p>` +
  table(['种子', '用券策略', '及时兑换', '来源券', '实际抽取', '本例集齐', '余券/印'], samples.map(s => [s.seed, s.schedule.startsWith('随') ? '随开放用券' : '留券到100', s.promptExchange ? '是' : '否', s.sourceTickets, s.actualDraws, s.allPoolOwned ? '是' : '否', `${s.after.recruitment.collection.freeTickets}/${s.after.recruitment.collection.duplicateMarks}`])) +
  `<p>种子2的不兑换对照在10券用完后仍可缺猫。它不能反推正式供应概率；有3印时及时兑换、达到全部开放条件的数学边界另见${link('bounds.json')}。样测逐步结果与完整回执见${link('free-flow-samples.json')}。</p><h2>旧经济未清理项</h2><p>运行路径旧经济依赖为0；以下历史规格仍保留废除参数，本片不清改原文件、不采用其成本或天数模型。不能将“无运行依赖”写成“历史文档已全部删除”。</p>` +
  table(['历史路径', '状态', '扫描命中'], scan.uncleared.map(item => [item.path, item.status, item.hits.length])) +
  `<p>逐行/段落号与关键词见${link('legacy-scan.json')}。revision中的废除说明、backlog第225行等属于明确否定旧模型的引用，单独记录。扫描器也区分现有850ms反馈与旧850货币成本。</p><h2>逐条自我验收</h2>` +
  table(['验收项', '状态', '证据'], acceptance.map(item => [item.requirement, item.status, item.evidence])) +
  `<h2>未验证问题</h2><ul>${unverified.map(item => `<li><strong>${h(item.item)}（${item.status}）</strong>：${h(item.reason)}</li>`).join('')}</ul><h2>方法、日志与完整证据</h2><p>${link('methods.html', '方法与边界全文')}；以下均为本地文件：</p><ul>${evidenceLinks.map(path => `<li>${link(path)}</li>`).join('')}</ul><p><code>commit message: feat(roll-it-clean): 完成免费路径与新经济审查报告</code></p>`);
console.log(`P2-F报告：全量${tests.numPassedTests}/定向${targeted}；game.js ${pack.gameJSBytes}（${pack.deltaBytes >= 0 ? '+' : ''}${pack.deltaBytes}），主包${pack.mainBytes}/${pack.budget}；历史未清理${scan.uncleared.length}份。`);
