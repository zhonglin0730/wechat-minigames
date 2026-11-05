import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,existsSync,readdirSync} from 'node:fs';
import {build} from 'esbuild';
import {checkBudget} from './wechat-budget.mjs';
import {sha256} from './p1-17-evidence.mjs';
import {auditP3A1Sources} from './p3-a1-scope.mjs';
const root='artifacts/commercial/P3-A1',read=name=>JSON.parse(readFileSync(`${root}/${name}`,'utf8')),output=(name,value)=>writeFileSync(`${root}/${name}`,JSON.stringify(value,null,2)+'\n');
const tests=read('validation/tests.json'),target=read('validation/targeted-tests.json'),validation=read('validation/result.json'),baseline=read('baseline.json');
assert(tests.success&&target.success&&tests.numFailedTests===0);assert(validation.jobs.length>=22&&validation.jobs.slice(0,22).every(j=>j.exitCode===0));
const evidenceChanged=Object.entries(baseline.protectedEvidence).filter(([path,hash])=>!existsSync(path)||sha256(readFileSync(path))!==hash).map(([path])=>path);
assert.deepEqual(evidenceChanged,[]);assert(read('protection.json').unchanged);output('scope-comparison.json',{...auditP3A1Sources(),evidenceFilesChecked:Object.keys(baseline.protectedEvidence).length,evidenceChanged});
const compiled=await build({entryPoints:['src/platform/wechat/index.ts'],bundle:true,write:false,metafile:true,format:'iife',platform:'neutral',target:'es2020',minify:true});
const bytes=compiled.outputFiles[0].contents,inputs=Object.keys(compiled.metafile.inputs),verified=read('runtime/wechat-build.json'),previous=execFileSync('git',['show','2fca388:games/roll-it-clean/dist-wechat/game.js']),restored=readFileSync('dist-wechat/game.js'),old=await checkBudget('dist-wechat');
const pack={...verified,baseline:'2fca388',baselineGameJSBytes:previous.length,baselineSHA256:sha256(previous),gameJSBytes:bytes.length,deltaBytes:bytes.length-previous.length,sha256:sha256(bytes),mainBytes:old.mainBytes-restored.length+bytes.length,
 restoredDistBytes:restored.length,restoredDistSHA256:sha256(restored),matchesVerifiedBundle:sha256(bytes)===verified.sha256&&sha256(readFileSync(`${root}/runtime/game.js`))===verified.sha256,
 offlineExcluded:inputs.every(path=>!/(^|\/)(cloud|analysis|diagnostics|scripts|tests)\/|samples\.ts/.test(path)),wechatInputs:inputs,
 defaultNetworkCallsAdded:0,policy:'默认端口只包装原同步本地storage；FakeCloud/身份fixture/同步会话/审计不进微信依赖图。构建+桩捕获新包后恢复开工dist/clay，write:false复核新包。'};
