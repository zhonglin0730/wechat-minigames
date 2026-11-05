import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';
import {checkBudget} from './wechat-budget.mjs';
import {sha256} from './p1-17-evidence.mjs';
import {auditP2DSources} from './p2-d-scope.mjs';

const root='artifacts/commercial/P2-D',read=name=>JSON.parse(readFileSync(`${root}/${name}`,'utf8'));
const output=(name,value)=>writeFileSync(`${root}/${name}`,JSON.stringify(value,null,2)+'\n');
const tests=read('validation/tests.json'),validation=read('validation/result.json'),baseline=read('baseline.json');
assert(tests.success&&tests.numFailedTests===0);assert(validation.jobs.length>=18&&validation.jobs.slice(0,18).every(j=>j.exitCode===0));
const evidenceChanged=Object.entries(baseline.protectedEvidence).filter(([path,hash])=>!existsSync(path)||sha256(readFileSync(path))!==hash).map(([path])=>path);
assert.deepEqual(evidenceChanged,[]);const scope=auditP2DSources();output('scope-comparison.json',{...scope,evidenceFilesChecked:Object.keys(baseline.protectedEvidence).length,evidenceChanged});
const compiled=await build({entryPoints:['src/platform/wechat/index.ts'],bundle:true,write:false,metafile:true,format:'iife',platform:'neutral',target:'es2020',minify:true});
const bytes=compiled.outputFiles[0].contents,inputs=Object.keys(compiled.metafile.inputs),verified=read('runtime/wechat-build.json');
const previous=execFileSync('git',['show','af3dfb6:games/roll-it-clean/dist-wechat/game.js']),restored=readFileSync('dist-wechat/game.js'),old=await checkBudget('dist-wechat');
const pack={...verified,baseline:'af3dfb6',baselineGameJSBytes:previous.length,baselineSHA256:sha256(previous),gameJSBytes:bytes.length,deltaBytes:bytes.length-previous.length,sha256:sha256(bytes),
 mainBytes:old.mainBytes-restored.length+bytes.length,matchesVerifiedBundle:sha256(bytes)===verified.sha256&&sha256(readFileSync(`${root}/runtime/game.js`))===verified.sha256,
 restoredDistBytes:restored.length,restoredDistSHA256:sha256(restored),offlineExcluded:inputs.every(path=>!/(^|\/)(analysis|diagnostics|tests|scripts)\/|samples\.ts/.test(path)),wechatInputs:inputs,
 policy:'本次新构建先跑微信桩并另存runtime/game.js，然后恢复开工dist-wechat与clay-package。write:false核对本次新包；恢复后的98716字节不是本次构建体积。'};
