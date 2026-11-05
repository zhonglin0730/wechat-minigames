import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';
import {checkBudget} from './wechat-budget.mjs';
import {sha256} from './p1-17-evidence.mjs';
import {auditP2CSources} from './p2-c-scope.mjs';

const root='artifacts/commercial/P2-C',read=name=>JSON.parse(readFileSync(`${root}/${name}`,'utf8'));
const output=(name,value)=>writeFileSync(`${root}/${name}`,JSON.stringify(value,null,2)+'\n');
const tests=read('validation/tests.json'),validation=read('validation/result.json'),baseline=read('baseline.json');
assert(tests.success&&tests.numFailedTests===0);assert(validation.jobs.length>=12&&validation.jobs.slice(0,12).every(job=>job.exitCode===0));
const evidenceChanged=Object.entries(baseline.protectedEvidence).filter(([path,hash])=>!existsSync(path)||sha256(readFileSync(path))!==hash).map(([path])=>path);
assert.deepEqual(evidenceChanged,[]);const scope=auditP2CSources();output('scope-comparison.json',{...scope,evidenceFilesChecked:Object.keys(baseline.protectedEvidence).length,evidenceChanged});
const bundled=await build({entryPoints:['src/platform/wechat/index.ts'],bundle:true,write:false,metafile:true,format:'iife',platform:'neutral',target:'es2020',minify:true});
const bytes=bundled.outputFiles[0].contents,inputs=Object.keys(bundled.metafile.inputs),verified=read('runtime/wechat-build.json'),previous=execFileSync('git',['show','3943539:games/roll-it-clean/dist-wechat/game.js']);
const old=await checkBudget('dist-wechat'),mainBytes=old.mainBytes-readFileSync('dist-wechat/game.js').length+bytes.length;
const pack={...verified,baseline:'3943539',baselineGameJSBytes:previous.length,baselineSHA256:sha256(previous),gameJSBytes:bytes.length,deltaBytes:bytes.length-previous.length,sha256:sha256(bytes),mainBytes,
 matchesVerifiedBundle:sha256(bytes)===verified.sha256&&sha256(readFileSync(`${root}/runtime/game.js`))===verified.sha256,
 restoredDistBytes:readFileSync('dist-wechat/game.js').length,restoredDistSHA256:sha256(readFileSync('dist-wechat/game.js')),
 offlineExcluded:inputs.every(path=>!/(^|\/)(analysis|diagnostics|tests|scripts)\/|samples\.ts/.test(path)),wechatInputs:inputs,
 policy:'先构建并跑微信桩，捕获本次包体与runtime/game.js，再按开工字节恢复dist。write:false重新核对新包，恢复后的85320不能当作本次包体。'};
