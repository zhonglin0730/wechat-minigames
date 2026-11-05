import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';
import {checkBudget} from './wechat-budget.mjs';
import {sha256} from './p1-17-evidence.mjs';
import {auditP2ESources} from './p2-e-scope.mjs';
const root='artifacts/commercial/P2-E',read=name=>JSON.parse(readFileSync(`${root}/${name}`,'utf8')),output=(name,value)=>writeFileSync(`${root}/${name}`,JSON.stringify(value,null,2)+'\n');
const tests=read('validation/tests.json'),validation=read('validation/result.json'),baseline=read('baseline.json');
assert(tests.success&&tests.numFailedTests===0);assert(validation.jobs.length>=22&&validation.jobs.slice(0,22).every(j=>j.exitCode===0));
const evidenceChanged=Object.entries(baseline.protectedEvidence).filter(([path,hash])=>!existsSync(path)||sha256(readFileSync(path))!==hash).map(([path])=>path);assert.deepEqual(evidenceChanged,[]);
output('scope-comparison.json',{...auditP2ESources(),evidenceFilesChecked:Object.keys(baseline.protectedEvidence).length,evidenceChanged});
const compiled=await build({entryPoints:['src/platform/wechat/index.ts'],bundle:true,write:false,metafile:true,format:'iife',platform:'neutral',target:'es2020',minify:true});
const bytes=compiled.outputFiles[0].contents,inputs=Object.keys(compiled.metafile.inputs),verified=read('runtime/wechat-build.json');
const previous=execFileSync('git',['show','1574a2f:games/roll-it-clean/dist-wechat/game.js']),restored=readFileSync('dist-wechat/game.js'),old=await checkBudget('dist-wechat');
const pack={...verified,baseline:'1574a2f',baselineGameJSBytes:previous.length,baselineSHA256:sha256(previous),gameJSBytes:bytes.length,deltaBytes:bytes.length-previous.length,sha256:sha256(bytes),
 mainBytes:old.mainBytes-restored.length+bytes.length,matchesVerifiedBundle:sha256(bytes)===verified.sha256&&sha256(readFileSync(`${root}/runtime/game.js`))===verified.sha256,
 restoredDistBytes:restored.length,restoredDistSHA256:sha256(restored),offlineExcluded:inputs.every(path=>!/(^|\/)(analysis|diagnostics|tests|scripts)\/|samples\.ts/.test(path)),wechatInputs:inputs,
 policy:'新微信包跑全部桩后另存runtime/game.js，finally恢复开工dist、dist-wechat和clay-package；write:false比对本次构建，恢复后的109008不是本次体积。'};