assert.equal(previous.length,98716);assert.equal(sha256(previous),'57013cbe7d396d939943e5381d7fa9ca4fa663c10fa74952087a42a4270d1b7c');
assert.equal(pack.restoredDistSHA256,pack.baselineSHA256);assert.equal(pack.mainBytes,verified.mainBytes);assert(pack.matchesVerifiedBundle&&pack.offlineExcluded&&pack.mainBytes<pack.budget);output('wechat-build.json',pack);
const ledger=read('reward-ledger.json'),migration=read('migration-receipts.json'),audit=read('source-audit.json'),wechat=read('runtime/wechat-p2-d.json');
assert.equal(ledger.permanent.grants.filter(g=>g.kind==='decor').length,24);assert.equal(ledger.permanent.grants.filter(g=>g.kind==='chapter-ticket').length,6);
assert.equal(ledger.resources.freeTickets,7);assert(wechat.legacy20Migrated&&wechat.failedWritePreservesOriginal&&wechat.unknownRulesZeroWrites);
assert.deepEqual(read('bounds.json').map(b=>b.maxDraws),[16,10]);assert(read('protection.json').unchanged);
const contractTests=tests.testResults.filter(file=>file.name.endsWith('/permanent-rewards.test.ts')).reduce((n,file)=>n+file.assertionResults.length,0);
const harnessTests=tests.testResults.filter(file=>file.name.endsWith('/p2-d-regression.test.mjs')).reduce((n,file)=>n+file.assertionResults.length,0),targeted=contractTests+harnessTests;
const methods={
 authority:'revision.json为规则准据；D07单实例本地开发合同。按用户本片授权实现D01建议默认，待钟麟确认；不表示真实玩家权益政策已批准，不发布或部署。D02保持P2-C首次接纳日。设计原则全文已读，猫与赠品只要求整关通关，不能以满分/零错、延时或等待作为门槛。',
 sources:'历史提交b4aea92的37份src运行代码只读核对，执行原createProduct真实清完20关并失败/领取生成固定fixture；不是人工编造20个分数。旧fail当场写freeContinueUsed=true，resumeFailure未写领取凭证，因此失败展示与领取后的存档完全相同。只发现P2招募/日券账本的猫券印写入，没有发现旧购猫/通关币运行写入，结论不外推仓库外数据。',
 permanent:'初始小橘1只，关1花花1只，关3首券1张，20/40/60/80/100/120各章券1张，共7张永久券。24装饰独立decorId每5关一个，名称/章节/槽序/里程碑逐字段对照revision.json。所有权直接由kind=decor的唯一grant回执表达，不做P2-E场景槽展示，也没有新素材或商城。',
 events:'单幕主线只消费真实onComplete，多幕只消费whole-run.level_completed；stage_completed、失败、弃局、样板/fixture和精选不发永久奖励。低分整关照常推进猫成就与两集合日券，旧最佳成绩与多幕有版本recordAddress分开，不补精通/零错星级。',
 keys:'首通[account,永久主线ID]，旧单幕映射main-<原Level.id>，正式多幕使用定义永久id。章券[account,chapterId,chapter_first_clear_ticket]，装饰[account,decorId]；日券仍为[account,服务器接纳日,daily_two_distinct_ticket]。固定local-development-account是本地开发身份；入口、设备、显示日、重试和内容/规则版不创造额外首通键。',
 migration:'permanentData.version=1、规则版permanent-rewards-v1.1、迁移ID p2-d-permanent-legacy-v1。仅逐条1–20 bests、匹配正式定义的wholeProgress.completed或已保存主线完成队列作为事实，不按最高关/解锁补历史。已有花花所有权与关3首券标记只导入回执，花掉的券不再补；原抽取/兑换、余额、重复印与保底不丢。不明额外旧字段原样封存，未知旧币/猫券不换印、不编造猫ID映射。',
 d01:'按建议默认，待钟麟确认。沿用commercial-v1.1-teaching-continue-v1；明确claimed/教学granted凭证者不补。只有旧flag、没有实际领取证据者恢复一次教学资格；teachingMigration记录证据类别与恢复结果。那一代真正领过但没有存档凭证的玩家无法从本地档区分；此边界明确留给政策确认，不声称所有历史已领取者均可识别。',
 atomic:'冷载只校验/准备迁移，0次写入；首次正常保存才将回执与权益同档同步替换。新增永久奖励复用原recruitment.settle→commitProgress，不另建存储键。prepared期间保存firstClears+pendingClearKeys与原pendingMainLevels，保留冻结候选且公开视图仍隐藏catId/reward。原抽卡终态一次结算章券/赠品/日券；赠品不清保底。拒写保留最近成功全档，当前进程意图可重试；未提交的新操作不能承诺杀进程恢复。',
 corruption:'未知schema/规则版、坏进度/永久/招募/日券/续玩/wholeProgress阻止设置、开局和所有写入，不用默认空档覆盖。已结算首通缺对应赠品回执直接拒绝，避免把坏档再补券。pendingClearKeys仅与prepared共存。Web缺键undefined与明确的null/空对象/坏JSON区分；只有缺键才查v2。实际旧档的1–10关failureStreaks:0可读，防止当前规则边界误杀真实旧档。',
 queue:'与daily待同步队列、接纳回执、prepared冻结抽取及续玩迟到回调共存。关3迁移事实在prepared期间也保存开放日资格，终态同次结算首券、章券和已接纳日券，不偷改D02归日。100次事件、迁移、回执和冷载验证不多发。',
 protection:'P1/P2-A/A2/B/C及开工已有未跟踪/忽略证据由原P1-17保护器按原字节保护；旧专项在临时目录执行，原文件和业务断言/超时不改。P1-04/06/07执行副本只把任意纸面采样适配为P1-09可归属卷端并禁Chrome后台降频，哈希和可逆差异见regression-adapters.json。新门另保护Web dist；捕获新微信包并跑桩后finally恢复dist-wechat、Web dist与clay-package。不修改历史报告、12样板坐标、依赖和素材；旧范围回归只转到本片授权清单，中文路径和大于1MiB原图检查保留。',
 performance:'不逐帧计算或写奖励；校验在载入边界，只有有待补完成事实才结算永久奖励。仍沿用整档同步写入，账本随已完成主线最多120条/赠品回执增长；真实存储延迟、低端P95和内存待真机。本次微信包target=ES2020，桩显式移除Object.hasOwn/Array.at/Array.findLast，离线审计、历史fixture、证明和样板工具均不进默认微信依赖图。',
 visuals:'没有新增游戏可见UI，装饰场景展示留P2-E；旧游戏Chrome真实触摸/冷恢复、P2-B及P2-C三尺寸流程照常回归。本轮HTML证据另在Chrome以320/390/1280真实渲染，检查状态单行、链接和横向溢出，原图目检单独登记，不以编译代替渲染。',
 tests:{all:tests.numPassedTests,targeted,contractTests,harnessTests,other:tests.numPassedTests-targeted,proofBounds:[16,10],fixedGateSteps:20,oldAssertionsRetained:true},
 limits:['D01按建议默认，待钟麟确认；旧版实际领取却无回执者无法与仅展示失败者区分，不能宣称真实政策已批准。',
  '只能证明远端main包含af3dfb6；Git引用不能独立证明推送操作者身份或授权链。',
  'D07仍为单实例本地开发合同，不是可信服务端账本、跨设备一致性或可信随机；持续拒写而从未落盘的操作不能跨进程承诺恢复。',
  '离线120个合同完成输入仅验奖励表，不是120关正式盘面；P2-E场景槽、P2-F完整经济审查、P3真实服务端/云账号/广告、P4资产与内容扩量未做。',
  '微信真机、低端绘帧/输入与写存储P95/内存、真实广告及Cocos未验；Chrome和微信API桩不替代真机。',
  '未执行git add、commit、push或其他Git写操作，未发送消息、对外发布或部署。'],
};output('methods.json',methods);
const items=[
 ['范围1：起始/关1/关3、6章券、24独立装饰所有权','通过','reward-ledger.json；permanent-rewards.test.ts逐项24+6断言及revision.json对照'],
 ['范围2：真实整关、失败/弃局/中间幕/样板/精选隔离、低分日券与成就','通过','validation/tests.json；P1-04/06/07、P2-B/C Chrome回归日志'],
 ['范围3：跨任务唯一键、100次事件/迁移/回执与恢复不重发','通过',`reward-ledger.json、migration-receipts.json；${targeted}项P2-D定向回归`],
 ['范围4：真实旧20关与历史权益来源、成绩分档、未知旧币券不转印','通过','source-audit.json、legacy-source-fixture.json、migration-receipts.json'],
 ['范围5：D01三类证据/迁移ID、拒写/冷恢复与待确认边界','通过','migration-receipts.json、source-audit.json；HANDOFF顶部“按建议默认，待钟麟确认”'],
 ['范围6：坏档零写、最近成功全档、prepared/pendingMainLevels/日券/迟到回调共存','通过','validation/tests.json；runtime/wechat-p2-d.json；P2-C旧回归保留'],
 ['验收门：全测试、tsc/check、关卡检查、P1与P2-A/A2/B/C回归及16/10上界','通过',`validation/result.json、validation/tests.json（${tests.numPassedTests}项，其中P2-D ${targeted}）、bounds.json`],
 ['验收门：旧证据/未跟踪/忽略产物、12样板与dist原字节保护','通过',`protection.json、scope-comparison.json；${Object.keys(baseline.protectedEvidence).length}份旧产物及19份Web dist文件`],
 ['验收门：Web/微信构建、新包字节/增量/SHA/262144预算与ES2020桩','通过','wechat-build.json、runtime/game.js、runtime/wechat-p2-d.json、validation/wechat-build.log'],
 ['验收门：无新增游戏可见UI，旧Chrome流程及HTML三尺寸真实渲染','通过','validation/browser-*.log、report-render.json；装饰展示留P2-E'],
 ['验收门：HTML/methods/self-acceptance、来源审计/迁移回执、完整日志和HANDOFF','通过','index.html、methods.json、self-acceptance.json、diff-review.json、validation/'],
 ['微信真机/低端性能/内存/真实广告/Cocos','待真机','D06与P3/P4另验；本轮仅Chrome和微信API桩'],
].map(([requirement,status,evidence])=>({requirement,status,evidence}));output('self-acceptance.json',items);
const reasons={
 'HANDOFF.md':'新增P2-D当前节，记录D01待确认、真实来源与写入边界，P2-C标历史。',
 'src/core/permanent-rewards.ts':'永久奖励目录、唯一键、逐条迁移来源、待补事实和回执校验。',
 'src/core/progress.ts':'保留永久合同与不明旧字段；坏结构不覆盖，真实旧档仍可读。',
 'src/core/continue-ledger.ts':'D01来源回执与坏合同零写；保留既有迁移ID、资格及迟到回调语义。',
 'src/core/whole-run.ts':'只有缺失字段才初始化成绩；null/空对象损坏档拒绝。',
 'src/core/daily.ts':'复用同一本地account常量，不改D02和日券策略。',
 'src/render/product.ts':'把真实整关、迁移和永久奖励接入原整档事务，prepared待补、日券开放日资格共存。',
 'src/platform/progress.ts':'只有缺键才回退v2，关键旧键读失败不当空档。',
 'src/platform/web/records.ts':'缺键undefined与明确坏JSON/null区别；沿用原同步存储。',
 'tests/permanent-rewards.test.ts':`${contractTests}项定向奖励/迁移/幂等/拒写/平台回归。`,
 'tests/fixtures/legacy-p2-d.json':'固定历史原运行生成的20关真实存档，离线测试输入。',
 'tests/p2-a2-scope.test.mjs':'旧中文路径/大图保护转入当前P2-D范围，原断言不删。',
 'tests/p2-b-scope.test.mjs':'旧12样板/依赖/中文路径保护转入当前P2-D范围，原断言不删。',
 'scripts/audit-p2-d.mjs':'可重现历史运行、来源审计，不凭文档猜经济来源。',
 'scripts/p2-d-scope.mjs':'按af3dfb6保护已有源码和12样板，历史范围脚本不改。',
 'scripts/p2-d-regression.mjs':'临时P1执行副本适配当前卷端输入，哈希与可逆比较保护原业务断言/超时。',
 'tests/p2-d-regression.test.mjs':'固定原专项字节、业务断言/超时与可归属卷端适配范围。',
 'scripts/verify-p2-d-contract.mjs':'离线导出实际迁移回执、奖励来源和16/10上界。',
 'scripts/verify-p2-d-wechat.mjs':'验证本次真实game.js的迁移、拒写、冷恢复及ES2020主路径。',
 'scripts/validate-p2-d.mjs':'固定20步验收、旧专项临时目录、旧证据与两端dist finally恢复，完整失败日志留存。',
 'scripts/report-p2-d.mjs':'生成本轮可打开HTML、包体与逐项证据，不改历史报告。',
 'scripts/verify-p2-d.mjs':'Chrome三尺寸检查离线报告、断链、溢出与状态逐字换行。',
};
output('diff-review.json',{review:'逐处必要性自审；无无关重构/新依赖/新素材/旧测试断言删除。',files:Object.entries(reasons).map(([path,reason])=>({path,reason})),
 unverified:methods.limits,regressionScope:scope.changed});
