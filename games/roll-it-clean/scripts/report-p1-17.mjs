import {readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync} from 'node:fs';
import {dirname, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {sha256} from './p1-17-evidence.mjs';

const gameRoot = fileURLToPath(new URL('..', import.meta.url));
process.chdir(gameRoot);
const directory = 'artifacts/commercial/P1-17', previous = 'artifacts/commercial/P1-16';
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const write = (name, value) => {mkdirSync(dirname(`${directory}/${name}`), {recursive: true}); writeFileSync(`${directory}/${name}`, value);};
const output = (name, value) => write(name, JSON.stringify(value, null, 2) + '\n');
const report = read(`${previous}/report.json`), screenshots = read(`${previous}/screenshots.json`);
const design = read('docs/commercial-v1/samples-v1.json'), controls = read(`${previous}/ab-controls.json`);
const validation = existsSync(`${directory}/validation/result.json`) ? read(`${directory}/validation/result.json`) : null;
const pack = existsSync(`${directory}/wechat-build.json`) ? read(`${directory}/wechat-build.json`) : report.package;
const protection = existsSync(`${directory}/protection.json`) ? read(`${directory}/protection.json`) : null;
const passedJob = id => validation?.jobs.some(job => job.id === id && job.exitCode === 0) ?? false;
const requiredPassed = validation?.requiredOrder.every(passedJob) ?? false;
const sourceTask = id => id.startsWith('T') ? 11 : id.startsWith('O') ? 12 : id.startsWith('M') ? 13 : id.startsWith('C') ? 14 : 15;
const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const href = (file, target) => relative(resolve(directory, dirname(file)), resolve(target)).split('\\').join('/');
const link = (file, target, label) => `<a href="${escape(href(file, target))}">${escape(label)}</a>`;
const table = (headers, rows) => `<div class="table-scroll"><table><thead><tr>${headers.map(h => `<th scope="col">${escape(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const list = rows => `<ul>${rows.map(row => `<li>${escape(row)}</li>`).join('')}</ul>`;
const page = (file, title, body) => `<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(title)}</title><link rel="stylesheet" href="${file.startsWith('levels/') ? '../' : ''}review.css"></head><body><main><nav aria-label="验收包导航">${link(file, `${directory}/index.html`, '总览')} · ${link(file, `${directory}/observation.html`, '观察记录')} · ${link(file, `${directory}/four-principles.html`, '四项体验')} · ${link(file, `${directory}/stop-expansion.html`, '停止扩量')} · ${link(file, `${directory}/methods.html`, '口径')}</nav><h1>${escape(title)}</h1>${body}</main></body></html>\n`;
write('review.css', `:root{color-scheme:light;font-family:system-ui,"Microsoft YaHei",sans-serif;color:#53301d;background:#fff9ef;line-height:1.65}*{box-sizing:border-box}body{margin:0}main{max-width:1120px;margin:auto;padding:24px}h1{font-size:1.8rem;line-height:1.3}h2{font-size:1.35rem;margin-top:2rem}h3{font-size:1.1rem}nav{font-size:.95rem}a{color:#873c25;text-underline-offset:3px}a:focus-visible,input:focus-visible,textarea:focus-visible{outline:3px solid #9d512b;outline-offset:3px}.notice{border-left:4px solid #aa5737;padding:10px 16px;background:#fff0d6}.table-scroll{overflow-x:auto;max-width:100%}table{border-collapse:collapse;width:100%;margin:12px 0}th,td{border-bottom:1px solid #dbc6ae;text-align:left;vertical-align:top;padding:10px}th{background:#fff0d6}code,pre{font-family:ui-monospace,monospace;font-size:.9em;overflow-wrap:anywhere}pre{white-space:pre-wrap;background:#fff0d6;padding:12px}p,li,td{overflow-wrap:anywhere}img{max-width:100%;height:auto;display:block}figure{margin:16px 0}figure img{max-height:600px;width:auto}figcaption,small{color:#74513d}details{margin:12px 0}summary{cursor:pointer}label{display:inline-block;margin:4px 12px 4px 0}input[type=text],textarea{font:inherit;color:inherit;background:white;border:1px solid #b29b81;border-radius:3px;padding:8px;max-width:100%}textarea{width:100%;min-height:76px}fieldset{border:0;padding:0;margin:0}button{font:inherit;padding:8px 18px;background:#fff0d6;color:#53301d;border:1px solid #b29b81;cursor:pointer}.metric{font-variant-numeric:tabular-nums}section{break-inside:avoid-page}@media(max-width:600px){main{padding:16px}h1{font-size:1.5rem}td,th{padding:8px}nav{line-height:2}table{font-size:.92rem}table:has(th:nth-child(3)){min-width:640px}}@media print{nav,button{display:none}body{background:white}main{max-width:none;padding:0}textarea{min-height:60px}.table-scroll{overflow:visible}a{color:inherit}h2{break-after:avoid}}\n`);

const knownIssues = [
  ...['C2-s1', 'C2-s2', 'C2-s3'].map(stageId => ({scope: stageId, levelId: 'C2', detail: `${stageId}开局为单入口（1/16）；第0步没有多入口选区。${stageId === 'C2-s1' ? '首条cross-key移走后才出现两个分支。' : '须观察初次进入是否能理解该入口，不能借首幕披露代替本幕。'}待真人/待真机，不改盘。`})),
  {scope: 'R2-s2', levelId: 'R2', detail: 'R2-s2释放后自由尾偏松：共享release新增7个入口，剩余9条全部available；是否仍有舒缓节奏与主动继续待真人摸。'},
  ...['O1', 'O2', 'O3'].map(levelId => ({scope: levelId, levelId, detail: 'O组轮廓偏梳子、深度偏浅；低轮廓IoU不能排除同类梳形。是否重画仍待对照与Mika/钟麟审阅后决定，本轮不改盘。'})),
];
const issueSummaries = [...new Set(knownIssues.map(issue => issue.detail))];
const methods = {...read(`${previous}/methods.json`),
  singleEntryStateRatio: {
    identity: 'singleEntryStateRatio = N / (reachableStates - 1)',
    scope: '当前固定依赖DAG的合法状态分配格；全部可达状态等权、分母排除空盘。',
    reason: '只有一个合法入口的剩余闭包与各节点一一对应，共N个；23幕均满足singleEntryStates=N。',
    limitation: '不能当独立难度信号；不等于玩家到访概率、找目标时间或体验难度。须结合开局入口、完整/覆盖依赖、释放广度、截图与真人观察。',
    checkedStages: report.stages.map(s => ({stageId: s.stageId, N: s.N, singleEntryStates: s.entries.singleEntryStates,
      reachableStates: s.entries.reachableStates, ratio: s.entries.singleEntryStateRatio,
      identityMatches: s.entries.singleEntryStates === s.N && s.entries.singleEntryStateRatio === s.N / (s.entries.reachableStates - 1)})),
  },
};
output('methods.json', methods);
write('methods.html', page('methods.html', '指标与观察口径', `<p class="notice">${escape(methods.singleEntryStateRatio.identity)}。当前状态分配格中该比例不能当独立难度信号。</p>${list([methods.singleEntryStateRatio.scope, methods.singleEntryStateRatio.reason, methods.singleEntryStateRatio.limitation, methods.states.distribution, methods.depth, methods.crossingLimit, methods.exposure, methods.occupancy])}<p>依赖图的前置缓存正确性仍以固定几何、z和出口、移除只减少阻挡为前提；全状态指标不代表真人访问概率。卷端暴露是全在场下界，不是逐状态几何穷举。</p>${table(['幕', 'N', '状态数（含空盘）', '单入口状态', '比值'], methods.singleEntryStateRatio.checkedStages.map(s => [s.stageId, s.N, s.reachableStates, s.singleEntryStates, s.ratio.toFixed(6)]))}<p>${link('methods.html', `${previous}/methods.json`, 'P1-16原始口径')} · ${link('methods.html', `${directory}/methods.json`, '本轮机器口径')}</p>`));

const humanMetrics = () => ({observed: false, denominator: null, matureCount: null, immatureCount: null, naturalFirstPassed: null,
  naturalFirstRate: null, naturalFirstInterval95: null, freeHintUsers: null, hostInterventionUsers: null,
  successfulEffectiveMs: null, failedOrRestartedEffectiveMs: null, cumulativeEffectiveMs: null,
  failureChoices: null, continueCompletionRate: null, nextLevelStartRate: null});
const levels = report.manifest.map(entry => {
  const brief = design.samples.find(s => s.id === entry.id), stages = report.stages.filter(s => s.levelId === entry.id);
  return {...entry, checklist: `levels/${entry.id}.html`, machineStatus: passedJob(`verify-p1-${sourceTask(entry.id)}`) ? '本轮机器回归通过（Chrome三尺寸）' : '待本轮集中回归',
    humanStatus: '待真人', deviceStatus: '待真机', lowEndStatus: '待真机', humanMetrics: humanMetrics(),
    observations: brief.observations, issues: [...knownIssues.filter(issue => issue.levelId === entry.id),
      {scope: entry.id, levelId: entry.id, detail: '真人时长、自然首尝及四项体验待真人；微信样板、主观声音、低端性能待真机。目标时长/通过率未作为实测。'}],
    stages: stages.map(s => ({stageId: s.stageId, N: s.N, depthEdges: s.dependencies.depthEdges, coverDepthEdges: s.dependencies.coverDepthEdges,
      initialEntries: s.entries.initialEntries, reachableStates: s.entries.reachableStates, singleEntryStateRatio: s.entries.singleEntryStateRatio,
      maxRelease: s.entries.maxRelease, solution: s.solution})),
  };
});
output('checklist.json', levels);
const indexImages = screenshots.map(row => ({...row, images: row.images.map(({href: oldHref, ...image}) => ({...image, href: href('index.html', image.path)}))}));
output('screenshots.json', indexImages);
output('ab-controls.json', controls);
for (const name of ['records.schema.json', 'records.template.json']) copyFileSync(`${previous}/${name}`, `${directory}/${name}`);

for (const level of levels) {
  const file = level.checklist, stages = report.stages.filter(s => s.levelId === level.id);
  const metrics = table(['幕 / N', '完整 / 覆盖深度（边）', '开局入口', '可达状态', '最少步 / 死局'], stages.map(s => [
    `${s.stageId} / ${s.N}`, `${s.dependencies.depthEdges} / ${s.dependencies.coverDepthEdges}`,
    `${s.entries.initialEntries.length}/${s.N}：${escape(s.entries.initialEntries.join('、'))}`, s.entries.reachableStates,
    `${s.solution.minMoves} / ${s.solution.deadStates}`,
  ]));
  const stageEvidence = stages.map(s => {
    const index = screenshots.find(row => row.stageId === s.stageId), preview = index.images.find(image => image.viewportWidth === 390 && image.kind === 'initial');
    const focus = design.samples.find(row => row.id === level.id).stages.find(row => row.id === s.stageId);
    return `<section><h3>${s.stageId}</h3><p>${escape(focus.observationFocus)}</p><p>保留条件：${escape(focus.retentionGate)}</p><figure>${link(file, preview.path, '打开390宽原图')}<img src="${escape(href(file, preview.path))}" alt="${s.stageId}已验收390宽开局截图"><figcaption>历史证据，来源${index.sourceTask}；本轮只索引。</figcaption></figure>${table(['宽度', '开局截图', '完成截图'], [320, 390, 1280].map(width => [width, ...['initial', 'completed'].map(kind => {const image = index.images.find(row => row.viewportWidth === width && row.kind === kind); return link(file, image.path, `${kind === 'initial' ? '开局' : '完成'} · ${image.bytes}字节`);})]))}<details><summary>入口分布与卷端下界</summary><p>单入口状态${s.entries.singleEntryStates}/${s.entries.nonemptyStates}，比例${s.entries.singleEntryStateRatio.toFixed(6)}；最大一次新增入口${s.entries.maxRelease}。该比例等于N/(状态数−1)，不能当独立难度信号。</p><pre>${escape(JSON.stringify(s.entries.histogram))}</pre>${table(['宽度', '沿卷向 / 横向 CSS px', '最小暴露'], s.exposure.viewports.map(v => [v.viewport.width, `${v.minAlongCssPx.toFixed(2)} / ${v.minAcrossCssPx.toFixed(2)}`, `${(v.minVisibleFraction * 100).toFixed(2)}%`]))}</details><p>${link(file, `${previous}/stages/${s.stageId}.html`, '完整逐幕报告')} · ${link(file, `${previous}/stages/${s.stageId}.json`, '原始机器指标')}</p></section>`;
  }).join('');
  write(file, page(file, `${level.id} · ${level.name}`, `<p>${escape(level.goal)}</p><p class="notice">${escape(level.machineStatus)}。真人观察：待真人；微信样板与低端设备：待真机。</p><h2>可玩入口</h2><p>在游戏目录执行 <code>npm run build</code>，再执行 <code>npx vite preview --host 127.0.0.1 --port 4173 --strictPort</code>。浏览器打开 <code>http://127.0.0.1:4173/${level.entry}</code> 后点“开始/继续”；同浏览器已有样板存档会恢复原挑战，做首次观察前用独立浏览器资料或确认无旧样板记录，不清正式档。</p><p>内容${escape(level.contentVersion)}；规则${escape(level.rulesVersion)}；独立槽<code>${escape(level.progressSlot)}</code>。${level.stageCount}幕，总N=${level.totalN}；抽样进度档${level.sourceProgress}不表示已完成主线关数。微信默认入口尚未装载这些独立样板。</p><h2>机器指标</h2>${metrics}<p>各幕可解、任意合法顺序无死局；深度按幕独立，不跨幕相加。${link(file, `${directory}/validation/result.json`, '本轮命令与实触摘要')}</p><h2>问题列表</h2>${list(level.issues.map(issue => issue.detail))}${level.contrastGroup ? `<p>属于${level.contrastGroup}组；${link(file, `${previous}/ab-controls.html`, '查看实际控制项与混杂')}。只比较具体样板，不作因果推断。</p>` : ''}<h2>实测与未测</h2>${table(['事项', '状态 / 证据'], [['机器求解与Chrome实触', escape(level.machineStatus)], ['自然首尝、分母、成熟数、区间、用时', '待真人（null；没有记录，不是0%）'], ['自然上手 / 理解失败 / 学习迁移 / 自愿继续', `待真人 · ${link(file, `${directory}/four-principles.html#${level.id}`, '填写四项体验表')}`], ['微信真机 / 低端性能 / 主观声音', '待真机'], ['真实广告', '未接入；本轮不测']])}<h2>逐幕观察与已有截图</h2>${stageEvidence}`));
}

const policy = {basis: 'D05样测基线，可在批次开始前修改并冻结', observationWindowHours: 24, idleAfterSeconds: 30,
  participantPlan: '后续建议20–30位新人，本任务未招募', actualParticipants: 0, deviations: null,
  analysisBoundary: '此文件是观察协议，不是P1-16分析器配置；P1-16仍固定24h/30s。改值须另行适配并验证分析口径，或人工按新协议计算并标注，不能用默认导出冒充新口径。',
};
output('observation-policy.json', policy);
const aggregates = {dataKind: 'template', measured: false, policy: 'observation-policy.json',
  instructions: '所有null均表示未观察。真实批次另存填写；不把本模板12行当首尝分母。',
  levels: levels.map(level => ({levelId: level.id, ...humanMetrics(),
    failedEpisodes: null, failureChoiceCounts: {restart: null, continue: null, finish: null, savedExit: null, noChoiceObserved: null},
    matureContinuedChallenges: null, completedAfterContinue: null,
    matureCompletedChallenges: null, actualNextLevelStarts: null, naturalFirstIntervalMethod: 'Wilson 95%，样本数为成熟首尝分母；0分母时率与区间均为null'})),
};
output('aggregate.template.json', aggregates);
const schema = read(`${directory}/records.schema.json`);
const eventRows = schema.properties.events.items.oneOf.map(event => [event.properties.type.const,
  Object.entries(event.properties.data.properties).map(([key, value]) => `${key}${value.enum ? `=${value.enum.join('/')}` : ''}`).join('；') || '{}']);
const recordContract = [
  '首尝分母由每个参与者/样板/内容和规则版本首次first_start确定；退出、重开、续玩都保留，resumed沿原challengeId不新增分母。',
  '仅首个challenge在冻结观察窗内、未续玩完成整关才算自然首尝通过；只清一幕不算。免费提示另列不扣分母，主持人解释另列并分层。',
  '成熟按首次开始+24h判断，与完成与否无关；未到期单列，到期仍未完成记未通过。报全分母、成熟/未成熟数、成熟通过数/率与Wilson 95%区间，0分母写未测/null。',
  '一次成功有效用时逐challenge列出；失败或重开挑战的有效用时另列，再报含成功与重试的累计有效用时。退出恢复仍属于同一次；累计重试不能当新增内容时长。',
  '有效=前台观察+操作。后台→广告→加载→暂停→闲置→切幕→观察/操作依次互斥；连续无真实活动30s起停累计，长思考也可能被截断。checkpoint不刷新活动。',
  '卷动只记录有效区间内动画并集，不重复扣除；切幕单列，并另报有效+切幕的前台总用时。缺离开标记的跨session间隔记未观察，止于最后事件，as-of只决定成熟。',
  '失败后选择按每个failed事件形成的失败片段记录：免费重开、合同续玩、结束、保存退出、未观察到选择；明确区分未选择与丢失观察。续玩来源tutorial/emergency/video只记实际已兑现来源，不据此推测shown/completed或收入。',
  '续玩后通关率分母=该样板首开观察窗已成熟、且窗内实际兑现续玩的challenge数；分子=其中窗内整关完成数，续玩后退出/再失败留分母。待真实数据填报。',
  '下一关启动率分母=该样板首开观察窗成熟且窗内整关完成的challenge数；分子=其完成后、同窗内确实first_start另一level的challenge数。choice=next-level仅表示意愿，不能当实际启动；同图replay不算下一关。',
  '观察优先自然错误；无错误可用事后诊断图，diagnosticOnly=true并注明独立诊断身份；同图重玩更快只算熟悉，不替代学习迁移。',
];
const worksheet = `# P1-17 观察员试玩记录模板\n\n状态：待真人 / 待真机。复制后另存；本文件不是真人数据。\n\n## 批次与参与者\n\n- 匿名participantId：____；观察员：____；日期/时区：____\n- 内容版本：commercial-samples-v1.1；规则版本：whole-v1.1；代码版本：____\n- 既有经验priorExperience：____；已接触的样板及顺序：____\n- plannedOrder：____；实际顺序及偏离原因：____；疲劳/学习效应：____\n- 设备/系统/浏览器版本：____；微信真机状态：待真机；低端性能：待真机\n- D05样测基线（可改，批次前冻结）：观察窗24h；闲置30s停累计；本批是否改值/原因：____\n- 若改参数：在observation-policy.json另存协议；P1-16分析器仍固定24h/30s，需另行适配验证或明确人工按新协议汇总。\n\n## 口径\n\n${recordContract.map((text, i) => `${i + 1}. ${text}`).join('\n')}\n\n## 单次挑战与逐幕原始记录（按实际复制）\n\n- levelId / stageId：____；challengeId：____；sessionId：____\n- 首次first_start UTC毫秒：____；窗截止：____；asOfMs：____；成熟/未成熟：____\n- 重开previousChallengeId→新challengeId：____（回第1幕）；保存退出/恢复：____（原ID）\n- 免费提示hint_used：____；主持人host_intervention原话与时点：____\n- 首触及前三次input（取消/空白也记）：____\n- 每次误卷：eventId / 真正ribbonId / covered、exit或both / 原话 / 下次检查位置：____\n- 失败幕位、最后一错、之后choice与时间：____\n- continue_granted来源 / requestId / delivery：____；续玩后通关/再失败/退出：____\n- 下一关意愿choice：____；实际另一levelId的first_start及UTC毫秒：____\n- 一次成功有效用时：____；失败/重开用时：____；全部累计有效用时：____\n- 观察/操作/后台/广告/加载/暂停/闲置/切幕/未观察毫秒：____；有效区间动画并集：____\n\n| eventId | sessionId | atMs（UTC整数毫秒） | levelId | stageId | challengeId | type | data（JSON） |\n|---|---|---|---|---|---|---|---|\n| ____ | ____ | ____ | ____ | ____ | ____ | ____ | ____ |\n\n事件不得倒序；新session先resumed，保留原eventId前缀并去重；恢复不重放input/stage_completed/grant。机器JSON以records.schema.json为准，未知/未发生的事件不要补造。\n\n## Schema事件data字段对照\n\n| type | data字段（均必填；无字段用{}） |\n|---|---|\n${eventRows.map(row => `| ${row[0]} | ${row[1]} |`).join('\n')}\n\n## 四项观察写回字段（按幕复制）\n\n- levelId / stageId：____\n- naturalStart（自然上手：前三次自主操作、引导/跳过）：____\n- failureUnderstanding（理解失败：具体挡路条及下一次做法）：____\n- transfer（学习迁移：新幕/新布局身份、同类复错）：____\n- voluntaryContinuation（自愿继续：可结束且无额外猫券，选择和原话）：____\n- diagnosticOnly：____（未观察保留null；诊断与自然失败分开）\n- fatigue：____\n\n未观察字段保持null；有真实观察才将复制的records.template.json的dataKind改为human-observation，不得将合成示例改名冒充真人。批次汇总填写aggregate.template.json；它是独立汇总表，不属于records.schema.json。\n\n## 顺序与汇总\n\n后续建议20–30位新人，尽量均分四序列：O1-O2-M1-M2、O2-O1-M2-M1、M1-M2-O2-O1、M2-M1-O1-O2。T1/T2教学单独观察，其余样板分散安排，不强迫一人一次做完12关；后续关已受教学者不称零经验。每关公布实际分母，按经验、提示、主持人、顺序与疲劳分层；无随机分配不作因果结论。\n\n默认合同分析（原记录另存，输出新目录）：\n\n\`npm run report:prototype -- --set revision-1.1 --out artifacts/commercial/P1-17/observed-export --records 真实记录.json --as-of UTC毫秒\`\n\n该命令核验生命周期并输出单人逐关/挑战用时；批次Wilson区间、失败选择/续玩通关/下一关启动率按上述分子分母另填汇总表，不声称P1-16已自动完成批次统计。\n`;
write('observation-template.md', worksheet);
write('observation.html', page('observation.html', '观察与记录合同', `<p class="notice">当前实际参与者0人。模板中的null均为未观察；没有时长、首尝率或真人通过结果。</p><p>${link('observation.html', `${directory}/observation-template.md`, '可填写的Markdown记录单')} · ${link('observation.html', `${directory}/records.template.json`, '机器记录空模板')} · ${link('observation.html', `${directory}/records.schema.json`, '原Schema')} · ${link('observation.html', `${directory}/aggregate.template.json`, '逐关汇总空表')} · ${link('observation.html', `${directory}/observation-policy.json`, '批次协议')}</p><p>D05样测基线：24h观察窗、闲置30s停累计，可在批次开始前调整并冻结。调整协议不会自动改变P1-16分析器，偏离须另行校准分析或明确人工统计。</p>${list(recordContract)}<h2>事件字段</h2>${table(['type', 'data必填字段'], eventRows.map(row => row.map(escape)))}<h2>后续样测安排</h2><p>建议20–30位新人、四种A/B先后序列均分；记录既有经验、实际顺序和疲劳，教学与同图重试单列。不要求每人一次做完12关。本轮未招募。</p><p>${escape(controls.order)}</p><p>${link('observation.html', 'docs/commercial-v1/prototype-report.md', '完整记录与计时合同')}。记录单负责人工观察；游戏未接遥测。</p>`));

const principles = [
  ['自然上手', 'naturalOnboarding', 'naturalStart'], ['理解失败', 'understandFailure', 'failureUnderstanding'],
  ['学习迁移', 'learningTransfer', 'transfer'], ['自愿继续', 'voluntaryContinuation', 'voluntaryContinuation'],
];
const principleSections = levels.map(level => `<section id="${level.id}" data-level="${level.id}"><h2>${level.id} · ${escape(level.name)}</h2><p>按幕记录：${level.stages.map(s => s.stageId).join('、')}。${link('four-principles.html', `${directory}/${level.checklist}`, '该关机器证据与问题')}</p>${principles.map(([label, briefKey, field]) => `<h3>${label}</h3><p>${escape(level.observations[briefKey])}</p><fieldset aria-label="${level.id}${label}">${[['pending', '待真人'], ['supported', '证据支持'], ['failed', '未达'], ['not-applicable', '不适用']].map(([value, text]) => `<label><input type="radio" name="${level.id}-${field}" value="${value}"${value === 'pending' ? ' checked' : ''}>${text}</label>`).join('')}</fieldset><label for="${level.id}-${field}-note">短评（现象/原话/事件ID及幕位）</label><textarea id="${level.id}-${field}-note" name="${level.id}-${field}-note"></textarea>`).join('')}<label for="${level.id}-diagnostic">诊断/自然错误、迁移目标、提示/解释、疲劳</label><textarea id="${level.id}-diagnostic"></textarea></section>`).join('');
write('four-principles.html', page('four-principles.html', '12关四项体验验收表', `<p class="notice">全部待真人。机器可解或实触通过不能代勾体验通过；无自然错误时可单列诊断，同图重玩更快不等于迁移。</p><p><label>匿名参与者 <input type="text" name="participantId"></label><label>观察员 / 日期 <input type="text" name="observer"></label></p><p>可直接勾选并填写短评后打印/存为PDF；刷新不保留填写。需长期保存时使用Markdown记录单，逐幕写回records的四项观察字段。</p><button type="button" onclick="window.print()">打印 / 存为PDF</button>${principleSections}`));

const decision = {status: '待真人与Mika/钟麟审阅', decision: null, owners: ['Mika', '钟麟'],
  condition: '若中后期主要反馈只是“更久找目标”，不进P4批产，须另立单一规则研究任务供Mika批准。',
  machineEvidence: levels.map(level => ({levelId: level.id, totalN: level.totalN, stageCount: level.stageCount,
    depthEdges: level.stages.map(s => s.depthEdges), openingEntries: level.stages.map(s => `${s.initialEntries.length}/${s.N}`)})),
  knownIssues, controls: 'ab-controls.json', humanEvidence: null, hardwareEvidence: null,
  nextResearch: '独立任务只检验一个明确规则假设；本任务不选择或实现新规则，不同轮叠加容量/配额等多套机制。',
  ownerNotes: null, reviewedAt: null,
};
output('stop-expansion.json', decision);
const decisionTable = table(['关', '总N / 幕数', '逐幕完整深度（边）', '逐幕开局入口'], decision.machineEvidence.map(row => [row.levelId, `${row.totalN} / ${row.stageCount}`, row.depthEdges.join(' / '), row.openingEntries.join('、')]));
write('stop-expansion.html', page('stop-expansion.html', '停止扩量决策草稿', `<p class="notice"><strong>${escape(decision.condition)}</strong></p><p>当前是决策材料，扩量决定待Mika/钟麟；机器证据没有证明兴趣成立，也没有触发真人结论。本轮不进入P2/P4，不重估120关批产工期。</p><h2>机器侧证据</h2>${decisionTable}<p>23幕共${report.stages.reduce((n, s) => n + s.entries.reachableStates, 0).toLocaleString('zh-CN')}个可达状态、死局0；完整深度按幕独立。低死局或长依赖链不能证明新发现、学习迁移或自愿继续。单入口比例恒等于N/(状态数−1)，不能作为额外独立难度证据。</p><h2>A/B披露</h2><h3>A：O1 / O2</h3>${list(controls.A.confounds)}<h3>B：M1 / M2</h3>${list(controls.B.confounds)}<p>${link('stop-expansion.html', `${previous}/ab-controls.html`, '逐幕控制项实值')} · ${link('stop-expansion.html', `${directory}/ab-controls.json`, 'A/B机器数据')}。相同总N不保证实际输入、观察范围或物理可读性相同。</p><h2>已知入口、轮廓与松度问题</h2>${list(issueSummaries)}<h2>等待哪些观察</h2>${list(['每关四项体验与新布局迁移、自然错误解释、释放后的连卷和无额外奖励继续选择。', '逐关首尝分母/成熟数/区间、免费提示与主持人介入、一次成功与累计重试用时；退出/重开/续玩留分母。', '失败选择、续玩后通关与下一关实际启动；广告曝光/收入未采集，不能据失败率推断广告需求。', 'D06样板微信真机、低端性能和主观声音均待真机；没有设备不填通过。'])}<h2>供负责人填写</h2><p>审阅人：____；日期：____；引用批次与证据：____</p><p>□ 继续样板观察　□ 停止扩量，另立单一规则研究任务　□ 证据充分后另行授权重估P4</p><p>理由及反证：____；未解决事项：____；下一任务单一假设：____</p><p>${escape(decision.nextResearch)}</p>`));

const sourcePaths = [`${previous}/report.json`, `${previous}/screenshots.json`, `${previous}/ab-controls.json`, `${previous}/records.schema.json`, `${previous}/records.template.json`,
  'docs/commercial-v1/design-principles.md', 'docs/commercial-v1/decisions-v1.1.md', 'docs/commercial-v1/backlog.md', 'docs/commercial-v1/samples-v1.json', 'docs/commercial-v1/prototype-report.md'];
output('report.json', {schemaVersion: 1, task: 'P1-17', scope: '工程准备与机器回归；不是真人或真机验收结论', runtimeConfig: false,
  requiredMachineJobsPassed: requiredPassed, actualParticipants: 0, humanStatus: '待真人', deviceStatus: '待真机',
  levels: levels.length, stages: report.stages.length, totalN: report.manifest.reduce((n, level) => n + level.totalN, 0),
  reachableStates: report.stages.reduce((n, s) => n + s.entries.reachableStates, 0), screenshotIndex: screenshots.reduce((n, row) => n + row.images.length, 0),
  package: pack, knownIssues, methods: 'methods.json', checklist: 'checklist.json', decision: 'stop-expansion.json',
  sources: Object.fromEntries(sourcePaths.map(path => [path, sha256(readFileSync(path))])),
});
write('index.html', page('index.html', 'P1-17 · 12关集中验收包', `<p class="notice">工程准备与机器回归。真人观察：待真人；微信样板与低端设备：待真机。扩量决定待Mika/钟麟。</p><p>12关、23幕、333条；全部22,214个可达状态穷举，死局0。${requiredPassed ? '本轮指定16项机器回归均已通过。' : '本轮机器回归尚未完成。'}验收包渲染及最终状态以${link('index.html', `${directory}/validation/result.json`, 'validation/result.json')}为准。</p><p>${link('index.html', `${directory}/observation.html`, '观察记录与分母合同')} · ${link('index.html', `${directory}/four-principles.html`, '每关四项体验表')} · ${link('index.html', `${directory}/stop-expansion.html`, '停止扩量决策草稿')} · ${link('index.html', `${directory}/methods.html`, '指标口径')}</p><h2>12关清单</h2>${table(['样板', '幕 / 总N', '完整深度（边）', '开局入口', '实测 / 未测'], levels.map(level => [link('index.html', `${directory}/${level.checklist}`, `${level.id} · ${level.name}`), `${level.stageCount} / ${level.totalN}`, level.stages.map(s => s.depthEdges).join(' / '), level.stages.map(s => `${s.initialEntries.length}/${s.N}`).join('、'), `${escape(level.machineStatus)}；待真人 / 待真机`]))}<h2>包体与旧证据保护</h2><p>game.js <strong class="metric">${pack.gameJSBytes.toLocaleString('zh-CN')}</strong>字节（基线61,764，增量${pack.gameJSBytes - 61764}）；主包<strong class="metric">${pack.mainBytes.toLocaleString('zh-CN')}</strong>字节 / 项目预算${pack.budget.toLocaleString('zh-CN')}字节；clay分包${pack.subpackages[0].bytes.toLocaleString('zh-CN')}字节。工具与模板不进入默认微信运行包，性能与主观声音待真机。</p><p>索引138张P1-11～15历史截图，含320/390/1280的开局/完成；哈希和字节见${link('index.html', `${directory}/screenshots.json`, '截图索引')}。目录需随仓库使用。${protection?.unchanged ? `已核对${protection.protectedFiles}份开工旧产物字节，回归写入已恢复。` : '旧产物保护待集中回归核对。'}${link('index.html', `${directory}/protection.json`, '保护结果')} · ${link('index.html', `${directory}/wechat-build.json`, '本轮构建包体')}。</p><h2>本轮披露</h2>${list(issueSummaries)}<p>观察窗默认24h、闲置30s停止累计，D05样测基线可改。尚无真人记录，各关分母、成熟数、自然首尝率、区间及用时全部为null，不能把模板当作12个分母。</p><p><strong>${escape(decision.condition)}</strong></p>`));
console.log(`P1-17验收包：12关清单、138项旧截图索引、观察模板、48项体验勾选、停止扩量草稿；game.js ${pack.gameJSBytes}字节，主包${pack.mainBytes}字节。`);