assert.equal(previous.length,114922);assert.equal(sha256(previous),'1ebb4b6e28baab33f5821c2543ff68fc3500740965f076bd67a44f0d6b6a60b0');assert.equal(pack.restoredDistSHA256,pack.baselineSHA256);assert.equal(pack.mainBytes,verified.mainBytes);assert(pack.matchesVerifiedBundle&&pack.offlineExcluded&&pack.mainBytes<262144);output('wechat-build.json',pack);
const attempts=existsSync(`${root}/attempts`)?readdirSync(`${root}/attempts`).map(directory=>{const r=read(`attempts/${directory}/validation/result.json`);return {directory:`attempts/${directory}`,status:r.status,errors:r.errors};}):[];output('attempt-summary.json',attempts);
const total=tests.numPassedTests,added=tests.testResults.filter(f=>f.name.endsWith('/p3-a1.test.mjs')).reduce((n,f)=>n+f.assertionResults.length,0),matrix=read('conflict-matrix.json');
assert.equal(added,target.numPassedTests);assert.equal(total-added,1327);assert.equal(matrix.rows.length,14);
const methods={
 scope:'P3-A1本地合同脚手架；不标P3-A完成。实际账户接入成功才写完成，真实账户接入待钟麟授权P3-A2。倾向微信云开发仅作适配点。',
 authority:'revision.json + backlog P3-A/D06/D07 + design-principles + decisions-v1.1；未发现规则冲突。D01/D02继续建议默认，不改教学迁移和首次接纳日。',
 identity:'fixture明确绑定platform/appId/platformUserId→稳定正式accountId，100次解析及两设备重建一致；真实适配器not-integrated。正式账户不接本地P2档。',
 fixture:'真实createProduct从旧成绩生成P2迁移/券/装饰，实际卷完关11产生daily pending；关12移条/提示/失败/请求/领取生成四种快照。不是120关或两真机。',
 conflict:'先读revision，再CAS原子比较替换（仅内存模型）。整档恢复，不求和券/印/保底或免费资格；冲突草稿保留，显式pull备份最近一次草稿。',
 version:'文档版本+generation/content/rules/progress精确匹配；嵌套档复用P2真实解析器。设备持久化known高水位，低revision/缺档拒绝，同revision变内容拒绝，字段顺序无关。',
 pending:'引用原续玩requestId/日券完成eventId/prepared draw/pendingClearKeys/pendingMainLevels；同步不接纳事件、不发奖、不重抽、不改D02。',
 failures:'离线、重连、云提交后响应丢失、本地回执拒写、冷恢复、并发CAS均有测试；错误原样返回并保留原档，不伪造已接入。',
 evidence:'沿用P1-17保护器覆盖开工artifacts/dist-wechat（含未跟踪/忽略文件）并额外保护Web dist；旧专项临时输出，P1输入/Chrome适配复用P2-D，原断言与时限不改。',
 performance:`默认无新网络调用、无运行依赖或素材；包装同步storage有一次小对象/闭包开销，未做真机P95基准。game.js较2fca388增加${pack.deltaBytes}字节，主包${pack.mainBytes}/262144，clay ${pack.subpackages[0].bytes}。`,
 limitations:'新设备无高水位不能识别整体云回滚；本地fixture可被用户修改，不是正式账户权限/抗作弊/权威随机/钱包。最近一次冲突备份不是云多版本备份。',
 tooling:'answer-me-with-html/frontend-quality-loop未安装；直接生成本地HTML，以Chrome实际渲染和原图目检验收，不声称使用缺失技能。'
};output('methods.json',methods);
const unverified=[
 {item:'真实账户/云开发开通与SDK',status:'待真机·待开通',reason:'未完成；需钟麟另授权P3-A2。未申请AppID、未建云环境、未部署或真实登录。'},
 {item:'两个真实设备与生命周期',status:'待真机·待开通',reason:'只有两个隔离内存/fixture设备；微信真机双端并发、后台/杀进程/网络和SDK故障未验。'},
 {item:'真实权限与私钥保管',status:'待真机·待开通',reason:'无真实密钥入库；服务端鉴权/归属、私钥保管/轮换/撤销规则未配置验证。'},
 {item:'真实备份与整体回滚',status:'未通过',reason:'仅设备known高水位与最近草稿备份；新设备无历史不能判断整体旧云档。云备份恢复世代/演练待A2。'},
 {item:'实际云服务费用',status:'待真机·待开通',reason:'成本JSON均null，无计费API、账单或云请求；Fake计数不是实际费用或报价。'},
 {item:'P3-B权威续玩/钱包事务',status:'未通过',reason:'正式路径not-integrated，本地权益不升格。未实现正式账户扣券、grant、并发业务唯一键事务。'},
 {item:'P3-C/D真实广告与抽取',status:'未通过',reason:'未接广告、频控或权威随机；映射fixture/Math.random不能作为正式抽取或完整观看凭证。'},
 {item:'P3-E服务端日券',status:'未通过',reason:'仅保存既有pending，未接权威首次接纳日、日券事务或真实题库；D02不改。'},
 {item:'真机性能与Cocos',status:'待真机·待开通',reason:'未验微信真机、低端P95/帧率/内存或Cocos编辑器；主包预算与桩通过不能替代。'}
];output('unverified.json',unverified);
if(!existsSync(`${root}/report-render.json`))output('report-render.json',{status:'pending',renders:[]});
if(!existsSync(`${root}/visual-review.json`))output('visual-review.json',{status:'未通过',reason:'等待报告渲染与原图目检',screenshots:[]});
const visual=existsSync(`${root}/visual-review.json`)?read('visual-review.json'):null;
const acceptance=[
 {requirement:'身份映射与账户隔离',status:'通过',evidence:'identity-fixture.json；validation/targeted-tests.log',detail:'稳定映射、AppID隔离、保留本地ID分型，正式路径拒绝假发放'},
 {requirement:'云档形状与运维占位',status:'通过',evidence:'document-example.json；operations-placeholders.json',detail:'版本/完整Progress/待操作引用；权限/备份/费用明确未接'},
 {requirement:'两设备与冲突规则',status:'通过',evidence:'conflict-matrix.json；device-fixtures.json',detail:'14格；恢复原challenge，余额/免费资格不叠加，冲突不合并'},
 {requirement:'版本、断网与回滚',status:'通过',evidence:'validation/targeted-tests.log',detail:'未知/旧客户端拒写；known高水位冷恢复；丢回包与拒写重试不重复写'},
 {requirement:'默认客户端端口与包体',status:'通过',evidence:'wechat-build.json；runtime/game.js',detail:`默认仍本地storage，假云/审计未打入；game.js ${pack.gameJSBytes}（+${pack.deltaBytes}）`},
 {requirement:'P2及完整工程回归',status:'通过',evidence:'validation/tests.json；validation/full.log',detail:`全量${total}项，其中新增${added}项，旧P2及既有${total-added}项；levels 642项、tsc/check/双端与桩`},
 {requirement:'P1/P2旧证据与12样板',status:'通过',evidence:'protection.json；scope-comparison.json',detail:`${Object.keys(baseline.protectedEvidence).length}份旧证据和${Object.keys(baseline.webDistHashes).length}份Web dist恢复原字节；10份样板源码/依赖/素材保护`},
 {requirement:'Chrome报告三宽度',status:visual?.status==='通过'?'通过':'未通过',evidence:'report-render.json；visual-review.json',detail:'320/390/1280真实Chrome渲染；报告原图目检与可读性检查'},
 {requirement:'真实账户与云档接入',status:'待真机·待开通',evidence:'unverified.json',detail:'未完成；P3-A2需另授权，P3-A不标完成'},
 {requirement:'无外发及Git写操作',status:'通过',evidence:'methods.json；validation/full.log',detail:'未执行git add/commit/push、开通、部署、发消息或发布'}
];output('self-acceptance.json',acceptance);output('summary.json',{task:'P3-A1 合同脚手架',realIntegrationComplete:false,validationStatus:validation.status,totalTests:total,newTests:added,oldTests:total-added,levels:642,conflictCases:matrix.rows.length,pack,attempts});
const esc=v=>String(v).replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const css=`*{box-sizing:border-box}body{margin:0;background:#faf7f0;color:#33291f;font:16px/1.7 system-ui,sans-serif}main{max-width:1080px;padding:24px 16px 60px;margin:auto}h1{font-size:clamp(20px,3vw,30px);line-height:1.3;margin:8px 0 20px}h2{font-size:22px;margin:36px 0 12px}p{margin:12px 0}a{color:#74462b;text-underline-offset:3px;overflow-wrap:anywhere}nav{display:flex;flex-wrap:wrap;gap:10px 22px;padding:12px 0;border-bottom:1px solid #cbbda8}.table{overflow-x:auto;margin:16px 0;border:1px solid #cbbda8}table{table-layout:fixed;border-collapse:collapse;width:100%;min-width:760px;text-align:left}th,td{padding:12px;vertical-align:top;border-bottom:1px solid #dbd0c0}th{background:#ede4d5}th:first-child,td:first-child{width:146px;min-width:146px}th:nth-child(2),td:nth-child(2){white-space:nowrap;width:138px}.columns-4 th:nth-child(3){width:220px}code{overflow-wrap:anywhere;white-space:normal}dl{margin:0}dt{font-weight:700;margin:20px 0 6px}dd{margin:0;overflow-wrap:anywhere}small{color:#635443}@media(max-width:500px){main{padding:18px 12px 44px}h2{font-size:20px}th:first-child,td:first-child{width:126px;min-width:126px}th,td{padding:10px}}`;
const table=(headers,rows)=>`<div class="table"><table class="columns-${headers.length}"><thead><tr>${headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const link=(path,label=path)=>`<a href="${esc(path)}">${esc(label)}</a>`;
function page(name,title,body){writeFileSync(`${root}/${name}.html`,`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>${css}</style><main><h1>${esc(title)}</h1><nav>${link('index.html','验收')}${link('conflicts.html','冲突矩阵')}${link('methods.html','方法与边界')}${link('validation/full.log','完整日志')}</nav>${body}</main></html>`);}
page('index','P3-A1 合同脚手架',`<p><strong>真实账户/云档接入未完成，需钟麟另授权 P3-A2。</strong>实际账户接入成功才写完成。无真实开通、部署、密钥入库或发布；D01/D02 建议默认不变。</p><p>全量 ${total} 项通过，新增 ${added} 项，旧 ${total-added} 项。levels 642 项；固定24步验收门终态：${esc(validation.status)}。测试命令与完整结果见 ${link('validation/result.json')}。</p><h2>本次微信包</h2><p>game.js <strong>${pack.gameJSBytes} 字节</strong>，相对 2fca388 / 114922 增加 <strong>${pack.deltaBytes} 字节</strong>；主包 ${pack.mainBytes}/262144；clay ${pack.subpackages[0].bytes}。${link('wechat-build.json','包体与依赖图')}</p><p>SHA-256：<code>${pack.sha256}</code></p><p>新包另存 ${link('runtime/game.js')}；开工 dist/clay 已恢复，恢复后的旧包不冒充本轮新构建。默认微信依赖图不含假云/同步会话/审计代码。</p><h2 id="acceptance">逐条自我验收</h2>${table(['要求','状态','证据','结果'],acceptance.map(r=>[esc(r.requirement),esc(r.status),r.evidence.split('；').map(s=>link(s.trim())).join('<br>'),esc(r.detail)]))}<h2 id="unverified">未完成与风险</h2>${table(['事项','状态','原因'],unverified.map(r=>[esc(r.item),esc(r.status),esc(r.reason)]))}<h2>审查文件</h2><p>${['document-example.json','identity-fixture.json','operations-placeholders.json','revision-check.json','scope-comparison.json','protection.json','diff-review.json','methods.json','self-acceptance.json','unverified.json','attempt-summary.json'].map(p=>link(p)).join(' · ')}</p><p>未执行git add、commit、push；未发送消息或对外发布。真实广告、权威事务、服务端日券、真机与实际费用不在本片完成范围。</p>`);
page('conflicts','同步与冲突矩阵',`<p>${esc(matrix.boundary)}同账户采用 revision 条件写入，冲突不合并；显式恢复整档，保留最近本地草稿。</p>${table(['场景','状态','期望 / 实际','处理'],matrix.rows.map(r=>[esc(`${r.id} ${r.scenario}`),esc(r.status),`<code>${esc(r.expected)} / ${esc(r.actual)}</code>`,esc(r.detail)]))}<p>${link('conflict-matrix.json','矩阵JSON')} · ${link('device-fixtures.json','设备原现场与最终状态')} · ${link('document-example.json','文档示例')}</p>`);
page('methods','方法与验证边界',`<dl>${Object.entries(methods).map(([k,v])=>`<dt>${esc(({scope:'范围',authority:'准据',identity:'身份',fixture:'现场生成',conflict:'冲突决策',version:'版本与回滚',pending:'待操作',failures:'故障',evidence:'证据保护',performance:'性能与开销',limitations:'能力边界',tooling:'工具'})[k])}</dt><dd>${esc(v)}</dd>`).join('')}</dl><h2>权限、备份与成本</h2><p>文档和 JSON 均为占位，未连计费API；成本字段为 null，不能写成免费或真实账单。私钥保管、权限归属与服务端备份恢复待开通后验证。新设备无高水位不能识别整体云端回滚。</p><p>${link('operations-placeholders.json')} · ${link('../../../docs/commercial-v1/p3-a1-cloud-save.md','合同文档')}</p>`);
console.log(`P3-A1报告生成：${total}项（新增${added}），game.js ${pack.gameJSBytes}（+${pack.deltaBytes}），主包${pack.mainBytes}/262144；真实账户接入未完成。`);