const h=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const links=['self-acceptance.json','methods.json','source-audit.json','legacy-source-fixture.json','migration-receipts.json','reward-ledger.json','bounds.json','wechat-build.json','validation/result.json','validation/tests.json','protection.json','scope-comparison.json','diff-review.json','regression-adapters.json','runtime/wechat-p2-d.json'];
const decorRows=ledger.permanent.grants.filter(g=>g.kind==='decor').map(g=>`<tr><td>${h(g.itemId)}</td><td>已获得</td><td><code>${h(g.key)}</code></td><td><code>${h(g.clearKey)}</code></td></tr>`).join('');
writeFileSync(`${root}/index.html`,`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>P2-D 永久奖励与迁移验收</title><style>body{max-width:1100px;margin:24px auto;padding:0 16px;background:#fffaf1;color:#39291d;font:16px/1.65 system-ui}h1{font-size:28px}h2{font-size:21px;margin-top:28px}a{color:#005b87}p,li,code{overflow-wrap:anywhere}.table{overflow-x:auto}table{border-collapse:collapse;min-width:760px;width:100%;font-size:14px}td,th{padding:9px;text-align:left;vertical-align:top;border-bottom:1px solid #d8c9b5}th{background:#f0e3d2;white-space:nowrap}td:nth-child(2){white-space:nowrap}li{margin-bottom:8px}@media(max-width:600px){body{margin:16px auto;padding:0 12px}h1{font-size:24px}}</style></head><body><h1>P2-D 奖励、迁移与幂等</h1><p>本地开发合同：起始小橘、关1花花、关3首券，加6章券和24件独立装饰。普通整关通关即可获得，精通成绩另记。D01按建议默认，待钟麟确认；D07本地边界，D02沿用P2-C归日策略，没有真实玩家权益政策批准或自动部署。</p><p>全量${tests.numPassedTests}项，P2-D定向${targeted}项，其他${tests.numPassedTests-targeted}项；旧招募上界16/10保持。固定验收门20步，最终状态见<a href="validation/result.json">完整日志索引</a>。</p><p>本次game.js ${pack.gameJSBytes}字节，相对af3dfb6的98716增加${pack.deltaBytes}字节；主包${pack.mainBytes}/${pack.budget}，clay ${pack.subpackages.find(p=>p.root==='clay').bytes}。SHA-256：<code>${pack.sha256}</code>。新包另存<a href="runtime/game.js">runtime/game.js</a>；开工dist已恢复为98716字节，旧数字不当本次体积。</p><p>${links.map(path=>`<a href="${path}">${path}</a>`).join(' · ')} · <a href="../../../HANDOFF.md">HANDOFF</a></p><h2>逐条自我验收</h2><div class="table"><table><thead><tr><th>验收项</th><th>状态</th><th>证据</th></tr></thead><tbody>${items.map(i=>`<tr><td>${h(i.requirement)}</td><td>${h(i.status)}</td><td>${h(i.evidence)}</td></tr>`).join('')}</tbody></table></div><h2>来源与迁移边界</h2><p>固定历史提交${audit.reference}，${audit.oldEconomy.auditedRuntimeFiles}份运行源码核对；真正清完20关的fixture证明逐关历史分。旧版仅展示失败与真正领取后的存档完全相同；没有领取凭证就无法追溯。已有claimed或教学granted凭证不补，无实际领取证据者按建议恢复一次教学资格；待钟麟确认。</p><p>重复载入只读，迁移与权益同档原子替换；未知schema/规则和损坏档零写。旧币/猫券未知来源字段原样封存，不1:1转重复印。prepared候选不公开，原抽取终态再同次补日券/章券/赠品，赠品不清保底。</p><h2>24装饰所有权合同</h2><p>下表来自离线120个合同完成事实，包含来源唯一键；不是120关正式内容，也不是P2-E场景展示。游戏没有新增装饰可见UI。</p><div class="table"><table><thead><tr><th>装饰ID</th><th>所有权</th><th>授予键</th><th>主线来源</th></tr></thead><tbody>${decorRows}</tbody></table></div><h2>方法与写入边界</h2>${['authority','sources','permanent','events','keys','migration','d01','atomic','corruption','queue','protection','performance','visuals'].map(key=>`<p><strong>${h(key)}</strong>：${h(methods[key])}</p>`).join('')}<h2>未完成与风险</h2><ul>${methods.limits.map(v=>`<li>${h(v)}</li>`).join('')}</ul><p>answer-me-with-html不可用，本轮直接生成普通HTML，没有声称调用该技能。报告渲染图与人工目检见report-render.json、visual-review.json。</p><p><code>commit message: feat(roll-it-clean): 完善永久奖励、历史迁移与幂等合同</code></p></body></html>`);
console.log(`P2-D报告：全量${tests.numPassedTests}项/定向${targeted}项；game.js ${pack.gameJSBytes}（+${pack.deltaBytes}），主包${pack.mainBytes}/${pack.budget}。`);
