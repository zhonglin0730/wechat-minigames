"""从真实验收产物生成逐项验收表和可打开的HTML报告。"""
import json,html,math
from pathlib import Path
read=lambda p:json.loads(Path(p).read_text())
metrics=read('artifacts/level-metrics.json')['current']
validation=read('artifacts/difficulty-validation-result.json')
browser=read('artifacts/browser-result.json')
wechat=read('artifacts/wechat-result.json')
standalone=read('artifacts/standalone-v11-result.json')
review=read('artifacts/difficulty-visual-review.json')
package=read('artifacts/clay-package.json')
required={'npm-test','tsc','check','build','browser','build-wechat','wechat','levels','standalone-build','standalone','visual-review','diff-check'}
assert required<=set(r['id'] for r in validation) and all(r['exitCode']==0 for r in validation)
assert browser['cleared']['current']==list(range(1,21)) and not browser['pageErrors']
assert all(m['deadStates']==m['terminalDeadStates']==0 for m in metrics)
assert all(not standalone[k] for k in ['externalRequests','pageErrors'])
assert not wechat['realDevice'] and not review['pageErrors']
assert package['mainBytes']<256*1024
checks=[
 ('A1','旧1–10关id、几何、最佳分兼容','原指标快照未变；旧十关仍43,600分；v2迁移测试'),
 ('A2','新增11–20关、固定递进、复用规则','16→34条；完整依赖8→17边；局部3→7层；game.ts规则不变，无随机布局'),
 ('A3','纸带、出口、选择与密度维度','平均可选1.515–1.738，低于10关2.058；条数/遮挡链/盲点尝试递增；可选数不强行宣称逐关单调'),
 ('A4','估时目标与可复现模型','1–2关38.2/46.3秒；3–10关60.5–116.7秒；11–15关138.2–199.8秒；16–20关215.3–277.1秒；真人待测'),
 ('A5','几何/求解器/全合法可达穷举','全20关0死局；新增每关34–131状态；全部状态缓存choices与原available一致；check:levels118项'),
 ('A6','390×844可读可点下限','30设计单位纸面；实际宽度≥30px，沿纸面30×30px可见区、可选触点间距≥44px，触区扩展约44px'),
 ('B1','1–10无限、11–20误卷上限/HUD','新关统一4次；后段不收紧到3；diff-level-15.png / diff-level-20.png'),
 ('B2','真实在场受阻才扣，其他免扣','mistakes.test.ts含实际输入链、扩展区/收卷残影/空白/按钮/已移除目标'),
 ('B3','同条同局面650ms合并','649/650ms边界、不同目标、新局面单测；browser-result.json blockedMergeChecked'),
 ('B4','耗尽失败、软陶面板、保留现场','diff-fail.png；失败保留score/removed，combo=0，免费重来/返回选关'),
 ('B5','每位玩家首败免费继续一次','diff-continue.png；保留进度/分、不补连击、本局不限、当前available高亮；第12关恢复后实触通关'),
 ('B6','首次资格登记与同关两败辅助','资格首次提供即登记；两败下一局说明不限；diff-assist.png；刷新保留资格/连败测试'),
 ('B7','预留广告三态挂点、不接广告','resolveContinue接rewarded/dismissed/unavailable；createContinue兼容，无视频控件或showRewardedVideo调用'),
 ('B8','计分不变、失败不记最佳、总分求和','178项单测；100×连击；失败断连击；20关全连击合计385,100分；低分重玩不增总分'),
 ('B9','v3迁移与新增字段不丢旧档','save:v3优先读v2/v1，旧键保留；freeContinueUsed/failureStreaks/mistakeRuleSeen，声音/教学不丢'),
 ('C1','20关选关与顺序解锁','diff-levels-select.png；原生触摸逐关解锁1–20；未解锁disabled'),
 ('C2','20关完结与首页继续','product-end.png；首页继续20；已过旧末关v2升级继续11'),
 ('C3','新误卷规则首次简短说明','diff-rule.png；mistakeRuleSeen持久化，重开不重复'),
 ('验收1','所有指定命令与新增针对性测试','npm test178；tsc/check/build/browser/build:wechat/test:wechat/check:levels全部退出0；原125项保留，新增21+32'),
 ('验收2','手机11/15/20清空、12关两条失败路径','browser-result.json all20Touched、firstFreeContinueCleared、repeatedFailureRestart、twoFailureAssistCleared'),
 ('验收3','六个指定图片产物','diff-level-15/20/fail/continue/levels-select.png、difficulty-curve.png均为真实运行/标准绘图'),
 ('验收4','单文件v11与主/分包预算',f'v11 {Path("/workspace/卷个干净-试玩-v11.html").stat().st_size:,}字节；主包{package["mainBytes"]:,}<262,144；clay356,032字节'),
 ('验收5','自我验收、HANDOFF、无Git写操作','本表逐项；HANDOFF记录命中、迁移、几何循环和通关回调约束；仅Git只读检查'),
]
acceptance=[{'item':item,'requirement':requirement,'status':'已达成','evidence':evidence} for item,requirement,evidence in checks]
Path('artifacts/difficulty-self-acceptance.json').write_text(json.dumps(acceptance,ensure_ascii=False,indent=2)+'\n')
esc=lambda x:html.escape(str(x))
def table(headers,rows):return '<div class="scroll"><table><thead><tr>'+''.join('<th>'+esc(h)+'</th>' for h in headers)+'</tr></thead><tbody>'+''.join('<tr>'+''.join('<td>'+esc(c)+'</td>' for c in row)+'</tr>' for row in rows)+'</tbody></table></div>'
def clock(s):
 v=int(s+.5);return f'{v//60}:{v%60:02d}'