assert.equal(previous.length,109008);assert.equal(sha256(previous),'cd874a5dfaee96150564b64bfe0fde2e70e29459d271d53918ff632b4cb3735a');
assert.equal(pack.restoredDistSHA256,pack.baselineSHA256);assert.equal(pack.mainBytes,verified.mainBytes);assert(pack.matchesVerifiedBundle&&pack.offlineExcluded&&pack.mainBytes<pack.budget);output('wechat-build.json',pack);
assert.equal(read('visual-review.json').status,'通过');
const browser=read('runtime/browser-p2-e.json'),wx=read('runtime/wechat-p2-e.json');assert.equal(browser.flows.length,3);assert.deepEqual(browser.errors,[]);assert.equal(browser.renders.length,60);assert(wx.all24Fixed&&wx.unknownSchemaZeroWrites);assert(read('protection.json').unchanged);assert.deepEqual(read('bounds.json').map(b=>b.maxDraws),[16,10]);
const targeted=tests.testResults.filter(file=>file.name.endsWith('/scene-display.test.ts')).reduce((n,file)=>n+file.assertionResults.length,0);
const methods={
 authority:'revision.json为规则准据，已读设计原则全文；普通通关获得外观，精通不是门槛，不增加条数/等待迫使继续。D01/D02均按建议默认，待钟麟确认。D01权益兼容与D02首次接纳日不变；本片只实现本地外观合同。',
 scenes:'每章20关：阳光窗台初始开放，手作书桌/软垫客厅/绿植阳台/暖灯茶室/屋顶星夜分别在真实主线成就达到20/40/60/80/100后免费开放；由P2-D已验证招募成就事实提供开章状态。prepared期间沿用原规则，终态结算事实再开放。未开放可预览锁态，不能使用或切换装饰。存档中的所有权和原选择保留，若所选场景未开放只暂用第1景。',
 slots:'沿用P2-D DECORATIONS，通过chapterId与revision.scene逐字段对应；24 id固定scene+slot_index，每景4槽。只保留selectedSceneId和enabledDecorIds，没有价格、商城、额外货币或任意坐标。未获得没有摆上按钮；同一槽只对应一个固定装饰。',
 ownership:'所有权只读permanentData.grants的kind=decor回执，不新建赠品、不改装饰[account,decorId]、迁移与章奖唯一键。场景开关无奖券/印支出，切换/关闭不丢所有权。装饰不进入可卷/计分/进度计算，关内仍一只P2-B陪伴猫。',
 storage:'Progress.version=3追加可选sceneDisplayData.version=1，旧档缺字段只读初始化。加载边界校验场景ID、数组、重复ID、真实所有权；未知schema/null/损坏/伪造所有权拒绝全部写入，不降级空档。选择沿用recruitment.settle→commitProgress整档同步替换，保存成功才生效；拒写保留最近成功全档，可见重试提示。prepared、pendingMainLevels、永久/日券待补和冻结候选不变，不公开候选。',
 assets:'本片无新正式素材。六景用不同结构的Canvas开发占位，24装饰以名称/固定槽占位标明开发占位。完全阻断13张现有clay图片请求后，纪念页仍可浏览/开关，24所有权和槽选择仍保留；不把图片状态写成所有权。P4-C才交完整资产。',
 ui:'首页→猫咪图鉴→纪念页，六景选择、四固定槽、未获得条件与已拥有开关、使用场景。锁态只预览。320/390/1280使用Google Chrome构建preview真实触摸；全景未获得/锁态、全景开放空槽、全24装备、纪念页、资源失败和关内单猫共60张，新界面目检见visual-review.json。另留6张改前截图。文字像素边界/控件边界与document无横向溢出自动检查，Canvas整句绘制不逐字换行。',
 protection:'复用P1-17保护器，覆盖P1/P2-A/A2/B/C/D和开工已有未跟踪/忽略文件。旧专项在临时目录执行，P1-04/06/07只沿用P2-D已验输入/Chrome环境适配，原业务断言/超时不变。finally恢复两端dist与clay-package原字节；P2-E证据独立目录。旧范围测试转当前授权清单，中文路径/>1MiB原图/12样板/依赖保护保留，P2-D永久奖励、招募、日券及平台接线加强为原字节保护。',
 bounds:'原P2-A/A2/B/C/D测试及旧Chrome/微信专项全部保留；离线证明上界仍为≤16/≤10，不跳过开放条件。旧P2-D合同证据重新在临时目录生成，不覆写旧报告。',
 performance:'固定6景/24槽，无网络依赖、计时器、拖动系统或逐帧持久化；仅选择/开关等既有保存触发写档。关内新增绘制限于场景占位及底部四个槽，保留游戏区与卷端命中。离线fixture/审计/证明不在默认微信依赖图。低端P95、帧率与内存未测，不能从桩或Chrome推断真机性能。',
 tests:{all:tests.numPassedTests,targeted,other:tests.numPassedTests-targeted,proofBounds:[16,10],fixedGateSteps:24},
 limits:['微信真机、低端P95/帧率/内存、Cocos编辑器待验；Chrome与微信API桩不替代真机。','六景和24装饰均为明确开发占位，完整美术/音频在P4-C；未新增120关正式内容。','D01/D02按建议默认，待钟麟确认；P2-F经济审查、D06正式随机奖励平台/素材适用要求仍待对应任务。','D07单实例本地合同；无真实后端/云账号/真实广告/跨设备事务或发布。','未执行git add、commit、push，未发送消息或发布任何外部变更。'],
};output('methods.json',methods);
const items=[
 ['远端main包含P2-D提交1574a2f','通过','baseline.json'],
 ['六场景随章免费开放；未开放不可用且保留所有权/选择','通过','catalog.json；validation/tests.json；runtime/browser-p2-e.json'],
 ['每景4固定槽、24 id/scene/slot_index逐一对照revision','通过','catalog.json；screenshots/equipped-scene-1-320.png至equipped-scene-6-1280.png'],
 ['无价格/商城/货币/自由摆放；未获得没有装备按钮','通过','validation/tests.json；screenshots/locked-or-unowned-scene-1-320.png'],
 ['纪念页浏览场景/装饰/槽状态，猫与装饰纯外观','通过','screenshots/；runtime/browser-p2-e.json'],
 ['全资源失败仍有开发占位，所有权与槽选择保留','通过','screenshots/resource-failed-memorial-320.png；runtime/wechat-p2-e.json'],
 ['P2-D发放/迁移/幂等、prepared/日券共存、坏档拒写','通过','scope-comparison.json；validation/tests.json；regression/commercial/P2-D/'],
 ['P2-B/C/D及相关P1旧回归、招募上界≤16/≤10','通过','validation/；bounds.json；regression/'],
 ['Chrome 320/390/1280真实渲染与目检，不遮卷端/不溢出','通过','runtime/browser-p2-e.json；visual-review.json；screenshots/'],
 ['关内陪伴猫仍一只，装饰只在底部预留区','通过','screenshots/in-level-one-cat-320.png；runtime/browser-p2-e.json'],
 ['全测、tsc/check、levels、双端构建与微信桩','通过','validation/result.json；validation/；wechat-build.json'],
 ['旧证据/两端dist/clay-package原字节恢复，样板/依赖/素材不变','通过','baseline.json；protection.json；scope-comparison.json'],
 ['微信主包<262144，离线fixture与审计不进默认包','通过','wechat-build.json；runtime/game.js'],
 ['微信真机/低端性能/Cocos','待真机','methods.json：未完成与风险'],
].map(([requirement,status,evidence])=>({requirement,status,evidence}));output('self-acceptance.json',items);
const reasons={
 'HANDOFF.md':'新增P2-E当前交接、开章/固定槽/占位与复用约束，P2-D标历史；D01/D02待确认保留。',
 'src/core/progress.ts':'识别并保留可选外观存档，不当成未知旧经济字段。',
 'src/core/scene-display.ts':'仅场景开放、固定槽选择、所有权与schema边界，不改奖励逻辑。',
 'src/copy.ts':'新增纪念页与占位/锁态短文案，集中管理玩家文案。',
 'src/render/product.ts':'接入整档保存、纪念页与外观占位；保持关内一只猫与游戏区。',
 'tests/scene-display.test.ts':`${targeted}项开章/24槽/拒写/坏档/共存/纯外观定向回归。`,
 'tests/p2-a2-scope.test.mjs':'旧中文路径和原图保护转到当前P2-E授权范围，断言保留。',
 'tests/p2-b-scope.test.mjs':'12样板与依赖保护保留，旧授权平台接线检查加强为平台/奖励/招募原字节保护。',
 'scripts/p2-e-scope.mjs':'固定1574a2f授权范围，保护P2-D规则和全部其他已有源码。',
 'scripts/p2-e-fixtures.mjs':'离线共享合同fixture只使用P2-D原函数构造回执，不进默认包。',
 'scripts/verify-p2-e-scope.mjs':'范围与原字节证据输出。','scripts/verify-p2-e-contract.mjs':'逐字段核revision及招募上界证明。',
 'scripts/verify-p2-e-browser.mjs':'改前留存、60张三尺寸Chrome实渲染/真实触摸与资源失败。',
 'scripts/verify-p2-e-wechat.mjs':'本次新包的六景24槽、冷恢复/失败/坏档和ES2020桩。',
 'scripts/validate-p2-e.mjs':'固定24步完整日志、临时旧专项、finally字节恢复。',
 'scripts/report-p2-e.mjs':'本轮HTML及JSON证据、构建大小/sha与逐条验收。','scripts/verify-p2-e.mjs':'报告Chrome三尺寸、断链、无外网与溢出检查。',
};output('diff-review.json',{review:'逐处必要性自审；无无关重构/新依赖/新正式素材/旧断言放松。',files:Object.entries(reasons).map(([path,reason])=>({path,reason})),unverified:methods.limits});
const h=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const links=['self-acceptance.json','methods.json','catalog.json','bounds.json','wechat-build.json','validation/result.json','validation/tests.json','protection.json','scope-comparison.json','diff-review.json','regression-adapters.json','runtime/browser-p2-e.json','runtime/wechat-p2-e.json','visual-review.json','validation/full.log'];
writeFileSync(`${root}/index.html`,`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>P2-E 场景固定槽与装饰验收</title><style>body{max-width:1100px;margin:24px auto;padding:0 16px;background:#fffaf1;color:#39291d;font:16px/1.65 system-ui}h1{font-size:28px}h2{font-size:21px;margin-top:28px}a{color:#005b87}p,li,code{overflow-wrap:anywhere}.table{overflow-x:auto}table{border-collapse:collapse;min-width:760px;width:100%;font-size:14px}td,th{padding:9px;text-align:left;vertical-align:top;border-bottom:1px solid #d8c9b5}th{background:#f0e3d2;white-space:nowrap}td:nth-child(2){white-space:nowrap}img{max-width:100%;height:auto}li{margin-bottom:8px}@media(max-width:600px){body{margin:16px auto;padding:0 12px}h1{font-size:24px}}</style></head><body><h1>P2-E 场景与固定槽</h1><p>本地开发合同：六景随章免费开放，24件赠品按固定槽摆上或收起。猫与装饰只换外观，不影响玩法；没有商城、货币价格或自由拖动。完整美术在P4-C，本片如实标明开发占位。</p><p>D01/D02按建议默认，待钟麟确认；沿用原发放/迁移/幂等和日券/精选。prepared候选仍隐藏，坏档拒写，不降级空档。未执行git add、commit、push，未发布。</p><p>全量${tests.numPassedTests}项，P2-E定向${targeted}项；招募上界16/10。固定24步日志见下方。本轮不是120关正式内容，章开放与全装饰截图使用离线合同fixture。</p><p>game.js ${pack.gameJSBytes}字节，相对1574a2f的109008增加${pack.deltaBytes}字节；主包${pack.mainBytes}/${pack.budget}，clay ${pack.subpackages.find(p=>p.root==='clay').bytes}。SHA-256：<code>${pack.sha256}</code>。新包<a href="runtime/game.js">runtime/game.js</a>；开工dist与clay-package已恢复。</p><p>${links.map(path=>`<a href="${path}">${path}</a>`).join(' · ')}</p><h2>逐条自我验收</h2><div class="table"><table><thead><tr><th>验收项</th><th>状态</th><th>证据</th></tr></thead><tbody>${items.map(i=>`<tr><td>${h(i.requirement)}</td><td>${h(i.status)}</td><td>${h(i.evidence)}</td></tr>`).join('')}</tbody></table></div><h2>Chrome真实截图</h2><p>320/390/1280各20张新界面，另6张改前。点击可查看原图；人工目检结论见visual-review.json。</p>${browser.renders.map(r=>`<p><a href="${r.screenshot.slice(root.length+1)}">${h(r.name)} · ${r.viewport.width}</a></p>`).join('')}<h2>方法与边界</h2>${Object.entries(methods).filter(([key])=>key!=='tests'&&key!=='limits').map(([key,value])=>`<p><strong>${h(key)}</strong>：${h(value)}</p>`).join('')}<h2>未完成与风险</h2><ul>${methods.limits.map(v=>`<li>${h(v)}</li>`).join('')}</ul><p>answer-me-with-html及frontend-quality-loop未安装，本轮直接生成普通HTML并依项目Canvas规范验收；未声称调用缺失技能。</p><p><code>commit message: feat(roll-it-clean): 新增场景固定槽与装饰展示</code></p></body></html>`);
console.log(`P2-E报告：全量${tests.numPassedTests}/定向${targeted}；game.js ${pack.gameJSBytes}（+${pack.deltaBytes}），主包${pack.mainBytes}/${pack.budget}。`);