assert(pack.matchesVerifiedBundle&&pack.offlineExcluded);assert.equal(mainBytes,verified.mainBytes);assert(mainBytes<pack.budget);assert.equal(previous.length,85320);assert.equal(pack.restoredDistSHA256,sha256(previous));output('wechat-build.json',pack);
const compiled=await build({stdin:{contents:"export * from './src/analysis/recruitment-proof';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {proveRecruitmentBound}=await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);
const bounds=[false,true].map(exchange=>{const proof=proveRecruitmentBound(exchange);return {exchange,maxDraws:proof.maxDraws};});assert.deepEqual(bounds.map(b=>b.maxDraws),[16,10]);output('bounds.json',bounds);
const browser=read('runtime/browser-p2-c.json'),wechat=read('runtime/wechat-p2-c.json');assert.equal(browser.flows.length,3);assert.deepEqual(browser.errors,[]);assert(wechat.main1To3&&wechat.offlineColdRestore);
const review=existsSync(`${root}/visual-review.json`)?read('visual-review.json'):null;
const manual=review?.status==='passed'&&review.reviewed.length===browser.renders.length&&browser.renders.every(r=>review.reviewed.some(v=>v.path===r.screenshot&&v.sha256===sha256(readFileSync(r.screenshot))));
const dailyTests=tests.testResults.filter(file=>/\/daily(-integration)?\.test\.ts$/.test(file.name)).reduce((n,file)=>n+file.assertionResults.length,0);
const methods={
 authority:'revision.json为合同依据；D07单机本地开发合同。D02按建议默认，待钟麟确认；改策略只影响待同步归日函数completionDayFromAcceptance。backlog第20行的待决限制未被当作真实权益授权；本片按用户明确指令推进本地合同。',
 featured:'每天1题。固定featured-fixture-list-v1 / placeholder-main-1，只读引用已验收主线关1，不改坐标；可见标注开发占位题、非正式精选题库。题日和题单版本在新挑战开始时冻结，恢复同challenge沿用原题；只看题页不提前冻结，免费重来新challenge按当天取题。旧42/120简报未进入运行题库。',
 isolation:'featuredRecords按[questionDate,listVersion,questionId]独立命名空间；active保存冻结题与独立快照。复用同一createGame规则而在切入口时装载各自records，主线快照保留。精选不写主线bests/解锁/教学标记，不调用completeMainLevel，因此无花花、关3永久券、章奖或精选专属货币。只有已接纳的整关完成可参与通用日券。',
 canonical:'canonicalContentIdentity从真实stages的frame、长度、宽度、卷向、z生成完整排序布局集合串，忽略entry_mode、display_date、retry_id、skin_or_palette和同布局集合顺序/重复幕。不给入口、日期、关名或contentSet缓存决定内容身份，不使用短哈希碰撞替代。',
 events:'真实单幕主线只在onComplete触发；多幕主线只在whole-run的level_completed触发；精选同样只在整关清空入队。事件记录type、canonicalIdentity、questionDate、entryMode、challengeId与本地eventId。单幕/中间幕、失败、弃局、续玩中途均没有日券事实；重放eventId不变。',
 day:'D02归日仅取serverAccept(event)的accepted/serverDay，题日与客户端Date均不参与奖日凭证。11月4日开局的精选在11月5日完成，题日仍为4日，接纳日与日券事实归5日。离线完成在6日首次接纳则归6日。平台默认createLocalServerAccept用设备时间模拟北京时间，明确显示本地模拟接纳，绝非可信服务器时间；P3-E替换服务端题单、时钟与事务。',
 queue:'Progress.version=3追加可选dailyData.version=1，沿用原存储键。仅字段缺失初始化空合同且冷载不写；未知/坏队列/回执/快照/账号结构阻止全部写入。完成先将队列和整关成绩/招募事实整条持久化；拒绝/离线保持队列。接纳后出队、更新集合事实、发券回执及招募余额同次Progress替换。写失败保留durable队列，实例内记首次回执并在重试时复用。持续拒写后杀进程只保证最近成功全档；未落盘接纳回执依赖未来真实服务端重放，本地桩不能承诺跨进程权威首次接纳日。',
 ticket:'同账号接纳日内2个不同canonical集合，发1张draw_tickets；唯一键[account_id,completion_day_key,daily_two_distinct_ticket]持久幂等。发券通过recruitment的settle→save整条替换，不动印、所有权或保底。prepared期间持久化已接纳事实但不发券，原rewarded/dismissed/unavailable终态同次结算日券；券prepared同时扣原券补日券。grant拒写/冷载/100次重试覆盖。',
 unlock:'只以关3首通永久券回执证明任务已开放，不从更高关事实推断。开放前事实仍存；接纳时记录任务已开放的当日资格，开放当天回看同日已接纳的1/2集合，其他日不开启补发。prepared期间关3事实沿P2-A2队列，抽卡终态后补永久券并结算同日资格。',
 ui:'首页每日精选入口显示题日和完成状态；独立题页可继续/免费重来。日券卡显示未开放、0/1/2种、已领取、待同步N条、联网确认后计入当日、同一关换入口不重复计数，以及精选最近题日/接纳日。没有商城、价格、分享得券、新货币或新素材。所有可见文案在src/copy.ts，共享Canvas两端同一布局。',
 screenshots:{count:browser.renders.length,widths:[320,390,1280],manualReview:manual?'所有原图已实看，SHA-256匹配visual-review.json':'人工目检待登记',
  fixtureBoundary:'Chrome构建preview，真实touchscreen.tap按钮/卷端；固定时钟、离线状态、已有关3开放档为本地fixture。开放前主线1→2→3和精选实际清空。反序截图由只读关1/2生成同集合反序的两条本地接纳事实，UI验证仍1种；runtime/reordered-fixture.json保留原身份。未冒称正式题库/真实服务端或微信真机。'},
 protection:'沿用P1-17 snapshotEvidence/restoreEvidence，冻结并逐字节保护P1/P2-A/P2-A2/P2-B、已提交dist及开工已有未跟踪/忽略文件。P2-C旧范围基线3943539；旧A2/B范围回归仅转入当前授权范围，中文路径、>1MiB原图与12样板10源码检查仍保留。旧报告/范围脚本不改。',
 performance:'无新依赖/素材/SDK。布局集合元数据在内容初始化时生成，事件规范身份在整关完成边界计算；联网与写档在事件边界触发，不逐帧计算规范身份或调用serverAccept。微信target=es2020，桩移除Object.hasOwn、Array.at、Array.findLast后跑主路径；离线证明/fixture工具/样板不进入默认微信包。包体使用本次构建实值；低端P95、内存与网络真实成本尚待真机/P3。',
 tests:{all:tests.numPassedTests,daily:dailyTests,other:tests.numPassedTests-dailyTests,bounds:[16,10],noTestDeletions:true},
 boundaries:['D02按建议默认，待钟麟确认；改策略只影响待同步归日函数。','真实服务端题单/服务器时间/日券事务在P3-E；云账号/跨设备在P3-A，本片本地账号固定为local-development-account。','P2-D章券/24赠品/历史权益全量迁移、真实广告与频控P3-C/D、正式题库P4-B和P4资产发行未做。','微信真机、低端绘帧/输入P95/内存、真实广告与Cocos未验；Chrome/微信API桩不等于真机。','未执行git add、commit、push或其他Git写操作；已提交dist保持85320原字节。'],
};output('methods.json',methods);
const items=[
 ['范围1：每日1题冻结、占位标注、主线与奖励隔离','通过','src/core/content-catalog.ts；daily-integration.test.ts；screenshots/featured-question-320.png、featured-completed-replay-390.png'],
 ['范围2：canonical忽略五项、同集合跨入口/反序仍1种','通过','daily.test.ts；runtime/reordered-fixture.json；screenshots/same-set-different-entry-320.png、same-set-reordered-fixture-390.png'],
 ['范围3：两集合1日券、唯一键、整条替换、不清保底与prepared共存','通过','daily.test.ts、daily-integration.test.ts；screenshots/two-distinct-ticket-claimed-390.png'],
 ['范围4：关3前未开放、开放当天回看先前事实','通过','screenshots/before-level-3-locked-320.png、unlocked-lookback-one-390.png、level-3-unlock-lookback-two-claimed-1280.png'],
 ['范围5：11月4日题跨午夜，服务器11月5日日券','通过','screenshots/frozen-question-after-midnight-320.png、cross-midnight-question-4-award-5-390.png；runtime/browser-p2-c.json'],
 ['范围6：Progress队列冷恢复、成功原子出队、离线/拒绝保留、旧档/坏档','通过','daily-integration.test.ts；screenshots/offline-cold-restored-320.png、online-accepted-next-day-390.png'],
 ['范围7：首页/题页/日券卡完整可见，无商城/额外货币','通过','screenshots/home-320.png、featured-question-390.png；runtime/browser-p2-c.json'],
 ['D02默认与边界记录','通过','methods.json：按建议默认，待钟麟确认；改策略只影响待同步归日函数completionDayFromAcceptance；HANDOFF.md顶部'],
 ['验收门：validate-p2-c固定14步及HTML/methods/self-acceptance/截图/构建记录','通过','validation/result.json、index.html、methods.json、self-acceptance.json、wechat-build.json'],
 ['验收门：旧P1/A/A2/B、未跟踪/忽略产物与12样板保护','通过',`protection.json、scope-comparison.json：${Object.keys(baseline.protectedEvidence).length}份旧产物；12样板10源码未改`],
 ['验收门：本次包体与恢复dist分开记录','通过',`wechat-build.json：新game.js ${pack.gameJSBytes}（+${pack.deltaBytes}），主包${pack.mainBytes}/${pack.budget}；恢复dist ${pack.restoredDistBytes}`],
 ['验收门：320/390/1280真实Chrome截图、文字不溢出/不逐字换行/不遮卷端',manual?'通过':'未通过',`runtime/browser-p2-c.json：${browser.renders.length}张，文字/控件边界与卷端间距断言；visual-review.json人工目检`],
 ['验收门：定向覆盖、100次幂等、旧16/10/A2/B回归','通过',`validation/tests.json：全量${tests.numPassedTests}项，其中P2-C ${dailyTests}；bounds.json=16/10；validation/browser-p2-b.log`],
 ['验收门：微信主路径、ES2020内建API与离线工具排除','通过','runtime/wechat-p2-c.json、wechat-p2-b.log、wechat-regression.log；wechat-build.json.metafile'],
 ['验收门：HANDOFF当前/历史、逐文件diff自审与Git边界','通过','HANDOFF.md顶部P2-C、P2-B标历史；diff-review.json；无Git写操作'],
 ['微信真机与低端性能','待真机','D06真机另验；本片仅Chrome与微信API桩。真实服务端/账号/广告按范围留P3，未部署发行'],
].map(([requirement,status,evidence])=>({requirement,status,evidence}));output('self-acceptance.json',items);
const h=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const gallery=browser.renders.map(r=>`<figure><a href="${h(r.screenshot.slice(root.length+1))}"><img loading="lazy" src="${h(r.screenshot.slice(root.length+1))}" alt="${h(r.name)}，${r.viewport.width}宽"></a><figcaption>${h(r.name)} · ${r.viewport.width}</figcaption></figure>`).join('');
const links=['methods.json','self-acceptance.json','validation/result.json','validation/tests.json','wechat-build.json','protection.json','scope-comparison.json','diff-review.json','runtime/browser-p2-c.json','runtime/wechat-p2-c.json','runtime/reordered-fixture.json','bounds.json'];
writeFileSync(`${root}/index.html`,`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>P2-C 每日精选与日券验收</title><style>body{max-width:1100px;margin:24px auto;padding:0 16px;background:#fffaf1;color:#39291d;font:16px/1.65 system-ui}h1{font-size:28px}h2{font-size:22px;margin-top:30px}a{color:#005b87}p,li,code{overflow-wrap:anywhere}.table{overflow-x:auto}table{border-collapse:collapse;min-width:760px;width:100%;font-size:14px}td,th{padding:9px;text-align:left;vertical-align:top;border-bottom:1px solid #d8c9b5}th{background:#f0e3d2;white-space:nowrap}td:nth-child(2){white-space:nowrap}.gallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}figure{margin:0}figure img{display:block;width:100%;height:360px;object-fit:contain;background:#eddfcb}figcaption{font-size:13px}li{margin-bottom:8px}@media(max-width:600px){body{margin:16px auto;padding:0 12px}h1{font-size:24px}.gallery{grid-template-columns:1fr}}</style></head><body><h1>P2-C 每日精选与两不同集合日券</h1><p>本地合同、待同步队列和可见UI已接入。D07单机开发；开发占位题，非正式精选题库。D02按建议默认，待钟麟确认；改策略只影响待同步归日函数。</p><p>题日冻结在开局，日券只按首次接纳日。11月4日开局的精选在11月5日完成：题目仍为4日，日券计入5日；离线到6日才接纳则计入6日。界面事前说明“联网确认后计入当日”。默认本地模拟接纳不是服务器时间或真实账号事务。</p><p>全量${tests.numPassedTests}项（P2-C ${dailyTests}，其他${tests.numPassedTests-dailyTests}）；旧招募16/10上界仍成立。game.js ${pack.gameJSBytes}字节，相对3943539的85320增加${pack.deltaBytes}字节；主包${pack.mainBytes}/${pack.budget}，clay ${pack.subpackages.find(p=>p.root==='clay').bytes}。新包SHA-256：<code>${pack.sha256}</code>。</p><p>已提交dist恢复为${pack.restoredDistBytes}字节，旧数字不是本次包体；本次新包另存<a href="runtime/game.js">runtime/game.js</a>。${Object.keys(baseline.protectedEvidence).length}份旧产物原字节保护，12样板坐标不变。</p><p>${links.map(path=>`<a href="${path}">${path}</a>`).join(' · ')}${manual?' · <a href="visual-review.json">人工目检</a>':''} · <a href="../../../HANDOFF.md">HANDOFF</a></p><h2>逐条自我验收</h2><div class="table"><table><thead><tr><th>验收项</th><th>状态</th><th>证据</th></tr></thead><tbody>${items.map(i=>`<tr><td>${h(i.requirement)}</td><td>${h(i.status)}</td><td>${h(i.evidence)}</td></tr>`).join('')}</tbody></table></div><h2>合同与方法</h2>${['authority','featured','isolation','canonical','events','day','queue','ticket','unlock','ui','protection','performance'].map(key=>`<p><strong>${h(key)}</strong>：${h(methods[key])}</p>`).join('')}<h2>Chrome真实截图</h2><p>${h(methods.screenshots.fixtureBoundary)} ${h(methods.screenshots.manualReview)}。原图可点击放大。</p><div class="gallery">${gallery}</div><h2>未完成与风险</h2><ul>${methods.boundaries.map(v=>`<li>${h(v)}</li>`).join('')}</ul><p>frontend-quality-loop与answer-me-with-html未安装，使用项目Canvas与普通HTML报告，未声称调用技能。</p><p><code>commit message: feat(roll-it-clean): 新增每日精选、待同步队列与两集合日券合同</code></p></body></html>`);
console.log(`P2-C报告：${tests.numPassedTests}项，P2-C ${dailyTests}；game.js ${pack.gameJSBytes}（+${pack.deltaBytes}），主包${pack.mainBytes}/${pack.budget}；人工目检${manual?'匹配':'待登记'}。`);