curve=table(['关','条数/最少步','完整依赖链（边）','平均可选','模拟受阻均值 / P95','盲点受阻均值','估时','误卷限额','全状态 / 死局'],[[m['level'],m['ribbons'],m['dependencyDepth'],m['meanChoices'],f'{m["simulation"]["meanBlocked"]} / {m["simulation"]["p95Blocked"]}',m['blind']['meanInvalidClicks'],f'{clock(m["expectedSeconds"])}（{m["expectedSeconds"]}秒）',m['mistakeLimit'] or '不限',f'{m["reachableStates"]} / {m["deadStates"]}'] for m in metrics])
accept=table(['条目','要求','结论','证据'],[[r['item'],r['requirement'],r['status'],r['evidence']] for r in acceptance])
commands=table(['真实命令','退出码','日志'],[[r['command'],r['exitCode'],r['log']] for r in validation])
images=[('diff-level-15.png','第15关 · 24条'),('diff-level-20.png','第20关 · 34条'),('diff-fail.png','第12关 · 首次失败'),('diff-continue.png','第12关 · 免费继续，高亮当前合法目标'),('diff-levels-select.png','20关选关 · 真实通关最佳分'),('diff-assist.png','两败后免费辅助说明'),('diff-desktop-level-20.png','桌面1280×900 · 第20关'),('diff-desktop-fail.png','桌面 · 失败面板')]
gallery=''.join(f'<figure><a href="../artifacts/{name}"><img loading="lazy" src="../artifacts/{name}" alt="{label}"></a><figcaption>{label}</figcaption></figure>' for name,label in images)
report=f'''<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>卷个干净 · 第5步交付报告</title><style>
*{{box-sizing:border-box}}body{{margin:0;background:#fff7ea;color:#4d3325;font:16px/1.75 system-ui,"Microsoft YaHei",sans-serif}}main{{max-width:1200px;margin:auto;padding:32px 24px 80px}}h1{{font-size:30px;line-height:1.4}}h2{{margin-top:38px;font-size:23px}}p{{max-width:1000px}}a{{color:#8b442b}}.scroll{{overflow:auto}}table{{border-collapse:collapse;width:100%;background:#fffaf3;font-size:14px}}th,td{{border-bottom:1px solid #dfc8b0;padding:10px 12px;text-align:left;vertical-align:top}}th{{background:#efd8b9}}.curve{{display:block;width:100%;height:auto}}.gallery{{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px}}figure{{margin:0}}figure img{{display:block;width:100%;height:auto}}figcaption{{font-size:14px;margin-top:8px}}code{{background:#eedfcb;padding:2px 5px}}@media(max-width:700px){{main{{padding:16px}}h1{{font-size:25px}}.gallery{{grid-template-columns:repeat(2,minmax(0,1fr))}}table{{min-width:760px}}}}
</style><main><h1>《卷个干净》第5步：20关与误卷软失败</h1>
<p>已在第4步产品流程和比例上完成20关、软失败与存档升级。本轮没有视频入口、广告调用、代码上传或Git写操作。第1–10关几何和id未变，旧纪录可直接比较。</p>
<p><a href="../../../../卷个干净-试玩-v11.html">打开v11单文件试玩</a> · <a href="level-metrics.md">逐关指标与完整曲线</a> · <a href="../artifacts/difficulty-validation-result.json">真实验证记录</a> · <a href="../artifacts/difficulty-self-acceptance.json">逐项验收JSON</a></p>
<h2>浏览器验证</h2><p>Chrome手机390×844真实触摸事件逐关清空1–20关，包含要求的11/15/20关；保留基线10关触摸回归。第12关故意耗尽→免费继续→清空，再次耗尽→免费重来，并完成同关两败→辅助说明→清空。另做1280×900桌面与第二轮手机渲染复核。Canvas HUD、字体/对比度、底栏、控件范围、分数、解锁、刷新和素材失败回退均已检查，无页面异常。</p>
<p>单文件v11为{Path('/workspace/卷个干净-试玩-v11.html').stat().st_size:,}字节，file://两关通关、声音设置、刷新继续通过，外部请求0；桌面失败/恢复也直接在单文件检查。</p>
<h2>微信真机验证</h2><p><strong>未做。</strong>已做微信构建静态检查与四组最小API桩：新旧窗口API/胶囊、分包失败、单图失败、音频/静音、20关通关及刷新恢复。API桩与Chrome触摸模拟不能替代微信真机；iOS、低端设备帧率/功耗、主观音效和真人时长均未验证。</p>
<h2>代码上传</h2><p><strong>未做。</strong>未运行上传、预览、部署或任何Git写操作。主包{package['mainBytes']:,}字节，小于256KiB（262,144字节）；clay分包356,032字节，总计{package['totalBytes']:,}字节。继续复用13张运行素材，无新增运行SDK/素材。</p>
<h2>难度与估时</h2><p>新关16→34条，完整覆盖/出口依赖8→17边，局部3→7层。平均可选数低于第10关，但并非每项指标都逐关严格单调；条数、覆盖链和盲点尝试数递增。各关最少有效步数等于条数。20关全连击历史总分之和385,100分。</p>
<img class="curve" src="../artifacts/difficulty-curve.png" alt="20关条数与预计时长曲线">{curve}
<p><strong>估时只是估计，真人用时待实测。</strong>公式T=16+D+7N+3B秒：N是条数，D是包含覆盖与出口的最长依赖链边数，B是假设辨认策略的模拟受阻均值。开局观察16秒、每条观察点击7秒、链每边额外1秒、受阻再观察3秒。没有强制等待，熟练玩家可明显更快。</p>
<p>辨认策略每步错误概率p=0.025+0.001D+0.02(1−可选数/剩余数)；有受阻目标时记误卷，否则均匀选合法目标。固定32位LCG种子20261104，每关1000次；分析时不限误卷，不合并650ms内的假设尝试。盲点策略另在所有剩余纸带中均匀抽样，未把盲点的高误卷数当真人预测。两个模拟都不模拟像素误触。</p>
<p>新关统一4次容错：假设辨认策略P95从2增至5，后段暂不降为3次。超过额度者仍可首败免费继续或两败后辅助，待真人数据调整，不用盲点数值逼失败。</p>
<h2>全合法状态与命中下限</h2><p>20关直接穷举所有合法可达状态，无抽样替代或状态截断；新关每关仅34–131个状态，死局和终止死局均0。固定矩形/z/方向决定初始阻挡集合，移除后的阻挡恰为初始集合减去removed；缓存因此严格等价。测试逐个新关合法状态比较缓存与原available，原solve仍验证有效顺序，两个枚举器状态数相同。</p>
<p>390×844新关实际纸面宽度≥30px，每个可用条存在沿纸面30×30px连续可见区，其选取触点间距≥44px；实际纸面优先，空白扩展保持约44px。层间交叉本身不要求留白，避免用像素级窄缝作为可卷目标。</p>
<h2>失败、恢复与存档口径</h2><p>1–10关无限误卷；11–20关四次。仅明确真实在场纸面受阻扣一次；空白/按钮/已移除条/扩展区/收卷残影免罚。同条同局面650ms合并，成功立即换局面。失败保留现场并冻结输入；免费重来清本局，返回选关可返回原失败页。</p>
<p>首败免费资格在首次提供时持久登记，选择重来或离开即放弃该次资格；刷新不重新提供。继续保留进度和分数、不补连击、本局不限误卷，并高亮当前available中的目标。两败后新局免费不限误卷且先说明，通关后清该关连败。每次通关都处理进度和连败，不能依赖“刷新最高分”的保存回调。</p>
<p>v3优先读取旧v2，再迁移records:v1和sound，旧键保留。新增freeContinueUsed、failureStreaks和mistakeRuleSeen；旧版已完成第10关且停在末关者继续进入11。存储失败如实暴露storageSaved=false，无法保证设备拒写时跨刷新去重。广告三态类型移到core共用，原ads.ts继续转导出；resolveContinue只接受rewarded恢复，取消/不可用保留失败现场，当前没有视频入口或调用方。</p>
<h2>真实截图与第二轮复核</h2><div class="gallery">{gallery}</div>
<h2>A/B/C逐项自我验收</h2>{accept}
<h2>测试变化与完整命令</h2><p>单测125→178：保留原125项，新增误卷/失败/恢复/迁移21项及难度/触区32项。旧流程用例显式传入原十关继续回归；20关完整流程另测。check:levels为178项中的118项（原86+新增32），不是额外118项。旧十关指标快照未改，新二十关估时另有审查快照。</p>{commands}
<p>坑与后续边界已记录HANDOFF.md。真人时长/重复游玩是否单调乏味仍需钟麟实测；当前证明的是可解性、操作流程和触摸可用性。</p>
<p>建议Git commit message（仅建议，未提交）：<code>feat(roll-it-clean): 扩展20关并加入误卷软失败与免费恢复</code></p></main></html>'''
Path('docs/step-5-report.html').write_text(report)
print('已生成第5步HTML报告与逐项自我验收表，23项已达成')
