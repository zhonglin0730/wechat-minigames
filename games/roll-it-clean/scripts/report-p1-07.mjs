import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {isDeepStrictEqual} from 'node:util';
import {readFileSync,writeFileSync,readdirSync,statSync} from 'node:fs';
const directory='artifacts/commercial/P1-07',reference='3b32415';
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
const protectedFiles=['src/core/game.ts','src/core/geometry.ts','src/core/levels.ts','src/core/difficulty-levels.ts','src/core/baseline-levels.ts','src/core/gestures.ts','src/render/hit.ts','src/core/score.ts','src/core/mistakes.ts','src/core/continue-ledger.ts','src/platform/wechat/index.ts','tests/__snapshots__/metrics.test.ts.snap','tests/__snapshots__/difficulty.test.ts.snap'];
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
const packageDiff={reference,before,after,gameJSBeforeBytes:50528,gameJSBytes,gameJSDeltaBytes:gameJSBytes-50528,mainDeltaBytes:after.mainBytes-before.mainBytes,remainingMainBudget:after.budget-after.mainBytes,fixtureInWechat:false,webFixtureChunks:readdirSync('dist/assets').filter(f=>f.startsWith('whole-fixtures-')).map(file=>({file,bytes:statSync(`dist/assets/${file}`).size}))};
output('package-diff.json',packageDiff);
const validation=read(`${directory}/validation/result.json`),diff=read(`${directory}/snapshot-diff.json`),browser=read(`${directory}/browser-result.json`),regression=read(`${directory}/browser-regression-result.json`),wechat=read(`${directory}/wechat-input-checks.json`);
assert(validation.length===9&&validation.every(r=>r.exitCode===0),'9项命令未全部通过');
assert(diff.source==='build-preview'&&diff.comparisons.length===5&&diff.comparisons.every(c=>!c.changed.length&&isDeepStrictEqual(c.before,c.after)),'构建Web恢复前后字段不一致');
const expected=[['playing',0],['transition',0],['playing',1],['pendingContinue',1],['completed',2]];
diff.comparisons.forEach((c,i)=>assert(c.before.status===expected[i][0]&&c.before.stageIndex===expected[i][1],'捕捉的中断点不正确'));
assert(browser.legacyUnchanged&&!browser.errors.length&&browser.inputs.length>0&&browser.inputs.every(i=>i.trusted&&i.type==='touch'),'专项并非真实触摸/旧档隔离失败');
assert(regression.cleared.current.length===20&&regression.cleared.baseline.length===10&&wechat.stubRuns.length===4,'主线浏览器/微信桩回归不足');
const videoBytes=statSync(browser.video.file).size;assert(videoBytes<2_000_000&&videoBytes===browser.video.bytes,'恢复录像超限');
assert(diff.comparisons.every(c=>c.after.hint.used),'跨幕/恢复丢失已用提示');
const final=diff.comparisons[4].after,continued=browser.checks.find(c=>c.name==='原请求续玩').snapshot,pending=diff.comparisons[3].after;
assert(final.whole.events.length===4&&final.whole.events.filter(e=>e.type==='level_completed').length===1,'完成事件重播');
assert(continued.challengeId===pending.challengeId&&continued.stageIndex===pending.stageIndex&&continued.continue.used&&continued.opportunities===2&&continued.combo===0,'未按原幕原ID恢复2次');
const npmLog=readFileSync(`${directory}/validation/npm-test.log`,'utf8'),levelsLog=readFileSync(`${directory}/validation/levels.log`,'utf8');
assert(/Tests\s+350 passed/.test(npmLog)&&/Tests\s+186 passed/.test(levelsLog),'测试数与报告不一致');
const summary=diff.comparisons.map(c=>({name:c.name,status:c.after.status,stageIndex:c.after.stageIndex,score:c.after.score,combo:c.after.combo,maxCombo:c.after.maxCombo,errors:c.after.totalErrors,opportunities:c.after.opportunities,hintUsed:c.after.hint.used,continueUsed:c.after.continue.used,eventCount:c.after.whole.events.length,changed:c.changed}));
output('resume-summary.json',summary);
const acceptance=[
 ['整关快照身份、当前盘面及已提交幕事件','做到','snapshot-diff.json；src/core/snapshot.ts；tests/whole-snapshot.test.ts（4个指定时点与完成态）'],
 ['分数、连击峰值、errors、机会与续玩名额恢复不重置','做到','5组完整字段before=after；resume-summary.json；继续后机会2、combo0、errors3'],
 ['免费提示每挑战一次，跨幕/恢复不刷新，重开新配额','做到','tests/whole-snapshot.test.ts；browser-result.json；restart-fresh-hint.png；mobile-320-hint-used.png'],
 ['提示只指向available，不自动卷/计错/扣星','做到','定向提示不变性及使用提示零错7800/3星；verify-p1-07实触available断言'],
 ['待兑付绑定原幕/原challenge，保存退出不是重开','做到','pending-continue-before/after.png；原请求续玩检查；100次旧回调/原幕恢复/另一fixture拒绝回归'],
 ['恢复不重播stage_completed/level_completed和已提交记录','做到','completed-receipt-before/after.png；定向恢复0次save；始终3个stage+1个level/一次首通'],
 ['本地原子提交、拒写诊断、旧档与未知版本保护','做到','24项定向含grant/apply中断、拒写、D01重复导入、9类损坏；scope-check/geometry-comparison.json'],
 ['指定7项命令及专项浏览器脚本','做到','validation/result.json全部exitCode=0，另加Web构建；350单测、186关卡子集'],
 ['390×844真实触摸，在4个时点刷新恢复','做到','snapshot-diff.json source=build-preview；browser-result.json输入全部trusted/touch；另测最终结算刷新'],
 ['字段对比、恢复前后截图、2MB以内连续恢复录像','做到',`snapshot-diff.json；10张前后图；resume-sequence.webm ${videoBytes}字节/${browser.video.probe.format.duration}秒（完整时段重编码）`],
 ['game.js字节数和相对50528增量，主包预算','做到',`package-diff.json：${gameJSBytes}，+${packageDiff.gameJSDeltaBytes}；主包${after.mainBytes}<262144；微信无fixture`],
 ['HANDOFF复用坑和范围控制','做到','HANDOFF.md P1-07；cross-stage-save.md；20关/fixture/13项保护文件未改；无Git写操作'],
 ['微信真机、正式账号事务与真实广告','未做（本轮边界）','仅静态+4组API桩；实际微信多幕入口/真机/Cocos未测；P3账号未实现，广告unavailable'],
 ['代码上传','未做','未执行git add/commit/push或上传'],
].map(([item,status,evidence])=>({item,status,evidence}));
output('self-acceptance.json',{reference,acceptance,unitTests:{before:326,after:350,added:24,existingRemoved:0,levelSubset:186},validation,video:browser.video,package:packageDiff});
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const tr=cells=>`<tr>${cells.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`;
const names={'within-stage':'幕内','before-stage-switch':'切幕前（暂停冻结）','after-stage-switch':'切幕后','pending-continue':'失败待兑付','completed-receipt':'最终结算凭证'};
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>P1-07 跨幕恢复验收</title><style>
*{box-sizing:border-box}body{font:16px/1.75 system-ui,sans-serif;color:#302b24;background:#faf8f4;margin:0}main{max-width:1120px;padding:36px 24px;margin:auto}h1{font-size:30px}h2{font-size:23px;margin-top:38px}a{color:#9c461c}table{border-collapse:collapse;width:100%;font-size:14px}td,th{border:1px solid #cdbfae;padding:8px;text-align:left}th{background:#efe6d7}.scroll{overflow-x:auto}code{overflow-wrap:anywhere}.pairs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;max-width:780px}figure{margin:0}img{width:100%;height:auto;border:1px solid #cdbfae}figcaption{font-size:14px}video{max-height:650px;max-width:100%;background:#302b24}summary{cursor:pointer;font-weight:600}@media(max-width:600px){main{padding:18px 12px}h1{font-size:25px}.pairs{gap:8px}}
</style><main><h1>P1-07：跨幕现场可恢复，提示与续玩额度不刷新</h1>
<p>已实现整关v2快照、每挑战一次免费提示、原幕待兑付恢复和已提交完成凭证恢复。旧20关定义、分数公式、机会规则与输入几何未改；正式账号事务仍留P3。</p>
<p><a href="../../../docs/commercial-v1/cross-stage-save.md">保存合同与兼容说明</a> · <a href="self-acceptance.json">结构化验收</a> · <a href="snapshot-diff.json">全部字段前后对比</a> · <a href="validation/result.json">命令结果</a></p>
<h2>实测结果</h2><p>Chrome构建产物，390×844/DPR2真实触摸，共${browser.inputs.length}次可信touch输入。4个指定时点及最终结算共5次保存退出→刷新→开始，完整快照字段全部一致。切幕前先暂停冻结240ms过渡，避免截图耗时跨过边界；恢复重建视觉过渡，已提交幕事件不再触发。另检查320宽及1280×900桌面。</p>
<div class="scroll"><table><thead><tr>${['中断点','状态/幕（从1起）','分数','连击/最高','errors','机会','提示已用','续玩已用','事件数','字段差异'].map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${summary.map(s=>tr([names[s.name],s.status+'/'+(s.stageIndex+1),s.score,s.combo+'/'+s.maxCombo,s.errors,s.opportunities,s.hintUsed,s.continueUsed,s.eventCount,s.changed.length])).join('')}</tbody></table></div>
<p>待兑付刷新后仍为原request-1/challenge-1/第2幕；继续只恢复为2次机会，errors=3、combo=0。连续清关最终4300分、最高连击8、1星，完成事件为3个stage+1个level。定向零错三幕含提示仍7800分/3星。</p>
<h2>自我验收</h2><div class="scroll"><table><thead><tr><th>条目</th><th>结果</th><th>证据</th></tr></thead><tbody>${acceptance.map(r=>tr([r.item,r.status,r.evidence])).join('')}</tbody></table></div>
<h2>命令与包体</h2><p>350项单测通过（326→350，新增24项；旧测试未删，15项幕运行仅更新保存/提示断言）。check:levels的186项是全量子集（原162）。指定7项检查、Web构建及专项全部通过。</p>
<div class="scroll"><table><thead><tr><th>命令</th><th>退出码</th><th>日志</th></tr></thead><tbody>${validation.map(v=>`<tr><td><code>${esc(v.command)}</code></td><td>${v.exitCode}</td><td><a href="${v.log.split('/P1-07/')[1]}">完整日志</a></td></tr>`).join('')}</tbody></table></div>
<p>微信 <strong>game.js ${gameJSBytes.toLocaleString('en-US')}字节，较50,528增加${packageDiff.gameJSDeltaBytes.toLocaleString('en-US')}字节</strong>（+${(packageDiff.gameJSDeltaBytes/50528*100).toFixed(2)}%）。整个主包${after.mainBytes.toLocaleString('en-US')}字节，预算262,144，余${packageDiff.remainingMainBudget.toLocaleString('en-US')}；clay分包356,032字节不变。复用旧单幕字段/校验，整关代码无新资源和SDK。<a href="package-diff.json">包体明细</a> · <a href="runtime-inputs.json">微信无fixture的依赖图</a> · <a href="geometry-comparison.json">20关/fixture未改</a> · <a href="scope-check.json">13项保护文件未改</a></p>
<h2>恢复前后画面</h2>${summary.map(s=>`<details${s.name==='pending-continue'?' open':''}><summary>${names[s.name]}</summary><div class="pairs"><figure><a href="${s.name}-before.png"><img loading="lazy" src="${s.name}-before.png" alt="${names[s.name]}恢复前"></a><figcaption>保存退出/刷新前</figcaption></figure><figure><a href="${s.name}-after.png"><img loading="lazy" src="${s.name}-after.png" alt="${names[s.name]}恢复后"></a><figcaption>刷新并恢复后</figcaption></figure></div></details>`).join('')}
<p><a href="restart-fresh-hint.png">重开后新提示可用</a> · <a href="mobile-320-hint-used.png">320宽已用提示</a> · <a href="desktop-completed.png">桌面结算</a> · <a href="final-completed.png">手机最终结算</a></p>
<h2>连续恢复录屏</h2><p>${videoBytes.toLocaleString('en-US')}字节，${browser.video.probe.format.duration}秒，小于2,000,000；对完整时段做VP9重编码，未截取片段冒充连续流程。<a href="resume-sequence.webm">打开录像</a></p><video controls preload="metadata" src="resume-sequence.webm"></video>
<h2>验证边界</h2><p>浏览器验证：专项及旧20关/基线10关、保存/流程/资源兜底回归通过，<a href="browser-regression-result.json">主线结果</a>、<a href="browser-result.json">专项输入日志</a>。微信验证：<a href="wechat-input-checks.json">静态和4组API桩通过</a>；微信真机、实际微信多幕入口、Cocos编辑器未做。正式账号、跨设备事务、服务器日界及真实广告未做，广告仍unavailable且无视频入口。代码上传未做，未执行Git写操作。</p>
<p>P1-06只保存过成绩与合同，无法追溯恢复当时未保存的盘面；本轮开始保存的v2才提供跨幕现场。动画帧和过渡计时不入档。持续拒写时仅保留最后成功记录，新增内存变化不承诺跨进程可用。</p>
<p>建议commit message：<code>feat(roll-it-clean): 恢复跨幕挑战并保留提示与续玩配额</code></p></main></html>`;
writeFileSync(`${directory}/report.html`,html);
console.log(`P1-07证据复核通过：5组恢复字段一致；20关/fixture/13项保护文件未改；9项命令通过；game.js ${gameJSBytes}（+${packageDiff.gameJSDeltaBytes}），主包${after.mainBytes}；录像${videoBytes}字节。`);
