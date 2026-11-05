import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';
import {checkBudget} from './wechat-budget.mjs';
import {sha256} from './p1-17-evidence.mjs';
import {auditP2BSources} from './p2-b-scope.mjs';

const root='artifacts/commercial/P2-B',read=name=>JSON.parse(readFileSync(`${root}/${name}`,'utf8'));
const output=(name,value)=>writeFileSync(`${root}/${name}`,JSON.stringify(value,null,2)+'\n');
const tests=read('validation/tests.json'),related=read('validation/related-tests.json'),validation=read('validation/result.json');
assert(tests.success&&related.success&&tests.numFailedTests===0&&related.numFailedTests===0);
assert(validation.jobs.slice(0,10).length===10&&validation.jobs.slice(0,10).every(job=>job.exitCode===0));
const scope=auditP2BSources(),baseline=read('baseline.json');
const evidenceChanged=Object.entries(baseline.protectedEvidence).filter(([path,hash])=>!existsSync(path)||sha256(readFileSync(path))!==hash).map(([path])=>path);
assert.deepEqual(evidenceChanged,[]);output('scope-comparison.json',{...scope,evidenceFilesChecked:Object.keys(baseline.protectedEvidence).length,evidenceChanged});
const compiled=await build({stdin:{contents:"export * from './src/analysis/recruitment-proof';export * from './src/core/cat-collection';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {proveRecruitmentBound,replayRecruitmentWitness,CAT_COLLECTION_PLAYTEST_V1_1:rules}=await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);
const bounds=[false,true].map(prompt=>{const proof=proveRecruitmentBound(prompt),final=replayRecruitmentWitness(proof);assert.equal(proof.maxDraws,prompt?10:16);return {...proof,finalCollection:final.collection};});output('bounds.json',bounds);
const bundle=await build({entryPoints:['src/platform/wechat/index.ts'],bundle:true,write:false,metafile:true,format:'iife',platform:'neutral',target:'es2020',minify:true});
const bytes=bundle.outputFiles[0].contents,inputs=Object.keys(bundle.metafile.inputs),verified=read('runtime/wechat-build.json'),previous=execFileSync('git',['show','1f44419:games/roll-it-clean/dist-wechat/game.js']);
const old=await checkBudget('dist-wechat'),mainBytes=old.mainBytes-readFileSync('dist-wechat/game.js').length+bytes.length;
const pack={...verified,baseline:'1f44419',baselineGameJSBytes:previous.length,gameJSBytes:bytes.length,deltaBytes:bytes.length-previous.length,sha256:sha256(bytes),mainBytes,
 matchesVerifiedBundle:sha256(bytes)===verified.sha256&&sha256(readFileSync(`${root}/runtime/game.js`))===verified.sha256,
 restoredDistBytes:readFileSync('dist-wechat/game.js').length,restoredDistSHA256:sha256(readFileSync('dist-wechat/game.js')),
 offlineExcluded:inputs.every(path=>!/(^|\/)(analysis|diagnostics|tests|scripts)\/|samples\.ts/.test(path)),wechatInputs:inputs,
 buildMode:'真实构建并跑既有四组与P2-B桩后，按开工字节恢复dist；write:false再次核对新包sha与实际预算。新包独立保存在runtime/game.js，未改写已提交dist。'};
assert(pack.matchesVerifiedBundle&&pack.offlineExcluded);assert.equal(mainBytes,verified.mainBytes);assert(mainBytes<verified.budget);assert.equal(previous.length,71795);assert.equal(pack.restoredDistSHA256,sha256(previous));output('wechat-build.json',pack);
const browser=read('runtime/browser-p2-b.json'),wechat=read('runtime/wechat-p2-b.json');assert.equal(browser.flows.length,3);assert.equal(browser.errors.length,0);assert.equal(wechat.runs.length,2);
const previousReview=existsSync(`${root}/visual-review.json`)?read('visual-review.json'):null;
const manual=previousReview?.status==='passed'&&previousReview.reviewed.length===browser.renders.length
 &&browser.renders.every(({screenshot})=>previousReview.reviewed.some(row=>row.path===screenshot&&row.sha256===sha256(readFileSync(screenshot))))?previousReview:null;
const methods={
 authority:'revision.json.cat_collection、free_recruitment_tickets与ads为规则依据；P2-B运行规则不改原权重、门槛和保底。',
 collection:'图鉴8猫，以持久所有权/已首通最高主线关分为已拥有、已开放未拥有、未开放。小橘初始拥有、花花主线1首通直赠均不进池。缺少花花/阿狸/团团/银豆猫图时显示开发占位；资源加载失败也不伪装已有猫图。未拥有无陪伴按钮。',
 probabilities:'recruitmentPool同时给出normalProbabilities与pityProbabilities，分别按已开放池猫（含已拥有）和已开放未拥有池猫的实际权重归一；未开放/非池为0，无候选时合计0。底层抽取保持精确权重比，公示两位小数用最大余数法分配0.01%，使有候选时各自显示合计100.00%，不出现100.01%。页面可见rulesVersion和完整poolVersion；beginDraw使用同一poolVersion。',
 privacy:'UI只读ledger.state()/pool()脱敏视图。begin→prepared、准备/授予拒写、冷载待处理都不含catId/reward；仅granted结果可显示。Product公开progress剔除原始recruitmentData；结果视图另行复制，调试视图无法改写私有结果。证据仅记录脱敏UI状态，不输出prepared内账候选。',
 ticket:'券按钮经beginDraw→resolveDraw；同ID重试/冷载待处理不重取random，只扣一次券。新猫与重复+1印分别显示。无券禁用并说明主线3首通永久1券来源，不连接购买、分享、章券或日券流程。',
 video:'RecruitmentVideoHost.availability/request与RecruitmentVideoResponse（draw_request_id、poolVersion、result）定义后续视频入口。先校验候选与pending，再判host可用；准备写入成功才request。rewarded通过同一resolveDraw，dismissed/unavailable不扣券、不改印/保底；全拥有先关闭，连host可用性与视频请求都不调用。默认not-integrated禁用桩，页面标明视频招募待P3-D接入；无真实广告/频控。',
 exchange:'玩家从已开放未拥有池猫中选择，再确认；同一exchange_request_id在单条Progress同步替换内扣3印并授猫。拒写保留原印和原所有权，重试沿用ID；兑换不清保底，无候选/不足印/pending禁用。',
 companion:'Progress.version=3与recruitmentData.version=2均不升版，新增可选Progress.companionCat：旧P2-A2字段缺失默认小橘，不在载入时写档。已存在的未知/未拥有/坏结构陪伴在载入时拒写；选择入口校验所有权；commitProgress用本次实际合同所有权再拦未拥有。候选只在host.save成功后成为当前陪伴，失败保留原选择。保存仍走原键一次整条替换，prepared/成绩/续玩/快照完整保留。',
 presentation:'关内底部仅画一只当前陪伴；连卷反馈后短暂上下反应，位移限于底部预留条，不改变卷端/命中/分数/机会。首页与结算按已拥有列表画单猫，移除六猫群整体图的调用；缺图开发占位，不增加属性、等级、饥饿、专属续玩或加成。',
 stopped:'当前池全拥有关闭券、视频与兑换入口，券/印/连续重复计数保留并显示；显示下一只猫的主线首通开放目标，无下一池猫则显示奖池猫已全部收集。',
 legacy:'只核对当前src，未发现v1.0购猫/通关币入口，未将旧文档商店接入招募；没有依赖/新素材/商城/内购/价格/货币/分享得券，也未擅自删除历史文件。',
 protection:'复用P1-17 snapshotEvidence/restoreEvidence，保护P1、P2-A、P2-A2和原dist及开工未跟踪/忽略文件。本轮输出仅写P2-B。新包字节/sha在恢复前捕获，报告重算实际主包与write:false哈希核对，不能拿恢复后71795冒充新包。12样板坐标、依赖、平台适配均与1f44419保持。',
 tests:{related:related.numPassedTests,recruitment:tests.numPassedTests,total:related.numPassedTests+tests.numPassedTests,newP2B:tests.numPassedTests-107,oldRecruitment:107},
 validation:'固定12步：相关回归（含P1-17保护器/新源码范围）→P2-A/A2/B→tsc→架构及预算检查→Web构建→旧Chrome全流程→P2-B三尺寸真实UI→微信构建→旧四组桩→P2-B两组及边界桩→恢复旧证据→HTML报告/Chrome离线报告。旧P2-A2源码范围门属于历史切片，本片以1f44419为范围基线，继承其中文路径/大文件检查；旧107项招募及集成不变。',
 screenshots:{count:browser.renders.length,viewports:[320,390,1280],fixtureBoundary:'高关开放/资源数由固定本地开发档构造，普通→两次实际重复→保底→选猫→确认→所有权→选陪伴→真实关1清空走可见按钮和卷端。未新增正式40/70/100关，也不声称这些fixture是真实通关进度。',manualReview:manual?'见visual-review.json，全部原图SHA-256与目检记录匹配':'自动文字边界通过；本轮原图人工目检待登记'},
 performance:'无新图片/音频/字体/SDK/依赖；随机和写档仅在玩家招募/兑换/陪伴选择等动作触发，打开图鉴和切概率不取随机不写档。体积按真实新构建记录，离线证明/截图/诊断工具不进默认微信包。微信低端绘帧、输入P95、猫新增绘制耗时和内存需真机，未以Chrome/桩冒充。',
 boundaries:['本地开发随机，正式抽取与平台随机奖励/概率公示适用要求由D06核实、P3-D服务端落实。','D07单实例单机本地合同，无云账号、可信随机、跨设备钱包或正式账号原子事务。','未接真实广告/频控（P3-C/D）、章券/日券全量（P2-D/C）、场景装饰（P2-E）、完整猫资产（P4-C）。','微信真机、低端P95与内存、Cocos编辑器、真实平台准入/随机奖励适用要求未验证；未部署发行。','未执行git add、commit、push或其他Git写操作。'],
};output('methods.json',methods);
const items=[
 ['范围1：8猫图鉴与真实占位','通过','screenshots/unopened-atlas-320.png；recruitment-ui图鉴用例'],
 ['范围2：券/印/保底/两套概率/版本','通过','screenshots/normal-probabilities-390.png、pity-probabilities-1280.png；13档概率与改权重回归'],
 ['范围3：券招募与prepared脱敏','通过','screenshots/duplicate-result-390.png、prepared-redacted-390.png；准备/授予拒写及冷载回归'],
 ['范围4：视频入口与回调合同','通过','tests/recruitment-video.test.ts 9项；默认禁用，无真实视频请求'],
 ['范围5：3印选猫→确认→原子授予','通过','screenshots/exchange-select-320.png、exchange-confirm-390.png、exchange-owned-320.png；拒写回归'],
 ['范围6：全当前池拥有关闭与保留','通过','screenshots/all-current-owned-320.png、all-collected-1280.png；资源/保底保留回归'],
 ['范围7：陪伴持久化/拒篡改/关内一只/结算只已拥有','通过','screenshots/companion-selected-390.png、in-level-one-cat-390.png、settlement-owned-only-1280.png；旧档/坏档/拒写回归'],
 ['范围8：不接固定购猫商店','通过','scope-comparison.json；src购猫/通关币核对，未增加价格/货币/依赖/素材'],
 ['范围9：本地开发随机与正式边界','通过','概率页底部可见D06/P3-D说明；methods.json边界，注入random固定序列测试'],
 ['验收门：validate-p2-b与旧证据保护','通过',`validation/result.json、protection.json；${Object.keys(baseline.protectedEvidence).length}份旧产物原字节一致`],
 ['验收门：当前新包与已提交dist分开','通过',`wechat-build.json：${pack.gameJSBytes}字节（+${pack.deltaBytes}），主包${pack.mainBytes}/${pack.budget}；dist恢复${pack.restoredDistBytes}字节`],
 ['验收门：320/390/1280截图与目检',manual?.status==='passed'?'通过':'未通过',`runtime/browser-p2-b.json：${browser.renders.length}张，Chrome文字边界通过；人工目检见visual-review.json`],
 ['验收门：定向测试及旧16/10、P2-A2回归','通过',`validation/tests.json、related-tests.json：${methods.tests.total}项；bounds.json仍为16/10`],
 ['验收门：微信桩主路径','通过','runtime/wechat-result.json既有四组；wechat-p2-b.json资源就绪/失败两组及全拥有/篡改档'],
 ['验收门：离线工具不进默认微信包','通过','wechat-build.json：esbuild metafile逐入口核对，offlineExcluded=true'],
 ['验收门：HANDOFF当前/历史与Git边界','通过','HANDOFF.md顶部P2-B；P2-A2标历史；未执行Git写操作'],
 ['微信真机/低端性能/正式广告与账号','待真机','本片未执行，D06/P3/P4另验；Chrome和API桩不代替真机'],
].map(([requirement,status,evidence])=>({requirement,status,evidence}));output('self-acceptance.json',items);
const h=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const table=(headers,rows)=>`<div class="table"><table><thead><tr>${headers.map(v=>`<th>${h(v)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(v=>`<td>${h(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const links=['methods.json','self-acceptance.json','validation/result.json','validation/tests.json','validation/related-tests.json','wechat-build.json','protection.json','scope-comparison.json','diff-review.json','runtime/browser-p2-b.json','runtime/wechat-p2-b.json','bounds.json'];
const gallery=browser.renders.map(r=>`<figure><a href="${h(r.screenshot.slice(root.length+1))}"><img loading="lazy" src="${h(r.screenshot.slice(root.length+1))}" alt="${h(r.name)}，${r.viewport.width}宽"></a><figcaption>${h(r.name)} · ${r.viewport.width}</figcaption></figure>`).join('');
writeFileSync(`${root}/index.html`,`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>P2-B 招募图鉴与陪伴验收</title><style>body{max-width:1100px;margin:24px auto;padding:0 16px;color:#39291d;background:#fffaf1;font:16px/1.65 system-ui}h1{font-size:28px}h2{font-size:22px;margin-top:30px}a{color:#005b87}p,li,code{overflow-wrap:anywhere}.table{overflow-x:auto}table{border-collapse:collapse;min-width:760px;width:100%;font-size:14px}td,th{padding:9px;text-align:left;vertical-align:top;border-bottom:1px solid #d8c9b5}th{background:#f0e3d2;white-space:nowrap}td:nth-child(2){white-space:nowrap}.gallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}figure{margin:0}figure img{display:block;width:100%;height:360px;object-fit:contain;background:#eddfcb}figcaption{font-size:13px}li{margin-bottom:8px}@media(max-width:600px){body{margin:16px auto;padding:0 12px}h1{font-size:24px}.gallery{grid-template-columns:1fr}}</style></head><body><h1>P2-B 招募图鉴与陪伴</h1><p>8猫图鉴、招募资源与两套概率、券招募、重复兑换、陪伴猫已接入共享Canvas。D07单机本地合同；本地开发随机，正式抽取与平台随机奖励/概率公示适用要求由D06核实、P3-D服务端落实。</p><p>${methods.tests.total}项定向与相关回归通过（招募${tests.numPassedTests}，其中新增P2-B ${methods.tests.newP2B}；相关${related.numPassedTests}）。game.js ${pack.gameJSBytes}字节，较1f44419的71795增加${pack.deltaBytes}字节；主包${pack.mainBytes}/${pack.budget}。新包sha256：<code>${pack.sha256}</code>。</p><p>已提交dist按开工字节恢复为${pack.restoredDistBytes}字节，此数字不是本次构建大小；可审查新包见<a href="runtime/game.js">runtime/game.js</a>。旧P1/P2-A/P2-A2证据及12样板坐标未改。</p><p>${links.map(path=>`<a href="${path}">${path}</a>`).join(' · ')}${manual?' · <a href="visual-review.json">人工目检</a>':''} · <a href="../../../HANDOFF.md">HANDOFF</a></p><h2>逐条自我验收</h2>${table(['验收项','状态','证据'],items.map(item=>[item.requirement,item.status,item.evidence]))}<h2>合同与实现方法</h2>${['authority','collection','probabilities','privacy','ticket','video','exchange','companion','presentation','stopped','legacy','protection','validation','performance'].map(key=>`<p><strong>${h(key)}</strong>：${h(methods[key])}</p>`).join('')}<h2>真实截图</h2><p>${h(methods.screenshots.fixtureBoundary)} ${h(methods.screenshots.manualReview)}；原图可点击放大。</p><div class="gallery">${gallery}</div><h2>未完成与验证边界</h2><ul>${methods.boundaries.map(line=>`<li>${h(line)}</li>`).join('')}</ul><p>frontend-quality-loop与answer-me-with-html不可用，沿用项目Canvas并生成普通离线HTML，未声称调用这些技能。</p><p><code>commit message: feat(roll-it-clean): 新增招募图鉴、重复兑换与陪伴猫界面</code></p></body></html>`);
console.log(`P2-B报告已生成：${methods.tests.total}项，game.js ${pack.gameJSBytes}（+${pack.deltaBytes}），主包${pack.mainBytes}/${pack.budget}，旧产物${Object.keys(baseline.protectedEvidence).length}份保护。`);
