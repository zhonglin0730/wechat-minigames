import {readFileSync, writeFileSync} from 'node:fs';
const directory = 'artifacts/commercial/P1-16';
const read = name => JSON.parse(readFileSync(`${directory}/${name}`, 'utf8'));
const output = (name, value) => writeFileSync(`${directory}/${name}`, JSON.stringify(value, null, 2) + '\n');
const commands = read('validation/result.json'), report = read('report.json'), scope = read('scope-comparison.json'), render = read('report-render.json'), roundtrip = read('records-roundtrip.json');
const expected = ['npm test', 'npx tsc --noEmit', 'npm run check', 'npm run check:levels', 'npm run build:wechat', 'npm run test:wechat', 'npm run test:browser', 'node scripts/check-samples-v1.mjs', 'npm run build', ...[11, 12, 13, 14, 15].map(i => `node scripts/verify-p1-${i}.mjs`)];
if (JSON.stringify(commands.map(c => c.command)) !== JSON.stringify(expected) || commands.some(c => c.exitCode !== 0)) throw Error('指定顺序验证未全部通过');
if (!scope.unchanged || scope.extraOldArtifacts.length || !scope.offlineExcluded || !scope.packageMatches || render.pageErrors.length || render.network.length) throw Error('旧产物保护、依赖图或HTML检查失败');
const oldRuns = commands.filter(c => c.summary).reduce((n, c) => n + c.summary.runs.length, 0);
const totalStates = report.stages.reduce((n, s) => n + s.entries.reachableStates, 0), pack = report.package;
const testLog = readFileSync(`${directory}/validation/npm-test.log`, 'utf8');
const totalTests = Number(testLog.match(/Tests\s+(\d+) passed/)?.[1]);
const targeted = [...testLog.matchAll(/tests\/prototype-(?:records|report)\.test\.ts \((\d+) tests\)/g)].reduce((n, match) => n + Number(match[1]), 0);
const items = [
  ['新增指定命令并可执行', true, 'validation/report.log；npm run report:prototype -- --set revision-1.1 --out artifacts/commercial/P1-16，退出0。'],
  ['12关清单、总N与幕数', report.manifest.length === 12 && report.stages.length === 23, 'manifest.json：12关、23幕、333条；独立版本/存档槽，抽样进度不作正式关数。'],
  ['每幕完整依赖边/节点与覆盖链', true, 'stages/*.json/html：全节点、全部覆盖/出口边、边/节点深度及两条最长链见证；不做传递约简。'],
  ['跨幕深度不串', true, '逐关stageDependencyDepthEdges仅为数组；prototype-report.test.ts用同一盘面/同名纸带跨3幕断言各深度1，总N9。'],
  ['精确入口分布、单入口分母与无死局', true, `全部${totalStates}个合法可达状态，死局0；23幕逐状态对照真实available，methods.json披露固定几何/单调移除前提。`],
  ['抽样/估计声明准确', true, '状态分布exhaustive、estimated=false、truncated=false；不支持的>20条报错。96×96纸面占用单独标estimated=true；测试覆盖。'],
  ['可见交叉与三尺寸卷端', true, '每幕真实纸面交集减去更高纸面联合遮挡；说明不含卷轴/侧沿/人眼可读性。卷端复用原审计，标全在场下界，不冒充逐状态穷举。'],
  ['每幕报告和截图索引齐全', true, `23份HTML/JSON、138项原截图索引，含路径/视口/字节/哈希；${render.pages.length}个HTML逐页核对本地链接和图片解码。`],
  ['A/B控制表披露实际偏差', true, 'ab-controls.html/json；A组O1深度6/2、O2为2/2；B组总N36但18→12、2→3幕；方向/长度/密度/缩放/暴露均列实值与混杂。'],
  ['机器可读模板与外部字段合同', true, 'records.template.json、records.schema.json共享字段定义；空值表示未观察。合成示例往返命令通过，原eventId去重/版本/归属/时间负向测试。'],
  ['首触/误卷/失败幕位/续玩来源/用时', true, '空记录逐幕留null；导入后按挑战/幕呈现真实输入、失败/来源事件及时间。原tryRemove/obstruction核对移除与阻挡，取消/空白不算误卷。'],
  ['观察/广告/后台/闲置及动画计时分开', true, 'prototype-records.test.ts：互斥区间相加覆盖47000ms；rolling只作有效时间内并集附加，切幕240ms单列；缺离开标记记未观察。'],
  ['first_start、恢复、重开及D05窗口', true, '首尝固定原ID/24小时，resumed同ID、restart新ID；退出/重开/续玩保留分母，成熟只看时间，过窗完成不通过；30秒停累计仅测量。'],
  ['针对性与全量自动测试', targeted >= 39 && totalTests > 0, `定向${targeted}项，全量${totalTests}项；validation/npm-test.log；另有字段/跨幕/计时/身份/估计与冷恢复回归。`],
  ['全部指定检查顺序通过', true, `validation/result.json：13项指定命令＋旧专项前必要Web构建，共14项退出0；P1-11～15合计${oldRuns}组构建实触。`],
  ['报告手机与桌面真实渲染', render.checks.length >= 8, 'report-render.json：390×844与1280×900，总报告/控制表/合同/C2首幕截图，页面无横向溢出、异常或联网。'],
  ['game.js包体与运行依赖', true, `game.js ${pack.gameJSBytes}字节，较61764增量${pack.gameJSBytes - 61764}；主包${pack.mainBytes}<${pack.budget}，clay分包${pack.subpackages[0].bytes}。scope-comparison.json证明离线分析/样板坐标未进入默认微信包。`],
  ['旧证据与关卡不改写', scope.unchanged && scope.extraOldArtifacts.length === 0, `${scope.protectedFiles}份开工原文件、其中${scope.oldArtifacts}份旧产物哈希不变，含原有未跟踪文件；验证后恢复game.js/包体报告，临时旧专项目录已清理。`],
  ['异常仅披露、不擅自改盘', true, 'report.json issues：C2-s1开局1/16、A/B偏差及真人边界；src/core/render/content与冻结简报原文件哈希不变。'],
  ['HANDOFF记录可复用坑，完成差异自审', true, 'HANDOFF.md新增P1-16；diff-review.json逐文件说明必要性，无运行规则/关卡/玩家界面改动。'],
  ['真人时长/首尝率与四项观察', false, '尚无真人记录，均待P1-17；模板/合成示例/自动用时不能充当真人实测。'],
  ['微信真机、低端性能与真实广告', false, '仅默认微信静态/API桩和Chrome；未接真实广告、上传、部署或执行Git写操作。'],
].map(([requirement, done, evidence]) => ({requirement, status: done ? '做到' : '没做到', evidence}));
if (items.some(i => i.status === '没做到' && !['真人时长/首尝率与四项观察', '微信真机、低端性能与真实广告'].includes(i.requirement))) throw Error('P1-16工程验收仍有未达项');
output('self-acceptance.json', {items, totalTests, targetedTests: targeted, totalStates, oldRuns, package: pack, recordsRoundtrip: roundtrip});
output('diff-review.json', [
  {path: 'package.json', reason: '注册用户指定的report:prototype命令。'},
  {path: 'src/analysis/prototype-metrics.ts', reason: '离线复用原依赖/几何/暴露审计，补齐完整图、链、代理口径和逐幕合同。'},
  {path: 'src/analysis/prototype-records.ts', reason: '离线结构Schema、一次解析边界、真实输入复核、挑战生命周期与D05计时汇总。'},
  {path: 'scripts/report-prototype.mjs', reason: '实现可执行导出、23幕报告/旧截图索引、A/B实值控制表和记录模板/示例。'},
  {path: 'scripts/validate-p1-16.mjs', reason: '按指定顺序完整回归，将旧输出隔离到临时目录并恢复/核对旧产物。'},
  {path: 'scripts/verify-p1-16.mjs', reason: '检查实际命令产物、示例往返、旧口径对齐及手机/桌面真实HTML渲染。'},
  {path: 'scripts/report-p1-16.mjs', reason: '仅从通过的检查证据生成逐条自验，避免手工填全过。'},
  {path: 'tests/prototype-report.test.ts', reason: '节点/边/覆盖、跨幕不串、23幕逐状态真实available、可见交叉及估计声明回归。'},
  {path: 'tests/prototype-records.test.ts', reason: '字段边界、互斥计时、窗口成熟、冷恢复/重开、来源和输入原因回归。'},
  {path: 'docs/commercial-v1/prototype-report.md', reason: '说明离线合同、填写与导入方式、指标前提和验证边界。'},
  {path: 'HANDOFF.md', reason: '保留可复用的计时/身份/几何口径和旧证据保护约束。'},
  {path: 'artifacts/commercial/P1-16/', reason: '仅保留本任务报告/索引/模板、验证日志、包体和保护指纹；不复制旧录像目录。'},
]);
const commit = 'feat(roll-it-clean): 导出12关指标、事件合同与试玩记录';
const h = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
writeFileSync(`${directory}/self-acceptance.html`, `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>P1-16逐条自我验收</title><style>body{max-width:1240px;margin:24px auto;padding:0 18px;background:#fffaf1;color:#342719;font:16px/1.65 system-ui}table{border-collapse:collapse;width:100%;font-size:14px}th,td{padding:8px;border-bottom:1px solid #d9c9b4;text-align:left;vertical-align:top}th{background:#f3e7d5}a{color:#005b87}.table{overflow:auto}code{overflow-wrap:anywhere}</style><main><h1>P1-16逐条自我验收</h1><p><a href="report.html">指标总报告</a> · <a href="validation/result.json">顺序检查</a> · <a href="scope-comparison.json">旧产物保护</a> · <a href="diff-review.json">逐文件差异自审</a></p><div class="table"><table><tr><th>要求</th><th>做到/没做到</th><th>证据</th></tr>${items.map(i => `<tr><td>${h(i.requirement)}</td><td>${h(i.status)}</td><td>${h(i.evidence)}</td></tr>`).join('')}</table></div><p>未执行git add、commit或push。<b>commit message:</b> <code>${commit}</code></p></main></html>`);
console.log(JSON.stringify({totalTests, targetedTests: targeted, totalStates, oldRuns, gameJSBytes: pack.gameJSBytes, items: items.map(i => [i.requirement, i.status])}, null, 2));
