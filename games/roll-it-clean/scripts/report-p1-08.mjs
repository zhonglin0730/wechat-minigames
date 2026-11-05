import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {isDeepStrictEqual} from 'node:util';
import {readFileSync,writeFileSync,readdirSync,statSync} from 'node:fs';
const directory='artifacts/commercial/P1-08',reference='cc00594';
const read=file=>JSON.parse(readFileSync(file,'utf8'));
const output=(file,data)=>writeFileSync(`${directory}/${file}`,JSON.stringify(data,null,2)+'\n');
const assert=(ok,message)=>{if(!ok)throw Error(message);};
const hash=body=>createHash('sha256').update(body).digest('hex');
const bundled=await build({stdin:{contents:"export * from './src/core/levels';export * from './src/diagnostics/whole-fixtures';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {levels,wholeLevelFixtures}=await import(`data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString('base64')}`);
const baseline=read('tests/fixtures/legacy-geometry.json');
const geometry=levels.map((l,i)=>({levelId:l.id,before:baseline.levels[i].sha256,after:hash(JSON.stringify(l)),unchanged:hash(JSON.stringify(l))===baseline.levels[i].sha256}));
assert(geometry.length===20&&geometry.every(l=>l.unchanged),'旧20关定义发生变化');
assert(isDeepStrictEqual(read('artifacts/commercial/P1-05/fixtures.json'),wholeLevelFixtures),'P1-05 fixture值发生变化');
output('geometry-comparison.json',{reference:'9a44be7冻结的旧20关全部字段和顺序；P1-05 fixture原值',allUnchanged:true,fixtureDefinitionsUnchanged:true,levels:geometry});
const prefix=execFileSync('git',['rev-parse','--show-prefix'],{encoding:'utf8'}).trim();
const protectedFiles=['src/core/progress.ts','src/core/snapshot.ts','src/core/whole-run.ts','src/core/content.ts','src/core/content-catalog.ts','src/core/game.ts','src/core/geometry.ts','src/core/levels.ts','src/core/difficulty-levels.ts','src/core/baseline-levels.ts','src/core/gestures.ts','src/render/hit.ts','src/core/score.ts','src/core/mistakes.ts','src/core/continue-ledger.ts','src/platform/wechat/index.ts','tests/__snapshots__/metrics.test.ts.snap','tests/__snapshots__/difficulty.test.ts.snap'];
const scope=protectedFiles.map(file=>{const before=hash(execFileSync('git',['show',`${reference}:${prefix}${file}`])),after=hash(readFileSync(file));return {file,before,after,unchanged:before===after};});
assert(scope.every(s=>s.unchanged),'规则/输入/关卡/微信入口保护范围发生变化');
output('scope-check.json',{reference,allUnchanged:true,files:scope});
const graphs=[];
for(const entry of ['src/platform/web/index.ts','src/platform/wechat/index.ts']){
 const result=await build({entryPoints:[entry],bundle:true,write:false,metafile:true,platform:'neutral',format:'iife'}),inputs=Object.keys(result.metafile.inputs);
 assert(!inputs.some(i=>i.includes('tests/'))&&(!entry.includes('wechat')||!inputs.some(i=>i.includes('diagnostics/'))),'测试/fixture进入微信边界');
 graphs.push({entry,inputs,fixturePresent:inputs.some(i=>i.includes('diagnostics/whole-fixtures.ts')),testsExcluded:true});
}
output('runtime-inputs.json',graphs);
const before=read(`${directory}/package-before.json`),after=read('artifacts/clay-package.json'),gameJSBytes=statSync('dist-wechat/game.js').size;
assert(after.mainBytes<262144&&after.subpackages[0].bytes===before.subpackages[0].bytes,'包预算或既有分包发生意外变化');
const packageDiff={reference,before,after,gameJSBeforeBytes:55423,gameJSBytes,gameJSDeltaBytes:gameJSBytes-55423,mainDeltaBytes:after.mainBytes-before.mainBytes,remainingMainBudget:after.budget-after.mainBytes,fixtureInWechat:false,webFixtureChunks:readdirSync('dist/assets').filter(f=>f.startsWith('whole-fixtures-')).map(file=>({file,bytes:statSync(`dist/assets/${file}`).size}))};
output('package-diff.json',packageDiff);
const validation=read(`${directory}/validation/result.json`),browser=read(`${directory}/browser-result.json`),latency=read(`${directory}/latency-samples.json`),metrics=latency.metrics;
assert(validation.length===9&&validation.every(v=>v.exitCode===0),'规定命令未全过');
assert(browser.source==='build-preview'&&metrics.source==='build-preview'&&metrics.sampleCount>=200&&!browser.pageErrors.length,'构建专项未完成');
assert(metrics.firstFeedbackP95Ms<=80&&metrics.commitToRemovalFrameP95Ms<=80,'P95未达到80ms');
const upper=latency.samples.map(s=>s.removalFrame-s.handlerStart).sort((a,b)=>a-b),conservativeCommitP95=upper[Math.ceil(upper.length*.95)-1];
assert(conservativeCommitP95<=80,'保守提交上界超过80ms');
output('latency-report.json',{metrics,conservativeCommitP95Ms:conservativeCommitP95,definition:'真实提交位于handlerStart和commitObserved之间；从handlerStart至纸面变化计算保守上界，保持原始样本不变。'});
assert(latency.samples.length===metrics.sampleCount&&latency.samples.every(s=>s.trusted&&s.pointerType==='touch'&&s.changedPixels>0&&s.changedBoardPixels>0),'样本不是可信触摸或没有实际像素变化');
assert(browser.recordings.length===2&&browser.recordings.every(v=>v.bytes===statSync(v.file).size&&v.bytes<2_000_000),'录像不全或超过2MB');
assert(isDeepStrictEqual(read(`${directory}/before-states.json`),read(`${directory}/after-states.json`)),'1/3/6/10关改前后定义不同');
const stages=read(`${directory}/stage-state-log.json`);assert(stages.frames.length&&stages.frames.every(f=>f.label==='第 2 / 2 幕'&&f.labels.includes('第 2 / 2 幕')&&f.labels.includes('接着卷 · 2 / 2 幕'))&&stages.final.score===4500,'过渡编号或整关计分错误');
assert(browser.assets.length===2&&browser.assets.every(a=>a.score===100&&a.available.includes('base')),'资源兜底验证不全');
const regression=read(`${directory}/browser-regression-result.json`),wechat=read(`${directory}/wechat-input-checks.json`);
assert(regression.cleared.current.length===20&&regression.cleared.baseline.length===10&&wechat.stubRuns.length===4,'旧关/微信桩回归不足');
assert(/Tests\s+367 passed/.test(readFileSync(`${directory}/validation/npm-test.log`,'utf8'))&&/Tests\s+187 passed/.test(readFileSync(`${directory}/validation/levels.log`,'utf8')),'测试数与报告不一致');
const acceptance=[
 ['长度单调映射180–360ms','做到','motion.test.ts：60/300端点、45/325钳制、全区间单调；独立180/360ms寿命'],
 ['交界接触阴影与压暗','做到','1/3/6/10改前改后和before-after-sheet.png；测试真实/斜向交叠、出口不伪造压叠、移除即清阴影'],
 ['逻辑即时、多条并行、下一目标及时露出','做到',`同步计分/移除与绘制层顺序测试；parallel-rolling.webm峰值${browser.recordings[0].peakParallel}条；不加输入锁`],
 ['真实单幕几何、ID与历史分数规则不改','做到','geometry-comparison.json的20关/fixture全同；scope-check.json；350项旧测试保留'],
 ['素材loading/failed仍可玩','做到','assets-loading.png、assets-failed.png；真实触摸score=100，base已释放'],
 ['切幕顶栏与横幅编号一致','做到','新增定向回归；stage-transition.png与stage-state-log.json实际绘制文案均2/2'],
 ['至少200次真实触摸，分别测两种P95≤80ms','做到',`${metrics.sampleCount}次；输入→反馈${metrics.firstFeedbackP95Ms.toFixed(2)}ms，提交→移除帧${metrics.commitToRemovalFrameP95Ms.toFixed(2)}ms；latency-samples.json`],
 ['规定检查与专项浏览器','做到','validation/result.json：7项规定命令+Web构建+verify-p1-08全部退出0'],
 ['1/3/6/10图、并排sheet、两段录像及延迟原始样本','做到',browser.recordings.map(v=>`${v.file.split('/').pop()}=${v.bytes}字节/${v.duration}秒`).join('；')+'；各<2000000字节'],
 ['game.js体积与相对55423增量','做到',`package-diff.json：game.js${gameJSBytes}（+${packageDiff.gameJSDeltaBytes}），主包${after.mainBytes}<262144；fixture不进微信`],
 ['HANDOFF及范围边界','做到','HANDOFF.md P1-08；rolling-feedback.md；未执行Git写操作'],
 ['微信真机视频和P95','待真机','仅浏览器实触/像素采样及微信静态+4组API桩；没有微信真机结果'],
 ['代码上传','未做','未执行git add/commit/push或上传'],
].map(([item,status,evidence])=>({item,status,evidence}));
output('self-acceptance.json',{reference,acceptance,unitTests:{before:350,after:367,added:17,existingRemoved:0,levelSubset:187},metrics,validation,package:packageDiff,recordings:browser.recordings,wechatRealDevice:'待真机'});
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const table=(headers,rows)=>`<div class="scroll"><table><thead><tr>${headers.map(s=>`<th>${esc(s)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(s=>`<td>${esc(s)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>P1-08 短卷动与延迟验收</title><style>*{box-sizing:border-box}body{font:16px/1.75 system-ui,sans-serif;background:#faf8f4;color:#302b24;margin:0}main{max-width:1080px;margin:auto;padding:32px 24px}h1{font-size:29px}h2{font-size:23px;margin-top:36px}a{color:#9c461c}.scroll{overflow:auto}table{border-collapse:collapse;width:100%;font-size:14px}td,th{border:1px solid #cdbfae;padding:8px;text-align:left}th{background:#efe6d7}.pairs{display:grid;grid-template-columns:1fr 1fr;gap:16px;max-width:780px}img{max-width:100%;height:auto}figure{margin:0}video{max-width:100%;max-height:650px;background:#39291f}code{overflow-wrap:anywhere}@media(max-width:600px){main{padding:18px 12px}h1{font-size:25px}.pairs{gap:8px}}</style><main>
<h1>P1-08：接触阴影、180–360ms并行收卷</h1><p>长度固定映射：180+180×clamp((length−60)/240,0,1)ms。已移除条退出在场层，残影独立播放，下一目标当帧露出且可操作。交界只在真实下层纸面压暗；不改坐标、ID、计分、机会、手势或快照。终幕等待当前并行收卷完成（最多360ms），移除原1000ms空等；幕过渡仍240ms。</p>
<p><a href="../../../docs/commercial-v1/rolling-feedback.md">实现与测量口径</a> · <a href="self-acceptance.json">结构化验收</a> · <a href="latency-samples.json">全部延迟样本</a> · <a href="validation/result.json">命令结果</a></p>
<h2>浏览器实测</h2><p>${metrics.sampleCount}次真实触摸，Chrome 390×844/DPR2，已构建Web产物；1/3/6/10关各清8次，无异常值或首样本剔除。</p>
${table(['指标','P95（ms）','最大值（ms）','目标'],[['输入→首个可见反馈',metrics.firstFeedbackP95Ms.toFixed(2),metrics.firstFeedbackMaxMs.toFixed(2),'≤80'],['提交→移除帧',metrics.commitToRemovalFrameP95Ms.toFixed(2),metrics.commitToRemovalFrameMaxMs.toFixed(2),'≤80'],['绘制回调',metrics.drawP95Ms.toFixed(2),'—','辅助指标']])}
<p>${esc(metrics.method)}</p><p>实际提交位于handlerStart和commitObserved之间；保守从handlerStart算起，提交至纸面变化P95为${conservativeCommitP95.toFixed(2)}ms，同样≤80ms，见<a href="latency-report.json">口径与保守上界</a>。移除帧检测的是原触点纸面开始移除/露出，不是整根卷轴完全离屏；首反馈检测分数区，两个像素检测独立。动画总时长180–360ms没有被用作输入延迟。测试探针不进游戏包。初次未达标样本保留在latency-first/second/third-attempt.json，最终验收使用本次构建数据。</p>
<h2>逐条自我验收</h2>${table(['条目','结果','证据'],acceptance.map(r=>[r.item,r.status,r.evidence]))}
<h2>画面对比</h2><p><a href="before-after-sheet.png">打开完整并排sheet</a> · <a href="desktop-level-10-after.png">桌面1280×900</a> · <a href="mobile-320.png">320宽</a></p>${[1,3,6,10].map(id=>`<details${id===3?' open':''}><summary>第${id}关</summary><div class="pairs"><figure><a href="level-${id}-before.png"><img loading="lazy" src="level-${id}-before.png" alt="第${id}关改前"></a><figcaption>改前cc00594</figcaption></figure><figure><a href="level-${id}-after.png"><img loading="lazy" src="level-${id}-after.png" alt="第${id}关改后"></a><figcaption>改后</figcaption></figure></div></details>`).join('')}
<p><a href="stage-transition.png">过渡编号一致</a> · <a href="stage-state-log.json">实际绘制文案/两幕状态</a> · <a href="assets-loading.png">素材未就绪仍可玩</a> · <a href="assets-failed.png">素材失败仍可玩</a></p>
<h2>连续录像</h2>${browser.recordings.map(v=>`<p><a href="${v.file.split('/').pop()}">${v.file.split('/').pop()}</a>：${v.bytes}字节，${v.duration}秒${v.peakParallel?'，峰值'+v.peakParallel+'条并行':''}${v.recompressed?'，完整时段重编码压缩':''}。</p><video controls preload="metadata" src="${v.file.split('/').pop()}"></video>`).join('')}
<h2>检查与包体</h2><p>单测350→367，新增14项motion、1项幕编号及2项底板生命周期回归，旧测试未删；check:levels的187项为全量子集。</p><ul>${validation.map(v=>`<li><code>${esc(v.command)}</code>：退出${v.exitCode}，<a href="${v.log.split('/P1-08/')[1]}">日志</a></li>`).join('')}</ul><p><strong>微信game.js ${gameJSBytes}字节，较55423增加${packageDiff.gameJSDeltaBytes}字节</strong>；主包${after.mainBytes}字节，预算262144、余${packageDiff.remainingMainBudget}；clay分包356032不变，无新增资源/SDK。Web复用单张底板画布，390×844/DPR2的RGBA容量约4.12MiB；微信无离屏缓存注入，仍用原绘制回退。<a href="package-diff.json">包体明细</a> · <a href="runtime-inputs.json">微信不含fixture</a> · <a href="geometry-comparison.json">20关/fixture定义未变</a> · <a href="scope-check.json">规则与输入保护范围</a></p>
<h2>未测范围</h2><p>浏览器：专项实触/像素采样、旧20关与基线10关、手机/桌面和资源兜底通过。微信：静态+4组API桩通过；微信真机视频/P95标<strong>待真机</strong>，实际微信多幕入口、低端设备/Cocos未测；不能将浏览器结果写成微信成绩。真实广告/账号事务与代码上传未做。没有Git写操作。</p><p>建议commit message：<code>feat(roll-it-clean): 优化接触阴影与连续卷动并验证输入延迟</code></p></main></html>`;
writeFileSync(`${directory}/report.html`,html);
console.log(`P1-08证据复核通过：${metrics.sampleCount}次实触，两项P95≤80ms；20关/fixture未改；game.js ${gameJSBytes}（+${packageDiff.gameJSDeltaBytes}）；两段录像分别<2MB。`);
