import {readFileSync,writeFileSync,mkdirSync,existsSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {validateSamplesDocument} from './check-samples-v1.mjs';
const directory='artifacts/commercial/P1-10';mkdirSync(directory,{recursive:true});
const doc=JSON.parse(readFileSync('docs/commercial-v1/samples-v1.json','utf8')),errors=validateSamplesDocument(doc);if(errors.length)throw Error(errors.join('\n'));
const output=(name,value)=>writeFileSync(`${directory}/${name}`,JSON.stringify(value,null,2)+'\n');
const labels={naturalOnboarding:'自然上手',understandFailure:'理解失败',learningTransfer:'学习迁移',voluntaryContinuation:'自愿继续'};
const bullet=items=>items.map(s=>`- ${s}`).join('\n');
let md=`# 12个样板设计冻结清单\n\n版本：${doc.documentVersion}。**仅冻结设计，不是运行时配置；尚无坐标、可玩版本或实测成绩。**\n\n依据：[设计原则](design-principles.md)、[D04/D05](decisions-v1.1.md)、[卷端公平性合同](end-hit-fairness.md)与[backlog P1-10](backlog.md#p1-10-冻结12样板设计与两组对照)。Mika已确认backlog推荐制作预算及B组总有效点击数尽量相近方案；本清单给出候选细化。下列幕数和条数属于冻结的制作简报，真实几何制作后仍须逐幕验收；调整须更新设计版本并重新审阅，不直接修改运行层。\n\n## 身份与范围\n\n样板内容版本：\`${doc.identity.contentVersion}\`；规则版本：\`${doc.identity.rulesVersion}\`；后续样板存档槽：\`${doc.identity.progressSlot}\`。现有正式档：\`${doc.identity.legacyProgressSlot}\`；派生诊断命名空间：\`${doc.identity.diagnosticNamespace}\`。本轮不接入这些运行入口。\n\n${bullet(doc.identity.policy)}\n\n共用约束：\n\n${bullet(doc.constraints)}\n\n## 冻结总览\n\n| ID | 进度档（仅抽样） | 类型 | 候选幕数 | 每幕候选条数 | 合计 | 对照 | 一句话目标 |\n|---|---:|---|---:|---|---:|---|---|\n`;
for(const s of doc.samples)md+=`| ${s.id} | ${s.sourceProgress} | ${doc.categoryTargets[s.category].label} | ${s.stageCount} | ${s.stages.map(t=>t.candidateRibbons).join('＋')} | ${s.candidateTotalRibbons} | ${s.contrastGroup??'无'} | ${s.oneSentenceGoal} |\n`;
md+='\n总计12个独立样板：2教学＋3常规＋3中后期＋2挑战＋2舒缓；23个候选幕、333条候选纸带。不是连续前12关，也不是333条已完成内容。\n\n## A/B对照与推断边界\n';
for(const g of doc.comparisonGroups){md+=`\n### ${g.id}组：${g.members.join(' / ')}\n\n${g.plannedFactor}\n\n控制变量（制作目标，非已测等同）：\n\n${bullet(g.controls)}\n\n混杂因素：\n\n${bullet(g.confounders)}\n\n观察指标：\n\n${bullet(g.measures)}\n`;
 if(g.disclosures)md+=`\n每幕规模披露：\n\n| 样板 | 每幕候选条数 | 总候选数／最低成功移除数 | 切幕次数 |\n|---|---|---:|---:|\n${g.members.map(id=>{const d=g.disclosures[id];return `| ${id} | ${d.stageRibbons.join('＋')} | ${d.total} | ${d.transitions} |`;}).join('\n')}\n\n${g.disclosures.perStageScaleChange}\n`;
 md+=`\n**${g.inferenceLimit}**\n`;
}
md+=`\n## D05观察口径\n\n计划首轮${doc.observationProtocol.newcomersMin}–${doc.observationProtocol.newcomersMax}位新人，首次开始后${doc.observationProtocol.windowHours}小时观察窗，连续闲置${doc.observationProtocol.idleStopSeconds}秒停止累计；**尚未招募或运行，不填通过率和时长成绩。**\n\n${bullet(doc.observationProtocol.rules)}\n\n## 逐样板简报\n`;
for(const s of doc.samples){const target=doc.categoryTargets[s.category];md+=`\n### ${s.id} · ${s.name}\n\n进度档${s.sourceProgress}；${target.label}；${s.stageCount}幕；每幕候选${s.stages.map(t=>t.candidateRibbons).join('＋')}条（共${s.candidateTotalRibbons}条）；${s.contrastGroup?s.contrastGroup+'组':'不属于A/B配对'}。规则：${s.rulesPolicy==='tutorial-protected'?'教学保护、计失误不失败':'正式3次机会、一次续玩恢复2次'}。\n\n**一句话目标：${s.oneSentenceGoal}**\n\n结构目标：\n\n${bullet(s.structureGoals)}\n\n逐幕观察与保留条件：\n\n`;
 for(const [i,t]of s.stages.entries())md+=`- 第${i+1}幕（${t.id}，候选${t.candidateRibbons}条）：${t.observationFocus}\n  - 结构：${t.structureGoal}\n  - 保留/删改条件：${t.retentionGate}\n`;
 md+='\n四项具体观察：\n\n';for(const [key,value]of Object.entries(s.observations))md+=`- **${labels[key]}**：${value}\n`;
 md+=`\n成功指标（待制作与试玩核实）：\n\n${bullet(s.successCriteria)}\n\n停止指标：\n\n${bullet(s.stopCriteria)}\n\n样测基线：${target.duration}；自然首尝${target.naturalFirstPass}。这些是目标，**未实测**；不为贴合目标拉长流程或制造错误。\n`;
}
md+='\n## 校验、后续出口与变更\n\n- 结构化源文件：`samples-v1.json`，`runtimeConfig=false`；只供设计审阅和校验，不可作为WholeLevel导入。\n- 修改简报正文以JSON为准，运行`node scripts/report-p1-10.mjs`重新生成本清单和HTML，避免两份手工文本漂移。\n- `node scripts/check-samples-v1.mjs`校验数量、D04身份、候选预算、一句话目标、四项观察、逐幕重点、A/B披露及清单正文同步；不能自动证明观察重点有趣或迁移成立，仍须P1-11至17制作/真人观察。\n- `npm test`包含破坏设计合同的负向用例；随后依次运行`npx tsc --noEmit`、`npm run check`、`npm run check:levels`。\n- 本轮不改玩法代码、不制作坐标、不触碰正式存档、猫或券；后续真实坐标仍须求解、P1-09卷端、跨幕恢复和指定设备验收。\n- P1-17依据真实观察决定是否扩量；若中后期仅延长找目标时间，停止批产，另立单一规则研究任务。\n';
writeFileSync('docs/commercial-v1/samples-v1.md',md);
const before=JSON.parse(readFileSync(`${directory}/scope-before.json`,'utf8')),sha=b=>createHash('sha256').update(b).digest('hex');
const files=before.files.map(row=>({...row,after:sha(readFileSync(row.file)),unchanged:row.sha256===sha(readFileSync(row.file))}));
const built=await build({entryPoints:['src/platform/wechat/index.ts'],write:false,bundle:true,metafile:true,platform:'neutral',format:'iife',target:'es2020',minify:true});
const packageData={baselineGameJSBytes:before.gameJSBytes,gameJSBytes:statSync('dist-wechat/game.js').size,deltaBytes:statSync('dist-wechat/game.js').size-before.gameJSBytes,sourceUnchanged:files.every(row=>row.unchanged),rebuiltBytes:built.outputFiles[0].contents.length,bundleMatches:sha(built.outputFiles[0].contents)===sha(readFileSync('dist-wechat/game.js')),designExcluded:Object.keys(built.metafile.inputs).every(file=>!file.includes('samples-v1')&&!file.includes('check-samples-v1')),files};
if(!packageData.sourceUnchanged||!packageData.bundleMatches||!packageData.designExcluded||packageData.deltaBytes!==0)throw Error('设计任务修改了受保护源码、资源或微信产物');
output('scope-comparison.json',{reference:before.reference,...packageData});
const results=existsSync(`${directory}/validation/result.json`)?JSON.parse(readFileSync(`${directory}/validation/result.json`,'utf8')):[];
const passed=results.length===4&&results.every(r=>r.exitCode===0);
const items=[
 ['12个独立ID与2/3/3/2/2分类',true,'samples-v1.json；check-samples-v1.mjs及负向用例；与P1-05身份对应。'],
 ['每样板进度档、类型、幕数、候选条数、结构、对照归属及成功/停止指标',true,'samples-v1.md总览及12份逐项简报。'],
 ['一句话体验目标与四项具体观察',true,'每份简报的目标和自然上手/理解失败/学习迁移/自愿继续；MD正文与JSON自动校对。'],
 ['多幕逐幕说明新观察重点及无价值幕删改条件',true,'23个候选幕均有observationFocus、structureGoal、retentionGate；文本不同不代表已验证有趣。'],
 ['A/B至少两对、控制变量/混杂/推断边界',true,'A=O1/O2，16+16对16+16；B=M1/M2，18+18对12+12+12，总36；披露切幕及密度变化，不声称因果。'],
 ['D05窗口/分母/有效时间与无额外奖励继续观察',true,'24小时、20–30新人、30秒闲置；未完成/重开/退出/续玩不丢分母；首尝与主持人介入/提示分开。'],
 ['样板、旧1–20及诊断身份隔离，不伪造100关或发正式权益',true,'样板独立contentVersion/progressSlot；sourceProgress仅抽样；运行清单仍planned，诊断另取ID/槽。'],
 ['按顺序跑完四项指定检查',passed,'validation/result.json与逐命令日志；未运行时不得写通过。'],
 ['不制作坐标、不改玩法源码，微信包体不变',packageData.sourceUnchanged&&packageData.bundleMatches&&packageData.deltaBytes===0,`90项文件指纹一致，game.js ${packageData.gameJSBytes}字节，增量0；只读重新打包字节一致。`],
 ['HANDOFF记录可复用问题',true,'HANDOFF.md的P1-10节。'],
 ['12样板真实坐标、可解性、手感和真人通过率',false,'本轮仅设计冻结；P1-11至17制作和验证，不将候选条数/时长目标冒充成品或实测。'],
 ['未执行git add/commit/push，附建议提交信息',true,'仅Git只读核对；建议 docs(roll-it-clean): 冻结12个样板设计与A/B对照合同。'],
].map(([requirement,done,evidence])=>({requirement,status:done?'做到':'没做到',evidence}));output('self-acceptance.json',items);
const h=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'),list=items=>`<ul>${items.map(s=>`<li>${h(s)}</li>`).join('')}</ul>`;
const table=`<div class="table"><table><tr><th>ID</th><th>进度档</th><th>类型</th><th>每幕候选条数</th><th>目标</th></tr>${doc.samples.map(s=>`<tr><td><a href="#${s.id}">${s.id}</a></td><td>${s.sourceProgress}</td><td>${doc.categoryTargets[s.category].label}</td><td>${s.stages.map(t=>t.candidateRibbons).join('＋')}</td><td>${h(s.oneSentenceGoal)}</td></tr>`).join('')}</table></div>`;
let html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>P1-10 样板设计冻结</title><style>body{max-width:1100px;margin:24px auto;padding:0 18px;background:#fffaf1;color:#34281b;font:16px/1.65 system-ui}h1{font-size:28px}h2{font-size:22px}h3{font-size:18px}a{color:#005b87}table{border-collapse:collapse;width:100%;font-size:14px}th,td{text-align:left;vertical-align:top;padding:8px;border-bottom:1px solid #dacbb8;overflow-wrap:anywhere}th{background:#f4e8d6}th:first-child,td:first-child{white-space:nowrap}.table{overflow:auto}details{border-top:1px solid #dacbb8;padding:14px 0}summary{cursor:pointer;font-weight:bold}code{overflow-wrap:anywhere}@media(max-width:600px){body{padding:0 12px}th,td{padding:5px}h1{font-size:24px}}</style><h1>P1-10 · 12个样板设计冻结</h1><p><strong>仅设计，不是运行时配置。坐标/试玩/真实通过率尚未制作或测量。</strong>本次无玩法源码变更。当前game.js ${packageData.gameJSBytes}字节，相对59883增量${packageData.deltaBytes}。四项检查：${passed?'全部通过':'尚未完成，不能据此验收代码检查'}。</p><p><a href="../../../docs/commercial-v1/samples-v1.md">完整Markdown清单</a> · <a href="../../../docs/commercial-v1/samples-v1.json">结构化JSON</a> · <a href="scope-comparison.json">90项保护指纹与包体</a> · <a href="validation/result.json">检查日志索引</a></p>${table}<h2>身份与共同约束</h2>${list(doc.identity.policy)}${list(doc.constraints)}<h2>A/B对照</h2>`;
for(const g of doc.comparisonGroups){html+=`<h3>${g.id}：${g.members.join(' / ')}</h3><p>${h(g.plannedFactor)}</p><p>控制变量</p>${list(g.controls)}<p>混杂因素</p>${list(g.confounders)}<p>观察指标</p>${list(g.measures)}${g.disclosures?`<p>M1：18＋18、1次切幕；M2：12＋12＋12、2次切幕。${h(g.disclosures.perStageScaleChange)}</p>`:''}<p><strong>${h(g.inferenceLimit)}</strong></p>`;}
html+=`<h2>观察口径</h2><p>计划20–30位新人、24小时观察窗、闲置30秒停累计；尚未运行。</p>${list(doc.observationProtocol.rules)}<h2>逐样板简报</h2>`;
for(const s of doc.samples){const t=doc.categoryTargets[s.category];html+=`<details id="${s.id}" open><summary>${s.id} · ${h(s.name)} · 进度档${s.sourceProgress} · ${t.label} · ${s.stages.map(t=>t.candidateRibbons).join('＋')}条</summary><p><strong>${h(s.oneSentenceGoal)}</strong></p><p>结构目标</p>${list(s.structureGoals)}<p>逐幕重点与保留条件</p>${list(s.stages.map((t,i)=>`第${i+1}幕，候选${t.candidateRibbons}条。${t.observationFocus} 结构：${t.structureGoal} 保留条件：${t.retentionGate}`))}<p>四项观察</p>${list(Object.entries(s.observations).map(([k,v])=>`${labels[k]}：${v}`))}<p>成功指标</p>${list(s.successCriteria)}<p>停止指标</p>${list(s.stopCriteria)}<p>样测基线：${t.duration}；自然首尝${t.naturalFirstPass}。未实测。</p></details>`;}
html+=`<h2>逐条自我验收</h2><div class="table"><table><tr><th>要求</th><th>结果</th><th>证据/边界</th></tr>${items.map(r=>`<tr><td>${h(r.requirement)}</td><td>${r.status}</td><td>${h(r.evidence)}</td></tr>`).join('')}</table></div><p>当前环境缺少answer-me-with-html技能，此文件为本地生成的可打开HTML，不声称已调用该技能。</p><p>建议提交信息（仅建议，未执行）：<code>docs(roll-it-clean): 冻结12个样板设计与A/B对照合同</code></p></html>`;
writeFileSync(`${directory}/report.html`,html);console.log(`P1-10清单与HTML已生成；12样板/23候选幕/333候选条；game.js ${packageData.gameJSBytes}字节，增量${packageData.deltaBytes}；四项检查${passed?'通过':'待运行'}。`);
