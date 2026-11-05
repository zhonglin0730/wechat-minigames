import {build} from 'esbuild';
import {readFileSync, writeFileSync, mkdirSync, existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {parseArgs} from 'node:util';
import {dirname, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const {values} = parseArgs({options: {set: {type: 'string'}, out: {type: 'string'}, records: {type: 'string'}, 'as-of': {type: 'string'}}});
if (values.set !== 'revision-1.1' || !values.out) throw Error('用法：npm run report:prototype -- --set revision-1.1 --out artifacts/commercial/P1-16 [--records 文件 --as-of UTC毫秒]');
if (values.records && !values['as-of'] || !values.records && values['as-of']) throw Error('--records与--as-of须同时提供，避免静默改变观察窗成熟口径');
const directory = resolve(root, values.out), json = file => JSON.parse(readFileSync(resolve(root, file), 'utf8'));
const recordsPath = values.records ? resolve(root, values.records) : undefined;
const sha = value => createHash('sha256').update(value).digest('hex');
const href = (from, to) => relative(from, resolve(root, to)).split('\\').join('/');
const write = (file, value) => {const path = resolve(directory, file); if (path === recordsPath) throw Error('输入记录与导出产物重名，请更换记录名或--out；原记录未改写'); mkdirSync(dirname(path), {recursive: true}); writeFileSync(path, value);};
const output = (file, value) => write(file, JSON.stringify(value, null, 2) + '\n');
const bundle = await build({stdin: {contents: "export * from './src/content/playable-samples';export * from './src/analysis/prototype-metrics';export * from './src/analysis/prototype-records';export {solve} from './src/core/game';", resolveDir: root}, bundle: true, format: 'esm', write: false, platform: 'node'});
const {playableSamples, prototypeLevel, stateMethod, recordsSchema, recordsTemplate, parsePrototypeRecords, summarizeRecords, measurementPolicy, eventPayloadFields, solve} = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const brief = json('docs/commercial-v1/samples-v1.json');
const levels = playableSamples.map(prototypeLevel), stages = levels.flatMap(l => l.stages.map(s => ({levelId: l.id, ...s})));
const sourceTask = id => id.startsWith('T') ? 'P1-11' : id.startsWith('O') ? 'P1-12' : id.startsWith('M') ? 'P1-13' : id.startsWith('C') ? 'P1-14' : 'P1-15';
const sourceAudits = Object.fromEntries(['P1-11', 'P1-12', 'P1-13', 'P1-14', 'P1-15'].map(task => [task, json(`artifacts/commercial/${task}/level-audit.json`)]));
const screenshots = stages.map(stage => {
  const task = sourceTask(stage.levelId), stageNumber = stage.stageId.split('-').at(-1);
  return {levelId: stage.levelId, stageId: stage.stageId, sourceTask: task, source: 'P1-11～15已验收的构建实渲染截图；本命令索引旧证据，不冒充新截图。', images: [320, 390, 1280].flatMap(width => ['initial', 'completed'].map(kind => {
    const name = stage.levelId.startsWith('T') ? `${stage.levelId}-${width}-${kind}.png` : `${stage.levelId}-${width}-${stageNumber}-${kind}.png`;
    const path = `artifacts/commercial/${task}/${name}`, bytes = readFileSync(resolve(root, path));
    return {viewportWidth: width, kind, path, href: href(directory, path), bytes: bytes.length, sha256: sha(bytes)};
  }))};
});
const sourceComparison = stages.map(stage => {
  const old = sourceAudits[sourceTask(stage.levelId)].find(s => s.stageId === stage.stageId);
  return {stageId: stage.stageId, sourceTask: sourceTask(stage.levelId), N: stage.N === old.metrics.ribbons,
    reachableStates: stage.entries.reachableStates === old.metrics.reachableStates,
    deadStates: stage.solution.deadStates === old.metrics.deadStates,
    coverDepth: stage.dependencies.coverDepthEdges === old.metrics.maxOcclusionDepth,
    fullDepth: old.dependencies ? stage.dependencies.depthEdges === old.dependencies.depthEdges : null,
    histogram: old.dependencies ? JSON.stringify(stage.entries.histogram) === JSON.stringify(old.dependencies.entryHistogram) : null};
});
const manifest = levels.map(level => {
  const design = brief.samples.find(s => s.id === level.id);
  return {id: level.id, name: level.name, sourceProgress: design.sourceProgress, category: design.category,
    contrastGroup: design.contrastGroup, goal: design.oneSentenceGoal, entry: level.entry,
    contentVersion: level.contentVersion, rulesVersion: level.rulesVersion, progressSlot: level.progressSlot,
    totalN: level.totalN, stageCount: level.stageCount, stages: level.stages.map(s => ({stageId: s.stageId, N: s.N, report: `stages/${s.stageId}.html`, data: `stages/${s.stageId}.json`})),
    humanStatus: '待真人观察；目标时长与首尝率不作为实测', designBudgetMatches: level.totalN === design.candidateTotalRibbons && level.stageCount === design.stageCount};
});
const categoryNames = {tutorial: '教学', regular: '常规', midlate: '中后期', challenge: '挑战', calm: '舒缓'};
const template = recordsTemplate(playableSamples);
const records = values.records ? parsePrototypeRecords(json(values.records), playableSamples) : parsePrototypeRecords(template, playableSamples);
const recordSummary = summarizeRecords(records, playableSamples, values.records ? Number(values['as-of']) : 0);
const humanCount = records.dataKind === 'human-observation' ? recordSummary.trials.length : 0;
const humanNotice = humanCount ? `已提供1位参与者、${humanCount}关观察记录；其余样板仍待观察，不能据此判定总体时长、首尝或兴趣目标通过。` : '真人观察未提供：时长、自然首尝率、理解失败、学习迁移、自愿继续均待P1-17；自动求解和合成示例不算真人。';
for (const entry of manifest) if (humanCount && recordSummary.trials.some(t => t.levelId === entry.id)) entry.humanStatus = '已提供参与者记录，须结合实际分母与成熟情况审阅';
for (const stage of stages) {
  const trial = recordSummary.trials.find(t => t.levelId === stage.levelId);
  if (trial) {
    const rows = trial.challenges.flatMap(c => c.stages.filter(s => s.stageId === stage.stageId).map(s => ({challengeId: c.challengeId, ...s})));
    if (rows.length) stage.playtest = {status: records.dataKind === 'human-observation' ? '已提供观察记录，按挑战分别呈现' : '合成合同示例，不是真人观察', records: rows};
  }
}
const controlsFor = ids => levels.filter(l => ids.includes(l.id)).flatMap(level => level.stages.map(stage => {
  const board = playableSamples.find(l => l.id === level.id).stages.find(s => s.stageId === stage.stageId).level;
  const angle = r => ((r.angle ?? (r.axis === 'v' ? 90 : 0)) % 180 + 180) % 180;
  return {levelId: level.id, stageId: stage.stageId, N: stage.N, totalN: level.totalN, stageCount: level.stageCount,
    transitionCount: level.stageCount - 1, nominalTransitionMs: (level.stageCount - 1) * 240,
    depthEdges: stage.dependencies.depthEdges, coverDepthEdges: stage.dependencies.coverDepthEdges,
    initialEntries: stage.entries.initialEntries, initialAvailableRatio: stage.entries.initialAvailableRatio,
    histogram: stage.entries.histogram, singleEntryStateRatio: stage.entries.singleEntryStateRatio, maxRelease: stage.entries.maxRelease,
    maxStackLayers: stage.shape.maxStackLayers, lengths: stage.shape.lengths, widths: stage.shape.widths,
    angles: Object.fromEntries([...new Set(board.ribbons.map(angle))].sort((a, b) => a - b).map(a => [a, board.ribbons.filter(r => angle(r) === a).length])),
    rollDirections: board.ribbons.map(r => ({id: r.id, angle: angle(r), from: r.from})), bbox: stage.shape.bbox,
    occupancy: stage.shape.occupancy, viewports: stage.exposure.viewports.map(({targets, ...viewport}) => viewport)};
  }));
const constants = {ribbonWidth: 32, opportunities: 3, uniqueContinue: '整挑战一次，恢复2次机会', freeHint: '整挑战一次', hit: 'P1-09真实卷端、约44 CSS px、歧义/残影取消', animation: '相同长度映射180–360ms', rewards: '无额外猫券；实际素材和设备/顺序/经验须在观察中记录'};
const ab = {
  scope: '仅比较具体样板与参与者，不下依赖结构或纯幕数的因果结论。',
  A: {ids: ['O1', 'O2'], constants, stages: controlsFor(['O1', 'O2']), confounds: json('artifacts/commercial/P1-12/a-controls.json').confounds},
  B: {ids: ['M1', 'M2'], constants, stages: controlsFor(['M1', 'M2']), confounds: json('artifacts/commercial/P1-13/b-controls.json').confounds},
  order: '按D05平衡先后与经验；四序列O1-O2-M1-M2、O2-O1-M2-M1、M1-M2-O2-O1、M2-M1-O1-O2。记录提示、主持人介入、疲劳和同图重试。',
};
const issues = [
  {scope: 'C2-s1', severity: '需审阅', detail: '开局仅1/16合法入口；移走cross-key后才有两个分支。冻结简报的“多个入口选区”不成立于第0步，沿用P1-14披露，不改盘。'},
  {scope: 'A', severity: '推断边界', detail: 'O1完整深度6/2，O2为2/2；共享版本并非更深。方向、长度、包围盒、纸面占用与物理卷端没有完全对齐，只比较两份样板。'},
  {scope: 'B', severity: '推断边界', detail: 'M1=18+18，M2=12+12+12，总N均36；单幕规模降低三分之一，切幕1→2，局部层数、密度、显示比例和长度有混杂，不是纯幕数实验。'},
  {scope: '全部', severity: '待实测', detail: '有得想、但无死局：结构指标与全状态可清空不证明真人思考、时长或兴趣。四项观察、自然首尝、真机与低端性能留待P1-17。'},
];
for (const stage of stages) {
  if (stage.solution.deadStates || !stage.solution.solvable) issues.push({scope: stage.stageId, severity: '异常', detail: '存在不可清空状态；仅披露，不改关卡。'});
  for (const view of stage.exposure.viewports) if (view.minAlongCssPx < 12 || view.minAcrossCssPx < 24 || view.minVisibleFraction < .5) issues.push({scope: stage.stageId, severity: '异常', detail: `${view.viewport.width}宽卷端低于推荐暴露值，待审阅。`});
}
for (const row of sourceComparison) if (Object.values(row).some(v => v === false)) issues.push({scope: row.stageId, severity: '异常', detail: '重新计算指标与旧level-audit不一致，详见source-comparison.json。'});
const methods = {states: stateMethod, crossings: stages[0].crossings.method, crossingLimit: stages[0].crossings.limitation, exposure: stages[0].exposure.method, occupancy: stages[0].shape.occupancy.method, timing: measurementPolicy, depth: levels[0].depthScope};
const pack = values.out === 'artifacts/commercial/P1-16' && existsSync(resolve(directory, 'wechat-build.json')) ? json('artifacts/commercial/P1-16/wechat-build.json') : {gameJSBytes: readFileSync(resolve(root, 'dist-wechat/game.js')).length, ...json('artifacts/clay-package.json')};
const report = {schemaVersion: 1, set: values.set, kind: '真实几何离线导出', runtimeConfig: false, methods, manifest, stages, issues, recordSummary, package: pack};
output('manifest.json', manifest); output('report.json', report); output('methods.json', methods); output('screenshots.json', screenshots);
output('ab-controls.json', ab); output('a-controls.json', ab.A); output('b-controls.json', ab.B);
output('records.template.json', template); output('records.schema.json', recordsSchema()); output('records-summary.json', recordSummary);
output('source-comparison.json', sourceComparison);
for (const stage of stages) output(`stages/${stage.stageId}.json`, {...stage, screenshots: screenshots.find(s => s.stageId === stage.stageId)});

const example = recordsTemplate(playableSamples); example.dataKind = 'synthetic-contract-example'; example.participantId = '合同示例，非真人';
const start = Date.UTC(2026, 10, 5), board = playableSamples[0].stages[0], order = solve(board.level);
const event = (type, atMs, data = {}, sessionId = 'example-session-1') => ({eventId: `example-${example.events.length + 1}`, type, sessionId, atMs: start + atMs, levelId: 'T1', stageId: board.stageId, challengeId: 'example-challenge-1', data});
example.events.push(event('first_start', 0));
example.events.push(event('input', 1000, {outcome: 'removed', ribbonId: order[0], reason: null}));
example.events.push(event('saved_exit', 2000)); example.events.push(event('resumed', 5000, {from: 'snapshot'}, 'example-session-2'));
for (let i = 1; i < order.length; i++) example.events.push(event('input', 5000 + i * 1000, {outcome: 'removed', ribbonId: order[i], reason: null}, 'example-session-2'));
example.events.push(event('stage_completed', 8000, {}, 'example-session-2')); example.events.push(event('level_completed', 8000, {}, 'example-session-2'));
const checkedExample = parsePrototypeRecords(example, playableSamples);
output('records.example.json', checkedExample); output('records.example-summary.json', summarizeRecords(checkedExample, playableSamples, start + measurementPolicy.observationWindowMs));

const h = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const pc = number => `${(number * 100).toFixed(2)}%`, n = number => Number(number.toFixed(3));
const table = (heads, rows) => `<div class="table"><table><thead><tr>${heads.map(head => `<th scope="col">${h(head)}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(value => `<td>${h(value)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const page = (title, body) => `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${h(title)}</title><style>body{max-width:1240px;margin:24px auto;padding:0 18px;background:#fffaf1;color:#342719;font:16px/1.65 system-ui}h1{font-size:28px}h2{font-size:22px}a{color:#005b87}.table{overflow:auto}table{width:100%;border-collapse:collapse;font-size:14px}th,td{padding:8px;text-align:left;vertical-align:top;border-bottom:1px solid #d9c9b4}th{background:#f3e7d5}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}figure{margin:0}img{width:100%;height:auto}pre{overflow:auto;font-size:13px}code{overflow-wrap:anywhere}@media(max-width:700px){.grid{grid-template-columns:1fr}body{padding:0 12px}th,td{padding:5px}}</style><main><h1>${h(title)}</h1>${body}</main></html>`;
const controlTable = group => {
  const controls = group.stages, columns = ['控制项', ...controls.map(c => c.stageId)], rows = [
    ['每幕N / 整关N / 幕数', ...controls.map(c => `${c.N}/${c.totalN}/${c.stageCount}`)],
    ['完整深度 / 覆盖链（边）', ...controls.map(c => `${c.depthEdges}/${c.coverDepthEdges}`)],
    ['初始入口 / 比例', ...controls.map(c => `${c.initialEntries.length}/${pc(c.initialAvailableRatio)}`)],
    ['单入口比例 / 最大释放', ...controls.map(c => `${pc(c.singleEntryStateRatio)}/${c.maxRelease}`)],
    ['方向角:条数', ...controls.map(c => JSON.stringify(c.angles))], ['长度（完整分布）', ...controls.map(c => c.lengths.join('/'))],
    ['宽度 / 同处层数', ...controls.map(c => `${c.widths.join('/')}/${c.maxStackLayers}`)],
    ['包围盒宽×高', ...controls.map(c => `${n(c.bbox.w)}×${n(c.bbox.h)}`)],
    ['纸面占用（96网格估计）', ...controls.map(c => pc(c.occupancy.ratio))],
    ['入口数:状态数（全状态）', ...controls.map(c => JSON.stringify(c.histogram))],
    ...[320, 390, 1280].flatMap(width => [[`${width}视口显示比例`, ...controls.map(c => n(c.viewports.find(v => v.viewport.width === width).scale))], [`${width}最小沿向/横向px/暴露`, ...controls.map(c => {const v = c.viewports.find(v => v.viewport.width === width); return `${n(v.minAlongCssPx)}/${n(v.minAcrossCssPx)}/${pc(v.minVisibleFraction)}`;})]]),
  ];
  return table(columns, rows) + '<ul>' + group.confounds.map(text => `<li>${h(text)}</li>`).join('') + '</ul>';
};
write('ab-controls.html', page('P1-16 · A/B控制表', `<p><a href="report.html">返回总报告</a> · <a href="ab-controls.json">机器可读实值</a></p><p>${h(ab.scope)}</p><h2>A：O1/O2</h2>${controlTable(ab.A)}<h2>B：M1/M2</h2>${controlTable(ab.B)}<p>${h(ab.order)}</p>`));
write('records-contract.html', page('P1-16 · 试玩记录合同', `<p><a href="report.html">返回总报告</a> · <a href="records.template.json">空模板</a> · <a href="records.schema.json">JSON Schema</a> · <a href="records.example.json">合成示例</a> · <a href="records.example-summary.json">示例汇总</a></p><p>仅离线记录与分析，本任务未给游戏添加遥测或广告。dataKind区分模板、真人观察与合成示例；模板中的null表示未观察，不能填成0或通过。</p><p>每个参与者/内容版本/样板只发一次first_start，冻结首个challengeId与24小时截止点；保存退出后resumed沿用原ID。restart引用previousChallengeId并创建新ID，回到第一幕；续玩仍是原ID。退出、重开、续玩保留首次开始分母。成熟只按观察窗，不按完成与否筛人；首个挑战在窗内且未续玩完成才通过，免费提示与主持人介入另列。</p>${table(['计时约定', '口径'], Object.entries(measurementPolicy).map(([key, value]) => [key, value]))}<p>timing_state提交完整测量状态；foreground/advertising/loading可重叠，由优先级互斥计时。mode由观察员或采集适配器明确标注，不把两次点击之间都叫操作。rolling表示当前并行动画集合非空，统计并集。activity只记录真实用户活动；checkpoint结算截至该时点的区间且不刷新闲置。saved_exit明确离开，冷恢复缺标记的间隔计未观察。</p><p>事件共有eventId、sessionId、UTC毫秒atMs、levelId、stageId、challengeId、type和data。ID按参与者与版本隔离；导入原eventId不能重复。input分别报removed/blocked/cancelled/blank，只有明确受阻才记录covered/exit/both；分析使用真实tryRemove/obstruction复核，不把取消当误卷。stage_completed必须已真实清空，最后一幕后才level_completed。</p>${table(['事件', 'data必填字段'], Object.entries(eventPayloadFields).map(([type, fields]) => [type, Object.keys(fields).join('、') || '空对象']))}<p>continue_granted仅记已兑现来源tutorial/emergency/video；delivery=pending-original保留原来源，不算新应急或广告观看。resumed不重放input、stage_completed或grant。choice记录重开/合同续玩/结束/下一关/重玩及是否有额外奖励。四项观察、诊断回答、疲劳、既有经验与顺序单独填写。</p><p>汇总：<code>npm run report:prototype -- --set revision-1.1 --out artifacts/commercial/P1-16 --records 记录.json --as-of UTC毫秒</code>。as-of只用于判断成熟；报告不向最后记录之后外推游玩时长。单次成功有效用时与全部挑战累计有效用时分别导出。详细实现约束见 <a href="${href(directory, 'docs/commercial-v1/prototype-report.md')}">记录与导出说明</a>。</p>`));
for (const stage of stages) {
  const index = screenshots.find(s => s.stageId === stage.stageId), design = brief.samples.find(s => s.id === stage.levelId).stages.find(s => s.id === stage.stageId), base = resolve(directory, 'stages');
  const dependencies = stage.dependencies;
  write(`stages/${stage.stageId}.html`, page(`${stage.stageId} · 每幕报告`, `<p><a href="../report.html">返回12关清单</a> · <a href="${stage.stageId}.json">本幕完整数据</a></p><p>${h(design.observationFocus)}</p><p>${h(design.retentionGate)}</p><p>N=${stage.N}；最少${stage.solution.minMoves}步；${stage.entries.reachableStates}个合法可达状态，死局${stage.solution.deadStates}。完整深度${dependencies.depthEdges}边/${dependencies.depthNodes}节点；覆盖链${dependencies.coverDepthEdges}边/${dependencies.coverDepthNodes}节点。</p><p>完整链：${h(dependencies.longestChain.join(' → '))}<br>覆盖链：${h(dependencies.longestCoverChain.join(' → '))}</p><p>初始入口：${h(stage.entries.initialEntries.join('、'))}（${pc(stage.entries.initialAvailableRatio)}）；单入口状态${stage.entries.singleEntryStates}/${stage.entries.nonemptyStates}=${pc(stage.entries.singleEntryStateRatio)}。</p>${table(['入口数', '可达状态数'], Object.entries(stage.entries.histogram))}<p>${h(stateMethod.distribution)} ${h(stateMethod.assumptions)}</p><h2>全部依赖节点与边</h2><p>${h(dependencies.direction)} 节点${dependencies.nodeCount}个：${h(dependencies.nodes.join('、'))}。</p>${table(['前置纸带', '被依赖纸带', '覆盖', '出口'], dependencies.edges.map(e => [e.prerequisite, e.dependent, e.covered ? '是' : '否', e.exit ? '是' : '否']))}<h2>交叉与卷端</h2><p>几何斜交${stage.crossings.geometricPairs}对，至少部分纸面交集可见${stage.crossings.visiblePaperPairs}对。${h(stage.crossings.method)} ${h(stage.crossings.limitation)}</p>${table(['视口', '画布宽', '显示比例', '最小沿向px', '最小横向px', '最小暴露'], stage.exposure.viewports.map(v => [v.viewport.width, v.canvasWidth, n(v.scale), n(v.minAlongCssPx), n(v.minAcrossCssPx), pc(v.minVisibleFraction)]))}<p>${h(stage.exposure.method)} 推荐12/24 CSS px与50%仍待审阅固化。</p><div class="grid">${index.images.filter(i => i.kind === 'initial').map(i => `<figure><a href="${h(href(base, i.path))}"><img src="${h(href(base, i.path))}" alt="${stage.stageId} ${i.viewportWidth}宽开局"></a><figcaption>${stage.stageId} · ${i.viewportWidth}宽 · ${index.sourceTask}既有截图</figcaption></figure>`).join('')}</div><p>完成图：${index.images.filter(i => i.kind === 'completed').map(i => `<a href="${h(href(base, i.path))}">${i.viewportWidth}宽</a>`).join(' · ')}。截图字节和SHA-256见本幕JSON及总截图索引。</p><h2>首触、误卷、失败幕位、续玩来源与用时</h2><p>${h(stage.playtest.status)}。首触保留取消/空白，误卷按真实阻挡分类，计时按记录合同互斥汇总。</p><pre>${h(JSON.stringify(stage.playtest, null, 2))}</pre>`));
}
const metricTable = table(['幕', 'N', '深度边/节点', '覆盖边', '初始入口', '单入口', '状态/死局', '可见纸面交叉'], stages.map(s => [s.stageId, s.N, `${s.dependencies.depthEdges}/${s.dependencies.depthNodes}`, s.dependencies.coverDepthEdges, `${s.entries.initialEntries.length}/${s.N}`, pc(s.entries.singleEntryStateRatio), `${s.entries.reachableStates}/${s.solution.deadStates}`, `${s.crossings.visiblePaperPairs}/${s.crossings.geometricPairs}`]));
write('report.html', page('P1-16 · 12关指标、事件与试玩记录', `<p>12关、23幕、${manifest.reduce((n, l) => n + l.totalN, 0)}条。复用真实几何与available；23幕全部穷举，没有状态抽样、截断或跨幕拼接深度。难度立场：有得想、但无死局；本任务仅导出和披露。</p><p><a href="manifest.json">12关清单</a> · <a href="report.json">完整数据</a> · <a href="screenshots.json">截图索引</a> · <a href="ab-controls.html">A/B实值控制表</a> · <a href="records-contract.html">记录合同与模板</a> · <a href="records-summary.json">本轮记录汇总</a> · <a href="source-comparison.json">P1-11～15口径对照</a></p><p><strong>${h(humanNotice)}</strong> 截图引用旧已验收证据，索引含字节及哈希。微信真机、低端性能与真实广告未测。</p><h2>12关与每幕入口</h2>${table(['样板', '类型/进度档', '总N/幕数', '逐幕报告'], manifest.map(l => [l.id, `${categoryNames[l.category]}/${l.sourceProgress}（仅抽样）`, `${l.totalN}/${l.stageCount}`, l.stages.map(s => s.stageId).join('、')]))}<ul>${manifest.map(l => `<li><b>${l.id}</b>：${h(l.goal)} ${l.stages.map(s => `<a href="${s.report}">${s.stageId}（N=${s.N}）</a>`).join(' · ')}</li>`).join('')}</ul><h2>全部23幕指标</h2>${metricTable}<p>${h(stateMethod.distribution)} ${h(stateMethod.assumptions)} ${h(stateMethod.limit)}</p><p>完整深度包含覆盖和出口，节点深度=边深度+1；整关只报逐幕数组，不把切幕流程拼为依赖边。暴露是全在场下界，非逐状态几何穷举；可见交叉是纸面面积代理；96网格联合占用明确为估计，不参与状态分布。</p><h2>异常与解释边界</h2>${table(['范围', '类别', '披露'], issues.map(i => [i.scope, i.severity, i.detail]))}<h2>记录与包体</h2><p>first_start固定首挑战和24小时窗口；resumed同ID，restart新ID。30秒闲置停止有效累计仅用于测量。观察、操作、广告、后台、闲置、加载、暂停和切幕互斥；动画区间并集另列。记录数据类型：${h(records.dataKind)}；已记录样板${recordSummary.trials.length}个，不据此伪造12关分母。</p><p>game.js <b>${pack.gameJSBytes}字节</b>，相对P1-15的61,764字节增量${pack.gameJSBytes - 61764}；主包${pack.mainBytes}字节，项目预算${pack.budget}。导出分析器未接入平台入口，无新增运行素材或SDK。完整命令日志、产物保护与逐条自验由本任务validation/result.json、scope-comparison.json、self-acceptance.html提供。</p>`));
console.log(JSON.stringify({set: values.set, output: directory, levels: manifest.length, stages: stages.length, totalN: manifest.reduce((n, l) => n + l.totalN, 0), reachableStates: stages.reduce((n, s) => n + s.entries.reachableStates, 0), images: screenshots.reduce((n, s) => n + s.images.length, 0), issues: issues.length, gameJSBytes: pack.gameJSBytes}, null, 2));
